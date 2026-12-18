#!/usr/bin/env python3
"""2026-12-17 皮肤素材重做（候选，先出预览，不直接覆盖游戏内资源）。

产出：
1. 挡板：把「套装奖励·余火纹」和「宝箱道具·余火纹挡板」拆成两套不同造型与配色的素材。
2. 余火球：6 个宝箱余火球皮肤（青石/暖铜/鎏金/星火/回响/不熄）重画为统一圆形球，
   只靠配色与纹路区分；配套的炫光拖尾参数写入 effects-spec.json 并在预览页动画展示。

用法：python scripts/generate-skin-rework-assets.py
"""
from __future__ import annotations

import base64
import importlib.util
import json
import math
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
OUT_ROOT = ROOT / "assets-source/furnace-fire/assets/2026-12-17-skin-rework"

_spec = importlib.util.spec_from_file_location("generate_paddle_frames", ROOT / "scripts/generate-paddle-frames.py")
gpf = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(gpf)

# ---------------------------------------------------------------------------
# 挡板：复用既有 128×64 逻辑网格与像素画法，保证杆体几何与碰撞盒一致
# ---------------------------------------------------------------------------
OUTLINE = gpf.OUTLINE
OUTLINE_DEEP = gpf.OUTLINE_DEEP
GOLD_DEEP = gpf.GOLD_DEEP
GOLD = gpf.GOLD
GOLD_LIGHT = gpf.GOLD_LIGHT
GOLD_PALE = gpf.GOLD_PALE
CRIMSON_DEEP = gpf.CRIMSON_DEEP
CRIMSON = gpf.CRIMSON
CRIMSON_LIGHT = gpf.CRIMSON_LIGHT
EMBER_DEEP = gpf.EMBER_DEEP
EMBER = gpf.EMBER
EMBER_LIGHT = gpf.EMBER_LIGHT
EMBER_HI = gpf.EMBER_HI
EMBER_WHITE = gpf.EMBER_WHITE
BRASS_DEEP = gpf.BRASS_DEEP
BRASS_DARK = gpf.BRASS_DARK
BRASS_MID = gpf.BRASS_MID
BRASS = gpf.BRASS
BRASS_LIGHT = gpf.BRASS_LIGHT
BRASS_HI = gpf.BRASS_HI
BRASS_PALE = gpf.BRASS_PALE
STEEL_LIGHT = gpf.STEEL_LIGHT
STEEL = gpf.STEEL
STEEL_DARK = gpf.STEEL_DARK

BAR_X0, BAR_X1, BAR_Y0, BAR_Y1 = gpf.BAR_X0, gpf.BAR_X1, gpf.BAR_Y0, gpf.BAR_Y1
FLAME_SMALL = gpf.FLAME_SMALL
FLAME_BIG = gpf.FLAME_BIG

WOOD_DEEP = (58, 34, 22, 255)
WOOD_DARK = (88, 52, 30, 255)
WOOD_MID = (120, 72, 38, 255)
WOOD_LIGHT = (156, 98, 50, 255)
WOOD_HI = (194, 132, 72, 255)

ROWS_SET_EMBER = [
    OUTLINE, GOLD_PALE, GOLD_LIGHT, CRIMSON_LIGHT, CRIMSON, CRIMSON, CRIMSON, CRIMSON,
    CRIMSON_DEEP, CRIMSON_DEEP, CRIMSON_DEEP, EMBER_DEEP, EMBER_DEEP, OUTLINE, OUTLINE_DEEP,
]
ROWS_CHEST_EMBER = [
    OUTLINE, WOOD_HI, WOOD_LIGHT, WOOD_MID, WOOD_DARK, WOOD_MID, WOOD_DARK, WOOD_MID,
    WOOD_DARK, WOOD_DEEP, WOOD_DARK, WOOD_DEEP, WOOD_DEEP, OUTLINE, OUTLINE_DEEP,
]


