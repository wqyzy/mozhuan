#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""2026-12-18 首页标题「铁匠打砖块」+ 副标题「炉火不熄」五版设计预览。

不修改游戏资源，只把五版效果图与总览页输出到 docs/design/2026-12-18-首页标题五版设计/。
用法：python scripts/preview-title-designs.py
"""
from __future__ import annotations

import json
import math
import random
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "docs/design/2026-12-18-首页标题五版设计"
BG_PATH = ROOT / "game/assets/v05/backgrounds/d03-shop-720x1280.jpg"
TITLE_FONT = "C:/Windows/Fonts/STXINGKA.TTF"
SUB_FONT = str(ROOT / "game/assets/v05/fonts/NotoSerifSC-Subset-Bold-cocos.ttf")

W, H = 1280, 760
INK_TOP = (64, 52, 44)
INK_BOTTOM = (26, 22, 20)
OUTLINE_COLOR = (252, 243, 222, 255)
SHADOW_COLOR = (14, 10, 8, 170)
GOLD = (246, 202, 110)
EMBER_DARK = (168, 82, 42)
EMBER = (217, 120, 54)
EMBER_LIGHT = (242, 163, 58)
EMBER_GLOW = (255, 226, 163)
FLAME_OUTER = (168, 82, 42)
FLAME = (217, 120, 54)
FLAME_INNER = (242, 163, 58)
FLAME_CORE = (255, 226, 163)


def bg_canvas(seed: int = 0) -> Image.Image:
    bg = Image.open(BG_PATH).convert("RGB").resize((1280, 2276), Image.Resampling.LANCZOS)
    # 对应游戏 720×1280 设计坐标中 y≈610…230 的标题区域（2 倍图）。
    crop = bg.crop((0, 60, 1280, 60 + H)).convert("RGBA")
    return crop


def char_mask(char: str, size: int, bold: int, stroke: int = 0) -> Image.Image:
    pad = bold + stroke + 14
    font = ImageFont.truetype(TITLE_FONT, size)
    probe = Image.new("L", (8, 8), 0)
    bbox = ImageDraw.Draw(probe).textbbox((0, 0), char, font=font, stroke_width=bold + stroke)
    w = bbox[2] - bbox[0] + pad * 2
    h = bbox[3] - bbox[1] + pad * 2
    mask = Image.new("L", (w, h), 0)
    d = ImageDraw.Draw(mask)
    total = bold + stroke
    d.text((pad - bbox[0], pad - bbox[1]), char, font=font, fill=255, stroke_width=total, stroke_fill=255)
    return mask


def render_char(char: str, size: int, angle: float = 0.0, bold: int = 5, outline: int = 9) -> tuple[Image.Image, Image.Image, Image.Image]:
    """返回 (shadow, outline, fill) 三层同尺寸 RGBA 图。"""
    o_mask = char_mask(char, size, bold, outline).rotate(angle, resample=Image.Resampling.BICUBIC, expand=True)
    f_mask = char_mask(char, size, bold, 0).rotate(angle, resample=Image.Resampling.BICUBIC, expand=True)
    # 两层对齐中心
    w = max(o_mask.width, f_mask.width)
    h = max(o_mask.height, f_mask.height)
    outline_img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    o_put = Image.new("RGBA", o_mask.size, OUTLINE_COLOR)
    outline_img.alpha_composite(_with_alpha(o_put, o_mask), ((w - o_mask.width) // 2, (h - o_mask.height) // 2))
    fill_img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    tex = ink_texture(f_mask.size, seed=hash(char) & 0xffff)
    f_put = Image.new("RGBA", f_mask.size, (0, 0, 0, 0))
    f_put.paste(tex.convert("RGBA"), (0, 0))
    fill_img.alpha_composite(_with_alpha(f_put, f_mask), ((w - f_mask.width) // 2, (h - f_mask.height) // 2))
    shadow_img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    shadow_img.paste(SHADOW_COLOR, (0, 0), outline_img.split()[3])
    shadow_img = shadow_img.filter(ImageFilter.GaussianBlur(4))
    return shadow_img, outline_img, fill_img


def _with_alpha(color_img: Image.Image, mask: Image.Image) -> Image.Image:
    out = color_img.copy()
    out.putalpha(mask)
    return out


def ink_texture(size: tuple[int, int], seed: int) -> Image.Image:
    w, h = size
    rng = random.Random(seed)
    tex = Image.new("RGB", (w, h))
    px = tex.load()
    for y in range(h):
        t = y / max(1, h - 1)
        base = tuple(int(INK_TOP[i] + (INK_BOTTOM[i] - INK_TOP[i]) * t) for i in range(3))
        for x in range(w):
            grain = rng.uniform(-10, 10)
            tint = math.sin(x * 0.05 + y * 0.08) * 5
            px[x, y] = (
                max(0, min(255, int(base[0] + grain + tint))),
                max(0, min(255, int(base[1] + grain + tint * 0.4))),
                max(0, min(255, int(base[2] + grain - tint * 0.5))),
            )
    return tex


def paste_char(canvas, shadow_layer, outline_layer, fill_layer, char, size, cx, cy, angle=0.0, bold=5, outline=9):
    sh, ol, fi = render_char(char, size, angle, bold, outline)
    x = int(cx - sh.width / 2)
    y = int(cy - sh.height / 2)
    shadow_layer.alpha_composite(sh, (x + 4, y + 8))
    outline_layer.alpha_composite(ol, (x, y))
    fill_layer.alpha_composite(fi, (x, y))


def compose_char_layers(canvas: Image.Image, chars: list[tuple[str, int, int, int, float]], bold=5, outline=9, shadow_blur=4):
    shadow = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    outline_layer = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    fill_layer = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    for char, size, cx, cy, angle in chars:
        paste_char(canvas, shadow, outline_layer, fill_layer, char, size, cx, cy, angle, bold, outline)
    shadow = shadow.filter(ImageFilter.GaussianBlur(shadow_blur))
    canvas.alpha_composite(shadow)
    canvas.alpha_composite(outline_layer)
    canvas.alpha_composite(fill_layer)


def draw_flame_backdrop(canvas: Image.Image, cx: float, cy: float, width: float, height: float, seed: int = 1):
    """在副标题文字后面画柔和火焰：暖色光晕 + 小火舌 + 上升火星，接近游戏内 FlameTitle 的层次但更克制。"""
    rng = random.Random(seed)
    # 1. 背后暖色柔光
    glow = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    gx0, gy0, gx1, gy1 = cx - width * 0.55, cy - height * 0.62, cx + width * 0.55, cy + height * 0.5
    gd.ellipse((gx0, gy0, gx1, gy1), fill=(255, 160, 70, 96))
    glow = glow.filter(ImageFilter.GaussianBlur(14))
    canvas.alpha_composite(glow)

    layer = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    layers = [(FLAME_OUTER, 1.0, 1.0, 165), (FLAME, 0.95, 0.86, 205), (FLAME_INNER, 0.74, 0.6, 235), (FLAME_CORE, 0.46, 0.34, 255)]
    count = 7
    for li, (color, hs, ws, alpha) in enumerate(layers):
        for i in range(count):
            u = (i + 0.5) / count - 0.5
            bx = cx + u * width * 0.86
            h = height * hs * (0.52 + 0.42 * rng.random())
            w = (width / count) * ws * 1.15
            base_y = cy + height * 0.24
            pts = []
            for k in range(9):
                t = k / 8
                prof = math.pow(math.sin(math.pi * math.pow(t, 0.62)), 0.9)
                sway = math.sin(t * 3.4 + i * 1.9 + li * 0.7) * w * 0.42 * t * t
                pts.append((bx + sway - prof * w * 0.5, base_y - t * h))
            for k in range(8, -1, -1):
                t = k / 8
                prof = math.pow(math.sin(math.pi * math.pow(t, 0.62)), 0.9)
                sway = math.sin(t * 3.4 + i * 1.9 + li * 0.7) * w * 0.42 * t * t
                pts.append((bx + sway + prof * w * 0.5, base_y - t * h))
            d.polygon(pts, fill=color + (alpha,))
    # 底部一条暖色火根
    d.ellipse((cx - width * 0.5, cy + height * 0.12, cx + width * 0.5, cy + height * 0.4), fill=FLAME_OUTER + (170,))
    canvas.alpha_composite(layer)

    # 2. 上方飘起的小火星
    embers = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    ed = ImageDraw.Draw(embers)
    for i in range(10):
        ex = cx + rng.uniform(-width * 0.55, width * 0.55)
        ey = cy - height * rng.uniform(0.42, 0.95)
        s = rng.uniform(3.0, 6.5)
        color = FLAME_CORE if i % 2 == 0 else FLAME_INNER
        ed.rectangle((ex - s / 2, ey - s / 2, ex + s / 2, ey + s / 2), fill=color + (int(rng.uniform(150, 235)),))
    canvas.alpha_composite(embers)


def draw_subtitle(canvas: Image.Image, cx: float, cy: float, text="炉火不熄", font_size=58, outline=10, seed=1, flame_scale=1.0, letter_spacing=6):
    width = len(text) * (font_size + letter_spacing) + 36
    height = font_size * 1.42 * flame_scale
    draw_flame_backdrop(canvas, cx, cy, width, height, seed)
    font = ImageFont.truetype(SUB_FONT, font_size)
    layer = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    probe = Image.new("L", (8, 8), 0)
    # 逐字排布，允许设定字距，读起来更舒展
    widths = []
    for ch in text:
        b = ImageDraw.Draw(probe).textbbox((0, 0), ch, font=font, stroke_width=outline)
        widths.append((b[2] - b[0], b[1], b[3] - b[1], b[0], b[2]))
    total = sum(w for w, *_ in widths) + letter_spacing * (len(text) - 1)
    x_cursor = cx - total / 2
    # 文字整体垂直中心对齐
    sample = ImageDraw.Draw(probe).textbbox((0, 0), text, font=font, stroke_width=outline)
    top_off = sample[1]
    for ch, (w, top, h, bx0, bx1) in zip(text, widths):
        x = x_cursor - bx0
        y = cy - h / 2 - top
        d.text((x + 3, y + 6), ch, font=font, fill=(30, 18, 12, 190), stroke_width=outline, stroke_fill=(30, 18, 12, 190))
        d.text((x, y), ch, font=font, fill=EMBER_DARK + (255,), stroke_width=outline, stroke_fill=(58, 40, 28, 255))
        d.text((x, y), ch, font=font, fill=GOLD + (255,))
        x_cursor += w + letter_spacing
    hi = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    hd = ImageDraw.Draw(hi)
    x_cursor = cx - total / 2
    for ch, (w, top, h, bx0, bx1) in zip(text, widths):
        hd.text((x_cursor - bx0, cy - h / 2 - top - 2), ch, font=font, fill=EMBER_GLOW + (135,))
        x_cursor += w + letter_spacing
    hi = hi.filter(ImageFilter.GaussianBlur(0.6))
    layer.alpha_composite(hi)
    canvas.alpha_composite(layer)


def draw_ember_trail(canvas: Image.Image, points: list[tuple[float, float, float]], seed: int = 3):
    """points: [(x, y, radius)] 沿途画一串渐隐/渐小的火星。"""
    rng = random.Random(seed)
    layer = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    for i, (x, y, r) in enumerate(points):
        alpha = int(210 * (1 - i / max(1, len(points) - 1)) ** 0.8 + 30)
        color = FLAME_CORE if i % 3 == 0 else (FLAME_INNER if i % 3 == 1 else FLAME)
        d.ellipse((x - r, y - r, x + r, y + r), fill=color + (alpha,))
    canvas.alpha_composite(layer)


def draw_spark_burst(canvas: Image.Image, cx: float, cy: float, radius: float, count: int = 18, seed: int = 5, up_only=False):
    rng = random.Random(seed)
    layer = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    for i in range(count):
        ang = rng.uniform(-math.pi * 0.95, -math.pi * 0.05) if up_only else rng.uniform(0, math.pi * 2)
        dist = radius * rng.uniform(0.35, 1.0)
        x = cx + math.cos(ang) * dist
        y = cy + math.sin(ang) * dist * (0.9 if not up_only else 0.85)
        s = rng.uniform(2.5, 7.0)
        color = FLAME_CORE if i % 2 == 0 else FLAME_INNER
        d.rectangle((x - s / 2, y - s / 2, x + s / 2, y + s / 2), fill=color + (int(rng.uniform(140, 245)),))
    canvas.alpha_composite(layer)


def brush_stroke(canvas: Image.Image, pts: list[tuple[float, float]], width_start: float, width_end: float, color=(44, 34, 28, 220)):
    """把折线平滑成一条带起收笔与粗细变化的毛笔横画/飞白。"""
    layer = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)

    def interp(t: float) -> tuple[float, float]:
        idx = t * (len(pts) - 1)
        i0 = int(idx)
        i1 = min(len(pts) - 1, i0 + 1)
        f = idx - i0
        return (pts[i0][0] + (pts[i0 + 1 if i1 > i0 else i0][0] - pts[i0][0]) * f,
                pts[i0][1] + (pts[i1][1] - pts[i0][1]) * f)

    n = 140
    top: list[tuple[float, float]] = []
    bottom: list[tuple[float, float]] = []
    for i in range(n):
        t = i / (n - 1)
        x, y = interp(t)
        x2, y2 = interp(min(1.0, t + 0.01))
        xp, yp = interp(max(0.0, t - 0.01))
        dx, dy = x2 - xp, y2 - yp
        length = math.hypot(dx, dy) or 1.0
        nx, ny = -dy / length, dx / length
        w = width_start + (width_end - width_start) * t
        # 起笔略顿、收笔渐尖，中段有轻微纸纹起伏
        taper = (0.55 + 0.45 * math.sin(math.pi * min(1.0, t * 1.15)) ** 0.45) * (1.0 - 0.55 * t * t)
        grain = 1 + 0.08 * math.sin(t * 37.0) + 0.05 * math.sin(t * 91.0 + 1.3)
        hw = max(1.0, w * taper * grain / 2)
        top.append((x + nx * hw, y + ny * hw))
        bottom.append((x - nx * hw, y - ny * hw))
    d.polygon(top + list(reversed(bottom)), fill=color)
    # 飞白：沿笔画擦出几道细窄的浅色纹理
    base = layer.crop((0, 0, canvas.size[0], canvas.size[1]))
    mask = Image.new("L", canvas.size, 255)
    md = ImageDraw.Draw(mask)
    rng = random.Random(11)
    for _ in range(6):
        t0 = rng.uniform(0.18, 0.72)
        t1 = min(0.94, t0 + rng.uniform(0.08, 0.22))
        strip = []
        for k in range(12):
            t = t0 + (t1 - t0) * k / 11
            x, y = interp(t)
            off = rng.uniform(-0.28, 0.28) * width_start
            strip.append((x, y + off))
        md.line(strip, fill=70, width=2)
    alpha = base.split()[3]
    combined = Image.composite(mask, Image.new("L", canvas.size, 0), alpha)
    base.putalpha(combined)
    canvas.alpha_composite(base)


# ---------------------------------------------------------------------------
# 五版设计
# ---------------------------------------------------------------------------
def render_v1() -> Image.Image:
    """V1 剑势上扬：统一向右上斜 7°，字大小按大-小-大-小-大，沿上升斜线排布；两翼火星流汇入下面小字。"""
    canvas = bg_canvas()
    # 上升方向的微弱火星轨迹，强化“起势”动线
    draw_ember_trail(canvas, [(120 + i * 70, 360 - i * 12 + math.sin(i * 0.8) * 6, 3.8) for i in range(16)], seed=10)
    chars = [
        ("铁", 250, 154, 334, 7),
        ("匠", 192, 382, 298, 7),
        ("打", 270, 610, 264, 7),
        ("砖", 194, 838, 228, 7),
        ("块", 254, 1070, 194, 7),
    ]
    compose_char_layers(canvas, chars, bold=5, outline=10)
    draw_subtitle(canvas, 640, 570, "炉火不熄", font_size=58, seed=11)
    left_trail = []
    right_trail = []
    for i in range(16):
        t = i / 15
        x = 220 + (466 - 220) * t
        y = 452 + (572 - 452) * (t ** 1.5) + math.sin(t * math.pi) * 24
        left_trail.append((x, y, 6.4 * (1 - t) + 1.5))
        x2 = 1070 - (1070 - 814) * t
        y2 = 400 + (572 - 400) * (t ** 1.5) + math.sin(t * math.pi) * 24
        right_trail.append((x2, y2, 6.4 * (1 - t) + 1.5))
    draw_ember_trail(canvas, left_trail, seed=31)
    draw_ember_trail(canvas, right_trail, seed=32)
    draw_spark_burst(canvas, 640, 506, 48, count=12, seed=14, up_only=False)
    return canvas


def render_v2() -> Image.Image:
    """V2 锤击节奏：所有字统一向右下压 5°（锤落方向），高-低-高-低-高阶梯错位；小字如铁砧，火花从砧面向上溅入标题凹槽。"""
    canvas = bg_canvas()
    chars = [
        ("铁", 250, 158, 262, -5),
        ("匠", 206, 384, 328, -5),
        ("打", 280, 612, 256, -5),
        ("砖", 208, 840, 328, -5),
        ("块", 258, 1070, 268, -5),
    ]
    compose_char_layers(canvas, chars, bold=5, outline=10)
    # 两枚“锤击”火星徽记点在“打”“块”右下
    draw_spark_burst(canvas, 648, 376, 42, count=10, seed=21, up_only=False)
    draw_spark_burst(canvas, 1084, 398, 36, count=9, seed=22, up_only=False)
    # 副标题像铁砧一样居中放在凹槽（“打/砖”下方），下面垫一条厚墨砧线，火花向上喷向主标题
    brush_stroke(canvas, [(370, 612), (910, 612)], 34, 24, color=(38, 29, 24, 200))
    draw_subtitle(canvas, 640, 568, "炉火不熄", font_size=58, seed=23)
    draw_spark_burst(canvas, 640, 486, 92, count=20, seed=24, up_only=True)
    return canvas


def render_v3() -> Image.Image:
    """V3 中轴拱卫：中间“打”最大正立，左右两侧按同一角度向中心倾斜（左上扬/右上压），拱成炉口；小字是炉膛火种，火光直向上冲“打”。"""
    canvas = bg_canvas()
    chars = [
        ("铁", 236, 152, 318, 7),
        ("匠", 204, 384, 270, 4),
        ("打", 296, 626, 244, 0),
        ("砖", 204, 858, 270, -4),
        ("块", 238, 1082, 318, -7),
    ]
    compose_char_layers(canvas, chars, bold=5, outline=10)
    # 副标题正对“打”字下方，火光从砧台向上喷到“打”底
    draw_ember_trail(canvas, [(626 + math.sin(i * 0.9) * 12, 486 - i * 8, 5.5 - i * 0.25) for i in range(13)], seed=41)
    draw_subtitle(canvas, 626, 572, "炉火不熄", font_size=56, seed=42)
    draw_spark_burst(canvas, 626, 500, 70, count=16, seed=43, up_only=True)
    return canvas


def render_v4() -> Image.Image:
    """V4 墨笔托底：整排字统一略向右上抬 3°，下方一条明显长飞白墨线从左下托到右上，小字嵌在墨线上、火星沿墨线向右上滑。"""
    canvas = bg_canvas()
    chars = [
        ("铁", 242, 170, 304, 3),
        ("匠", 222, 392, 288, 3),
        ("打", 268, 614, 272, 3),
        ("砖", 228, 838, 256, 3),
        ("块", 250, 1058, 238, 3),
    ]
    compose_char_layers(canvas, chars, bold=5, outline=10)
    # 长飞白墨线：从标题下方左侧一路托到右上，明显露在字外
    stroke_pts = [(90 + i * 29, 480 - i * 2.1 + math.sin(i * 0.32) * 5) for i in range(39)]
    brush_stroke(canvas, stroke_pts, 40, 16, color=(34, 26, 21, 225))
    brush_stroke(canvas, [(x, y + 12) for x, y in stroke_pts], 12, 4, color=(34, 26, 21, 110))
    # 小字像被墨线托住的火种，坐在墨线偏左段
    draw_subtitle(canvas, 456, 470, "炉火不熄", font_size=56, seed=51)
    trail = []
    for i in range(18):
        t = i / 17
        x = 706 + (1160 - 706) * t
        y = 462 - t * 58 - math.sin(t * math.pi) * 14
        trail.append((x, y, 6.8 * (1 - t) + 1.4))
    draw_ember_trail(canvas, trail, seed=52)
    draw_spark_burst(canvas, 668, 476, 42, count=10, seed=53, up_only=False)
    return canvas


def render_v5() -> Image.Image:
    """V5 炉门对框：两端“铁”“块”放大正立如炉门柱，中间三字明显更小、统一向右上挑 5°；中间用暖火线串成炉口，小字做成炉膛里的发光铭牌。"""
    canvas = bg_canvas()
    # 中间三字后的炉膛暖光与贯穿火线
    glow = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    gd.ellipse((300, 300, 960, 520), fill=(255, 150, 70, 46))
    gd.ellipse((400, 340, 860, 480), fill=(255, 190, 100, 34))
    glow = glow.filter(ImageFilter.GaussianBlur(20))
    canvas.alpha_composite(glow)
    draw_ember_trail(canvas, [(300 + i * 36, 430 - i * 3.4 + math.sin(i * 0.7) * 3, 4.2) for i in range(20)], seed=61)
    chars = [
        ("铁", 312, 162, 300, 0),
        ("匠", 186, 392, 284, 5),
        ("打", 246, 614, 258, 5),
        ("砖", 188, 836, 280, 5),
        ("块", 314, 1084, 296, 0),
    ]
    compose_char_layers(canvas, chars, bold=5, outline=10)
    # 小字作为炉膛铭牌：底部垫一块深色墨牌，再叠火苗文字
    plate = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    pd = ImageDraw.Draw(plate)
    pd.rounded_rectangle((422, 512, 866, 630), radius=18, fill=(28, 20, 16, 205))
    pd.rounded_rectangle((422, 512, 866, 630), radius=18, outline=(198, 148, 84, 230), width=4)
    canvas.alpha_composite(plate)
    draw_subtitle(canvas, 644, 568, "炉火不熄", font_size=52, seed=62, flame_scale=0.8)
    # 铭牌两端向上冒出的火星，连到中间三字下沿
    draw_spark_burst(canvas, 462, 506, 42, count=10, seed=63, up_only=True)
    draw_spark_burst(canvas, 828, 506, 42, count=10, seed=64, up_only=True)
    return canvas


DESIGNS = [
    {
        "id": "v1",
        "file": "v1-剑势上扬.png",
        "title": "V1 · 剑势上扬（统一斜度）",
        "rule": "五个字统一向右上斜 7°，大小按「大-小-大-小-大」排布，沿一条上升斜线错落，像锤子起势。",
        "subtitle": "「炉火不熄」居中置于标题下方，左右两道火星弧线从「铁」「块」下方汇到小字两端，像被标题的火势托住。",
        "render": render_v1,
    },
    {
        "id": "v2",
        "file": "v2-锤击节奏.png",
        "title": "V2 · 锤击节奏（统一下压 + 高低错位）",
        "rule": "所有字统一向右下压 5°（锤落方向），字高按「高-低-高-低-高」阶梯错位，错位幅度受控，不各歪各的。",
        "subtitle": "小字像铁砧一样落在「打 / 砖」下方凹槽，画一条墨线当砧面，火花从砧面向上溅入主标题底部。",
        "render": render_v2,
    },
    {
        "id": "v3",
        "file": "v3-中轴拱卫.png",
        "title": "V3 · 中轴拱卫（对称内倾）",
        "rule": "中间「打」最大且正立，左右各两字按同一角度向中心倾斜（左扬右压），形成一座拱形炉口，视觉重心稳在中间。",
        "subtitle": "「炉火不熄」正对「打」字下方，火光从砧台直向上冲到「打」字底部，小字成为整座炉口的火种。",
        "render": render_v3,
    },
    {
        "id": "v4",
        "file": "v4-墨笔托底.png",
        "title": "V4 · 墨笔托底（长飞白 + 火星滑轨）",
        "rule": "整排字统一略向右上抬 3°；下方一笔长飞白墨线从左下托到右上，给大小相近的字一个共同基座。",
        "subtitle": "「炉火不熄」嵌在墨线偏左下方，火星从字旁沿墨线向右上方滑行，小字与主标题由同一条墨线串在一起。",
        "render": render_v4,
    },
    {
        "id": "v5",
        "file": "v5-炉门对框.png",
        "title": "V5 · 炉门对框（两端正立 + 中间上挑）",
        "rule": "两端「铁」「块」放大正立当炉门柱，中间三字明显更小并统一向右上挑 5°；一条暖火线穿过中间，围出炉口。",
        "subtitle": "小字做成炉膛里的深色发光铭牌，两端火星向上连到「匠 / 砖」，像炉门里透出的火。",
        "render": render_v5,
    },
]


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    entries = []
    for item in DESIGNS:
        image = item["render"]()
        path = OUT / item["file"]
        image.convert("RGB").save(path, optimize=True)
        entries.append({k: item[k] for k in ("id", "file", "title", "rule", "subtitle")})
    (OUT / "designs.json").write_text(json.dumps(entries, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    # HTML 总览
    cards = "\n".join(
        f"""    <section class="card">
      <h2>{e['title']}</h2>
      <img src="{e['file']}" alt="{e['title']}" />
      <p><b>排布规则：</b>{e['rule']}</p>
      <p><b>与小字呼应：</b>{e['subtitle']}</p>
    </section>"""
        for e in entries
    )
    html = f"""<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8" />
