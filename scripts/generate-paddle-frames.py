#!/usr/bin/env python3
"""重新生成战斗挡板（A02）与皮肤挡板（A03）动画帧。

问题背景（2026-12-16）：
- 旧 A02 白热帧把一块米色椭圆烘进了图片里；A03 皮肤图是紧贴内容裁切后再拉伸，
  挡板可见杆体比碰撞盒宽出一圈，导致球看似打在杆上却漏接或穿透。
- 新素材统一画在逻辑 128×64 网格（放大 2 倍到 256×128），黄铜杆体严格占
  x=14..113（100 逻辑像素 → 200 像素宽）与 y=22..36（15 逻辑像素 → 30 像素高），
  与 V05_PADDLE_COLLISION_RECT=[28,46,200,24] 及模拟层 24 世界像素高的碰撞盒对齐。
- 所有装饰都在杆体下方，不再烘入任何椭圆阴影；白热下方火焰改由运行时绘制。

用法：python scripts/generate-paddle-frames.py
"""
from __future__ import annotations

import hashlib
import json
import uuid
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
V05 = ROOT / "game" / "assets" / "v05"

W, H, SCALE = 128, 64, 2
BAR_X0, BAR_X1, BAR_Y0, BAR_Y1 = 14, 113, 22, 36

# 与炉城 v3 / 战斗现有配色同一色系的像素色板。
OUTLINE = (13, 26, 30, 255)
OUTLINE_DEEP = (7, 18, 21, 255)
STEEL_DARK = (44, 58, 62, 255)
STEEL = (70, 88, 92, 255)
STEEL_LIGHT = (108, 128, 130, 255)
BRASS_DEEP = (110, 63, 30, 255)
BRASS_DARK = (158, 94, 40, 255)
BRASS_MID = (184, 121, 52, 255)
BRASS = (204, 140, 62, 255)
BRASS_LIGHT = (228, 174, 94, 255)
BRASS_HI = (246, 214, 142, 255)
BRASS_PALE = (255, 236, 182, 255)
EMBER_DEEP = (120, 52, 26, 255)
EMBER = (217, 120, 54, 255)
EMBER_LIGHT = (242, 163, 58, 255)
EMBER_HI = (255, 226, 163, 255)
EMBER_WHITE = (255, 248, 222, 255)
GOLD_DEEP = (150, 96, 30, 255)
GOLD = (240, 197, 104, 255)
GOLD_LIGHT = (255, 232, 160, 255)
GOLD_PALE = (255, 246, 206, 255)
CRIMSON_DEEP = (110, 34, 28, 255)
CRIMSON = (196, 74, 52, 255)
CRIMSON_LIGHT = (240, 112, 72, 255)
TEAL_DEEP = (22, 78, 85, 255)
TEAL = (42, 167, 160, 255)
TEAL_LIGHT = (127, 227, 220, 255)