def make_set_ember_paddle() -> gpf.Canvas:
    """套装奖励·余火纹：上元灯器主题，朱红漆身 + 金色灯格纹 + 灯芯火窗。"""
    c = gpf.Canvas()
    gpf.draw_bar(c, ROWS_SET_EMBER, GOLD_LIGHT, GOLD, GOLD_DEEP, rivet_hi=GOLD_PALE, rivet_lo=CRIMSON_DEEP)
    # 金色灯格：杆身两段的菱形灯窗格
    for cx in (26, 44, 84, 100):
        c.put(cx, BAR_Y0 + 4, GOLD_PALE)
        c.put(cx, BAR_Y0 + 5, GOLD_LIGHT)
        c.put(cx, BAR_Y0 + 6, CRIMSON_LIGHT)
        c.put(cx, BAR_Y0 + 7, GOLD_LIGHT)
        c.put(cx, BAR_Y0 + 8, GOLD)
    for x0, x1 in ((30, 41), (88, 99)):
        for i in range(x1 - x0 + 1):
            if i % 4 == 0:
                continue
            y = BAR_Y0 + 4 + (i % 4 if i < 4 else 3 - (i % 4))
            c.put(x0 + i, y, CRIMSON_LIGHT if i % 2 == 0 else GOLD_LIGHT)
    # 两端余火纹：金色火苗刻纹
    for bx in (36, 102):
        for dy, dxs in ((4, (0, 2)), (5, (1,)), (6, (0, 2)), (7, (1,)), (8, (0, 1, 2))):
            for dx in dxs:
                c.put(bx + dx, BAR_Y0 + dy, EMBER_HI)
    gpf.draw_side_vents(c, GOLD, GOLD_PALE, bright=True)
    gpf.draw_medallion(c, FLAME_BIG, GOLD, GOLD_LIGHT, GOLD_PALE, rim_hi=GOLD_PALE, rim_mid=GOLD, rim_lo=GOLD_DEEP, bright=True)
    gpf.draw_window(c, FLAME_BIG, EMBER, EMBER_LIGHT, EMBER_WHITE)
    # 灯芯窗里再点一小块白热
    c.put(63, 29, EMBER_WHITE)
    c.put(64, 29, EMBER_WHITE)
    return c


def make_chest_ember_paddle() -> gpf.Canvas:
    """宝箱道具·余火纹挡板：精良木身 + 铜箍 + 焦痕余火裂纹，朴素结实，不再和套装同图。"""
    c = gpf.Canvas()
    gpf.draw_bar(c, ROWS_CHEST_EMBER, BRASS_HI, BRASS, BRASS_DEEP, rivet_hi=BRASS_PALE, rivet_lo=BRASS_DEEP)
    # 木纹细线
    for x0, x1, y in ((36, 51, BAR_Y0 + 3), (76, 91, BAR_Y0 + 3), (38, 49, BAR_Y0 + 10), (78, 89, BAR_Y0 + 10)):
        c.hline(x0, x1, y, WOOD_HI if y == BAR_Y0 + 3 else WOOD_DEEP)
    # 两道铜箍加固
    for bx in (42, 85):
        for y in range(BAR_Y0 + 1, BAR_Y1):
            c.put(bx, y, BRASS_MID)
            c.put(bx + 1, y, BRASS_LIGHT if y <= BAR_Y0 + 4 else BRASS)
            c.put(bx + 2, y, BRASS_DARK)
        c.put(bx + 1, BAR_Y0 + 4, BRASS_PALE)
        c.put(bx + 1, BAR_Y1 - 3, BRASS_DEEP)
    # 焦痕余火裂纹
    for x, y in ((37, BAR_Y0 + 7), (38, BAR_Y0 + 8), (39, BAR_Y0 + 7), (40, BAR_Y0 + 6), (90, BAR_Y0 + 7), (91, BAR_Y0 + 8), (92, BAR_Y0 + 9)):
        c.put(x, y, EMBER_LIGHT)
    for x, y in ((38, BAR_Y0 + 6), (39, BAR_Y0 + 8), (91, BAR_Y0 + 7), (92, BAR_Y0 + 8)):
        c.put(x, y, EMBER)
    # 中央小余火窗（无吊坠、无侧灯，和其他木/铜挡板形成完全不同轮廓）
    gpf.draw_window(c, FLAME_SMALL, EMBER, EMBER_LIGHT, EMBER_HI)
    for x, y in ((24, BAR_Y0 + 3), (101, BAR_Y0 + 3)):
        c.put(x, y, WOOD_HI)
        c.put(x + 1, y, WOOD_MID)
    return c


# ---------------------------------------------------------------------------
# 余火球：统一圆形轮廓（逻辑 64×64，放大 2 倍到 128×128），只改配色与纹路
# ---------------------------------------------------------------------------
BALL_SIZE = 64
BALL_SCALE = 2
BALL_R = 27.5
CX = CY = (BALL_SIZE - 1) / 2.0

OUTLINE_BALL = (12, 20, 22, 255)

