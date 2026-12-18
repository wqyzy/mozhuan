from __future__ import annotations

import argparse
import json
import math
import uuid
from collections import Counter, deque
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "assets-source/furnace-fire/assets/asset-batch-20261209/B09-batch-sheet.png"
OUT_SOURCE = ROOT / "assets-source/furnace-fire/assets/asset-batch-20261209/processed/b09"
OUT_GAME = ROOT / "game/assets/v05/formal/b09-scene-wares"
FONT = ROOT / "game/assets/v05/fonts/NotoSansSC-Subset-Regular-cocos.ttf"

# 2026-12-15 重处理：样张是 5x2 的圆角卡片（橙色外底 + 橙色边框线 + 暖纸色卡面）。
# 旧脚本按每格 16% 边距裁剪，裁剪框比卡片内缘小得多，切到了锚链顶环、锚钩顶环、钢索环右侧、
# 双喜镜两侧、花剪右侧、发簪环左侧、茶壶钩左侧等，并且把卡片边框线带进素材造成残留。
# 下面的框直接取“卡片边框线以内 1px”的内缘矩形（由像素扫描得到）：
#   竖边框线 x: 41-46 | 506-512 || 531-537 | 997-1002 || 1024-1030 | 1471-1477 || 1499-1505 | 1941-1947 || 1966-1972 | 2450-2457
#   横边框线 y: 60-66 | 799-805 || 825-831 | 1595-1600
CARD_COLUMNS = [(48, 505), (539, 996), (1032, 1470), (1507, 1940), (1974, 2449)]
CARD_ROWS = [(68, 798), (833, 1594)]

ASSETS = [
    ("thread-scissors", "线剪", 0, 0),
    ("flower-scissors", "花剪", 1, 0),
    ("hand-mirror", "手镜", 2, 0),
    ("hairpin-ring", "发簪环", 3, 0),
    ("double-happiness-mirror", "双喜镜", 4, 0),
    ("kettle-hook", "茶壶钩", 0, 1),
    ("cable-ring", "钢索环", 1, 1),
    ("anchor-chain", "锚链", 2, 1),
    ("anchor-hook", "锚钩", 3, 1),
    ("ware-blank", "器物通用器坯", 4, 1),
]

# 切割与归一参数（与 B04/B07 一致的设计）：
# - 背景色取整张样张的主色（暖纸色），不再用裁剪框四角平均；
# - 去背景后按 8 连通域清洗：丢弃 <64px 的噪点，丢弃卡片圆角留下的角块（同时贴横竖两边且
#   <=64px），丢弃贯穿裁剪框或贴边的细长残留；
# - 被物体包围的纸色空洞（提灯环/水关钩吊环、剪刀握孔）改为透明；
# - 按 alpha 包围盒把最长边统一缩放到 96px，居中放进 128px 透明画布，保证按钮/列表里等大居中。
BACKGROUND_THRESHOLD = 48
CANVAS_SIZE = 128
CONTENT_TARGET = 96
MIN_COMPONENT_AREA = 64
THIN_SIDE_LIMIT = 16
EDGE_BAND = 8
CORNER_BAND = 64
HOLE_COLOR_TOLERANCE = 6
# 火焰/高光核心（佛前灯台灯芯 ≈84px）虽然接近纸色，但面积小于 100px，不会被当作空洞清除；
# 真正的背景空洞（提环孔、链环孔、剪刀握孔）最小 106px。
MIN_HOLE_AREA = 10
# 火焰/发光核心（佛前灯台灯芯）是偏黄的近白高光（B-G ≈ -9），
# 而纸色空洞种子 B-G >= -6.6；用 B-G 阈值排除高光，避免把高光误当空洞挖掉。
HOLE_MAX_B_MINUS_G = -7.5
EDGE_TOUCH_ALLOWED: set[str] = set()


def color_distance(a: tuple[int, int, int], b: tuple[int, int, int]) -> float:
    return math.sqrt(sum((x - y) ** 2 for x, y in zip(a, b)))


def sheet_paper_color(sheet: Image.Image) -> tuple[int, int, int]:
    """整张样张出现最多的颜色即暖纸底色。"""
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


