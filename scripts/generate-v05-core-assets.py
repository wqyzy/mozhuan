#!/usr/bin/env python3
"""Deterministic Pillow renderer for Furnace Fire v0.5 core/feedback assets.

Only writes beneath assets-source/furnace-fire/assets/v0.5/core.
All art is drawn on a small native pixel grid and enlarged with NEAREST.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import math
import random
from datetime import datetime, timezone
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageFont, ImageOps

ROOT = Path(__file__).resolve().parents[1]
CORE = ROOT / "assets-source/furnace-fire/assets/v0.5/core"
TOKENS_PATH = ROOT / "assets-source/furnace-fire/assets/v0.5/style-tokens.json"
REQUEST_PATH = Path("D:/ccproject/douyin-minigame-competition-mvp/docs/design/asset-requests/v0.5-asset-request.json")
TOKENS = json.loads(TOKENS_PATH.read_text(encoding="utf-8"))
P = TOKENS["palette"]
OUTLINE = P["outline"][0]
AUTHOR = TOKENS["author"]
LICENSE = TOKENS["license"]
SEED_BASE = int(TOKENS["seedBase"])

SPECS = {
    "A01": ("余火珠动画", (64, 64), (128, 128), ["待机_A", "待机_B", "移动_A", "移动_B", "挤压", "命中", "白热", "消失"], 120),
    "A02": ("老火钳动画", (128, 64), (256, 128), ["待机_A", "待机_B", "左移", "右移", "命中回弹", "护盾", "白热", "回稳"], 120),
    "A03": ("老火钳皮肤×3", (128, 64), (256, 128), ["余火纹", "流金", "不熄炉心"], 0),
    "A04": ("料砖", (48, 24), (96, 48), ["料砖"], 0),
    "A05": ("夹灰器坯", (48, 28), (96, 56), ["完整", "裂纹_1", "裂纹_2"], 0),
    "A06": ("官模砖", (48, 24), (96, 48), ["官模砖"], 0),
    "A07": ("火眼器坯", (48, 28), (96, 56), ["微光", "亮", "脉冲", "高亮"], 140),
    "A08": ("回弹砖", (48, 24), (96, 48), ["待机_A", "待机_B", "待机_C", "命中"], 120),
    "A09": ("炼器核心动画", (128, 128), (256, 256), ["呼吸_A", "呼吸_B", "呼吸_C", "呼吸_D", "受击", "半血_A", "半血_B", "半血_C", "残血_A", "残血_B", "收光", "爆闪"], 140),
    "A10": ("Boss护盾", (64, 64), (128, 128), ["完整_A", "完整_B", "完整_C", "接缝开裂", "破盾", "消散"], 140),
    "A11": ("器物器坯/蓝图×5", (128, 128), (256, 256), ["灯钩器坯", "灯架器坯", "灯罩托器坯", "犁铧器坯", "小铜钟器坯"], 0),
    "B01": ("火花粒子", (32, 32), (64, 64), ["星火", "金屑", "十字火星", "白热火星"], 0),
    "B02": ("烟雾粒子", (64, 64), (128, 128), ["暖灰烟", "灰褐烟", "暖金烟", "稀烟"], 0),
    "B03": ("材质碎片×3", (16, 16), (32, 32), ["料砖砂砾", "夹灰块状", "核心金片"], 0),
    "B04": ("余火珠拖尾段", (64, 16), (128, 32), ["普通拖尾"], 0),
    "B05": ("命中闪白", (128, 128), (256, 256), ["命中星芒"], 0),
    "B06": ("终结慢镜特效", (128, 128), (512, 512), ["炉纹环收拢_A", "炉纹环收拢_B", "炉纹环收拢_C", "收光", "白热爆闪", "碎片悬停_A", "碎片悬停_B", "碎片悬停_C"], 100),
    "B07": ("白热超载光效", (128, 128), (256, 256), ["超载暖光环"], 0),
}


def rgba(value, alpha=255):
    value = value.lstrip("#")
    return tuple(int(value[i:i + 2], 16) for i in (0, 2, 4)) + (alpha,)


def mix(a, b, t, alpha=255):
    ca, cb = rgba(a), rgba(b)
    return tuple(round(ca[i] * (1 - t) + cb[i] * t) for i in range(3)) + (alpha,)


def canvas(size):
    return Image.new("RGBA", size, (0, 0, 0, 0))


def poly(draw, points, fill, outline=OUTLINE, width=2):
    draw.polygon(points, fill=fill)
    if outline is not None:
        draw.line(points + [points[0]], fill=rgba(outline), width=width, joint="curve")


def ellipse(draw, box, fill, outline=OUTLINE, width=2):
    draw.ellipse(box, fill=fill, outline=rgba(outline) if outline else None, width=width)


def rect(draw, box, fill, outline=OUTLINE, width=2, radius=0):
    if radius:
        draw.rounded_rectangle(box, radius=radius, fill=fill, outline=rgba(outline) if outline else None, width=width)
    else:
        draw.rectangle(box, fill=fill, outline=rgba(outline) if outline else None, width=width)


def line(draw, points, fill, width=1):
    draw.line(points, fill=fill, width=width, joint="curve")


def star(cx, cy, ro, ri, n=8, rotation=-math.pi / 2):
    return [(round(cx + (ro if i % 2 == 0 else ri) * math.cos(rotation + i * math.pi / n)),
             round(cy + (ro if i % 2 == 0 else ri) * math.sin(rotation + i * math.pi / n))) for i in range(n * 2)]


def hexagon(cx, cy, r, rotation=-math.pi / 2):
    return [(round(cx + r * math.cos(rotation + i * math.pi / 3)),
             round(cy + r * math.sin(rotation + i * math.pi / 3))) for i in range(6)]


def speckles(draw, box, colors, rng, count, alpha=255):
    x0, y0, x1, y1 = box
    for _ in range(count):
        x, y = rng.randint(x0, x1), rng.randint(y0, y1)
        draw.point((x, y), fill=rgba(rng.choice(colors), alpha))


def glow_ellipse(draw, cx, cy, rx, ry, color, alpha=60):
    draw.ellipse((cx - rx, cy - ry, cx + rx, cy + ry), fill=rgba(color, alpha))


def brick_base(size, fill, edge, variant="normal"):
    w, h = size
    im = canvas(size)
    d = ImageDraw.Draw(im)
    if variant == "rough":
        pts = [(3, 2), (w - 5, 1), (w - 1, 5), (w - 2, h - 4), (w - 6, h - 1), (4, h - 2), (1, h - 6), (2, 5)]
    elif variant == "heavy":
        pts = [(4, 1), (w - 5, 2), (w - 1, 6), (w - 2, h - 5), (w - 6, h - 1), (4, h - 2), (1, h - 6), (2, 4)]
    elif variant == "spring":
        pts = [(5, 1), (w - 6, 1), (w - 2, 4), (w - 1, 8), (w - 3, 12), (w - 1, h - 5), (w - 5, h - 1), (5, h - 1), (1, h - 5), (3, 12), (1, 8), (2, 4)]
    else:
        pts = [(2, 1), (w - 3, 1), (w - 1, 4), (w - 1, h - 4), (w - 4, h - 1), (3, h - 1), (1, h - 4), (1, 4)]
    poly(d, pts, rgba(fill), OUTLINE, 2)
    line(d, [(4, 3), (w - 5, 3)], rgba(edge), 2)
    line(d, [(4, h - 4), (w - 5, h - 4)], rgba(edge), 1)
    return im, d


def render_a01(i):
    im = canvas((64, 64)); d = ImageDraw.Draw(im)
    pulse = [0, 2, 4, 2, 0, 0, 4, 0][i]
    squash = 3 if i == 4 else 0
    cx, cy, r = 32, 32 + squash, 22 - (2 if i == 4 else 0)
    glow_ellipse(d, cx, cy, 27, 27, P["furnace"][0], 30 + pulse * 6)
    pts = []
    for k in range(16):
        a = k * math.tau / 16
        rr = r + (1 if k % 2 else 0)
        pts.append((round(cx + rr * math.cos(a)), round(cy + rr * math.sin(a))))
    poly(d, pts, rgba(P["clay"][0]), OUTLINE, 3)
    ellipse(d, (cx - 16, cy - 16, cx + 12, cy + 12), rgba(P["clay"][0]), None)
    d.pieslice((cx - 13, cy - 13, cx + 13, cy + 13), 195, 315, fill=rgba(P["lantern"][0]))
    line(d, [(cx - 10, cy - 11), (cx - 2, cy - 13), (cx + 5, cy - 10)], rgba(P["paper"][1]), 3)
    vein = P["furnace"][0] if i != 6 else P["paper"][1]
    line(d, [(cx - 8, cy + 4), (cx - 1, cy + 9), (cx + 8, cy + 4)], rgba(vein), 2)
    line(d, [(cx - 1, cy + 9), (cx + 1, cy + 15)], rgba(vein), 2)
    if i in (2, 3):
        line(d, [(4, cy - 4), (11, cy - 4)], rgba(P["furnace"][1], 210), 2)
        line(d, [(7, cy + 3), (12, cy + 3)], rgba(P["furnace"][0], 180), 2)
    if i == 5:
        line(d, star(cx, cy, 29, 24, 8), rgba(P["paper"][1]), 2)
        for a in range(0, 360, 45):
            x = cx + round(29 * math.cos(math.radians(a))); y = cy + round(29 * math.sin(math.radians(a)))
            d.point((x, y), fill=rgba(P["furnace"][1]))
    if i == 6:
        for a in range(0, 360, 60):
            x = cx + round(25 * math.cos(math.radians(a))); y = cy + round(25 * math.sin(math.radians(a)))
            d.rectangle((x - 1, y - 1, x + 1, y + 1), fill=rgba(P["paper"][1]))
    if i == 7:
        im.putalpha(im.getchannel("A").point(lambda v: round(v * 0.32)))
        line(d, [(cx - 17, cy), (cx + 17, cy)], rgba(P["furnace"][1], 180), 1)
        line(d, [(cx, cy - 17), (cx, cy + 17)], rgba(P["furnace"][1], 180), 1)
    return im


def draw_tongs(im, skin="default", powered=0):
    """Draw a readable brass bounce bar with non-collidable decorations below it."""
    d = ImageDraw.Draw(im)
    brass = P["brass"][0]
    highlight = P["brass"][1]
    iron = P["iron"][0]
    wood = P["timber"][0]

    # All structural and decorative pixels stay at or below the brass bar's top line (y=23).
    # Central under-mount: visual weight only, never part of the bounce line.
    poly(d, [(54, 34), (74, 34), (78, 41), (72, 48), (56, 48), (50, 41)], rgba(iron), OUTLINE, 2)
    line(d, [(56, 36), (72, 36)], rgba(P["stone"][1]), 1)

    # Main brass bounce bar. This is the only collision surface.
    poly(d, [(18, 23), (110, 23), (114, 27), (110, 35), (18, 35), (14, 27)], rgba(OUTLINE), None)
    poly(d, [(20, 25), (108, 25), (111, 28), (108, 33), (20, 33), (17, 28)], rgba(brass), None)
    line(d, [(22, 25), (106, 25)], rgba(highlight), 2)
    line(d, [(20, 32), (108, 32)], mix(brass, OUTLINE, 0.35), 1)
    rect(d, (15, 27, 21, 34), rgba(iron), OUTLINE, 1)
    rect(d, (107, 27, 113, 34), rgba(iron), OUTLINE, 1)

    # Skin decorations are deliberately below the bounce line.
    if skin == "ember":
        rect(d, (22, 36, 35, 44), rgba(P["clay"][0]), OUTLINE, 1)
        rect(d, (93, 36, 106, 44), rgba(P["clay"][0]), OUTLINE, 1)
        poly(d, [(27, 42), (30, 36), (33, 42)], rgba(P["furnace"][0]), None)
        poly(d, [(97, 42), (100, 36), (103, 42)], rgba(P["furnace"][0]), None)
        d.rectangle((61, 37, 66, 42), fill=rgba(P["furnace"][0]))
    elif skin == "gold":
        poly(d, [(28, 36), (43, 36), (47, 41), (40, 45), (30, 43)], rgba(P["brass"][1]), OUTLINE, 1)
        poly(d, [(100, 36), (85, 36), (81, 41), (88, 45), (98, 43)], rgba(P["brass"][1]), OUTLINE, 1)
        for x in (55, 62, 69):
            d.rectangle((x, 38, x + 2, 40), fill=rgba(P["paper"][1]))
    elif skin == "heart":
        rect(d, (22, 36, 35, 44), rgba(P["jade"][0]), OUTLINE, 1)
        rect(d, (93, 36, 106, 44), rgba(P["jade"][0]), OUTLINE, 1)
        poly(d, star(64, 40, 7, 4, 4), rgba(P["furnace"][0]), OUTLINE, 1)
        d.rectangle((63, 39, 65, 41), fill=rgba(P["paper"][1]))
    else:
        d.ellipse((58, 37, 64, 43), fill=rgba(highlight), outline=rgba(OUTLINE), width=1)
        d.ellipse((68, 37, 74, 43), fill=rgba(highlight), outline=rgba(OUTLINE), width=1)
        line(d, [(28, 38), (36, 38)], rgba(wood), 2)
        line(d, [(92, 38), (100, 38)], rgba(wood), 2)

    # Powered feedback stays below the top line so the collision edge remains obvious.
    if powered == 1:
        line(d, hexagon(28, 42, 8, 0), rgba(P["water"][1], 210), 1)
        line(d, hexagon(100, 42, 8, 0), rgba(P["water"][1], 210), 1)
    if powered >= 2:
        glow_ellipse(d, 64, 42, 48, 11, P["furnace"][0], 45 + powered * 8)
        line(d, [(22, 25), (106, 25)], rgba(P["paper"][1]), 2)
    if powered == 3:
        for x, y in [(38, 38), (86, 38), (48, 49), (80, 49), (20, 47), (108, 47)]:
            d.rectangle((x, y, x + 1, y + 1), fill=rgba(P["paper"][1]))


def render_a02(i):
    im = canvas((128, 64)); draw_tongs(im, "default", powered={5: 1, 6: 3}.get(i, 0))
    d = ImageDraw.Draw(im)
    if i in (2, 3):
        direction = -1 if i == 2 else 1
        y = 45
        x0 = 8 if direction < 0 else 112
        line(d, [(x0, y), (x0 + 12 * direction, y)], rgba(P["furnace"][1]), 2)
        line(d, [(x0 + 4 * direction, y - 3), (x0, y), (x0 + 4 * direction, y + 3)], rgba(P["furnace"][1]), 1)
    if i == 4:
        line(d, [(24, 24), (104, 24)], rgba(P["paper"][1]), 2)
        for x, y in [(36, 38), (50, 35), (78, 35), (92, 38)]:
            d.rectangle((x, y, x + 1, y + 1), fill=rgba(P["paper"][1]))
    if i == 1:
        line(d, [(46, 25), (54, 25)], rgba(P["paper"][1]), 1)
        d.rectangle((76, 27, 78, 29), fill=rgba(P["paper"][1]))
    if i == 7:
        line(d, [(48, 49), (64, 52), (80, 49)], rgba(P["brass"][1]), 1)
    return im


def render_a03(i):
    im = canvas((128, 64)); draw_tongs(im, ["ember", "gold", "heart"][i]); return im


def render_a04(i=0):
    im, d = brick_base((48, 24), P["furnace"][0], P["brass"][1], "rough")
    rng = random.Random(SEED_BASE + 4)
    speckles(d, (5, 6, 42, 18), [P["brass"][0], P["lantern"][0], P["paper"][0]], rng, 22)
    line(d, [(7, 7), (15, 7)], rgba(P["paper"][1]), 2)
    line(d, [(7, 11), (11, 11)], rgba(P["paper"][1]), 1)
    d.rectangle((38, 17, 41, 19), fill=rgba(P["lantern"][0]))
    return im


def render_a05(i):
    im, d = brick_base((48, 28), P["lantern"][0], P["brass"][1], "heavy")
    d.rectangle((5, 7, 42, 20), fill=rgba(P["clay"][0]), outline=rgba(P["brass"][0]), width=2)
    line(d, [(7, 10), (40, 10)], rgba(P["lantern"][0]), 2)
    line(d, [(7, 17), (40, 17)], rgba(P["lantern"][0]), 2)
    for x in (10, 19, 28, 37):
        d.rectangle((x, 5, x + 2, 6), fill=rgba(P["brass"][1]))
        d.rectangle((x, 21, x + 2, 22), fill=rgba(P["brass"][1]))
    if i >= 1:
        line(d, [(25, 7), (21, 12), (27, 15), (22, 20)], rgba(P["snow"][0]), 1)
        line(d, [(21, 12), (15, 13)], rgba(P["snow"][0]), 1)
    if i >= 2:
        line(d, [(11, 8), (15, 12), (12, 16), (16, 20)], rgba(P["snow"][1]), 1)
        line(d, [(34, 8), (30, 13), (35, 17), (31, 20)], rgba(P["snow"][0]), 1)
    return im


def render_a06(i=0):
    im, d = brick_base((48, 24), P["jade"][0], P["water"][1], "regular")
    d.rectangle((6, 5, 41, 18), fill=rgba(P["roofs"][1]), outline=rgba(OUTLINE), width=1)
    # Geometric meander, deliberately not an arrow.
    line(d, [(10, 9), (18, 9), (18, 14), (13, 14), (13, 11), (23, 11), (23, 15), (29, 15), (29, 9), (37, 9), (37, 14), (33, 14)], rgba(P["brass"][1]), 2)
    d.rectangle((4, 4, 6, 6), fill=rgba(P["paper"][0]))
    d.rectangle((41, 18, 43, 20), fill=rgba(P["roofs"][2]))
    return im


def render_a07(i):
    im, d = brick_base((48, 28), P["clay"][0], P["lantern"][0], "rough")
    d.rectangle((5, 5, 42, 22), fill=rgba(P["clay"][0]), outline=rgba(P["brass"][0]), width=1)
    glow = [35, 65, 95, 130][i]
    glow_ellipse(d, 24, 13, 16, 10, P["furnace"][0], glow)
    poly(d, [(9, 13), (18, 7), (30, 7), (39, 13), (30, 19), (18, 19)], rgba(P["brass"][0]), OUTLINE, 1)
    ellipse(d, (18, 9, 30, 17), rgba(P["paper"][1]), OUTLINE, 1)
    d.rectangle((23, 11, 25, 15), fill=rgba(OUTLINE))
    d.rectangle((26, 11, 27, 12), fill=rgba(P["paper"][1]))
    line(d, [(8, 22), (15, 22)], rgba(P["lantern"][0]), 1)
    line(d, [(33, 22), (40, 22)], rgba(P["lantern"][0]), 1)
    return im


def render_a08(i):
    im, d = brick_base((48, 24), P["water"][1], P["snow"][0], "spring")
    d.rectangle((8, 5, 40, 18), fill=rgba(P["roofs"][1]), outline=rgba(OUTLINE), width=1)
    # Side springs.
    for y in (7, 12, 17):
        line(d, [(2, y), (6, y + 1), (2, y + 2)], rgba(P["brass"][1]), 1)
        line(d, [(46, y), (42, y + 1), (46, y + 2)], rgba(P["brass"][1]), 1)
    shift = 1 if i == 3 else 0
    spring_shift = -1 if i == 2 else 0
    # Double chevron rebound mark; anticipation compresses the side springs.
    line(d, [(14 + shift, 8), (23 + shift, 12), (14 + shift, 16)], rgba(P["paper"][1]), 2)
    line(d, [(24 + shift, 8), (33 + shift, 12), (24 + shift, 16)], rgba(P["paper"][1]), 2)
    if i == 1:
        line(d, [(9, 5), (39, 5)], rgba(P["snow"][0]), 1)
    if i == 2:
        line(d, [(2, 9 + spring_shift), (6, 10 + spring_shift), (2, 11 + spring_shift)], rgba(P["paper"][1]), 1)
        line(d, [(46, 9 + spring_shift), (42, 10 + spring_shift), (46, 11 + spring_shift)], rgba(P["paper"][1]), 1)
    if i == 3:
        line(d, [(36, 4), (42, 8)], rgba(P["paper"][1]), 2)
        line(d, [(36, 19), (42, 15)], rgba(P["paper"][1]), 2)
    return im


def render_a09(i):
    im = canvas((128, 128)); d = ImageDraw.Draw(im)
    cx = cy = 64
    if i == 10:
        r = 24
    elif i == 11:
        r = 30
    else:
        r = 43 + [0, 2, 1, 0, -2, 0, 2, 0, -1, -3, 0, 0][i]
    glow_ellipse(d, cx, cy, 57, 57, P["furnace"][0], 30 + (i * 5 if i < 10 else 90))
    pts = []
    for k in range(12):
        a = -math.pi / 2 + k * math.tau / 12
        rr = r + (4 if k % 3 == 0 else 0)
        pts.append((round(cx + rr * math.cos(a)), round(cy + rr * math.sin(a))))
    if i == 11:
        poly(d, star(cx, cy, 58, 20, 10), rgba(P["paper"][1], 235), P["furnace"][0], 3)
        poly(d, star(cx, cy, 37, 13, 8), rgba(P["paper"][1]), P["furnace"][0], 2)
        return im
    poly(d, pts, rgba(P["brass"][0]), OUTLINE, 3)
    inner = [(round(cx + (x - cx) * 0.72), round(cy + (y - cy) * 0.72)) for x, y in pts]
    poly(d, inner, rgba(P["lantern"][0]), OUTLINE, 2)
    d.pieslice((cx - 25, cy - 25, cx + 25, cy + 25), 195, 315, fill=rgba(P["furnace"][0]))
    line(d, [(cx - 18, cy - 19), (cx - 4, cy - 24), (cx + 12, cy - 17)], rgba(P["paper"][1]), 3)
    # Three cyan furnace channels rotate toward the core.
    phase = i * 0.42
    for k in range(3):
        a = phase + k * math.tau / 3
        p1 = (round(cx + 30 * math.cos(a)), round(cy + 30 * math.sin(a)))
        p2 = (round(cx + 19 * math.cos(a + 0.45)), round(cy + 19 * math.sin(a + 0.45)))
        p3 = (round(cx + 10 * math.cos(a + 0.8)), round(cy + 10 * math.sin(a + 0.8)))
        line(d, [p1, p2, p3], rgba(P["water"][1]), 4)
        line(d, [p1, p2], rgba(P["paper"][0]), 1)
    ellipse(d, (cx - 11, cy - 11, cx + 11, cy + 11), rgba(P["furnace"][1]), OUTLINE, 2)
    d.ellipse((cx - 4, cy - 4, cx + 4, cy + 4), fill=rgba(P["paper"][1]))
    if i == 4:
        line(d, star(cx, cy, 54, 47, 8), rgba(P["paper"][1]), 2)
        line(d, [(cx + 24, cy - 34), (cx + 34, cy - 44)], rgba(P["paper"][1]), 2)
    if i in (5, 6, 7):
        line(d, [(cx - 31, cy + 8), (cx - 22, cy + 16), (cx - 28, cy + 27)], rgba(OUTLINE), 2)
    if i in (8, 9):
        line(d, [(cx - 34, cy + 2), (cx - 24, cy + 12), (cx - 31, cy + 22), (cx - 21, cy + 30)], rgba(OUTLINE), 2)
        line(d, [(cx + 29, cy - 30), (cx + 18, cy - 18), (cx + 28, cy - 9)], rgba(OUTLINE), 2)
    if i == 10:
        line(d, [(cx - 18, cy), (cx + 18, cy)], rgba(P["paper"][1]), 2)
        line(d, [(cx, cy - 18), (cx, cy + 18)], rgba(P["paper"][1]), 2)
    return im


def render_a10(i):
    im = canvas((64, 64)); d = ImageDraw.Draw(im)
    cx, cy = 32, 32
    alpha = [185, 200, 170, 185, 120, 45][i]
    pts = hexagon(cx, cy, 27, -math.pi / 2)
    poly(d, pts, rgba(P["water"][1], alpha), P["roofs"][2], 3)
    inner = hexagon(cx, cy, 20, -math.pi / 2)
    poly(d, inner, rgba(P["snow"][0], max(20, alpha - 65)), P["water"][1], 2)
    line(d, [(cx - 14, cy - 15), (cx - 2, cy - 19), (cx + 10, cy - 14)], rgba(P["paper"][1], min(255, alpha + 35)), 3)
    d.rectangle((cx - 5, cy - 4, cx + 5, cy + 5), fill=rgba(P["brass"][1], alpha), outline=rgba(OUTLINE, alpha), width=1)
    if i == 3:
        line(d, [(cx - 20, cy - 4), (cx - 8, cy + 1), (cx - 12, cy + 9), (cx - 2, cy + 15)], rgba(OUTLINE), 2)
        line(d, [(cx + 18, cy - 12), (cx + 10, cy - 3), (cx + 17, cy + 4)], rgba(OUTLINE), 2)
    if i == 4:
        poly(d, [(cx - 27, cy - 4), (cx - 9, cy + 3), (cx - 18, cy + 16), (cx - 3, cy + 27), (cx - 11, cy + 5), (cx - 27, cy + 7)], rgba(P["water"][1], 150), P["roofs"][2], 2)
        poly(d, [(cx + 27, cy - 8), (cx + 10, cy - 1), (cx + 19, cy + 13), (cx + 5, cy + 27), (cx + 12, cy + 5), (cx + 27, cy + 10)], rgba(P["water"][1], 130), P["roofs"][2], 2)
    if i == 5:
        for k in range(6):
            a = k * math.tau / 6
            x = cx + round(29 * math.cos(a)); y = cy + round(29 * math.sin(a))
            d.rectangle((x, y, x + 1, y + 1), fill=rgba(P["water"][1], 110))
    return im


def render_a11(i):
    im = canvas((128, 128)); d = ImageDraw.Draw(im)
    # Entire blueprint remains in the requested 8%-18% alpha band.
    alpha = 38 + i * 2
    line(d, [(20, 108), (108, 108)], rgba(P["water"][1], alpha - 10), 1)
    line(d, [(64, 16), (64, 113)], rgba(P["water"][1], alpha - 14), 1)
    if i == 0:  # lamp hook
        line(d, [(42, 102), (42, 38), (50, 24), (70, 22), (83, 34), (82, 52), (72, 62)], rgba(P["snow"][0], alpha), 8)
        line(d, [(42, 102), (76, 102)], rgba(P["snow"][0], alpha), 6)
        line(d, [(37, 39), (49, 28), (65, 27)], rgba(P["paper"][1], alpha), 2)
    elif i == 1:  # lamp stand
        line(d, [(64, 28), (64, 103)], rgba(P["snow"][0], alpha), 7)
        line(d, [(42, 103), (86, 103)], rgba(P["snow"][0], alpha), 7)
        line(d, [(37, 35), (91, 35)], rgba(P["snow"][0], alpha), 5)
        poly(d, [(45, 34), (52, 52), (76, 52), (83, 34)], rgba(P["water"][1], alpha), None)
        line(d, [(48, 52), (80, 52)], rgba(P["brass"][1], alpha), 4)
    elif i == 2:  # lamp shade holder
        line(d, [(64, 103), (64, 58)], rgba(P["snow"][0], alpha), 6)
        ellipse(d, (48, 98, 80, 106), rgba(P["snow"][0], alpha), None)
        poly(d, [(34, 54), (44, 66), (84, 66), (94, 54), (82, 58), (46, 58)], rgba(P["water"][1], alpha), None)
        line(d, [(42, 58), (38, 34)], rgba(P["brass"][1], alpha), 4)
        line(d, [(64, 58), (64, 28)], rgba(P["brass"][1], alpha), 4)
        line(d, [(86, 58), (90, 34)], rgba(P["brass"][1], alpha), 4)
        ellipse(d, (58, 22, 70, 34), rgba(P["paper"][1], alpha), None)
    elif i == 3:  # plowshare / triangular plough head
        poly(d, [(38, 34), (88, 46), (62, 92)], rgba(P["water"][1], alpha), None)
        line(d, [(38, 34), (88, 46), (62, 92), (38, 34)], rgba(P["snow"][0], alpha), 3)
        line(d, [(48, 42), (66, 80)], rgba(P["paper"][1], alpha), 2)
        line(d, [(42, 35), (25, 20), (12, 26)], rgba(P["brass"][1], alpha), 4)
        line(d, [(62, 92), (70, 100)], rgba(P["snow"][0], alpha), 3)
    else:  # small bell
        poly(d, [(39, 77), (45, 43), (55, 30), (73, 30), (83, 43), (89, 77), (94, 84), (34, 84)], rgba(P["brass"][0], alpha), None)
        line(d, [(34, 84), (94, 84)], rgba(P["snow"][0], alpha), 4)
        line(d, [(64, 20), (64, 31)], rgba(P["brass"][1], alpha), 4)
        ellipse(d, (58, 85, 70, 96), rgba(P["brass"][1], alpha), None)
    return im


def render_b01(i):
    im = canvas((32, 32)); d = ImageDraw.Draw(im)
    cx = cy = 16
    color = [P["furnace"][0], P["brass"][1], P["lantern"][0], P["paper"][1]][i]
    if i == 0:
        poly(d, star(cx, cy, 13, 4, 4), rgba(color), OUTLINE, 1)
    elif i == 1:
        poly(d, [(16, 3), (21, 12), (29, 16), (21, 20), (16, 29), (11, 20), (3, 16), (11, 12)], rgba(color), OUTLINE, 1)
    elif i == 2:
        line(d, [(16, 2), (16, 30)], rgba(color), 4)
        line(d, [(2, 16), (30, 16)], rgba(color), 4)
        d.rectangle((13, 13, 18, 18), fill=rgba(P["paper"][1]))
    else:
        poly(d, star(cx, cy, 14, 6, 6), rgba(color), OUTLINE, 1)
        ellipse(d, (12, 12, 20, 20), rgba(P["paper"][1]), None)
    return im


def render_b02(i):
    im = canvas((64, 64)); d = ImageDraw.Draw(im)
    rng = random.Random(SEED_BASE + 200 + i)
    base = [P["stone"][1], P["timber"][1], P["brass"][0], P["snow"][2]][i]
    lobes = [(30, 34, 18), (43, 30, 14), (40, 44, 16), (25, 45, 12), (33, 23, 11)]
    for j, (x, y, r) in enumerate(lobes):
        a = 70 + i * 8 + j * 3
        ellipse(d, (x - r, y - r, x + r, y + r), rgba(base, a), None)
        # Dithered alpha edge keeps a pixel-edge, not blurred, soft silhouette.
        for _ in range(18):
            ang = rng.random() * math.tau; rr = r + rng.randint(-2, 2)
            px, py = round(x + rr * math.cos(ang)), round(y + rr * math.sin(ang))
            d.point((px, py), fill=rgba(base, max(20, a - 35)))
    ellipse(d, (23, 24, 40, 42), rgba(P["snow"][0], 45 + i * 5), None)
    return im


def render_b03(i):
    im = canvas((16, 16)); d = ImageDraw.Draw(im)
    rng = random.Random(SEED_BASE + 300 + i)
    if i == 0:
        for _ in range(13):
            x, y = rng.randint(3, 13), rng.randint(4, 13)
            d.rectangle((x, y, x + rng.randint(0, 1), y + rng.randint(0, 1)), fill=rgba(rng.choice([P["furnace"][0], P["brass"][0], P["lantern"][0]])))
    elif i == 1:
        poly(d, [(3, 4), (11, 2), (14, 7), (11, 13), (5, 14), (2, 9)], rgba(P["lantern"][0]), OUTLINE, 1)
        line(d, [(4, 5), (9, 4)], rgba(P["brass"][1]), 1)
        line(d, [(8, 7), (6, 11)], rgba(P["clay"][0]), 1)
    else:
        poly(d, [(3, 11), (8, 3), (14, 6), (10, 13)], rgba(P["brass"][1]), OUTLINE, 1)
        line(d, [(8, 3), (10, 10), (14, 6)], rgba(P["paper"][1]), 1)
    return im


def render_b04(i=0):
    im = canvas((64, 16)); d = ImageDraw.Draw(im)
    for x in range(2, 62):
        t = x / 62
        a = min(255, round(235 * (1 - t) ** 1.4 / 16) * 16)
        h = max(1, round(6 * (1 - t) + 1))
        d.line((x, 8 - h // 2, x, 8 + h // 2), fill=rgba(P["furnace"][0], a), width=1)
        if x < 35:
            d.point((x, 8), fill=rgba(P["furnace"][1], min(255, a + 20)))
    poly(d, [(3, 8), (11, 2), (18, 8), (11, 14)], rgba(P["paper"][1]), None)
    return im


def render_b05(i=0):
    im = canvas((128, 128)); d = ImageDraw.Draw(im)
    cx = cy = 64
    poly(d, star(cx, cy, 59, 10, 12), rgba(P["furnace"][0], 95), None)
    poly(d, star(cx, cy, 43, 8, 10), rgba(P["furnace"][1], 180), None)
    poly(d, star(cx, cy, 27, 7, 8), rgba(P["paper"][1]), None)
    ellipse(d, (cx - 9, cy - 9, cx + 9, cy + 9), rgba(P["paper"][1]), None)
    return im


def render_b06(i):
    im = canvas((128, 128)); d = ImageDraw.Draw(im)
    cx = cy = 64
    if i < 3:
        r = 51 - i * 11
        glow_ellipse(d, cx, cy, r, r, P["furnace"][0], 25 + i * 12)
        line(d, hexagon(cx, cy, r, i * 0.18), rgba(P["furnace"][1], 210 - i * 25), 3)
        line(d, hexagon(cx, cy, r - 9, -i * 0.16), rgba(P["water"][1], 190 - i * 25), 2)
        for k in range(6):
            a = k * math.tau / 6 + i * 0.18
            x, y = round(cx + r * math.cos(a)), round(cy + r * math.sin(a))
            d.rectangle((x - 2, y - 2, x + 2, y + 2), fill=rgba(P["brass"][1]))
        ellipse(d, (cx - 14 + i * 3, cy - 14 + i * 3, cx + 14 - i * 3, cy + 14 - i * 3), rgba(P["paper"][1], 200), OUTLINE, 2)
    elif i == 3:
        line(d, [(cx - 22, cy), (cx + 22, cy)], rgba(P["paper"][1]), 3)
        line(d, [(cx, cy - 22), (cx, cy + 22)], rgba(P["paper"][1]), 3)
        ellipse(d, (cx - 7, cy - 7, cx + 7, cy + 7), rgba(P["paper"][1]), None)
        for k in range(8):
            a = k * math.tau / 8
            x, y = round(cx + 40 * math.cos(a)), round(cy + 40 * math.sin(a))
            d.rectangle((x - 1, y - 1, x + 1, y + 1), fill=rgba(P["furnace"][1]))
    elif i == 4:
        poly(d, star(cx, cy, 61, 12, 12), rgba(P["furnace"][0], 120), None)
        poly(d, star(cx, cy, 43, 10, 10), rgba(P["paper"][1]), None)
        ellipse(d, (cx - 17, cy - 17, cx + 17, cy + 17), rgba(P["paper"][1]), None)
    else:
        phase = i - 5
        rng = random.Random(SEED_BASE + 600 + phase)
        for k in range(14):
            a = k * math.tau / 14 + phase * 0.05
            r = 30 + rng.randint(-5, 15)
            x, y = round(cx + r * math.cos(a)), round(cy + r * math.sin(a))
            size = rng.randint(2, 5)
            poly(d, [(x, y - size), (x + size, y), (x, y + size), (x - size, y)], rgba(P["brass"][1] if k % 2 else P["furnace"][0]), OUTLINE, 1)
        line(d, hexagon(cx, cy, 44, phase * 0.04), rgba(P["water"][1], 90), 1)
    return im


def render_b07(i=0):
    im = canvas((128, 128)); d = ImageDraw.Draw(im)
    cx = cy = 64
    for r, color, a, width in [(54, P["furnace"][0], 150, 5), (46, P["furnace"][1], 220, 4), (37, P["paper"][1], 130, 2)]:
        pts = []
        for k in range(24):
            ang = k * math.tau / 24
            rr = r + (3 if k % 4 == 0 else 0)
            pts.append((round(cx + rr * math.cos(ang)), round(cy + rr * math.sin(ang))))
        line(d, pts + [pts[0]], rgba(color, a), width)
    # Interior intentionally transparent.
    return im


RENDERERS = {
    "A01": render_a01, "A02": render_a02, "A03": render_a03, "A04": render_a04,
    "A05": render_a05, "A06": render_a06, "A07": render_a07, "A08": render_a08,
    "A09": render_a09, "A10": render_a10, "A11": render_a11, "B01": render_b01,
    "B02": render_b02, "B03": render_b03, "B04": render_b04, "B05": render_b05,
    "B06": render_b06, "B07": render_b07,
}


def sha256_file(path):
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()


def rel(path):
    return path.relative_to(CORE).as_posix()


def file_record(path):
    dimensions = None
    if path.suffix.lower() == ".png":
        with Image.open(path) as im:
            dimensions = list(im.size)
    return {"path": rel(path), "dimensions": dimensions, "bytes": path.stat().st_size, "sha256": sha256_file(path)}


DEPRECATED_A11 = {
    "A11/frames/frame_00_挂钩器坯.png": "旧名称“挂钩器坯”，已由“灯钩器坯”替代",
    "A11/frames/frame_02_灯笼器坯.png": "旧名称“灯笼器坯”，已由“灯罩托器坯”替代",
    "A11/frames/frame_03_花瓶器坯.png": "错误器形“花瓶”，已由“犁铧器坯”替代",
}

PADDLE_COLLISION = {
    "shape": "rect",
    "nativeRect": [14, 23, 100, 12],
    "exportRect": [28, 46, 200, 24],
    "frameSize": [256, 128],
    "decorationsCollidable": False,
    "note": "Only the brass bar collides. All skin decorations and mounts stay below the top bounce line.",
}


def deprecated_records(item_id):
    records = []
    if item_id != "A11":
        return records
    for rel_path, reason in DEPRECATED_A11.items():
        path = CORE / rel_path
        if path.is_file():
            rec = file_record(path)
            rec.update({"status": "deprecated", "referenced": False, "reason": reason})
            records.append(rec)
    return records


def save_upscaled(native, path, size):
    path.parent.mkdir(parents=True, exist_ok=True)
    native.resize(size, Image.Resampling.NEAREST).save(path, format="PNG", optimize=True)


def render_and_write():
    CORE.mkdir(parents=True, exist_ok=True)
    manifest = {
        "schemaVersion": 1,
        "project": "furnace-fire",
        "designVersion": "v0.5",
        "style": TOKENS["name"],
        "generatedAt": datetime.now(timezone.utc).isoformat(),
        "generator": "scripts/generate-v05-core-assets.py",
        "seedBase": SEED_BASE,
        "author": AUTHOR,
        "license": LICENSE,
        "sourceRequest": str(REQUEST_PATH),
        "styleTokens": "assets-source/furnace-fire/assets/v0.5/style-tokens.json",
        "items": [],
        "contactSheets": [],
    }
    review_frames = []
    for item_id, (name, native_size, out_size, labels, duration) in SPECS.items():
        item_dir = CORE / item_id
        frames_dir = item_dir / "frames"
        frames_dir.mkdir(parents=True, exist_ok=True)
        seed = SEED_BASE + int(item_id[1:])
        frame_records = []
        variants = []
        native_frames = []
        final_frames = []
        for idx, label in enumerate(labels):
            native = RENDERERS[item_id](idx)
            if native.size != native_size:
                raise AssertionError(f"{item_id} frame {idx}: {native.size} != {native_size}")
            native_frames.append(native)
            final = native.resize(out_size, Image.Resampling.NEAREST)
            final_frames.append(final)
            filename = f"frame_{idx:02d}_{label}.png"
            frame_path = frames_dir / filename
            final.save(frame_path, format="PNG", optimize=True)
            frame_records.append(file_record(frame_path))
            variants.append({
                "index": idx, "label": label, "durationMs": duration,
                "file": rel(frame_path), "rect": [0, 0, out_size[0], out_size[1]],
                "seed": seed + idx * 1009,
            })
            review_frames.append((item_id, idx, label, final.copy()))
        cols = 4 if len(labels) in (8, 12) else min(6, len(labels))
        rows = math.ceil(len(labels) / cols)
        sheet = canvas((out_size[0] * cols, out_size[1] * rows))
        for idx, frame in enumerate(final_frames):
            x = (idx % cols) * out_size[0]; y = (idx // cols) * out_size[1]
            sheet.paste(frame, (x, y))
            variants[idx]["rect"] = [x, y, out_size[0], out_size[1]]
        sheet_path = item_dir / "sprite-sheet.png"
        sheet.save(sheet_path, format="PNG", optimize=True)
        frames_path = item_dir / "frames.json"
        frames_json = {
            "schemaVersion": 1, "id": item_id, "name": name, "seed": seed,
            "nativeSize": list(native_size), "frameSize": list(out_size),
            "columns": cols, "rows": rows, "frameCount": len(labels),
            "sheet": rel(sheet_path), "variants": variants,
            "pivot": [0.5, 0.5], "filterMode": "nearest", "wrapMode": "clamp",
        }
        frames_path.write_text(json.dumps(frames_json, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        all_files = [file_record(sheet_path), file_record(frames_path)] + frame_records
        if item_id in ("A02", "A03"):
            collision_path = item_dir / "collision.json"
            collision_path.write_text(json.dumps(PADDLE_COLLISION, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
            all_files.append(file_record(collision_path))
        aggregate = hashlib.sha256()
        for rec in all_files:
            aggregate.update(rec["path"].encode("utf-8")); aggregate.update(rec["sha256"].encode("ascii"))
        entry = {
            "id": item_id, "name": name, "files": all_files,
            "dimensions": {"frame": list(out_size), "native": list(native_size), "sheet": list(sheet.size)},
            "bytes": sum(rec["bytes"] for rec in all_files),
            "sha256": aggregate.hexdigest(), "seed": seed, "author": AUTHOR, "license": LICENSE,
            "frameCount": len(labels), "priority": "P1" if item_id == "A11" else "P0",
            "relatedAssets": {
                "A04": ["B03/frames/frame_00_料砖砂砾.png"],
                "A05": ["B03/frames/frame_01_夹灰块状.png"],
                "A09": ["B03/frames/frame_02_核心金片.png"],
            }.get(item_id, []),
            "deprecatedFiles": deprecated_records(item_id),
        }
        manifest["items"].append(entry)
        print(f"rendered {item_id}: {len(labels)} frame(s)")
    write_contact_sheets(review_frames, manifest)
    manifest_path = CORE / "manifest.json"
    manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return manifest_path


def fit_thumb(frame, size):
    w, h = frame.size
    scale = min(size[0] / w, size[1] / h)
    return frame.resize((max(1, round(w * scale)), max(1, round(h * scale))), Image.Resampling.NEAREST)


def draw_label(draw, xy, text, small=False):
    font = ImageFont.load_default()
    draw.text(xy, text, fill=rgba(OUTLINE), font=font)


def write_contact_sheets(frames, manifest):
    for thumb, cols, cell_w, cell_h, label_h, filename in [
        (96, 8, 124, 136, 28, "contact-sheet.png"),
        (48, 10, 66, 76, 20, "contact-sheet-48px.png"),
    ]:
        rows = math.ceil(len(frames) / cols)
        sheet = Image.new("RGBA", (cols * cell_w, rows * cell_h), rgba(P["walls"][1]))
        d = ImageDraw.Draw(sheet)
        for n, (item_id, idx, label, frame) in enumerate(frames):
            x = (n % cols) * cell_w; y = (n // cols) * cell_h
            d.rectangle((x + 2, y + 2, x + cell_w - 3, y + cell_h - 3), fill=rgba(P["mountains"][1]), outline=rgba(P["stone"][1]))
            image = fit_thumb(frame, (cell_w - 12, cell_h - label_h - 10))
            px = x + (cell_w - image.width) // 2; py = y + 5 + (cell_h - label_h - 10 - image.height) // 2
            sheet.paste(image, (px, py), image)
            text = f"{item_id}/{idx:02d}"
            d.text((x + 5, y + cell_h - label_h + 2), text, fill=rgba(OUTLINE), font=ImageFont.load_default())
        path = CORE / filename
        sheet.save(path, format="PNG", optimize=True)
        manifest["contactSheets"].append(file_record(path))
    gray = Image.open(CORE / "contact-sheet-48px.png").convert("L").convert("RGBA")
    gray_path = CORE / "contact-sheet-grayscale.png"
    gray.save(gray_path, format="PNG", optimize=True)
    manifest["contactSheets"].append(file_record(gray_path))


def verify(manifest_path):
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    errors = []
    checked_paths = set()
    expected_ids = set(SPECS)
    actual_ids = {item["id"] for item in manifest["items"]}
    if actual_ids != expected_ids:
        errors.append(f"ID mismatch: missing={sorted(expected_ids-actual_ids)}, extra={sorted(actual_ids-expected_ids)}")
    for item in manifest["items"]:
        item_id = item["id"]
        if item_id not in SPECS:
            continue
        for rec in item["files"] + manifest["contactSheets"]:
            path = CORE / rec["path"]
            checked_paths.add(rec["path"])
            if not path.is_file():
                errors.append(f"missing file: {rec['path']}"); continue
            if path.stat().st_size != rec["bytes"]:
                errors.append(f"byte mismatch: {rec['path']}")
            if sha256_file(path) != rec["sha256"]:
                errors.append(f"hash mismatch: {rec['path']}")
        item_dir = CORE / item_id
        frames = json.loads((item_dir / "frames.json").read_text(encoding="utf-8"))
        if frames["frameCount"] != len(SPECS[item_id][3]):
            errors.append(f"frame count mismatch: {item_id}")
        if item_id == "A11":
            expected_labels = ["灯钩器坯", "灯架器坯", "灯罩托器坯", "犁铧器坯", "小铜钟器坯"]
            actual_labels = [v["label"] for v in frames["variants"]]
            if actual_labels != expected_labels:
                errors.append(f"A11 canonical label mismatch: {actual_labels}")
            active_paths = {r["path"] for r in item["files"]}
            for deprecated in item.get("deprecatedFiles", []):
                if deprecated["path"] in active_paths:
                    errors.append(f"deprecated file is still referenced: {deprecated['path']}")
                if not (CORE / deprecated["path"]).is_file():
                    errors.append(f"deprecated history file missing: {deprecated['path']}")
        with Image.open(item_dir / "sprite-sheet.png") as sheet:
            if sheet.mode != "RGBA": errors.append(f"sheet mode: {item_id}")
            for variant in frames["variants"]:
                frame_path = item_dir / "frames" / Path(variant["file"]).name
                with Image.open(frame_path) as frame:
                    if frame.mode != "RGBA": errors.append(f"frame mode: {variant['file']}")
                    if list(frame.size) != frames["frameSize"]: errors.append(f"frame size: {variant['file']}")
                    if frame.getchannel("A").getbbox() is None: errors.append(f"empty alpha: {variant['file']}")
                    if len(frame.getcolors(maxcolors=100000) or []) > 64:
                        errors.append(f"palette >64: {variant['file']}")
                    if item_id == "A11":
                        visible_alpha = [a for a in frame.getchannel("A").get_flattened_data() if a > 0]
                        alphas = (min(visible_alpha), max(visible_alpha))
                        if alphas[0] < 20 or alphas[1] > 46:
                            errors.append(f"A11 alpha out of 8%-18%: {variant['file']} {alphas}")
                    if item_id in ("A02", "A03"):
                        top_zone = frame.getchannel("A").crop((0, 0, frame.width, 46))
                        if top_zone.getbbox() is not None:
                            errors.append(f"paddle decoration rises above bounce line: {variant['file']}")
                        collision = json.loads((item_dir / "collision.json").read_text(encoding="utf-8"))
                        if collision.get("exportRect") != [28, 46, 200, 24]:
                            errors.append(f"paddle collision rect mismatch: {item_id}")
                    if item_id == "B07" and frame.getpixel((frame.width // 2, frame.height // 2))[3] != 0:
                        errors.append(f"B07 interior is not transparent: {variant['file']}")
                x, y, w, h = variant["rect"]
                crop = sheet.crop((x, y, x + w, y + h))
                with Image.open(frame_path) as frame:
                    if ImageChops.difference(crop, frame).getbbox() is not None:
                        errors.append(f"sheet/frame mismatch: {variant['file']}")
    report = {
        "schemaVersion": 1,
        "verifiedAt": datetime.now(timezone.utc).isoformat(),
        "result": "pass" if not errors else "fail",
        "itemCount": len(manifest["items"]),
        "frameCount": sum(item["frameCount"] for item in manifest["items"]),
        "checkedFiles": len(checked_paths),
        "checks": ["id-set", "file-exists", "byte-count", "sha256", "RGBA", "dimensions", "non-empty-alpha", "palette<=64", "A11-alpha-8-18%", "A11-canonical-labels", "deprecated-unreferenced", "paddle-collision-line", "B07-transparent-interior", "sheet-frame-pixel-match"],
        "errors": errors,
        "manualReviewArtifacts": ["contact-sheet-48px.png", "contact-sheet-grayscale.png"],
    }
    report_path = CORE / "validation.json"
    report_path.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(report, ensure_ascii=False, indent=2))
    if errors:
        raise SystemExit(1)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--verify-only", action="store_true")
    args = parser.parse_args()
    if args.verify_only:
        verify(CORE / "manifest.json")
    else:
        manifest_path = render_and_write()
        verify(manifest_path)


if __name__ == "__main__":
    main()
