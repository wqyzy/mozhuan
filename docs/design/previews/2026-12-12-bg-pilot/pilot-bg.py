"""背景样张管线：AI 原图 -> 360x640 逻辑网格 -> 80 色 -> 2x 最近邻。

只读输入，只写 _temp/ 与 docs/design/previews/，不碰任何正式素材。
"""
from pathlib import Path
from PIL import Image

HERE = Path(__file__).resolve().parent
RAW = HERE / "raw.png"
REF = Path("D:/ccproject/douyin-minigame-competition-mvp/game/assets/v05/backgrounds/d03-shop-720x1280.jpg")

W, H = 360, 640
COLORS = 80


def crop_916(im):
    """裁成严格 9:16，居中。"""
    w, h = im.size
    target = 9 / 16
    if w / h > target:          # 太宽 -> 裁左右
        nw = int(round(h * target))
        x0 = (w - nw) // 2
        return im.crop((x0, 0, x0 + nw, h))
    nh = int(round(w / target))  # 太高 -> 裁上下
    y0 = (h - nh) // 2
    return im.crop((0, y0, w, y0 + nh))


def to_grid(im):
    """降采样到 360x640（面积平均），再量化到 80 色、无抖动。"""
    native = im.resize((W, H), Image.LANCZOS)
    native = native.quantize(colors=COLORS, method=Image.MEDIANCUT, dither=Image.NONE)
    return native.convert("RGB")


def blocksize_stats(im):
    """检查 2x 放大后像素块是否规整（每个 2x2 块内部同色）。"""
    w, h = im.size
    px = im.load()
    ok = tot = 0
    for y in range(0, h - 1, 2):
        for x in range(0, w - 1, 2):
            c = px[x, y]
            tot += 1
            if px[x + 1, y] == c and px[x, y + 1] == c and px[x + 1, y + 1] == c:
                ok += 1
    return ok * 100.0 / tot


def main():
    raw = Image.open(RAW).convert("RGB")
    print("原始", raw.size)

    g = crop_916(raw)
    print("裁 9:16", g.size)

    native = to_grid(g)
    native.save(HERE / "native-360x640.png")
    ncols = len(native.getcolors(maxcolors=100000))
    print("360x640 颜色数", ncols)

    final = native.resize((W * 2, H * 2), Image.NEAREST)
    final.save(HERE / "final-720x1280.png")
    print("2x 后块规整度 %.2f%%" % blocksize_stats(final))

    # 参考图：用户满意的那张，中心裁 360x640
    ref = Image.open(REF).convert("RGB").crop((90, 160, 90 + W, 160 + H))
    ref_native = ref.quantize(colors=COLORS, method=Image.MEDIANCUT, dither=Image.NONE).convert("RGB")

    # 并排：左=新样张，右=参考图（同为 360x640 逻辑分辨率，2x 显示）
    gap = 20
    sheet = Image.new("RGB", (W * 2 * 2 + gap * 3, H * 2 + gap * 2), (24, 24, 26))
    sheet.paste(native.resize((W * 2, H * 2), Image.NEAREST), (gap, gap))
    sheet.paste(ref_native.resize((W * 2, H * 2), Image.NEAREST), (gap * 2 + W * 2, gap))
    sheet.save(HERE / "compare-2x.png")
    print("对照图", sheet.size)

    # 细节 4x：看像素块与色阶
    def detail(im, box):
        c = im.crop(box)
        return c.resize((c.size[0] * 4, c.size[1] * 4), Image.NEAREST)

    box = (130, 230, 130 + 100, 230 + 100)
    d = Image.new("RGB", (100 * 4 * 2 + gap, 100 * 4), (24, 24, 26))
    d.paste(detail(native, box), (0, 0))
    d.paste(detail(ref_native, box), (100 * 4 + gap, 0))
    d.save(HERE / "compare-detail-4x.png")
    print("细节图", d.size)

    # 平均亮度对照（校验"明亮"说法）
    def lum(im):
        px = im.load()
        s = n = 0
        for y in range(0, im.size[1], 3):
            for x in range(0, im.size[0], 3):
                r, gg, b = px[x, y]
                s += 0.299 * r + 0.587 * gg + 0.114 * b
                n += 1
        return s / n

    print("平均亮度 新样张 %.1f / 参考图 %.1f" % (lum(native), lum(ref_native)))


if __name__ == "__main__":
    main()
