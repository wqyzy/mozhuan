#!/usr/bin/env python3
"""2026-12-17 新增五彩流光球、五彩流光挡板与回响（粉）挡板素材。

产出：
1. 球皮：formal/b17/ball-prism-{32,64,128}.png（逻辑 64×64，放大 2 倍）。
2. 挡板皮肤帧：A03 新增 frame_06_五彩流光.png、frame_07_回响.png，并重建 2048×128 精灵表。
3. 挡板图标：formal/b18/paddle-prism-*、paddle-echo-*（战斗帧同源旋转图标）。
4. 同步 v05/asset-manifest.json 与新增 .meta。

用法：python scripts/add-round12-skins.py
"""
from __future__ import annotations

import colorsys
import hashlib
import importlib.util
import json
import math
import uuid
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
V05 = ROOT / "game/assets/v05"

_spec = importlib.util.spec_from_file_location("generate_paddle_frames", ROOT / "scripts/generate-paddle-frames.py")
gpf = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(gpf)

A03_FILES = [
    "frame_00_余火纹.png",
    "frame_01_流金.png",
    "frame_02_不熄炉心.png",
    "frame_03_听火.png",
    "frame_04_玄铁.png",
    "frame_05_余火纹挡板.png",
    "frame_06_五彩流光.png",
    "frame_07_回响.png",
]
A03_LABELS = ["余火纹", "流金", "不熄炉心", "听火", "玄铁", "余火纹挡板", "五彩流光", "回响"]
A03_SEEDS = [20261205, 20262214, 20263223, 20264232, 20265241, 20266250, 20267259, 20268268]


def hue_rgba(h: float, s: float, v: float, a: int = 255) -> tuple[int, int, int, int]:
    r, g, b = colorsys.hsv_to_rgb(((h % 1) + 1) % 1, max(0.0, min(1.0, s)), max(0.0, min(1.0, v)))
    return (int(round(r * 255)), int(round(g * 255)), int(round(b * 255)), a)


def mix_rgba(a: tuple[int, int, int, int], b: tuple[int, int, int, int], t: float) -> tuple[int, int, int, int]:
    return (
        int(round(a[0] + (b[0] - a[0]) * t)),
        int(round(a[1] + (b[1] - a[1]) * t)),
        int(round(a[2] + (b[2] - a[2]) * t)),
        int(round(a[3] + (b[3] - a[3]) * t)),
    )