ROWS_DEFAULT = [
    OUTLINE, BRASS_PALE, BRASS_HI, BRASS_LIGHT, BRASS_LIGHT, BRASS, BRASS, BRASS_MID,
    BRASS_DARK, BRASS_DARK, BRASS_DEEP, BRASS_DEEP, BRASS_DEEP, OUTLINE, OUTLINE_DEEP,
]
ROWS_HIT = [
    OUTLINE, EMBER_WHITE, BRASS_PALE, BRASS_PALE, BRASS_HI, BRASS_HI, BRASS_LIGHT, BRASS_LIGHT,
    BRASS, BRASS, BRASS_DARK, BRASS_DARK, BRASS_DEEP, OUTLINE, OUTLINE_DEEP,
]
ROWS_HOT = [
    EMBER_DEEP, EMBER_WHITE, EMBER_HI, EMBER_HI, EMBER_LIGHT, EMBER_LIGHT, EMBER_LIGHT, EMBER,
    EMBER, EMBER, EMBER_DEEP, EMBER_DEEP, EMBER_DEEP, OUTLINE, OUTLINE_DEEP,
]
ROWS_EMBER_SKIN = [
    OUTLINE, BRASS_PALE, EMBER_HI, BRASS_LIGHT, BRASS, BRASS_MID, BRASS_MID, BRASS_DARK,
    BRASS_DARK, BRASS_DEEP, EMBER_DEEP, EMBER_DEEP, EMBER_DEEP, OUTLINE, OUTLINE_DEEP,
]
ROWS_GOLD_SKIN = [
    OUTLINE, GOLD_PALE, GOLD_LIGHT, GOLD_LIGHT, GOLD, GOLD, GOLD, BRASS_LIGHT,
    BRASS, BRASS_DARK, GOLD_DEEP, GOLD_DEEP, GOLD_DEEP, OUTLINE, OUTLINE_DEEP,
]
ROWS_HEART_SKIN = [
    OUTLINE, EMBER_HI, BRASS_DARK, STEEL, STEEL, STEEL_DARK, STEEL_DARK, STEEL_DARK,
    CRIMSON_DEEP, CRIMSON_DEEP, CRIMSON_DEEP, EMBER_DEEP, CRIMSON_DEEP, OUTLINE, OUTLINE_DEEP,
]
TEAL_PALE = (222, 255, 248, 255)
ROWS_HEARFIRE_SKIN = [
    OUTLINE, TEAL_LIGHT, TEAL_LIGHT, TEAL, STEEL_LIGHT, STEEL_LIGHT, STEEL, STEEL,
    STEEL_DARK, TEAL_DEEP, TEAL_DEEP, TEAL_DEEP, TEAL_DEEP, OUTLINE, OUTLINE_DEEP,
]
ROWS_IRON_SKIN = [
    OUTLINE, STEEL_LIGHT, STEEL, STEEL, STEEL_DARK, STEEL_DARK, STEEL_DARK, STEEL_DARK,
    STEEL_DARK, OUTLINE_DEEP, EMBER_DEEP, EMBER_DEEP, EMBER_DEEP, OUTLINE, OUTLINE_DEEP,
]

# 火焰/炉心像素图：1=外焰 2=内焰 3=亮心
FLAME_SMALL = [
    "..1..",
    ".121.",
    ".123.",
    ".123.",
    ".121.",
    "..1..",
]
FLAME_BIG = [
    "..1..",
    ".121.",
    ".123.",
    "12321",
    "12321",
    ".121.",
    "..1..",
]


class Canvas:
    def __init__(self) -> None:
        self.pixels = [[(0, 0, 0, 0) for _ in range(W)] for _ in range(H)]

    def put(self, x: int, y: int, color) -> None:
        if 0 <= x < W and 0 <= y < H:
            self.pixels[y][x] = color

    def get(self, x: int, y: int):
        if 0 <= x < W and 0 <= y < H:
            return self.pixels[y][x]
        return (0, 0, 0, 0)

    def rect(self, x: int, y: int, w: int, h: int, color) -> None:
        for yy in range(y, y + h):
            for xx in range(x, x + w):
                self.put(xx, yy, color)

    def frame(self, x: int, y: int, w: int, h: int, color) -> None:
        for xx in range(x, x + w):
            self.put(xx, y, color)
            self.put(xx, y + h - 1, color)
        for yy in range(y, y + h):
            self.put(x, yy, color)
            self.put(x + w - 1, yy, color)

    def hline(self, x0: int, x1: int, y: int, color) -> None:
        for x in range(x0, x1 + 1):
            self.put(x, y, color)

    def vline(self, x: int, y0: int, y1: int, color) -> None:
        for y in range(y0, y1 + 1):
            self.put(x, y, color)

    def to_image(self) -> Image.Image:
        image = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        flat = [pixel for row in self.pixels for pixel in row]
        image.putdata(flat)
        return image.resize((W * SCALE, H * SCALE), Image.NEAREST)


