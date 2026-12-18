"""代码绘制铜钟：在最终逻辑分辨率上直接画，不做超采样，只用指定色板色。

用于与 AI 生成路线做同尺寸对照。零成本、可复现、造型精确。
"""
from PIL import Image
import colorsys

# 色板（直接取色，不做任何插值）
OUTLINE = (56, 56, 70)        # #383846 描边
BRONZE_HI = (242, 163, 58)    # #F2A33A 亮面
BRONZE = (217, 120, 54)       # #D97836 固有色
BRONZE_SH = (150, 82, 40)     # 暗面
BRONZE_DK = (104, 58, 34)     # 最暗
VERD = (88, 148, 122)         # 铜绿
VERD_DK = (58, 110, 96)
MOUTH = (46, 32, 30)          # 钟口内暗


def draw_bell(size):
    """在 size x size 网格上直接画铜钟。返回 RGBA。"""
    im = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    px = im.load()
    s = size

    # 比例：主体占画面约 72%，居中
    top = int(s * 0.10)
    knob_r = max(2, int(s * 0.075))
    knob_cx = s // 2
    knob_cy = top + knob_r
    body_top = knob_cy + knob_r + max(1, int(s * 0.02))
    body_bot = int(s * 0.86)
    # 钟身：上窄下宽
    half_top = int(s * 0.17)
    half_bot = int(s * 0.33)

    def half_at(y):
        if y < body_top or y > body_bot:
            return None
        t = (y - body_top) / max(1, (body_bot - body_top))
        # 钟形：先直后外撇
        if t < 0.55:
            return int(round(half_top + (half_bot - half_top) * (t / 0.55) * 0.55))
        return int(round(half_top + (half_bot - half_top) * (0.55 + (t - 0.55) / 0.45 * 0.45)))

    # 1) 钮（圆环）
    for y in range(knob_cy - knob_r - 1, knob_cy + knob_r + 2):
        for x in range(knob_cx - knob_r - 1, knob_cx + knob_r + 2):
            if not (0 <= x < s and 0 <= y < s):
                continue
            d2 = (x - knob_cx) ** 2 + (y - knob_cy) ** 2
            if d2 <= (knob_r + 1) ** 2:
                if d2 >= (knob_r - 1) ** 2 and knob_r >= 2:
                    px[x, y] = OUTLINE + (255,)
                elif d2 < (knob_r - 1) ** 2:
                    px[x, y] = (0, 0, 0, 0)
                else:
                    px[x, y] = BRONZE + (255,)

    # 2) 钟身
    for y in range(body_top, body_bot + 1):
        hw = half_at(y)
        if hw is None:
            continue
        for x in range(knob_cx - hw, knob_cx + hw + 1):
            if not (0 <= x < s and 0 <= y < s):
                continue
            rel = (x - (knob_cx - hw)) / max(1, (2 * hw))
            # 描边：左右边缘
            if x == knob_cx - hw or x == knob_cx + hw:
                px[x, y] = OUTLINE + (255,)
                continue
            # 明暗：光从左上
            if rel < 0.16:
                c = BRONZE_HI
            elif rel < 0.52:
                c = BRONZE
            elif rel < 0.80:
                c = BRONZE_SH
            else:
                c = BRONZE_DK
            px[x, y] = c + (255,)

    # 3) 顶部与底部描边
    for y in (body_top, body_bot):
        hw = half_at(y)
        if hw is None:
            continue
        for x in range(knob_cx - hw, knob_cx + hw + 1):
            if 0 <= x < s and 0 <= y < s:
                px[x, y] = OUTLINE + (255,)

    # 4) 钟口内暗（底部内凹）
    mouth_h = max(2, int(s * 0.045))
    for y in range(body_bot - mouth_h, body_bot):
        hw = half_at(y)
        if hw is None:
            continue
        for x in range(knob_cx - hw + 2, knob_cx + hw - 1):
            if 0 <= x < s and 0 <= y < s:
                px[x, y] = MOUTH + (255,)

    # 5) 横凸起（钟身纹带）
    for frac in (0.30, 0.62):
        y = int(body_top + (body_bot - body_top) * frac)
        hw = half_at(y)
        if hw is None:
            continue
        for x in range(knob_cx - hw + 2, knob_cx + hw - 1):
            if 0 <= x < s and 0 <= y < s and px[x, y][3] == 255:
                r, g, b, _ = px[x, y]
                px[x, y] = (max(0, r - 34), max(0, g - 26), max(0, b - 20), 255)

    # 6) 铜绿点缀（固定坐标，保证可复现）
    import random
    rnd = random.Random(20261204)
    n = max(3, int(s * 0.05))
    for _ in range(n * 3):
        y = rnd.randint(body_top + 2, body_bot - mouth_h - 2)
        hw = half_at(y)
        if hw is None or hw < 3:
            continue
        x = rnd.randint(knob_cx - hw + 2, knob_cx + hw - 2)
        if 0 <= x < s and 0 <= y < s and px[x, y][3] == 255:
            px[x, y] = VERD if rnd.random() > 0.4 else VERD_DK + (255,)
    return im


