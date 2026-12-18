from __future__ import annotations

import argparse
import json
import math
import uuid
from collections import Counter, deque
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "assets-source/furnace-fire/assets/asset-batch-20261209/B05-batch-sheet.png"
OUT_SOURCE = ROOT / "assets-source/furnace-fire/assets/asset-batch-20261209/processed/b05"
OUT_GAME = ROOT / "game/assets/v05/formal/badges-b05"
FONT = ROOT / "game/assets/v05/fonts/NotoSansSC-Subset-Regular-cocos.ttf"

# 2026-12-15 重处理：只重做 B05 的星星素材。
# 旧脚本用 16% 边距裁剪（右侧到 x=420），切到了普通未点亮星（白星实际延伸到 x≈450），
# 再用四角平均 + 容差 82 去背景，把白星的白色填充一起漫水掉，只剩残缺的深色描边与白边；
# 普通点亮星则残留米白边。新版取卡片内缘 (60,898,474,1552)，样张主色 (254,245,243)
# 作纸色、容差 16 漫水（纸色与白星填充色距约 15.6，但白星被深色描边封闭不会被误删），
# 两颗星各自独立归一为最长边 96px 居中到 128×128 画布。
# 按用户要求：不再使用“精品/神品点亮星”爆闪星，精品/神品统一沿用普通点亮星/未点亮星；
# 原有 star-premium-filled / star-premium-empty / stars-premium 文件改为普通星别名，保持资源 ID 与测试兼容。
STAR_BOX = (60, 898, 474, 1552)
BACKGROUND_THRESHOLD = 16
CANVAS_SIZE = 128
CONTENT_TARGET = 96
MIN_COMPONENT_AREA = 64
CORNER_BAND = 64

# slug, label, alias_of
STAR_ASSETS = [
    ("star-standard-filled", "普通点亮星", None),
    ("star-standard-empty", "普通未点亮星", None),
    ("stars-standard", "粗品/良品星级（两颗普通星）", None),
    ("star-premium-filled", "精品/神品点亮星（沿用普通点亮星）", "star-standard-filled"),
    ("star-premium-empty", "精品/神品未点亮星（沿用普通未点亮星）", "star-standard-empty"),
    ("stars-premium", "精品/神品星级（沿用普通星）", "stars-standard"),
]

# B05 展示顺序（与旧 contact-sheet 一致）
CONTACT_ORDER = [
    "badge-normal", "badge-fine", "badge-rare", "badge-epic", "badge-mythic",
    "stars-standard", "star-standard-filled", "star-standard-empty",
    "stars-premium", "star-premium-filled", "star-premium-empty",
    "status-locked", "status-complete", "nameplate",
]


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
    dropped_small = dropped_corner = 0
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
        kept.append(comp)
        for px, py in comp["points"]:
            out[px, py] = pixels[px, py]

    stats = {
        "components": len(components),
        "kept": len(kept),
        "droppedSmall": dropped_small,
        "droppedCorner": dropped_corner,
    }
    return cleaned, kept, stats


def strip_light_fringe(image: Image.Image, luminance_limit: float = 110.0, max_passes: int = 8) -> tuple[Image.Image, int]:
    """剥离深色描边外侧的浅色抗锯齿/投影残留（与纸色混合的 1-2px 亮边），避免在深色底上出现白圈。"""
    rgba = image.copy()
    width, height = rgba.size
    pixels = rgba.load()
    removed = 0
    for _ in range(max_passes):
        to_remove: list[tuple[int, int]] = []
        for y in range(height):
            for x in range(width):
                r, g, b, a = pixels[x, y]
                if a == 0:
                    continue
                adjacent = False
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    nx, ny = x + dx, y + dy
                    if nx < 0 or ny < 0 or nx >= width or ny >= height or pixels[nx, ny][3] == 0:
                        adjacent = True
                        break
                if not adjacent:
                    continue
                if 0.299 * r + 0.587 * g + 0.114 * b > luminance_limit:
                    to_remove.append((x, y))
        if not to_remove:
            break
        for x, y in to_remove:
            pixels[x, y] = (0, 0, 0, 0)
        removed += len(to_remove)
    return rgba, removed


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