def draw_bar(c: Canvas, rows: list, cap_light, cap_mid, cap_dark, rivet_hi=BRASS_PALE, rivet_lo=BRASS_DARK) -> None:
    # 圆角轮廓
    c.rect(BAR_X0, BAR_Y0, BAR_X1 - BAR_X0 + 1, BAR_Y1 - BAR_Y0 + 1, OUTLINE)
    for x, y in ((BAR_X0, BAR_Y0), (BAR_X1, BAR_Y0), (BAR_X0, BAR_Y1), (BAR_X1, BAR_Y1)):
        c.put(x, y, (0, 0, 0, 0))
    # 逐行材质
    for index, color in enumerate(rows):
        y = BAR_Y0 + index
        if index == 0:
            c.hline(BAR_X0 + 2, BAR_X1 - 2, y, color)
        elif index == len(rows) - 1:
            c.hline(BAR_X0 + 2, BAR_X1 - 2, y, color)
        elif index == 1:
            c.hline(BAR_X0 + 1, BAR_X1 - 1, y, color)
        else:
            c.hline(BAR_X0, BAR_X1, y, color)
    # 圆角处补回轮廓
    for x, y in ((BAR_X0, BAR_Y0 + 1), (BAR_X0 + 1, BAR_Y0), (BAR_X1, BAR_Y0 + 1), (BAR_X1 - 1, BAR_Y0),
                 (BAR_X0, BAR_Y1 - 1), (BAR_X0 + 1, BAR_Y1), (BAR_X1, BAR_Y1 - 1), (BAR_X1 - 1, BAR_Y1)):
        c.put(x, y, OUTLINE)
    # 两端铁箍
    for side_x in (BAR_X0 + 1, BAR_X1 - 5):
        for index in range(1, 14):
            y = BAR_Y0 + index
            if index <= 2:
                color = cap_light
            elif index <= 6:
                color = cap_mid
            else:
                color = cap_dark
            for dx in range(5):
                c.put(side_x + dx, y, color)
        c.vline(side_x + 5 if side_x < 64 else side_x - 1, BAR_Y0 + 1, BAR_Y1 - 1, OUTLINE)
        # 铁箍上的黄铜钉
        c.put(side_x + 2, BAR_Y0 + 4, rivet_hi)
        c.put(side_x + 2, BAR_Y0 + 5, rivet_lo)
    # 中段铆钉与高光短划
    for x in (33, 45, 83, 95):
        c.put(x, BAR_Y0 + 4, rivet_hi)
        c.put(x + 1, BAR_Y0 + 4, rivet_hi)
        c.put(x, BAR_Y0 + 5, rivet_lo)
        c.put(x + 1, BAR_Y0 + 5, rivet_lo)
    for x0 in (36, 72):
        c.hline(x0, x0 + 4, BAR_Y0 + 3, BRASS_PALE if rows[3] != BRASS_PALE else EMBER_WHITE)


def draw_window(c: Canvas, flame_rows: list[str], outer, inner, hi) -> None:
    # 杆体中央的炉心窗
    x0, x1 = 54, 73
    y0, y1 = BAR_Y0 + 1, BAR_Y1 - 1
    c.rect(x0, y0, x1 - x0 + 1, y1 - y0 + 1, OUTLINE)
    c.rect(x0 + 1, y0 + 1, x1 - x0 - 1, y1 - y0 - 1, BRASS_MID)
    c.hline(x0 + 1, x1 - 1, y0, BRASS_PALE)
    c.hline(x0 + 1, x1 - 1, y1, BRASS_DEEP)
    inner_x0, inner_y0 = x0 + 3, y0 + 2
    inner_w, inner_h = 14, 8
    c.rect(inner_x0, inner_y0, inner_w, inner_h, OUTLINE_DEEP)
    c.hline(inner_x0 + 1, inner_x0 + inner_w - 2, inner_y0 + inner_h - 1, TEAL_DEEP)
    # 火焰
    flame = flame_rows
    fw = len(flame[0])
    fh = len(flame)
    fx = inner_x0 + (inner_w - fw) // 2
    fy = inner_y0 + (inner_h - fh) // 2 + 1
    for row_index, row in enumerate(flame):
        for col_index, char in enumerate(row):
            if char == "1":
                color = outer
            elif char == "2":
                color = inner
            elif char == "3":
                color = hi
            else:
                continue
            c.put(fx + col_index, fy + row_index, color)
    # 窗边微光
    c.put(inner_x0, inner_y0 + 2, inner if len(flame) > 6 else outer)
    c.put(inner_x0 + inner_w - 1, inner_y0 + 2, inner if len(flame) > 6 else outer)


def draw_side_vents(c: Canvas, accent, accent_hi, bright: bool = False) -> None:
    for cx in (29, 99):
        x = cx - 5
        c.rect(x, 37, 11, 8, OUTLINE)
        c.rect(x + 1, 38, 9, 6, STEEL_DARK)
        c.hline(x + 1, x + 9, 38, STEEL_LIGHT)
        c.hline(x + 1, x + 9, 43, STEEL)
        # 发光宝石
        c.rect(cx - 2, 39, 5, 4, OUTLINE_DEEP)
        c.rect(cx - 1, 40, 3, 2, accent_hi if bright else accent)
        c.put(cx - 1, 40, accent_hi)
        if bright:
            c.put(cx + 1, 41, accent)
        # 四角小钉
        c.put(x + 1, 39, BRASS_LIGHT)
        c.put(x + 9, 39, BRASS_LIGHT)


