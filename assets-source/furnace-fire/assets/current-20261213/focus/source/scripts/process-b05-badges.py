from __future__ import annotations

import json
import math
import uuid
from collections import deque
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "assets-source/furnace-fire/assets/asset-batch-20261209/B05-batch-sheet.png"
OUT_SOURCE = ROOT / "assets-source/furnace-fire/assets/asset-batch-20261209/processed/b05"
OUT_GAME = ROOT / "game/assets/v05/formal/badges-b05"
FONT = ROOT / "game/assets/v05/fonts/NotoSansSC-Subset-Regular-cocos.ttf"

CELLS = [
    ("badge-normal", "普通品级纹章", (128, 128)),
    ("badge-fine", "精良品级纹章", (128, 128)),
    ("badge-rare", "稀有品级纹章", (128, 128)),
    ("badge-epic", "史诗品级纹章", (128, 128)),
    ("badge-mythic", "神话品级纹章", (128, 128)),
    ("stars-standard", "粗品/良品星级", (160, 72)),
    ("stars-premium", "精品/神品星级", (192, 88)),
    ("status-locked", "未解锁状态签", (128, 128)),
    ("status-complete", "当前/已完成状态签", (128, 128)),
    ("nameplate", "打法/顾客名牌", (192, 72)),
]


def color_distance(a: tuple[int, int, int], b: tuple[int, int, int]) -> float:
    return math.sqrt(sum((x - y) ** 2 for x, y in zip(a, b)))


def remove_background(image: Image.Image, threshold: int = 82) -> Image.Image:
    rgba = image.convert("RGBA")
    width, height = rgba.size
    pixels = rgba.load()
    corners = [
        pixels[2, 2],
        pixels[width - 3, 2],
        pixels[2, height - 3],
        pixels[width - 3, height - 3],
    ]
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
        raise RuntimeError("Background removal produced an empty image")
    return rgba.crop(bbox)


def extract_enclosed_panel(image: Image.Image) -> Image.Image:
    rgb = image.convert("RGB")
    gray = rgb.convert("L")
    mask = gray.point(lambda value: 255 if value < 165 else 0)
    closed = mask.filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.MinFilter(5))
    width, height = closed.size
    pixels = closed.load()
    outside = bytearray(width * height)
    queue: deque[tuple[int, int]] = deque()

    def enqueue(x: int, y: int) -> None:
        if x < 0 or y < 0 or x >= width or y >= height:
            return
        idx = y * width + x
        if outside[idx] or pixels[x, y] != 0:
            return
        outside[idx] = 1
        queue.append((x, y))

    for x in range(width):
        enqueue(x, 0)
        enqueue(x, height - 1)
    for y in range(height):
        enqueue(0, y)
        enqueue(width - 1, y)
    while queue:
        x, y = queue.popleft()
        enqueue(x - 1, y)
        enqueue(x + 1, y)
        enqueue(x, y - 1)
        enqueue(x, y + 1)

    alpha = Image.new("L", (width, height), 0)
    alpha_pixels = alpha.load()
    for y in range(height):
        for x in range(width):
            if not outside[y * width + x]:
                alpha_pixels[x, y] = 255
    rgba = rgb.convert("RGBA")
    rgba.putalpha(alpha)
    bbox = rgba.getbbox()
    if not bbox:
        raise RuntimeError("Panel extraction produced an empty image")
    return rgba.crop(bbox)


def extract_rectangular_panel(image: Image.Image) -> Image.Image:
    rgb = image.convert("RGB")
    gray = rgb.convert("L")
    dark = gray.point(lambda value: 255 if value < 175 else 0)
    bbox = dark.getbbox()
    if not bbox:
        raise RuntimeError("Rectangular panel border not found")
    left = max(0, bbox[0] - 3)
    top = max(0, bbox[1] - 3)
    right = min(rgb.width, bbox[2] + 3)
    bottom = min(rgb.height, bbox[3] + 3)
    cropped = rgb.crop((left, top, right, bottom)).convert("RGBA")
    mask = Image.new("L", cropped.size, 0)
    draw = ImageDraw.Draw(mask)
    draw.rounded_rectangle((0, 0, cropped.width - 1, cropped.height - 1), radius=12, fill=255)
    cropped.putalpha(mask)
    return cropped


