"""精灵路线对照：sensenova 1:1 vs 9:16，降采样到 32/64/128 三档实际显示尺寸。

只读输入，只写本目录，不碰任何正式素材。
"""
from pathlib import Path
from PIL import Image
import colorsys

HERE = Path(__file__).resolve().parent
W = 360  # 对照用底板宽度（逻辑像素）

ROUTES = {
    "A_1to1": HERE / "routeA-1to1.png",
    "B_916": HERE / "routeB-916.png",
}
TARGETS = [128, 64, 32]


def chroma_key(im):
    """品红底色键抠图：按色相 300-350 度 + 饱和度阈值，不精确匹配。"""
    im = im.convert("RGB")
    px = im.load()
    w, h = im.size
    alpha = Image.new("L", (w, h), 255)
    ap = alpha.load()
    for y in range(h):
        for x in range(w):
            r, g, b = px[x, y]
            hh, ss, vv = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
            deg = hh * 360
            if 290 <= deg <= 355 and ss >= 0.30:
                ap[x, y] = 0
    return im, alpha


def crop_to_content(im, alpha, pad_ratio=0.04):
    """裁到不透明内容的包围盒（四周留 pad），让主体占满画布。"""
    bbox = alpha.getbbox()
    if bbox is None:
        return im, alpha
    x0, y0, x1, y1 = bbox
    cw, ch = x1 - x0, y1 - y0
    side = max(cw, ch)
    pad = int(side * pad_ratio)
    side = side + pad * 2
    cx, cy = (x0 + x1) // 2, (y0 + y1) // 2
    box = (cx - side // 2, cy - side // 2, cx + side // 2, cy + side // 2)
    return im.crop(box), alpha.crop(box)


def downsample_premult(rgb, alpha, size):
    """预乘 alpha 后降采样，避免边缘渗入背景色。"""
    r, g, b = rgb.split()
    a = alpha
    out_rgb = Image.new("RGB", rgb.size, (0, 0, 0))
    layers = []
    for ch in (r, g, b):
        layers.append(Image.composite(ch, Image.new("L", rgb.size, 0), a))
    pr, pg, pb = layers
    pm = Image.merge("RGB", (pr, pg, pb))
    pm_s = pm.resize((size, size), Image.LANCZOS)
    a_s = a.resize((size, size), Image.LANCZOS)
    # alpha 阈值化：像素风只要 0/255
    a_s = a_s.point(lambda v: 255 if v >= 128 else 0)
    return pm_s, a_s


def backfill(rgb, alpha):
    """边缘回填：把透明像素的 RGB 换成最近不透明邻居色，防止 2x 后露底。"""
    w, h = rgb.size
    px = rgb.load()
    ap = alpha.load()
    opaque = [(x, y) for y in range(h) for x in range(w) if ap[x, y] == 255]
    if not opaque:
        return rgb
    for y in range(h):
        for x in range(w):
            if ap[x, y] == 255:
                continue
            best = None
            bd = 1e9
            for ox, oy in opaque:
                d = (ox - x) ** 2 + (oy - y) ** 2
                if d < bd:
                    bd = d
                    best = (ox, oy)
            if bd <= 9:
                px[x, y] = px[best[0], best[1]]
    return rgb


def quantize(rgb, alpha, colors):
    """只在不透明区域上量化，避免色板被背景色占用。"""
    w, h = rgb.size
    px = rgb.load()
    ap = alpha.load()
    out = rgb.copy()
    opx = out.load()
    pts = [(x, y) for y in range(h) for x in range(w) if ap[x, y] == 255]
    if not pts:
        return out
    sub = Image.new("RGB", (len(pts), 1))
    sp = sub.load()
    for i, (x, y) in enumerate(pts):
        sp[i, 0] = px[x, y]
    q = sub.quantize(colors=colors, method=Image.MEDIANCUT, dither=Image.NONE).convert("RGB")
    qp = q.load()
    for i, (x, y) in enumerate(pts):
        opx[x, y] = qp[i, 0]
    return out


def on_bg(rgb, alpha, color, size):
    base = Image.new("RGB", (size, size), color)
    base.paste(rgb, (0, 0), alpha)
    return base


def count_colors(rgb, alpha):
    px = rgb.load()
    ap = alpha.load()
    s = set()
    for y in range(rgb.size[1]):
        for x in range(rgb.size[0]):
            if ap[x, y] == 255:
                s.add(px[x, y])
    return len(s)


def main():
    results = {}
    for name, path in ROUTES.items():
        im = Image.open(path).convert("RGB")
        print(f"=== {name}  原始 {im.size}")
        rgb, alpha = chroma_key(im)
        bbox = alpha.getbbox()
        print("   抠图后内容包围盒", bbox)
        rgb, alpha = crop_to_content(rgb, alpha)
        print("   裁切后", rgb.size)
        for t in TARGETS:
            r2, a2 = downsample_premult(rgb, alpha, t)
            r2 = backfill(r2, a2)
            r2 = quantize(r2, a2, 80)
            n = count_colors(r2, a2)
            results[(name, t)] = (r2, a2)
            print(f"   {t}px -> 不透明区颜色数 {n}")

    # 对照板：每行一条路线，每列一个尺寸；米白底 + 深木底各一套
    pad = 16
    cell = 128
    cols = len(TARGETS)
    rows = len(ROUTES)
    for bgname, bg in (("cream", (251, 242, 216)), ("dark", (58, 40, 28))):
        sheet_w = cols * (cell + pad) + pad
        sheet_h = rows * (cell + pad) + pad
        sheet = Image.new("RGB", (sheet_w, sheet_h), bg)
        for ri, (name, _) in enumerate(ROUTES.items()):
            for ci, t in enumerate(TARGETS):
                r2, a2 = results[(name, t)]
                tile = on_bg(r2, a2, bg, t)
                if t != cell:
                    tile = tile.resize((cell, cell), Image.NEAREST)
                sheet.paste(tile, (pad + ci * (cell + pad), pad + ri * (cell + pad)))
        sheet.save(HERE / f"compare-{bgname}.png")
        print("写出", f"compare-{bgname}.png", sheet.size)

    # 1:1 原始尺寸的完整对比（不做降采样），看模型本身画得如何
    imgs = []
    for name, path in ROUTES.items():
        im = Image.open(path).convert("RGB")
        imgs.append(im.resize((512, 512), Image.LANCZOS))
    raw = Image.new("RGB", (512 * 2 + 20, 512), (24, 24, 26))
    raw.paste(imgs[0], (0, 0))
    raw.paste(imgs[1], (532, 0))
    raw.save(HERE / "raw-two-routes.png")
    print("写出 raw-two-routes.png", raw.size)


if __name__ == "__main__":
    main()
