from __future__ import annotations

import hashlib
import json
import uuid
from pathlib import Path

from PIL import Image, ImageEnhance, ImageOps

ROOT = Path(__file__).resolve().parents[1]
SOURCE_ROOT = ROOT / "assets-source/furnace-fire/ui/user-provided-20261214"
RUNTIME_SOURCE = SOURCE_ROOT / "runtime"
GAME_ROOT = ROOT / "game/assets/v05/ui/user-pilot"
TS_PATH = ROOT / "game/assets/scripts/data/ui-user-pilot-manifest.ts"
ASSET_MANIFEST_PATH = ROOT / "game/assets/v05/asset-manifest.json"
SOURCE_MANIFEST_PATH = SOURCE_ROOT / "manifest.json"


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def write_json(path: Path, value) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def stable_uuid(relative_path: str) -> str:
    return str(uuid.uuid5(uuid.NAMESPACE_URL, "furnace-fire:" + relative_path))


def image_meta(path: Path) -> None:
    rel = path.relative_to(ROOT).as_posix()
    uid = stable_uuid(rel)
    write_json(path.with_suffix(path.suffix + ".meta"), {
        "ver": "1.0.27",
        "importer": "image",
        "imported": True,
        "uuid": uid,
        "files": [".json", ".png"],
        "subMetas": {
            "6c48a": {
                "importer": "texture",
                "uuid": uid + "@6c48a",
                "displayName": path.stem,
                "id": "6c48a",
                "name": "texture",
                "userData": {
                    "wrapModeS": "clamp",
                    "wrapModeT": "clamp",
                    "minfilter": "nearest",
                    "magfilter": "nearest",
                    "mipfilter": "none",
                    "anisotropy": 0,
                    "isUuid": True,
                    "imageUuidOrDatabaseUri": uid,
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
            "redirect": uid + "@6c48a",
        },
    })


def json_meta(path: Path) -> None:
    rel = path.relative_to(ROOT).as_posix()
    write_json(path.with_suffix(path.suffix + ".meta"), {
        "ver": "2.0.1",
        "importer": "json",
        "imported": True,
        "uuid": stable_uuid(rel),
        "files": [".json"],
        "subMetas": {},
        "userData": {},
    })


def ts_meta(path: Path) -> None:
    rel = path.relative_to(ROOT).as_posix()
    write_json(path.with_suffix(path.suffix + ".meta"), {
        "ver": "4.0.24",
        "importer": "typescript",
        "imported": True,
        "uuid": stable_uuid(rel),
        "files": [],
        "subMetas": {},
        "userData": {},
    })


def directory_meta(path: Path) -> None:
    rel = path.relative_to(ROOT).as_posix()
    write_json(path.with_suffix(path.suffix + ".meta"), {
        "ver": "1.2.0",
        "importer": "directory",
        "imported": True,
        "uuid": stable_uuid(rel),
        "files": [],
        "subMetas": {},
        "userData": {},
    })


def normalize_order_image(source: Path, logical_size: tuple[int, int]) -> Image.Image:
    image = Image.open(source).convert("RGBA")
    bbox = image.getchannel("A").point(lambda value: 255 if value >= 128 else 0).getbbox()
    if not bbox:
        raise ValueError("empty alpha bounds: " + str(source))
    image = image.crop(bbox)
    width, height = logical_size
    content = image.resize((width - 4, height - 4), Image.Resampling.NEAREST)
    content.putalpha(content.getchannel("A").point(lambda value: 255 if value >= 128 else 0))
    logical = Image.new("RGBA", logical_size, (0, 0, 0, 0))
    logical.paste(content, (2, 2))
    return logical.resize((logical_size[0] * 4, logical_size[1] * 4), Image.Resampling.NEAREST)


def button_state(image: Image.Image, state: str) -> Image.Image:
    if state == "normal":
        return image
    if state == "pressed":
        return ImageEnhance.Brightness(image).enhance(0.82)
    if state == "disabled":
        muted = ImageEnhance.Color(image).enhance(0.20)
        muted = ImageEnhance.Brightness(muted).enhance(1.08)
        fill = Image.new("RGBA", image.size, (196, 191, 174, 255))
        return Image.blend(muted, fill, 0.28)
    raise ValueError(state)


def nine_slice(image: Image.Image, width: int, height: int, insets: list[int]) -> Image.Image:
    left, top, right, bottom = insets
    source_width, source_height = image.size
    output = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    output.paste(image.crop((0, 0, left, top)), (0, 0))
    output.paste(image.crop((source_width - right, 0, source_width, top)), (width - right, 0))
    output.paste(image.crop((0, source_height - bottom, left, source_height)), (0, height - bottom))
    output.paste(image.crop((source_width - right, source_height - bottom, source_width, source_height)), (width - right, height - bottom))
    output.paste(image.crop((left, 0, source_width - right, top)).resize((width - left - right, top), Image.Resampling.NEAREST), (left, 0))
    output.paste(image.crop((left, source_height - bottom, source_width - right, source_height)).resize((width - left - right, bottom), Image.Resampling.NEAREST), (left, source_height - bottom))
    output.paste(image.crop((0, top, left, source_height - bottom)).resize((left, height - top - bottom), Image.Resampling.NEAREST), (0, top))
    output.paste(image.crop((source_width - right, top, source_width, source_height - bottom)).resize((right, height - top - bottom), Image.Resampling.NEAREST), (width - right, top))
    output.paste(image.crop((left, top, source_width - right, source_height - bottom)).resize((width - left - right, height - top - bottom), Image.Resampling.NEAREST), (left, top))
    return output


def corner_bytes(image: Image.Image, insets: list[int]) -> list[bytes]:
    left, top, right, bottom = insets
    width, height = image.size
    return [
        image.crop((0, 0, left, top)).tobytes(),
        image.crop((width - right, 0, width, top)).tobytes(),
        image.crop((0, height - bottom, left, height)).tobytes(),
        image.crop((width - right, height - bottom, width, height)).tobytes(),
    ]


SPECS = [
    {"id": "v05.ui.pilot.home.button.primary", "pack": "homepage-v3", "image": "home-button-normal.png", "source": "homepage-v3/assets/button_panel_v3.png", "insets": [44, 40, 44, 40], "group": "button", "state": "normal"},
    {"id": "v05.ui.pilot.home.button.primary.pressed", "pack": "homepage-v3", "image": "home-button-pressed.png", "source": "homepage-v3/assets/button_panel_v3.png", "insets": [44, 40, 44, 40], "group": "button", "state": "pressed"},
    {"id": "v05.ui.pilot.home.button.primary.disabled", "pack": "homepage-v3", "image": "home-button-disabled.png", "source": "homepage-v3/assets/button_panel_v3.png", "insets": [44, 40, 44, 40], "group": "button", "state": "disabled"},
    {"id": "v05.ui.pilot.home.panel.dialog", "pack": "homepage-v3", "image": "home-dialog.png", "source": "homepage-v3/assets/dialog_box_v3.png", "insets": [64, 64, 64, 64], "group": "panel", "state": "normal"},
    {"id": "v05.ui.pilot.order.button.primary", "pack": "order-original", "image": "order-button-normal.png", "source": "order-original/assets/button_panel_trimmed.png", "logical": [68, 15], "insets": [24, 20, 24, 20], "group": "button", "state": "normal"},
    {"id": "v05.ui.pilot.order.button.primary.pressed", "pack": "order-original", "image": "order-button-pressed.png", "source": "order-original/assets/button_panel_trimmed.png", "logical": [68, 15], "insets": [24, 20, 24, 20], "group": "button", "state": "pressed"},
    {"id": "v05.ui.pilot.order.button.primary.disabled", "pack": "order-original", "image": "order-button-disabled.png", "source": "order-original/assets/button_panel_trimmed.png", "logical": [68, 15], "insets": [24, 20, 24, 20], "group": "button", "state": "disabled"},
    {"id": "v05.ui.pilot.order.panel.dialog", "pack": "order-original", "image": "order-dialog.png", "source": "order-original/assets/dialog_box_trimmed.png", "logical": [104, 38], "insets": [40, 40, 40, 40], "group": "panel", "state": "normal"},
]


def main() -> None:
    GAME_ROOT.mkdir(parents=True, exist_ok=True)
    RUNTIME_SOURCE.mkdir(parents=True, exist_ok=True)
    for directory in [GAME_ROOT, GAME_ROOT / "homepage-v3", GAME_ROOT / "order-original"]:
        directory.mkdir(parents=True, exist_ok=True)
        directory_meta(directory)

    runtime_records = []
    for spec in SPECS:
        source_path = SOURCE_ROOT / spec["source"]
        if "logical" in spec:
            normal = normalize_order_image(source_path, tuple(spec["logical"]))
        else:
            normal = Image.open(source_path).convert("RGBA")
        image = button_state(normal, spec["state"]) if spec["group"] == "button" else normal
        image = image.convert("RGBA")
        image.putalpha(image.getchannel("A").point(lambda value: 255 if value >= 128 else 0))

        pack_source = RUNTIME_SOURCE / spec["pack"]
        pack_game = GAME_ROOT / spec["pack"]
        pack_source.mkdir(parents=True, exist_ok=True)
        source_image_path = pack_source / spec["image"]
        game_image_path = pack_game / spec["image"]
        image.save(source_image_path)
        game_image_path.write_bytes(source_image_path.read_bytes())
        image_meta(game_image_path)

        width, height = image.size
        sidecar = {
            "schemaVersion": 1,
            "id": spec["id"],
            "state": spec["state"],
            "group": spec["group"],
            "image": spec["image"],
            "width": width,
            "height": height,
            "insets": spec["insets"],
            "stretch": [spec["insets"][0], spec["insets"][1], width - spec["insets"][2], height - spec["insets"][3]],
            "content": [spec["insets"][0], spec["insets"][1], width - spec["insets"][2], height - spec["insets"][3]],
            "padding": [0, 0, 0, 0],
            "textureFilter": "nearest",
            "transparent": True,
        }
        sidecar_name = Path(spec["image"]).stem + ".nine-patch.json"
        write_json(pack_source / sidecar_name, sidecar)
        game_sidecar_path = pack_game / sidecar_name
        game_sidecar_path.write_bytes((pack_source / sidecar_name).read_bytes())
        json_meta(game_sidecar_path)

        alphas = {pixel[3] for pixel in image.get_flattened_data()}
        if alphas != {0, 255}:
            raise ValueError(spec["id"] + " alpha is not binary")
        if any(value < 0 or value % 2 for value in spec["insets"]):
            raise ValueError(spec["id"] + " insets must be non-negative even values")
        left, top, right, bottom = spec["insets"]
        if left + right >= width or top + bottom >= height:
            raise ValueError(spec["id"] + " insets consume the image")
        base_corners = corner_bytes(image, spec["insets"])
        for target_width, target_height in [(width, height), (max(width, 540), max(height, 192)), (max(width, 720), max(height, 288))]:
            if target_width <= left + right or target_height <= top + bottom:
                continue
            if corner_bytes(nine_slice(image, target_width, target_height, spec["insets"]), spec["insets"]) != base_corners:
                raise ValueError(spec["id"] + " corner distortion at " + str((target_width, target_height)))

        runtime_records.append({
            **spec,
            "width": width,
            "height": height,
            "sourceSha256": sha256(source_path),
            "runtimeSha256": sha256(game_image_path),
            "runtimePath": game_image_path.relative_to(ROOT).as_posix(),
            "sidecarPath": game_sidecar_path.relative_to(ROOT).as_posix(),
        })

    lines = [
        "/** Generated from assets-source/furnace-fire/ui/user-provided-20261214/manifest.json. */",
        "export const UI_USER_PILOT_RESOURCE_PATHS = Object.freeze({",
    ]
    for spec in SPECS:
        stem = Path(spec["image"]).stem
        lines.append(f'  "{spec["id"]}": "v0.5/ui/user-pilot/{spec["pack"]}/{stem}",')
    lines.extend(["} as const);", "", "export const UI_USER_PILOT_IDS = Object.freeze(Object.keys(UI_USER_PILOT_RESOURCE_PATHS));", ""])
    TS_PATH.write_text("\n".join(lines), encoding="utf-8")
    ts_meta(TS_PATH)

    manifest = json.loads(ASSET_MANIFEST_PATH.read_text(encoding="utf-8"))
    new_paths = {record["runtimePath"].removeprefix("game/assets/") for record in runtime_records}
    new_paths.update(record["sidecarPath"].removeprefix("game/assets/") for record in runtime_records)
    manifest["files"] = [entry for entry in manifest["files"] if entry["path"] not in new_paths]
    for record in runtime_records:
        for key in ["runtimePath", "sidecarPath"]:
            path = ROOT / record[key]
            manifest["files"].append({
                "path": record[key].removeprefix("game/assets/"),
                "bytes": path.stat().st_size,
                "sha256": sha256(path),
                "sourceSha256": record["sourceSha256"],
            })
    manifest["fileCount"] = len(manifest["files"])
    manifest["totalBytes"] = sum(entry["bytes"] for entry in manifest["files"])
    write_json(ASSET_MANIFEST_PATH, manifest)

    original_files = []
    for pack in ["homepage-v3", "order-original"]:
        for path in sorted((SOURCE_ROOT / pack).rglob("*")):
            if not path.is_file():
                continue
            relative = path.relative_to(SOURCE_ROOT / pack)
            if len(relative.parts) > 2 and relative.parts[0] in {"assets", "code"}:
                continue
            original_files.append({
                "path": path.relative_to(ROOT).as_posix(),
                "bytes": path.stat().st_size,
                "sha256": sha256(path),
            })
    write_json(SOURCE_MANIFEST_PATH, {
        "schemaVersion": 1,
        "created": "2026-12-14",
        "source": "用户提供",
        "packs": {
            "homepage-v3": "C:/Users/yzywq/Downloads/首页大页/luhuo_pixel_ui_pack_v3",
            "order-original": "C:/Users/yzywq/Downloads/订单小页/luhuo_pixel_ui_pack",
        },
        "originalFiles": original_files,
        "runtimeAssets": runtime_records,
        "notes": [
            "首页 v3 使用原始 PNG；按压与禁用状态为确定性派生。",
            "订单原版从 trimmed PNG 的可见 alpha 区域裁切，最近邻归一化为 68×15 / 104×38 逻辑像素后 4 倍放大；原始 PNG 不变。",
            "归档复制时产生的 assets/assets 与 code/code 重复副本未删除，列为清理候选。",
        ],
    })
    print(json.dumps({"ok": True, "assets": len(runtime_records), "gameRoot": str(GAME_ROOT), "manifest": str(SOURCE_MANIFEST_PATH)}, ensure_ascii=False))


if __name__ == "__main__":
    main()
