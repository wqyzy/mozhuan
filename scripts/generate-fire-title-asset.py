#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""2026-12-18 生成正式首页标题素材「炉火不熄」火焰战徽（图 2 风格）。

来源：用户提供的参考图 2（归档在 assets-source/furnace-fire/assets/2026-12-18-title-ref2/）。
处理：
- 白底转透明（按 alpha 反解颜色），屏蔽右下角水印区域；
- 标题周边做轻微柔化：外圈淡出 + 柔和烟火晕，让战徽边缘更自然地融入背景；
- 右下角烘焙副标题「超级打砖块」；
- 输出 1280×720 透明 PNG（2 倍图，运行时显示 660×372），
  同步 .meta 与 game/assets/v05/asset-manifest.json。

用法：python scripts/generate-fire-title-asset.py
"""
from __future__ import annotations

import hashlib
import json
import uuid
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parent.parent
V05 = ROOT / "game/assets/v05"
OUT_DIR = V05 / "formal/title"
OUT_PATH = OUT_DIR / "fire-emblem-title-1280x720.png"
REF_PATH = ROOT / "assets-source/furnace-fire/assets/2026-12-18-title-ref2/炉火不熄-参考图2-原始.png"
SUB_FONT = "C:/Windows/Fonts/STXINGKA.TTF"

CANVAS_W, CANVAS_H = 1280, 720


def extract_emblem(path: Path) -> Image.Image:
    """把白底火焰战徽转成透明 RGBA：白→透明并按 alpha 反解颜色，屏蔽右下角水印。"""
    src = Image.open(path).convert("RGB")
    arr = np.asarray(src).astype(np.float32)
    h, w = arr.shape[:2]
    mn = arr.min(axis=2)
    alpha = np.clip((248.0 - mn) / 132.0, 0.0, 1.0)
    alpha = np.power(alpha, 0.88)
    alpha[alpha < 0.045] = 0.0
    alpha[int(h * 0.885):, int(w * 0.835):] = 0.0

    rgb = np.clip((arr - 248.0 * (1.0 - alpha[..., None])) / np.maximum(alpha[..., None], 1e-3), 0, 255)
    ys, xs = np.where(alpha > 0.30)
    x0, x1 = max(0, int(xs.min()) - 10), min(w, int(xs.max()) + 11)
    y0, y1 = max(0, int(ys.min()) - 10), min(h, int(ys.max()) + 11)
    rgba = np.zeros((y1 - y0, x1 - x0, 4), dtype=np.uint8)
    rgba[..., :3] = rgb[y0:y1, x0:x1].astype(np.uint8)
    rgba[..., 3] = np.clip(alpha[y0:y1, x0:x1] * 255.0, 0, 255).astype(np.uint8)
    return Image.fromarray(rgba, mode="RGBA")


def soften_edges(emblem: Image.Image) -> Image.Image:
    """让标题周边稍微虚一点：外圈 alpha 与模糊层混合，并垫一层淡烟火晕。"""
    rgba = np.asarray(emblem).astype(np.float32)
    alpha = rgba[..., 3] / 255.0
    rgb = rgba[..., :3]

    # 边缘 alpha 柔化：内部保持不透明，只有外轮廓过渡带变柔和。
    alpha_img = Image.fromarray(np.clip(alpha * 255.0, 0, 255).astype(np.uint8), mode="L")
    alpha_blur = np.asarray(alpha_img.filter(ImageFilter.GaussianBlur(4.0)), dtype=np.float32) / 255.0
    soft_alpha = np.clip(alpha * 0.68 + alpha_blur * 0.32, 0.0, 1.0)

    # 外圈烟火晕：模糊整张战徽并降低透明度，颜色保留原图暖色，边缘自然散开。
    halo_rgb_img = Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8), mode="RGB").filter(ImageFilter.GaussianBlur(13.0))
    halo_alpha = np.asarray(alpha_img.filter(ImageFilter.GaussianBlur(13.0)), dtype=np.float32) / 255.0
    halo_rgb = np.asarray(halo_rgb_img).astype(np.float32)
    # 稍微向暖橙偏一点，像火光从边缘散出去。
    halo_rgb = halo_rgb * 0.82 + np.array([255.0, 132.0, 52.0], dtype=np.float32) * 0.18
    halo_alpha = np.clip(halo_alpha * 0.58, 0.0, 1.0)

    out = np.zeros_like(rgba)
    out[..., :3] = rgb
    out[..., 3] = np.clip(soft_alpha * 255.0, 0, 255)
    core = Image.fromarray(out.astype(np.uint8), mode="RGBA")

    halo = np.zeros_like(rgba)
    halo[..., :3] = np.clip(halo_rgb, 0, 255)
    halo[..., 3] = np.clip(halo_alpha * 255.0, 0, 255)
    halo_img = Image.fromarray(halo.astype(np.uint8), mode="RGBA")
    halo_img.alpha_composite(core)
    return halo_img


def draw_subtitle(canvas: Image.Image, right: int, center_y: int, size: int = 84) -> None:
    """右下角副标题「超级打砖块」：暖金描边字 + 柔和暖光。"""
    text = "超级打砖块"
    font = ImageFont.truetype(SUB_FONT, size)
    spacing = 6
    widths = [font.getlength(ch) for ch in text]
    total = sum(widths) + spacing * (len(text) - 1)
    ascent, descent = font.getmetrics()
    top = center_y - (ascent + descent) / 2
    layer = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)

    def paint(dx: int, dy: int, fill, stroke, sw: int) -> None:
        cx = right - total + dx
        for ch, cw in zip(text, widths):
            d.text((cx, top + dy), ch, font=font, fill=fill, stroke_width=sw, stroke_fill=stroke)
            cx += cw + spacing

    # 先垫一层淡暖光，让副标题和战徽边缘过渡更自然
    glow = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    gd.rounded_rectangle((right - total - 34, center_y - 56, right + 26, center_y + 58), radius=46, fill=(255, 122, 44, 60))
    glow = glow.filter(ImageFilter.GaussianBlur(18))
    canvas.alpha_composite(glow)

    paint(3, 5, (22, 9, 5, 200), (22, 9, 5, 200), 4)
    paint(0, 0, (110, 24, 12, 255), (92, 18, 9, 255), 4)
    paint(0, 0, (255, 236, 174, 255), (255, 236, 174, 255), 0)
    canvas.alpha_composite(layer)


def build_title() -> Image.Image:
    emblem = extract_emblem(REF_PATH)
    target_w = 1204
    scale = target_w / emblem.width
    emblem = emblem.resize((target_w, int(round(emblem.height * scale))), Image.Resampling.LANCZOS)
    emblem = soften_edges(emblem)

    canvas = Image.new("RGBA", (CANVAS_W, CANVAS_H), (0, 0, 0, 0))
    ex = (CANVAS_W - emblem.width) // 2
    ey = 4
    canvas.alpha_composite(emblem, (ex, ey))
    draw_subtitle(canvas, right=1232, center_y=664, size=84)
    return canvas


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
        entries[rel].update({"bytes": len(data), "sha256": digest, "sourceSha256": digest})
    else:
        manifest["files"].append({"path": rel, "bytes": len(data), "sha256": digest, "sourceSha256": digest})
    manifest["fileCount"] = len(manifest["files"])
    manifest["totalBytes"] = sum(entry["bytes"] for entry in manifest["files"])
    manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    image = build_title()
    image.save(OUT_PATH, optimize=True)
    write_meta(OUT_PATH)
    update_manifest(OUT_PATH)
    temp_dir = ROOT / "_temp"
    temp_dir.mkdir(exist_ok=True)
    bg = Image.new("RGBA", image.size, (232, 228, 214, 255))
    bg.alpha_composite(image)
    bg.convert("RGB").save(temp_dir / "fire-title-asset-preview.png")
    print(json.dumps({"ok": True, "file": OUT_PATH.relative_to(ROOT).as_posix(), "size": list(image.size), "bytes": OUT_PATH.stat().st_size}, ensure_ascii=False))


if __name__ == "__main__":
    main()