def clean_components(image: Image.Image) -> tuple[Image.Image, dict]:
    """去掉去背景后残留的孤立噪点、卡片圆角角块与细长边框线。"""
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
    kept = dropped_small = dropped_line = dropped_corner = 0
    for comp in components:
        min_x, min_y, max_x, max_y = comp["bbox"]
        box_w = max_x - min_x
        box_h = max_y - min_y
        if comp["area"] < MIN_COMPONENT_AREA:
            dropped_small += 1
            continue
        touches_side = min_x <= 0 or max_x >= width
        touches_top_bottom = min_y <= 0 or max_y >= height
        if touches_side and touches_top_bottom and box_w <= CORNER_BAND and box_h <= CORNER_BAND:
            # 圆角卡片边框在裁剪框四角留下的角块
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
        kept += 1
        for px, py in comp["points"]:
            out[px, py] = pixels[px, py]

    stats = {
        "components": len(components),
        "kept": kept,
        "droppedSmall": dropped_small,
        "droppedLine": dropped_line,
        "droppedCorner": dropped_corner,
    }
    return cleaned, stats


def clear_paper_holes(image: Image.Image, bg: tuple[int, int, int]) -> tuple[Image.Image, int]:
    """把被物体包围的纸色空洞（提环/吊环/链环/剪刀握孔露出的背景）改为透明。

    先用近乎纯纸色（容差 6）的连通域定位空洞种子，并要求面积 >= MIN_HOLE_AREA，
    避免把火焰/高光核心（近白但面积小）误当空洞；再从种子按背景容差向外扩张，
    把孔洞边缘与纸色混合的抗锯齿亮边一并清掉，与外部漫水去背景保持一致。
    """
    rgba = image.copy()
    width, height = rgba.size
    pixels = rgba.load()
    labels = [[-1] * width for _ in range(height)]
    seeds: list[list[tuple[int, int]]] = []
    for start_y in range(height):
        for start_x in range(width):
            if labels[start_y][start_x] != -1:
                continue
            r, g, b, a = pixels[start_x, start_y]
            if a == 0 or color_distance((r, g, b), bg) > HOLE_COLOR_TOLERANCE:
                continue
            cid = len(seeds)
            stack = [(start_x, start_y)]
            labels[start_y][start_x] = cid
            points: list[tuple[int, int]] = []
            while stack:
                cx, cy = stack.pop()
                points.append((cx, cy))
                for dy in (-1, 0, 1):
                    ny = cy + dy
                    if ny < 0 or ny >= height:
                        continue
                    for dx in (-1, 0, 1):
                        if dx == 0 and dy == 0:
                            continue
                        nx = cx + dx
                        if nx < 0 or nx >= width or labels[ny][nx] != -1:
                            continue
                        nr, ng, nb, na = pixels[nx, ny]
                        if na > 0 and color_distance((nr, ng, nb), bg) <= HOLE_COLOR_TOLERANCE:
                            labels[ny][nx] = cid
                            stack.append((nx, ny))
            seeds.append(points)

    cleared = 0
    for seed in seeds:
        if len(seed) < MIN_HOLE_AREA:
            continue
        mean_b_minus_g = sum(pixels[px, py][2] - pixels[px, py][1] for px, py in seed) / len(seed)
        if mean_b_minus_g < HOLE_MAX_B_MINUS_G:
            continue
        visited = set(seed)
        stack = list(seed)
        region = list(seed)
        while stack:
            cx, cy = stack.pop()
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                nx, ny = cx + dx, cy + dy
                if nx < 0 or ny < 0 or nx >= width or ny >= height or (nx, ny) in visited:
                    continue
                nr, ng, nb, na = pixels[nx, ny]
                if na > 0 and color_distance((nr, ng, nb), bg) <= BACKGROUND_THRESHOLD:
                    visited.add((nx, ny))
                    stack.append((nx, ny))
                    region.append((nx, ny))
        cleared += len(region)
        for px, py in region:
            pixels[px, py] = (0, 0, 0, 0)
    return rgba, cleared


def fit_icon(image: Image.Image, canvas_size: int = CANVAS_SIZE, content_target: int = CONTENT_TARGET) -> Image.Image:
    """把内容的最长边统一缩放到 content_target，并居中放进透明画布。"""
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