def draw_medallion(c: Canvas, flame_rows: list[str], outer, inner, hi, rim_hi=BRASS_HI, rim_mid=BRASS, rim_lo=BRASS_DEEP, bright: bool = False) -> None:
    half_widths = [6, 8, 10, 10, 10, 10, 10, 10, 9, 8, 7, 5, 4, 2]
    cx = 64
    start_y = 37
    for index, half in enumerate(half_widths):
        y = start_y + index
        x0, x1 = cx - half, cx + half - 1
        c.hline(x0, x1, y, OUTLINE)
        if half > 2:
            # 黄铜镶边
            rim_color = rim_hi if index <= 1 else rim_mid if index <= 7 else rim_lo
            c.hline(x0 + 1, x1 - 1, y, rim_color)
            if index >= 1 and index <= len(half_widths) - 2:
                c.hline(x0 + 2, x1 - 2, y, OUTLINE_DEEP if index < 3 or index > 9 else rim_lo if index > 6 else rim_mid)
    # 中央炉心
    body_y0, body_y1 = 41, 46
    c.rect(cx - 5, body_y0 - 1, 10, body_y1 - body_y0 + 3, OUTLINE_DEEP)
    c.rect(cx - 4, body_y0, 8, body_y1 - body_y0 + 1, outer)
    flame = flame_rows
    fw, fh = len(flame[0]), len(flame)
    fx = cx - fw // 2
    fy = body_y0 + (body_y1 - body_y0 + 1 - fh) // 2
    for row_index, row in enumerate(flame):
        for col_index, char in enumerate(row):
            if char == "1":
                color = outer
            elif char == "2":
                color = inner
            elif char == "3":
                color = hi
            else:
                continue
            c.put(fx + col_index, fy + row_index, color)
    # 边框小钉与高光
    c.put(cx - 8, 39, rim_hi)
    c.put(cx + 7, 39, rim_hi)
    c.put(cx - 4, 48, rim_lo)
    c.put(cx + 3, 48, rim_lo)
    if bright:
        for px, py in ((cx - 7, 43), (cx + 6, 43), (cx - 7, 46), (cx + 6, 46)):
            c.put(px, py, hi)


def draw_sparks(c: Canvas, pixels: list[tuple[int, int, int]], color, sway: int = 0) -> None:
    for x, y, size in pixels:
        for dx in range(size):
            for dy in range(size):
                c.put(x + dx + sway, y + dy, color)


def base_frame(rows: list, cap, flame_rows, flame_colors, vent, vent_bright: bool = False,
               medallion_bright: bool = False, shield: bool = False) -> Canvas:
    c = Canvas()
    draw_bar(c, rows, *cap)
    draw_sprite_underlays(c, shield)
    draw_side_vents(c, *vent, bright=vent_bright)
    draw_medallion(c, flame_rows, *flame_colors, bright=medallion_bright)
    draw_window(c, flame_rows, *flame_colors)
    return c


def draw_sprite_underlays(c: Canvas, shield: bool) -> None:
    if not shield:
        return
    # 护盾帧：杆体四周的青蓝像素光环（仍在画布内、不产生椭圆）。
    for x in range(BAR_X0 + 1, BAR_X1):
        c.put(x, BAR_Y0 - 1, TEAL_LIGHT)
        c.put(x, BAR_Y1 + 1, TEAL_DEEP)
    for y in range(BAR_Y0, BAR_Y1 + 1):
        c.put(BAR_X0 - 1, y, TEAL_LIGHT)
        c.put(BAR_X1 + 1, y, TEAL_LIGHT)
    for px, py in ((BAR_X0 - 2, BAR_Y0), (BAR_X1 + 2, BAR_Y0), (BAR_X0 - 2, BAR_Y1), (BAR_X1 + 2, BAR_Y1)):
        c.put(px, py, TEAL)


def cap_default():
    return (STEEL_LIGHT, STEEL, STEEL_DARK)


