#!/usr/bin/env python3
"""Generate deterministic pixel icons and scene banners for the 25-order loop."""
from __future__ import annotations

import hashlib
import json
import uuid
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "assets-source/furnace-fire/assets/scene-orders-20261208"
ENGINE = ROOT / "game/assets/v05/formal"
OUTLINE = "#383846"
BRASS = "#D9A66C"
GOLD = "#F2C66D"
IRON = "#454B4D"
WOOD = "#7A5236"
JADE = "#2F9E8F"
CLAY = "#B94E3B"
PAPER = "#FFF4DD"
WATER = "#47ABA9"
GRASS = "#60AB63"

WARES = {
    "carry-lantern-ring": "carry-lantern-ring",
    "carousel-lamp-rack": "carousel-lamp-rack",
    "bell-clapper": "bell-clapper",
    "qing-striker": "qing-striker",
    "incense-burner": "incense-burner",
    "buddhist-lamp-stand": "buddhist-lamp-stand",
    "hoe": "hoe",
    "sickle": "sickle",
    "rake": "rake",
    "sluice-hook": "sluice-hook",
    "thread-scissors": "thread-scissors",
    "flower-scissors": "flower-scissors",
    "hand-mirror": "hand-mirror",
    "hairpin-ring": "hairpin-ring",
    "double-happiness-mirror": "double-happiness-mirror",
    "tea-lift": "tea-lift",
    "kettle-hook": "kettle-hook",
    "cable-ring": "cable-ring",
    "anchor-chain": "anchor-chain",
    "anchor-hook": "anchor-hook",
}

SCENES = {
    "lantern-street": ("灯市街", CLAY, 2),
    "ancient-temple": ("古寺", "#4D6D8A", 2),
    "farmstead": ("农庄", GRASS, 1),
    "embroidery-workshop": ("绣坊", "#C46B4E", 1),
    "ferry-crossing": ("渡口", WATER, 1),
}


def line(draw, points, color=BRASS, width=3):
    draw.line(points, fill=OUTLINE, width=width + 2, joint="curve")
    draw.line(points, fill=color, width=width, joint="curve")


def rect(draw, box, color, radius=0):
    draw.rounded_rectangle(box, radius=radius, fill=color, outline=OUTLINE, width=2)


def ellipse(draw, box, color):
    draw.ellipse(box, fill=color, outline=OUTLINE, width=2)


def ware_icon(item_id: str) -> Image.Image:
    image = Image.new("RGBA", (64, 64), (0, 0, 0, 0))
    draw = ImageDraw.Draw(image)
    if item_id in {"carry-lantern-ring", "cable-ring", "hairpin-ring"}:
        ellipse(draw, (18, 12, 46, 40), BRASS)
        ellipse(draw, (25, 19, 39, 33), (0, 0, 0, 0))
        line(draw, [(32, 40), (32, 54)], BRASS, 3)
        if item_id == "hairpin-ring":
            line(draw, [(38, 18), (54, 8)], GOLD, 2)
    elif item_id == "carousel-lamp-rack":
        rect(draw, (14, 18, 50, 48), WOOD, 3)
        line(draw, [(20, 25), (44, 25)], GOLD, 2)
        line(draw, [(20, 41), (44, 41)], GOLD, 2)
        line(draw, [(32, 48), (32, 57)], BRASS, 3)
        draw.polygon([(20, 18), (32, 8), (44, 18)], fill=CLAY, outline=OUTLINE)
    elif item_id == "bell-clapper":
        line(draw, [(32, 8), (32, 38)], IRON, 4)
        ellipse(draw, (22, 34, 42, 54), BRASS)
    elif item_id in {"qing-striker", "kettle-hook", "sluice-hook"}:
        line(draw, [(18, 54), (40, 16)], WOOD, 4)
        if item_id == "qing-striker":
            ellipse(draw, (34, 8, 52, 26), JADE)
        else:
            line(draw, [(40, 16), (52, 16), (52, 34), (44, 34)], BRASS, 4)
    elif item_id == "incense-burner":
        draw.polygon([(12, 30), (52, 30), (46, 48), (18, 48)], fill=BRASS, outline=OUTLINE)
        line(draw, [(18, 48), (15, 56)], IRON, 3)
        line(draw, [(46, 48), (49, 56)], IRON, 3)
        line(draw, [(32, 28), (32, 12)], WOOD, 2)
        draw.arc((24, 2, 40, 18), 70, 290, fill=PAPER, width=2)
    elif item_id == "buddhist-lamp-stand":
        line(draw, [(32, 54), (32, 24)], BRASS, 4)
        draw.polygon([(18, 24), (46, 24), (40, 14), (24, 14)], fill=GOLD, outline=OUTLINE)
        ellipse(draw, (27, 4, 37, 14), CLAY)
        line(draw, [(20, 54), (44, 54)], BRASS, 3)
    elif item_id in {"hoe", "rake"}:
        line(draw, [(16, 56), (44, 10)], WOOD, 4)
        if item_id == "hoe":
            draw.polygon([(40, 10), (56, 18), (48, 30), (36, 20)], fill=IRON, outline=OUTLINE)
        else:
            line(draw, [(38, 14), (54, 14)], IRON, 3)
            for x in (40, 46, 52):
                line(draw, [(x, 14), (x - 3, 26)], IRON, 2)
    elif item_id == "sickle":
        line(draw, [(20, 56), (38, 18)], WOOD, 4)
        draw.arc((30, 4, 58, 34), 180, 350, fill=IRON, width=6)
        draw.arc((30, 4, 58, 34), 180, 350, fill=BRASS, width=3)
    elif item_id in {"thread-scissors", "flower-scissors"}:
        line(draw, [(22, 50), (42, 14)], IRON, 3)
        line(draw, [(42, 50), (22, 14)], IRON, 3)
        ellipse(draw, (12, 42, 26, 56), (0, 0, 0, 0))
        ellipse(draw, (38, 42, 52, 56), (0, 0, 0, 0))
        ellipse(draw, (28, 26, 36, 34), BRASS)
        if item_id == "flower-scissors":
            draw.polygon([(42, 14), (50, 6), (54, 18)], fill=CLAY, outline=OUTLINE)
    elif item_id in {"hand-mirror", "double-happiness-mirror"}:
        ellipse(draw, (14, 6, 50, 42), BRASS)
        ellipse(draw, (20, 12, 44, 36), PAPER)
        line(draw, [(32, 42), (32, 56)], WOOD, 4)
        if item_id == "double-happiness-mirror":
            ellipse(draw, (20, 14, 32, 34), (0, 0, 0, 0))
            ellipse(draw, (32, 14, 44, 34), (0, 0, 0, 0))
    elif item_id == "tea-lift":
        line(draw, [(32, 4), (32, 18)], IRON, 2)
        draw.arc((18, 10, 46, 34), 180, 360, fill=IRON, width=3)
        rect(draw, (18, 26, 46, 50), IRON, 5)
        line(draw, [(46, 32), (56, 28)], IRON, 3)
    elif item_id == "anchor-chain":
        for y in (10, 24, 38, 52):
            ellipse(draw, (24, y - 7, 40, y + 7), IRON)
    elif item_id == "anchor-hook":
        line(draw, [(32, 8), (32, 48)], IRON, 4)
        line(draw, [(20, 20), (44, 20)], IRON, 4)
        draw.arc((12, 28, 52, 60), 0, 180, fill=IRON, width=5)
        draw.polygon([(12, 44), (8, 54), (20, 50)], fill=IRON, outline=OUTLINE)
        draw.polygon([(52, 44), (56, 54), (44, 50)], fill=IRON, outline=OUTLINE)
    else:
        rect(draw, (18, 18, 46, 46), BRASS, 6)
    return image


