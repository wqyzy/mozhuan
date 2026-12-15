from __future__ import annotations

import argparse
import hashlib
import importlib.util
import json
from collections import deque
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "assets-source/furnace-fire/assets/asset-batch-20261209/tea-lift-source.png"
OUT_SOURCE = ROOT / "assets-source/furnace-fire/assets/asset-batch-20261209/processed/b09"
OUT_GAME = ROOT / "game/assets/v05/formal/b09-scene-wares"
MANIFEST = ROOT / "assets-source/furnace-fire/assets/asset-batch-20261209/processed/b09/manifest.json"

# 复用 B09 同一套去底 / 连通域清洗 / 归一 / .meta 写法，保证茶吊与壶钩、缆环、锚链、锚钩同系列。
_spec = importlib.util.spec_from_file_location("b09_pipeline", ROOT / "scripts/process-b09-scene-wares.py")
b09 = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(b09)

SLUG = "tea-lift"
LABEL = "茶吊"
# 生成图比样张单格更干净：外底漫水容差 40 足够去掉纸色与抗锯齿边；
# 提梁与壶身围成的封闭纸色空洞用“种子容差 20 + 外扩容差 40”清理，
# 不沿用 B09 的 B-G 高光排除阈值（本图壶身高光是暖黄，与纸色距离 > 40，不会被误挖）。
BACKGROUND_THRESHOLD = 40
HOLE_SEED_TOLERANCE = 20
HOLE_MIN_AREA = 50
# 生成图 1024px，内容高约 660px、像素块约 13px；先按 96px 目标做面积平均再最近邻量化前，
# 使用 LANCZOS 保留原像素块的阶梯轮廓，避免 NEAREST 直接抽样丢块。
RESAMPLE = Image.Resampling.LANCZOS


def clear_enclosed_paper(image: Image.Image, bg: tuple[int, int, int]) -> tuple[Image.Image, int]:
    rgba = image.copy()
    width, height = rgba.size
    pixels = rgba.load()
    labels = [[-1] * width for _ in range(height)]
    cleared = 0
    for start_y in range(height):
        for start_x in range(width):
            if labels[start_y][start_x] != -1:
                continue
            r, g, b, a = pixels[start_x, start_y]
            if a == 0 or b09.color_distance((r, g, b), bg) > HOLE_SEED_TOLERANCE:
                continue
            cid = start_y * width + start_x
            stack = [(start_x, start_y)]
            labels[start_y][start_x] = cid
            seed: list[tuple[int, int]] = []
            while stack:
                cx, cy = stack.pop()
                seed.append((cx, cy))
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
                        if na > 0 and b09.color_distance((nr, ng, nb), bg) <= HOLE_SEED_TOLERANCE:
                            labels[ny][nx] = cid
                            stack.append((nx, ny))
            if len(seed) < HOLE_MIN_AREA:
                continue
            visited = set(seed)
            region = list(seed)
            expand = list(seed)
            while expand:
                cx, cy = expand.pop()
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    nx, ny = cx + dx, cy + dy
                    if nx < 0 or ny < 0 or nx >= width or ny >= height or (nx, ny) in visited:
                        continue
                    nr, ng, nb, na = pixels[nx, ny]
                    if na > 0 and b09.color_distance((nr, ng, nb), bg) <= BACKGROUND_THRESHOLD:
                        visited.add((nx, ny))
                        expand.append((nx, ny))
                        region.append((nx, ny))
            cleared += len(region)
            for px, py in region:
                pixels[px, py] = (0, 0, 0, 0)
    return rgba, cleared