<title>铁匠打砖块 · 首页标题五版设计预览</title>
<style>
  body {{ margin: 0; background: #17120f; color: #f3e7d2; font-family: "Microsoft YaHei", "PingFang SC", sans-serif; }}
  header {{ padding: 24px 32px 8px; }}
  header h1 {{ margin: 0 0 8px; font-size: 26px; color: #f0c568; }}
  header p {{ margin: 0; color: #cbb99f; font-size: 14px; line-height: 1.6; }}
  main {{ display: grid; gap: 22px; padding: 20px 32px 40px; max-width: 1380px; margin: 0 auto; }}
  .card {{ background: #221a15; border: 1px solid #4b3826; border-radius: 12px; padding: 16px; }}
  .card h2 {{ margin: 0 0 12px; font-size: 20px; color: #f2c36b; }}
  .card img {{ width: 100%; height: auto; border-radius: 8px; display: block; }}
  .card p {{ margin: 10px 0 0; font-size: 14px; line-height: 1.65; color: #e4d6c1; }}
  .card b {{ color: #f0c568; }}
</style>
</head>
<body>
<header>
  <h1>首页标题五版设计预览 · 铁匠打砖块 + 炉火不熄</h1>
  <p>五版都在真实首页背景上合成预览：每一版的歪斜都有统一规则（统一斜度 / 对称内倾 / 共用墨线等），不是各歪各的；每版都设计了下方「炉火不熄」与主标题的呼应。</p>
</header>
<main>
{cards}
</main>
</body>
</html>
"""
    (OUT / "五版总览.html").write_text(html, encoding="utf-8")
    print(json.dumps({"ok": True, "dir": str(OUT), "files": [e["file"] for e in entries]}, ensure_ascii=False))


if __name__ == "__main__":
    main()
