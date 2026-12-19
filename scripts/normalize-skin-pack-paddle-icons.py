# -*- coding: utf-8 -*-
"""2026-12-19 统一新挡板皮肤缩略图方向：把 skin-pack 的 10 套横版图标（0°）旋转为与旧 B18 图标一致的 32° 斜向。

做法与 scripts/generate-paddle-frames.py 的 render_item_icon 完全一致：
裁剪透明边界 → 逆时针旋转 32°（NEAREST，expand）→ 裁边 → 按 112px 上限等比缩放并居中到 128×128；
32 / 64 尺寸由 128 主图 NEAREST 缩小，与旧图标规格相同。保留 .meta（uuid 不变）。

用法：python scripts/normalize-skin-pack-paddle-icons.py
"""
from __future__ import annotations

import math
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SKIN_DIR = ROOT / "game/assets/v05/formal/skin-pack"
SLUGS = [
    "rough-stone", "bronze-beast", "vermilion-cloud", "iron-thunder", "taiji-heaven",
    "bamboo-dust", "copper-furnace", "sea-cloud", "qilin-flame", "azure-dragon",
]
ANGLE = 32.0
LIMIT = 112
SIZES = (32, 64, 128)


def principal_angle(im: Image.Image) -> float:
    px = im.load()
    w, h = im.size
    pts = [(x, y) for y in range(h) for x in range(w) if px[x, y][3] > 40]
    if not pts:
        raise RuntimeError("empty icon")
    cx = sum(p[0] for p in pts) / len(pts)
    cy = sum(p[1] for p in pts) / len(pts)
    sxx = sum((x - cx) ** 2 for x, _ in pts) / len(pts)
    syy = sum((y - cy) ** 2 for _, y in pts) / len(pts)
    sxy = sum((x - cx) * (y - cy) for x, y in pts) / len(pts)
    return math.degrees(0.5 * math.atan2(2 * sxy, sxx - syy))


def rotate_icon_128(im: Image.Image) -> Image.Image:
    bbox = im.getbbox()
    if bbox:
        im = im.crop(bbox)
    rotated = im.rotate(ANGLE, resample=Image.Resampling.NEAREST, expand=True)
    bbox = rotated.getbbox()
    if bbox:
        rotated = rotated.crop(bbox)
    scale = min(LIMIT / rotated.width, LIMIT / rotated.height)
    target = (max(1, int(round(rotated.width * scale))), max(1, int(round(rotated.height * scale))))
    scaled = rotated.resize(target, Image.Resampling.NEAREST)
    icon = Image.new("RGBA", (128, 128), (0, 0, 0, 0))
    icon.alpha_composite(scaled, ((128 - target[0]) // 2, (128 - target[1]) // 2))
    return icon


def main() -> None:
    changed = []
    for slug in SLUGS:
        p128 = SKIN_DIR / f"paddle-{slug}-128.png"
        im = Image.open(p128).convert("RGBA")
        angle = principal_angle(im)
        if abs(angle - (-ANGLE)) < 8:
            print(f"skip {slug}: already diagonal ({angle:.1f}°)")
            continue
        if abs(angle) > 8:
            raise RuntimeError(f"{slug} unknown orientation {angle:.1f}°, refusing to rotate twice")
        icon = rotate_icon_128(im)
        for size in SIZES:
            out = icon if size == 128 else icon.resize((size, size), Image.Resampling.NEAREST)
            out.save(SKIN_DIR / f"paddle-{slug}-{size}.png", optimize=True)
        after = principal_angle(Image.open(p128).convert("RGBA"))
        changed.append((slug, round(angle, 1), round(after, 1)))
    print(f"normalized {len(changed)} skins:")
    for slug, before, after in changed:
        print(f"  {slug}: {before}° -> {after}°")


if __name__ == "__main__":
    main()
