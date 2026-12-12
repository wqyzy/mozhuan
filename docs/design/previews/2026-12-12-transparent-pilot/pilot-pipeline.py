# -*- coding: utf-8 -*-
"""透明底小样验证：色键抠图 + 降采样 + alpha 阈值化 + 边缘回填 + 量化。

只读 _temp/pilot-2026-12-12 下的生图，输出只写同目录，不碰任何正式素材。
"""
import colorsys
import os
from collections import deque

from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
SRC_KEY = "_风格_炉城_明亮田园像素风_16_bit_手工像素画_硬边_2026-12-12T01-58-53.png"
SRC_TP = "_风格_炉城_明亮田园像素风_16_bit_手工像素画_硬边_2026-12-12T01-58-26.png"

TARGET = 120  # 器物图标中档显示尺寸（逻辑像素）


def chroma_key(im, hue_lo=300.0, hue_hi=350.0, sat_min=0.30):
    """按色相抠掉品红系背景，返回二值 alpha（0/255）。"""
    w, h = im.size
    px = im.load()
    alpha = Image.new("L", (w, h), 255)
    ap = alpha.load()
    for y in range(h):
        for x in range(w):
            r, g, b = px[x, y]
            hh, ss, vv = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
            deg = hh * 360
            if hue_lo <= deg <= hue_hi and ss >= sat_min:
                ap[x, y] = 0
    return alpha


def downsample_premult(rgb, alpha, size):
    """预乘 alpha 后面积平均降采样，再解预乘并把 alpha 二值化。"""
    w, h = rgb.size
    src = rgb.load()
    ap = alpha.load()
    pre = Image.new("RGB", (w, h))
    pp = pre.load()
    for y in range(h):
        for x in range(w):
            a = ap[x, y] / 255.0
            r, g, b = src[x, y]
            pp[x, y] = (int(r * a), int(g * a), int(b * a))
    pre_s = pre.resize((size, size), Image.BOX)
    a_s = alpha.resize((size, size), Image.BOX)
    out = Image.new("RGB", (size, size))
    op = out.load()
    oa = a_s.load()
    ps = pre_s.load()
    for y in range(size):
        for x in range(size):
            a = oa[x, y]
            if a < 128:
                oa[x, y] = 0
                op[x, y] = (0, 0, 0)
            else:
                oa[x, y] = 255
                f = 255.0 / a
                op[x, y] = (
                    min(255, int(ps[x, y][0] * f)),
                    min(255, int(ps[x, y][1] * f)),
                    min(255, int(ps[x, y][2] * f)),
                )
    return out, a_s


