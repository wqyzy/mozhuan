from __future__ import annotations

import json
import math
import uuid
from collections import deque
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "assets-source/furnace-fire/assets/asset-batch-20261209/B04-batch-sheet.png"
OUT_SOURCE = ROOT / "assets-source/furnace-fire/assets/asset-batch-20261209/processed/b04"
OUT_GAME = ROOT / "game/assets/v05/formal/icons-b04"
FONT = ROOT / "game/assets/v05/fonts/NotoSansSC-Subset-Regular-cocos.ttf"

ICONS = [
    ("fire", "炉火"),
    ("coin", "炉钱"),
    ("settings", "设置"),
    ("codex", "图鉴"),
    ("furnace", "炉具"),
    ("share", "分享"),
    ("back", "返回"),
    ("calendar", "日历"),
    ("map", "场景地图"),
    ("chest", "宝箱"),
]


def color_distance(a: tuple[int, int, int], b: tuple[int, int, int]) -> float:
    return math.sqrt(sum((x - y) ** 2 for x, y in zip(a, b)))


def remove_background(image: Image.Image) -> Image.Image:
    rgba = image.convert("RGBA")
    width, height = rgba.size
    pixels = rgba.load()
    corners = [
        pixels[2, 2], pixels[width - 3, 2], pixels[2, height - 3], pixels[width - 3, height - 3]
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
        if a > 0 and color_distance((r, g, b), bg) <= 62:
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


def fit_icon(image: Image.Image, size: int = 128, padding: int = 8) -> Image.Image:
    image = image.copy()
    image.thumbnail((size - padding * 2, size - padding * 2), Image.Resampling.NEAREST)
    canvas = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    canvas.paste(image, ((size - image.width) // 2, (size - image.height) // 2), image)
    return canvas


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


def main() -> None:
    OUT_SOURCE.mkdir(parents=True, exist_ok=True)
    OUT_GAME.mkdir(parents=True, exist_ok=True)
    sheet = Image.open(SOURCE).convert("RGB")
    width, height = sheet.size
    cell_w, cell_h = width // 5, height // 2
    records = []
    processed = []

    for index, (slug, label) in enumerate(ICONS):
        col, row = index % 5, index // 5
        left = col * cell_w + int(cell_w * 0.06)
        top = row * cell_h + int(cell_h * 0.06)
        right = (col + 1) * cell_w - int(cell_w * 0.06)
        bottom = (row + 1) * cell_h - int(cell_h * 0.06)
        icon = remove_background(sheet.crop((left, top, right, bottom)))
        icon = fit_icon(icon, 128, 8)
        icon = icon.quantize(colors=96, method=Image.Quantize.FASTOCTREE).convert("RGBA")
        processed.append((slug, label, icon))

        for size in (32, 64, 128):
            output = icon if size == 128 else icon.resize((size, size), Image.Resampling.NEAREST)
            name = f"icon-{slug}-{size}.png"
            source_path = OUT_SOURCE / name
            game_path = OUT_GAME / name
            output.save(source_path, optimize=True)
            output.save(game_path, optimize=True)
            write_meta(game_path)
            records.append({
                "id": f"v05.ui.icon.{slug}",
                "label": label,
                "size": size,
                "source": str(source_path.relative_to(ROOT)),
                "game": str(game_path.relative_to(ROOT)),
                "bytes": game_path.stat().st_size,
            })

    folder_meta = {
        "ver": "1.2.0",
        "importer": "directory",
        "imported": True,
        "uuid": str(uuid.uuid4()),
        "files": [],
        "subMetas": {},
        "userData": {},
    }
    (OUT_GAME / "icons-b04.meta").write_text(json.dumps(folder_meta, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    contact = Image.new("RGB", (5 * 180, 2 * 220), "#F7E9CE")
    draw = ImageDraw.Draw(contact)
    font = ImageFont.truetype(str(FONT), 18)
    for index, (slug, label, icon) in enumerate(processed):
        col, row = index % 5, index // 5
        x, y = col * 180, row * 220
        draw.rounded_rectangle((x + 8, y + 8, x + 172, y + 190), radius=14, fill="#FFF7E8", outline="#D8B97E", width=2)
        thumb = icon.resize((128, 128), Image.Resampling.NEAREST)
        contact.paste(thumb, (x + 26, y + 28), thumb)
        draw.text((x + 50, y + 196), label, font=font, fill="#2D2119")
    contact.save(OUT_SOURCE / "contact-sheet.png", optimize=True)

    manifest = {
        "schemaVersion": 1,
        "batch": "B04",
        "source": str(SOURCE.relative_to(ROOT)),
        "styleId": "furnace-city-bright-pastoral-pixel",
        "sizes": [32, 64, 128],
        "paletteColors": 96,
        "backgroundRemoval": "edge flood fill",
        "files": records,
    }
    (OUT_SOURCE / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({"ok": True, "icons": len(ICONS), "files": len(records), "gameDir": str(OUT_GAME)}, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
