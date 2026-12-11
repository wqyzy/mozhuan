from __future__ import annotations

import json
import math
import uuid
from collections import deque
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "assets-source/furnace-fire/assets/asset-batch-20261209/B09-batch-sheet.png"
OUT_SOURCE = ROOT / "assets-source/furnace-fire/assets/asset-batch-20261209/processed/b09"
OUT_GAME = ROOT / "game/assets/v05/formal/b09-scene-wares"
FONT = ROOT / "game/assets/v05/fonts/NotoSansSC-Subset-Regular-cocos.ttf"

ASSETS = [
    ("thread-scissors", "线剪"),
    ("flower-scissors", "花剪"),
    ("hand-mirror", "手镜"),
    ("hairpin-ring", "发簪环"),
    ("double-happiness-mirror", "双喜镜"),
    ("kettle-hook", "茶壶钩"),
    ("cable-ring", "钢索环"),
    ("anchor-chain", "锚链"),
    ("anchor-hook", "锚钩"),
    ("ware-blank", "器物通用器坯"),
]


def color_distance(a: tuple[int, int, int], b: tuple[int, int, int]) -> float:
    return math.sqrt(sum((x - y) ** 2 for x, y in zip(a, b)))


def remove_background(image: Image.Image, threshold: int = 40) -> Image.Image:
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
        raise RuntimeError("Background removal produced an empty image")
    return rgba.crop(bbox)


def fit_asset(image: Image.Image, size: int = 128, padding: int = 8) -> Image.Image:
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
    margin_x, margin_y = int(cell_w * 0.16), int(cell_h * 0.16)
    records: list[dict] = []
    processed: list[tuple[str, str, Image.Image]] = []
    for index, (slug, label) in enumerate(ASSETS):
        col, row = index % 5, index // 5
        box = (col * cell_w + margin_x, row * cell_h + margin_y, (col + 1) * cell_w - margin_x, (row + 1) * cell_h - margin_y)
        asset = remove_background(sheet.crop(box))
        fitted = fit_asset(asset).quantize(colors=96, method=Image.Quantize.FASTOCTREE).convert("RGBA")
        processed.append((slug, label, fitted))
        for size in (32, 64, 128):
            output = fitted.resize((size, size), Image.Resampling.NEAREST)
            name = f"{slug}-{size}.png"
            source_path = OUT_SOURCE / name
            game_path = OUT_GAME / name
            output.save(source_path, optimize=True)
            output.save(game_path, optimize=True)
            write_meta(game_path)
            records.append({
                "id": "v05.b09." + slug,
                "label": label,
                "size": size,
                "sourceBox": list(box),
                "source": str(source_path.relative_to(ROOT)),
                "game": str(game_path.relative_to(ROOT)),
                "bytes": game_path.stat().st_size,
            })
    folder_meta = {"ver": "1.2.0", "importer": "directory", "imported": True, "uuid": str(uuid.uuid4()), "files": [], "subMetas": {}, "userData": {}}
    (OUT_GAME / "b09-scene-wares.meta").write_text(json.dumps(folder_meta, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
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
        preview = asset.resize((128, 128), Image.Resampling.NEAREST)
        contact.paste(preview, (x + 56, y + 24), preview)
        mini = asset.resize((32, 32), Image.Resampling.NEAREST)
        contact.paste(mini, (x + 22, y + 158), mini)
        draw.text((x + 66, y + 166), label, font=font, fill="#2D2119")
        draw.text((x + 66, y + 188), "32px 实尺寸", font=small_font, fill="#6F5A43")
    contact.save(OUT_SOURCE / "contact-sheet.png", optimize=True)
    manifest = {
        "schemaVersion": 1,
        "batch": "B09",
        "source": str(SOURCE.relative_to(ROOT)),
        "styleId": "furnace-city-bright-pastoral-pixel",
        "sizes": [32, 64, 128],
        "paletteColors": 96,
        "backgroundRemoval": "edge flood fill",
        "files": records,
    }
    (OUT_SOURCE / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({"ok": True, "assets": len(ASSETS), "files": len(records), "gameDir": str(OUT_GAME)}, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
