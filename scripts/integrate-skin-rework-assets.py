#!/usr/bin/env python3
"""2026-12-17 把候选皮肤素材接入游戏资源（保留原文件名与 .meta，新增文件补 meta 与清单）。

步骤：
1. 挡板：套装余火纹替换 A03 frame 00；宝箱余火纹挡板新增 A03 frame 05 并重排 sprite-sheet。
2. 图标：paddle-skin-ember-rune-* 换成新套装余火纹图标；新增 paddle-chest-ember-* 给宝箱余火纹挡板。
3. 余火球：6 个宝箱球皮按原文件名替换 v05/formal/b17/ball-*-{32,64,128}.png。
4. 同步 v05/asset-manifest.json、A03/frames.json 与新增 .meta。

用法：python scripts/integrate-skin-rework-assets.py
"""
from __future__ import annotations

import hashlib
import json
import shutil
import uuid
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "assets-source/furnace-fire/assets/2026-12-17-skin-rework"
V05 = ROOT / "game/assets/v05"
B18_SOURCE_SYNC = ROOT / "assets-source/furnace-fire/assets/asset-batch-20261209/processed/b18"

A03_FRAME_FILES = [
    "frame_00_余火纹.png",
    "frame_01_流金.png",
    "frame_02_不熄炉心.png",
    "frame_03_听火.png",
    "frame_04_玄铁.png",
    "frame_05_余火纹挡板.png",
]
BALL_MAP = {
    "ball-clean-stone": "ball-bluestone",
    "ball-warm-copper": "ball-ember",
    "ball-liquid-gold": "ball-gold",
    "ball-starfire": "ball-starfire",
    "ball-echo": "ball-echo",
    "ball-undying": "ball-undying",
}


def sha256_bytes(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def write_meta(path: Path, nearest: bool = False) -> None:
    meta_path = path.with_suffix(path.suffix + ".meta")
    if meta_path.exists():
        return
    uuid_value = str(uuid.uuid5(uuid.NAMESPACE_URL, "furnace-fire/" + path.relative_to(ROOT).as_posix()))
    texture_uuid = uuid_value + "@6c48a"
    filter_mode = "nearest" if nearest else "linear"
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
                    "minfilter": filter_mode,
                    "magfilter": filter_mode,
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
    meta_path.write_text(json.dumps(meta, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def build_a03() -> None:
    frames_dir = V05 / "core/A03/frames"
    for _ in range(0):
        pass
    # 保留 01..04 旧帧；替换 00 并新增 05
    shutil.copyfile(SRC / "paddles/set-ember-frame-256x128.png", frames_dir / A03_FRAME_FILES[0])
    new_frame = frames_dir / A03_FRAME_FILES[5]
    shutil.copyfile(SRC / "paddles/chest-ember-frame-256x128.png", new_frame)
    write_meta(new_frame, nearest=True)
    images = [Image.open(frames_dir / name).convert("RGBA") for name in A03_FRAME_FILES]
    sheet = Image.new("RGBA", (256 * len(images), 128), (0, 0, 0, 0))
    for index, image in enumerate(images):
        sheet.paste(image, (index * 256, 0))
    sheet.save(V05 / "core/A03/sprite-sheet.png")
    frames_json = V05 / "core/A03/frames.json"
    data = json.loads(frames_json.read_text(encoding="utf-8"))
    data["name"] = "老火钳皮肤×6"
    data["columns"] = len(A03_FRAME_FILES)
    data["frameCount"] = len(A03_FRAME_FILES)
    data["variants"] = [
        {
            "index": index,
            "label": label,
            "durationMs": 0,
            "file": "A03/frames/" + filename,
            "rect": [index * 256, 0, 256, 128],
            "seed": 20261205 + index * 1009,
        }
        for index, (filename, label) in enumerate(zip(A03_FRAME_FILES, ["余火纹", "流金", "不熄炉心", "听火", "玄铁", "余火纹挡板"]))
    ]
    frames_json.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def copy_icons() -> None:
    game_dir = V05 / "formal/b18"
    game_dir.mkdir(parents=True, exist_ok=True)
    B18_SOURCE_SYNC.mkdir(parents=True, exist_ok=True)
    # 套装余火纹：沿用既有 paddle-skin-ember-rune-* 文件名
    for size in (32, 64, 128):
        src = SRC / f"paddles/set-ember-icon-{size}.png"
        for target in (game_dir / f"paddle-skin-ember-rune-{size}.png", B18_SOURCE_SYNC / f"paddle-skin-ember-rune-{size}.png"):
            shutil.copyfile(src, target)
            write_meta(target, nearest=True)
    # 宝箱余火纹挡板：新增独立图标 paddle-chest-ember-*
    for size in (32, 64, 128):
        src = SRC / f"paddles/chest-ember-icon-{size}.png"
        for target in (game_dir / f"paddle-chest-ember-{size}.png", B18_SOURCE_SYNC / f"paddle-chest-ember-{size}.png"):
            shutil.copyfile(src, target)
            if target.parent == game_dir:
                write_meta(target, nearest=True)


def copy_balls() -> None:
    b17 = V05 / "formal/b17"
    for candidate_id, game_slug in BALL_MAP.items():
        short = candidate_id.removeprefix("ball-")
        for size in (32, 64, 128):
            shutil.copyfile(SRC / f"balls/ball-{short}-{size}.png", b17 / f"{game_slug}-{size}.png")


def update_manifest() -> None:
    manifest_path = V05 / "asset-manifest.json"
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    entries = {entry["path"]: entry for entry in manifest["files"]}

    def sync(rel: str) -> None:
        path = V05 / rel
        data = path.read_bytes()
        digest = sha256_bytes(data)
        if rel in entries:
            entries[rel]["bytes"] = len(data)
            entries[rel]["sha256"] = digest
            if not entries[rel].get("transform"):
                entries[rel]["sourceSha256"] = digest
        else:
            entry = {"path": rel, "bytes": len(data), "sha256": digest, "sourceSha256": digest}
            manifest["files"].append(entry)
            entries[rel] = entry

    for rel in [
        "core/A03/frames/frame_00_余火纹.png",
        "core/A03/frames/frame_05_余火纹挡板.png",
        "core/A03/sprite-sheet.png",
        "core/A03/frames.json",
        "formal/b18/paddle-skin-ember-rune-32.png",
        "formal/b18/paddle-skin-ember-rune-64.png",
        "formal/b18/paddle-skin-ember-rune-128.png",
        "formal/b18/paddle-chest-ember-32.png",
        "formal/b18/paddle-chest-ember-64.png",
        "formal/b18/paddle-chest-ember-128.png",
    ]:
        sync(rel)
    manifest["fileCount"] = len(manifest["files"])
    manifest["totalBytes"] = sum(entry["bytes"] for entry in manifest["files"])
    manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({"integrated": True, "manifestFiles": manifest["fileCount"], "manifestBytes": manifest["totalBytes"]}, ensure_ascii=False))


def main() -> None:
    build_a03()
    copy_icons()
    copy_balls()
    update_manifest()


if __name__ == "__main__":
    main()