def make_default_frames() -> list[Canvas]:
    flame = (EMBER, EMBER_LIGHT, EMBER_HI)
    vent = (TEAL, TEAL_LIGHT)
    frames: list[Canvas] = []
    # 0 待机 A
    c = base_frame(ROWS_DEFAULT, cap_default(), FLAME_SMALL, flame, vent)
    draw_sparks(c, [(26, 45, 1), (101, 47, 1)], TEAL_LIGHT)
    frames.append(c)
    # 1 待机 B（炉心火苗跳动、侧灯微亮）
    c = base_frame(ROWS_DEFAULT, cap_default(), FLAME_BIG, flame, vent, vent_bright=True, medallion_bright=True)
    draw_sparks(c, [(25, 46, 1), (27, 44, 1), (102, 46, 1)], EMBER_HI)
    frames.append(c)
    # 2 左移（拖尾速度线在右侧）
    c = base_frame(ROWS_DEFAULT, cap_default(), FLAME_BIG, flame, vent)
    for x, y, length in ((115, 24, 8), (116, 28, 6), (115, 32, 7)):
        c.hline(x, x + length, y, BRASS_PALE)
        c.put(x + length, y, BRASS_HI)
    draw_sparks(c, [(117, 39, 1), (122, 42, 1), (113, 46, 1)], EMBER_LIGHT)
    frames.append(c)
    # 3 右移（拖尾速度线在左侧）
    c = base_frame(ROWS_DEFAULT, cap_default(), FLAME_BIG, flame, vent)
    for x, y, length in ((4, 24, 8), (3, 28, 6), (4, 32, 7)):
        c.hline(x - 1, x - 1 + length, y, BRASS_PALE)
        c.put(x - 1, y, BRASS_HI)
    draw_sparks(c, [(8, 39, 1), (3, 42, 1), (12, 46, 1)], EMBER_LIGHT)
    frames.append(c)
    # 4 命中回弹（整杆闪亮 + 火星）
    c = base_frame(ROWS_HIT, (STEEL_LIGHT, STEEL_LIGHT, STEEL), FLAME_BIG, (EMBER_LIGHT, EMBER_HI, EMBER_WHITE), vent, vent_bright=True, medallion_bright=True)
    draw_sparks(c, [(50, 18, 2), (74, 17, 2), (22, 20, 1), (104, 20, 1), (47, 52, 1), (78, 53, 1)], EMBER_WHITE)
    frames.append(c)
    # 5 护盾：先画青蓝光环，再画杆体与装饰
    c = Canvas()
    draw_sprite_underlays(c, True)
    draw_bar(c, ROWS_DEFAULT, *cap_default())
    draw_side_vents(c, *vent, bright=True)
    draw_medallion(c, FLAME_BIG, *flame, bright=True)
    draw_window(c, FLAME_BIG, *flame)
    frames.append(c)
    # 6 白热（杆体烧亮；不画任何椭圆阴影，下方火焰由运行时绘制）
    c = base_frame(ROWS_HOT, (EMBER_HI, EMBER, EMBER_DEEP), FLAME_BIG, (EMBER, EMBER_HI, EMBER_WHITE), (EMBER, EMBER_WHITE), vent_bright=True, medallion_bright=True)
    draw_sparks(c, [(52, 19, 1), (72, 18, 1), (24, 45, 1), (104, 45, 1), (49, 50, 1), (76, 50, 1)], EMBER_HI)
    frames.append(c)
    # 7 回稳（余烬渐散）
    c = base_frame(ROWS_DEFAULT, cap_default(), FLAME_SMALL, flame, vent)
    draw_sparks(c, [(30, 47, 1), (97, 48, 1), (64, 11, 1)], EMBER_LIGHT)
    frames.append(c)
    return frames


