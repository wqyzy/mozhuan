from __future__ import annotations

import argparse
import hashlib
import json
import math
import uuid
from collections import Counter, deque
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "assets-source/furnace-fire/assets/asset-batch-20261209/B11-batch-sheet.png"
OUT_SOURCE = ROOT / "assets-source/furnace-fire/assets/asset-batch-20261209/processed/b11"
OUT_GAME = ROOT / "game/assets/v05/formal/b11"
FONT = ROOT / "game/assets/v05/fonts/NotoSansSC-Subset-Regular-cocos.ttf"

# 2026-12-15 重处理：B11 样张是 5x2 的圆角卡片（浅橙边框 + 暖纸色卡面）。
# 旧脚本按格 16% 边距裁剪、四角平均去背景（容差 42）且直接保留裁切尺寸：
# 卡片素材输出为 128x227~241 非方形画布（在 48px 按钮图标位会被压扁），
# 落物/道具素材保留 112px 高度且带白/米色纸边与边框碎片，尺寸与中心不统一。
# 新做法：取卡片边框线以内 3px 的内缘矩形（由像素扫描得到），样张主色作纸色，
# 边缘漫水去背景（容差 48），8 连通域清洗圆角角块/噪点/细长残留，
# 再按 alpha 包围盒把最长边统一缩放到 96px 居中到 128px 方形画布（输出 32/64/128）。
# B11 的白色高光（黑球/火球/球体上的亮点）与纸色接近，不做空洞透明化，避免把高光挖掉。
CARD_COLUMNS = [(43, 479), (530, 969), (1022, 1469), (1521, 1960), (2013, 2448)]
CARD_ROWS = [(60, 805), (854, 1635)]

# (id, slug, label, shape, fallback, sourceCell, derivation, suggestedIntegration, knownGap)
ASSETS = [
    ("v05.card.tiantan", "card-coal", "添炭卡", "wide", "card_tiantan", 1, "B11 cell 1 visible object", "改炉卡选择/订单构筑页", "可见焦炭与添炭动作，校准为添炭卡。"),
    ("v05.card.huanshui", "card-water", "换水卡", "wide", "card_huanshui", 2, "B11 cell 2 visible object", "改炉卡选择/订单构筑页", "可见循环水纹，校准为换水卡。"),
    ("v05.card.fenglu", "card-seal", "封炉卡", "wide", "card_fenglu", 3, "B11 cell 3 visible object", "改炉卡选择/订单构筑页", "可见炉门，校准为封炉卡。"),
    ("v05.card.qingbangshou", "card-helper", "请帮手卡", "wide", "card_qingbangshou", 4, "B11 cell 4 visible object", "改炉卡选择/订单构筑页", "可见人物盾牌，校准为请帮手卡。"),
    ("v05.drop.multi", "drop-multiball", "多球落物组", "square", "drop_spark", 5, "B11 cell 5 visible object", "战斗落物生成/图鉴说明", "整组保留多球语义；不把组内小球误当独立掉落。"),
    ("v05.drop.slow", "drop-delay", "缓时落物（钟形样张）", "square", "drop_water", 6, "B11 cell 6 visible object", "战斗缓时落物", "样张为钟与火球，未见时钟；按可见对象记录，语义仍需补材确认。"),
    ("v05.drop.shield", "drop-shield", "护盾落物", "square", "drop_tongs", 7, "B11 cell 7 visible object", "战斗护盾落物", "可见球体防护罩，校准为护盾落物。"),
    ("v05.drop.wide", "drop-wide", "宽板落物（木箱样张）", "square", "drop_charcoal", 8, "B11 cell 8 visible object", "战斗宽板落物", "样张为木箱，不是宽挡板；禁止把木箱冒充宽板，接入前需补材。"),
    ("v05.item.ember.group", "item-ember-group", "余火球道具组", "square", "ball_ember", 9, "B11 cell 9 visible object", "宝箱装备/道具组展示", "火球与环绕火星的完整组合。"),
    ("v05.item.ember.core", "item-ember-core", "余火球道具核心", "square", "ball_ember", 9, "B11 cell 9 visible object; largest connected component", "宝箱装备单件展示", "从第9格按最大连通对象拆出火球核心。"),
    ("v05.item.ember.sparks", "item-ember-sparks", "余火球环绕火星", "square", "particle_spark", 9, "B11 cell 9 visible object; all components except ember core", "装备特效/战斗粒子", "第9格去除核心后的环绕火星，保留相对位置。"),
    ("v05.item.tongs.group", "item-tongs-group", "老火钳道具组", "square", "paddle_old_tongs", 10, "B11 cell 10 visible object", "宝箱装备/道具组展示", "左右火钳的完整组合。"),
    ("v05.item.tongs.left", "item-tongs-left", "老火钳左钳", "square", "paddle_old_tongs", 10, "B11 cell 10 visible object; left/right connected tong", "装备单件/拖尾研究", "从第10格按横向连通对象拆出左钳。"),
    ("v05.item.tongs.right", "item-tongs-right", "老火钳右钳", "square", "paddle_old_tongs", 10, "B11 cell 10 visible object; left/right connected tong", "装备单件/拖尾研究", "从第10格按横向连通对象拆出右钳。"),
]

