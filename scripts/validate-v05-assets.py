#!/usr/bin/env python3
"""Validate the v0.5 Furnace City pixel asset package against its request."""
from __future__ import annotations

import hashlib
import json
import re
import subprocess
from pathlib import Path
from typing import Any

from PIL import Image
from fontTools.ttLib import TTFont

ROOT = Path(r"D:/ccproject/douyin-minigame-competition")
ASSET_ROOT = ROOT / "assets-source/furnace-fire/assets/v0.5"
MVP_ROOT = Path(r"D:/ccproject/douyin-minigame-competition-mvp")
EXPECTED = ASSET_ROOT / "expected-assets.json"
REPORT_JSON = ROOT / "docs/validation/2026-12-02-v05-assets-validation.json"
REPORT_MD = ROOT / "docs/validation/2026-12-02-v05-assets-validation.md"
IMAGE_EXT = {".png", ".jpg", ".jpeg", ".webp"}
AUDIO_EXT = {".wav", ".mp3"}
FONT_EXT = {".otf", ".ttf"}


def sha256(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for block in iter(lambda: f.read(1024 * 1024), b""):
            h.update(block)
    return h.hexdigest()


def resolve_file(raw: str, manifest: Path, category_root: Path) -> Path | None:
    p = Path(raw)
    candidates = [p] if p.is_absolute() else [manifest.parent / p, category_root / p, ASSET_ROOT / p, ROOT / p]
    for candidate in candidates:
        if candidate.exists() and candidate.is_file():
            return candidate.resolve()
    return None


def flatten_files(value: Any) -> list[str]:
    if value is None:
        return []
    if isinstance(value, str):
        return [value]
    if isinstance(value, list):
        out: list[str] = []
        for item in value:
            out.extend(flatten_files(item))
        return out
    if isinstance(value, dict):
        out: list[str] = []
        for key in ("path", "file", "licenseFile"):
            if isinstance(value.get(key), str):
                out.append(value[key])
        for key in ("files", "paths", "wav", "mp3", "font", "fonts"):
            if key in value:
                out.extend(flatten_files(value[key]))
        return out
    return []


def load_entries() -> tuple[list[dict[str, Any]], list[str]]:
    entries: list[dict[str, Any]] = []
    errors: list[str] = []
    for category in ("core", "ui", "backgrounds", "content", "audio", "fonts"):
        category_root = ASSET_ROOT / category
        if not category_root.exists():
            errors.append(f"missing category directory: {category}")
            continue
        manifests = sorted(p for p in category_root.rglob("*manifest.json") if p.is_file())
        if not manifests:
            errors.append(f"missing manifest.json under {category}")
        for manifest_path in manifests:
            try:
                data = json.loads(manifest_path.read_text(encoding="utf-8"))
            except Exception as exc:
                errors.append(f"invalid JSON {manifest_path}: {exc}")
                continue
            raw_entries = data.get("items") or data.get("assets") or ([data] if data.get("id") else [])
            if not raw_entries and isinstance(data.get("fonts"), list):
                font_files: list[str] = []
                font_hashes: dict[str, str] = {}
                total_bytes = 0
                for font in data["fonts"]:
                    for key in ("file", "licenseFile"):
                        if isinstance(font.get(key), str):
                            font_files.append(font[key])
                    if isinstance(font.get("file"), str) and isinstance(font.get("sha256"), str):
                        font_hashes[font["file"]] = font["sha256"]
                    total_bytes += int(font.get("bytes") or 0)
                raw_entries = [{
                    "id": "G01",
                    "name": "字体子集更新",
                    "files": font_files,
                    "dimensions": "OTF",
                    "bytes": total_bytes,
                    "sha256": font_hashes,
                    "seed": 20261202,
                    "author": data.get("author", "项目内部 AI 协作生成"),
                    "license": "SIL Open Font License 1.1",
                }]
            for raw in raw_entries:
                if not isinstance(raw, dict) or not raw.get("id"):
                    continue
                entry = dict(raw)
                entry["_manifest"] = manifest_path
                entry["_category_root"] = category_root
                entry["_files"] = []
                file_refs = flatten_files(raw.get("files") or raw.get("file") or raw.get("paths"))
                for key in ("wav", "mp3", "font", "licenseFile"):
                    if key in raw:
                        file_refs.extend(flatten_files(raw[key]))
                for file_ref in dict.fromkeys(file_refs):
                    resolved = resolve_file(file_ref, manifest_path, category_root)
                    if resolved is None:
                        errors.append(f"{raw.get('id')}: file not found: {file_ref}")
                    else:
                        entry["_files"].append(resolved)
                entries.append(entry)
    return entries, errors


def expected_dimensions(spec: str) -> list[tuple[int, int]]:
    return [(int(a), int(b)) for a, b in re.findall(r"(\d+)\s*[×x]\s*(\d+)", spec or "")]


def audio_duration(path: Path) -> float | None:
    try:
        result = subprocess.run(
            ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", str(path)],
            capture_output=True, text=True, timeout=20,
        )
        if result.returncode == 0 and result.stdout.strip():
            return float(result.stdout.strip())
    except Exception:
        return None
    return None


def expected_font_chars() -> set[str]:
    chars: set[str] = set()
    paths: list[Path] = []
    for base in (MVP_ROOT / "docs/design/game-design/versions/v0.5", MVP_ROOT / "docs/design/previews/v0.5", MVP_ROOT / "docs/design/asset-requests"):
        if base.exists():
            paths.extend(p for p in base.rglob("*") if p.suffix.lower() in {".md", ".js", ".json", ".html"})
    text_assets = ROOT / "game/content/text-assets/text-assets.zh-CN.json"
    if text_assets.exists():
        paths.append(text_assets)
    for path in paths:
        try:
            text = path.read_text(encoding="utf-8")
        except Exception:
            continue
        chars.update(re.findall(r"[\u3400-\u9fff，。；：！？、·“”‘’（）《》—…]", text))
    return chars


def main() -> int:
    expected = json.loads(EXPECTED.read_text(encoding="utf-8"))
    entries, errors = load_entries()
    warnings: list[str] = []
    by_id: dict[str, list[dict[str, Any]]] = {}
    for entry in entries:
        by_id.setdefault(str(entry["id"]).upper(), []).append(entry)

    checked_files: set[Path] = set()
    item_results: list[dict[str, Any]] = []
    for item in expected["items"]:
        item_id = item["id"]
        matches = by_id.get(item_id, [])
        result: dict[str, Any] = {"id": item_id, "name": item["name"], "priority": item["priority"], "ok": False, "files": 0, "checks": []}
        if not matches:
            errors.append(f"{item_id}: no manifest entry")
            item_results.append(result)
            continue
        entry = matches[0]
        files = entry["_files"]
        result["files"] = len(files)
        if len(matches) > 1:
            warnings.append(f"{item_id}: duplicate manifest entries ({len(matches)})")
        required_fields = ["name", "seed", "author", "license"]
        if item_id.startswith(("A", "B", "C", "D", "E")):
            required_fields.extend(["files", "dimensions", "bytes", "sha256"])
        for field in required_fields:
            if field not in entry:
                if field == "sha256" and any(isinstance(f, dict) and f.get("sha256") for f in entry.get("files", [])):
                    continue
                warnings.append(f"{item_id}: manifest missing field {field}")
        images = [p for p in files if p.suffix.lower() in IMAGE_EXT]
        audios = [p for p in files if p.suffix.lower() in AUDIO_EXT]
        fonts = [p for p in files if p.suffix.lower() in FONT_EXT]
        if item["qty"] and item["qty"] > 1 and not item_id.startswith(("F", "G")) and len(images) < item["qty"]:
            errors.append(f"{item_id}: expected at least {item['qty']} image files, got {len(images)}")
        dims = expected_dimensions(item.get("size", ""))
        for width, height in dims:
            if images and not any((lambda im: im.size == (width, height))(Image.open(p)) for p in images):
                errors.append(f"{item_id}: missing image dimension {width}x{height}")
        for path in files:
            checked_files.add(path)
            if path.suffix.lower() in IMAGE_EXT:
                try:
                    with Image.open(path) as im:
                        im.load()
                        if item_id.startswith(("A", "B", "E")) and im.mode != "RGBA":
                            errors.append(f"{item_id}: sprite is not RGBA: {path.name}")
                        if item_id.startswith(("A", "B", "E")) and im.mode == "RGBA" and im.getchannel("A").getextrema() == (255, 255):
                            errors.append(f"{item_id}: sprite has no transparency: {path.name}")
                        if im.width > 4096 or im.height > 4096:
                            warnings.append(f"{item_id}: large image {im.size}: {path.name}")
                except Exception as exc:
                    errors.append(f"{item_id}: unreadable image {path.name}: {exc}")
            elif path.suffix.lower() in AUDIO_EXT:
                duration = audio_duration(path)
                if duration is None:
                    errors.append(f"{item_id}: cannot read audio duration: {path.name}")
                else:
                    spec = item.get("size", "")
                    max_match = re.search(r"≤\s*(\d+(?:\.\d+)?)s", spec)
                    if max_match and duration > float(max_match.group(1)) + 0.05:
                        errors.append(f"{item_id}: audio too long {duration:.3f}s: {path.name}")
                    if item_id == "F10" and not (30 <= duration <= 60):
                        errors.append(f"{item_id}: BGM duration outside 30-60s: {duration:.3f}s")
        if item_id.startswith("D"):
            native = [p for p in images if (lambda im: im.size == (540, 960))(Image.open(p))]
            engine = [p for p in images if (lambda im: im.size == (720, 1280))(Image.open(p))]
            if not native:
                errors.append(f"{item_id}: missing 540x960 native background")
            if not engine:
                errors.append(f"{item_id}: missing 720x1280 engine background")
            for p in native:
                with Image.open(p) as im:
                    colors = im.convert("RGB").getcolors(maxcolors=1000000) or []
                    if len(colors) > 96:
                        errors.append(f"{item_id}: native background exceeds 96 colors ({len(colors)}): {p.name}")
        if item_id.startswith("F"):
            if not any(p.suffix.lower() == ".wav" for p in audios) or not any(p.suffix.lower() == ".mp3" for p in audios):
                errors.append(f"{item_id}: expected both WAV and MP3")
        if item_id == "G01":
            if len(fonts) < 2:
                errors.append("G01: expected two font files")
            required = expected_font_chars()
            for path in fonts:
                try:
                    cmap = TTFont(path).getBestCmap() or {}
                    missing = sorted(ch for ch in required if ord(ch) not in cmap)
                    if missing:
                        errors.append(f"G01: {path.name} missing {len(missing)} glyphs: {''.join(missing[:40])}")
                except Exception as exc:
                    errors.append(f"G01: invalid font {path.name}: {exc}")
        def verify_nested_hashes(value: Any) -> None:
            if isinstance(value, dict):
                file_raw = value.get("file") or value.get("path")
                digest = value.get("sha256")
                if isinstance(file_raw, str) and isinstance(digest, str):
                    path = resolve_file(file_raw, entry["_manifest"], entry["_category_root"])
                    if path and sha256(path) != digest:
                        errors.append(f"{item_id}: SHA-256 mismatch: {path.name}")
                for child in value.values():
                    verify_nested_hashes(child)
            elif isinstance(value, list):
                for child in value:
                    verify_nested_hashes(child)

        verify_nested_hashes(entry)
        hashes = entry.get("sha256")
        if isinstance(hashes, dict):
            for raw, digest in hashes.items():
                path = resolve_file(raw, entry["_manifest"], entry["_category_root"])
                if path and sha256(path) != digest:
                    errors.append(f"{item_id}: SHA-256 mismatch: {path.name}")

        result["ok"] = not any(e.startswith(item_id + ":") for e in errors)
        item_results.append(result)

    report = {
        "schemaVersion": 1,
        "ok": not errors,
        "checkedAt": "2026-12-02",
        "style": expected["style"],
        "totals": expected["totals"],
        "manifestEntries": len(entries),
        "checkedFiles": len(checked_files),
        "errors": errors,
        "warnings": warnings,
        "items": item_results,
    }
    REPORT_JSON.parent.mkdir(parents=True, exist_ok=True)
    REPORT_JSON.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    lines = [
        "---", "title: v0.5 素材专项验收", "status: active", "owner: AI", "created: 2026-12-02", "updated: 2026-12-02",
        "source: v0.5 素材清单、分区 manifest 与自动检查", "tags: [validation, assets, v0.5, pixel-art]", "---", "",
        "# v0.5 素材专项验收", "", f"- 结论：{'通过' if not errors else '未通过'}", f"- 清单：{expected['totals']['items']} 项 / {expected['totals']['units']} 个素材单位",
        f"- 已登记 manifest 条目：{len(entries)}", f"- 已检查文件：{len(checked_files)}", f"- 错误：{len(errors)}", f"- 警告：{len(warnings)}", "",
        "## 错误", "",
    ]
    lines.extend([f"- {e}" for e in errors] or ["- 无"])
    lines.extend(["", "## 警告", ""])
    lines.extend([f"- {w}" for w in warnings] or ["- 无"])
    lines.extend(["", "## 逐项结果", "", "| ID | 名称 | 优先级 | 文件数 | 结果 |", "|---|---|---|---:|---|"])
    for item in item_results:
        lines.append(f"| {item['id']} | {item['name']} | {item['priority']} | {item['files']} | {'通过' if item['ok'] else '未通过'} |")
    REPORT_MD.write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(json.dumps({"ok": report["ok"], "errors": errors, "warnings": warnings, "items": len(item_results), "checkedFiles": len(checked_files)}, ensure_ascii=False, indent=2))
    return 0 if not errors else 1


if __name__ == "__main__":
    raise SystemExit(main())