def fit_asset(image: Image.Image, canvas_size: tuple[int, int], padding: int = 6) -> Image.Image:
    image = image.copy()
    max_w = max(1, canvas_size[0] - padding * 2)
    max_h = max(1, canvas_size[1] - padding * 2)
    image.thumbnail((max_w, max_h), Image.Resampling.NEAREST)
    canvas = Image.new("RGBA", canvas_size, (0, 0, 0, 0))
    canvas.paste(image, ((canvas_size[0] - image.width) // 2, (canvas_size[1] - image.height) // 2), image)
    return canvas


def connected_components(image: Image.Image, min_area: int = 24) -> list[Image.Image]:
    alpha = image.getchannel("A")
    width, height = alpha.size
    pixels = alpha.load()
    visited = bytearray(width * height)
    components: list[Image.Image] = []
    for y in range(height):
        for x in range(width):
            idx = y * width + x
            if visited[idx] or pixels[x, y] < 24:
                continue
            queue: deque[tuple[int, int]] = deque([(x, y)])
            visited[idx] = 1
            points: list[tuple[int, int]] = []
            while queue:
                cx, cy = queue.popleft()
                points.append((cx, cy))
                for dy in (-1, 0, 1):
                    for dx in (-1, 0, 1):
                        nx, ny = cx + dx, cy + dy
                        if nx < 0 or ny < 0 or nx >= width or ny >= height:
                            continue
                        nidx = ny * width + nx
                        if visited[nidx] or pixels[nx, ny] < 24:
                            continue
                        visited[nidx] = 1
                        queue.append((nx, ny))
            if len(points) < min_area:
                continue
            xs = [p[0] for p in points]
            ys = [p[1] for p in points]
            bbox = (min(xs), min(ys), max(xs) + 1, max(ys) + 1)
            components.append(image.crop(bbox))
    components.sort(key=lambda item: (item.width * item.height, item.width, item.height), reverse=True)
    return components


def keep_largest_component(image: Image.Image) -> Image.Image:
    components = connected_components(image, min_area=8)
    if not components:
        return image
    return max(components, key=lambda item: item.width * item.height)


def premium_empty(filled: Image.Image) -> Image.Image:
    rgba = filled.convert("RGBA")
    pixels = rgba.load()
    for y in range(rgba.height):
        for x in range(rgba.width):
            r, g, b, a = pixels[x, y]
            if a == 0:
                continue
            luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b
            if luminance < 118:
                pixels[x, y] = (83, 73, 60, a)
            else:
                pixels[x, y] = (0, 0, 0, 0)
    return rgba


def write_meta(path: Path) -> None:
    uuid_value = str(uuid.uuid4())
    texture_uuid = f"{uuid_value}@6c48a"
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
                    "minfilter": "nearest",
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
    path.with_suffix(path.suffix + ".meta").write_text(json.dumps(meta, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def export_asset(slug: str, label: str, image: Image.Image, canvas_size: tuple[int, int], records: list[dict], derivation: str = "B05 cell crop") -> Image.Image:
    fitted = fit_asset(image, canvas_size)
    fitted = fitted.quantize(colors=96, method=Image.Quantize.FASTOCTREE).convert("RGBA")
    for size in (32, 64, 128):
        width = size
        height = max(1, round(canvas_size[1] * size / canvas_size[0]))
        output = fitted.resize((width, height), Image.Resampling.NEAREST)
        name = f"{slug}-{size}.png"
        source_path = OUT_SOURCE / name
        game_path = OUT_GAME / name
        output.save(source_path, optimize=True)
        output.save(game_path, optimize=True)
        write_meta(game_path)
        records.append({
            "id": "v05.ui.badge." + slug,
            "label": label,
            "size": size,
            "width": width,
            "height": height,
            "source": str(source_path.relative_to(ROOT)),
            "game": str(game_path.relative_to(ROOT)),
            "bytes": game_path.stat().st_size,
            "derivation": derivation,
        })
    return fitted


def main() -> None:
    OUT_SOURCE.mkdir(parents=True, exist_ok=True)
    OUT_GAME.mkdir(parents=True, exist_ok=True)
    sheet = Image.open(SOURCE).convert("RGB")
    width, height = sheet.size
    cell_w, cell_h = width // 5, height // 2
    records: list[dict] = []
    processed: list[tuple[str, str, Image.Image]] = []
    cropped: list[Image.Image] = []

    for index, (slug, label, canvas_size) in enumerate(CELLS):
        col, row = index % 5, index // 5
        left = col * cell_w + int(cell_w * 0.16)
        top = row * cell_h + int(cell_h * 0.16)
        right = (col + 1) * cell_w - int(cell_w * 0.16)
        bottom = (row + 1) * cell_h - int(cell_h * 0.16)
        cell_image = sheet.crop((left, top, right, bottom))
        if slug.startswith("badge-"):
            asset = keep_largest_component(extract_enclosed_panel(cell_image))
        elif slug == "nameplate":
            asset = extract_rectangular_panel(cell_image)
        else:
            asset = remove_background(cell_image)
        cropped.append(asset)
        if slug == "stars-standard":
            components = connected_components(asset)
            if len(components) < 2:
                raise RuntimeError("Expected two standard star components")
            star_components = [item for item in components if item.width > 8 and item.height > 8]
            if len(star_components) < 2:
                raise RuntimeError("Expected two standard star shapes")
            filled = max(star_components, key=lambda item: item.width * item.height)
            empty = min(star_components, key=lambda item: item.width * item.height)
            group = export_asset(slug, label, asset, canvas_size, records)
            processed.append((slug, label, group))
            standard_filled = export_asset("star-standard-filled", "普通点亮星", filled, (128, 128), records, "B05 cell 6 filled star")
            standard_empty = export_asset("star-standard-empty", "普通未点亮星", empty, (128, 128), records, "B05 cell 6 empty star")
            processed.append(("star-standard-filled", "普通点亮星", standard_filled))
            processed.append(("star-standard-empty", "普通未点亮星", standard_empty))
        elif slug == "stars-premium":
            components = connected_components(asset)
            if not components:
                raise RuntimeError("No premium star component found")
            filled_group = components[0]
            filled = filled_group.crop((int(filled_group.width * 0.30), 0, int(filled_group.width * 0.70), filled_group.height))
            group = export_asset(slug, label, asset, canvas_size, records)
            processed.append((slug, label, group))
            premium_filled = export_asset("star-premium-filled", "精品/神品点亮星", filled, (128, 128), records, "B05 cell 7 central star crop")
            premium_empty_asset = export_asset("star-premium-empty", "精品/神品未点亮星", premium_empty(filled), (128, 128), records, "B05 cell 7 central star outline derived from filled star")
            processed.append(("star-premium-filled", "精品/神品点亮星", premium_filled))
            processed.append(("star-premium-empty", "精品/神品未点亮星", premium_empty_asset))
        else:
            fitted = export_asset(slug, label, asset, canvas_size, records)
            processed.append((slug, label, fitted))

    folder_meta = {
        "ver": "1.2.0",
        "importer": "directory",
        "imported": True,
        "uuid": str(uuid.uuid4()),
        "files": [],
        "subMetas": {},
        "userData": {},
    }
    (OUT_GAME / "badges-b05.meta").write_text(json.dumps(folder_meta, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    columns = 5
    rows = math.ceil(len(processed) / columns)
    contact = Image.new("RGB", (columns * 240, rows * 210), "#102428")
    draw = ImageDraw.Draw(contact)
    font = ImageFont.truetype(str(FONT), 17)
    small_font = ImageFont.truetype(str(FONT), 13)
    for index, (slug, label, asset) in enumerate(processed):
        col, row = index % columns, index // columns
        x, y = col * 240, row * 210
        draw.rounded_rectangle((x + 8, y + 8, x + 232, y + 202), radius=10, fill="#F7E9CE", outline="#D8B97E", width=2)
        preview = asset.copy()
        preview.thumbnail((150, 120), Image.Resampling.NEAREST)
        contact.paste(preview, (x + (240 - preview.width) // 2, y + 24), preview)
        mini = asset.resize((32, max(1, round(asset.height * 32 / asset.width))), Image.Resampling.NEAREST)
        contact.paste(mini, (x + 22, y + 158), mini)
        draw.text((x + 66, y + 166), label, font=font, fill="#2D2119")
        draw.text((x + 66, y + 188), "32px 实尺寸", font=small_font, fill="#6F5A43")
    contact.save(OUT_SOURCE / "contact-sheet.png", optimize=True)

    manifest = {
        "schemaVersion": 1,
        "batch": "B05",
        "source": str(SOURCE.relative_to(ROOT)),
        "styleId": "furnace-city-bright-pastoral-pixel",
        "sizes": [32, 64, 128],
        "paletteColors": 96,
        "backgroundRemoval": "edge flood fill",
        "cells": len(CELLS),
        "derivedAssets": ["star-standard-filled", "star-standard-empty", "star-premium-filled", "star-premium-empty"],
        "files": records,
    }
    (OUT_SOURCE / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({"ok": True, "cells": len(CELLS), "files": len(records), "gameDir": str(OUT_GAME)}, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
