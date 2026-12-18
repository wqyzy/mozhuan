from __future__ import annotations

import argparse
import json
import math
import uuid
from collections import deque
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "assets-source/furnace-fire/assets/asset-batch-20261209/B04-batch-sheet.png"
OUT_SOURCE = ROOT / "assets-source/furnace-fire/assets/asset-batch-20261209/processed/b04"
OUT_GAME = ROOT / "game/assets/v05/formal/icons-b04"
FONT = ROOT / "game/assets/v05/fonts/NotoSansSC-Subset-Regular-cocos.ttf"

ICONS = [
    ("fire", "炉火"),
    ("coin", "炉钱"),
    ("settings", "设置"),
    ("codex", "图鉴"),
    ("furnace", "炉具"),
    ("share", "分享"),
    ("back", "返回"),
    ("calendar", "日历"),
    ("map", "场景地图"),
    ("chest", "宝箱"),
]

# coin / fire 是 P02 资源条专用图标：运行时按 GrayboxView.ts 的 P02_RESOURCE_ICON_BOUNDS
# 做可见高度归一（tests/p02-homepage-layout.test.mjs 锁定该比例），这里保持原文件不动。
KEEP_EXISTING = {"coin", "fire"}

# 切割与归一参数（2026-12-15 重处理）：
# - 每格只裁掉 1% 边，避免旧版 6% 边距把炉具手柄等贴格内容切掉；
# - 去背景后按 8 连通域清洗：去掉 <40px 的噪点，以及贴近裁剪边（<=44px）且最短边 <=12px 的
#   细长残留（邻格卡片边框线、图鉴右侧白边一类）；
# - 按 alpha 包围盒把最长边统一缩放到 96px，居中放进 128px 透明画布；
#   这样同一按钮尺寸下所有图标的可见大小一致、中心一致。
CELL_MARGIN_RATIO = 0.01
CANVAS_SIZE = 128
CONTENT_TARGET = 96
MIN_COMPONENT_AREA = 40
THIN_SIDE_LIMIT = 12
EDGE_BAND = 44


def color_distance(a: tuple[int, int, int], b: tuple[int, int, int]) -> float:
    return math.sqrt(sum((x - y) ** 2 for x, y in zip(a, b)))


