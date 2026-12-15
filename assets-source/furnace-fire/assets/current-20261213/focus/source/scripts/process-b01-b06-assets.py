from __future__ import annotations

import hashlib
import json
import math
import uuid
from collections import Counter, deque
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
SOURCE_DIR = ROOT / "assets-source/furnace-fire/assets/asset-batch-20261209"
OUT_ROOT = SOURCE_DIR / "processed"
GAME_ROOT = ROOT / "game/assets/v05/formal"
FONT = ROOT / "game/assets/v05/fonts/NotoSansSC-Subset-Regular-cocos.ttf"
PALETTE_COLORS = 96

B01_SCENE_CARD_PATHS = {
    "v05.scene.card.lantern-street": "v0.5/formal/b01/scene-card-lantern-street-880x280",
    "v05.scene.card.ancient-temple": "v0.5/formal/b01/scene-card-ancient-temple-880x280",
    "v05.scene.card.farmstead": "v0.5/formal/b01/scene-card-farmstead-880x280",
    "v05.scene.card.embroidery-workshop": "v0.5/formal/b01/scene-card-embroidery-workshop-880x280",
    "v05.scene.card.ferry-crossing": "v0.5/formal/b01/scene-card-ferry-crossing-880x280",
}
B01_SCENE_CARD_FALLBACKS = {
    "v05.scene.card.lantern-street": "v05.bg.scene.lantern-street.day",
    "v05.scene.card.ancient-temple": "v05.bg.scene.ancient-temple",
    "v05.scene.card.farmstead": "v05.bg.scene.farmstead",
    "v05.scene.card.embroidery-workshop": "v05.bg.scene.embroidery-workshop",
    "v05.scene.card.ferry-crossing": "v05.bg.scene.ferry-crossing",
}

