from __future__ import annotations

import hashlib
import json
import math
import uuid
from collections import deque
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
SOURCE_ROOT = ROOT / "assets-source/furnace-fire/assets/asset-batch-20261209"
FONT = ROOT / "game/assets/v05/fonts/NotoSansSC-Subset-Regular-cocos.ttf"
REPORT = ROOT / "_temp/b17-b18-report.json"
SIZES = (32, 64, 128)
PALETTE_COLORS = 96

# id, filename slug, visible label, category, renderer recommendation
B17 = [
    ("v05.ball.ember", "ball-ember", "默认余火球", "基础球", "GrayboxView 余火球精灵；保留白热叠加"),
    ("v05.ball.bluestone", "ball-bluestone", "青石余火", "球种·普通", "普通品质战斗球；青石纹理独立精灵"),
    ("v05.ball.gold", "ball-gold", "流金余火", "球种·稀有", "稀有品质战斗球；叠加短金色拖尾"),
    ("v05.ball.starfire", "ball-starfire", "星火余火", "球种·史诗", "史诗品质战斗球；分裂时叠加分裂特效"),
    ("v05.ball.echo", "ball-echo", "回响余火", "球种·史诗", "史诗品质战斗球；回响时叠加连击波纹"),
    # Visible sheet order diverges from prompt order: the lower-left cell is
    # the two-ball split burst, while the red undying ball is lower-right.
    ("v05.fx.split", "fx-split", "首次分裂特效", "特效", "球体分裂事件触发的一次性爆发层"),
    ("v05.fx.echo-combo", "fx-echo-combo", "回响连击特效", "特效", "回响连击事件触发的环形波纹层"),
    ("v05.fx.first-shield", "fx-first-shield", "首次护盾特效", "特效", "不熄余火首次护盾状态层"),
    ("v05.fx.ball-trail-aura", "fx-ball-trail-aura", "球种拖尾与光环", "特效", "球体后方的拖尾/光环层，不参与碰撞"),
    ("v05.ball.undying", "ball-undying", "不熄余火", "球种·神话", "神话品质战斗球；首次护盾独立叠加"),
]
B18 = [
    ("v05.paddle.wooden-tongs", "paddle-wooden-tongs", "默认旧木火钳", "基础挡板", "GrayboxView 默认挡板；保留原碰撞矩形"),
    ("v05.paddle.ember-rune", "paddle-ember-rune", "余火纹火钳", "挡板道具·精良", "精良火钳道具战斗挡板"),
    ("v05.paddle.fire-listener", "paddle-fire-listener", "听火火钳", "挡板道具·稀有", "稀有火钳道具战斗挡板；完美命中独立反馈"),
    ("v05.paddle.skin.ember-rune", "paddle-skin-ember-rune", "余火纹皮肤", "全局皮肤", "皮肤状态挡板；与精良道具版分开"),
    ("v05.paddle.skin.gold", "paddle-skin-gold", "流金皮肤", "全局皮肤", "流金皮肤挡板"),
    ("v05.paddle.skin.undying-heart", "paddle-skin-undying-heart", "不熄炉心皮肤", "全局皮肤", "不熄炉心皮肤挡板"),
    ("v05.fx.paddle-perfect", "fx-paddle-perfect", "完美命中特效", "特效", "挡板完美命中事件的一次性印章/波纹"),
    ("v05.fx.paddle-shield", "fx-paddle-shield", "护盾挡板特效", "特效", "挡板护盾状态的环绕层"),
    ("v05.fx.paddle-wide", "fx-paddle-wide", "宽板特效", "特效", "宽板状态的延伸边缘层"),
    ("v05.fx.paddle-hit-recover", "fx-paddle-hit-recover", "挡板受击与回稳", "动画状态", "受击/回稳双状态静态稿；运行时轮换或缩放"),
]

