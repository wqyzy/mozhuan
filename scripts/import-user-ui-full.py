from __future__ import annotations

import importlib.util
import json
from pathlib import Path

from PIL import Image, ImageEnhance, ImageOps

ROOT = Path(__file__).resolve().parents[1]
PILOT_SCRIPT = ROOT / "scripts/import-user-ui-pilot.py"
spec = importlib.util.spec_from_file_location("pilot_ui", PILOT_SCRIPT)
pilot = importlib.util.module_from_spec(spec)
assert spec.loader is not None
spec.loader.exec_module(pilot)

SOURCE_ROOT = ROOT / "assets-source/furnace-fire/ui/user-provided-20261214"
RUNTIME_SOURCE = SOURCE_ROOT / "full-runtime"
GAME_ROOT = ROOT / "game/assets/v05/ui/user-full"
TS_PATH = ROOT / "game/assets/scripts/data/ui-user-full-manifest.ts"
ASSET_MANIFEST_PATH = ROOT / "game/assets/v05/asset-manifest.json"
SOURCE_MANIFEST_PATH = SOURCE_ROOT / "full-manifest.json"


def secondary(image: Image.Image) -> Image.Image:
    muted = ImageEnhance.Color(image).enhance(0.55)
    muted = ImageEnhance.Brightness(muted).enhance(0.92)
    result = Image.blend(muted, Image.new("RGBA", image.size, (243, 230, 200, 255)), 0.08)
    result.putalpha(image.getchannel("A"))
    return result


def ticket_state(image: Image.Image, state: str) -> Image.Image:
    if state == "normal":
        return image
    if state == "selected":
        result = Image.blend(image, Image.new("RGBA", image.size, (255, 226, 163, 255)), 0.16)
        result.putalpha(image.getchannel("A"))
        return result
    if state == "locked":
        muted = ImageOps.grayscale(image.convert("RGB")).convert("RGBA")
        muted = ImageEnhance.Brightness(muted).enhance(1.05)
        result = Image.blend(muted, Image.new("RGBA", image.size, (196, 191, 174, 255)), 0.42)
        result.putalpha(image.getchannel("A"))
        return result
    raise ValueError(state)


def build_pack(pack: str) -> tuple[Image.Image, Image.Image]:
    if pack == "homepage-v3":
        button = Image.open(SOURCE_ROOT / "homepage-v3/assets/button_panel_v3.png").convert("RGBA")
        dialog = Image.open(SOURCE_ROOT / "homepage-v3/assets/dialog_box_v3.png").convert("RGBA")
        return button, dialog
    button = pilot.normalize_order_image(SOURCE_ROOT / "order-original/assets/button_panel_trimmed.png", (68, 15))
    dialog = pilot.normalize_order_image(SOURCE_ROOT / "order-original/assets/dialog_box_trimmed.png", (104, 38))
    return button, dialog