GROUPS = [
    {
        "batch": "B01",
        "title": "场景与背景",
        "sheet": "B01-batch-sheet.png",
        "mode": "background",
        "assets": [
            ("storefront", "店铺外立面", "v05.bg.storefront", "主页/店铺门面背景", "可见对象与提示词第1格一致。", "bg_shop"),
            ("shop-interior", "铺内背景", "v05.bg.shop.interior", "铁匠铺内部、炉具铺背景", "可见对象与提示词第2格一致。", "bg_gameplay"),
            ("town-atlas", "城镇图鉴背景", "v05.bg.town.atlas", "城镇图鉴/场景选择背景", "第3格可见街市场景，按可见对象校准为城镇图鉴背景；样张未提供战斗背景。", "bg_shop"),
            ("lantern-street-day", "灯市街日景", "v05.bg.scene.lantern-street.day", "灯市街场景背景", "第4格可见日间灯市街；与第7格夜间灯市街构成两个稳定变体。", "bg_town"),
            ("ancient-temple", "古寺", "v05.bg.scene.ancient-temple", "古寺场景背景", "第5格可见古寺台阶与香炉。", "bg_town"),
            ("farmstead", "田园", "v05.bg.scene.farmstead", "农庄场景背景", "第6格可见农田、村舍与远山。", "bg_town"),
            ("lantern-street-night", "灯市街夜景", "v05.bg.scene.lantern-street.night", "灯市街夜景/章节氛围背景", "第7格可见夜间灯笼街；作为灯市街稳定夜景变体登记。", "bg_town"),
            ("embroidery-workshop", "绣坊", "v05.bg.scene.embroidery-workshop", "绣坊场景背景", "第8格可见绣架、绣绷与卷布。", "bg_town"),
            ("ferry-crossing", "渡口", "v05.bg.scene.ferry-crossing", "渡口场景背景", "第9格可见河流、木船与码头。", "bg_town"),
            ("chapter-transition", "章节过渡背景", "v05.bg.chapter.transition", "章节过场/短引导背景", "第10格可见夕阳、云纹与炉火。", "bg_shop"),
        ],
    },
    {
        "batch": "B02",
        "title": "面板与边框",
        "sheet": "B02-batch-sheet.png",
        "mode": "ui",
        "threshold": 32,
        "boxes": [
            (52, 143, 476, 788), (509, 131, 975, 788), (1008, 112, 1474, 814),
            (1507, 112, 1973, 814), (2006, 177, 2433, 766), (69, 911, 476, 1551),
            (509, 909, 975, 1551), (1008, 910, 1474, 1552), (1507, 916, 1973, 1551),
            (2006, 916, 2446, 1550),
        ],
        "assets": [
            ("panel-main", "主页面板", "v05.ui.panel.main", "主页中央面板/模块坞底框", "深青底黄铜双层边。", "panel_frame"),
            ("panel-card", "通用卡片框", "v05.ui.panel.card", "订单、炉具、图鉴通用卡片", "样张为浅米色卡片，与提示词深青描述不同；按可见对象保留。", "scroll_page"),
            ("ticket-tall", "高订单票券", "v05.ui.panel.order.tall", "竖向订单票券", "第3格可见窄长竖向票券；按可见外形校准为高票券。", "panel_frame"),
            ("ticket-wide", "宽订单票券", "v05.ui.panel.order.wide", "宽订单票券/横向信息卡", "第4格可见较宽竖向票券；宽/高语义仍需运行时9-patch复核。", "panel_frame"),
            ("panel-combat-hud", "战斗HUD框", "v05.ui.panel.combat-hud", "战斗顶部HUD底框", "四格深青框架。", "hud_frame"),
            ("panel-dialog", "故事/对话框", "v05.ui.panel.dialog", "剧情对话、过场说明框", "深青面板叠加浅色对话框。", "panel_frame"),
            ("panel-codex", "图鉴详情框", "v05.ui.panel.codex", "图鉴详情页", "竖向深青详情框。", "panel_frame"),
            ("panel-reward", "套装奖励框", "v05.ui.panel.reward", "宝箱/套装奖励展示", "斜角浅色装饰按可见对象保留。", "panel_frame"),
            ("panel-inventory", "库存道具卡", "v05.ui.panel.inventory", "库存、装备、道具卡", "左侧浅色图标区，右侧深青信息区。", "scroll_page"),
            ("panel-pause", "暂停覆盖面板", "v05.ui.panel.pause", "战斗暂停覆盖层", "大尺寸深青双层边框。", "panel_frame"),
        ],
    },
    {
        "batch": "B03",
        "title": "按钮与交互组件",
        "sheet": "B03-batch-sheet.png",
        "mode": "ui",
        "threshold": 32,
        "boxes": [
            (38, 40, 683, 594), (729, 40, 1381, 594), (1414, 40, 2073, 594),
            (2106, 40, 2761, 594), (2804, 40, 3449, 594), (38, 622, 683, 1184),
            (729, 622, 1381, 1184), (1414, 622, 2073, 1184), (2106, 622, 2761, 1184),
            (2804, 622, 3449, 1184),
        ],
        "assets": [
            ("button-primary-normal", "主按钮默认", "v05.ui.button.primary.normal", "主CTA默认态", "暖铜主按钮。", "button_primary"),
            ("button-primary-pressed", "主按钮按下", "v05.ui.button.primary.pressed", "主CTA按下态", "通过内阴影与明暗区分。", "button_primary"),
            ("button-primary-disabled", "主按钮禁用", "v05.ui.button.primary.disabled", "主CTA禁用态", "灰化低对比。", "button_primary"),
            ("button-secondary-normal", "次按钮默认", "v05.ui.button.secondary.normal", "次按钮默认态", "深青底金边。", "button_secondary"),
            ("button-secondary-pressed", "次按钮按下", "v05.ui.button.secondary.pressed", "次按钮按下态", "深青按下态。", "button_secondary"),
            ("button-secondary-disabled", "次按钮禁用", "v05.ui.button.secondary.disabled", "次按钮禁用态", "灰色禁用态。", "button_secondary"),
            ("button-ghost", "返回/幽灵按钮", "v05.ui.button.ghost", "返回、取消、幽灵按钮", "第7格为无图标深灰按钮；按可见对象映射为幽灵按钮。", "button_secondary"),
            ("button-selected", "选中态按钮", "v05.ui.button.selected", "选中、确认、已完成状态", "第8格可见对勾，不是提示词中的左箭头；按可见对象校准为选中态。", "button_secondary"),
            ("button-arrow-left", "左切换箭头", "v05.ui.button.arrow.left", "场景/图鉴向左切换", "第9格可见左箭头。", "button_secondary"),
            ("button-arrow-right", "右切换箭头", "v05.ui.button.arrow.right", "场景/图鉴向右切换", "第10格可见右箭头；样张未提供底部模块坞按钮或小动作按钮。", "button_secondary"),
        ],
    },
    {
        "batch": "B06",
        "title": "进度、计时与提示条",
        "sheet": "B06-batch-sheet.png",
        "mode": "ui",
        "threshold": 32,
        "boxes": [
            (44, 338, 457, 600), (588, 336, 956, 601), (1068, 425, 1469, 492),
            (1510, 330, 1968, 607), (2051, 318, 2417, 614), (72, 1002, 457, 1371),
            (618, 913, 956, 1435), (1092, 980, 1438, 1388), (1516, 1029, 1973, 1350),
            (2015, 1046, 2455, 1341),
        ],
        "assets": [
            ("hud-heat", "炉热条", "v05.ui.hud.heat", "战斗炉热/超载蓄热条", "暖铜分段填充。", "progress_fill"),
            ("hud-core-hp", "核心HP条", "v05.ui.hud.core-hp", "核心/Boss HP条", "青绿分段填充。", "progress_fill"),
            ("hud-scene-progress", "场景进度点", "v05.ui.hud.scene-progress", "场景轮播/订单进度点", "7个圆点，运行时按进度着色。", "progress_fill"),
            ("hud-chest-threshold", "宝箱阈值分段条", "v05.ui.hud.chest-threshold", "等级宝箱阈值", "暖铜分段条。", "progress_fill"),
            ("hud-combo", "连击计数器框", "v05.ui.hud.combo", "连击数字底框", "无数值文字，运行时填充。", "panel_frame"),
            ("hud-timer", "计时器框", "v05.ui.hud.timer", "计时数字底框", "无数值文字，运行时填充。", "panel_frame"),
            ("hud-shield", "护盾层数框", "v05.ui.hud.shield", "护盾层数/格数", "样张为2×3层格，按可见层格映射。", "panel_frame"),
            ("hud-overdrive", "超载倒计时环", "v05.ui.hud.overdrive", "超载倒计时", "青绿/暖铜环形。", "progress_fill"),
            ("hud-notification", "通知/飘字框", "v05.ui.hud.notification", "战斗通知、飘字底框", "深青空槽。", "panel_frame"),
            ("hud-tutorial", "新手提示条", "v05.ui.hud.tutorial", "短引导提示条", "左侧浅色图标区，右侧深青文字区。", "panel_frame"),
        ],
    },
]


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def stable_uuid(relative_path: str) -> str:
    return str(uuid.uuid5(uuid.NAMESPACE_URL, "furnace-fire:" + relative_path))


