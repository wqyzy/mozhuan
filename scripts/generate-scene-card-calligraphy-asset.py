#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""2026-12-19 生成场景大厅「敬请期待」预告卡的书法题字素材「炉火不熄」。

来源：用户提供的书法字图片（原始文件归档在
assets-source/furnace-fire/assets/2026-12-19-scene-card-calligraphy/炉火不熄-书法字-用户原图.png）。
处理：
- 原图已是透明底 RGBA；屏蔽右下角「豆包AI生成」水印区域；
- 按实际墨迹包围盒裁切并在左右/上下边缘做轻微 alpha 淡出，避免笔锋在卡片上像被硬切；
- 预乘 alpha 缩放，避免直通 alpha 缩放产生黑边；
- 输出 592×260 透明 PNG（运行时显示约 292×128），同步 .meta 与 game/assets/v05/asset-manifest.json。

用法：python scripts/generate-scene-card-calligraphy-asset.py
"""
from __future__ import annotations

import hashlib
import json
import uuid
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
V05 = ROOT / "game/assets/v05"
OUT_DIR = V05 / "formal/title"
OUT_PATH = OUT_DIR / "fire-calligraphy-ink-592x260.png"
SRC_PATH = ROOT / "assets-source/furnace-fire/assets/2026-12-19-scene-card-calligraphy/炉火不熄-书法字-用户原图.png"

TARGET_W, TARGET_H = 592, 260


def resize_premultiplied(rgba: np.ndarray, size: tuple[int, int]) -> np.ndarray:
    """预乘 alpha 后用 LANCZOS 缩放，避免透明区的黑底渗进墨迹边缘。"""
    alpha = rgba[..., 3:4].astype(np.float32) / 255.0
    premult = np.concatenate([rgba[..., :3].astype(np.float32) * alpha, rgba[..., 3:4].astype(np.float32)], axis=2)
    channels = []
    for channel in range(4):
        plane = Image.fromarray(premult[..., channel], mode="F").resize(size, Image.Resampling.LANCZOS)
        channels.append(np.asarray(plane, dtype=np.float32))
    out_alpha = np.clip(channels[3], 0.0, 255.0)
    out_rgb = np.zeros((size[1], size[0], 3), dtype=np.float32)
    safe = out_alpha[..., None] / 255.0
    for channel in range(3):
        out_rgb[..., channel] = np.where(out_alpha > 4.0, channels[channel] / np.maximum(safe[..., 0], 1e-3), 0.0)
    result = np.zeros((size[1], size[0], 4), dtype=np.uint8)
    result[..., :3] = np.clip(out_rgb, 0.0, 255.0).astype(np.uint8)
    result[..., 3] = np.clip(out_alpha, 0.0, 255.0).astype(np.uint8)
    return result


def build_asset() -> Image.Image:
    src = Image.open(SRC_PATH).convert("RGBA")
    rgba = np.asarray(src).astype(np.float32).copy()
    h, w = rgba.shape[:2]
    # 1) 屏蔽右下角生成水印（原图「豆包AI生成」位于右下角）。
    rgba[int(h * 0.885):, int(w * 0.835):, 3] = 0.0
    # 2) 按可见墨迹包围盒裁切。
    alpha = rgba[..., 3]
    ys, xs = np.where(alpha > 24.0)
    pad = 10
    x0, x1 = max(0, int(xs.min()) - pad), min(w, int(xs.max()) + pad + 1)
    y0, y1 = max(0, int(ys.min()) - pad), min(h, int(ys.max()) + pad + 1)
    cropped = rgba[y0:y1, x0:x1]
    # 3) 预乘缩放。
    resized = resize_premultiplied(cropped, (TARGET_W, TARGET_H))
    # 4) 四边轻微 alpha 淡出：让扫出去的飞白/墨点自然收进纸面。
    out = resized.astype(np.float32)
    ramp_x = np.ones(TARGET_W, dtype=np.float32)
    ramp_y = np.ones(TARGET_H, dtype=np.float32)
    fade_x, fade_y = 18, 10
    ramp_x[:fade_x] = np.linspace(0.0, 1.0, fade_x, dtype=np.float32)
    ramp_x[-fade_x:] = np.linspace(1.0, 0.0, fade_x, dtype=np.float32)
    ramp_y[:fade_y] = np.linspace(0.0, 1.0, fade_y, dtype=np.float32)
    ramp_y[-fade_y:] = np.linspace(1.0, 0.0, fade_y, dtype=np.float32)
    out[..., 3] *= ramp_y[:, None] * ramp_x[None, :]
    return Image.fromarray(np.clip(out, 0, 255).astype(np.uint8), mode="RGBA")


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
    image = build_asset()
    image.save(OUT_PATH, optimize=True)
    write_meta(OUT_PATH)
    update_manifest(OUT_PATH)
    temp_dir = ROOT / "_temp"
    temp_dir.mkdir(exist_ok=True)
    bg = Image.new("RGBA", image.size, (243, 230, 200, 255))
    bg.alpha_composite(image)
    bg.convert("RGB").save(temp_dir / "calligraphy-asset-preview.png")
    arr = np.asarray(image)
    print(json.dumps({
        "ok": True,
        "file": OUT_PATH.relative_to(ROOT).as_posix(),
        "size": list(image.size),
        "bytes": OUT_PATH.stat().st_size,
        "alphaMax": int(arr[..., 3].max()),
        "alphaCorners": [int(arr[0, 0, 3]), int(arr[0, -1, 3]), int(arr[-1, 0, 3]), int(arr[-1, -1, 3])],
        "watermarkRegionAlphaMax": int(arr[int(TARGET_H * 0.885):, int(TARGET_W * 0.835):, 3].max()),
    }, ensure_ascii=False))


if __name__ == "__main__":
    main()
