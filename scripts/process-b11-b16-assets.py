from __future__ import annotations

import hashlib
import json
import math
import uuid
from collections import Counter, deque
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parents[1]
SOURCE_ROOT = ROOT / "assets-source/furnace-fire/assets/asset-batch-20261209"
OUT_ROOT = SOURCE_ROOT / "processed"
GAME_ROOT = ROOT / "game/assets/v05/formal"
FONT = ROOT / "game/assets/v05/fonts/NotoSansSC-Subset-Regular-cocos.ttf"
SIZES = (32, 64, 128)
STYLE_ID = "furnace-city-bright-pastoral-pixel"

# Visible objects are authoritative. B11/B14/B16 differ from the prompt grid and
# deliberately split composite cells into separately addressable objects.
SPECS = [
    # batch, cell (0-based), slug, stable id, label, shape, fallback, integration, note
    ("b11", 0, "card-coal", "v05.card.tiantan", "添炭卡", "wide", "card_tiantan", "改炉卡选择/订单构筑页", "可见焦炭与添炭动作，校准为添炭卡。"),
    ("b11", 1, "card-water", "v05.card.huanshui", "换水卡", "wide", "card_huanshui", "改炉卡选择/订单构筑页", "可见循环水纹，校准为换水卡。"),
    ("b11", 2, "card-seal", "v05.card.fenglu", "封炉卡", "wide", "card_fenglu", "改炉卡选择/订单构筑页", "可见炉门，校准为封炉卡。"),
    ("b11", 3, "card-helper", "v05.card.qingbangshou", "请帮手卡", "wide", "card_qingbangshou", "改炉卡选择/订单构筑页", "可见人物盾牌，校准为请帮手卡。"),
    ("b11", 4, "drop-multiball", "v05.drop.multi", "多球落物组", "square", "drop_spark", "战斗落物生成/图鉴说明", "整组保留多球语义；不把组内小球误当独立掉落。"),
    ("b11", 5, "drop-delay", "v05.drop.slow", "缓时落物（钟形样张）", "square", "drop_water", "战斗缓时落物", "样张为钟与火球，未见时钟；按可见对象记录，语义仍需补材确认。"),
    ("b11", 6, "drop-shield", "v05.drop.shield", "护盾落物", "square", "drop_tongs", "战斗护盾落物", "可见球体防护罩，校准为护盾落物。"),
    ("b11", 7, "drop-wide", "v05.drop.wide", "宽板落物（木箱样张）", "square", "drop_charcoal", "战斗宽板落物", "样张为木箱，不是宽挡板；禁止把木箱冒充宽板，接入前需补材。"),
    ("b11", 8, "item-ember-group", "v05.item.ember.group", "余火球道具组", "square", "ball_ember", "宝箱装备/道具组展示", "火球与环绕火星的完整组合。"),
    ("b11", 8, "item-ember-core", "v05.item.ember.core", "余火球道具核心", "square", "ball_ember", "宝箱装备单件展示", "从第9格按最大连通对象拆出火球核心。"),
    ("b11", 8, "item-ember-sparks", "v05.item.ember.sparks", "余火球环绕火星", "square", "particle_spark", "装备特效/战斗粒子", "第9格去除核心后的环绕火星，保留相对位置。"),
    ("b11", 9, "item-tongs-group", "v05.item.tongs.group", "老火钳道具组", "square", "paddle_old_tongs", "宝箱装备/道具组展示", "左右火钳的完整组合。"),
    ("b11", 9, "item-tongs-left", "v05.item.tongs.left", "老火钳左钳", "square", "paddle_old_tongs", "装备单件/拖尾研究", "从第10格按横向连通对象拆出左钳。"),
    ("b11", 9, "item-tongs-right", "v05.item.tongs.right", "老火钳右钳", "square", "paddle_old_tongs", "装备单件/拖尾研究", "从第10格按横向连通对象拆出右钳。"),
    ("b13", 0, "particle-spark", "v05.fx.spark", "星火粒子", "square", "particle_spark", "战斗命中/余火粒子", "低密度星火组。"),
    ("b13", 1, "particle-smoke", "v05.fx.smoke", "暖灰烟雾", "square", "particle_spark", "炉具/战斗烟雾", "整团烟雾保留，适合低透明度叠加。"),
    ("b13", 2, "particle-debris", "v05.fx.debris", "砖块碎片", "square", "brick_normal", "砖块破碎粒子", "多碎片组合，运行时按粒子数量抽取。"),
    ("b13", 3, "trail-ember", "v05.fx.trail", "余火球拖尾", "square", "icon_fire", "余火球拖尾", "短拖尾与球体方向一致。"),
    ("b13", 4, "hit-star", "v05.fx.hit", "命中星芒", "square", "particle_spark", "命中反馈", "短促星芒，不遮挡操作。"),
    ("b13", 5, "whitehot-edge", "v05.fx.whitehot", "白热边缘光", "square", "icon_fire", "余火球白热状态", "月牙边缘光，叠加使用。"),
    ("b13", 6, "overdrive-ring", "v05.fx.overdrive", "超载暖光环", "square", "icon_fire", "超载阶段核心/球体", "完整暖金环。"),
    ("b13", 7, "furnace-collapse", "v05.fx.collapse", "炉纹收拢", "square", "fire_mark_full", "击核收束/核心反馈", "螺旋炉纹组合。"),
    ("b13", 8, "boss-flash", "v05.fx.bossFlash", "Boss 阶段爆闪", "square", "icon_fire", "Boss 阶段切换", "高频短闪，接入需限制亮度与时长。"),
    ("b13", 9, "drop-ring", "v05.fx.dropRing", "落物光环", "square", "lantern_on", "落物出生提示", "横向椭圆光环。"),
    ("b14", 0, "result-success", "v05.result.success", "成功结算插画", "background", "bg_shop", "成功结算页背景/主视觉层", "透明 720x1280 页面画布；器物居中，不拉伸。"),
    ("b14", 1, "result-fail", "v05.result.fail", "失败结算插画", "background", "bg_gameplay", "失败结算页背景/主视觉层", "透明 720x1280 页面画布；冷炉与烟居中，不拉伸。"),
    ("b14", 2, "tutorial-drag", "v05.tutorial.drag", "拖动引导", "wide", "panel_frame", "首次战斗拖动引导", "手指与轨迹提示。"),
    ("b14", 3, "tutorial-core", "v05.tutorial.core", "击核引导", "wide", "panel_frame", "首次战斗击核引导", "手指点击炉心星芒。"),
    ("b14", 4, "tutorial-cards", "v05.tutorial.cards", "改炉引导", "wide", "panel_frame", "首次改炉引导", "炉具替换箭头。"),
    ("b14", 5, "layout-wall", "v05.layout.wall", "墙布局缩略图", "wide", "panel_frame", "关卡选择/战斗预览", "可见砖阵墙布局。"),
    ("b14", 6, "layout-gate", "v05.layout.gate", "门布局缩略图", "wide", "panel_frame", "关卡选择/战斗预览", "可见门洞砖阵。"),
    ("b14", 7, "layout-spiral", "v05.layout.spiral", "旋布局缩略图", "wide", "panel_frame", "关卡选择/战斗预览", "可见圆形旋涡砖阵。"),
    ("b14", 8, "banner-chapter", "v05.banner.chapter", "章节横幅", "wide", "panel_frame", "章节过场页头", "第9格上半横幅；与第10格原提示对象分离。"),
    ("b14", 8, "banner-lamps", "v05.banner.lamps", "灯市横幅", "wide", "panel_frame", "灯市街过场页头", "第9格下半横幅；样张将两张横幅合并在一格。"),
    ("b15", 0, "codex-denggou", "v05.codex.ware.denggou", "图鉴灯钩", "square", "ware_denggou", "25 件器物图鉴大图", "B15 重新绘制的灯钩，语义与 B07 一致。"),
    ("b15", 1, "codex-dengjia", "v05.codex.ware.dengjia", "图鉴灯架", "square", "ware_dengjia", "25 件器物图鉴大图", "B15 重新绘制的灯架。"),
    ("b15", 2, "codex-dengzhaotuo", "v05.codex.ware.dengzhaotuo", "图鉴灯罩托", "square", "ware_dengzhaotuo", "25 件器物图鉴大图", "B15 重新绘制的灯罩托。"),
    ("b15", 3, "codex-lihua", "v05.codex.ware.lihua", "图鉴犁铧", "square", "ware_lihua", "25 件器物图鉴大图", "B15 重新绘制的犁铧。"),
    ("b15", 4, "codex-xiaotongzhong", "v05.codex.ware.xiaotongzhong", "图鉴小铜钟", "square", "ware_xiaotongzhong", "25 件器物图鉴大图", "B15 重新绘制的小铜钟。"),
    ("b15", 5, "fire-mark-full", "v05.codex.fire.full", "完整火纹标记", "square", "fire_mark_full", "图鉴发现状态/分享卡", "完整火纹与星芒边框。"),
    ("b15", 6, "fire-mark-shallow", "v05.codex.fire.shallow", "浅纹标记", "square", "fire_mark_shallow", "图鉴未发现状态/分享卡", "浅色轮廓火纹。"),
    ("b15", 7, "skin-ember", "v05.skin.ember", "余火纹皮肤", "wide", "paddle_old_tongs", "挡板皮肤选择/装备预览", "独立横向挡板皮肤，未与另两款合并。"),
    ("b15", 8, "skin-gold", "v05.skin.gold", "流金皮肤", "wide", "paddle_old_tongs", "挡板皮肤选择/装备预览", "独立横向挡板皮肤。"),
    ("b15", 9, "skin-heart", "v05.skin.heart", "不熄炉心皮肤", "wide", "paddle_old_tongs", "挡板皮肤选择/装备预览", "独立横向挡板皮肤。"),
    ("b16", 0, "share-card", "v05.ui.share.card", "分享卡模板", "background", "panel_frame", "纪录/成绩分享卡片", "透明 720x1280 页面画布；保留卡面，不包含真实分享文本。"),
    ("b16", 1, "title-stamp", "v05.ui.title.stamp", "过场标题印章", "square", "fire_mark_full", "章节/过场标题中心", "炉火纹章印章。"),
    ("b16", 2, "header-scenes", "v05.ui.header.scenes", "场景大厅页头", "wide", "panel_frame", "场景订单大厅页头", "炉具图标与横向信息槽。"),
    ("b16", 3, "header-furnace", "v05.ui.header.furnace", "炉具铺页头", "wide", "panel_frame", "炉具铺页头", "炉具图标阵列与横向信息槽。"),
    ("b16", 4, "setting-sound", "v05.ui.setting.sound", "声音设置行", "wide", "icon_fire", "设置页声音开关/音量", "保留滑杆与开关槽，运行时叠加真实数值。"),
    ("b16", 4, "setting-vibration", "v05.ui.setting.vibration", "震动设置行", "wide", "icon_fire", "设置页震动开关/强度", "保留滑杆与开关槽。"),
    ("b16", 5, "setting-feedback", "v05.ui.setting.feedback", "反馈强度设置行", "wide", "icon_fire", "设置页反馈强度", "保留三档色块与开关槽。"),
    ("b16", 6, "panel-help", "v05.ui.panel.help", "玩法说明面板", "square", "panel_frame", "设置/帮助说明", "信息行均为伪文字槽，不识别为真实文案。"),
    ("b16", 7, "notice-warning", "v05.ui.notice.warning", "提示面板", "wide", "panel_frame", "通用警告/提示", "第8格上半提示面板，按可见对象拆分。"),
    ("b16", 7, "notice-error", "v05.ui.notice.error", "错误面板", "wide", "panel_frame", "通用错误/重试", "第8格下半错误面板，按可见对象拆分。"),
    ("b16", 8, "empty-state", "v05.ui.empty", "空状态/加载占位", "square", "panel_frame", "图鉴/纪录空状态、加载占位", "火焰图标与信息槽为静态占位，加载动画由代码实现。"),
]


