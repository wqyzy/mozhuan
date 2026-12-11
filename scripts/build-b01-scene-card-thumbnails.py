from __future__ import annotations

import json
import uuid
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
SOURCE_DIR = ROOT / "game/assets/v05/formal/b01"
OUT_SOURCE = ROOT / "assets-source/furnace-fire/assets/asset-batch-20261209/processed/b01"
SCENES = [
    ("lantern-street", "lantern-street-day", 0.46),
    ("ancient-temple", "ancient-temple", 0.46),
    ("farmstead", "farmstead", 0.46),
    ("embroidery-workshop", "embroidery-workshop", 0.32),
    ("ferry-crossing", "ferry-crossing", 0.46),
]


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
            "hasAlpha": False,
            "redirect": texture_uuid,
        },
    }
    path.with_suffix(path.suffix + ".meta").write_text(json.dumps(meta, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def main() -> None:
    records = []
    for scene_id, slug, center_ratio in SCENES:
        image = Image.open(SOURCE_DIR / f"{slug}-720x1280.png").convert("RGB")
        target_width, target_height = 880, 280
        crop_height = round(image.width * target_height / target_width)
        center_y = round(image.height * center_ratio)
        top = max(0, min(image.height - crop_height, center_y - crop_height // 2))
        crop = image.crop((0, top, image.width, top + crop_height))
        card = crop.resize((target_width, target_height), Image.Resampling.NEAREST)
        game_path = SOURCE_DIR / f"scene-card-{scene_id}-880x280.png"
        source_path = OUT_SOURCE / f"scene-card-{scene_id}-440x140.png"
        card.save(game_path, optimize=True)
        crop.resize((440, 140), Image.Resampling.NEAREST).save(source_path, optimize=True)
        write_meta(game_path)
        records.append({
            "id": "v05.scene.card." + scene_id,
            "sceneId": scene_id,
            "source": str(source_path.relative_to(ROOT)),
            "game": str(game_path.relative_to(ROOT)),
            "crop": [0, top, image.width, top + crop_height],
            "centerRatio": center_ratio,
        })
    manifest = {
        "schemaVersion": 1,
        "batch": "B01",
        "kind": "scene-card-thumbnails",
        "source": "game/assets/v05/formal/b01/*-720x1280.png",
        "target": [880, 280],
        "files": records,
    }
    (OUT_SOURCE / "scene-card-thumbnails.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({"ok": True, "scenes": len(records)}, ensure_ascii=False))


if __name__ == "__main__":
    main()