BALL_SPECS = [
    {
        "id": "ball-clean-stone",
        "name": "青石余火球",
        "rarity": "普通",
        "rarityKey": "normal",
        "pattern": "青灰圆石底 + 同心刻环 + 一道细余火裂纹",
        "ramp": [(22, 48, 46), (34, 76, 72), (50, 112, 104), (86, 156, 136), (168, 220, 196)],
        "hi": (226, 248, 232, 255),
        "accent": (240, 142, 72, 255),
        "accent2": (255, 206, 128, 255),
        "effects": {
            "glowColor": "#8fd8c4",
            "trailOuter": "#4f9e90",
            "trailInner": "#d8fff0",
            "sparkColor": "#f0a05a",
            "shape": "wisp",
            "length": 6,
            "sparks": 1,
            "glowStrength": 0.18,
        },
    },
    {
        "id": "ball-warm-copper",
        "name": "暖铜余火球",
        "rarity": "精良",
        "rarityKey": "fine",
        "pattern": "暖铜圆球 + 竖向弧形铜箍 + 中心火芯点",
        "ramp": [(84, 44, 24), (128, 68, 32), (178, 100, 46), (222, 144, 72), (255, 198, 124)],
        "hi": (255, 232, 176, 255),
        "accent": (255, 224, 150, 255),
        "accent2": (255, 168, 80, 255),
        "effects": {
            "glowColor": "#ffb05a",
            "trailOuter": "#c47032",
            "trailInner": "#ffe2a0",
            "sparkColor": "#ffd27a",
            "shape": "tail",
            "length": 9,
            "sparks": 2,
            "glowStrength": 0.28,
        },
    },
    {
        "id": "ball-liquid-gold",
        "name": "鎏金余火球",
        "rarity": "稀有",
        "rarityKey": "rare",
        "pattern": "鎏金圆球 + 斜向流动金纹 + 亮面高光",
        "ramp": [(122, 74, 18), (176, 110, 28), (232, 164, 48), (255, 206, 92), (255, 242, 184)],
        "hi": (255, 250, 218, 255),
        "accent": (255, 244, 190, 255),
        "accent2": (255, 214, 110, 255),
        "effects": {
            "glowColor": "#ffd76a",
            "trailOuter": "#d79a2c",
            "trailInner": "#fff3c4",
            "sparkColor": "#ffe38a",
            "shape": "ribbon",
            "length": 12,
            "sparks": 3,
            "glowStrength": 0.38,
        },
    },
    {
        "id": "ball-starfire",
        "name": "星火余火球",
        "rarity": "史诗",
        "rarityKey": "epic",
        "pattern": "暗红圆球 + 八角星纹 + 点点星屑",
        "ramp": [(92, 30, 16), (148, 52, 22), (212, 88, 28), (255, 146, 44), (255, 224, 150)],
        "hi": (255, 246, 204, 255),
        "accent": (255, 238, 176, 255),
        "accent2": (255, 160, 64, 255),
        "effects": {
            "glowColor": "#ffb347",
            "trailOuter": "#d95a1c",
            "trailInner": "#ffe8a8",
            "sparkColor": "#fff1c2",
            "shape": "comet",
            "length": 14,
            "sparks": 5,
            "glowStrength": 0.46,
        },
    },
    {
        "id": "ball-echo",
        "name": "回响余火球",
        "rarity": "史诗",
        "rarityKey": "epic",
        "pattern": "绛紫圆球 + 三重回响声纹 + 中心珠",
        "ramp": [(72, 20, 46), (116, 32, 72), (170, 52, 96), (224, 92, 124), (255, 182, 186)],
        "hi": (255, 226, 224, 255),
        "accent": (255, 196, 180, 255),
        "accent2": (255, 120, 140, 255),
        "effects": {
            "glowColor": "#ff8fa0",
            "trailOuter": "#a83c62",
            "trailInner": "#ffd8d6",
            "sparkColor": "#ffc0b4",
            "shape": "ripple",
            "length": 11,
            "sparks": 3,
            "glowStrength": 0.40,
        },
    },
    {
        "id": "ball-undying",
        "name": "不熄余火球",
        "rarity": "神话",
        "rarityKey": "mythic",
        "pattern": "玄黑球体 + 熔金裂纹 + 金环不熄火徽",
        "ramp": [(34, 28, 34), (64, 52, 50), (104, 80, 54), (178, 128, 58), (255, 214, 120)],
        "hi": (255, 246, 208, 255),
        "accent": (255, 224, 136, 255),
        "accent2": (255, 150, 58, 255),
        "effects": {
            "glowColor": "#ffe08a",
            "trailOuter": "#d98a24",
            "trailInner": "#fff6d2",
            "sparkColor": "#ffd978",
            "shape": "flame",
            "length": 16,
            "sparks": 7,
            "glowStrength": 0.55,
        },
    },
]


def clamp(v: float, lo: float, hi: float) -> float:
    return max(lo, min(hi, v))


def dist_to_segment(px: float, py: float, ax: float, ay: float, bx: float, by: float) -> float:
    vx, vy = bx - ax, by - ay
    wx, wy = px - ax, py - ay
    length2 = vx * vx + vy * vy
    if length2 <= 1e-9:
        return math.hypot(px - ax, py - ay)
    t = clamp((wx * vx + wy * vy) / length2, 0.0, 1.0)
    return math.hypot(px - (ax + vx * t), py - (ay + vy * t))