def remove_background(image: Image.Image) -> Image.Image:
    rgba = image.convert("RGBA")
    width, height = rgba.size
    pixels = rgba.load()
    corners = [
        pixels[2, 2], pixels[width - 3, 2], pixels[2, height - 3], pixels[width - 3, height - 3]
    ]
    bg = tuple(sum(c[i] for c in corners) // 4 for i in range(3))
    visited = bytearray(width * height)
    queue: deque[tuple[int, int]] = deque()

    def enqueue(x: int, y: int) -> None:
        if x < 0 or y < 0 or x >= width or y >= height:
            return
        idx = y * width + x
        if visited[idx]:
            return
        r, g, b, a = pixels[x, y]
        if a > 0 and color_distance((r, g, b), bg) <= 62:
            visited[idx] = 1
            queue.append((x, y))

    for x in range(width):
        enqueue(x, 0)
        enqueue(x, height - 1)
    for y in range(height):
        enqueue(0, y)
        enqueue(width - 1, y)

    while queue:
        x, y = queue.popleft()
        pixels[x, y] = (0, 0, 0, 0)
        enqueue(x - 1, y)
        enqueue(x + 1, y)
        enqueue(x, y - 1)
        enqueue(x, y + 1)

    bbox = rgba.getbbox()
    if not bbox:
        raise RuntimeError("Background removal produced an empty image")
    return rgba.crop(bbox)


def clean_components(image: Image.Image) -> tuple[Image.Image, dict]:
    """去掉背景后残留的孤立噪点和贴边细条（邻格卡片边框线/白边）。"""
    rgba = image.convert("RGBA")
    width, height = rgba.size
    pixels = rgba.load()
    labels = [[-1] * width for _ in range(height)]
    components: list[dict] = []

    for start_y in range(height):
        for start_x in range(width):
            if pixels[start_x, start_y][3] == 0 or labels[start_y][start_x] != -1:
                continue
            cid = len(components)
            stack = [(start_x, start_y)]
            labels[start_y][start_x] = cid
            points: list[tuple[int, int]] = []
            min_x = max_x = start_x
            min_y = max_y = start_y
            while stack:
                cx, cy = stack.pop()
                points.append((cx, cy))
                if cx < min_x:
                    min_x = cx
                if cx > max_x:
                    max_x = cx
                if cy < min_y:
                    min_y = cy
                if cy > max_y:
                    max_y = cy
                for dy in (-1, 0, 1):
                    ny = cy + dy
                    if ny < 0 or ny >= height:
                        continue
                    for dx in (-1, 0, 1):
                        if dx == 0 and dy == 0:
                            continue
                        nx = cx + dx
                        if nx < 0 or nx >= width:
                            continue
                        if pixels[nx, ny][3] == 0 or labels[ny][nx] != -1:
                            continue
                        labels[ny][nx] = cid
                        stack.append((nx, ny))
            components.append({
                "points": points,
                "area": len(points),
                "bbox": (min_x, min_y, max_x + 1, max_y + 1),
            })

    cleaned = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    out = cleaned.load()
    kept = dropped_small = dropped_edge = 0
    for comp in components:
        min_x, min_y, max_x, max_y = comp["bbox"]
        box_w = max_x - min_x
        box_h = max_y - min_y
        if comp["area"] < MIN_COMPONENT_AREA:
            dropped_small += 1
            continue
        near_edge = (
            min_x <= EDGE_BAND
            or min_y <= EDGE_BAND
            or width - max_x <= EDGE_BAND
            or height - max_y <= EDGE_BAND
        )
        if min(box_w, box_h) <= THIN_SIDE_LIMIT and near_edge:
            dropped_edge += 1
            continue
        kept += 1
        for px, py in comp["points"]:
            out[px, py] = pixels[px, py]

    stats = {
        "components": len(components),
        "kept": kept,
        "droppedSmall": dropped_small,
        "droppedEdge": dropped_edge,
    }
    return cleaned, stats


def fit_icon(image: Image.Image, canvas_size: int = CANVAS_SIZE, content_target: int = CONTENT_TARGET) -> Image.Image:
    """把图标内容的最长边统一缩放到 content_target，并居中放进透明画布。"""
    bbox = image.getbbox()
    if not bbox:
        raise RuntimeError("Icon content is empty after cleaning")
    content = image.crop(bbox)
    width, height = content.size
    scale = content_target / max(width, height)
    new_width = max(1, round(width * scale))
    new_height = max(1, round(height * scale))
    resized = content.resize((new_width, new_height), Image.Resampling.NEAREST)
    canvas = Image.new("RGBA", (canvas_size, canvas_size), (0, 0, 0, 0))
    canvas.paste(resized, ((canvas_size - new_width) // 2, (canvas_size - new_height) // 2), resized)
    return canvas


def write_meta(path: Path) -> None:
    meta_path = path.with_suffix(path.suffix + ".meta")
    if meta_path.exists():
        # 保留现有 uuid，避免 Cocos 场景/预制体里的引用失效。
        return
    uuid_value = str(uuid.uuid4())
    texture_uuid = f"{uuid_value}@6c48a"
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


def process_icon(sheet: Image.Image, index: int) -> tuple[Image.Image, dict]:
    width, height = sheet.size
    cell_w, cell_h = width // 5, height // 2
    col, row = index % 5, index // 5
    margin_x = int(cell_w * CELL_MARGIN_RATIO)
    margin_y = int(cell_h * CELL_MARGIN_RATIO)
    left = col * cell_w + margin_x
    top = row * cell_h + margin_y
    right = (col + 1) * cell_w - margin_x
    bottom = (row + 1) * cell_h - margin_y
    raw = remove_background(sheet.crop((left, top, right, bottom)))
    cleaned, stats = clean_components(raw)
    content_bbox = cleaned.getbbox()
    if not content_bbox:
        raise RuntimeError("Icon content is empty after cleaning")
    content_size = (content_bbox[2] - content_bbox[0], content_bbox[3] - content_bbox[1])
    icon = fit_icon(cleaned)
    icon = icon.quantize(colors=96, method=Image.Quantize.FASTOCTREE).convert("RGBA")
    alpha_bbox = icon.getchannel("A").getbbox()
    stats.update({
        "rawSize": [raw.width, raw.height],
        "contentSize": [content_size[0], content_size[1]],
        "canvasAlphaBox": [alpha_bbox[0], alpha_bbox[1], alpha_bbox[2] - alpha_bbox[0], alpha_bbox[3] - alpha_bbox[1]],
    })
    return icon, stats


def label_font(size: int = 18) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    # 总览图上的中文标签用系统字体，避免子集字体缺字（例如“历”）。
    for candidate in (Path("C:/Windows/Fonts/msyh.ttc"), FONT):
        if candidate.exists():
            try:
                return ImageFont.truetype(str(candidate), size)
            except OSError:
                continue
    return ImageFont.load_default()


def build_contact_sheet(processed: list[tuple[str, str, Image.Image]], path: Path) -> None:
    contact = Image.new("RGB", (5 * 180, 2 * 220), "#F7E9CE")
    draw = ImageDraw.Draw(contact)
    font = label_font(18)
    for index, (slug, label, icon) in enumerate(processed):
        col, row = index % 5, index // 5
        x, y = col * 180, row * 220
        draw.rounded_rectangle((x + 8, y + 8, x + 172, y + 190), radius=14, fill="#FFF7E8", outline="#D8B97E", width=2)
        thumb = icon.resize((128, 128), Image.Resampling.NEAREST)
        contact.paste(thumb, (x + 26, y + 28), thumb)
        draw.text((x + 50, y + 196), label, font=font, fill="#2D2119")
    contact.save(path, optimize=True)


def build_button_preview(processed: list[tuple[str, str, Image.Image]], path: Path) -> None:
    """模拟按钮上的 48px 显示效果（md 按钮图标档位），便于检查等大与居中。"""
    cell = 120
    preview = Image.new("RGB", (cell * len(processed), cell), "#F2E2C4")
    draw = ImageDraw.Draw(preview)
    for index, (slug, label, icon) in enumerate(processed):
        x = index * cell
        draw.rounded_rectangle((x + 10, 20, x + cell - 10, cell - 20), radius=12, fill="#E7D2A8", outline="#7A5A3A", width=2)
        draw.line((x + 18, cell // 2, x + cell - 18, cell // 2), fill="#C9AE7E", width=1)
        draw.line((x + cell // 2, 28, x + cell // 2, cell - 28), fill="#C9AE7E", width=1)
        thumb = icon.resize((48, 48), Image.Resampling.LANCZOS)
        preview.paste(thumb, (x + (cell - 48) // 2, (cell - 48) // 2), thumb)
    preview.save(path, optimize=True)


def main() -> None:
    parser = argparse.ArgumentParser(description="Process B04 icon batch sheet into 32/64/128px icons")
    parser.add_argument(
        "--out-dir",
        type=Path,
        default=None,
        help="preview only: write processed 128px icons, contact sheet and button preview to this folder; project assets are not touched",
    )
    args = parser.parse_args()

    sheet = Image.open(SOURCE).convert("RGB")
    records = []
    processed: list[tuple[str, str, Image.Image]] = []
    stats_by_slug: dict[str, dict] = {}

    if args.out_dir is not None:
        args.out_dir.mkdir(parents=True, exist_ok=True)
        for index, (slug, label) in enumerate(ICONS):
            icon, stats = process_icon(sheet, index)
            processed.append((slug, label, icon))
            stats_by_slug[slug] = stats
            icon.save(args.out_dir / f"icon-{slug}-128.png", optimize=True)
        build_contact_sheet(processed, args.out_dir / "contact-sheet.png")
        build_button_preview(processed, args.out_dir / "button-preview-48.png")
        print(json.dumps({"ok": True, "preview": str(args.out_dir), "stats": stats_by_slug}, ensure_ascii=False, indent=2))
        return

    OUT_SOURCE.mkdir(parents=True, exist_ok=True)
    OUT_GAME.mkdir(parents=True, exist_ok=True)

    for index, (slug, label) in enumerate(ICONS):
        existing = [OUT_SOURCE / f"icon-{slug}-{size}.png" for size in (32, 64, 128)]
        existing += [OUT_GAME / f"icon-{slug}-{size}.png" for size in (32, 64, 128)]
        keep_existing = slug in KEEP_EXISTING and all(p.exists() for p in existing)
        if keep_existing:
            icon = Image.open(OUT_SOURCE / f"icon-{slug}-128.png").convert("RGBA")
            stats_by_slug[slug] = {"keptExisting": True}
        else:
            icon, stats = process_icon(sheet, index)
            stats_by_slug[slug] = stats
            for size in (32, 64, 128):
                output = icon if size == 128 else icon.resize((size, size), Image.Resampling.NEAREST)
                name = f"icon-{slug}-{size}.png"
                source_path = OUT_SOURCE / name
                game_path = OUT_GAME / name
                output.save(source_path, optimize=True)
                output.save(game_path, optimize=True)
                write_meta(game_path)
        processed.append((slug, label, icon))

        for size in (32, 64, 128):
            source_path = OUT_SOURCE / f"icon-{slug}-{size}.png"
            game_path = OUT_GAME / f"icon-{slug}-{size}.png"
            records.append({
                "id": f"v05.ui.icon.{slug}",
                "label": label,
                "size": size,
                "reprocessed": not keep_existing,
                "source": str(source_path.relative_to(ROOT)),
                "game": str(game_path.relative_to(ROOT)),
                "bytes": game_path.stat().st_size,
            })

    folder_meta = OUT_GAME / "icons-b04.meta"
    if not folder_meta.exists():
        folder_meta.write_text(json.dumps({
            "ver": "1.2.0",
            "importer": "directory",
            "imported": True,
            "uuid": str(uuid.uuid4()),
            "files": [],
            "subMetas": {},
            "userData": {},
        }, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    build_contact_sheet(processed, OUT_SOURCE / "contact-sheet.png")

    manifest = {
        "schemaVersion": 1,
        "batch": "B04",
        "source": str(SOURCE.relative_to(ROOT)),
        "styleId": "furnace-city-bright-pastoral-pixel",
        "sizes": [32, 64, 128],
        "paletteColors": 96,
        "canvasPx": CANVAS_SIZE,
        "contentTargetPx": CONTENT_TARGET,
        "cellMarginRatio": CELL_MARGIN_RATIO,
        "backgroundRemoval": "edge flood fill (4-neighbour, tolerance 62)",
        "cleaning": f"8-connected components; drop area<{MIN_COMPONENT_AREA}px; drop thin (short side<={THIN_SIDE_LIMIT}px) components within {EDGE_BAND}px of crop edge",
        "normalization": f"alpha bbox scaled to fit {CONTENT_TARGET}px on the longest side, centred on {CANVAS_SIZE}px canvas",
        "keptExisting": sorted(KEEP_EXISTING),
        "files": records,
    }
    (OUT_SOURCE / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({"ok": True, "icons": len(ICONS), "files": len(records), "gameDir": str(OUT_GAME), "stats": stats_by_slug}, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
