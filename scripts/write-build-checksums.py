from pathlib import Path
import argparse
import hashlib
import json

parser = argparse.ArgumentParser()
parser.add_argument("build_dir")
args = parser.parse_args()
root = Path(__file__).resolve().parents[1]
build = Path(args.build_dir)
if not build.is_absolute():
    build = root / build
files = []
for file in sorted(build.rglob("*")):
    if not file.is_file() or file.name == "SHA256SUMS.json":
        continue
    digest = hashlib.sha256(file.read_bytes()).hexdigest()
    files.append({"file": file.relative_to(build).as_posix(), "bytes": file.stat().st_size, "sha256": digest})
output = {"schemaVersion": 1, "files": files}
(build / "SHA256SUMS.json").write_text(json.dumps(output, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
print(json.dumps({"ok": True, "files": len(files), "output": str(build / "SHA256SUMS.json")}, ensure_ascii=False))