def process(image: Image.Image) -> tuple[Image.Image, dict]:
    bg = b09.sheet_paper_color(image)
    raw = b09.remove_background(image, bg, BACKGROUND_THRESHOLD)
    cleaned, stats = b09.clean_components(raw)
    cleaned, cleared = clear_enclosed_paper(cleaned, bg)
    stats["clearedHolePx"] = cleared
    bbox = cleaned.getbbox()
    if not bbox:
        raise RuntimeError("tea-lift: asset content is empty after cleaning")
    width, height = cleaned.size
    if bbox[0] <= 0 or bbox[1] <= 0 or bbox[2] >= width or bbox[3] >= height:
        raise RuntimeError(f"tea-lift: content touches image edge {bbox} in {cleaned.size}")
    content = cleaned.crop(bbox)
    content_size = content.size
    scale = b09.CONTENT_TARGET / max(content_size)
    new_size = (max(1, round(content_size[0] * scale)), max(1, round(content_size[1] * scale)))
    resized = content.resize(new_size, RESAMPLE)
    canvas = Image.new("RGBA", (b09.CANVAS_SIZE, b09.CANVAS_SIZE), (0, 0, 0, 0))
    canvas.paste(resized, ((b09.CANVAS_SIZE - new_size[0]) // 2, (b09.CANVAS_SIZE - new_size[1]) // 2), resized)
    icon = canvas.quantize(colors=96, method=Image.Quantize.FASTOCTREE).convert("RGBA")
    alpha_bbox = icon.getchannel("A").getbbox()
    stats.update({
        "paperColor": bg,
        "contentSize": [content_size[0], content_size[1]],
        "canvasAlphaBox": [alpha_bbox[0], alpha_bbox[1], alpha_bbox[2] - alpha_bbox[0], alpha_bbox[3] - alpha_bbox[1]],
    })
    return icon, stats


def main() -> None:
    parser = argparse.ArgumentParser(description="Process the generated tea-lift (茶吊) icon into 32/48/64/128px B09-style assets")
    parser.add_argument("--source", type=Path, default=SOURCE)
    parser.add_argument("--out-dir", type=Path, default=None, help="preview only: write preview PNGs here and leave project assets untouched")
    args = parser.parse_args()

    sheet = Image.open(args.source).convert("RGB")
    icon, stats = process(sheet)
    if args.out_dir is not None:
        args.out_dir.mkdir(parents=True, exist_ok=True)
        for size in (32, 48, 64, 128):
            output = icon if size == 128 else icon.resize((size, size), Image.Resampling.NEAREST)
            output.save(args.out_dir / f"{SLUG}-{size}.png", optimize=True)
        b09.build_contact_sheet([(SLUG, LABEL, icon)], args.out_dir / "contact-sheet.png")
        b09.build_button_preview([(SLUG, LABEL, icon)], args.out_dir / "button-preview-48.png")
        print(json.dumps({"ok": True, "preview": str(args.out_dir), "stats": stats}, ensure_ascii=False, indent=2))
        return

    OUT_SOURCE.mkdir(parents=True, exist_ok=True)
    OUT_GAME.mkdir(parents=True, exist_ok=True)
    records = []
    for size in (32, 48, 64, 128):
        output = icon if size == 128 else icon.resize((size, size), Image.Resampling.NEAREST)
        name = f"{SLUG}-{size}.png"
        source_path = OUT_SOURCE / name
        game_path = OUT_GAME / name
        output.save(source_path, optimize=True)
        output.save(game_path, optimize=True)
        if size != 48:
            b09.write_meta(game_path)
        records.append({
            "id": "v05.b09." + SLUG,
            "label": LABEL,
            "size": size,
            "reprocessed": True,
            "sourceBox": [0, 0, sheet.width, sheet.height],
            "contentSize": stats["contentSize"],
            "canvasAlphaBox": stats["canvasAlphaBox"],
            "source": str(source_path.relative_to(ROOT)).replace("\\", "/"),
            "game": str(game_path.relative_to(ROOT)).replace("\\", "/"),
            "bytes": game_path.stat().st_size,
        })

    manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
    files = [item for item in manifest.get("files", []) if not str(item.get("game", "")).endswith("tea-lift-128.png")]
    files.extend(records)
    manifest["files"] = files
    manifest["tea-lift"] = {
        "slug": SLUG,
        "label": LABEL,
        "source": str(args.source.relative_to(ROOT)).replace("\\", "/"),
        "sourceSha256": hashlib.sha256(args.source.read_bytes()).hexdigest(),
        "pipeline": "B09 同管线：纸色漫水去底(容差40) + 8连通域清洗 + 封闭提梁空洞透明化 + 最长边96px居中128px画布 + 96色量化",
        "stats": stats,
    }
    MANIFEST.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({"ok": True, "stats": stats, "records": records}, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
