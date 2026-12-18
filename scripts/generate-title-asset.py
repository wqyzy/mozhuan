#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""2026-12-18 生成「铁匠打砖块」中国风墨迹标题素材。

参考《大侠立志传》标题：毛笔行楷、字有大有小、错落排布、深色墨迹、浅色描边与淡阴影。
产出：game/assets/v05/formal/title/iron-smith-title-1280x520.png（2 倍图，运行时显示 640x260）
并同步 v05/asset-manifest.json 与 .meta。

用法：python scripts/generate-title-asset.py
"""
from __future__ import annotations

import hashlib
import json
import math
import random
import uuid
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parent.parent
V05 = ROOT / "game/assets/v05"
OUT_DIR = V05 / "formal/title"
OUT_PATH = OUT_DIR / "iron-smith-title-1280x520.png"
FONT_PATH = "C:/Windows/Fonts/STXINGKA.TTF"

CANVAS_W, CANVAS_H = 1280, 520

# 2026-12-18 用户选定 V3「中轴拱卫」：中间「打」最大且正立，左右两侧同角度向中心倾斜，
# 五字沿拱形排布成炉口；底部中央留出向上火星，与下方小字「炉火不熄」的火光衔接。
# 每个字：(字符, 字号, 中心 x, 中心 y, 旋转角度)
CHARS = [
    ("铁", 252, 158, 330, 7.0),
    ("匠", 208, 384, 282, 4.0),
    ("打", 310, 630, 250, 0.0),
    ("砖", 208, 876, 282, -4.0),
    ("块", 254, 1102, 330, -7.0),
]

# 底部中央向上的火星：(x 偏移, y, 大小, 透明度)
SPARK_TRAIL = [
    (0, 506, 5.5, 235), (-9, 497, 4.5, 225), (8, 490, 4.5, 215), (-4, 481, 5.0, 210),
    (11, 474, 3.6, 200), (-12, 468, 4.0, 195), (3, 460, 4.4, 190), (-6, 452, 3.2, 180),
    (7, 445, 3.4, 170), (-2, 438, 2.8, 160),
]

INK_TOP = (66, 54, 46)
INK_BOTTOM = (26, 22, 20)
OUTLINE_COLOR = (252, 243, 222, 255)
SHADOW_COLOR = (14, 10, 8, 170)


def render_char_mask(char: str, size: int, outline: int) -> Image.Image:
    """返回单字带描边的 alpha 蒙版（白=墨/描边都会盖住的区域，黑=透明）。"""
    padding = outline + 12
    font = ImageFont.truetype(FONT_PATH, size)
    probe = Image.new("L", (8, 8), 0)
    bbox = ImageDraw.Draw(probe).textbbox((0, 0), char, font=font, stroke_width=outline)
    w = bbox[2] - bbox[0] + padding * 2
    h = bbox[3] - bbox[1] + padding * 2
    mask = Image.new("L", (w, h), 0)
    draw = ImageDraw.Draw(mask)
    draw.text((padding - bbox[0], padding - bbox[1]), char, font=font, fill=255, stroke_width=outline, stroke_fill=255)
    return mask


def render_char_fill(char: str, size: int, bold: int = 5) -> Image.Image:
    """返回单字本体（不含描边）的 alpha 蒙版；加粗笔画让行楷更有毛笔厚重感。"""
    padding = bold + 16
    font = ImageFont.truetype(FONT_PATH, size)
    probe = Image.new("L", (8, 8), 0)
    bbox = ImageDraw.Draw(probe).textbbox((0, 0), char, font=font, stroke_width=bold)
    w = bbox[2] - bbox[0] + padding * 2
    h = bbox[3] - bbox[1] + padding * 2
    mask = Image.new("L", (w, h), 0)
    draw = ImageDraw.Draw(mask)
    draw.text((padding - bbox[0], padding - bbox[1]), char, font=font, fill=255, stroke_width=bold, stroke_fill=255)
    return mask


def ink_texture(size: tuple[int, int], seed: int) -> Image.Image:
    """生成带细微浓淡颗粒的墨色纹理。"""
    w, h = size
    rng = random.Random(seed)
    tex = Image.new("RGB", (w, h))
    px = tex.load()
    for y in range(h):
        t = y / max(1, h - 1)
        base = tuple(int(INK_TOP[i] + (INK_BOTTOM[i] - INK_TOP[i]) * t) for i in range(3))
        for x in range(w):
            grain = rng.uniform(-11, 11)
            # 略带一点青/棕的墨色变化，模拟彩铅/水墨的冷暖交错。
            tint = math.sin((x * 0.045 + y * 0.07)) * 5
            px[x, y] = (
                max(0, min(255, int(base[0] + grain + tint))),
                max(0, min(255, int(base[1] + grain + tint * 0.4))),
                max(0, min(255, int(base[2] + grain - tint * 0.5))),
            )
    return tex


def build_title() -> Image.Image:
    canvas = Image.new("RGBA", (CANVAS_W, CANVAS_H), (0, 0, 0, 0))
    shadow_layer = Image.new("RGBA", (CANVAS_W, CANVAS_H), (0, 0, 0, 0))
    outline_layer = Image.new("RGBA", (CANVAS_W, CANVAS_H), (0, 0, 0, 0))
    fill_layer = Image.new("RGBA", (CANVAS_W, CANVAS_H), (0, 0, 0, 0))
    texture = ink_texture((CANVAS_W, CANVAS_H), 20261218)

    for index, (char, size, cx, cy, angle) in enumerate(CHARS):
        # 描边层比本体粗 7px；本体与描边分别旋转后叠加。
        outline_mask = render_char_mask(char, size, 14).rotate(angle, resample=Image.Resampling.BICUBIC, expand=True)
        fill_mask = render_char_fill(char, size).rotate(angle, resample=Image.Resampling.BICUBIC, expand=True)
        ox = int(cx - outline_mask.width / 2)
        oy = int(cy - outline_mask.height / 2)
        outline_img = Image.new("RGBA", outline_mask.size, OUTLINE_COLOR)
        outline_layer.alpha_composite(_with_alpha(outline_img, outline_mask), (ox, oy))

        fx = int(cx - fill_mask.width / 2)
        fy = int(cy - fill_mask.height / 2)
        # 墨面裁自同一张纹理，截取对应区域让每个字有独立颗粒。
        patch = texture.crop((max(0, fx), max(0, fy), min(CANVAS_W, fx + fill_mask.width), min(CANVAS_H, fy + fill_mask.height)))
        patch = patch.resize(fill_mask.size)
        # 顶部稍亮、底部稍沉的立体墨感。
        fill_img = Image.new("RGBA", fill_mask.size, (0, 0, 0, 0))
        fill_img.paste(patch.convert("RGBA"), (0, 0))
        fill_layer.alpha_composite(_with_alpha(fill_img, fill_mask), (fx, fy))

    # 底部中央的火光与向上火星：与下方小字「炉火不熄」的火花连成一体，托起中间的「打」。
    glow = Image.new("RGBA", (CANVAS_W, CANVAS_H), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    gd.ellipse((630 - 190, 502 - 76, 630 + 190, 502 + 46), fill=(255, 156, 74, 96))
    gd.ellipse((630 - 120, 480 - 52, 630 + 120, 480 + 34), fill=(255, 198, 112, 84))
    glow = glow.filter(ImageFilter.GaussianBlur(20))
    canvas.alpha_composite(glow)

    # 阴影：描边层整体下移并模糊。
    shadow = Image.new("RGBA", (CANVAS_W, CANVAS_H), (0, 0, 0, 0))
    shadow.paste(SHADOW_COLOR, (0, 0), outline_layer.split()[3])
    shadow = shadow.filter(ImageFilter.GaussianBlur(5))
    canvas.alpha_composite(shadow, (5, 9))
    canvas.alpha_composite(outline_layer)
    canvas.alpha_composite(fill_layer)

    # 向上火星：从底部向中间「打」字底部升起。
    sparks = Image.new("RGBA", (CANVAS_W, CANVAS_H), (0, 0, 0, 0))
    spd = ImageDraw.Draw(sparks)
    for index, (dx, y, size, alpha) in enumerate(SPARK_TRAIL):
        color = (255, 232, 170) if index % 3 == 0 else ((248, 178, 84) if index % 3 == 1 else (230, 132, 60))
        spd.ellipse((630 + dx - size / 2, y - size / 2, 630 + dx + size / 2, y + size / 2), fill=color + (alpha,))
    canvas.alpha_composite(sparks)

    # 装饰：标题左右两端各点几粒飞墨，增加毛笔落笔的气势。
    splash = Image.new("RGBA", (CANVAS_W, CANVAS_H), (0, 0, 0, 0))
    sd = ImageDraw.Draw(splash)
    rng = random.Random(7701)
    for x0, y0, spread in [(44, 486, 40), (1232, 72, 40), (1200, 486, 34)]:
        for _ in range(8):
            r = rng.uniform(1.6, 4.8)
            dx = rng.uniform(-spread, spread)
            dy = rng.uniform(-spread * 0.45, spread * 0.45)
            alpha = int(rng.uniform(90, 180))
            sd.ellipse((x0 + dx - r, y0 + dy - r, x0 + dx + r, y0 + dy + r), fill=(40, 32, 28, alpha))
    canvas.alpha_composite(splash)
    return canvas


def _with_alpha(color_img: Image.Image, mask: Image.Image) -> Image.Image:
    out = color_img.copy()
    out.putalpha(mask)
    return out


def write_meta(path: Path) -> None:
    meta_path = path.with_suffix(path.suffix + ".meta")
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
                    "wrapModeS": "clamp-to-edge",
                    "wrapModeT": "clamp-to-edge",
                    "minfilter": "bilinear",
                    "magfilter": "bilinear",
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


def update_manifest(path: Path) -> None:
    manifest_path = V05 / "asset-manifest.json"
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    entries = {entry["path"]: entry for entry in manifest["files"]}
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
    manifest["fileCount"] = len(manifest["files"])
    manifest["totalBytes"] = sum(entry["bytes"] for entry in manifest["files"])
    manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    image = build_title()
    # 背景预览另存到 _temp 供人工查看，不进入游戏包。
    preview_dir = ROOT / "_temp"
    preview_dir.mkdir(exist_ok=True)
    bg = Image.new("RGBA", image.size, (233, 228, 214, 255))
    bg.alpha_composite(image)
    bg.convert("RGB").save(preview_dir / "title-preview.png")
    image.save(OUT_PATH, optimize=True)
    write_meta(OUT_PATH)
    update_manifest(OUT_PATH)
    print(json.dumps({"ok": True, "file": OUT_PATH.relative_to(ROOT).as_posix(), "size": list(image.size)}, ensure_ascii=False))


if __name__ == "__main__":
    main()