def color_distance(a: tuple[int, int, int], b: tuple[int, int, int]) -> float:
    return math.sqrt(sum((x - y) ** 2 for x, y in zip(a, b)))


def remove_background(image: Image.Image, threshold: int = 42) -> Image.Image:
    """Remove only edge-connected sheet background; enclosed panel fills survive."""
    rgba = image.convert("RGBA")
    width, height = rgba.size
    pixels = rgba.load()
    # Some crops touch a panel at the top; corner averaging then mistakes the
    # panel for background. The dominant edge color is the sheet background.
    edge_colors = []
    for x in range(width):
        edge_colors.append(tuple(pixels[x, 0][:3]))
        edge_colors.append(tuple(pixels[x, height - 1][:3]))
    for y in range(height):
        edge_colors.append(tuple(pixels[0, y][:3]))
        edge_colors.append(tuple(pixels[width - 1, y][:3]))
    bg = Counter(edge_colors).most_common(1)[0][0]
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


def connected_components(image: Image.Image, min_area: int = 24) -> list[Image.Image]:
    alpha = image.getchannel("A")
    width, height = alpha.size
    pixels = alpha.load()
    visited = bytearray(width * height)
    components: list[Image.Image] = []
    for y in range(height):
        for x in range(width):
            idx = y * width + x
            if visited[idx] or pixels[x, y] < 24:
                continue
            queue = deque([(x, y)])
            visited[idx] = 1
            points: list[tuple[int, int]] = []
            while queue:
                cx, cy = queue.popleft()
                points.append((cx, cy))
                for dy in (-1, 0, 1):
                    for dx in (-1, 0, 1):
                        nx, ny = cx + dx, cy + dy
                        if nx < 0 or ny < 0 or nx >= width or ny >= height:
                            continue
                        nidx = ny * width + nx
                        if visited[nidx] or pixels[nx, ny] < 24:
                            continue
                        visited[nidx] = 1
                        queue.append((nx, ny))
            if len(points) < min_area:
                continue
            xs = [p[0] for p in points]
            ys = [p[1] for p in points]
            components.append(image.crop((min(xs), min(ys), max(xs) + 1, max(ys) + 1)))
    return components