def main() -> None:
    GAME_ROOT.mkdir(parents=True, exist_ok=True)
    RUNTIME_SOURCE.mkdir(parents=True, exist_ok=True)
    records = []
    for pack in ["homepage-v3", "order-original"]:
        button, dialog = build_pack(pack)
        compact = dialog.resize((dialog.width // 2, dialog.height // 2), Image.Resampling.NEAREST)
        button_insets = [44, 40, 44, 40] if pack == "homepage-v3" else [24, 20, 24, 20]
        dialog_insets = [64, 64, 64, 64] if pack == "homepage-v3" else [40, 40, 40, 40]
        compact_insets = [value // 2 for value in dialog_insets]
        ticket_insets = [32, 24, 32, 24] if pack == "homepage-v3" else [20, 16, 20, 16]
        pack_source = RUNTIME_SOURCE / pack
        pack_game = GAME_ROOT / pack
        pack_source.mkdir(parents=True, exist_ok=True)
        pack_game.mkdir(parents=True, exist_ok=True)
        pilot.directory_meta(pack_game)

        def emit(asset_id: str, image: Image.Image, insets: list[int], group: str, state: str, source_rel: str) -> None:
            image = image.convert("RGBA")
            image.putalpha(image.getchannel("A").point(lambda value: 255 if value >= 128 else 0))
            variant = asset_id.split(".")[-1] if state == "normal" else asset_id.split(".")[-2]
            if group == "ticket":
                filename = "ticket-" + state + ".png"
            elif group == "plaque":
                filename = "plaque-normal.png"
            else:
                filename = group + "-" + variant + "-" + state + ".png"
            source_image = pack_source / filename
            game_image = pack_game / filename
            image.save(source_image)
            game_image.write_bytes(source_image.read_bytes())
            pilot.image_meta(game_image)
            width, height = image.size
            sidecar = {
                "schemaVersion": 1,
                "id": asset_id,
                "state": state,
                "group": group,
                "image": filename,
                "width": width,
                "height": height,
                "insets": insets,
                "stretch": [insets[0], insets[1], width - insets[2], height - insets[3]],
                "content": [insets[0], insets[1], width - insets[2], height - insets[3]],
                "padding": [0, 0, 0, 0],
                "textureFilter": "nearest",
                "transparent": True,
            }
            sidecar_name = Path(filename).stem + ".nine-patch.json"
            pilot.write_json(pack_source / sidecar_name, sidecar)
            game_sidecar = pack_game / sidecar_name
            game_sidecar.write_bytes((pack_source / sidecar_name).read_bytes())
            pilot.json_meta(game_sidecar)
            alphas = {pixel[3] for pixel in image.get_flattened_data()}
            if alphas != {0, 255}:
                raise ValueError(asset_id + " alpha is not binary")
            left, top, right, bottom = insets
            if left + right >= width or top + bottom >= height:
                raise ValueError(asset_id + " insets consume image")
            corners = pilot.corner_bytes(image, insets)
            for tw, th in [(width, height), (max(width, 540), max(height, 192)), (max(width, 720), max(height, 288))]:
                if tw <= left + right or th <= top + bottom:
                    continue
                if pilot.corner_bytes(pilot.nine_slice(image, tw, th, insets), insets) != corners:
                    raise ValueError(asset_id + " corner distortion")
            records.append({
                "id": asset_id,
                "pack": pack,
                "image": filename,
                "width": width,
                "height": height,
                "insets": insets,
                "group": group,
                "state": state,
                "source": source_rel,
                "sourceSha256": pilot.sha256(SOURCE_ROOT / source_rel),
                "runtimeSha256": pilot.sha256(game_image),
                "runtimePath": game_image.relative_to(ROOT).as_posix(),
                "sidecarPath": game_sidecar.relative_to(ROOT).as_posix(),
            })

        for variant, base in [("primary", button), ("secondary", secondary(button))]:
            for state in ["normal", "pressed", "disabled"]:
                image = pilot.button_state(base, state)
                image.putalpha(base.getchannel("A"))
                asset_id = f"v05.ui.user.{pack}.button.{variant}" + ("" if state == "normal" else "." + state)
                emit(asset_id, image, button_insets, "button", state, f"{pack}/assets/" + ("button_panel_v3.png" if pack == "homepage-v3" else "button_panel_trimmed.png"))
        emit(f"v05.ui.user.{pack}.panel.dialog", dialog, dialog_insets, "panel", "normal", f"{pack}/assets/" + ("dialog_box_v3.png" if pack == "homepage-v3" else "dialog_box_trimmed.png"))
        emit(f"v05.ui.user.{pack}.panel.compact", compact, compact_insets, "panel", "normal", f"{pack}/assets/" + ("dialog_box_v3.png" if pack == "homepage-v3" else "dialog_box_trimmed.png"))
        for state in ["normal", "selected", "locked"]:
            emit(f"v05.ui.user.{pack}.ticket.{state}", ticket_state(compact, state), ticket_insets, "ticket", state, f"{pack}/assets/" + ("dialog_box_v3.png" if pack == "homepage-v3" else "dialog_box_trimmed.png"))
        emit(f"v05.ui.user.{pack}.plaque", button, button_insets, "plaque", "normal", f"{pack}/assets/" + ("button_panel_v3.png" if pack == "homepage-v3" else "button_panel_trimmed.png"))

    lines = ["/** Generated from assets-source/furnace-fire/ui/user-provided-20261214/full-manifest.json. */", "export const UI_USER_FULL_RESOURCE_PATHS = Object.freeze({"]
    for record in records:
        stem = Path(record["image"]).stem
        lines.append(f'  "{record["id"]}": "v0.5/ui/user-full/{record["pack"]}/{stem}",')
    lines.extend(["} as const);", "", "export const UI_USER_FULL_IDS = Object.freeze(Object.keys(UI_USER_FULL_RESOURCE_PATHS));", ""])
    TS_PATH.write_text("\n".join(lines), encoding="utf-8")
    pilot.ts_meta(TS_PATH)

    manifest = json.loads(ASSET_MANIFEST_PATH.read_text(encoding="utf-8"))
    new_paths = {record["runtimePath"].removeprefix("game/assets/") for record in records}
    new_paths.update(record["sidecarPath"].removeprefix("game/assets/") for record in records)
    manifest["files"] = [entry for entry in manifest["files"] if entry["path"] not in new_paths]
    for record in records:
        for key in ["runtimePath", "sidecarPath"]:
            file = ROOT / record[key]
            manifest["files"].append({
                "path": record[key].removeprefix("game/assets/"),
                "bytes": file.stat().st_size,
                "sha256": pilot.sha256(file),
                "sourceSha256": record["sourceSha256"],
            })
    manifest["fileCount"] = len(manifest["files"])
    manifest["totalBytes"] = sum(entry["bytes"] for entry in manifest["files"])
    pilot.write_json(ASSET_MANIFEST_PATH, manifest)
    pilot.write_json(SOURCE_MANIFEST_PATH, {
        "schemaVersion": 1,
        "created": "2026-12-14",
        "source": "用户提供",
        "packs": {
            "homepage-v3": "C:/Users/yzywq/Downloads/首页大页/luhuo_pixel_ui_pack_v3",
            "order-original": "C:/Users/yzywq/Downloads/订单小页/luhuo_pixel_ui_pack",
        },
        "runtimeAssets": records,
        "notes": [
            "主/次按钮正常态来自用户素材；按压、禁用、次按钮与票券状态为确定性派生。",
            "订单小页延续两页试接入的可见区裁切与最近邻像素归一化。",
            "紧凑面板为对话框母版 50% 最近邻缩放，票券与木匾从对应母版派生。",
        ],
    })
    print(json.dumps({"ok": True, "assets": len(records), "gameRoot": str(GAME_ROOT), "manifest": str(SOURCE_MANIFEST_PATH)}, ensure_ascii=False))


if __name__ == "__main__":
    main()