def write_json(path: Path, value: object) -> None:
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def color_distance(a: tuple[int, int, int], b: tuple[int, int, int]) -> float:
    return math.sqrt(sum((x - y) ** 2 for x, y in zip(a, b)))


def remove_background(image: Image.Image, threshold: int = 32, light_page: bool = False) -> Image.Image:
    rgba = image.convert("RGBA")
    width, height = rgba.size
    pixels = rgba.load()
    if light_page:
        edge_colors: Counter[tuple[int, int, int]] = Counter()
        for x in range(width):
            edge_colors.update([pixels[x, 0][:3], pixels[x, height - 1][:3]])
        for y in range(height):
            edge_colors.update([pixels[0, y][:3], pixels[width - 1, y][:3]])
        light_colors = [color for color in edge_colors if min(color) >= 180]
        bg = max(light_colors, key=edge_colors.get) if light_colors else None
        if bg is None:
            bg = tuple(sum(c[i] for c in [pixels[1, 1], pixels[width - 2, 1], pixels[1, height - 2], pixels[width - 2, height - 2]]) // 4 for i in range(3))
    else:
        corners = [pixels[1, 1], pixels[width - 2, 1], pixels[1, height - 2], pixels[width - 2, height - 2]]
        bg = tuple(sum(c[i] for c in corners) // len(corners) for i in range(3))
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


def quantize_rgba(image: Image.Image) -> Image.Image:
    alpha = image.getchannel("A")
    rgb = image.convert("RGB").quantize(colors=PALETTE_COLORS, method=Image.Quantize.FASTOCTREE).convert("RGB")
    transparent_mask = alpha.point(lambda value: 255 if value == 0 else 0)
    rgb.paste((0, 0, 0), (0, 0, rgb.width, rgb.height), transparent_mask)
    rgba = rgb.convert("RGBA")
    rgba.putalpha(alpha)
    return rgba


def quantize_rgb(image: Image.Image) -> Image.Image:
    return image.convert("RGB").quantize(colors=PALETTE_COLORS, method=Image.Quantize.FASTOCTREE).convert("RGB")


def resize_height(image: Image.Image, height: int) -> Image.Image:
    width = max(1, round(image.width * height / image.height))
    return image.resize((width, height), Image.Resampling.NEAREST)


def resize_width(image: Image.Image, width: int) -> Image.Image:
    height = max(1, round(image.height * width / image.width))
    return image.resize((width, height), Image.Resampling.NEAREST)


def add_transparent_border(image: Image.Image, border: int = 1) -> Image.Image:
    canvas = Image.new("RGBA", image.size, (0, 0, 0, 0))
    content = image.resize((image.width - border * 2, image.height - border * 2), Image.Resampling.NEAREST)
    canvas.paste(content, (border, border), content)
    return canvas


def fit_preview(image: Image.Image, max_width: int, max_height: int) -> Image.Image:
    preview = image.copy()
    preview.thumbnail((max_width, max_height), Image.Resampling.NEAREST)
    return preview


def write_texture_meta(path: Path, has_alpha: bool) -> None:
    relative = path.relative_to(ROOT).as_posix()
    uuid_value = stable_uuid(relative)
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
                    "wrapModeS": "clamp",
                    "wrapModeT": "clamp",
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
            "hasAlpha": has_alpha,
            "redirect": texture_uuid,
        },
    }
    write_json(path.with_suffix(path.suffix + ".meta"), meta)