def keep_position(image: Image.Image, components: list[Image.Image]) -> Image.Image:
    """Recompose selected components at their source-relative positions."""
    if not components:
        raise RuntimeError("No visible components to retain")
    alpha = Image.new("L", image.size, 0)
    for component in components:
        box = component.getchannel("A").getbbox()
        if box is None:
            continue
        # Components are crops; locate by exact alpha mask in the source image.
        cp = component.getchannel("A")
        found = None
        for y in range(image.height - component.height + 1):
            for x in range(image.width - component.width + 1):
                if image.crop((x, y, x + component.width, y + component.height)).getchannel("A").tobytes() == cp.tobytes():
                    found = (x, y)
                    break
            if found:
                break
        if found:
            alpha.paste(cp, found)
    result = image.copy()
    result.putalpha(alpha)
    bbox = result.getbbox()
    return result.crop(bbox) if bbox else result


def split_horizontal(image: Image.Image) -> list[Image.Image]:
    alpha = image.getchannel("A")
    row_counts = [sum(1 for value in alpha.crop((0, y, alpha.width, y + 1)).get_flattened_data() if value >= 24) for y in range(alpha.height)]
    # Two stacked panels can leave opposing border pixels in the gap. Treat a
    # low-coverage valley as separation instead of requiring literal zero alpha.
    empty_threshold = max(12, int(alpha.width * 0.15))
    bands: list[tuple[int, int]] = []
    start = None
    for y, count in enumerate(row_counts + [0]):
        if count >= empty_threshold and start is None:
            start = y
        elif count < empty_threshold and start is not None:
            if y - start >= 3:
                bands.append((start, y))
            start = None
    if len(bands) < 2:
        raise RuntimeError("Expected vertically separated visible objects")
    # Internal panel slots may create extra valleys. The widest valley separates
    # the two actual stacked objects; retain all smaller internal gaps.
    split_at = max(range(len(bands) - 1), key=lambda i: bands[i + 1][0] - bands[i][1])
    upper = image.crop((0, 0, image.width, bands[split_at][1]))
    lower = image.crop((0, bands[split_at + 1][0], image.width, image.height))
    return [upper.crop(upper.getbbox()), lower.crop(lower.getbbox())]