def process_asset(sheet: Image.Image, bg: tuple[int, int, int], slug: str, box: tuple[int, int, int, int]) -> tuple[Image.Image, dict]:
    crop = sheet.crop(box)
    raw = remove_background(crop, bg)
    cleaned, stats = clean_components(raw)
    cleaned, cleared = clear_paper_holes(cleaned, bg)
    stats["clearedHolePx"] = cleared
    bbox = cleaned.getbbox()
    if not bbox:
        raise RuntimeError(f"{slug}: asset content is empty after cleaning")
    width, height = cleaned.size
    touches_edge = bbox[0] <= 0 or bbox[1] <= 0 or bbox[2] >= width or bbox[3] >= height
    if touches_edge and slug not in EDGE_TOUCH_ALLOWED:
        raise RuntimeError(f"{slug}: content touches crop edge {bbox} in {cleaned.size}; widen sourceBox")
    content_size = (bbox[2] - bbox[0], bbox[3] - bbox[1])
    icon = fit_icon(cleaned)
    icon = icon.quantize(colors=96, method=Image.Quantize.FASTOCTREE).convert("RGBA")
    alpha_bbox = icon.getchannel("A").getbbox()
    stats.update({
        "edgeTouch": touches_edge,
        "contentSize": [content_size[0], content_size[1]],
        "canvasAlphaBox": [alpha_bbox[0], alpha_bbox[1], alpha_bbox[2] - alpha_bbox[0], alpha_bbox[3] - alpha_bbox[1]],
    })
    return icon, stats


def label_font(size: int = 17) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    for candidate in (Path("C:/Windows/Fonts/msyh.ttc"), FONT):
        if candidate.exists():
            try:
                return ImageFont.truetype(str(candidate), size)
            except OSError:
                continue
    return ImageFont.load_default()


def build_contact_sheet(processed: list[tuple[str, str, Image.Image]], path: Path) -> None:
    columns = 5
    rows = math.ceil(len(processed) / columns)
    contact = Image.new("RGB", (columns * 240, rows * 210), "#102428")
    draw = ImageDraw.Draw(contact)
    font = label_font(17)
    small_font = label_font(13)
    for index, (slug, label, asset) in enumerate(processed):
        col, row = index % columns, index // columns
        x, y = col * 240, row * 210
        draw.rounded_rectangle((x + 8, y + 8, x + 232, y + 202), radius=10, fill="#F7E9CE", outline="#D8B97E", width=2)
        preview = asset.resize((128, 128), Image.Resampling.NEAREST)
        contact.paste(preview, (x + 56, y + 24), preview)
        mini = asset.resize((32, 32), Image.Resampling.NEAREST)
        contact.paste(mini, (x + 22, y + 158), mini)
        draw.text((x + 66, y + 166), label, font=font, fill="#2D2119")
        draw.text((x + 66, y + 188), "32px 实尺寸", font=small_font, fill="#6F5A43")
    contact.save(path, optimize=True)