def stats(im, size):
    px = im.load()
    op = 0
    cols = set()
    semi = 0
    for y in range(size):
        for x in range(size):
            a = px[x, y][3]
            if a == 255:
                op += 1
                cols.add(px[x, y][:3])
            elif a != 0:
                semi += 1
    return op, len(cols), semi


def main():
    out = {}
    for s in (128, 64, 32):
        im = draw_bell(s)
        im.save(f"code-bell-{s}.png")
        op, nc, semi = stats(im, s)
        out[s] = im
        print(f"代码绘制 {s}px: 不透明 {op}  颜色数 {nc}  半透明 {semi}")

    # 与 AI 两条路线同尺寸并排
    import importlib.util
    from pathlib import Path
    HERE = Path(__file__).resolve().parent
    spec = importlib.util.spec_from_file_location("m", HERE / "compare-routes.py")
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)

    ai = {}
    for name, path in m.ROUTES.items():
        im = Image.open(path).convert("RGB")
        rgb, alpha = m.chroma_key(im)
        rgb, alpha = m.crop_to_content(rgb, alpha)
        for t in (128, 64, 32):
            r2, a2 = m.downsample_premult(rgb, alpha, t)
            r2 = m.backfill(r2, a2)
            r2 = m.quantize(r2, a2, 80)
            tile = Image.new("RGBA", (t, t), (0, 0, 0, 0))
            tile.paste(r2, (0, 0), a2)
            ai[(name, t)] = tile

    cell, pad = 128, 16
    rows = [("code", None), ("A_1to1", None), ("B_916", None)]
    cols = [128, 64, 32]
    for bgname, bg in (("cream", (251, 242, 216)), ("dark", (58, 40, 28))):
        sw = len(cols) * (cell + pad) + pad
        sh = len(rows) * (cell + pad) + pad
        sheet = Image.new("RGB", (sw, sh), bg)
        for ri, (rname, _) in enumerate(rows):
            for ci, t in enumerate(cols):
                if rname == "code":
                    tile = out[t]
                else:
                    tile = ai[(rname, t)]
                cellim = Image.new("RGB", (cell, cell), bg)
                tmp = Image.new("RGBA", (cell, cell), (0, 0, 0, 0))
                tmp.paste(tile, (0, 0))
                if t != cell:
                    tmp = tmp.resize((cell, cell), Image.NEAREST)
                cellim.paste(tmp, (0, 0), tmp)
                sheet.paste(cellim, (pad + ci * (cell + pad), pad + ri * (cell + pad)))
        sheet.save(HERE / f"three-way-{bgname}.png")
        print("写出", f"three-way-{bgname}.png", sheet.size)


if __name__ == "__main__":
    main()