BACKGROUND_THRESHOLD = 48
CANVAS_SIZE = 128
CONTENT_TARGET = 96
MIN_COMPONENT_AREA = 64
THIN_SIDE_LIMIT = 16
EDGE_BAND = 8
CORNER_BAND = 64


def color_distance(a: tuple[int, int, int], b: tuple[int, int, int]) -> float:
    return math.sqrt(sum((x - y) ** 2 for x, y in zip(a, b)))


def sheet_paper_color(sheet: Image.Image) -> tuple[int, int, int]:
    small = sheet.resize((max(1, sheet.width // 4), max(1, sheet.height // 4)), Image.Resampling.NEAREST)
    return Counter(small.getdata()).most_common(1)[0][0]


def remove_background(image: Image.Image, bg: tuple[int, int, int], threshold: int = BACKGROUND_THRESHOLD) -> Image.Image:
    rgba = image.convert("RGBA")
    width, height = rgba.size
    pixels = rgba.load()
    visited = bytearray(width * height)
    queue: deque[tuple[int, int]] = deque()

    def enqueue(x: int, y: int) -> None:
        if x < 0 or y < 0 or x >= width or y >= height:
            return
        idx = y * width + x
        if visited[idx]:
            return
        r, g, b, a = pixels[x, y]
        if a > 0 and color_distance((r, g, b), bg) <= threshold:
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

    if rgba.getbbox() is None:
        raise RuntimeError("Background removal produced an empty image")
    return rgba


def clean_components(image: Image.Image) -> tuple[Image.Image, list[dict], dict]:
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
    kept: list[dict] = []
    dropped_small = dropped_line = dropped_corner = 0
    for comp in components:
        min_x, min_y, max_x, max_y = comp["bbox"]
        box_w = max_x - min_x
        box_h = max_y - min_y
        if comp["area"] < MIN_COMPONENT_AREA:
            dropped_small += 1
            continue
        touches_side = min_x <= 0 or max_x >= width
        touches_tb = min_y <= 0 or max_y >= height
        if touches_side and touches_tb and box_w <= CORNER_BAND and box_h <= CORNER_BAND:
            dropped_corner += 1
            continue
        spans_vertical = min_y <= 0 and max_y >= height
        spans_horizontal = min_x <= 0 and max_x >= width
        near_edge = (
            min_x <= EDGE_BAND
            or min_y <= EDGE_BAND
            or width - max_x <= EDGE_BAND
            or height - max_y <= EDGE_BAND
        )
        if min(box_w, box_h) <= THIN_SIDE_LIMIT and (spans_vertical or spans_horizontal or near_edge):
            dropped_line += 1
            continue
        kept.append(comp)
        for px, py in comp["points"]:
            out[px, py] = pixels[px, py]

    stats = {
        "components": len(components),
        "kept": len(kept),
        "droppedSmall": dropped_small,
        "droppedLine": dropped_line,
        "droppedCorner": dropped_corner,
    }
    return cleaned, kept, stats


def fit_icon(image: Image.Image, canvas_size: int = CANVAS_SIZE, content_target: int = CONTENT_TARGET) -> Image.Image:
    bbox = image.getbbox()
    if not bbox:
        raise RuntimeError("Asset content is empty after cleaning")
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


def component_image(cleaned: Image.Image, components: list[dict]) -> Image.Image:
    """把一组连通域按原相对位置合成独立透明图（裁到它们的并集包围盒）。"""
    pixels = cleaned.load()
    union = (
        min(c["bbox"][0] for c in components),
        min(c["bbox"][1] for c in components),
        max(c["bbox"][2] for c in components),
        max(c["bbox"][3] for c in components),
    )
    image = Image.new("RGBA", (union[2] - union[0], union[3] - union[1]), (0, 0, 0, 0))
    out = image.load()
    for comp in components:
        for px, py in comp["points"]:
            out[px - union[0], py - union[1]] = pixels[px, py]
    return image


def process_cell(sheet: Image.Image, bg: tuple[int, int, int], cell: int) -> tuple[dict[str, Image.Image], dict]:
    col, row = (cell - 1) % 5, (cell - 1) // 5
    x0, x1 = CARD_COLUMNS[col]
    y0, y1 = CARD_ROWS[row]
    box = (x0, y0, x1, y1)
    crop = sheet.crop(box)
    raw = remove_background(crop, bg)
    cleaned, components, stats = clean_components(raw)
    if not components:
        raise RuntimeError(f"B11 cell {cell}: no object components after cleaning")
    stats["sourceBox"] = list(box)
    stats["cell"] = cell
    stats["objectComponents"] = len(components)
    results: dict[str, Image.Image] = {}
    if cell in (9, 10):
        components_sorted = sorted(components, key=lambda c: c["area"], reverse=True)
        if cell == 9:
            core = components_sorted[0]
            sparks = [c for c in components if c is not core]
            if not sparks:
                raise RuntimeError("B11 cell 9: no spark components found")
            results["item-ember-group"] = component_image(cleaned, components)
            results["item-ember-core"] = component_image(cleaned, [core])
            results["item-ember-sparks"] = component_image(cleaned, sparks)
            stats["split"] = {"coreArea": core["area"], "sparkComponents": len(sparks)}
        else:
            if len(components) != 2:
                raise RuntimeError(f"B11 cell 10: expected 2 tong components, got {len(components)}")
            left, right = sorted(components, key=lambda c: (c["bbox"][0] + c["bbox"][2]) / 2)
            results["item-tongs-group"] = component_image(cleaned, components)
            results["item-tongs-left"] = component_image(cleaned, [left])
            results["item-tongs-right"] = component_image(cleaned, [right])
            stats["split"] = {"leftArea": left["area"], "rightArea": right["area"]}
    else:
        slug = next(a[1] for a in ASSETS if a[5] == cell)
        results[slug] = cleaned
    return results, stats


def label_font(size: int = 17) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    for candidate in (Path("C:/Windows/Fonts/msyh.ttc"), FONT):
        if candidate.exists():
            try:
                return ImageFont.truetype(str(candidate), size)
            except OSError:
                continue
    return ImageFont.load_default()


def build_contact_sheet(processed: list[tuple[dict, Image.Image, dict]], path: Path) -> None:
    columns = 5
    rows = math.ceil(len(processed) / columns)
    contact = Image.new("RGB", (columns * 240, rows * 210), "#102428")
    draw = ImageDraw.Draw(contact)
    font = label_font(17)
    small_font = label_font(13)
    for index, (meta, asset, _stats) in enumerate(processed):
        col, row = index % columns, index // columns
        x, y = col * 240, row * 210
        draw.rounded_rectangle((x + 8, y + 8, x + 232, y + 202), radius=10, fill="#F7E9CE", outline="#D8B97E", width=2)
        preview = asset.resize((128, 128), Image.Resampling.NEAREST)
        contact.paste(preview, (x + 56, y + 24), preview)
        mini = asset.resize((32, 32), Image.Resampling.NEAREST)
        contact.paste(mini, (x + 22, y + 158), mini)
        draw.text((x + 66, y + 166), meta["label"], font=font, fill="#2D2119")
        draw.text((x + 66, y + 188), "32px 实尺寸", font=small_font, fill="#6F5A43")
    contact.save(path, optimize=True)


def build_button_preview(processed: list[tuple[dict, Image.Image, dict]], path: Path) -> None:
    cell = 120
    columns = 5
    rows = math.ceil(len(processed) / columns)
    preview = Image.new("RGB", (cell * columns, cell * rows), "#F2E2C4")
    draw = ImageDraw.Draw(preview)
    for index, (meta, icon, _stats) in enumerate(processed):
        x = (index % columns) * cell
        y = (index // columns) * cell
        draw.rounded_rectangle((x + 8, y + 10, x + cell - 8, y + cell - 10), radius=12, fill="#5A3E2B", outline="#D8B97E", width=2)
        thumb = icon.resize((48, 48), Image.Resampling.LANCZOS)
        preview.paste(thumb, (x + (cell - 48) // 2, y + (cell - 48) // 2), thumb)
    preview.save(path, optimize=True)


def main() -> None:
    parser = argparse.ArgumentParser(description="Process B11 cards/drops/items batch sheet into 32/64/128px assets")
    parser.add_argument(
        "--out-dir",
        type=Path,
        default=None,
        help="preview only: write processed 128px PNGs, contact sheet and 48px preview to this folder; project assets are not touched",
    )
    args = parser.parse_args()

    sheet = Image.open(SOURCE).convert("RGB")
    bg = sheet_paper_color(sheet)
    meta_by_slug = {a[1]: {
        "id": a[0], "batch": "B11", "slug": a[1], "label": a[2], "shape": a[3],
        "fallback": a[4], "sourceCell": a[5], "derivation": a[6],
        "suggestedIntegration": a[7], "knownGap": a[8],
    } for a in ASSETS}

    cell_cache: dict[int, tuple[dict[str, Image.Image], dict]] = {}
    stats_by_cell: dict[str, dict] = {}
    for cell in range(1, 11):
        results, stats = process_cell(sheet, bg, cell)
        cell_cache[cell] = (results, stats)
        stats_by_cell[str(cell)] = stats

    processed: list[tuple[dict, Image.Image, dict]] = []
    for meta in meta_by_slug.values():
        cell = meta["sourceCell"]
        results, cell_stats = cell_cache[cell]
        raw_image = results[meta["slug"]]
        icon = fit_icon(raw_image)
        icon = icon.quantize(colors=96, method=Image.Quantize.FASTOCTREE).convert("RGBA")
        alpha_bbox = icon.getchannel("A").getbbox()
        content_bbox = raw_image.getbbox()
        stats = {
            "cell": cell,
            "sourceBox": cell_stats["sourceBox"],
            "contentSize": [content_bbox[2] - content_bbox[0], content_bbox[3] - content_bbox[1]],
            "canvasAlphaBox": [alpha_bbox[0], alpha_bbox[1], alpha_bbox[2] - alpha_bbox[0], alpha_bbox[3] - alpha_bbox[1]],
        }
        processed.append((meta, icon, stats))

    if args.out_dir is not None:
        args.out_dir.mkdir(parents=True, exist_ok=True)
        for meta, icon, _stats in processed:
            icon.save(args.out_dir / f"{meta['slug']}-128.png", optimize=True)
        build_contact_sheet(processed, args.out_dir / "contact-sheet.png")
        build_button_preview(processed, args.out_dir / "button-preview-48.png")
        print(json.dumps({
            "ok": True, "preview": str(args.out_dir), "paperColor": bg,
            "cells": stats_by_cell,
            "stats": {meta["slug"]: stats for meta, _icon, stats in processed},
        }, ensure_ascii=False, indent=2))
        return

    OUT_SOURCE.mkdir(parents=True, exist_ok=True)
    OUT_GAME.mkdir(parents=True, exist_ok=True)
    records: list[dict] = []
    asset_entries: list[dict] = []
    for meta, icon, stats in processed:
        for size in (32, 64, 128):
            output = icon if size == 128 else icon.resize((size, size), Image.Resampling.NEAREST)
            name = f"{meta['slug']}-{size}.png"
            source_path = OUT_SOURCE / name
            game_path = OUT_GAME / name
            output.save(source_path, optimize=True)
            output.save(game_path, optimize=True)
            write_meta(game_path)
            digest = hashlib.sha256(game_path.read_bytes()).hexdigest()
            records.append({
                "id": meta["id"],
                "batch": "B11",
                "slug": meta["slug"],
                "size": size,
                "width": size,
                "height": size,
                "source": str(source_path.relative_to(ROOT)),
                "game": str(game_path.relative_to(ROOT)),
                "bytes": game_path.stat().st_size,
                "sha256": digest,
            })
        entry = dict(meta)
        entry["sourceBox"] = stats["sourceBox"]
        entry["contentSize"] = stats["contentSize"]
        entry["canvasAlphaBox"] = stats["canvasAlphaBox"]
        asset_entries.append(entry)

    folder_meta = OUT_GAME / "b11.meta"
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
        "batch": "B11",
        "source": str(SOURCE.relative_to(ROOT)),
        "sourceSha256": hashlib.sha256(SOURCE.read_bytes()).hexdigest(),
        "styleId": "furnace-city-bright-pastoral-pixel",
        "sizes": [32, 64, 128],
        "paletteColors": 96,
        "canvasPx": CANVAS_SIZE,
        "contentTargetPx": CONTENT_TARGET,
        "paperColor": list(bg),
        "backgroundRemoval": f"edge flood fill (4-neighbour, tolerance {BACKGROUND_THRESHOLD}, paper color = sheet mode color)",
        "cleaning": f"8-connected components; drop area<{MIN_COMPONENT_AREA}px; drop rounded-corner card-border blocks (touch side and top/bottom edge, <= {CORNER_BAND}px); drop thin (short side<={THIN_SIDE_LIMIT}px) edge/spanning fragments; near-paper white highlights on glossy objects are kept (no hole clearing)",
        "normalization": f"alpha bbox scaled to fit {CONTENT_TARGET}px on the longest side, centred on {CANVAS_SIZE}px square canvas",
        "cardColumns": [list(c) for c in CARD_COLUMNS],
        "cardRows": [list(r) for r in CARD_ROWS],
        "mappingNote": "5x2 card grid; sourceBox is the card interior (3px inside the border line). B11 cell 9 splits into ember group/core/sparks by connected components; cell 10 splits into tongs group/left/right.",
        "mappingCalibration": "Visible object is authoritative over prompt labels; composites split only where separately useful.",
        "logicalAssets": len(ASSETS),
        "assets": asset_entries,
        "files": records,
    }
    (OUT_SOURCE / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({
        "ok": True, "assets": len(ASSETS), "files": len(records), "gameDir": str(OUT_GAME), "paperColor": bg,
        "cells": stats_by_cell,
        "stats": {meta["slug"]: stats for meta, _icon, stats in processed},
    }, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