def near_polyline(px: float, py: float, points: list[tuple[float, float]], width: float) -> bool:
    return any(dist_to_segment(px, py, *points[i], *points[i + 1]) <= width for i in range(len(points) - 1))


def ball_pattern(spec_id: str, x: int, y: int, dx: float, dy: float, d: float, spec: dict):
    ramp = spec["ramp"]
    accent, accent2, hi = spec["accent"], spec["accent2"], spec["hi"]
    lx, ly = x + 0.5 - CX, y + 0.5 - CY
    if spec_id == "ball-clean-stone":
        if 0.54 <= d <= 0.64:
            return ramp[1]
        if 0.54 <= d <= 0.58 and dx + dy < -0.2:
            return ramp[4]
        # 一道自上而下的细裂纹
        if near_polyline(lx, ly, [(-4, -10), (0, -2), (-3, 6), (2, 15)], 1.0):
            return accent
        if near_polyline(lx, ly, [(0, -2), (5, 2)], 0.9):
            return accent2
        if d <= 0.18 and d >= 0.10:
            return ramp[1]
    elif spec_id == "ball-warm-copper":
        # 弧形竖箍
        for band in (-0.42, 0.42):
            if abs(dx - band) <= 0.075 and abs(dy) < 0.78:
                return ramp[4] if dx < 0 else ramp[2]
            if abs(dx - band) <= 0.14 and abs(dy) < 0.80 and ((band < 0 and -0.14 < dx - band < -0.075) or (band > 0 and 0.075 < dx - band <= 0.14)):
                return ramp[1] if band > 0 else ramp[2]
        if abs(dy) <= 0.06 and -0.42 <= dx <= 0.42:
            return ramp[1]
        if d <= 0.17:
            return accent if d > 0.10 else accent2
        if d <= 0.30 and d > 0.24 and dx + dy < 0:
            return ramp[4]
    elif spec_id == "ball-liquid-gold":
        # 斜向流动金纹（三条 S 形亮带）
        for offset in (-9.0, 0.0, 9.0):
            wave = offset + 4.4 * math.sin((lx + 14) * 0.26)
            if abs(ly - wave) <= 1.15 and abs(lx) <= 18:
                return hi if offset == 0 else accent
            if abs(ly - wave) <= 2.6 and abs(ly - wave) > 1.15 and offset == 0:
                return accent2
        if d <= 0.20 and d > 0.12 and dx + dy < 0:
            return hi
    elif spec_id == "ball-starfire":
        # 八角星：四长臂 + 四短斜臂
        if (abs(dx) <= 0.13 * (1 - abs(dy) * 0.7) and abs(dy) <= 0.66) or (abs(dy) <= 0.13 * (1 - abs(dx) * 0.7) and abs(dx) <= 0.66):
            return hi if d < 0.32 else accent
        if abs(abs(dx) - abs(dy)) <= 0.085 and max(abs(dx), abs(dy)) <= 0.44:
            return accent
        if d <= 0.16:
            return hi
        # 星屑
        for sx, sy in ((-0.55, -0.30), (0.50, -0.42), (0.44, 0.46), (-0.50, 0.44), (-0.28, 0.56), (0.58, 0.12)):
            if abs(dx - sx) <= 0.055 and abs(dy - sy) <= 0.055:
                return hi
    elif spec_id == "ball-echo":
        # 三重回响环
        for ring, color in ((0.36, accent), (0.58, accent2), (0.78, accent)):
            if abs(d - ring) <= 0.045:
                return color
        if d <= 0.15:
            return hi if d > 0.075 else accent
        if 0.24 <= d <= 0.28 and dx + dy < 0:
            return ramp[4]
    elif spec_id == "ball-undying":
        # 熔金裂纹（从中心向外放射的折线）
        cracks = [
            [(-9, -6), (-4, -8), (-1, -3)],
            [(6, -10), (3, -5), (8, -1)],
            [(12, 5), (5, 4), (3, 10)],
            [(-11, 7), (-4, 5), (-6, 13)],
            [(-1, 18), (2, 11), (8, 14)],
        ]
        if near_polyline(lx, ly, cracks[0], 0.95) or near_polyline(lx, ly, cracks[1], 0.95) or near_polyline(lx, ly, cracks[2], 0.95):
            return accent2
        if near_polyline(lx, ly, cracks[3], 0.95) or near_polyline(lx, ly, cracks[4], 0.95):
            return accent
        # 金环 + 中心不熄火徽
        if 0.36 <= d <= 0.45:
            return accent if dx + dy > 0.25 else hi
        if d <= 0.34:
            return ramp[0] if d > 0.24 else accent2
        if d <= 0.24 and abs(dx) <= 0.07:
            return accent
        if d <= 0.24 and 0.02 <= abs(dx) <= 0.13 and abs(dy) <= 0.17:
            return accent2
        if d <= 0.10 and dy >= -0.02:
            return hi
    return None


