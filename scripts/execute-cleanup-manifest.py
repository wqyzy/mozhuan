from __future__ import annotations

import datetime
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
MANIFEST = ROOT / "docs/validation/2026-12-14-cleanup-delete-manifest.json"
EXPECTED = {
    str(ROOT / "_archive/2026-12-13-unused-image-assets"),
    str(ROOT / "_archive/2026-12-14-b10-v1"),
    str(ROOT / "_temp"),
    str(ROOT / ".screenshots"),
    str(ROOT / "docs/plans/2026-12-14-b05-code-pixel-proof-plan.md"),
    str(Path(r"D:\ccproject\douyin-minigame-competition-mvp") / "_temp"),
}


def main() -> None:
    data = json.loads(MANIFEST.read_text(encoding="utf-8"))
    if data.get("status") != "pending_user_confirmation":
        raise RuntimeError(f"Unexpected manifest status: {data.get('status')}")
    deleted_files = 0
    deleted_bytes = 0
    removed_dirs = 0
    errors = []
    for group in data["groups"]:
        target = Path(group["path"])
        if str(target) not in EXPECTED:
            raise RuntimeError(f"Unexpected cleanup target: {target}")
        if not target.exists():
            group["status"] = "already_missing"
            continue
        if target.is_file():
            try:
                deleted_bytes += target.stat().st_size
                target.unlink()
                deleted_files += 1
                group["status"] = "deleted"
            except OSError as exc:
                errors.append({"path": str(target), "error": str(exc)})
                group["status"] = "error"
            continue
        for file_name in group.get("files", []):
            path = Path(file_name)
            try:
                if path.exists():
                    deleted_bytes += path.stat().st_size
                    path.unlink()
                    deleted_files += 1
            except OSError as exc:
                errors.append({"path": str(path), "error": str(exc)})
        for dir_name in sorted(group.get("directories", []), key=lambda value: len(Path(value).parts), reverse=True):
            path = Path(dir_name)
            try:
                if path.exists():
                    path.rmdir()
                    removed_dirs += 1
            except OSError as exc:
                errors.append({"path": str(path), "error": str(exc)})
        try:
            if target.name == "_temp":
                # Keep the authorized _temp root itself.
                pass
            elif target.exists():
                target.rmdir()
                removed_dirs += 1
            group["status"] = "deleted" if not any(str(target) in item["path"] for item in errors) else "partial"
        except OSError as exc:
            errors.append({"path": str(target), "error": str(exc)})
            group["status"] = "partial"
    plans = ROOT / "docs/plans"
    if plans.exists() and not any(plans.iterdir()):
        plans.rmdir()
        removed_dirs += 1
    data["status"] = "deleted_with_errors" if errors else "deleted"
    data["deletedAt"] = datetime.datetime.now().astimezone().isoformat()
    data["result"] = {
        "deleted_files": deleted_files,
        "deleted_bytes": deleted_bytes,
        "removed_directories": removed_dirs,
        "errors": errors,
    }
    MANIFEST.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps(data["result"], ensure_ascii=False, indent=2))
    if errors:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