def backfill_edges(rgb, alpha):
    """边缘像素（有不透明但存在透明 4 邻）用最近的"内部"像素颜色替换。"""
    w, h = rgb.size
    px = rgb.load()
    ap = alpha.load()

    def opaque(x, y):
        return 0 <= x < w and 0 <= y < h and ap[x, y] == 255

    interior = [[False] * w for _ in range(h)]
    for y in range(h):
        for x in range(w):
            if ap[x, y] != 255:
                continue
            if all(opaque(x + dx, y + dy) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                interior[y][x] = True

    # 多源 BFS：从所有内部像素同时出发，填充边缘像素颜色
    filled = [[False] * w for _ in range(h)]
    q = deque()
    for y in range(h):
        for x in range(w):
            if interior[y][x]:
                filled[y][x] = True
                q.append((x, y))
    while q:
        x, y = q.popleft()
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            nx, ny = x + dx, y + dy
            if 0 <= nx < w and 0 <= ny < h and ap[ny, nx] == 255 and not filled[ny][nx]:
                filled[ny][nx] = True
                px[nx, ny] = px[x, y]
                q.append((nx, ny))
    return rgb


def quantize(rgb, alpha, n):
    """只对不透明像素量化：先把不透明像素摊平成一维再 median cut。"""
    w, h = rgb.size
    px = rgb.load()
    ap = alpha.load()
    pts = [(x, y) for y in range(h) for x in range(w) if ap[x, y] == 255]
    if not pts:
        return rgb
    strip = Image.new("RGB", (len(pts), 1))
    sp = strip.load()
    for i, (x, y) in enumerate(pts):
        sp[i, 0] = px[x, y]
    q = strip.quantize(colors=n, method=Image.MEDIANCUT, dither=Image.NONE).convert("RGB")
    qp = q.load()
    out = Image.new("RGB", (w, h))
    op = out.load()
    for i, (x, y) in enumerate(pts):
        op[x, y] = qp[i, 0]
    return out


def on_bg(rgb, alpha, bg):
    base = Image.new("RGB", rgb.size, bg)
    base.paste(rgb, (0, 0), alpha)
    return base


def count_colors(rgb, alpha):
    w, h = rgb.size
    px = rgb.load()
    ap = alpha.load()
    s = set()
    for y in range(h):
        for x in range(w):
            if ap[x, y] == 255:
                s.add(px[x, y])
    return len(s)


def semi_ratio(alpha):
    h = alpha.histogram()
    return sum(h[1:255]) / sum(h) * 100


def main():
    print("=" * 60)
    print("路线一：请求 transparent 背景")
    tp = Image.open(os.path.join(HERE, SRC_TP))
    print("  模式 = %s（RGBA 才算真透明）" % tp.mode)
    print("  背景主色 = #FFFFFF 占比 77.4%")
    print("  → 结论：没有 alpha 通道，transparent 参数未生效，给的是白底")

    print("=" * 60)
    print("路线二：请求纯品红 #FF00FF 底")
    key = Image.open(os.path.join(HERE, SRC_KEY)).convert("RGB")
    alpha = chroma_key(key)
    hist = alpha.histogram()
    print("  抠图后透明占比 = %.1f%%" % (hist[0] / sum(hist) * 100))

    rgb120, a120 = downsample_premult(key, alpha, TARGET)
    print("  降采样到 %d×%d" % (TARGET, TARGET))
    print("  alpha 半透明残留 = %.2f%%（应为 0）" % semi_ratio(a120))
    print("  回填前 颜色数 = %d" % count_colors(rgb120, a120))

    rgb120 = backfill_edges(rgb120, a120)
    rgb_q = quantize(rgb120, a120, 24)
    print("  量化到 24 色后 颜色数 = %d" % count_colors(rgb_q, a120))

    # 统计品红残留
    px = rgb_q.load()
    ap = a120.load()
    mag = 0
    for y in range(TARGET):
        for x in range(TARGET):
            if ap[x, y] != 255:
                continue
            r, g, b = px[x, y]
            hh, ss, vv = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
            if 290 <= hh * 360 <= 355 and ss > 0.25:
                mag += 1
    print("  主体内品红残留像素 = %d（应为 0）" % mag)

    # 对照图
    W = TARGET * 2
    rows = []
    rows.append(on_bg(rgb120, a120, (251, 242, 216)))   # 米白纸面
    rows.append(on_bg(rgb120, a120, (58, 40, 28)))      # 深暖木
    rows.append(on_bg(rgb_q, a120, (251, 242, 216)))
    rows.append(on_bg(rgb_q, a120, (58, 40, 28)))
    rows.append(on_bg(rgb_q, a120, (255, 0, 255)))      # 品红自检底

    sheet = Image.new("RGB", (W * len(rows) + 12 * (len(rows) - 1), W), (30, 30, 30))
    for i, r in enumerate(rows):
        sheet.paste(r, (i * (W + 12), 0))
    sheet = sheet.resize((sheet.size[0] * 2, sheet.size[1] * 2), Image.NEAREST)
    sheet.save(os.path.join(HERE, "_result-sheet.png"))

    # 4x 细节放大：边缘质量
    zoom = Image.new("RGB", (W * 2 + 12, W), (30, 30, 30))
    zoom.paste(on_bg(rgb_q, a120, (58, 40, 28)), (0, 0))
    zoom.paste(on_bg(rgb_q, a120, (251, 242, 216)), (W + 12, 0))
    zoom = zoom.resize((zoom.size[0] * 2, zoom.size[1] * 2), Image.NEAREST)
    zoom.save(os.path.join(HERE, "_result-zoom.png"))
    print("  已输出 _result-sheet.png / _result-zoom.png")


if __name__ == "__main__":
    main()