def render_round_ball(spec: dict) -> Image.Image:
    logical = Image.new("RGBA", (BALL_SIZE, BALL_SIZE), (0, 0, 0, 0))
    pixels = logical.load()
    ramp = [(r, g, b, 255) for (r, g, b) in spec["ramp"]]
    hi = spec["hi"]
    for y in range(BALL_SIZE):
        for x in range(BALL_SIZE):
            lx, ly = x + 0.5 - CX, y + 0.5 - CY
            d = math.hypot(lx, ly) / BALL_R
            if d > 1.0:
                continue
            dx, dy = lx / BALL_R, ly / BALL_R
            if d > 0.925:
                pixels[x, y] = OUTLINE_BALL if d <= 0.995 else OUTLINE_DEEP
                continue
            # 左上受光：基础分 5 档
            light = 0.56 - 0.44 * dx - 0.52 * dy
            # 轻微棋盘抖动让色阶过渡更像手绘像素
            checker = 0.035 if (x + y) % 2 == 0 else -0.03
            idx = int(clamp(light + checker, 0.0, 0.999) * len(ramp))
            color = ramp[idx]
            over = ball_pattern(spec["id"], x, y, dx, dy, d, spec)
            if over is not None:
                color = over
            # 右下边缘反光
            if 0.72 <= d <= 0.88 and dx > 0.28 and dy > 0.28 and (dx + dy) > 0.95:
                color = ramp[min(len(ramp) - 1, idx + 2)]
            # 左上高光弧
            if dx + dy < -0.55 and abs(d - 0.62) <= 0.085:
                color = hi
            if abs(dx + 0.42) <= 0.075 and abs(dy + 0.48) <= 0.075:
                color = hi
            pixels[x, y] = color
    return logical.resize((BALL_SIZE * BALL_SCALE, BALL_SIZE * BALL_SCALE), Image.Resampling.NEAREST)


def write_icon_set(canvas: gpf.Canvas, folder: Path, slug: str) -> list[Path]:
    folder.mkdir(parents=True, exist_ok=True)
    written = []
    icon = gpf.render_item_icon(canvas, angle=32.0, size=128)
    for size in (32, 64, 128):
        image = icon.resize((size, size), Image.Resampling.NEAREST) if size != 128 else icon
        path = folder / f"{slug}-{size}.png"
        image.save(path, optimize=True)
        written.append(path)
    return written


def b64(path: Path) -> str:
    return "data:image/png;base64," + base64.b64encode(path.read_bytes()).decode("ascii")


