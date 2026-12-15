from __future__ import annotations

import argparse
import json
import math
import uuid
from collections import Counter, deque
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "assets-source/furnace-fire/assets/asset-batch-20261209/B10-batch-sheet.png"
OUT_SOURCE = ROOT / "assets-source/furnace-fire/assets/asset-batch-20261209/processed/b10"
OUT_GAME = ROOT / "game/assets/v05/formal/b10-characters"
FONT = ROOT / "game/assets/v05/fonts/NotoSansSC-Subset-Regular-cocos.ttf"

ASSETS = [
    ("cui", "崔掌柜"),
    ("apprentice", "铁匠学徒"),
    ("monastery", "守寺人"),
    ("alu", "阿露"),
    ("tongbo", "童伯"),
    ("weaver", "织坊师傅"),
    ("lao-kan", "老侃"),
    ("ding-jiu", "丁九"),
    ("su-er", "苏儿"),
    ("liu-xianzi", "柳仙子"),
]

# 2026-12-15 重处理：B10 样张的卡片比 5x2 单元格更宽（例如第 1 张卡片横跨 x≈4..536，
# 超过 499 的格宽），旧 v2 脚本按“格内 24px 安全边距”裁剪（右侧只到 x=475），
# 切掉了崔掌柜右侧炉灶/学徒右侧锤子/织坊师傅织机等（约 7/10 个角色被切），
# 并且保留了 116px 的高度，与 B04/B07-B09 的 96px 居中规范不一致。
# 新做法：整张样张用纸色漫水去背景（容差 90 可同时去掉近白纸底与浅桃色卡片边框），
# 每个角色是一个大连通域，再按角色包围盒收集同格内的小部件（炉火烟点、灯笼流苏等），
# 丢弃卡片边框线上残留的 1-8px 碎点；最后把每个角色最长边统一缩放到 96px 居中到 128px 画布。
BACKGROUND_THRESHOLD = 90
CANVAS_SIZE = 128
CONTENT_TARGET = 96
MIN_COMPONENT_AREA = 64
THIN_SIDE_LIMIT = 16
EDGE_BAND = 8
CORNER_BAND = 64
MAIN_COMPONENT_MIN_AREA = 20000
ATTACH_MARGIN = 2


def color_distance(a: tuple[int, int, int], b: tuple[int, int, int]) -> float:
    return math.sqrt(sum((x - y) ** 2 for x, y in zip(a, b)))