def component_image(cleaned: Image.Image, components: list[dict]) -> Image.Image:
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


def label_font(size: int = 17) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    for candidate in (Path("C:/Windows/Fonts/msyh.ttc"), FONT):
        if candidate.exists():
            try:
                return ImageFont.truetype(str(candidate), size)
            except OSError:
                continue
    return ImageFont.load_default()


def build_contact_sheet(path: Path, star_icons: dict[str, Image.Image], labels: dict[str, str]) -> None:
    columns = 5
    rows = math.ceil(len(CONTACT_ORDER) / columns)
    contact = Image.new("RGB", (columns * 240, rows * 210), "#102428")
    draw = ImageDraw.Draw(contact)
    font = label_font(17)
    small_font = label_font(13)
    for index, slug in enumerate(CONTACT_ORDER):
        col, row = index % columns, index // columns
        x, y = col * 240, row * 210
        draw.rounded_rectangle((x + 8, y + 8, x + 232, y + 202), radius=10, fill="#F7E9CE", outline="#D8B97E", width=2)
        asset = star_icons.get(slug)
        if asset is None:
            asset = Image.open(OUT_SOURCE / f"{slug}-128.png").convert("RGBA")
        preview = asset.resize((128, 128), Image.Resampling.NEAREST) if asset.size != (128, 128) else asset
        # 保持原宽高比放进 128 预览框
        if asset.size != (128, 128):
            preview = Image.new("RGBA", (128, 128), (0, 0, 0, 0))
            src = asset.copy()
            src.thumbnail((128, 128), Image.Resampling.NEAREST)
            preview.paste(src, ((128 - src.width) // 2, (128 - src.height) // 2), src)
        contact.paste(preview, (x + 56, y + 24), preview)
        mini = preview.resize((32, 32), Image.Resampling.NEAREST)
        contact.paste(mini, (x + 22, y + 158), mini)
        draw.text((x + 66, y + 166), labels.get(slug, slug), font=font, fill="#2D2119")
        draw.text((x + 66, y + 188), "32px 实尺寸", font=small_font, fill="#6F5A43")
    contact.save(path, optimize=True)


def main() -> None:
    parser = argparse.ArgumentParser(description="Reprocess B05 ordinary star assets (and alias premium star ids to ordinary stars)")
    parser.add_argument("--out-dir", type=Path, default=None, help="preview only: write 128px PNGs, contact sheet to this folder; project assets are not touched")
    args = parser.parse_args()

    sheet = Image.open(SOURCE).convert("RGB")
    bg = sheet_paper_color(sheet)
    crop = sheet.crop(STAR_BOX)
    raw = remove_background(crop, bg)
    cleaned, components, stats = clean_components(raw)
    if len(components) != 2:
        raise RuntimeError(f"Expected 2 star components (filled + empty), found {len(components)}")
    left, right = sorted(components, key=lambda c: (c["bbox"][0] + c["bbox"][2]) / 2)
    if left["area"] < right["area"]:
        raise RuntimeError("Expected left star to be the filled gold star (larger area)")
    filled_raw, fringe_filled = strip_light_fringe(component_image(cleaned, [left]))
    empty_raw, fringe_empty = strip_light_fringe(component_image(cleaned, [right]))
    group_raw, fringe_group = strip_light_fringe(component_image(cleaned, components))
    stats["strippedFringePx"] = {"filled": fringe_filled, "empty": fringe_empty, "group": fringe_group}

    base_icons = {
        "star-standard-filled": fit_icon(filled_raw),
        "star-standard-empty": fit_icon(empty_raw),
        "stars-standard": fit_icon(group_raw),
    }
    base_icons = {k: v.quantize(colors=96, method=Image.Quantize.FASTOCTREE).convert("RGBA") for k, v in base_icons.items()}
    icons: dict[str, Image.Image] = {}
    for slug, _label, alias in STAR_ASSETS:
        icons[slug] = base_icons[alias if alias else slug]

    alpha_stats = {}
    for slug, icon in icons.items():
        ab = icon.getchannel("A").getbbox()
        alpha_stats[slug] = {
            "canvasAlphaBox": [ab[0], ab[1], ab[2] - ab[0], ab[3] - ab[1]],
        }

    if args.out_dir is not None:
        args.out_dir.mkdir(parents=True, exist_ok=True)
        for slug, icon in icons.items():
            icon.save(args.out_dir / f"{slug}-128.png", optimize=True)
        labels = {slug: label for slug, label, _alias in STAR_ASSETS}
        build_contact_sheet(args.out_dir / "contact-sheet.png", icons, labels)
        print(json.dumps({
            "ok": True, "preview": str(args.out_dir), "paperColor": bg, "sourceBox": list(STAR_BOX),
            "stats": {**stats, "filledArea": left["area"], "emptyArea": right["area"],
                      "filledBox": list(left["bbox"]), "emptyBox": list(right["bbox"]), "alpha": alpha_stats},
        }, ensure_ascii=False, indent=2))
        return

    OUT_SOURCE.mkdir(parents=True, exist_ok=True)
    OUT_GAME.mkdir(parents=True, exist_ok=True)
    manifest_path = OUT_SOURCE / "manifest.json"
    manifest = json.loads(manifest_path.read_text(encoding="utf-8")) if manifest_path.exists() else {"files": []}
    files = manifest.get("files", [])
    by_id_size = {(f.get("id"), f.get("size")): f for f in files}
    labels = {slug: label for slug, label, _alias in STAR_ASSETS}

    for slug, label, alias in STAR_ASSETS:
        icon = icons[slug]
        asset_id = "v05.ui.badge." + slug
        for size in (32, 64, 128):
            output = icon if size == 128 else icon.resize((size, size), Image.Resampling.NEAREST)
            name = f"{slug}-{size}.png"
            source_path = OUT_SOURCE / name
            game_path = OUT_GAME / name
            output.save(source_path, optimize=True)
            output.save(game_path, optimize=True)
            write_meta(game_path)
            record = by_id_size.get((asset_id, size))
            if record is None:
                record = {"id": asset_id, "size": size}
                files.append(record)
                by_id_size[(asset_id, size)] = record
            record.update({
                "id": asset_id,
                "label": label,
                "size": size,
                "width": size,
                "height": size,
                "source": str(source_path.relative_to(ROOT)),
                "game": str(game_path.relative_to(ROOT)),
                "bytes": game_path.stat().st_size,
                "derivation": ("B05 cell 6 ordinary filled star" if slug == "star-standard-filled"
                               else "B05 cell 6 ordinary empty star (white fill + dark outline)" if slug == "star-standard-empty"
                               else "B05 cell 6 both ordinary stars" if slug == "stars-standard"
                               else f"alias of {alias} (premium burst star retired)"),
            })
    manifest["files"] = files
    manifest["starsReprocess"] = {
        "date": "2026-12-15",
        "sourceBox": list(STAR_BOX),
        "paperColor": list(bg),
        "backgroundThreshold": BACKGROUND_THRESHOLD,
        "normalization": f"alpha bbox scaled to fit {CONTENT_TARGET}px on the longest side, centred on {CANVAS_SIZE}px square canvas",
        "premiumRetired": True,
        "premiumAliases": {slug: alias for slug, _label, alias in STAR_ASSETS if alias},
        "note": "精品/神品点亮星（爆闪星）停用；精品/神品统一沿用普通点亮星/未点亮星。普通未点亮星保留白色填充与深色描边，修复旧版白色填充被漫水删除导致的残缺描边/白边。",
    }
    manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    # 其他素材的 128px 标签
    labels_all = dict(labels)
    for f in files:
        if f.get("size") == 128 and f.get("id", "").startswith("v05.ui.badge."):
            slug = f["id"][len("v05.ui.badge."):]
            if slug not in labels_all:
                labels_all[slug] = f.get("label", slug)
    build_contact_sheet(OUT_SOURCE / "contact-sheet.png", icons, labels_all)
    print(json.dumps({
        "ok": True, "assets": len(STAR_ASSETS), "files": len(STAR_ASSETS) * 3, "gameDir": str(OUT_GAME),
        "paperColor": bg, "sourceBox": list(STAR_BOX),
        "stats": {**stats, "filledArea": left["area"], "emptyArea": right["area"],
                  "filledBox": list(left["bbox"]), "emptyBox": list(right["bbox"]), "alpha": alpha_stats},
    }, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