FALLBACKS = {
    "v05.ball.ember": "v05.combat.ball.ember",
    "v05.ball.bluestone": "v05.combat.ball.ember",
    "v05.ball.gold": "v05.combat.ball.ember",
    "v05.ball.starfire": "v05.combat.ball.ember",
    "v05.ball.echo": "v05.combat.ball.ember",
    "v05.ball.undying": "v05.combat.ball.ember",
    "v05.fx.split": "v05.sheet.B01",
    "v05.fx.echo-combo": "v05.sheet.B05",
    "v05.fx.first-shield": "v05.combat.brick.shield",
    "v05.fx.ball-trail-aura": "v05.sheet.B04",
    "v05.paddle.wooden-tongs": "v05.combat.paddle.tongs",
    "v05.paddle.ember-rune": "v05.combat.paddle.tongs",
    "v05.paddle.fire-listener": "v05.combat.paddle.tongs",
    "v05.paddle.skin.ember-rune": "v05.skin.ember",
    "v05.paddle.skin.gold": "v05.skin.gold",
    "v05.paddle.skin.undying-heart": "v05.skin.heart",
    "v05.fx.paddle-perfect": "v05.sheet.B05",
    "v05.fx.paddle-shield": "v05.combat.brick.shield",
    "v05.fx.paddle-wide": "v05.combat.paddle.tongs",
    "v05.fx.paddle-hit-recover": "v05.sheet.A02",
}


def color_distance(a: tuple[int, int, int], b: tuple[int, int, int]) -> float:
    return math.sqrt(sum((x - y) ** 2 for x, y in zip(a, b)))


def remove_background(image: Image.Image, threshold: int = 40) -> Image.Image:
    """Remove only cream pixels connected to the crop edge; enclosed highlights survive."""
    rgba = image.convert("RGBA")
    width, height = rgba.size
    pixels = rgba.load()
    corners = [pixels[2, 2], pixels[width - 3, 2], pixels[2, height - 3], pixels[width - 3, height - 3]]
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
    bbox = rgba.getbbox()
    if not bbox:
        raise RuntimeError("Background removal produced an empty image")
    return rgba.crop(bbox)