def scene_banner(scene_id: str, accent: str, detail: int) -> Image.Image:
    image = Image.new("RGBA", (64, 32), (0, 0, 0, 0))
    draw = ImageDraw.Draw(image)
    draw.rectangle((0, 0, 64, 32), fill="#F3E6C8")
    draw.rectangle((0, 22, 64, 32), fill="#8F9A87")
    draw.polygon([(0, 18), (12, 8), (24, 18), (36, 6), (52, 18), (64, 10), (64, 24), (0, 24)], fill="#A8C0B0")
    if scene_id == "lantern-street":
        draw.rectangle((8, 14, 28, 27), fill="#EEE3C8", outline=OUTLINE, width=1)
        draw.polygon([(4, 14), (18, 6), (32, 14)], fill="#4A4A45", outline=OUTLINE)
        draw.rectangle((36, 12, 56, 27), fill="#DFE7C7", outline=OUTLINE, width=1)
        draw.polygon([(32, 12), (46, 4), (60, 12)], fill="#4E8E8D", outline=OUTLINE)
        for x in (12, 22, 40, 50):
            draw.ellipse((x - 2, 15, x + 2, 20), fill=accent, outline=OUTLINE)
        if detail > 1:
            draw.line((0, 29, 64, 29), fill=WOOD, width=2)
    elif scene_id == "ancient-temple":
        draw.rectangle((20, 12, 44, 28), fill="#EEE3C8", outline=OUTLINE, width=1)
        draw.polygon([(14, 12), (32, 4), (50, 12)], fill="#4A4A45", outline=OUTLINE)
        draw.rectangle((28, 17, 36, 28), fill=WOOD, outline=OUTLINE)
        draw.ellipse((26, 6, 38, 18), fill=BRASS, outline=OUTLINE, width=1)
        if detail > 1:
            draw.line((6, 28, 58, 28), fill="#677069", width=2)
    elif scene_id == "farmstead":
        draw.rectangle((40, 13, 58, 27), fill="#EEE3C8", outline=OUTLINE, width=1)
        draw.polygon([(36, 13), (49, 5), (62, 13)], fill="#7A5236", outline=OUTLINE)
        for y in (24, 28):
            draw.line((0, y, 64, y), fill=GRASS, width=2)
        if detail > 1:
            for x in (8, 18, 28):
                draw.line((x, 20, x + 6, 30), fill=WOOD, width=1)
    elif scene_id == "embroidery-workshop":
        draw.rectangle((10, 13, 54, 28), fill="#EEE3C8", outline=OUTLINE, width=1)
        draw.polygon([(6, 13), (32, 5), (58, 13)], fill="#C46B4E", outline=OUTLINE)
        for x in (16, 26, 36, 46):
            draw.rectangle((x, 16, x + 6, 24), fill=accent, outline=OUTLINE)
        if detail > 1:
            draw.line((0, 29, 64, 29), fill=WOOD, width=2)
    else:
        draw.rectangle((0, 23, 64, 32), fill=WATER)
        draw.polygon([(12, 24), (48, 24), (40, 30), (20, 30)], fill=WOOD, outline=OUTLINE)
        draw.line((30, 24, 30, 8), fill=OUTLINE, width=2)
        draw.polygon([(31, 9), (45, 20), (31, 20)], fill=PAPER, outline=OUTLINE)
        if detail > 1:
            draw.line((4, 27, 16, 27), fill=PAPER, width=1)
            draw.line((50, 28, 60, 28), fill=PAPER, width=1)
    return image


