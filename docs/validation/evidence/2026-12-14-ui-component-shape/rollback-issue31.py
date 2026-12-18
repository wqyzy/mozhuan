from __future__ import annotations

import hashlib
import json
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parents[4]
EVIDENCE = Path(__file__).resolve().parent
BASELINE = EVIDENCE / "components-before"
SOURCE = ROOT / "assets-source/furnace-fire/ui/v3-ninepatch"
RUNTIME = ROOT / "game/assets/v05/ui/v3"
MANIFEST = ROOT / "game/assets/v05/asset-manifest.json"

for file in BASELINE.iterdir():
    if not file.is_file():
        continue
    shutil.copyfile(file, SOURCE / file.name)
    if file.suffix == ".png" or file.name.endswith(".nine-patch.json"):
        shutil.copyfile(file, RUNTIME / file.name)

manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
entries = {entry["path"]: entry for entry in manifest["files"]}
for file in BASELINE.iterdir():
    if not file.is_file() or file.name == "manifest.json":
        continue
    rel = "ui/v3/" + file.name
    if rel not in entries:
        continue
    digest = hashlib.sha256(file.read_bytes()).hexdigest()
    entries[rel].update({"bytes": file.stat().st_size, "sha256": digest, "sourceSha256": digest})
manifest["fileCount"] = len(manifest["files"])
manifest["totalBytes"] = sum(entry["bytes"] for entry in manifest["files"])
MANIFEST.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
print("restored baseline shared components and manifest hashes")