def fit_asset(image: Image.Image, size: int = 128, padding: int = 6) -> Image.Image:
    image = image.copy()
    image.thumbnail((size - padding * 2, size - padding * 2), Image.Resampling.NEAREST)
    canvas = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    canvas.alpha_composite(image, ((size - image.width) // 2, (size - image.height) // 2))
    return canvas


def deterministic_uuid(relative_path: str) -> str:
    return str(uuid.uuid5(uuid.NAMESPACE_URL, "furnace-fire/" + relative_path))


def write_meta(path: Path) -> None:
    relative = path.relative_to(ROOT).as_posix()
    uuid_value = deterministic_uuid(relative)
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
    path.with_suffix(path.suffix + ".meta").write_text(
        json.dumps(meta, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )


def write_folder_meta(path: Path) -> None:
    meta = {
        "ver": "1.2.0",
        "importer": "directory",
        "imported": True,
        "uuid": deterministic_uuid(path.relative_to(ROOT).as_posix()),
        "files": [],
        "subMetas": {},
        "userData": {},
    }
    (path / (path.name + ".meta")).write_text(
        json.dumps(meta, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )


def contact_sheet(items: list[tuple[dict, Image.Image]]) -> Image.Image:
    columns = 5
    rows = math.ceil(len(items) / columns)
    contact = Image.new("RGB", (columns * 260, rows * 230), "#102428")
    draw = ImageDraw.Draw(contact)
    font = ImageFont.truetype(str(FONT), 17)
    small_font = ImageFont.truetype(str(FONT), 13)
    for index, (record, asset) in enumerate(items):
        col, row = index % columns, index // columns
        x, y = col * 260, row * 230
        draw.rounded_rectangle((x + 8, y + 8, x + 252, y + 222), radius=10, fill="#F7E9CE", outline="#D8B97E", width=2)
        preview = asset.resize((128, 128), Image.Resampling.NEAREST)
        contact.paste(preview, (x + 66, y + 22), preview)
        mini = asset.resize((32, 32), Image.Resampling.NEAREST)
        contact.paste(mini, (x + 24, y + 170), mini)
        draw.text((x + 68, y + 174), record["label"], font=font, fill="#2D2119")
        draw.text((x + 68, y + 199), "32px 实尺寸", font=small_font, fill="#6F5A43")
    return contact


def process_batch(batch: str, definitions: list[tuple[str, str, str, str, str]]) -> dict:
    source_sheet = SOURCE_ROOT / f"{batch}-batch-sheet.png"
    out_source = SOURCE_ROOT / "processed" / batch.lower()
    out_game = ROOT / "game/assets/v05/formal" / batch.lower()
    out_source.mkdir(parents=True, exist_ok=True)
    out_game.mkdir(parents=True, exist_ok=True)
    sheet = Image.open(source_sheet).convert("RGB")
    width, height = sheet.size
    if (width, height) != (2496, 1696):
        raise RuntimeError(f"Unexpected {batch} sheet dimensions: {width}x{height}")
    cell_w, cell_h = width // 5, height // 2
    # B18 has Chinese labels above each object. Starting at y=160 removes text;
    # the first visible paddle begins well below that line. B17 starts at y=80.
    top = 160 if batch == "B18" else 80
    margin_x, bottom = 70, 70
    records: list[dict] = []
    previews: list[tuple[dict, Image.Image]] = []
    written: list[str] = []
    for index, (resource_id, slug, label, category, recommendation) in enumerate(definitions):
        col, row = index % 5, index // 5
        box = (
            col * cell_w + margin_x,
            row * cell_h + top,
            (col + 1) * cell_w - margin_x,
            (row + 1) * cell_h - bottom,
        )
        cleaned = remove_background(sheet.crop(box))
        fitted = fit_asset(cleaned).quantize(colors=PALETTE_COLORS, method=Image.Quantize.FASTOCTREE).convert("RGBA")
        base_record = {
            "id": resource_id,
            "label": label,
            "slug": slug,
            "category": category,
            "renderRecommendation": recommendation,
            "sourceBox": list(box),
            "cleaning": "B18 Chinese labels excluded by top=160 crop" if batch == "B18" else "no source labels; border excluded",
            "fallback": FALLBACKS[resource_id],
        }
        previews.append((base_record, fitted))
        for size in SIZES:
            output = fitted.resize((size, size), Image.Resampling.NEAREST)
            name = f"{slug}-{size}.png"
            source_path = out_source / name
            game_path = out_game / name
            output.save(source_path, optimize=True)
            output.save(game_path, optimize=True)
            write_meta(game_path)
            written.extend([
                source_path.relative_to(ROOT).as_posix(),
                game_path.relative_to(ROOT).as_posix(),
                game_path.relative_to(ROOT).as_posix() + ".meta",
            ])
            records.append({
                **base_record,
                "size": size,
                "source": source_path.relative_to(ROOT).as_posix(),
                "game": game_path.relative_to(ROOT).as_posix(),
                "meta": game_path.relative_to(ROOT).as_posix() + ".meta",
                "bytes": game_path.stat().st_size,
            })
    write_folder_meta(out_game)
    written.append(out_game.relative_to(ROOT).as_posix() + "/" + out_game.name + ".meta")
    contact_path = out_source / "contact-sheet.png"
    contact_sheet(previews).save(contact_path, optimize=True)
    manifest_path = out_source / "manifest.json"
    manifest = {
        "schemaVersion": 1,
        "batch": batch,
        "source": source_sheet.relative_to(ROOT).as_posix(),
        "sourceSha256": hashlib.sha256(source_sheet.read_bytes()).hexdigest(),
        "styleId": "furnace-city-bright-pastoral-pixel",
        "sizes": list(SIZES),
        "paletteColors": PALETTE_COLORS,
        "backgroundRemoval": "edge-connected cream flood fill; enclosed object highlights retained",
        "filtering": "nearest",
        "labelCleanup": "top 160px excluded from every B18 cell" if batch == "B18" else "not applicable",
        "mappingCalibration": "Visible-object calibration: B17 lower row is split, echo, shield, trail, undying (not prompt order); B18 matches labels. Disconnected paddle parts and double hit/recover states are kept together.",
        "files": records,
    }
    manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    written.extend([contact_path.relative_to(ROOT).as_posix(), manifest_path.relative_to(ROOT).as_posix()])
    return {
        "batch": batch,
        "logicalAssets": len(definitions),
        "pngVariants": len(records),
        "source": source_sheet.relative_to(ROOT).as_posix(),
        "manifest": manifest_path.relative_to(ROOT).as_posix(),
        "contactSheet": contact_path.relative_to(ROOT).as_posix(),
        "assets": [record for record, _ in previews],
        "writtenFiles": written,
    }


def main() -> None:
    REPORT.parent.mkdir(parents=True, exist_ok=True)
    batches = [process_batch("B17", B17), process_batch("B18", B18)]
    report = {
        "schemaVersion": 1,
        "generatedAt": "2026-12-10",
        "batch": "B17+B18",
        "status": "processed",
        "counts": {
            "logicalAssets": sum(batch["logicalAssets"] for batch in batches),
            "pngVariants": sum(batch["pngVariants"] for batch in batches),
            "gamePngMetaPairs": sum(batch["pngVariants"] for batch in batches),
            "b17Assets": batches[0]["logicalAssets"],
            "b18Assets": batches[1]["logicalAssets"],
            "ballTypes": 6,
            "paddleTypes": 6,
            "effects": 8,
        },
        "sizes": list(SIZES),
        "backgroundAssets": [],
        "resourcePathsModule": "game/assets/scripts/data/asset-bundles-b17-b18.ts",
        "deliveryFiles": [
            "scripts/process-b17-b18-assets.py",
            "game/assets/scripts/data/asset-bundles-b17-b18.ts",
            "game/assets/scripts/data/asset-bundles-b17-b18.ts.meta",
            "tests/b17-b18-assets.test.mjs",
            "docs/validation/2026-12-10-b17-b18-assets-validation.md",
            "_temp/b17-b18-report.json",
        ],
        "batches": batches,
        "actualWrittenFiles": [
            item
            for batch in batches
            for item in batch["writtenFiles"]
        ] + [
            "scripts/process-b17-b18-assets.py",
            "game/assets/scripts/data/asset-bundles-b17-b18.ts",
            "game/assets/scripts/data/asset-bundles-b17-b18.ts.meta",
            "tests/b17-b18-assets.test.mjs",
            "docs/validation/2026-12-10-b17-b18-assets-validation.md",
            "_temp/b17-b18-report.json",
        ],
        "tests": {"status": "pending", "nodeTest": "tests/b17-b18-assets.test.mjs"},
        "knownGaps": [
            "This task produces engine-ready assets and a standalone mapping module; GrayboxView and asset-manifest integration is intentionally left to the lead agent.",
            "B17/B18 sheets contain static artwork, not multi-frame animation; runtime pulses, split/echo/shield timing and paddle hit/recover animation remain code-driven.",
            "The B18 hit/recover cell is a two-state static composition; it has not been separated into timed animation frames.",
            "B18 default and fire-listener paddles are disconnected T-shaped compositions in the source sheet; the existing code collision rectangle must be visually recalibrated when they are enabled.",
            "No page backgrounds are part of B17/B18, so no 720x1280 background variant is required.",
            "Cocos import, Web/Release build, package-size impact and real-device small-size clarity have not been verified in this asset-only task.",
        ],
        "mappingCorrections": [
            "B17 prompt order placed undying first in the lower row; the visible lower-left object is a two-ball split burst. Mapping is calibrated to split, echo, shield, trail, undying from left to right.",
            "B18 disconnected default/listener paddle parts and the two-state hit/recover composition are retained as single logical assets.",
        ],
        "obstacles": [],
    }
    REPORT.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({
        "ok": True,
        "logicalAssets": report["counts"]["logicalAssets"],
        "pngVariants": report["counts"]["pngVariants"],
        "report": REPORT.relative_to(ROOT).as_posix(),
    }, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