def write_folder_meta(path: Path) -> None:
    relative = path.relative_to(ROOT).as_posix()
    meta = {
        "ver": "1.2.0",
        "importer": "directory",
        "imported": True,
        "uuid": stable_uuid(relative),
        "files": [],
        "subMetas": {},
        "userData": {},
    }
    write_json(path.with_suffix(path.suffix + ".meta"), meta)


def cell_box(sheet: Image.Image, index: int, margin: int = 32) -> tuple[int, int, int, int]:
    width, height = sheet.size
    cell_w, cell_h = width / 5, height / 2
    col, row = index % 5, index // 5
    return (
        int(col * cell_w) + margin,
        int(row * cell_h) + margin,
        int((col + 1) * cell_w) - margin,
        int((row + 1) * cell_h) - margin,
    )


def make_source_review(sheet: Image.Image, batch: str, output: Path) -> None:
    canvas = Image.new("RGB", (1000, 700), "#F7E9CE")
    draw = ImageDraw.Draw(canvas)
    font = ImageFont.truetype(str(FONT), 20)
    for index in range(10):
        col, row = index % 5, index // 5
        box = cell_box(sheet, index, 32)
        cell = sheet.crop(box)
        preview = fit_preview(cell, 180, 270)
        x = col * 200 + (200 - preview.width) // 2
        y = row * 350 + 20
        canvas.paste(preview, (x, y))
        draw.text((col * 200 + 82, row * 350 + 300), f"{batch}-{index + 1:02d}", font=font, fill="#2D2119")
    canvas.save(output, optimize=True)