def make_skin_frame(theme: str) -> Canvas:
    if theme == "ember":
        rows = ROWS_EMBER_SKIN
        cap = (BRASS_LIGHT, BRASS_MID, BRASS_DEEP)
        flame = (EMBER, EMBER_LIGHT, EMBER_HI)
        vent = (EMBER_LIGHT, EMBER_HI)
        c = base_frame(rows, cap, FLAME_BIG, flame, vent, vent_bright=True, medallion_bright=True)
        # 余火纹：杆身刻上连续火纹符文
        rune = EMBER_LIGHT
        for x in range(36, 52, 4):
            c.put(x, BAR_Y0 + 6, rune)
            c.put(x + 1, BAR_Y0 + 7, rune)
            c.put(x + 2, BAR_Y0 + 6, rune)
        for x in range(76, 92, 4):
            c.put(x, BAR_Y0 + 6, rune)
            c.put(x + 1, BAR_Y0 + 7, rune)
            c.put(x + 2, BAR_Y0 + 6, rune)
        return c
    if theme == "gold":
        rows = ROWS_GOLD_SKIN
        cap = (GOLD_LIGHT, GOLD, GOLD_DEEP)
        flame = (GOLD, GOLD_LIGHT, GOLD_PALE)
        vent = (GOLD, GOLD_PALE)
        c = base_frame(rows, cap, FLAME_BIG, flame, vent, vent_bright=True, medallion_bright=True)
        # 流金：斜向流光条
        for start in (34, 78):
            for offset in range(10):
                y = BAR_Y0 + 2 + (offset % 7)
                c.put(start + offset, y, GOLD_PALE if offset % 3 else GOLD_LIGHT)
        c.hline(38, 48, BAR_Y0 + 9, GOLD_PALE)
        c.hline(74, 84, BAR_Y0 + 9, GOLD_LIGHT)
        return c
    # undying-heart 不熄炉心
    if theme == "heart":
        rows = ROWS_HEART_SKIN
        cap = (STEEL_LIGHT, STEEL, STEEL_DARK)
        flame = (CRIMSON_LIGHT, EMBER_LIGHT, EMBER_WHITE)
        vent = (CRIMSON, CRIMSON_LIGHT)
        c = base_frame(rows, cap, FLAME_BIG, flame, vent, vent_bright=True, medallion_bright=True)
        # 熔火裂缝 + 心形炉心高光
        for x0, x1, y in ((34, 42, BAR_Y0 + 6), (76, 86, BAR_Y0 + 6), (40, 48, BAR_Y0 + 9), (72, 80, BAR_Y0 + 9)):
            c.hline(x0, x1, y, CRIMSON_LIGHT)
            c.put(x0 + (x1 - x0) // 2, y, EMBER_HI)
        c.put(63, 42, EMBER_WHITE)
        c.put(64, 42, EMBER_WHITE)
        c.put(63, 43, EMBER_WHITE)
        c.put(64, 43, EMBER_HI)
        return c
    if theme == "hearfire":
        # 听火（稀有道具皮肤）：青碧铜身与声纹刻线，比余火纹更亮更冷。
        rows = ROWS_HEARFIRE_SKIN
        cap = (TEAL_LIGHT, TEAL, TEAL_DEEP)
        flame = (TEAL, TEAL_LIGHT, TEAL_PALE)
        vent = (TEAL_LIGHT, TEAL_PALE)
        c = base_frame(rows, cap, FLAME_BIG, flame, vent, vent_bright=True, medallion_bright=True)
        for x0 in (32, 78):
            for i in range(4):
                y = BAR_Y0 + 4 + (i % 2)
                c.put(x0 + i * 3, y, TEAL_PALE)
                c.put(x0 + i * 3 + 1, y, TEAL_LIGHT)
        c.put(62, 42, TEAL_PALE)
        c.put(65, 43, TEAL_PALE)
        return c
    # iron 玄铁（史诗道具皮肤）：玄铁重身与橙红熔纹。
    rows = ROWS_IRON_SKIN
    cap = (STEEL_LIGHT, STEEL_DARK, OUTLINE_DEEP)
    flame = (EMBER, EMBER_LIGHT, EMBER_HI)
    vent = (EMBER, EMBER_HI)
    c = base_frame(rows, cap, FLAME_BIG, flame, vent, vent_bright=True, medallion_bright=True)
    for x0, x1, y in ((33, 43, BAR_Y0 + 6), (77, 87, BAR_Y0 + 6), (38, 49, BAR_Y0 + 10), (74, 84, BAR_Y0 + 10)):
        c.hline(x0, x1, y, EMBER)
        c.put(x0 + (x1 - x0) // 2, y, EMBER_HI)
    c.hline(60, 68, BAR_Y0 + 3, EMBER_LIGHT)
    return c


A02_FILES = [
    "frame_00_待机_A.png", "frame_01_待机_B.png", "frame_02_左移.png", "frame_03_右移.png",
    "frame_04_命中回弹.png", "frame_05_护盾.png", "frame_06_白热.png", "frame_07_回稳.png",
]
A03_FILES = ["frame_00_余火纹.png", "frame_01_流金.png", "frame_02_不熄炉心.png", "frame_03_听火.png", "frame_04_玄铁.png"]
A03_LABELS = ["余火纹", "流金", "不熄炉心", "听火", "玄铁"]
A03_SEEDS = [20261205, 20262214, 20263223, 20264232, 20265241]
A03_THEMES = ("ember", "gold", "heart", "hearfire", "iron")
# 宝箱装备页的挡板道具图标：从战斗同源的挡板帧（A02/A03）派生，不再使用旧的手持火钳图。
PADDLE_ICON_SOURCES = {
    "paddle-wooden-tongs": ("default", 0),
    "paddle-ember-rune": ("skin", 4),
    "paddle-fire-listener": ("skin", 3),
    "paddle-skin-ember-rune": ("skin", 0),
    "paddle-skin-gold": ("skin", 1),
    "paddle-skin-undying-heart": ("skin", 2),
}


def write_sheet(images: list[Image.Image], columns: int, rows: int, out: Path) -> None:
    sheet = Image.new("RGBA", (256 * columns, 128 * rows), (0, 0, 0, 0))
    for index, image in enumerate(images):
        col = index % columns
        row = index // columns
        sheet.paste(image, (col * 256, row * 128))
    out.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(out)


def update_manifest(paths: list[Path]) -> None:
    manifest_path = V05 / "asset-manifest.json"
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    changed = {}
    for path in paths:
        rel = path.relative_to(V05).as_posix()
        data = path.read_bytes()
        changed[rel] = (len(data), hashlib.sha256(data).hexdigest())
    existing = {entry["path"] for entry in manifest["files"]}
    for entry in manifest["files"]:
        if entry["path"] in changed:
            size, digest = changed[entry["path"]]
            entry["bytes"] = size
            entry["sha256"] = digest
            entry["sourceSha256"] = digest
    for rel, (size, digest) in changed.items():
        if rel in existing:
            continue
        manifest["files"].append({
            "path": rel,
            "bytes": size,
            "sha256": digest,
            "sourceSha256": digest,
        })
    manifest["fileCount"] = len(manifest["files"])
    manifest["totalBytes"] = sum(entry["bytes"] for entry in manifest["files"])
    manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def write_frames_json() -> Path:
    data = {
        "schemaVersion": 1,
        "id": "A03",
        "name": "老火钳皮肤×5",
        "seed": 20261205,
        "nativeSize": [128, 64],
        "frameSize": [256, 128],
        "columns": len(A03_FILES),
        "rows": 1,
        "frameCount": len(A03_FILES),
        "sheet": "A03/sprite-sheet.png",
        "variants": [
            {
                "index": index,
                "label": A03_LABELS[index],
                "durationMs": 0,
                "file": "A03/frames/" + filename,
                "rect": [index * 256, 0, 256, 128],
                "seed": A03_SEEDS[index],
            }
            for index, filename in enumerate(A03_FILES)
        ],
        "pivot": [0.5, 0.5],
        "filterMode": "nearest",
        "wrapMode": "clamp",
    }
    path = V05 / "core/A03/frames.json"
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return path


def ensure_frame_meta(path: Path) -> None:
    meta_path = path.with_suffix(path.suffix + ".meta")
    if meta_path.exists():
        return
    uuid_value = str(uuid.uuid5(uuid.NAMESPACE_URL, "furnace-fire/" + path.relative_to(ROOT).as_posix()))
    texture_uuid = uuid_value + "@6c48a"
    meta = {
        "ver": "1.0.27",
        "importer": "image",
        "imported": True,
        "uuid": uuid_value,
        "files": [".json", ".png"],
        "subMetas": {
            "6c48a": {
                "importer": "texture",
                "uuid": texture_uuid,
                "displayName": path.stem,
                "id": "6c48a",
                "name": "texture",
                "userData": {
                    "wrapModeS": "repeat",
                    "wrapModeT": "repeat",
                    "minfilter": "linear",
                    "magfilter": "nearest",
                    "mipfilter": "none",
                    "anisotropy": 0,
                    "isUuid": True,
                    "imageUuidOrDatabaseUri": uuid_value,
                    "visible": False,
                },
                "ver": "1.0.22",
                "imported": True,
                "files": [".json"],
                "subMetas": {},
            }
        },
        "userData": {
            "type": "texture",
            "fixAlphaTransparencyArtifacts": False,
            "hasAlpha": True,
            "redirect": texture_uuid,
        },
    }
    meta_path.write_text(json.dumps(meta, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def render_item_icon(canvas: Canvas, angle: float = 32.0, size: int = 128, margin: int = 8) -> Image.Image:
    logical = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    logical.putdata([pixel for row in canvas.pixels for pixel in row])
    bbox = logical.getbbox()
    if not bbox:
        raise RuntimeError("Cannot render an empty paddle icon")
    cropped = logical.crop(bbox)
    rotated = cropped.rotate(angle, resample=Image.Resampling.NEAREST, expand=True)
    bbox = rotated.getbbox()
    if bbox:
        rotated = rotated.crop(bbox)
    limit = size - margin * 2
    scale = min(limit / rotated.width, limit / rotated.height)
    target = (max(1, int(round(rotated.width * scale))), max(1, int(round(rotated.height * scale))))
    scaled = rotated.resize(target, Image.Resampling.NEAREST)
    icon = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    icon.alpha_composite(scaled, ((size - target[0]) // 2, (size - target[1]) // 2))
    return icon


def write_paddle_item_icons(default_canvases: list[Canvas], skin_canvases: list[Canvas]) -> tuple[list[Path], list[Path]]:
    written: list[Path] = []
    previews: list[Image.Image] = []
    source_dir = ROOT / "assets-source/furnace-fire/assets/asset-batch-20261209/processed/b18"
    game_dir = V05 / "formal/b18"
    source_dir.mkdir(parents=True, exist_ok=True)
    game_dir.mkdir(parents=True, exist_ok=True)
    for slug, (kind, index) in PADDLE_ICON_SOURCES.items():
        canvas = default_canvases[index] if kind == "default" else skin_canvases[index]
        icon = render_item_icon(canvas)
        previews.append(icon)
        for size in (32, 64, 128):
            output = icon.resize((size, size), Image.Resampling.NEAREST) if size != 128 else icon
            name = f"{slug}-{size}.png"
            game_path = game_dir / name
            source_path = source_dir / name
            output.save(game_path, optimize=True)
            output.save(source_path, optimize=True)
            written.append(game_path)
    preview_dir = ROOT / "_temp" / "paddle-rework"
    preview_dir.mkdir(parents=True, exist_ok=True)
    sheet = Image.new("RGBA", (128 * len(previews), 128), (14, 34, 38, 255))
    for index, icon in enumerate(previews):
        sheet.alpha_composite(icon, (index * 128, 0))
    sheet.save(preview_dir / "paddle-item-icons-preview.png")
    return written, [source_dir / (slug + "-128.png") for slug in PADDLE_ICON_SOURCES]


def main() -> None:
    written: list[Path] = []
    default_canvases = make_default_frames()
    default_frames = [canvas.to_image() for canvas in default_canvases]
    for filename, image in zip(A02_FILES, default_frames):
        out = V05 / "core/A02/frames" / filename
        image.save(out)
        written.append(out)
    sheet_a02 = V05 / "core/A02/sprite-sheet.png"
    write_sheet(default_frames, 4, 2, sheet_a02)
    written.append(sheet_a02)

    skin_canvases = [make_skin_frame(theme) for theme in A03_THEMES]
    skins = [canvas.to_image() for canvas in skin_canvases]
    for filename, image in zip(A03_FILES, skins):
        out = V05 / "core/A03/frames" / filename
        image.save(out)
        ensure_frame_meta(out)
        written.append(out)
    sheet_a03 = V05 / "core/A03/sprite-sheet.png"
    write_sheet(skins, len(A03_FILES), 1, sheet_a03)
    written.append(sheet_a03)
    written.append(write_frames_json())

    icon_paths, _ = write_paddle_item_icons(default_canvases, skin_canvases)
    written.extend(icon_paths)

    update_manifest(written)
    # 预览拼图：放在 _temp 方便人工检查，不进入正式交付。
    preview = Image.new("RGBA", (256 * max(4, len(skins)), 128 * 4), (14, 34, 38, 255))
    for index, image in enumerate(default_frames):
        preview.alpha_composite(image, ((index % 4) * 256, (index // 4) * 128))
    for index, image in enumerate(skins):
        preview.alpha_composite(image, (index * 256, 256))
    preview_dir = ROOT / "_temp" / "paddle-rework"
    preview_dir.mkdir(parents=True, exist_ok=True)
    preview.save(preview_dir / "paddle-frames-preview.png")
    print(json.dumps({"ok": True, "files": [str(p.relative_to(ROOT)) for p in written]}, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
