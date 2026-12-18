#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""2026-12-18 用户反馈（第 3 项）：首页标题改回「炉火不熄」，国风毛笔火墨字、更紧凑，
副标题右下角写「超级打砖块」。本脚本只出概念效果图，不改游戏资源。

输出到 docs/design/2026-12-18-炉火不熄标题概念/：
- 炉火不熄-超级打砖块-首页效果图.png（合成真实首页背景）
- 炉火不熄-火墨标题-透明素材.png（透明背景的标题本体，1280×520）
用法：python scripts/preview-title-fire-concept.py
"""
from __future__ import annotations

import math
import random
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "docs/design/2026-12-18-炉火不熄标题概念"
BG_PATH = ROOT / "game/assets/v05/backgrounds/d03-shop-720x1280.jpg"
BRUSH_FONT = "C:/Windows/Fonts/STXINGKA.TTF"
SUB_FONT = "C:/Windows/Fonts/STXINGKA.TTF"

W, H = 1280, 520

# 四字紧凑排布：字号略有大小起伏，统一向右上带一点动势，字距收紧、略有错落。
CHARS = [
    ("炉", 326, 286, 208, -5.0),
    ("火", 300, 486, 224, 2.5),
    ("不", 292, 690, 214, -2.5),
    ("熄", 324, 906, 218, 3.5),
]


# ---------------------------------------------------------------------------
# 基础工具
# ---------------------------------------------------------------------------
def smooth_noise(w: int, h: int, cell: int, seed: int) -> np.ndarray:
    """低频平滑噪声（0~1），用于边缘起伏和火焰熔融色带。"""
    rng = np.random.default_rng(seed)
    nx = max(2, w // max(1, cell) + 2)
    ny = max(2, h // max(1, cell) + 2)
    small = rng.random((ny, nx)).astype(np.float32)
    im = Image.fromarray(np.clip(small * 255, 0, 255).astype(np.uint8), mode="L")
    im = im.resize((w, h), Image.Resampling.BICUBIC)
    return np.asarray(im, dtype=np.float32) / 255.0


def aniso_noise(w: int, h: int, nx: int, ny: int, seed: int) -> np.ndarray:
    """各向异性噪声：nx 小、ny 大时形成竖向飞白/火舌纹理。"""
    rng = np.random.default_rng(seed)
    small = rng.random((max(2, ny), max(2, nx))).astype(np.float32)
    im = Image.fromarray(np.clip(small * 255, 0, 255).astype(np.uint8), mode="L")
    im = im.resize((w, h), Image.Resampling.BICUBIC)
    return np.asarray(im, dtype=np.float32) / 255.0


def blur_f(arr: np.ndarray, radius: float) -> np.ndarray:
    if radius <= 0:
        return arr
    im = Image.fromarray(np.clip(arr * 255, 0, 255).astype(np.uint8), mode="L")
    im = im.filter(ImageFilter.GaussianBlur(radius))
    return np.asarray(im, dtype=np.float32) / 255.0


def smoothstep(e0: float, e1: float, x: np.ndarray) -> np.ndarray:
    t = np.clip((x - e0) / (e1 - e0), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def to_rgba(color: tuple[int, int, int], alpha: np.ndarray) -> Image.Image:
    h, w = alpha.shape
    arr = np.zeros((h, w, 4), dtype=np.uint8)
    arr[..., 0] = color[0]
    arr[..., 1] = color[1]
    arr[..., 2] = color[2]
    arr[..., 3] = np.clip(alpha * 255.0, 0, 255).astype(np.uint8)
    return Image.fromarray(arr, mode="RGBA")


def gradient_map(v: np.ndarray, stops: list[tuple[float, tuple[int, int, int]]]) -> np.ndarray:
    """按 0~1 的场 v 做多段颜色插值，返回 HxWx3 float 数组。"""
    h, w = v.shape
    flat = np.clip(v, 0.0, 1.0).ravel()
    xs = [s[0] for s in stops]
    out = np.empty((h * w, 3), dtype=np.float32)
    for c in range(3):
        ys = [float(s[1][c]) for s in stops]
        out[:, c] = np.interp(flat, xs, ys)
    return out.reshape(h, w, 3)


# ---------------------------------------------------------------------------
# 字形蒙版
# ---------------------------------------------------------------------------
def char_mask(char: str, size: int, cx: float, cy: float, rot: float) -> np.ndarray:
    font = ImageFont.truetype(BRUSH_FONT, size)
    probe = ImageDraw.Draw(Image.new("L", (8, 8), 0))
    bbox = probe.textbbox((0, 0), char, font=font, stroke_width=3)
    pad = 64
    w = bbox[2] - bbox[0] + pad * 2
    h = bbox[3] - bbox[1] + pad * 2
    m = Image.new("L", (w, h), 0)
    ImageDraw.Draw(m).text(
        (pad - bbox[0], pad - bbox[1]), char, font=font, fill=255, stroke_width=3, stroke_fill=255
    )
    m = m.rotate(rot, resample=Image.Resampling.BICUBIC, expand=True)
    layer = Image.new("L", (W, H), 0)
    layer.paste(m, (int(cx - m.width / 2), int(cy - m.height / 2)))
    return np.asarray(layer, dtype=np.float32) / 255.0


# ---------------------------------------------------------------------------
# 火焰
# ---------------------------------------------------------------------------
def add_flame_tongue(draw: ImageDraw.ImageDraw, cx: float, base_y: float, w: float, h: float,
                     sway: float, seed: int) -> None:
    """把一簇带分叉的弯火舌画进蒙版：主舌细长弯曲 + 一条小分叉，宽底藏在笔画里。"""
    rng = random.Random(seed)
    phase = rng.uniform(0.0, math.pi * 2.0)
    for ox, wh, hh, sw in [(rng.uniform(-0.34, 0.34), 0.46, rng.uniform(0.50, 0.66), sway * 0.7),
                           (0.0, 1.0, 1.0, sway)]:
        bx = cx + ox * w
        left, right = [], []
        for k in range(0, 23):
            t = k / 22.0  # 0 = 尖端，1 = 底部
            y = base_y - hh * h * (1.0 - t)
            prof = math.sin(math.pi * 0.5 * t) ** 1.55
            half = (w * wh * 0.5) * prof
            # 两条边各自摆动一点，火舌呈 S 形往上卷
            sway_l = sw * w * 0.42 * (1.0 - t) ** 1.25 * math.sin(math.pi * 1.15 * t + phase * 0.15)
            sway_r = sw * w * 0.42 * (1.0 - t) ** 1.25 * math.sin(math.pi * 1.15 * t + phase * 0.15) + half * 0.16 * math.sin(t * 6.0 + phase)
            left.append((bx + sway_l - half, y))
            right.append((bx + sway_r + half, y))
        draw.polygon(left + right[::-1], fill=255)


def build_flames(anchors: list[tuple[int, int, int, int, float]], seed: int) -> np.ndarray:
    """按锚点列表生成火焰蒙版（0~1）。锚点：(cx, base_y, w, h, sway)。"""
    layer = Image.new("L", (W, H), 0)
    d = ImageDraw.Draw(layer)
    rng = random.Random(seed)
    for index, (cx, base_y, w, h, sway) in enumerate(anchors):
        add_flame_tongue(d, cx, base_y, w, h, sway, seed * 31 + index)
        if rng.random() < 0.55:
            add_flame_tongue(d, cx + rng.uniform(-w * 0.5, w * 0.5), base_y, w * 0.72, h * rng.uniform(0.55, 0.78), sway * -0.6, seed * 53 + index)
    arr = np.asarray(layer, dtype=np.float32) / 255.0
    return np.clip(blur_f(arr, 1.0) * 1.3, 0.0, 1.0)


def colorize_flame(mask: np.ndarray, y_top: float, y_bottom: float) -> Image.Image:
    Y = np.mgrid[0:H, 0:W][0].astype(np.float32)
    v = np.clip((Y - y_top) / max(1.0, y_bottom - y_top), 0.0, 1.0)
    tex = aniso_noise(W, H, W // 14, H // 30, 91) - 0.5
    v = np.clip(v + tex * 0.16, 0.0, 1.0)
    col = gradient_map(v, [
        (0.0, (255, 244, 190)),
        (0.26, (255, 198, 88)),
        (0.52, (250, 122, 40)),
        (0.76, (214, 58, 20)),
        (1.0, (146, 28, 12)),
    ])
    arr = np.zeros((H, W, 4), dtype=np.uint8)
    arr[..., :3] = np.clip(col, 0, 255).astype(np.uint8)
    arr[..., 3] = np.clip(mask * 255.0, 0, 255).astype(np.uint8)
    return Image.fromarray(arr, mode="RGBA")


def bottom_anchor(mask: np.ndarray, x: int, band: int = 8) -> int | None:
    col = mask[:, max(0, x - band):min(W, x + band + 1)].max(axis=1)
    ys = np.where(col > 0.35)[0]
    return int(ys.max()) if len(ys) > 0 else None


def sparks_layer(seed: int) -> Image.Image:
    rng = random.Random(seed)
    layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    for i in range(96):
        x = rng.uniform(120, 1170)
        y = rng.uniform(46, 452)
        # 越靠近标题中段火星越密
        if abs(x - 640) > 480 and rng.random() < 0.6:
            continue
        big = rng.random() < 0.14
        s = rng.uniform(2.2, 5.2) * (1.9 if big else 1.0)
        pick = i % 4
        if pick == 0:
            color = (255, 246, 198)
        elif pick == 1:
            color = (255, 204, 104)
        elif pick == 2:
            color = (250, 140, 52)
        else:
            color = (214, 70, 28)
        alpha = int(rng.uniform(170, 245))
        if i % 2 == 0:
            d.line(
                (x, y, x + rng.uniform(2, 7), y - rng.uniform(7, 20)),
                fill=color + (alpha,), width=max(2, int(s * 0.7)),
            )
        else:
            d.ellipse((x - s / 2, y - s / 2, x + s / 2, y + s / 2), fill=color + (alpha,))
        if big:
            r = s * 1.9
            d.ellipse((x - r, y - r, x + r, y + r), fill=color + (46,))
    return layer


# ---------------------------------------------------------------------------
# 主渲染
# ---------------------------------------------------------------------------
def render_fire_title() -> Image.Image:
    # 1. 字形蒙版合并
    base = np.zeros((H, W), dtype=np.float32)
    for char, size, cx, cy, rot in CHARS:
        base = np.maximum(base, char_mask(char, size, cx, cy, rot))

    # 2. 毛笔边缘：先用低频噪声扰动边界，形成不平整的笔锋。
    n_edge = smooth_noise(W, H, 9, 11)
    rough = smoothstep(0.30, 0.62, blur_f(base, 1.8) + (n_edge - 0.5) * 0.34)

    # 3. 飞白：竖向纤维纹理主要在笔画边缘和末端擦出枯笔丝。
    fiber = aniso_noise(W, H, W // 4, H // 30, 77)
    fiber = blur_f(fiber, 0.6)
    interior = blur_f(rough, 6.0)
    edge_band = np.clip(1.0 - interior * 1.45, 0.0, 1.0)
    dry = np.clip((fiber - 0.47) * 2.7, 0.0, 1.0) * edge_band
    holes = np.clip((fiber - 0.73) * 4.0, 0.0, 1.0) * 0.30
    fill_mask = np.clip(rough * (1.0 - 0.80 * dry) * (1.0 - holes), 0.0, 1.0)

    # 4. 火焰色带：顶部亮金 → 中段橙 → 底部深红，叠加熔融纹理。
    Y, X = np.mgrid[0:H, 0:W].astype(np.float32)
    v = np.clip((Y - 58.0) / 296.0, 0.0, 1.0)
    melt = smooth_noise(W, H, 58, 23) - 0.5
    vein = aniso_noise(W, H, W // 30, H // 8, 31) - 0.5
    vv = np.clip(v + melt * 0.32 + vein * 0.26, 0.0, 1.0)
    color = gradient_map(vv, [
        (0.0, (255, 248, 202)),
        (0.14, (255, 216, 106)),
        (0.30, (255, 156, 48)),
        (0.50, (236, 88, 24)),
        (0.70, (196, 40, 16)),
        (0.88, (134, 22, 10)),
        (1.0, (92, 14, 8)),
    ])

    # 亮筋：笔画内部流动的金色火芯
    glow_vein = np.clip((smooth_noise(W, H, 24, 47) - 0.58) * 3.2, 0.0, 1.0)
    color = color * (1.0 - 0.40 * glow_vein[..., None]) + np.array([255, 226, 132], dtype=np.float32) * 0.40 * glow_vein[..., None]

    # 5. 立体感：左上高光、右下暗部（模拟笔画受火光照亮的厚度）
    mb = blur_f(fill_mask, 2.2)
    shifted = np.roll(np.roll(mb, 4, axis=0), 3, axis=1)
    hi = np.clip((mb - shifted) * 5.0, 0.0, 1.0)
    dark = np.clip((shifted - mb) * 4.2, 0.0, 1.0)
    sheen = 0.55 + 0.45 * aniso_noise(W, H, W // 6, H // 26, 53)
    hi = hi * sheen
    color = color * (1.0 - 0.62 * hi[..., None]) + np.array([255, 248, 204], dtype=np.float32) * 0.62 * hi[..., None]
    color = color * (1.0 - 0.55 * dark[..., None]) + np.array([90, 15, 8], dtype=np.float32) * 0.55 * dark[..., None]

    canvas = Image.new("RGBA", (W, H), (0, 0, 0, 0))

    # 6. 外发光（火光晕）
    glow_wide = blur_f(base, 30.0) * 0.34
    glow_near = blur_f(base, 13.0) * 0.48
    canvas.alpha_composite(to_rgba((255, 86, 24), glow_wide))
    canvas.alpha_composite(to_rgba((255, 120, 38), glow_near))

    # 7. 深红描边 + 投影
    outline = smoothstep(0.16, 0.40, blur_f(base, 3.2))
    shadow = np.roll(np.roll(blur_f(outline, 5.0), 7, axis=0), 4, axis=1) * 0.60
    canvas.alpha_composite(to_rgba((26, 12, 8), shadow))
    canvas.alpha_composite(to_rgba((112, 22, 10), outline))

    # 8. 锚定在笔画底部的火舌（后层）：宽底埋在笔画内，只让弯曲的尖端从笔画下缘冒出
    anchors_back: list[tuple[int, int, int, int, float]] = []
    for x, w, h, sway in [
        (206, 46, 92, -0.85), (318, 42, 76, 0.8), (424, 48, 98, -0.7),
        (544, 44, 86, 0.75), (648, 44, 78, -0.8), (776, 42, 82, 0.85),
        (882, 46, 92, -0.6), (1012, 44, 84, 0.8),
    ]:
        by = bottom_anchor(base, x)
        if by is not None:
            anchors_back.append((x, by - 16, w, h, sway))
    flame_mask_back = build_flames(anchors_back, 301)
    canvas.alpha_composite(colorize_flame(flame_mask_back * 0.95, 262.0, 444.0))

    # 9. 字身
    fill_arr = np.zeros((H, W, 4), dtype=np.uint8)
    fill_arr[..., :3] = np.clip(color, 0, 255).astype(np.uint8)
    fill_arr[..., 3] = np.clip(blur_f(fill_mask, 0.35) * 258.0, 0, 255).astype(np.uint8)
    canvas.alpha_composite(Image.fromarray(fill_arr, mode="RGBA"))

    # 10. 少量前层小火舌：从笔画内部探出来，像笔画正在燃烧
    front_anchors: list[tuple[int, int, int, int, float]] = []
    for x, w, h, sway in [(356, 28, 48, 0.7), (604, 28, 50, -0.6), (842, 28, 48, 0.6)]:
        by = bottom_anchor(base, x)
        if by is not None:
            front_anchors.append((x, by - 10, w, h, sway))
    flame_mask_front = build_flames(front_anchors, 411)
    canvas.alpha_composite(colorize_flame(flame_mask_front * 0.72, 296.0, 436.0))

    # 11. 飞溅火星
    canvas.alpha_composite(sparks_layer(521))

    # 12. 右下角副标题「超级打砖块」
    sub = "超级打砖块"
    sub_size = 56
    sub_font = ImageFont.truetype(SUB_FONT, sub_size)
    spacing = 5
    widths = [sub_font.getlength(ch) for ch in sub]
    total_w = sum(widths) + spacing * (len(sub) - 1)
    sub_right = 1208
    sub_cy = 470
    ascent, descent = sub_font.getmetrics()
    sub_top = sub_cy - (ascent + descent) / 2

    # 副标题左侧：一小段暖色火光点缀（不用独立火舌，避免像图标）
    sub_glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    gd = ImageDraw.Draw(sub_glow)
    gd.ellipse((sub_right - total_w - 60, sub_cy - 22, sub_right - total_w + 20, sub_cy + 22), fill=(255, 128, 44, 54))
    sub_glow = sub_glow.filter(ImageFilter.GaussianBlur(14))
    canvas.alpha_composite(sub_glow)

    sub_layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    sd = ImageDraw.Draw(sub_layer)

    def draw_sub(offset: tuple[int, int], fill: tuple[int, int, int, int], stroke: tuple[int, int, int, int], sw: int):
        cx = sub_right - total_w + offset[0]
        for ch, cw in zip(sub, widths):
            sd.text((cx, sub_top + offset[1]), ch, font=sub_font, fill=fill, stroke_width=sw, stroke_fill=stroke)
            cx += cw + spacing

    draw_sub((3, 5), (22, 9, 5, 170), (22, 9, 5, 170), 4)
    draw_sub((0, 0), (104, 24, 12, 255), (92, 20, 10, 255), 4)
    draw_sub((0, 0), (255, 234, 170, 255), (255, 234, 170, 255), 0)
    canvas.alpha_composite(sub_layer)

    # 副标题周围几点火星
    rng = random.Random(733)
    extra = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ed = ImageDraw.Draw(extra)
    for _ in range(16):
        x = rng.uniform(sub_right - total_w - 52, sub_right + 2)
        y = rng.uniform(sub_cy - 34, sub_cy + 34)
        s = rng.uniform(2.0, 4.2)
        col = (255, 238, 176) if rng.random() < 0.5 else (250, 150, 56)
        ed.ellipse((x - s / 2, y - s / 2, x + s / 2, y + s / 2), fill=col + (int(rng.uniform(150, 230)),))
    canvas.alpha_composite(extra)
    return canvas


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    title = render_fire_title()
    title_path = OUT / "炉火不熄-火墨标题-透明素材.png"
    title.save(title_path, optimize=True)

    bg = Image.open(BG_PATH).convert("RGB").resize((1280, 2276), Image.Resampling.LANCZOS)
    preview = bg.crop((0, 40, 1280, 40 + 760)).convert("RGBA")
    # 标题本体放在首页上半部（对应 720×1280 设计坐标 y≈432 附近）
    preview.alpha_composite(title, (0, 80))
    preview.convert("RGB").save(OUT / "炉火不熄-超级打砖块-首页效果图.png", optimize=True)
    print("ok", OUT)


if __name__ == "__main__":
    main()