def build_preview_html(set_frame: Path, set_icon: Path, chest_frame: Path, chest_icon: Path, ball_paths: dict[str, Path], effects: list[dict]) -> str:
    cards = []
    for spec in BALL_SPECS:
        path = ball_paths[spec["id"]]
        eff = spec["effects"]
        cards.append(
            f"""
        <div class="card ball-card" data-id="{spec['id']}">
          <div class="ball-head">
            <img class="ball-big" src="{b64(path)}" alt="{spec['name']}"/>
            <div class="ball-info">
              <div class="ball-name">{spec['name']}</div>
              <div class="rarity r-{spec['rarityKey']}">{spec['rarity']} · 圆形统一球</div>
              <div class="ball-pattern">{spec['pattern']}</div>
              <div class="ball-effect"><span class="dot" style="background:{eff['glowColor']}"></span>拖尾：{eff['shape']} · {eff['length']} 段 · 火星 {eff['sparks']}</div>
            </div>
          </div>
          <canvas class="trail-canvas" width="720" height="240" data-spec='{json.dumps(spec, ensure_ascii=False)}'></canvas>
        </div>"""
        )
    return f"""<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8"/>
<title>2026-12-17 皮肤素材重做预览</title>
<style>
  * {{ box-sizing: border-box; }}
  body {{ margin: 0; padding: 28px; background: #f3e6c8; color: #26302e; font-family: "Microsoft YaHei", "PingFang SC", sans-serif; }}
  h1 {{ margin: 0 0 6px; font-size: 30px; color: #4a2a16; letter-spacing: 1px; }}
  .sub {{ margin: 0 0 22px; color: #6b5438; font-size: 14px; }}
  h2 {{ margin: 26px 0 12px; font-size: 22px; color: #4a2a16; border-left: 8px solid #d97836; padding-left: 12px; }}
  .row {{ display: flex; gap: 24px; flex-wrap: wrap; align-items: stretch; }}
  .card {{ background: #fff7e4; border: 3px solid #6b4524; border-radius: 14px; box-shadow: 0 4px 0 #c9a46b, inset 0 0 0 2px #e7c992; padding: 18px; }}
  .paddle-card {{ width: 560px; }}
  .paddle-card h3 {{ margin: 0 0 4px; font-size: 20px; color: #3d2414; }}
  .paddle-tag {{ display: inline-block; padding: 2px 10px; border-radius: 999px; font-size: 12px; color: #fff7e4; background: #a85222; margin-bottom: 10px; }}
  .paddle-tag.chest {{ background: #3c6f6a; }}
  .paddle-frame {{ width: 524px; height: 262px; image-rendering: pixelated; display: block; background: #203033; border-radius: 8px; border: 2px solid #33251a; }}
  .paddle-bottom {{ display: flex; align-items: center; gap: 14px; margin-top: 10px; }}
  .paddle-icon {{ width: 110px; height: 110px; image-rendering: pixelated; background: #203033; border-radius: 10px; border: 2px solid #33251a; }}
  .paddle-desc {{ font-size: 13px; line-height: 1.65; color: #5a4630; }}
  .grid {{ display: grid; grid-template-columns: repeat(3, 1fr); gap: 18px; }}
  .ball-card {{ padding: 14px; }}
  .ball-head {{ display: flex; gap: 12px; align-items: center; }}
  .ball-big {{ width: 128px; height: 128px; image-rendering: pixelated; flex: none; }}
  .ball-info {{ min-width: 0; }}
  .ball-name {{ font-size: 19px; font-weight: 700; color: #3d2414; }}
  .rarity {{ display: inline-block; margin: 4px 0; padding: 2px 8px; border-radius: 999px; font-size: 12px; color: #fff; background: #8a8a80; }}
  .rarity.r-fine {{ background: #4d8a5c; }}
  .rarity.r-rare {{ background: #2f6fa8; }}
  .rarity.r-epic {{ background: #7a4fa8; }}
  .rarity.r-mythic {{ background: #b8862a; }}
  .ball-pattern {{ font-size: 12.5px; line-height: 1.55; color: #5a4630; }}
  .ball-effect {{ margin-top: 4px; font-size: 12px; color: #6b5438; display: flex; align-items: center; gap: 6px; }}
  .dot {{ width: 10px; height: 10px; border-radius: 50%; display: inline-block; box-shadow: 0 0 6px currentColor; }}
  .trail-canvas {{ width: 100%; height: 120px; margin-top: 10px; background: #1d2426; border-radius: 8px; border: 2px solid #33251a; display: block; }}
  .foot {{ margin-top: 18px; font-size: 12.5px; color: #6b5438; }}
</style>
</head>
<body>
  <h1>新皮肤素材预览 · 2026-12-17 候选稿</h1>
  <p class="sub">本页为候选素材预览，尚未替换游戏内正式资源；确认后再接入。</p>

  <h2>一、挡板：两套「余火纹」拆成不同造型</h2>
  <div class="row">
    <div class="card paddle-card">
      <h3>套装奖励 · 余火纹（上元灯器）</h3>
      <span class="paddle-tag">套装皮肤 · 朱红漆身</span>
      <img class="paddle-frame" src="{b64(set_frame)}"/>
      <div class="paddle-bottom">
        <img class="paddle-icon" src="{b64(set_icon)}"/>
        <div class="paddle-desc">朱红漆面 + 金色菱形灯格纹 + 中央灯芯火窗，下端保留上元灯器吊坠；与宝箱木铜挡板一眼区分。</div>
      </div>
    </div>
    <div class="card paddle-card">
      <h3>宝箱道具 · 余火纹挡板（精良）</h3>
      <span class="paddle-tag chest">宝箱道具 · 旧木铜箍</span>
      <img class="paddle-frame" src="{b64(chest_frame)}"/>
      <div class="paddle-bottom">
        <img class="paddle-icon" src="{b64(chest_icon)}"/>
        <div class="paddle-desc">胡桃木杆身 + 两道铜箍加固 + 焦痕余火裂纹 + 小余火窗；去掉吊坠和侧灯，轮廓更朴素，和套装皮肤不再是同一张图。</div>
      </div>
    </div>
  </div>

  <h2>二、余火球：6 个皮肤全部重画为圆形球（不同配色与纹路）+ 炫光拖尾</h2>
  <div class="grid">
    {''.join(cards)}
  </div>
  <p class="foot">说明：每张卡片下方深色条是游戏内炫光拖尾的动效示意；球体碰撞体积不变，只更换外观与光效。</p>
  <script>
    const imgs = new Map();
    document.querySelectorAll('.trail-canvas').forEach((canvas) => {{
      const spec = JSON.parse(canvas.dataset.spec);
      const ctx = canvas.getContext('2d');
      const img = new Image();
      img.src = document.querySelector(`.ball-card[data-id="${{spec.id}}"] .ball-big`).src;
      imgs.set(canvas, img);
      const eff = spec.effects;
      const W = canvas.width, H = canvas.height;
      const rgba = (hex, a) => {{
        const n = parseInt(hex.slice(1), 16);
        return `rgba(${{(n >> 16) & 255}},${{(n >> 8) & 255}},${{n & 255}},${{a}})`;
      }};
      const start = performance.now() - 900;
      function draw(now) {{
        const t = ((now - start) / 1000) % 2.6;
        ctx.clearRect(0, 0, W, H);
        ctx.fillStyle = '#1d2426';
        ctx.fillRect(0, 0, W, H);
        // 背景微光
        const grd = ctx.createRadialGradient(W * 0.55, H * 0.5, 10, W * 0.55, H * 0.5, W * 0.6);
        grd.addColorStop(0, rgba(eff.glowColor, 0.20));
        grd.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = grd;
        ctx.fillRect(0, 0, W, H);
        const path = (u) => {{
          const x = 88 + (W - 176) * u;
          const y = H * 0.52 + Math.sin(u * Math.PI * 2.2) * 30;
          return {{ x, y }};
        }};
        const progress = Math.min(1, t / 1.9);
        const head = path(progress);
        const pts = [];
        for (let i = 0; i <= eff.length; i++) {{
          const u = Math.max(0, Math.min(1, progress - i * 0.026));
          pts.push(path(u));
        }}
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        // 外层拖尾
        for (let i = 1; i < pts.length; i++) {{
          const ratio = 1 - i / pts.length;
          ctx.strokeStyle = rgba(eff.trailOuter, 0.35 + 0.55 * ratio);
          ctx.lineWidth = 5 + (eff.shape === 'wisp' ? 10 : 19) * ratio;
          ctx.beginPath(); ctx.moveTo(pts[i - 1].x, pts[i - 1].y); ctx.lineTo(pts[i].x, pts[i].y); ctx.stroke();
        }}
        // 内层亮芯
        for (let i = 1; i < pts.length; i++) {{
          const ratio = 1 - i / pts.length;
          ctx.strokeStyle = rgba(eff.trailInner, 0.6 + 0.35 * ratio);
          ctx.lineWidth = 3 + (eff.shape === 'ribbon' ? 10 : 7) * ratio;
          ctx.beginPath(); ctx.moveTo(pts[i - 1].x, pts[i - 1].y); ctx.lineTo(pts[i].x, pts[i].y); ctx.stroke();
        }}
        // 各拖尾形态的差异细节
        if (eff.shape === 'ribbon') {{
          // 鎏金：两条并行的流动光带
          ctx.strokeStyle = rgba(eff.sparkColor, 0.65);
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          pts.forEach((p, i) => {{ const yy = p.y - 10 - Math.sin(i * 0.8 + now / 260) * 4; if (i === 0) ctx.moveTo(p.x, yy); else ctx.lineTo(p.x, yy); }});
          ctx.stroke();
        }}
        if (eff.shape === 'flame') {{
          // 不熄：沿尾迹跳动的金色火舌
          for (let i = 1; i < pts.length; i += 2) {{
            const p = pts[i];
            const flick = 0.6 + 0.4 * Math.sin(now / 90 + i * 1.4);
            const h = 20 * flick * (1 - i / pts.length);
            ctx.fillStyle = rgba(i % 4 === 1 ? eff.sparkColor : eff.trailOuter, 0.8);
            ctx.beginPath();
            ctx.moveTo(p.x - 7, p.y); ctx.lineTo(p.x + 7, p.y); ctx.lineTo(p.x + Math.sin(now / 110 + i) * 5, p.y - h); ctx.closePath(); ctx.fill();
          }}
        }}
        // 球体光晕
        const halo = ctx.createRadialGradient(head.x, head.y, 16, head.x, head.y, 66);
        halo.addColorStop(0, rgba(eff.glowColor, 0.7 + eff.glowStrength * 0.4));
        halo.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = halo;
        ctx.beginPath(); ctx.arc(head.x, head.y, 66, 0, Math.PI * 2); ctx.fill();
        // 火星/星屑
        for (let s = 0; s < eff.sparks; s++) {{
          const idx = 1 + ((s * 3 + Math.floor(now / 90)) % Math.max(1, pts.length - 1));
          const p = pts[idx] || head;
          const flick = 0.5 + 0.5 * Math.sin(now / 120 + s * 1.9);
          ctx.fillStyle = rgba(eff.sparkColor, flick > 0.35 ? 0.95 : 0.45);
          const size = 5 + (s % 2) * 3;
          ctx.fillRect(p.x + Math.sin(s * 2.3 + now / 220) * 18 - size / 2, p.y + Math.cos(s * 1.7 + now / 190) * 18 - size / 2, size, size);
        }}
        // 回响的涟漪环
        if (eff.shape === 'ripple') {{
          for (let r = 0; r < 3; r++) {{
            const rr = 34 + ((now / 12 + r * 24) % 52);
            ctx.strokeStyle = rgba(eff.glowColor, 0.55 - r * 0.12);
            ctx.lineWidth = 3;
            ctx.beginPath(); ctx.arc(head.x, head.y, rr, 0, Math.PI * 2); ctx.stroke();
          }}
        }}
        // 球体本体
        if (img.complete) ctx.drawImage(img, head.x - 44, head.y - 44, 88, 88);
        requestAnimationFrame(draw);
      }}
      requestAnimationFrame(draw);
    }});
  </script>
</body>
</html>
"""