def write_if_missing(path: Path, data: bytes) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    if path.exists():
        if path.read_bytes() != data:
            raise RuntimeError(f"refusing to overwrite different asset: {path}")
        return
    path.write_bytes(data)


def image_meta(rel: str) -> str:
    asset_uuid = str(uuid.uuid5(uuid.NAMESPACE_URL, "furnace-fire-scene-orders/" + rel))
    display = Path(rel).stem
    doc = {
        "ver": "1.0.27",
        "importer": "image",
        "imported": True,
        "uuid": asset_uuid,
        "files": [Path(rel).suffix[1:], ".json"],
        "subMetas": {
            "6c48a": {
                "importer": "texture",
                "uuid": asset_uuid + "@6c48a",
                "displayName": display,
                "id": "6c48a",
                "name": "texture",
                "userData": {
                    "wrapModeS": "repeat", "wrapModeT": "repeat", "minfilter": "linear",
                    "magfilter": "linear", "mipfilter": "none", "anisotropy": 0,
                    "isUuid": True, "imageUuidOrDatabaseUri": asset_uuid, "visible": False,
                },
                "ver": "1.0.22", "imported": True, "files": [".json"], "subMetas": {},
            }
        },
        "userData": {
            "type": "texture", "fixAlphaTransparencyArtifacts": False,
            "hasAlpha": True, "redirect": asset_uuid + "@6c48a",
        },
    }
    return json.dumps(doc, ensure_ascii=False, indent=2) + "\n"


def directory_meta(name: str) -> str:
    asset_uuid = str(uuid.uuid5(uuid.NAMESPACE_URL, "furnace-fire-scene-orders/directory/" + name))
    doc = {"ver": "1.2.0", "importer": "directory", "imported": True, "uuid": asset_uuid, "files": [], "subMetas": {}, "userData": {}}
    return json.dumps(doc, ensure_ascii=False, indent=2) + "\n"


def export_png(native: Image.Image, rel: str, scale: int = 4) -> dict:
    output = native.resize((native.width * scale, native.height * scale), Image.Resampling.NEAREST)
    source_path = SOURCE / rel
    engine_path = ENGINE / rel
    data = (lambda: None)()
    from io import BytesIO
    buffer = BytesIO()
    output.save(buffer, format="PNG", optimize=True)
    data = buffer.getvalue()
    write_if_missing(source_path, data)
    write_if_missing(engine_path, data)
    write_if_missing(engine_path.with_suffix(engine_path.suffix + ".meta"), image_meta(rel).encode("utf-8"))
    return {
        "file": rel, "dimensions": list(output.size), "bytes": len(data),
        "sha256": hashlib.sha256(data).hexdigest(),
        "source": source_path.relative_to(ROOT).as_posix(),
        "engine": engine_path.relative_to(ROOT).as_posix(),
    }


def main() -> None:
    records = []
    for item_id, slug in WARES.items():
        records.append(export_png(ware_icon(item_id), f"wares/scene-order-{slug}.png"))
    for scene_id, (_name, accent, detail) in SCENES.items():
        records.append(export_png(scene_banner(scene_id, accent, detail), f"scenes/scene-{scene_id}.png"))
    write_if_missing((ENGINE / "scenes.meta").resolve(), directory_meta("scenes").encode("utf-8"))
    manifest = {
        "schemaVersion": 1, "batch": "scene-orders-20261208",
        "purpose": "Deterministic pixel ware icons and scene banners for the 25-order loop",
        "fileCount": len(records), "bytes": sum(item["bytes"] for item in records), "files": records,
    }
    write_if_missing(SOURCE / "manifest.json", (json.dumps(manifest, ensure_ascii=False, indent=2) + "\n").encode("utf-8"))
    write_if_missing(ENGINE / "scene-orders-manifest.json", (json.dumps(manifest, ensure_ascii=False, indent=2) + "\n").encode("utf-8"))
    print(json.dumps({"ok": True, "fileCount": len(records), "bytes": manifest["bytes"]}, ensure_ascii=False))


if __name__ == "__main__":
    main()