def sheet_paper_color(sheet: Image.Image) -> tuple[int, int, int]:
    small = sheet.resize((max(1, sheet.width // 4), max(1, sheet.height // 4)), Image.Resampling.NEAREST)
    return Counter(small.getdata()).most_common(1)[0][0]


def remove_background_full(sheet: Image.Image, bg: tuple[int, int, int], threshold: int = BACKGROUND_THRESHOLD) -> Image.Image:
    """整张样张边缘 4 邻域漫水去背景（纸底与卡片边框一并去除）。"""
    rgba = sheet.convert("RGBA")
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


def extract_components(image: Image.Image) -> list[dict]:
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
    return components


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


def process_sheet(sheet: Image.Image) -> tuple[list[tuple[str, str, Image.Image, dict]], dict]:
    bg = sheet_paper_color(sheet)
    cleared = remove_background_full(sheet, bg)
    components = extract_components(cleared)
    main_components = [c for c in components if c["area"] >= MAIN_COMPONENT_MIN_AREA]
    main_components.sort(key=lambda c: (c["bbox"][1] // 400, c["bbox"][0]))
    if len(main_components) != len(ASSETS):
        raise RuntimeError(f"Expected {len(ASSETS)} character components, found {len(main_components)}")

    width, height = cleared.size
    pixels = cleared.load()
    # 丢弃细长残留与噪点（不参与分组）
    kept_components: list[dict] = []
    dropped_border_specks = 0
    for comp in components:
        if comp["area"] < MIN_COMPONENT_AREA and comp in main_components:
            kept_components.append(comp)
            continue
        min_x, min_y, max_x, max_y = comp["bbox"]
        box_w = max_x - min_x
        box_h = max_y - min_y
        touches_side = min_x <= 0 or max_x >= width
        touches_tb = min_y <= 0 or max_y >= height
        if comp["area"] < MIN_COMPONENT_AREA:
            dropped_border_specks += 1
            continue
        if touches_side and touches_tb and box_w <= CORNER_BAND and box_h <= CORNER_BAND:
            dropped_border_specks += 1
            continue
        kept_components.append(comp)

    processed: list[tuple[str, str, Image.Image, dict]] = []
    stats_by_slug: dict[str, dict] = {}
    used: set[int] = set()
    for index, (slug, label) in enumerate(ASSETS):
        main = main_components[index]
        used.add(id(main))
        min_x, min_y, max_x, max_y = main["bbox"]
        group = [main]
        for comp in kept_components:
            if id(comp) in used or comp is main:
                continue
            cx = (comp["bbox"][0] + comp["bbox"][2]) / 2
            cy = (comp["bbox"][1] + comp["bbox"][3]) / 2
            if (min_x - ATTACH_MARGIN <= cx <= max_x + ATTACH_MARGIN and
                    min_y - ATTACH_MARGIN <= cy <= max_y + ATTACH_MARGIN):
                group.append(comp)
                used.add(id(comp))
        union = (
            min(c["bbox"][0] for c in group),
            min(c["bbox"][1] for c in group),
            max(c["bbox"][2] for c in group),
            max(c["bbox"][3] for c in group),
        )
        content = Image.new("RGBA", (union[2] - union[0], union[3] - union[1]), (0, 0, 0, 0))
        out_px = content.load()
        for comp in group:
            for px, py in comp["points"]:
                out_px[px - union[0], py - union[1]] = pixels[px, py]
        content_size = [union[2] - union[0], union[3] - union[1]]
        icon = fit_icon(content)
        icon = icon.quantize(colors=96, method=Image.Quantize.FASTOCTREE).convert("RGBA")
        alpha_bbox = icon.getchannel("A").getbbox()
        stats = {
            "components": len(group),
            "contentSize": content_size,
            "canvasAlphaBox": [alpha_bbox[0], alpha_bbox[1], alpha_bbox[2] - alpha_bbox[0], alpha_bbox[3] - alpha_bbox[1]],
            "sourceBox": list(union),
        }
        stats_by_slug[slug] = stats
        processed.append((slug, label, icon, stats))
    extra_dropped = len(kept_components) - len(used)
    return processed, {
        "paperColor": bg,
        "componentCount": len(components),
        "mainComponents": len(main_components),
        "droppedBorderSpecks": dropped_border_specks,
        "droppedUnassigned": extra_dropped,
        "stats": stats_by_slug,
    }


def label_font(size: int = 17) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    for candidate in (Path("C:/Windows/Fonts/msyh.ttc"), FONT):
        if candidate.exists():
            try:
                return ImageFont.truetype(str(candidate), size)
            except OSError:
                continue
    return ImageFont.load_default()


def build_contact_sheet(processed: list[tuple[str, str, Image.Image, dict]], path: Path) -> None:
    columns = 5
    rows = math.ceil(len(processed) / columns)
    contact = Image.new("RGB", (columns * 240, rows * 210), "#102428")
    draw = ImageDraw.Draw(contact)
    font = label_font(17)
    small_font = label_font(13)
    for index, (slug, label, asset, _stats) in enumerate(processed):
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


def build_button_preview(processed: list[tuple[str, str, Image.Image, dict]], path: Path) -> None:
    cell = 120
    columns = 5
    rows = math.ceil(len(processed) / columns)
    preview = Image.new("RGB", (cell * columns, cell * rows), "#F2E2C4")
    draw = ImageDraw.Draw(preview)
    for index, (slug, label, icon, _stats) in enumerate(processed):
        x = (index % columns) * cell
        y = (index // columns) * cell
        draw.rounded_rectangle((x + 8, y + 10, x + cell - 8, y + cell - 10), radius=12, fill="#5A3E2B", outline="#D8B97E", width=2)
        thumb = icon.resize((48, 48), Image.Resampling.LANCZOS)
        preview.paste(thumb, (x + (cell - 48) // 2, y + (cell - 48) // 2), thumb)
    preview.save(path, optimize=True)


def main() -> None:
    parser = argparse.ArgumentParser(description="Process B10 characters batch sheet into 32/64/128px assets")
    parser.add_argument(
        "--out-dir",
        type=Path,
        default=None,
        help="preview only: write processed 128px PNGs, contact sheet and 48px preview to this folder; project assets are not touched",
    )
    args = parser.parse_args()

    sheet = Image.open(SOURCE).convert("RGB")
    processed, info = process_sheet(sheet)
    records: list[dict] = []
    stats_by_slug = info["stats"]

    if args.out_dir is not None:
        args.out_dir.mkdir(parents=True, exist_ok=True)
        for slug, label, icon, _stats in processed:
            icon.save(args.out_dir / f"{slug}-128.png", optimize=True)
        build_contact_sheet(processed, args.out_dir / "contact-sheet.png")
        build_button_preview(processed, args.out_dir / "button-preview-48.png")
        print(json.dumps({"ok": True, "preview": str(args.out_dir), **{k: v for k, v in info.items() if k != "stats"}, "stats": stats_by_slug}, ensure_ascii=False, indent=2))
        return

    OUT_SOURCE.mkdir(parents=True, exist_ok=True)
    OUT_GAME.mkdir(parents=True, exist_ok=True)
    for slug, label, icon, stats in processed:
        for size in (32, 64, 128):
            output = icon if size == 128 else icon.resize((size, size), Image.Resampling.NEAREST)
            name = f"{slug}-{size}.png"
            source_path = OUT_SOURCE / name
            game_path = OUT_GAME / name
            output.save(source_path, optimize=True)
            output.save(game_path, optimize=True)
            write_meta(game_path)
            records.append({
                "id": "v05.b10." + slug,
                "label": label,
                "size": size,
                "reprocessed": True,
                "sourceBox": stats["sourceBox"],
                "contentSize": stats["contentSize"],
                "canvasAlphaBox": stats["canvasAlphaBox"],
                "source": str(source_path.relative_to(ROOT)),
                "game": str(game_path.relative_to(ROOT)),
                "bytes": game_path.stat().st_size,
            })

    folder_meta = OUT_GAME / "b10-characters.meta"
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
        "batch": "B10",
        "version": "v3",
        "source": str(SOURCE.relative_to(ROOT)),
        "styleId": "furnace-city-bright-pastoral-pixel",
        "sizes": [32, 64, 128],
        "paletteColors": 96,
        "canvasPx": CANVAS_SIZE,
        "contentTargetPx": CONTENT_TARGET,
        "paperColor": list(info["paperColor"]),
        "backgroundRemoval": f"full-sheet edge flood fill (4-neighbour, tolerance {BACKGROUND_THRESHOLD}, paper color = sheet mode color; removes near-white paper and peach card border together)",
        "cleaning": f"8-connected components; each character is one main component (>= {MAIN_COMPONENT_MIN_AREA}px); attach small components inside its bbox (stove smoke, lantern tassels); drop components < {MIN_COMPONENT_AREA}px (card-border specks) and rounded-corner blocks (touch side and top/bottom edge, <= {CORNER_BAND}px)",
        "normalization": f"alpha bbox scaled to fit {CONTENT_TARGET}px on the longest side, centred on {CANVAS_SIZE}px canvas",
        "mappingNote": "Cards in this sheet are wider than the nominal 5x2 cells; objects are extracted as whole-sheet connected components instead of fixed cell boxes, so props (stove, loom, burner) are not clipped.",
        "files": records,
    }
    (OUT_SOURCE / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({"ok": True, "assets": len(ASSETS), "files": len(records), "gameDir": str(OUT_GAME), **{k: v for k, v in info.items() if k != "stats"}, "stats": stats_by_slug}, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