def main() -> None:
    OUT_ROOT.mkdir(parents=True, exist_ok=True)
    paddles_dir = OUT_ROOT / "paddles"
    balls_dir = OUT_ROOT / "balls"
    preview_dir = OUT_ROOT / "preview"
    paddles_dir.mkdir(parents=True, exist_ok=True)
    balls_dir.mkdir(parents=True, exist_ok=True)
    preview_dir.mkdir(parents=True, exist_ok=True)

    written: list[Path] = []
    manifest = {"generatedAt": "2026-12-17", "status": "candidate-preview-not-integrated", "paddles": [], "balls": []}

    set_canvas = make_set_ember_paddle()
    chest_canvas = make_chest_ember_paddle()
    set_frame = paddles_dir / "set-ember-frame-256x128.png"
    chest_frame = paddles_dir / "chest-ember-frame-256x128.png"
    set_canvas.to_image().save(set_frame, optimize=True)
    chest_canvas.to_image().save(chest_frame, optimize=True)
    written.extend([set_frame, chest_frame])
    icon_paths = write_icon_set(set_canvas, paddles_dir, "set-ember-icon")
    icon_paths += write_icon_set(chest_canvas, paddles_dir, "chest-ember-icon")
    written.extend(icon_paths)
    manifest["paddles"] = [
        {
            "id": "set-ember-pattern",
            "label": "套装奖励·余火纹（上元灯器）",
            "category": "set-skin",
            "frame": str(set_frame.relative_to(OUT_ROOT)).replace("\\", "/"),
            "icons": [str(p.relative_to(OUT_ROOT)).replace("\\", "/") for p in icon_paths[:3]],
            "notes": "朱红漆身 + 金色菱形灯格纹 + 灯芯火窗 + 吊坠",
        },
        {
            "id": "paddle-ember-pattern",
            "label": "宝箱道具·余火纹挡板（精良）",
            "category": "chest-item",
            "frame": str(chest_frame.relative_to(OUT_ROOT)).replace("\\", "/"),
            "icons": [str(p.relative_to(OUT_ROOT)).replace("\\", "/") for p in icon_paths[3:]],
            "notes": "胡桃木杆身 + 铜箍 + 焦痕余火裂纹 + 小余火窗，无吊坠无侧灯",
        },
    ]

    ball_paths: dict[str, Path] = {}
    for spec in BALL_SPECS:
        image = render_round_ball(spec)
        stem = f"ball-{spec['id'].removeprefix('ball-')}"
        sizes = {}
        for size in (128, 64, 32):
            out = balls_dir / f"{stem}-{size}.png"
            (image.resize((size, size), Image.Resampling.NEAREST) if size != 128 else image).save(out, optimize=True)
            written.append(out)
            sizes[str(size)] = str(out.relative_to(OUT_ROOT)).replace("\\", "/")
        ball_paths[spec["id"]] = balls_dir / f"{stem}-128.png"
        manifest["balls"].append(
            {
                "id": spec["id"],
                "name": spec["name"],
                "rarity": spec["rarity"],
                "pattern": spec["pattern"],
                "files": sizes,
                "effects": spec["effects"],
            }
        )

    effects_spec = {"generatedAt": "2026-12-17", "note": "候选效果参数，确认后再写入运行时 drawTrails / drawBallSkinAura", "balls": {spec["id"]: spec["effects"] for spec in BALL_SPECS}}
    spec_path = OUT_ROOT / "effects-spec.json"
    spec_path.write_text(json.dumps(effects_spec, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    manifest_path = OUT_ROOT / "manifest.json"
    manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    written.extend([spec_path, manifest_path])

    html = build_preview_html(set_frame, icon_paths[2], chest_frame, icon_paths[5], ball_paths, [spec["effects"] for spec in BALL_SPECS])
    html_path = preview_dir / "skin-rework-preview.html"
    html_path.write_text(html, encoding="utf-8")
    written.append(html_path)
    print(json.dumps({"ok": True, "files": [str(p.relative_to(ROOT)).replace("\\", "/") for p in written]}, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