def split_vertical(image: Image.Image) -> list[Image.Image]:
    components = [c for c in connected_components(image) if c.width > 8 and c.height > 8]
    if len(components) < 2:
        raise RuntimeError("Expected horizontally separated tongs")
    components.sort(key=lambda item: item.width * item.height, reverse=True)
    selected = components[:2]
    selected.sort(key=lambda item: item.getchannel("A").getbbox()[0] if item.getchannel("A").getbbox() else 0)
    # Crops have local coordinates; use component centroid order via matching masks.
    def source_x(component: Image.Image) -> int:
        cp = component.getchannel("A").tobytes()
        for y in range(image.height - component.height + 1):
            for x in range(image.width - component.width + 1):
                if image.crop((x, y, x + component.width, y + component.height)).getchannel("A").tobytes() == cp:
                    return x
        return 0
    selected.sort(key=source_x)
    return selected


B16_BOXES = [
    (100, 60, 620, 820), (730, 140, 940, 760), (1125, 420, 1405, 525),
    (1570, 240, 1970, 580), (2140, 150, 2410, 810), (90, 960, 450, 1220),
    (590, 930, 930, 1410), (1090, 930, 1420, 1530), (1580, 950, 1970, 1470),
]


def cell_box(sheet: Image.Image, index: int, batch: str = "") -> tuple[int, int, int, int]:
    if batch == "b16":
        return B16_BOXES[index]
    width, height = sheet.size
    cell_w, cell_h = width // 5, height // 2
    col, row = index % 5, index // 5
    mx, my = int(cell_w * 0.15), int(cell_h * 0.11)
    # Stay strictly inside the generated cell frame. Otherwise enclosed sheet
    # background survives flood fill and visually merges adjacent objects.
    return (col * cell_w + mx + 10, row * cell_h + my + 10, (col + 1) * cell_w - mx - 10, (row + 1) * cell_h - my - 10)