def make_contact_sheet(records: list[dict], output: Path, batch: str) -> None:
    columns = 5
    rows = math.ceil(len(records) / columns)
    canvas = Image.new("RGB", (columns * 260, rows * 310), "#102428")
    draw = ImageDraw.Draw(canvas)
    font = ImageFont.truetype(str(FONT), 17)
    small_font = ImageFont.truetype(str(FONT), 13)
    for index, record in enumerate(records):
        col, row = index % columns, index // columns
        x, y = col * 260, row * 310
        draw.rounded_rectangle((x + 8, y + 8, x + 252, y + 302), radius=10, fill="#F7E9CE", outline="#D8B97E", width=2)
        image = Image.open(ROOT / record["game"]).convert("RGBA")
        preview = fit_preview(image, 220, 190)
        canvas.paste(preview, (x + (260 - preview.width) // 2, y + 20), preview)
        mini = resize_height(image, 32)
        canvas.paste(mini, (x + 18, y + 232), mini)
        draw.text((x + 18, y + 274), record["label"], font=font, fill="#2D2119")
        draw.text((x + 18, y + 294), f"{record['width']}×{record['height']} · {record['id']}", font=small_font, fill="#6F5A43")
    canvas.save(output, optimize=True)


def render_module(path: Path, resource_paths: dict[str, str], fallbacks: dict[str, str]) -> None:
    lines = [
        "/** B01/B02/B03/B06 engine-ready resource paths. Missing assets must degrade through fallbacks. */",
        "export const B01_B06_RESOURCE_PATHS = Object.freeze({",
    ]
    for key, value in resource_paths.items():
        lines.append(f'  "{key}": "{value}",')
    lines.extend(["} as const);", "", "export const B01_SCENE_CARD_PATHS = Object.freeze({"])
    for key, value in B01_SCENE_CARD_PATHS.items():
        lines.append(f'  "{key}": "{value}",')
    lines.extend(["} as const);", "", "export const B01_SCENE_CARD_FALLBACKS = Object.freeze({"])
    for key, value in B01_SCENE_CARD_FALLBACKS.items():
        lines.append(f'  "{key}": "{value}",')
    lines.extend(["} as const);", "", "export const B01_B06_FALLBACKS = Object.freeze({"])
    for key, value in fallbacks.items():
        lines.append(f'  "{key}": "{value}",')
    lines.extend([
        "} as const);",
        "",
        "export type B01B06ResourceId = keyof typeof B01_B06_RESOURCE_PATHS;",
        "",
    ])
    path.write_text("\n".join(lines), encoding="utf-8")
    relative = path.relative_to(ROOT).as_posix()
    write_json(path.with_suffix(path.suffix + ".meta"), {
        "ver": "4.0.24",
        "importer": "typescript",
        "imported": True,
        "uuid": stable_uuid(relative),
        "files": [],
        "subMetas": {},
        "userData": {},
    })


def main() -> None:
    all_records: dict[str, list[dict]] = {}
    resource_paths: dict[str, str] = {}
    fallbacks: dict[str, str] = {}
    group_summaries: list[dict] = []

    for group in GROUPS:
        batch = group["batch"]
        sheet_path = SOURCE_DIR / group["sheet"]
        sheet = Image.open(sheet_path).convert("RGB")
        out_source = OUT_ROOT / batch.lower()
        out_game = GAME_ROOT / batch.lower()
        out_source.mkdir(parents=True, exist_ok=True)
        out_game.mkdir(parents=True, exist_ok=True)
        write_folder_meta(out_game)
        make_source_review(sheet, batch, out_source / "source-cell-review.png")

        records: list[dict] = []
        asset_summaries: list[dict] = []
        for index, item in enumerate(group["assets"]):
            slug, label, resource_id, integration, note, fallback = item
            if group["mode"] == "background":
                box = cell_box(sheet, index, 32)
                asset = sheet.crop(box).convert("RGB")
                target_ratio = 9 / 16
                if asset.width / asset.height > target_ratio:
                    new_width = round(asset.height * target_ratio)
                    left = (asset.width - new_width) // 2
                    asset = asset.crop((left, 0, left + new_width, asset.height))
                else:
                    new_height = round(asset.width / target_ratio)
                    top = (asset.height - new_height) // 2
                    asset = asset.crop((0, top, asset.width, top + new_height))
                asset = quantize_rgb(asset)
                variants = [(720, 1280), (360, 640)]
                primary_name = f"{slug}-720x1280.png"
                has_alpha = False
            else:
                box = group["boxes"][index]
                asset = remove_background(sheet.crop(box), group.get("threshold", 32), light_page=batch == "B02")
                asset = quantize_rgba(asset)
                if batch == "B02":
                    variants = [(32, "h"), (64, "h"), (128, "h"), (720, "w")]
                    primary_name = f"{slug}-720w.png"
                else:
                    variants = [(32, "h"), (64, "h"), (128, "h")]
                    primary_name = f"{slug}-128h.png"
                has_alpha = True

            for variant in variants:
                if group["mode"] == "background":
                    width, height = variant
                    output = asset.resize((width, height), Image.Resampling.NEAREST)
                    name = f"{slug}-{width}x{height}.png"
                    size_label = f"{width}x{height}"
                else:
                    size, axis = variant
                    output = resize_height(asset, size) if axis == "h" else resize_width(asset, size)
                    output = add_transparent_border(output, 1)
                    name = f"{slug}-{size}{axis}.png"
                    size_label = f"{size}{axis}"
                source_path = out_source / name
                game_path = out_game / name
                output.save(source_path, optimize=True)
                output.save(game_path, optimize=True)
                write_texture_meta(game_path, has_alpha)
                records.append({
                    "id": resource_id,
                    "label": label,
                    "slug": slug,
                    "sourceIndex": index + 1,
                    "sourceBox": list(box),
                    "sizeLabel": size_label,
                    "width": output.width,
                    "height": output.height,
                    "alpha": has_alpha,
                    "paletteColors": PALETTE_COLORS,
                    "source": source_path.relative_to(ROOT).as_posix(),
                    "game": game_path.relative_to(ROOT).as_posix(),
                    "bytes": game_path.stat().st_size,
                    "sha256": sha256(game_path),
                    "suggestedIntegration": integration,
                    "note": note,
                })

            primary_record = next(record for record in records if record["slug"] == slug and record["game"].endswith(primary_name))
            resource_paths[resource_id] = "v0.5/formal/" + batch.lower() + "/" + primary_name[:-4]
            fallbacks[resource_id] = fallback
            asset_summaries.append({
                "id": resource_id,
                "label": label,
                "slug": slug,
                "sourceIndex": index + 1,
                "sourceBox": list(box),
                "primary": primary_record["game"],
                "dimensions": [primary_record["width"], primary_record["height"]],
                "suggestedIntegration": integration,
                "note": note,
                "fallback": fallback,
            })

        primary_size = {"B01": "720x1280", "B02": "720w", "B03": "128h", "B06": "128h"}[batch]
        primary_records = [r for r in records if r["sizeLabel"] == primary_size]
        make_contact_sheet(primary_records, out_source / "contact-sheet.png", batch)
        manifest = {
            "schemaVersion": 1,
            "batch": batch,
            "title": group["title"],
            "source": sheet_path.relative_to(ROOT).as_posix(),
            "styleId": "furnace-city-bright-pastoral-pixel",
            "mode": group["mode"],
            "sizes": ["720x1280", "360x640"] if group["mode"] == "background" else (["32h", "64h", "128h", "720w"] if batch == "B02" else ["32h", "64h", "128h"]),
            "paletteColors": PALETTE_COLORS,
            "filterMode": "nearest",
            "backgroundRemoval": "none; opaque page background" if group["mode"] == "background" else "edge flood fill with calibrated source boxes",
            "contactSheet": (out_source / "contact-sheet.png").relative_to(ROOT).as_posix(),
            "sourceCellReview": (out_source / "source-cell-review.png").relative_to(ROOT).as_posix(),
            "assets": asset_summaries,
            "files": records,
        }
        write_json(out_source / "manifest.json", manifest)
        all_records[batch] = records
        group_summaries.append({
            "batch": batch,
            "title": group["title"],
            "logicalAssets": len(group["assets"]),
            "pngFiles": len(records),
            "resourceIds": [a[2] for a in group["assets"]],
        })

    render_module(ROOT / "game/assets/scripts/data/asset-bundles-b01-b06.ts", resource_paths, fallbacks)
    summary = {
        "ok": True,
        "groups": group_summaries,
        "logicalAssets": sum(len(group["assets"]) for group in GROUPS),
        "pngFiles": sum(len(records) for records in all_records.values()),
        "resourceIds": len(resource_paths),
        "gameDirs": [f"game/assets/v05/formal/{group['batch'].lower()}" for group in GROUPS],
    }
    print(json.dumps(summary, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