def build_button_preview(processed: list[tuple[str, str, Image.Image]], path: Path) -> None:
    """模拟列表/按钮上的 48px 显示效果，便于检查等大与居中。"""
    cell = 120
    columns = 5
    rows = math.ceil(len(processed) / columns)
    preview = Image.new("RGB", (cell * columns, cell * rows), "#F2E2C4")
    draw = ImageDraw.Draw(preview)
    for index, (slug, label, icon) in enumerate(processed):
        x = (index % columns) * cell
        y = (index // columns) * cell
        draw.rounded_rectangle((x + 8, y + 10, x + cell - 8, y + cell - 10), radius=12, fill="#5A3E2B", outline="#D8B97E", width=2)
        draw.line((x + 18, y + cell // 2, x + cell - 18, y + cell // 2), fill="#7A5A3A", width=1)
        draw.line((x + cell // 2, y + 22, x + cell // 2, y + cell - 22), fill="#7A5A3A", width=1)
        thumb = icon.resize((48, 48), Image.Resampling.LANCZOS)
        preview.paste(thumb, (x + (cell - 48) // 2, y + (cell - 48) // 2), thumb)
    preview.save(path, optimize=True)


def main() -> None:
    parser = argparse.ArgumentParser(description="Process B09 scene wares batch sheet into 32/48/64/128px assets")
    parser.add_argument(
        "--out-dir",
        type=Path,
        default=None,
        help="preview only: write processed 128px PNGs, contact sheet and 48px button preview to this folder; project assets are not touched",
    )
    args = parser.parse_args()

    sheet = Image.open(SOURCE).convert("RGB")
    bg = sheet_paper_color(sheet)
    records: list[dict] = []
    processed: list[tuple[str, str, Image.Image]] = []
    stats_by_slug: dict[str, dict] = {}

    def box_for(col: int, row: int) -> tuple[int, int, int, int]:
        x0, x1 = CARD_COLUMNS[col]
        y0, y1 = CARD_ROWS[row]
        return (x0, y0, x1, y1)

    if args.out_dir is not None:
        args.out_dir.mkdir(parents=True, exist_ok=True)
        for slug, label, col, row in ASSETS:
            icon, stats = process_asset(sheet, bg, slug, box_for(col, row))
            processed.append((slug, label, icon))
            stats_by_slug[slug] = stats
            icon.save(args.out_dir / f"{slug}-128.png", optimize=True)
        build_contact_sheet(processed, args.out_dir / "contact-sheet.png")
        build_button_preview(processed, args.out_dir / "button-preview-48.png")
        print(json.dumps({"ok": True, "preview": str(args.out_dir), "paperColor": bg, "stats": stats_by_slug}, ensure_ascii=False, indent=2))
        return

    OUT_SOURCE.mkdir(parents=True, exist_ok=True)
    OUT_GAME.mkdir(parents=True, exist_ok=True)
    for slug, label, col, row in ASSETS:
        box = box_for(col, row)
        icon, stats = process_asset(sheet, bg, slug, box)
        stats_by_slug[slug] = stats
        processed.append((slug, label, icon))
        for size in (32, 48, 64, 128):
            output = icon if size == 128 else icon.resize((size, size), Image.Resampling.NEAREST)
            name = f"{slug}-{size}.png"
            source_path = OUT_SOURCE / name
            game_path = OUT_GAME / name
            output.save(source_path, optimize=True)
            output.save(game_path, optimize=True)
            write_meta(game_path)
            records.append({
                "id": "v05.b09." + slug,
                "label": label,
                "size": size,
                "reprocessed": True,
                "sourceBox": list(box),
                "contentSize": stats["contentSize"],
                "canvasAlphaBox": stats["canvasAlphaBox"],
                "source": str(source_path.relative_to(ROOT)),
                "game": str(game_path.relative_to(ROOT)),
                "bytes": game_path.stat().st_size,
            })

    folder_meta = OUT_GAME / "b09-scene-wares.meta"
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
        "batch": "B09",
        "source": str(SOURCE.relative_to(ROOT)),
        "styleId": "furnace-city-bright-pastoral-pixel",
        "sizes": [32, 48, 64, 128],
        "paletteColors": 96,
        "canvasPx": CANVAS_SIZE,
        "contentTargetPx": CONTENT_TARGET,
        "paperColor": list(bg),
        "cardColumns": [list(c) for c in CARD_COLUMNS],
        "cardRows": [list(r) for r in CARD_ROWS],
        "backgroundRemoval": f"edge flood fill (4-neighbour, tolerance {BACKGROUND_THRESHOLD}, paper color = sheet mode color)",
        "cleaning": f"8-connected components; drop area<{MIN_COMPONENT_AREA}px; drop rounded-corner card-border blocks (touch both a side and top/bottom edge, <= {CORNER_BAND}px); drop thin (short side<={THIN_SIDE_LIMIT}px) components that span the crop or sit within {EDGE_BAND}px of its edge; clear enclosed paper-colored holes (seed distance<={HOLE_COLOR_TOLERANCE}, seed area>={MIN_HOLE_AREA}px, seed mean B-G>={HOLE_MAX_B_MINUS_G} to reject yellow-white painted highlights, grown to background tolerance {BACKGROUND_THRESHOLD}) such as scissor grip openings and ring/chain-link holes",
        "normalization": f"alpha bbox scaled to fit {CONTENT_TARGET}px on the longest side, centred on {CANVAS_SIZE}px canvas",
        "mappingNote": "5x2 card grid; sourceBox is the card interior (1px inside the border line), measured from the sheet's border pixels.",
        "files": records,
    }
    (OUT_SOURCE / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({"ok": True, "assets": len(ASSETS), "files": len(records), "gameDir": str(OUT_GAME), "paperColor": bg, "stats": stats_by_slug}, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