def extract_rectangular_panel(image: Image.Image) -> Image.Image:
    """Keep the complete UI card, including its light enclosed fill."""
    rgb = image.convert("RGB")
    bbox = rgb.convert("L").point(lambda value: 255 if value < 175 else 0).getbbox()
    if not bbox:
        raise RuntimeError("Rectangular panel border not found")
    left, top = max(0, bbox[0] - 3), max(0, bbox[1] - 3)
    right, bottom = min(rgb.width, bbox[2] + 3), min(rgb.height, bbox[3] + 3)
    cropped = rgb.crop((left, top, right, bottom)).convert("RGBA")
    mask = Image.new("L", cropped.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, cropped.width - 1, cropped.height - 1), radius=12, fill=255)
    cropped.putalpha(mask)
    return cropped


def split_dark_panels(image: Image.Image) -> list[Image.Image]:
    gray = image.convert("L")
    width, height = gray.size
    counts = [sum(1 for value in gray.crop((0, y, width, y + 1)).get_flattened_data() if value < 150) for y in range(height)]
    threshold = max(12, int(width * 0.10))
    bands: list[tuple[int, int]] = []
    start = None
    for y, count in enumerate(counts + [0]):
        if count >= threshold and start is None:
            start = y
        elif count < threshold and start is not None:
            if y - start >= 3:
                bands.append((start, y))
            start = None
    if len(bands) < 2:
        raise RuntimeError("Expected two dark-framed panels")
    split_at = max(range(len(bands) - 1), key=lambda i: bands[i + 1][0] - bands[i][1])
    return [image.crop((0, 0, width, bands[split_at][1])), image.crop((0, bands[split_at + 1][0], width, height))]


