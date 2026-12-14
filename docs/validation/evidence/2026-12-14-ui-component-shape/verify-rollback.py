from __future__ import annotations

import hashlib
from pathlib import Path

ROOT = Path(__file__).resolve().parents[4]
EVIDENCE = Path(__file__).resolve().parent
BASELINE = EVIDENCE / "components-before"
SOURCE = ROOT / "assets-source/furnace-fire/ui/v3-ninepatch"
RUNTIME = ROOT / "game/assets/v05/ui/v3"

mismatches = []
for file in BASELINE.iterdir():
    if not file.is_file():
        continue
    expected = hashlib.sha256(file.read_bytes()).hexdigest()
    for target in (SOURCE / file.name, RUNTIME / file.name):
        if file.name == "manifest.json" and target.parent == RUNTIME:
            continue
        if not target.exists() or hashlib.sha256(target.read_bytes()).hexdigest() != expected:
            mismatches.append(str(target))
print({"ok": not mismatches, "checked": len(list(BASELINE.iterdir())), "mismatches": mismatches})
raise SystemExit(1 if mismatches else 0)