def write_meta(path: Path) -> None:
    meta_path = path.with_suffix(path.suffix + ".meta")
    if meta_path.exists():
        return
    uuid_value = str(uuid.uuid5(uuid.NAMESPACE_URL, "furnace-fire/" + path.relative_to(ROOT).as_posix()))
    texture_uuid = uuid_value + "@6c48a"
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
            "hasAlpha": True,
            "redirect": texture_uuid,
        },
    }
    meta_path.write_text(json.dumps(meta, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


# ---------------------------------------------------------------------------
# 五彩流光球
# ---------------------------------------------------------------------------
BALL_SIZE = 64
BALL_SCALE = 2
BALL_R = 27.5
CX = CY = (BALL_SIZE - 1) / 2.0
OUTLINE_BALL = (12, 20, 22, 255)
OUTLINE_DEEP = (7, 15, 18, 255)


def render_prism_ball() -> Image.Image:
    logical = Image.new("RGBA", (BALL_SIZE, BALL_SIZE), (0, 0, 0, 0))
    pixels = logical.load()
    for y in range(BALL_SIZE):
        for x in range(BALL_SIZE):
            lx, ly = x + 0.5 - CX, y + 0.5 - CY
            d = math.hypot(lx, ly) / BALL_R
            if d > 1.0:
                continue
            dx, dy = lx / BALL_R, ly / BALL_R
            if d > 0.925:
                pixels[x, y] = OUTLINE_BALL if d <= 0.995 else OUTLINE_DEEP
                continue
            # 斜向流动的彩虹色带（色相沿对角线推进，并带轻微波浪）
            hue = (0.015 + ((x + y * 1.12) / (BALL_SIZE * 2.02)) + 0.045 * math.sin((x - y) * 0.34)) % 1.0
            # 像素色阶化：按 18 段取整，形成手绘色带
            hue = round(hue * 18) / 18
            light = 0.56 - 0.44 * dx - 0.52 * dy
            checker = 0.035 if (x + y) % 2 == 0 else -0.035
            v = max(0.34, min(1.0, 0.46 + (light + checker) * 0.72))
            s = 0.72
            color = hue_rgba(hue, s, v)
            # 三条斜向流光高光带
            band = (x * 0.82 + y * 0.55 + 6.0 * math.sin(y * 0.30)) % 17.0
            if band < 2.0:
                color = mix_rgba(color, (255, 255, 255, 255), 0.62)
            elif band < 3.4:
                color = mix_rgba(color, (255, 255, 255, 255), 0.28)
            # 中心亮珠
            if d <= 0.20:
                color = mix_rgba(color, (255, 248, 255, 255), 0.55 if d > 0.11 else 0.78)
            if d >= 0.10 and d <= 0.16:
                color = hue_rgba((hue + 0.5) % 1, 0.35, 1.0)
            # 右下反光
            if 0.72 <= d <= 0.88 and dx > 0.28 and dy > 0.28 and (dx + dy) > 0.95:
                color = mix_rgba(color, (255, 255, 255, 255), 0.34)
            # 左上高光弧 + 高光点
            if dx + dy < -0.55 and abs(d - 0.62) <= 0.085:
                color = (255, 252, 255, 255)
            if abs(dx + 0.42) <= 0.075 and abs(dy + 0.48) <= 0.075:
                color = (255, 255, 255, 255)
            # 两颗四角星屑
            for sx, sy in ((0.46, -0.46), (-0.52, 0.36), (0.24, 0.56)):
                if abs(dx - sx) <= 0.055 and abs(dy - sy) <= 0.055:
                    color = (255, 255, 255, 255)
            pixels[x, y] = color
    return logical.resize((BALL_SIZE * BALL_SCALE, BALL_SIZE * BALL_SCALE), Image.Resampling.NEAREST)


# ---------------------------------------------------------------------------
# 五彩流光挡板 / 回响（粉）挡板
# ---------------------------------------------------------------------------
def make_prism_paddle() -> gpf.Canvas:
    c = gpf.Canvas()
    base_rows = [gpf.OUTLINE] + [(255, 248, 255, 255)] * 13 + [gpf.OUTLINE_DEEP]
    gpf.draw_bar(
        c,
        base_rows,
        cap_light=(255, 238, 250, 255),
        cap_mid=(232, 160, 232, 255),
        cap_dark=(126, 72, 168, 255),
        rivet_hi=(255, 255, 255, 255),
        rivet_lo=(140, 110, 220, 255),
    )
    # 杆身内部按 x 方向铺虹彩渐变，保留两端铁箍与中央炉心窗
    shade = [0.0, 1.0, 0.98, 0.92, 0.86, 0.82, 0.78, 0.74, 0.70, 0.66, 0.62, 0.58, 0.54, 0.50]
    for x in range(gpf.BAR_X0 + 6, gpf.BAR_X1 - 5):
        if 53 <= x <= 74:
            continue
        hue = (0.012 + (x - gpf.BAR_X0 - 6) / (gpf.BAR_X1 - gpf.BAR_X0 - 12) * 0.86) % 1.0
        for y in range(gpf.BAR_Y0 + 1, gpf.BAR_Y1):
            row = y - gpf.BAR_Y0
            v = shade[row]
            s = 0.72 if row >= 3 else 0.34
            c.put(x, y, hue_rgba(hue, s, v))
    # 斜向流光高光带
    for x in range(gpf.BAR_X0 + 8, gpf.BAR_X1 - 7):
        if 53 <= x <= 74:
            continue
        phase = (x - gpf.BAR_X0) % 14
        if phase < 2:
            hue = (0.012 + (x - gpf.BAR_X0 - 6) / (gpf.BAR_X1 - gpf.BAR_X0 - 12) * 0.86) % 1.0
            for row in range(2, 6):
                y = gpf.BAR_Y0 + row
                c.put(x, y, mix_rgba(hue_rgba(hue, 0.5, 0.9), (255, 255, 255, 255), 0.62))
    # 补回铆钉
    for x in (33, 45, 83, 95):
        c.put(x, gpf.BAR_Y0 + 4, (255, 255, 255, 255))
        c.put(x + 1, gpf.BAR_Y0 + 4, (255, 255, 255, 255))
        c.put(x, gpf.BAR_Y0 + 5, (140, 110, 220, 255))
        c.put(x + 1, gpf.BAR_Y0 + 5, (140, 110, 220, 255))
    gpf.draw_side_vents(c, (255, 214, 240, 255), (255, 255, 255, 255), bright=True)
    gpf.draw_medallion(
        c,
        gpf.FLAME_BIG,
        (255, 236, 190, 255),
        (255, 255, 255, 255),
        (186, 240, 255, 255),
        rim_hi=(255, 255, 255, 255),
        rim_mid=(232, 170, 240, 255),
        rim_lo=(150, 96, 190, 255),
        bright=True,
    )
    gpf.draw_window(c, gpf.FLAME_BIG, (255, 246, 210, 255), (255, 255, 255, 255), (168, 240, 255, 255))
    # 彩色星屑
    for px, py, color in ((28, 19, (255, 236, 180, 255)), (64, 17, (255, 255, 255, 255)), (102, 20, (186, 240, 255, 255)), (118, 42, (255, 170, 224, 255))):
        c.put(px, py, color)
        if py + 1 < gpf.H:
            c.put(px, py + 1, mix_rgba(color, (13, 26, 30, 255), 0.35))
    return c


ECHO_ROWS = [
    gpf.OUTLINE,
    (255, 236, 240, 255),
    (255, 208, 218, 255),
    (255, 178, 196, 255),
    (248, 148, 172, 255),
    (232, 112, 144, 255),
    (204, 82, 116, 255),
    (176, 62, 96, 255),
    (148, 48, 80, 255),
    (126, 38, 68, 255),
    (108, 30, 58, 255),
    (94, 24, 50, 255),
    (82, 20, 44, 255),
    gpf.OUTLINE,
    gpf.OUTLINE_DEEP,
]


def make_echo_paddle() -> gpf.Canvas:
    pale = (255, 236, 244, 255)
    rose = (255, 196, 212, 255)
    mid = (204, 82, 116, 255)
    c = gpf.base_frame(
        ECHO_ROWS,
        ((255, 224, 230, 255), (232, 136, 160, 255), (132, 42, 78, 255)),
        gpf.FLAME_BIG,
        ((255, 150, 176, 255), (255, 214, 224, 255), (255, 248, 244, 255)),
        ((255, 143, 160, 255), (255, 220, 228, 255)),
        vent_bright=True,
        medallion_bright=True,
    )
    # 回响声纹：左右各一枚声纹珠 + 横向波纹刻线
    for cx in (34, 94):
        for dx, dy in ((-3, 0), (-2, -2), (0, -3), (2, -2), (3, 0), (2, 2), (0, 3), (-2, 2)):
            c.put(cx + dx, gpf.BAR_Y0 + 6 + dy, pale)
        for dx, dy in ((-1, 0), (1, 0), (0, -1), (0, 1)):
            c.put(cx + dx, gpf.BAR_Y0 + 6 + dy, mid)
    for x0, x1, y in ((23, 30, gpf.BAR_Y0 + 4), (23, 28, gpf.BAR_Y0 + 9), (98, 105, gpf.BAR_Y0 + 4), (100, 105, gpf.BAR_Y0 + 9)):
        c.hline(x0, x1, y, rose)
    # 粉色星屑
    for px, py, color in ((30, 19, (255, 236, 244, 255)), (64, 17, (255, 255, 255, 255)), (99, 20, (255, 196, 212, 255))):
        c.put(px, py, color)
    return c


def build_a03(prism: gpf.Canvas, echo: gpf.Canvas) -> list[Path]:
    frames_dir = V05 / "core/A03/frames"
    images: list[Image.Image] = []
    for index, name in enumerate(A03_FILES):
        path = frames_dir / name
        if index == 6:
            prism.to_image().save(path)
            write_meta(path)
        elif index == 7:
            echo.to_image().save(path)
            write_meta(path)
        images.append(Image.open(path).convert("RGBA"))
    sheet = Image.new("RGBA", (256 * len(images), 128), (0, 0, 0, 0))
    for index, image in enumerate(images):
        sheet.paste(image, (index * 256, 0))
    sheet_path = V05 / "core/A03/sprite-sheet.png"
    sheet.save(sheet_path)
    frames_json = V05 / "core/A03/frames.json"
    data = json.loads(frames_json.read_text(encoding="utf-8"))
    data["name"] = "老火钳皮肤×8"
    data["columns"] = len(A03_FILES)
    data["frameCount"] = len(A03_FILES)
    data["variants"] = [
        {
            "index": index,
            "label": A03_LABELS[index],
            "durationMs": 0,
            "file": "A03/frames/" + filename,
            "rect": [index * 256, 0, 256, 128],
            "seed": A03_SEEDS[index],
        }
        for index, filename in enumerate(A03_FILES)
    ]
    frames_json.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return [
        frames_dir / A03_FILES[6],
        frames_dir / A03_FILES[7],
        sheet_path,
        frames_json,
    ]


def save_ball() -> list[Path]:
    b17 = V05 / "formal/b17"
    image = render_prism_ball()
    written: list[Path] = []
    for size in (32, 64, 128):
        path = b17 / f"ball-prism-{size}.png"
        out = image.resize((size, size), Image.Resampling.NEAREST) if size != 128 else image
        out.save(path, optimize=True)
        write_meta(path)
        written.append(path)
    return written


def save_paddle_icons(prism: gpf.Canvas, echo: gpf.Canvas) -> list[Path]:
    game_dir = V05 / "formal/b18"
    written: list[Path] = []
    for slug, canvas in (("paddle-prism", prism), ("paddle-echo", echo)):
        icon = gpf.render_item_icon(canvas)
        for size in (32, 64, 128):
            path = game_dir / f"{slug}-{size}.png"
            out = icon.resize((size, size), Image.Resampling.NEAREST) if size != 128 else icon
            out.save(path, optimize=True)
            write_meta(path)
            written.append(path)
    return written


def update_manifest(paths: list[Path]) -> None:
    manifest_path = V05 / "asset-manifest.json"
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    entries = {entry["path"]: entry for entry in manifest["files"]}
    for path in paths:
        rel = path.relative_to(V05).as_posix()
        data = path.read_bytes()
        digest = hashlib.sha256(data).hexdigest()
        if rel in entries:
            entries[rel]["bytes"] = len(data)
            entries[rel]["sha256"] = digest
            entries[rel]["sourceSha256"] = digest
        else:
            entry = {"path": rel, "bytes": len(data), "sha256": digest, "sourceSha256": digest}
            manifest["files"].append(entry)
            entries[rel] = entry
    manifest["fileCount"] = len(manifest["files"])
    manifest["totalBytes"] = sum(entry["bytes"] for entry in manifest["files"])
    manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({"ok": True, "files": [p.relative_to(ROOT).as_posix() for p in paths], "manifestFiles": manifest["fileCount"]}, ensure_ascii=False))


def main() -> None:
    prism = make_prism_paddle()
    echo = make_echo_paddle()
    written: list[Path] = []
    written.extend(save_ball())
    written.extend(build_a03(prism, echo))
    written.extend(save_paddle_icons(prism, echo))
    update_manifest(written)


if __name__ == "__main__":
    main()
