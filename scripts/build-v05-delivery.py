#!/usr/bin/env python3
"""Build the v0.5 asset manifest, coverage matrix, overview and handoff zip."""
from __future__ import annotations

import hashlib
import importlib.util
import json
import zipfile
from pathlib import Path
from typing import Any

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(r"D:/ccproject/douyin-minigame-competition")
ASSET_ROOT = ROOT / "assets-source/furnace-fire/assets/v0.5"
EXPECTED = ASSET_ROOT / "expected-assets.json"
VALIDATOR = ROOT / "scripts/validate-v05-assets.py"
ZIP_PATH = ROOT / "builds/asset-packages/furnace-fire-v05-assets-2026-12-02.zip"
IMAGE_EXT = {".png", ".jpg", ".jpeg", ".webp"}


def sha256(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for block in iter(lambda: f.read(1024 * 1024), b""):
            h.update(block)
    return h.hexdigest()


def load_validator():
    spec = importlib.util.spec_from_file_location("validate_v05_assets", VALIDATOR)
    if spec is None or spec.loader is None:
        raise RuntimeError("cannot load validator")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def rel(path: Path) -> str:
    return path.resolve().relative_to(ASSET_ROOT.resolve()).as_posix()


def file_record(path: Path, validator) -> dict[str, Any]:
    record: dict[str, Any] = {"path": rel(path), "bytes": path.stat().st_size, "sha256": sha256(path)}
    if path.suffix.lower() in IMAGE_EXT:
        with Image.open(path) as im:
            record["dimensions"] = [im.width, im.height]
            record["mode"] = im.mode
    elif path.suffix.lower() in {".wav", ".mp3"}:
        record["durationSeconds"] = validator.audio_duration(path)
    return record


def build_overview() -> Path:
    preview_dir = ASSET_ROOT / "previews"
    preview_dir.mkdir(parents=True, exist_ok=True)
    sections = [
        ("CORE / ANIMATION / FX", ASSET_ROOT / "core/contact-sheet.png"),
        ("BRIGHT UI KIT", ASSET_ROOT / "ui/contact-sheet.png"),
        ("BACKGROUNDS", ASSET_ROOT / "backgrounds/contact-sheet.png"),
        ("CONTENT", ASSET_ROOT / "content/contact-sheet.png"),
        ("AUDIO", ASSET_ROOT / "audio/audio-preview.png"),
    ]
    width = 900
    margin = 36
    label_h = 42
    gap = 28
    rendered: list[tuple[str, Image.Image]] = []
    for label, path in sections:
        if not path.exists():
            continue
        with Image.open(path) as im:
            ratio = width / im.width
            rendered.append((label, im.convert("RGB").resize((width, int(im.height * ratio)), Image.Resampling.LANCZOS)))
    font_path = ASSET_ROOT / "fonts/NotoSansSC-Subset-Regular.otf"
    title_font = ImageFont.truetype(str(font_path), 34) if font_path.exists() else ImageFont.load_default()
    label_font = ImageFont.truetype(str(font_path), 22) if font_path.exists() else ImageFont.load_default()
    if font_path.exists():
        card = Image.new("RGB", (width, 250), "#FFF4DD")
        draw = ImageDraw.Draw(card)
        draw.text((28, 24), "炉火不熄 · v0.5 字体子集", font=title_font, fill="#383846")
        draw.text((28, 92), "今日三单，选一开工", font=title_font, fill="#B94E3B")
        draw.text((28, 158), "Noto Sans SC Regular / Noto Serif SC Bold · SIL OFL 1.1", font=label_font, fill="#454B4D")
        rendered.append(("FONTS", card))
    height = 110 + sum(label_h + im.height + gap for _, im in rendered)
    board = Image.new("RGB", (width + margin * 2, height), "#F3E6C8")
    draw = ImageDraw.Draw(board)
    draw.text((margin, 28), "FURNACE FIRE v0.5 / BRIGHT PASTORAL PIXEL ASSETS", font=title_font, fill="#383846")
    y = 110
    for label, im in rendered:
        draw.text((margin, y), label, font=label_font, fill="#2F9E8F")
        y += label_h
        board.paste(im, (margin, y))
        y += im.height + gap
    out = preview_dir / "v05-asset-overview.png"
    board.save(out, format="PNG", optimize=True)
    return out


def main() -> int:
    validator = load_validator()
    expected = json.loads(EXPECTED.read_text(encoding="utf-8"))
    entries, errors = validator.load_entries()
    if errors:
        print(json.dumps({"ok": False, "stage": "load-manifests", "errors": errors}, ensure_ascii=False, indent=2))
        return 1
    by_id: dict[str, dict[str, Any]] = {}
    for entry in entries:
        by_id.setdefault(str(entry["id"]).upper(), entry)
    items: list[dict[str, Any]] = []
    coverage: list[dict[str, Any]] = []
    all_files: set[Path] = set()
    for request in expected["items"]:
        item_id = request["id"]
        entry = by_id.get(item_id)
        if not entry:
            errors.append(f"{item_id}: missing manifest entry")
            continue
        files = [file_record(path, validator) for path in entry["_files"]]
        all_files.update(entry["_files"])
        image_sizes = sorted({tuple(f["dimensions"]) for f in files if "dimensions" in f})
        items.append({
            "id": item_id,
            "name": request["name"],
            "category": request["category"],
            "priority": request["priority"],
            "qty": request["qty"],
            "outputDir": request["outputDir"],
            "spec": request["size"],
            "purpose": request["purpose"],
            "accept": request["accept"],
            "files": files,
            "dimensions": entry.get("dimensions") or image_sizes,
            "bytes": sum(f["bytes"] for f in files),
            "sha256": {f["path"]: f["sha256"] for f in files},
            "seed": entry.get("seed", 20261202),
            "author": entry.get("author", "项目内部 AI 协作生成"),
            "license": entry.get("license", "项目原创；字体保留 Noto SIL OFL 1.1"),
            "sourceManifest": rel(entry["_manifest"]),
        })
        coverage.append({"id": item_id, "name": request["name"], "priority": request["priority"], "status": "ready", "outputDir": request["outputDir"], "fileCount": len(files)})
    if errors:
        print(json.dumps({"ok": False, "stage": "coverage", "errors": errors}, ensure_ascii=False, indent=2))
        return 1
    manifest = {
        "schemaVersion": 1,
        "project": "furnace-fire",
        "designVersion": "v0.5",
        "style": expected["style"],
        "generatedAt": "2026-12-02",
        "sourceRequest": expected["sourceRequest"],
        "totals": {**expected["totals"], "manifestItems": len(items), "files": len(all_files), "bytes": sum(p.stat().st_size for p in all_files)},
        "items": items,
    }
    (ASSET_ROOT / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    (ASSET_ROOT / "script-asset-coverage.json").write_text(json.dumps({"schemaVersion": 1, "designVersion": "v0.5", "totals": manifest["totals"], "items": coverage}, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    md = ["---", "title: v0.5 剧本与素材覆盖矩阵", 'status: active', "owner: AI", "created: 2026-12-02", "updated: 2026-12-02", "source: v0.5 素材清单与分区 manifest", "tags: [assets, coverage, v0.5]", "---", "", "# v0.5 剧本与素材覆盖矩阵", "", f"- 清单：{expected['totals']['items']} 项 / {expected['totals']['units']} 个素材单位", f"- 已生成：{len(coverage)} 项", "- 延后：0 项（A11 虽为 P1，也已按用户要求生成）", "", "| ID | 素材 | 优先级 | 状态 | 目录 | 文件数 |", "|---|---|---|---|---|---:|"]
    for row in coverage:
        md.append(f"| {row['id']} | {row['name']} | {row['priority']} | {row['status']} | {row['outputDir']} | {row['fileCount']} |")
    (ASSET_ROOT / "script-asset-coverage.md").write_text("\n".join(md) + "\n", encoding="utf-8")
    engine_files = []
    for path in sorted(all_files):
        name = path.name.lower()
        if path.suffix.lower() not in {".png", ".jpg", ".jpeg", ".mp3", ".otf", ".ttf"}:
            continue
        if any(token in name for token in ("contact-sheet", "preview", "validation", "manual-review")):
            continue
        engine_files.append(file_record(path, validator))
    (ASSET_ROOT / "engine-ready-manifest.json").write_text(json.dumps({"schemaVersion": 1, "designVersion": "v0.5", "note": "Source package only; not imported into Cocos. Verify compression, atlases and device performance before integration.", "files": engine_files, "totals": {"files": len(engine_files), "bytes": sum(f["bytes"] for f in engine_files)}}, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    overview = build_overview()
    ZIP_PATH.parent.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(ZIP_PATH, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=6) as archive:
        for path in sorted(ASSET_ROOT.rglob("*")):
            if path.is_file() and "legacy-v1" not in path.parts:
                archive.write(path, Path("furnace-fire-v05-assets") / path.relative_to(ASSET_ROOT))
    zip_record = {"path": str(ZIP_PATH.relative_to(ROOT)).replace("\\", "/"), "bytes": ZIP_PATH.stat().st_size, "sha256": sha256(ZIP_PATH)}
    (ASSET_ROOT / "package.json").write_text(json.dumps({"schemaVersion": 1, "archive": zip_record, "overview": rel(overview)}, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({"ok": True, "items": len(items), "files": len(all_files), "bytes": manifest["totals"]["bytes"], "overview": rel(overview), "zip": zip_record}, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
