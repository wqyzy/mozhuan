from __future__ import annotations

import json
import uuid
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "game/assets/v05/formal/icons-b04"
SOURCE = ROOT / "assets-source/furnace-fire/assets/asset-batch-20261209/processed/b04"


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
    OUT.mkdir(parents=True, exist_ok=True)
    SOURCE.mkdir(parents=True, exist_ok=True)
    master = Image.new("RGBA", (64, 64), (0, 0, 0, 0))
    draw = ImageDraw.Draw(master)
    dark = "#4A2E1C"
    gold = "#F0C568"
    copper = "#B9532B"
    red = "#A84A32"
    draw.polygon([(16, 5), (27, 5), (31, 29), (22, 25)], fill=red, outline=dark)
    draw.polygon([(48, 5), (39, 5), (35, 29), (44, 25)], fill=red, outline=dark)
    draw.ellipse((10, 20, 54, 64), fill=dark)
    draw.ellipse((13, 23, 51, 61), fill=gold)
    draw.ellipse((17, 27, 47, 57), fill=copper)
    draw.polygon([(32, 29), (36, 38), (46, 39), (38, 46), (40, 55), (32, 50), (24, 55), (26, 46), (18, 39), (28, 38)], fill=gold, outline=dark)

    records = []
    for size in (32, 64, 128):
        image = master if size == 64 else master.resize((size, size), Image.Resampling.NEAREST)
        image = image.quantize(colors=96, method=Image.Quantize.FASTOCTREE).convert("RGBA")
        name = f"icon-record-{size}.png"
        source_path = SOURCE / name
        game_path = OUT / name
        image.save(source_path, optimize=True)
        image.save(game_path, optimize=True)
        write_meta(game_path)
        records.append({
            "id": "v05.ui.icon.record",
            "label": "纪录",
            "size": size,
            "source": str(source_path.relative_to(ROOT)),
            "game": str(game_path.relative_to(ROOT)),
            "bytes": game_path.stat().st_size,
        })

    manifest_path = SOURCE / "manifest.json"
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    manifest["files"] = [item for item in manifest["files"] if item.get("id") != "v05.ui.icon.record"]
    manifest["files"].extend(records)
    manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({"ok": True, "files": len(records), "id": "v05.ui.icon.record"}, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
