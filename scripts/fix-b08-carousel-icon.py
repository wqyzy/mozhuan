from __future__ import annotations

"""重做走马灯架图标：旧 sourceBox 把右侧立柱裁掉，且残留一块米白底。

用法：
  python scripts/fix-b08-carousel-icon.py --preview   # 只写到 _temp/p05-inspect
  python scripts/fix-b08-carousel-icon.py --write     # 写入 processed 与 game 正式副本
"""

import json
import math
import sys
from collections import deque
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "assets-source/furnace-fire/assets/asset-batch-20261209/B08-batch-sheet.png"
OUT_SOURCE = ROOT / "assets-source/furnace-fire/assets/asset-batch-20261209/processed/b08"
OUT_GAME = ROOT / "game/assets/v05/formal/b08-scene-wares"
PREVIEW = ROOT / "_temp/p05-inspect"
SLUG = "carousel-lamp-rack"
# 旧 sourceBox [578,135,919,713] 右侧少了约 90 像素，导致右柱被裁；新版取卡片内框，避开左右边框线。
BOX = (562, 140, 1005, 752)
THRESHOLD = 35


def color_distance(a: tuple[int, int, int], b: tuple[int, int, int]) -> float:
    return math.sqrt(sum((x - y) ** 2 for x, y in zip(a, b)))


def remove_background(image: Image.Image, threshold: int = THRESHOLD) -> Image.Image:
    rgba = image.convert("RGBA")
    width, height = rgba.size
    pixels = rgba.load()
    corners = [pixels[2, 2], pixels[width - 3, 2], pixels[2, height - 3], pixels[width - 3, height - 3]]
    bg = tuple(sum(c[i] for c in corners) // 4 for i in range(3))
    visited = bytearray(width * height)
    queue: deque[tuple[int, int]] = deque()

    def enqueue(x: int, y: int) -> None:
        if x < 0 or y < 0 or x >= width or y >= height:
            return
        idx = y * width + x
        if visited[idx]:
            return
        r, g, b, a = pixels[x, y]
        if a > 0 and color_distance((r, g, b), bg) <= threshold:
            visited[idx] = 1
            queue.append((x, y))

    for x in range(width):
        enqueue(x, 0)
        enqueue(x, height - 1)
    for y in range(height):
        enqueue(0, y)
        enqueue(width - 1, y)
    while queue:
        x, y = queue.popleft()
        pixels[x, y] = (0, 0, 0, 0)
        enqueue(x - 1, y)
        enqueue(x + 1, y)
        enqueue(x, y - 1)
        enqueue(x, y + 1)
    bbox = rgba.getbbox()
    if not bbox:
        raise RuntimeError("background removal produced an empty image")
    return rgba.crop(bbox)


def fit_asset(image: Image.Image, size: int = 128, padding: int = 8) -> Image.Image:
    image = image.copy()
    image.thumbnail((size - padding * 2, size - padding * 2), Image.Resampling.NEAREST)
    canvas = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    canvas.paste(image, ((size - image.width) // 2, (size - image.height) // 2), image)
    return canvas


def near_white_ratio(image: Image.Image) -> float:
    rgba = image.convert("RGBA")
    visible = 0
    bright = 0
    for r, g, b, a in rgba.getdata():
        if a <= 16:
            continue
        visible += 1
        if r > 228 and g > 218 and b > 188:
            bright += 1
    return bright / visible if visible else 0.0


def main() -> None:
    write = "--write" in sys.argv
    sheet = Image.open(SOURCE).convert("RGB")
    crop = sheet.crop(BOX)
    icon = remove_background(crop)
    print(f"crop={crop.size} icon={icon.size} bbox_ratio={icon.width / icon.height:.3f}")
    fitted = fit_asset(icon).quantize(colors=96, method=Image.Quantize.FASTOCTREE).convert("RGBA")
    print(f"fitted={fitted.size} near_white={near_white_ratio(fitted):.4f}")

    if write:
        OUT_SOURCE.mkdir(parents=True, exist_ok=True)
        OUT_GAME.mkdir(parents=True, exist_ok=True)
        for size in (32, 64, 128):
            output = fitted.resize((size, size), Image.Resampling.NEAREST)
            source_path = OUT_SOURCE / f"{SLUG}-{size}.png"
            game_path = OUT_GAME / f"{SLUG}-{size}.png"
            output.save(source_path, optimize=True)
            output.save(game_path, optimize=True)
            print(f"write {source_path.relative_to(ROOT)} {source_path.stat().st_size}B")
            print(f"write {game_path.relative_to(ROOT)} {game_path.stat().st_size}B")
        medium = fitted.resize((48, 48), Image.Resampling.NEAREST)
        medium_source = OUT_SOURCE / f"{SLUG}-48.png"
        medium_game = OUT_GAME / f"{SLUG}-48.png"
        medium.save(medium_source, optimize=True)
        medium.save(medium_game, optimize=True)
        print(f"write {medium_game.relative_to(ROOT)} {medium_game.stat().st_size}B")
    else:
        PREVIEW.mkdir(parents=True, exist_ok=True)
        for size in (32, 64, 128, 48):
            output = fitted.resize((size, size), Image.Resampling.NEAREST)
            path = PREVIEW / f"carousel-fixed-{size}.png"
            output.save(path)
            print(f"preview {path.relative_to(ROOT)}")

    # 预览合成：成品 128 叠在灰票色上，确认没有底色、没有被裁。
    preview_bg = Image.new("RGBA", (128, 128), (196, 191, 174, 255))
    preview_bg.alpha_composite(fitted)
    preview_bg.resize((512, 512), Image.Resampling.NEAREST).save(PREVIEW / "carousel-fixed-on-ticket.png")

    record = {
        "asset": SLUG,
        "source": str(SOURCE.relative_to(ROOT)),
        "sourceBox": list(BOX),
        "threshold": THRESHOLD,
        "iconBoxSize": [icon.width, icon.height],
        "fittedPadding": 8,
        "nearWhiteRatio": round(near_white_ratio(fitted), 4),
        "sizes": [32, 48, 64, 128],
        "mode": "write" if write else "preview",
    }
    (PREVIEW / "carousel-fixed-record.json").write_text(json.dumps(record, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(record, ensure_ascii=False))


if __name__ == "__main__":
    main()