def fit(image: Image.Image, shape: str, size: int) -> Image.Image:
    if shape == "background":
        # Size is the output width; 720 is the separate page-scale master.
        width = size
        height = round(width * 1280 / 720)
        canvas = Image.new("RGBA", (width, height), (0, 0, 0, 0))
        image.thumbnail((width - max(1, round(width * 0.04)), height - max(1, round(height * 0.04))), Image.Resampling.NEAREST)
        canvas.paste(image, ((width - image.width) // 2, (height - image.height) // 2), image)
        return canvas
    if shape == "square":
        image = image.copy()
        image.thumbnail((size - 8, size - 8), Image.Resampling.NEAREST)
        canvas = Image.new("RGBA", (size, size), (0, 0, 0, 0))
        canvas.paste(image, ((size - image.width) // 2, (size - image.height) // 2), image)
        return canvas
    width = size
    height = max(1, round(image.height * size / image.width))
    return image.resize((width, height), Image.Resampling.NEAREST)


def write_meta(path: Path) -> None:
    relative = path.relative_to(ROOT).as_posix()
    uuid_value = str(uuid.uuid5(uuid.NAMESPACE_URL, "furnace-fire:" + relative))
    texture_uuid = uuid_value + "@6c48a"
    meta = {
        "ver": "1.0.27", "importer": "image", "imported": True, "uuid": uuid_value,
        "files": [".json", ".png"],
        "subMetas": {"6c48a": {
            "importer": "texture", "uuid": texture_uuid, "displayName": path.stem,
            "id": "6c48a", "name": "texture",
            "userData": {"wrapModeS": "clamp", "wrapModeT": "clamp", "minfilter": "nearest", "magfilter": "nearest", "mipfilter": "none", "anisotropy": 0, "isUuid": True, "imageUuidOrDatabaseUri": uuid_value, "visible": False},
            "ver": "1.0.22", "imported": True, "files": [".json"], "subMetas": {},
        }},
        "userData": {"type": "texture", "fixAlphaTransparencyArtifacts": False, "hasAlpha": True, "redirect": texture_uuid},
    }
    path.with_suffix(path.suffix + ".meta").write_text(json.dumps(meta, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def main() -> None:
    batches = ("b11", "b13", "b14", "b15", "b16")
    sheets = {batch: Image.open(SOURCE_ROOT / f"{batch.upper()}-batch-sheet.png").convert("RGB") for batch in batches}
    cells: dict[tuple[str, int], Image.Image] = {}
    for batch in batches:
        (OUT_ROOT / batch).mkdir(parents=True, exist_ok=True)
        (GAME_ROOT / batch).mkdir(parents=True, exist_ok=True)
    records: list[dict] = []
    logical: list[dict] = []
    previews: dict[str, list[tuple[str, str, Image.Image]]] = {batch: [] for batch in batches}
    specs_by_key = {(s[0], s[2]): s for s in SPECS}
    if len(specs_by_key) != len(SPECS):
        raise RuntimeError("Duplicate batch/slug specification")

    for spec in SPECS:
        batch, index, slug, resource_id, label, shape, fallback, integration, note = spec
        key = (batch, index)
        if key not in cells:
            raw = sheets[batch].crop(cell_box(sheets[batch], index, batch))
            if batch == "b16":
                if slug in ("title-stamp", "share-card"):
                    cleaned = remove_background(raw, 10 if slug == "share-card" else 42)
                    cells[key] = max(connected_components(cleaned), key=lambda item: item.width * item.height)
                elif slug in ("setting-sound", "setting-vibration", "notice-warning", "notice-error"):
                    parts = split_dark_panels(raw)
                    cells[key] = [extract_rectangular_panel(part) for part in parts]
                else:
                    cells[key] = extract_rectangular_panel(raw)
            else:
                cells[key] = remove_background(raw)
        asset = cells[key]
        derivation = f"{batch.upper()} cell {index + 1} visible object"
        if batch == "b16" and slug in ("setting-sound", "setting-vibration", "notice-warning", "notice-error"):
            parts = asset
            asset = parts[0 if slug in ("setting-sound", "notice-warning") else 1]
            derivation += "; complete dark-framed panel, light fill preserved"
        elif batch == "b14" and slug.startswith("layout-"):
            components = connected_components(asset)
            asset = max(components, key=lambda item: item.width * item.height)
            derivation += "; largest connected room object, sheet artifacts removed"
        elif slug == "item-ember-core":
            components = connected_components(asset)
            asset = max(components, key=lambda item: item.width * item.height)
            derivation += "; largest connected component"
        elif slug == "item-ember-sparks":
            components = connected_components(asset)
            largest = max(components, key=lambda item: item.width * item.height)
            retained = [c for c in components if c is not largest]
            asset = keep_position(asset, retained)
            derivation += "; all components except ember core"
        elif slug in ("item-tongs-left", "item-tongs-right"):
            components = split_vertical(asset)
            if len(components) != 2:
                raise RuntimeError(f"Expected two tongs, got {len(components)}")
            asset = components[0 if slug.endswith("left") else 1]
            derivation += "; left/right connected tong"
        elif slug in ("banner-chapter", "banner-lamps"):
            banners = split_horizontal(asset)
            if len(banners) != 2:
                raise RuntimeError(f"Expected two banners, got {len(banners)}")
            asset = banners[0 if slug == "banner-chapter" else 1]
            derivation += "; upper/lower banner"
        elif slug in ("setting-sound", "setting-vibration"):
            rows = split_horizontal(asset)
            if len(rows) != 2:
                raise RuntimeError(f"Expected two setting rows, got {len(rows)}")
            asset = rows[0 if slug == "setting-sound" else 1]
            derivation += "; upper/lower setting row"
        elif slug in ("notice-warning", "notice-error"):
            notices = split_horizontal(asset)
            if len(notices) != 2:
                raise RuntimeError(f"Expected two notice panels, got {len(notices)}")
            asset = notices[0 if slug == "notice-warning" else 1]
            derivation += "; upper/lower notice panel"
        base = fit(asset, shape, 128).quantize(colors=96, method=Image.Quantize.FASTOCTREE).convert("RGBA")
        files: list[dict] = []
        for size in SIZES:
            output = fit(base, shape, size)
            name = f"{slug}-{size}.png"
            source_path = OUT_ROOT / batch / name
            game_path = GAME_ROOT / batch / name
            output.save(source_path, optimize=True)
            output.save(game_path, optimize=True)
            write_meta(game_path)
            files.append({"size": size, "width": output.width, "height": output.height, "source": source_path.relative_to(ROOT).as_posix(), "game": game_path.relative_to(ROOT).as_posix(), "bytes": game_path.stat().st_size, "sha256": sha256(game_path)})
        if shape == "background":
            output = fit(base, shape, 720)
            name = f"{slug}-720x1280.png"
            source_path = OUT_ROOT / batch / name
            game_path = GAME_ROOT / batch / name
            output.save(source_path, optimize=True)
            output.save(game_path, optimize=True)
            write_meta(game_path)
            files.append({"size": "720x1280", "width": 720, "height": 1280, "source": source_path.relative_to(ROOT).as_posix(), "game": game_path.relative_to(ROOT).as_posix(), "bytes": game_path.stat().st_size, "sha256": sha256(game_path)})
        entry = {
            "id": resource_id, "batch": batch.upper(), "slug": slug, "label": label, "shape": shape,
            "fallback": fallback, "sourceCell": index + 1,
            "sourceBox": list(cell_box(sheets[batch], index, batch)), "derivation": derivation,
            "suggestedIntegration": integration, "knownGap": note, "files": files,
        }
        logical.append(entry)
        records.extend({"id": resource_id, "batch": batch.upper(), "slug": slug, **file} for file in files)
        previews[batch].append((slug, label, base))

    mapping_lines = [
        'import type { P0ResourceId } from "./asset-manifest";',
        "",
        "/** B11/B13/B14/B15/B16 visible-object resource paths. Extensionless Cocos paths; missing files degrade to P0 fallbacks. */",
        "export const B11_B16_RESOURCE_PATHS = {",
    ]
    fallback_lines = ["", "/** Stable fallback ids from asset-manifest.ts; do not alias unavailable objects to unrelated art. */", "export const B11_B16_FALLBACKS: Readonly<Record<keyof typeof B11_B16_RESOURCE_PATHS, P0ResourceId>> = {"]
    for entry in logical:
        primary = next((f for f in entry["files"] if f["size"] == (128 if entry["shape"] != "background" else "720x1280")), entry["files"][-1])
        mapping_lines.append(f'  "{entry["id"]}": "{Path(primary["game"]).as_posix()[len("game/assets/"):-4]}",')
        fallback_lines.append(f'  "{entry["id"]}": "{entry["fallback"]}",')
    mapping_lines.extend(["} as const;", "", "export type B11B16ResourceId = keyof typeof B11_B16_RESOURCE_PATHS;", "", "export function resolveB11B16Asset(id: string): { path: string; fallback: P0ResourceId } | undefined {", "  if (!(id in B11_B16_RESOURCE_PATHS)) return undefined;", "  const key = id as B11B16ResourceId;", "  return { path: B11_B16_RESOURCE_PATHS[key], fallback: B11_B16_FALLBACKS[key] };", "}", ""])
    fallback_lines.extend(["};", ""])
    bundle = ROOT / "game/assets/scripts/data/asset-bundles-b11-b16.ts"
    bundle.write_text("\n".join(mapping_lines + fallback_lines), encoding="utf-8")
    bundle_meta = {"ver": "4.0.24", "importer": "typescript", "imported": True, "uuid": str(uuid.uuid5(uuid.NAMESPACE_URL, "furnace-fire:asset-bundles-b11-b16.ts")), "files": [], "subMetas": {}, "userData": {}}
    bundle.with_suffix(".ts.meta").write_text(json.dumps(bundle_meta, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    for batch in batches:
        batch_entries = [entry for entry in logical if entry["batch"] == batch.upper()]
        batch_records = [record for record in records if record["batch"] == batch.upper()]
        manifest = {
            "schemaVersion": 1, "batch": batch.upper(), "source": f"assets-source/furnace-fire/assets/asset-batch-20261209/{batch.upper()}-batch-sheet.png",
            "sourceSha256": sha256(SOURCE_ROOT / f"{batch.upper()}-batch-sheet.png"), "styleId": STYLE_ID,
            "sizes": list(SIZES), "paletteColors": 96, "backgroundRemoval": "edge flood fill threshold 42",
            "logicalAssets": len(batch_entries), "files": batch_records, "assets": batch_entries,
            "mappingCalibration": "Visible object is authoritative over prompt labels; composites split only where separately useful.",
        }
        (OUT_ROOT / batch / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        folder_meta = {"ver": "1.2.0", "importer": "directory", "imported": True, "uuid": str(uuid.uuid5(uuid.NAMESPACE_URL, "furnace-fire:" + batch)), "files": [], "subMetas": {}, "userData": {}}
        (GAME_ROOT / batch / f"{batch}.meta").write_text(json.dumps(folder_meta, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        items = previews[batch]
        columns = 5
        rows = math.ceil(len(items) / columns)
        contact = Image.new("RGB", (columns * 240, rows * 210), "#102428")
        draw = ImageDraw.Draw(contact)
        font = ImageFont.truetype(str(FONT), 16)
        small_font = ImageFont.truetype(str(FONT), 12)
        for i, (slug, label, image) in enumerate(items):
            x, y = (i % columns) * 240, (i // columns) * 210
            draw.rounded_rectangle((x + 8, y + 8, x + 232, y + 202), radius=10, fill="#F7E9CE", outline="#D8B97E", width=2)
            preview = image.copy()
            preview.thumbnail((170, 120), Image.Resampling.NEAREST)
            contact.paste(preview, (x + (240 - preview.width) // 2, y + 20), preview)
            mini = fit(image, "wide" if image.width > image.height else "square", 32)
            contact.paste(mini, (x + 18, y + 152), mini)
            draw.text((x + 66, y + 160), label[:10], font=font, fill="#2D2119")
            draw.text((x + 66, y + 184), "32px / nearest", font=small_font, fill="#6F5A43")
        contact.save(OUT_ROOT / batch / "contact-sheet.png", optimize=True)

    report = {
        "schemaVersion": 1, "task": "task-2", "generatedAt": "2026-12-10",
        "batches": list(batches), "logicalAssets": len(logical), "gamePngFiles": len(records), "gameMetaFiles": len(records) + len(batches) + 1,
        "scriptPngFiles": len(records), "counts": {batch: {"logicalAssets": sum(1 for e in logical if e["batch"] == batch.upper()), "pngFiles": sum(1 for r in records if r["batch"] == batch.upper())} for batch in batches},
        "assets": logical, "files": records,
        "knownGaps": [
            "B11 slow drop is bell-shaped rather than a clock; B11 wide drop is a crate rather than a paddle. Do not enable these as final mechanics art until replacement.",
            "B11 multiball group remains composite by design; ember equipment and tongs are additionally split into addressable components.",
            "B14 last cell contains two banners and is split into chapter and lamps banners.",
            "B14 success/fail source art is a stove close-up rather than the requested customer-delivery story illustration; treat it as a placeholder hero layer.",
            "B16 visibly contains 11 objects across nine used cells; the tenth prompt cell has no separate object and is not fabricated.",
            "B16 help cell contains two notice panels and is split into warning and error panels.",
            "B15 source is a 5x2 horizontal sheet at 3200x1344, not the 2496x1696 dimensions of other batches.",
            "UI panels contain generated pseudo-text slots only; real labels, safe areas, touch targets and sharing text require runtime integration.",
            "No Cocos build, runtime screenshots, real-device checks or QR upload were performed by this asset task.",
        ],
    }
    report_path = ROOT / "_temp/b11-b16-report.json"
    report_path.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({"ok": True, "logicalAssets": len(logical), "gamePngFiles": len(records), "counts": report["counts"], "report": report_path.relative_to(ROOT).as_posix()}, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
