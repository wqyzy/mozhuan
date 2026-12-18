#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""2026-12-18 神话级挡板皮肤「不熄炉心 / 炉心挡板」重做为火焰熔岩风（与当前首页标题视觉统一）。

处理内容：
1. 重画 A03 frame 02（不熄炉心）：黑曜玄武岩杆身 + 熔岩裂纹 + 炽金顶缘 +
   中央烈焰炉心窗 + 熔岩侧风口 + 火焰纹章吊坠 + 两侧火翼与火星。
2. 重建 A03 sprite-sheet、更新 frames.json 尺寸不变。
3. 重新生成 B18 图标 formal/b18/paddle-skin-undying-heart-{32,64,128}.png（宝箱页/图鉴共用）。
4. 同步 game/assets/v05/asset-manifest.json 与源副本目录。
5. 输出预览图到 _temp/paddle-rework/mythic-lava-paddle-preview.png 供人工检查。

用法：python scripts/rework-mythic-paddle.py
"""
from __future__ import annotations

import hashlib
import importlib.util
import json
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
V05 = ROOT / "game/assets/v05"

_spec = importlib.util.spec_from_file_location("generate_paddle_frames", ROOT / "scripts/generate-paddle-frames.py")
gpf = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(gpf)

OUTLINE = gpf.OUTLINE
OUTLINE_DEEP = gpf.OUTLINE_DEEP
# 火焰熔岩色板：与首页「炉火不熄」标题的深红—熔橙—炽金一致。
LAVA_BLACK = (14, 8, 10, 255)
BASALT_DARK = (40, 20, 18, 255)
BASALT = (62, 30, 24, 255)
BASALT_HI = (94, 46, 34, 255)
CRIMSON_DEEP = (112, 20, 10, 255)
CRIMSON = (154, 32, 14, 255)
LAVA_RED = (206, 52, 18, 255)
LAVA_ORANGE = (244, 108, 30, 255)
LAVA_GOLD = (255, 172, 58, 255)
LAVA_PALE = (255, 222, 134, 255)
LAVA_WHITE = (255, 246, 206, 255)

MYTHIC_ROWS = [
    OUTLINE,           # y22
    LAVA_WHITE,        # y23 炽白熔金顶缘
    LAVA_PALE,         # y24
    LAVA_GOLD,         # y25
    LAVA_ORANGE,       # y26
    BASALT_HI,         # y27 黑曜岩身
    BASALT,            # y28
    BASALT_DARK,       # y29
    (52, 24, 20, 255), # y30
    (78, 18, 12, 255), # y31
    CRIMSON_DEEP,      # y32
    (84, 18, 10, 255), # y33
    (50, 12, 8, 255),  # y34
    OUTLINE,           # y35
    OUTLINE_DEEP,      # y36
]

A03_FILES = [
    "frame_00_余火纹.png",
    "frame_01_流金.png",
    "frame_02_不熄炉心.png",
    "frame_03_听火.png",
    "frame_04_玄铁.png",
    "frame_05_余火纹挡板.png",
    "frame_06_五彩流光.png",
    "frame_07_回响.png",
]


def draw_lava_vent(c: gpf.Canvas, cx: int) -> None:
    """熔岩侧风口：黑曜石框 + 内部炽红熔缝。"""
    x0, y0 = cx - 5, 37
    c.rect(x0, y0, 11, 8, OUTLINE)
    c.rect(x0 + 1, y0 + 1, 9, 6, BASALT_DARK)
    c.hline(x0 + 1, x0 + 9, y0 + 1, BASALT_HI)
    c.hline(x0 + 1, x0 + 9, y0 + 6, CRIMSON_DEEP)
    # 熔缝：外层深红、内层橙金、中心白热
    c.rect(cx - 3, y0 + 3, 7, 2, CRIMSON)
    c.rect(cx - 2, y0 + 3, 5, 1, LAVA_ORANGE)
    c.put(cx - 1, y0 + 3, LAVA_PALE)
    c.put(cx + 1, y0 + 4, LAVA_GOLD)
    # 四角铆钉
    for px, py, color in ((x0 + 1, y0 + 1, LAVA_PALE), (x0 + 9, y0 + 1, LAVA_PALE), (x0 + 1, y0 + 6, LAVA_GOLD), (x0 + 9, y0 + 6, LAVA_GOLD)):
        c.put(px, py, color)


def draw_lava_cracks(c: gpf.Canvas) -> None:
    """杆身熔岩裂纹：亮金/橙红折线从中央炉心窗向两侧蔓延。"""
    # 左半段裂纹
    left = [(21, 33), (25, 30), (28, 32), (31, 28), (34, 30), (37, 27), (40, 29), (43, 27), (46, 30), (49, 28), (52, 31)]
    for i in range(len(left) - 1):
        (x0, y0), (x1, y1) = left[i], left[i + 1]
        steps = max(abs(x1 - x0), abs(y1 - y0))
        for s in range(steps + 1):
            x = x0 + round((x1 - x0) * s / max(1, steps))
            y = y0 + round((y1 - y0) * s / max(1, steps))
            if s == 0 or s == steps:
                c.put(x, y, LAVA_RED)
            elif (x + y) % 3 == 0:
                c.put(x, y, LAVA_PALE)
            else:
                c.put(x, y, LAVA_GOLD)
    # 左段分支
    for x, y, color in (
        (26, 29, LAVA_ORANGE), (26, 28, LAVA_RED), (31, 27, LAVA_ORANGE),
        (37, 26, LAVA_ORANGE), (37, 25, LAVA_RED), (43, 26, LAVA_ORANGE),
        (46, 29, LAVA_PALE), (49, 27, LAVA_ORANGE), (34, 31, LAVA_RED),
    ):
        c.put(x, y, color)
    # 右半段镜像
    for (x, y) in left + [(26, 29), (26, 28), (31, 27), (37, 26), (37, 25), (43, 26), (46, 29), (49, 27), (34, 31)]:
        mx = 127 - x
        color = LAVA_ORANGE if (x, y) in ((26, 29), (31, 27), (37, 26), (43, 26), (49, 27)) else LAVA_GOLD
        if (x, y) in ((26, 28), (37, 25), (34, 31)):
            color = LAVA_RED
        elif (x, y) in ((46, 29),):
            color = LAVA_PALE
        c.put(mx, y, color)
    # 两条黑曜石装甲接缝（带熔光边）
    for seam_x in (41, 86):
        for y in range(27, 35):
            c.put(seam_x, y, LAVA_BLACK)
            c.put(seam_x + (1 if seam_x < 64 else -1), y, CRIMSON_DEEP)
    # 顶缘下方的熔岩滴落感高光
    for x0, x1 in ((22, 24), (44, 46), (80, 82), (102, 104)):
        c.hline(x0, x1, 27, LAVA_PALE)
    # 窗口左右两侧的高热亮斑
    for px, py in ((52, 29), (52, 31), (75, 29), (75, 31)):
        c.put(px, py, LAVA_PALE)


def draw_fire_wing(c: gpf.Canvas, mirror: bool = False) -> None:
    """杆体两端的火翼：从铁箍外侧向上卷起的火焰。"""
    pixels = [
        (10, 18, LAVA_RED), (10, 19, LAVA_ORANGE), (9, 20, LAVA_RED), (9, 21, LAVA_ORANGE),
        (10, 21, LAVA_GOLD), (8, 22, LAVA_RED), (9, 22, LAVA_ORANGE), (10, 22, LAVA_PALE),
        (7, 23, LAVA_RED), (8, 23, LAVA_ORANGE), (9, 23, LAVA_GOLD), (10, 23, LAVA_PALE),
        (6, 24, LAVA_RED), (7, 24, LAVA_ORANGE), (8, 24, LAVA_GOLD), (9, 24, LAVA_ORANGE),
        (6, 25, CRIMSON_DEEP), (7, 25, LAVA_RED), (8, 25, LAVA_ORANGE), (6, 26, CRIMSON_DEEP),
        (7, 26, LAVA_RED), (8, 26, LAVA_GOLD), (9, 26, LAVA_RED), (12, 25, LAVA_ORANGE),
        (12, 26, LAVA_RED), (11, 24, LAVA_GOLD), (13, 27, LAVA_RED),
    ]
    for x, y, color in pixels:
        c.put(127 - x if mirror else x, y, color)


def draw_fire_crest(c: gpf.Canvas) -> None:
    """炉心窗正上方的火焰冠，和首页标题火焰呼应。"""
    bitmap = [
        "......o......",
        ".....oro.....",
        "....or1o.....",
        "....o12ro....",
        "...o12321o...",
        "...o12332o...",
        "..o123432o...",
        "..o1234321o..",
        ".o12344321o..",
        ".o123343221o.",
        "o12233322221o",
        "o11222222111o",
    ]
    palette = {
        "o": CRIMSON_DEEP,
        "1": LAVA_RED,
        "2": LAVA_ORANGE,
        "3": LAVA_GOLD,
        "4": LAVA_WHITE,
    }
    w = len(bitmap[0])
    h = len(bitmap)
    x0 = 64 - w // 2
    y0 = 22 - h
    for row, line in enumerate(bitmap):
        for col, ch in enumerate(line):
            if ch in palette:
                c.put(x0 + col, y0 + row, palette[ch])


def make_mythic_lava_paddle() -> gpf.Canvas:
    c = gpf.Canvas()
    gpf.draw_bar(
        c,
        MYTHIC_ROWS,
        cap_light=LAVA_WHITE,
        cap_mid=LAVA_GOLD,
        cap_dark=CRIMSON_DEEP,
        rivet_hi=LAVA_WHITE,
        rivet_lo=LAVA_ORANGE,
    )
    draw_lava_cracks(c)
    # 两端火翼 + 中央火焰冠
    draw_fire_wing(c, mirror=False)
    draw_fire_wing(c, mirror=True)
    draw_fire_crest(c)
    # 侧风口与中央炉心
    draw_lava_vent(c, 29)
    draw_lava_vent(c, 99)
    gpf.draw_medallion(
        c,
        gpf.FLAME_BIG,
        LAVA_RED,
        LAVA_GOLD,
        LAVA_WHITE,
        rim_hi=LAVA_PALE,
        rim_mid=LAVA_GOLD,
        rim_lo=CRIMSON_DEEP,
        bright=True,
    )
    gpf.draw_window(c, gpf.FLAME_BIG, LAVA_RED, LAVA_GOLD, LAVA_WHITE)
    # 炉心窗中心白热亮点 + 窗内小火星
    for px, py in ((63, 28), (64, 28), (63, 29)):
        c.put(px, py, LAVA_WHITE)
    for px, py in ((61, 27), (66, 27), (60, 30), (67, 30)):
        c.put(px, py, LAVA_PALE)
    # 吊坠底部额外熔滴
    for px, py, color in ((61, 50, LAVA_ORANGE), (62, 51, LAVA_GOLD), (63, 52, LAVA_PALE), (64, 52, LAVA_GOLD), (65, 51, LAVA_ORANGE), (66, 50, LAVA_RED)):
        c.put(px, py, color)
    # 飘散火星（杆体上方/两侧）
    for px, py, color in (
        (20, 19, LAVA_PALE), (24, 16, LAVA_ORANGE), (33, 14, LAVA_GOLD), (48, 13, LAVA_ORANGE),
        (80, 14, LAVA_GOLD), (95, 15, LAVA_PALE), (104, 18, LAVA_ORANGE), (112, 15, LAVA_GOLD),
    ):
        c.put(px, py, color)
    return c


def write_meta(path: Path) -> None:
    meta_path = path.with_suffix(path.suffix + ".meta")
    if meta_path.exists():
        return
    import uuid
    uuid_value = str(uuid.uuid5(uuid.NAMESPACE_URL, "furnace-fire/" + path.relative_to(ROOT).as_posix()))
    texture_uuid = uuid_value + "@6c48a"
    meta = {
        "ver": "1.0.27", "importer": "image", "imported": True, "uuid": uuid_value, "files": [".json", ".png"],
        "subMetas": {"6c48a": {
            "importer": "texture", "uuid": texture_uuid, "displayName": path.stem, "id": "6c48a", "name": "texture",
            "userData": {"wrapModeS": "repeat", "wrapModeT": "repeat", "minfilter": "nearest", "magfilter": "nearest", "mipfilter": "none", "anisotropy": 0, "isUuid": True, "imageUuidOrDatabaseUri": uuid_value, "visible": False},
            "ver": "1.0.22", "imported": True, "files": [".json"], "subMetas": {},
        }},
        "userData": {"type": "texture", "fixAlphaTransparencyArtifacts": False, "hasAlpha": True, "redirect": texture_uuid},
    }
    meta_path.write_text(json.dumps(meta, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def rebuild_a03(new_frame: Image.Image) -> list[Path]:
    frames_dir = V05 / "core/A03/frames"
    target = frames_dir / A03_FILES[2]
    new_frame.save(target, optimize=True)
    written = [target]
    images: list[Image.Image] = []
    for name in A03_FILES:
        path = frames_dir / name
        if name == A03_FILES[2]:
            images.append(new_frame)
        else:
            images.append(Image.open(path).convert("RGBA"))
    sheet = Image.new("RGBA", (256 * len(images), 128), (0, 0, 0, 0))
    for index, image in enumerate(images):
        sheet.paste(image, (index * 256, 0))
    sheet_path = V05 / "core/A03/sprite-sheet.png"
    sheet.save(sheet_path)
    written.append(sheet_path)
    frames_json = V05 / "core/A03/frames.json"
    data = json.loads(frames_json.read_text(encoding="utf-8"))
    data["name"] = "老火钳皮肤×8"
    data["columns"] = len(A03_FILES)
    data["frameCount"] = len(A03_FILES)
    data["variants"] = [
        {
            "index": index,
            "label": ["余火纹", "流金", "不熄炉心", "听火", "玄铁", "余火纹挡板", "五彩流光", "回响"][index],
            "durationMs": 0,
            "file": "A03/frames/" + filename,
            "rect": [index * 256, 0, 256, 128],
            "seed": [20261205, 20262214, 20263223, 20264232, 20265241, 20266250, 20267259, 20268268][index],
        }
        for index, filename in enumerate(A03_FILES)
    ]
    frames_json.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    written.append(frames_json)
    return written


def render_mythic_icon(canvas: gpf.Canvas, size: int = 128) -> Image.Image:
    """神话挡板图标：裁到杆身主体后轻斜 22°，避免顶冠/火翼把图标压得太细。"""
    logical = Image.new("RGBA", (gpf.W, gpf.H), (0, 0, 0, 0))
    logical.putdata([pixel for row in canvas.pixels for pixel in row])
    cropped = logical.crop((12, 17, 116, 54))
    rotated = cropped.rotate(22.0, resample=Image.Resampling.NEAREST, expand=True)
    bbox = rotated.getbbox()
    if bbox:
        rotated = rotated.crop(bbox)
    limit = size - 16
    scale = min(limit / rotated.width, limit / rotated.height)
    target = (max(1, int(round(rotated.width * scale))), max(1, int(round(rotated.height * scale))))
    scaled = rotated.resize(target, Image.Resampling.NEAREST)
    icon = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    icon.alpha_composite(scaled, ((size - target[0]) // 2, (size - target[1]) // 2))
    return icon


def save_icons(canvas: gpf.Canvas) -> list[Path]:
    written: list[Path] = []
    icon = render_mythic_icon(canvas, size=128)
    game_dir = V05 / "formal/b18"
    source_dir = ROOT / "assets-source/furnace-fire/assets/asset-batch-20261209/processed/b18"
    if source_dir.exists():
        for size in (32, 64, 128):
            out = icon.resize((size, size), Image.Resampling.NEAREST) if size != 128 else icon
            out.save(source_dir / f"paddle-skin-undying-heart-{size}.png", optimize=True)
    for size in (32, 64, 128):
        path = game_dir / f"paddle-skin-undying-heart-{size}.png"
        out = icon.resize((size, size), Image.Resampling.NEAREST) if size != 128 else icon
        out.save(path, optimize=True)
        write_meta(path)
        written.append(path)
    return written


def update_manifest(paths: list[Path]) -> None:
    manifest_path = V05 / "asset-manifest.json"
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    entries = {entry["path"]: entry for entry in manifest["files"]}
    for path in paths:
        rel = path.relative_to(V05).as_posix()
        data = path.read_bytes()
        digest = hashlib.sha256(data).hexdigest()
        if rel in entries:
            entries[rel]["bytes"] = len(data)
            entries[rel]["sha256"] = digest
            entries[rel]["sourceSha256"] = digest
        else:
            entry = {"path": rel, "bytes": len(data), "sha256": digest, "sourceSha256": digest}
            manifest["files"].append(entry)
            entries[rel] = entry
    manifest["fileCount"] = len(manifest["files"])
    manifest["totalBytes"] = sum(entry["bytes"] for entry in manifest["files"])
    manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def main() -> None:
    canvas = make_mythic_lava_paddle()
    frame = canvas.to_image()
    written = rebuild_a03(frame)
    written.extend(save_icons(canvas))
    update_manifest(written)

    preview_dir = ROOT / "_temp/paddle-rework"
    preview_dir.mkdir(parents=True, exist_ok=True)
    old_frame = Image.open(V05 / "core/A03/frames" / A03_FILES[2]).convert("RGBA") if False else None
    sheet = Image.new("RGBA", (840, 380), (18, 12, 12, 255))
    # 上排：新帧放大 2 倍展示；右侧：三档图标
    sheet.alpha_composite(frame.resize((512, 256), Image.Resampling.NEAREST), (8, 40))
    icon128 = Image.open(V05 / "formal/b18/paddle-skin-undying-heart-128.png").convert("RGBA")
    sheet.alpha_composite(icon128, (548, 70))
    sheet.alpha_composite(Image.open(V05 / "formal/b18/paddle-skin-undying-heart-64.png").convert("RGBA"), (700, 102))
    sheet.alpha_composite(Image.open(V05 / "formal/b18/paddle-skin-undying-heart-32.png").convert("RGBA"), (792, 118))
    sheet.save(preview_dir / "mythic-lava-paddle-preview.png")
    print(json.dumps({"ok": True, "files": [p.relative_to(ROOT).as_posix() for p in written]}, ensure_ascii=False))


if __name__ == "__main__":
    main()
