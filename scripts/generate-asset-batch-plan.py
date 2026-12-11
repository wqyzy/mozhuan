from __future__ import annotations

import csv
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DOCS = ROOT / "docs/design"
PROMPTS = ROOT / "assets-source/furnace-fire/prompts/asset-batches"

BATCHES = [
    {
        "id": "B01",
        "title": "场景与背景",
        "style": "明亮中国古代田园城镇、玩具感2.5D、16/32-bit像素、暖纸色天空、青绿远山、白墙黛瓦、木构石基、灯笼炉火、清晰剪影、有限色板、无文字无水印",
        "items": [
            ("店铺外立面", "首页/过场", "background", "v05.bg.storefront", "细节碎、入口引导弱"),
            ("铺内背景", "炉具铺/订单", "background", "v05.bg.shopInterior", "与战斗背景职责不清"),
            ("战斗背景", "战斗", "background", "v05.bg.battle", "上部砖阵区对比不足"),
            ("城镇图鉴背景", "图鉴", "background", "v05.bg.town", "背景细节干扰文字"),
            ("灯市街", "场景大厅/灯市街", "scene", "v05.scene.lantern-street", "场景辨识度不足"),
            ("古寺", "场景大厅/古寺", "scene", "v05.scene.ancient-temple", "与灯市街差异弱"),
            ("田园", "场景大厅/田园", "scene", "v05.scene.farmstead", "元素堆叠、主次弱"),
            ("绣坊", "场景大厅/绣坊", "scene", "v05.scene.embroidery-workshop", "识别度低"),
            ("渡口", "场景大厅/渡口", "scene", "v05.scene.ferry-crossing", "记忆点弱"),
            ("章节过渡背景", "过场/章节完成", "background", "code-drawn", "缺少统一章节视觉"),
        ],
    },
    {
        "id": "B02",
        "title": "面板与边框",
        "style": "深青底、黄铜细边、8px圆角、低噪声像素纹样、统一内外双层边框、温暖但克制、无文字无水印",
        "items": [
            ("主页面板", "全局", "panel", "v05.ui.panel", "边框生硬、装饰过多"),
            ("通用卡片框", "订单/炉具/图鉴", "panel", "v05.ui.card", "缺乏游戏感"),
            ("宽订单票券", "订单", "panel", "v05.ui.ticket.wide.*", "纸张感与像素风割裂"),
            ("高订单票券", "订单说明", "panel", "v05.ui.ticket.tall.*", "状态区分弱"),
            ("战斗HUD框", "战斗", "panel", "v05.ui.coreProgress", "信息密度高"),
            ("故事/对话框", "过场/Boss", "panel", "code-drawn", "样式不统一"),
            ("图鉴详情框", "图鉴", "panel", "code-drawn", "文字区与素材区混在一起"),
            ("套装奖励框", "图鉴", "panel", "code-drawn", "长文案拥挤"),
            ("库存道具卡", "宝箱与装备", "panel", "code-drawn", "小按钮与文字堆叠"),
            ("暂停覆盖面板", "战斗暂停", "panel", "code-drawn", "新组件需统一风格"),
        ],
    },
    {
        "id": "B03",
        "title": "按钮与交互组件",
        "style": "暖铜主按钮、深青次按钮、清晰按下/禁用/选中态、8px圆角、细金边、柔和内高光、无文字无水印",
        "items": [
            ("主按钮默认", "全局", "button", "v05.ui.button.primary", "与危险色接近"),
            ("主按钮按下", "全局", "button", "v05.ui.button.primary.pressed", "反馈不够清楚"),
            ("主按钮禁用", "全局", "button", "v05.ui.button.primary.disabled", "状态弱"),
            ("次按钮默认", "全局", "button", "v05.ui.button.secondary", "层次不足"),
            ("次按钮按下", "全局", "button", "v05.ui.button.secondary.pressed", "反馈不足"),
            ("次按钮禁用", "全局", "button", "v05.ui.button.secondary.disabled", "禁用态不清楚"),
            ("返回/幽灵按钮", "全局", "button", "v05.ui.button.ghost", "与背景对比弱"),
            ("左右切换箭头", "场景大厅", "button", "code-drawn", "框体生硬"),
            ("底部模块坞按钮", "首页", "button", "code-drawn", "图标与背景近似"),
            ("小动作按钮", "装备/兑换/分享", "button", "code-drawn", "尺寸小、层级弱"),
        ],
    },
    {
        "id": "B04",
        "title": "图标与小组件",
        "style": "统一2px像素描边、暖铜+米白+青绿配色、清晰语义剪影、32/64px均可见、无文字无水印",
        "items": [
            ("炉火图标", "全局", "icon", "v05.ui.icon.fire", "与其他图标风格不统一"),
            ("炉钱图标", "全局", "icon", "v05.ui.icon.coin", "金属感弱"),
            ("设置图标", "首页/设置", "icon", "v05.ui.icon.settings", "与背景对比低"),
            ("图鉴图标", "首页/图鉴", "icon", "v05.ui.icon.codex", "辨识度不足"),
            ("炉具图标", "首页/炉具铺", "icon", "v05.ui.icon.furnace", "与炉火图标混淆"),
            ("分享图标", "结算", "icon", "v05.ui.icon.share", "语义弱"),
            ("返回图标", "全局", "icon", "v05.ui.icon.back", "风格不统一"),
            ("日历图标", "旧逻辑/引导", "icon", "v05.ui.icon.calendar", "遗留风格"),
            ("场景地图图标", "场景大厅", "icon", "code-drawn", "缺少统一图标"),
            ("宝箱/装备图标", "场景宝箱", "icon", "code-drawn", "辨识度不足"),
        ],
    },
    {
        "id": "B05",
        "title": "标签、纹章与状态",
        "style": "形状+颜色双编码、五档品级灰度可区分、像素印章/刻度/锁形/勾选标识、无文字无水印",
        "items": [
            ("普通品级纹章", "订单/图鉴", "badge", "v05.ui.tier.1", "与精良接近"),
            ("精良品级纹章", "订单/图鉴", "badge", "v05.ui.tier.2", "颜色区分弱"),
            ("稀品级纹章", "订单/图鉴", "badge", "v05.ui.tier.3", "形状区分弱"),
            ("史诗品级纹章", "订单/图鉴", "badge", "v05.ui.tier.4", "与神话接近"),
            ("神话品级纹章", "订单/图鉴", "badge", "v05.ui.tier.5", "流光遮挡信息"),
            ("粗品/良品星级", "结算", "badge", "code-drawn", "星级表达单一"),
            ("精品/神品星级", "结算", "badge", "code-drawn", "层级不够醒目"),
            ("未解锁状态签", "订单/场景", "badge", "code-drawn", "只靠颜色"),
            ("当前/已完成状态签", "订单", "badge", "code-drawn", "状态混淆"),
            ("打法/顾客名牌", "订单/炉具", "badge", "code-drawn", "文字框堆叠"),
        ],
    },
    {
        "id": "B06",
        "title": "进度、计时与提示条",
        "style": "统一高度与分段、深青底槽、暖铜/青绿填充、像素刻度、数值区留白、无文字无水印",
        "items": [
            ("炉热条", "战斗", "progress", "code-drawn", "与核心HP层次弱"),
            ("核心HP条", "战斗/Boss", "progress", "v05.ui.coreProgress", "信息密度高"),
            ("场景进度点", "场景卡", "progress", "code-drawn", "点过小"),
            ("宝箱阈值分段", "场景订单", "progress", "code-drawn", "三档不清楚"),
            ("连击计数器", "战斗", "hud", "code-drawn", "数字层级弱"),
            ("计时器", "战斗", "hud", "code-drawn", "不醒目"),
            ("护盾层数", "战斗/Boss", "hud", "code-drawn", "与余火混淆"),
            ("超载倒计时", "战斗", "hud", "code-drawn", "颜色与危险接近"),
            ("通知/飘字", "全局", "feedback", "code-drawn", "容易遮挡"),
            ("新手提示条", "战斗", "feedback", "code-drawn", "文字框生硬"),
        ],
    },
    {
        "id": "B07",
        "title": "核心器物与炉具",
        "style": "中国古代铁器/铜器、明亮暖光、清晰轮廓、金属高光、磨损细节、玩具感2.5D、无文字无水印",
        "items": [
            ("灯钩", "订单/图鉴", "ware", "v05.ware.denggou", "轮廓简单"),
            ("灯架", "订单/图鉴", "ware", "v05.ware.dengjia", "与灯钩差异弱"),
            ("灯罩托", "订单/图鉴", "ware", "v05.ware.dengzhaotuo", "体量感不足"),
            ("犁铧", "订单/图鉴", "ware", "v05.ware.lihua", "像普通工具图标"),
            ("小铜钟", "订单/图鉴", "ware", "v05.ware.xiaotongzhong", "与Boss钟混淆"),
            ("分光锤", "炉具", "tool", "v05.tool.fengxiang", "与普通锤混淆"),
            ("错金錾", "炉具", "tool", "v05.tool.cuojinzhan", "细节不足"),
            ("官模", "炉具", "tool", "v05.tool.guanmo", "结构不清楚"),
            ("风箱", "炉具", "tool", "v05.tool.fenguangchui", "体量感弱"),
            ("炼器核心", "战斗", "core", "code-drawn", "需避免大方块感"),
        ],
    },
    {
        "id": "B08",
        "title": "场景器物 A",
        "style": "中国古代生活/寺院/农具、明亮田园像素风、统一金属与木质语言、清晰用途剪影、无文字无水印",
        "items": [
            ("提灯环", "灯市街", "ware", "v05.ware.scene-order-carry-lantern-ring", "细节少"),
            ("走马灯架", "灯市街", "ware", "v05.ware.scene-order-carousel-lamp-rack", "结构不清楚"),
            ("钟舌", "古寺", "ware", "v05.ware.scene-order-bell-clapper", "与金属件混淆"),
            ("磬槌", "古寺", "ware", "v05.ware.scene-order-qing-striker", "辨识度弱"),
            ("香炉", "古寺", "ware", "v05.ware.scene-order-incense-burner", "体量感不足"),
            ("佛前灯台", "古寺", "ware", "v05.ware.scene-order-buddhist-lamp-stand", "与香炉接近"),
            ("锄头", "田园", "ware", "v05.ware.scene-order-hoe", "场景融合弱"),
            ("镰刀", "田园", "ware", "v05.ware.scene-order-sickle", "轮廓普通"),
            ("耙子", "田园", "ware", "v05.ware.scene-order-rake", "细节碎"),
            ("水关钩", "渡口", "ware", "v05.ware.scene-order-sluice-hook", "用途不明"),
        ],
    },
    {
        "id": "B09",
        "title": "场景器物 B",
        "style": "中国古代绣坊/日用/渡口器物、明亮田园像素风、统一材质与暖光、清晰剪影、无文字无水印",
        "items": [
            ("线剪", "绣坊", "ware", "v05.ware.scene-order-thread-scissors", "与花剪混淆"),
            ("花剪", "绣坊", "ware", "v05.ware.scene-order-flower-scissors", "与线剪混淆"),
            ("手镜", "绣坊", "ware", "v05.ware.scene-order-hand-mirror", "装饰感不足"),
            ("发簪环", "绣坊", "ware", "v05.ware.scene-order-hairpin-ring", "体量感弱"),
            ("双喜镜", "绣坊", "ware", "v05.ware.scene-order-double-happiness-mirror", "纹样拥挤"),
            ("茶壶钩", "渡口", "ware", "v05.ware.scene-order-tea-lift", "用途不明"),
            ("钢索环", "渡口", "ware", "v05.ware.scene-order-cable-ring", "金属感弱"),
            ("锚链", "渡口", "ware", "v05.ware.scene-order-anchor-chain", "细节过碎"),
            ("锚钩", "渡口", "ware", "v05.ware.scene-order-anchor-hook", "与锚链脱节"),
            ("器物通用器坯", "战斗", "ware-blank", "v05.A11.*", "状态变化少"),
        ],
    },
    {
        "id": "B10",
        "title": "角色与顾客",
        "style": "Q版中国古代城乡居民、统一头身比、明亮服饰、清晰身份剪影、期待/满意/失望表情、无文字无水印",
        "items": [
            ("崔掌柜", "灯市街", "customer", "v05.customer.cui", "身份与表情弱"),
            ("铁匠学徒", "炉具铺", "customer", "v05.customer.tie", "与顾客区分不足"),
            ("守寺人", "古寺", "customer", "v05.customer.monastery", "叙事记忆点不足"),
            ("阿露", "场景订单", "customer", "v05.customer.alu", "服饰色彩杂"),
            ("童伯", "场景订单", "customer", "v05.customer.tongbo", "年龄感不足"),
            ("织坊师傅", "绣坊", "customer", "v05.customer.zhishi", "身份区分弱"),
            ("老侃", "扩展顾客", "customer", "v05.customer-extra.laokan", "复用感强"),
            ("丁九", "扩展顾客", "customer", "v05.customer-extra.dingjiu", "复用感强"),
            ("苏儿", "扩展顾客", "customer", "v05.customer-extra.suer", "复用感强"),
            ("柳仙子", "扩展顾客", "customer", "v05.customer-extra.liuxianzi", "复用感强"),
        ],
    },
    {
        "id": "B11",
        "title": "改炉卡、落物与装备道具",
        "style": "统一卡框与图标语言、暖铜/青绿/深红语义色、形状+颜色双编码、像素高光、无文字无水印",
        "items": [
            ("添炭卡", "战斗改炉", "card", "v05.card.tiantan", "火焰与其他特效混淆"),
            ("换水卡", "战斗改炉", "card", "v05.card.huanshui", "水墨感割裂"),
            ("封炉卡", "战斗改炉", "card", "v05.card.fenglu", "封印表现弱"),
            ("请帮手卡", "战斗改炉", "card", "v05.card.qingbangshou", "人物过小"),
            ("多球落物", "战斗", "drop", "code-drawn", "语义弱"),
            ("缓时落物", "战斗", "drop", "code-drawn", "语义弱"),
            ("护盾落物", "战斗", "drop", "code-drawn", "语义弱"),
            ("宽板落物", "战斗", "drop", "code-drawn", "语义弱"),
            ("余火球道具组", "宝箱与装备", "equipment", "code-drawn", "差异只在颜色"),
            ("老火钳道具组", "宝箱与装备", "equipment", "code-drawn", "差异只在颜色"),
        ],
    },
    {
        "id": "B12",
        "title": "战斗核心元素",
        "style": "高对比、清晰剪影、统一像素块面、深青工作台、暖铜/青绿/深红语义色、无文字无水印",
        "items": [
            ("余火球", "战斗", "combat", "code-drawn", "普通圆点感"),
            ("老火钳挡板", "战斗", "combat", "v05.A02.*", "材质层次弱"),
            ("料砖", "战斗", "brick", "v05.A04.*", "纹理杂"),
            ("夹灰器坯", "战斗", "brick", "v05.A05.*", "与料砖差异弱"),
            ("火眼器坯", "战斗", "brick", "v05.A07.*", "与料砖差异弱"),
            ("回弹砖", "战斗", "brick", "v05.A08.*", "与普通砖混淆"),
            ("护盾砖", "战斗/Boss", "brick", "v05.A10.*", "层级不清楚"),
            ("炼器核心", "战斗", "core", "code-drawn", "需圆形炉心表现"),
            ("小铜钟Boss", "Boss", "boss", "v05.boss.bell.phase*", "与订单器物混淆"),
            ("Boss护盾", "Boss", "boss", "v05.boss.shield.phase*", "透明感过强"),
        ],
    },
    {
        "id": "B13",
        "title": "粒子、拖尾与特效",
        "style": "低密度、短拖尾、边缘发光、不遮挡操作、统一暖金/青绿/深红、像素碎片、无文字无水印",
        "items": [
            ("星火粒子", "战斗", "fx", "v05.B01.*", "过散"),
            ("暖灰烟雾", "战斗/过场", "fx", "v05.B02.*", "遮挡背景"),
            ("砖块碎片", "战斗", "fx", "v05.B03.*", "尺寸过大"),
            ("余火球拖尾", "战斗", "fx", "v05.B04.*", "遮挡球路"),
            ("命中星芒", "战斗", "fx", "v05.B05.*", "反馈过强"),
            ("白热边缘光", "战斗", "fx", "v05.fx.whitehot", "遮住砖阵"),
            ("超载暖光环", "战斗", "fx", "v05.B07.*", "与危险色接近"),
            ("炉纹收拢", "战斗/结算", "fx", "v05.B06.*", "节奏不清楚"),
            ("Boss阶段爆闪", "Boss", "fx", "code-drawn", "过强"),
            ("落物光环", "战斗", "fx", "code-drawn", "与粒子混淆"),
        ],
    },
    {
        "id": "B14",
        "title": "结算、引导与布局缩略图",
        "style": "故事书情绪+像素UI、明确器物特写、顾客交付、场景灯光变化、统一暖光、无文字无水印",
        "items": [
            ("成功结算插画", "结算", "illustration", "v05.result.success", "情绪与层级不足"),
            ("失败结算插画", "结算", "illustration", "v05.result.fail", "偏灰、希望感不足"),
            ("拖动引导", "新手引导", "tutorial", "v05.tutorial.drag", "说明性强"),
            ("击核引导", "新手引导", "tutorial", "v05.tutorial.core", "说明性强"),
            ("改炉引导", "新手引导", "tutorial", "v05.tutorial.cards", "说明性强"),
            ("墙布局缩略图", "官模选择", "layout", "v05.layout.wall", "太小看不懂"),
            ("门布局缩略图", "官模选择", "layout", "v05.layout.gate", "太小看不懂"),
            ("旋布局缩略图", "官模选择", "layout", "v05.layout.spiral", "太小看不懂"),
            ("章节横幅", "章节完成", "banner", "v05.banner.chapter", "信息弱"),
            ("灯市横幅", "场景完成", "banner", "v05.banner.lamps", "装饰性强"),
        ],
    },
    {
        "id": "B15",
        "title": "图鉴、皮肤与分享",
        "style": "统一器物大图、火纹/浅纹状态、皮肤轮廓差异、分享卡预留安全区、明亮田园像素风、无文字无水印",
        "items": [
            ("图鉴灯钩", "图鉴", "codex", "v05.codex.ware.denggou", "与订单图标重复"),
            ("图鉴灯架", "图鉴", "codex", "v05.codex.ware.dengjia", "状态不足"),
            ("图鉴灯罩托", "图鉴", "codex", "v05.codex.ware.dengzhaotuo", "状态不足"),
            ("图鉴犁铧", "图鉴", "codex", "v05.codex.ware.lihua", "状态不足"),
            ("图鉴小铜钟", "图鉴", "codex", "v05.codex.ware.xiaotongzhong", "状态不足"),
            ("完整火纹标记", "图鉴", "codex-mark", "v05.codex.fire.full", "辨识度弱"),
            ("浅纹标记", "图鉴", "codex-mark", "v05.codex.fire.shallow", "辨识度弱"),
            ("余火纹皮肤", "炉具/皮肤", "skin", "v05.skin.ember", "差异只在颜色"),
            ("流金皮肤", "炉具/皮肤", "skin", "v05.skin.gold", "差异只在颜色"),
            ("不熄炉心皮肤", "炉具/皮肤", "skin", "v05.skin.heart", "差异只在颜色"),
        ],
    },
    {
        "id": "B16",
        "title": "分享、设置与通用界面",
        "style": "与A方向UI组件同语言、清晰信息槽位、统一圆角/描边/字号层级、明亮田园像素风、无文字无水印",
        "items": [
            ("分享卡模板", "结算分享", "share", "v05.share.template", "文字区域不明确"),
            ("过场标题印章", "过场", "ui-decor", "code-drawn", "与背景割裂"),
            ("场景大厅页头", "首页", "ui-decor", "code-drawn", "信息层级弱"),
            ("炉具铺页头", "炉具铺", "ui-decor", "code-drawn", "样式不统一"),
            ("声音设置行", "设置", "settings-row", "code-drawn", "状态不够清楚"),
            ("震动设置行", "设置", "settings-row", "code-drawn", "状态不够清楚"),
            ("反馈强度设置行", "设置", "settings-row", "code-drawn", "状态不够清楚"),
            ("玩法说明面板", "指南", "panel", "code-drawn", "文字密集"),
            ("错误/提示面板", "全局", "panel", "code-drawn", "样式不统一"),
            ("空状态/加载占位", "全局", "placeholder", "code-drawn", "缺少统一视觉"),
        ],
    },
]


def build_rows() -> list[dict[str, str]]:
    rows: list[dict[str, str]] = []
    for batch in BATCHES:
        for index, (name, page, kind, current_id, issue) in enumerate(batch["items"], start=1):
            rows.append({
                "batch_id": batch["id"],
                "batch_title": batch["title"],
                "item_no": f"{index:02d}",
                "item": name,
                "page_scene": page,
                "type": kind,
                "current_asset_id": current_id,
                "current_issue": issue,
                "priority": "P0" if batch["id"] in {"B01","B02","B03","B04","B05","B06","B07","B11","B12","B13","B14","B15","B16"} else "P1",
                "status": "todo",
                "notes": "",
            })
    return rows


def write_csv(rows: list[dict[str, str]]) -> Path:
    out = DOCS / "2026-12-09-asset-visual-audit.csv"
    with out.open("w", encoding="utf-8-sig", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=list(rows[0].keys()))
        writer.writeheader()
        writer.writerows(rows)
    return out


def write_markdown(rows: list[dict[str, str]]) -> Path:
    out = DOCS / "2026-12-09-asset-batch-plan.md"
    lines = [
        "---",
        "title: 《炉火不熄》逐页素材审计与批量生产计划",
        "status: active",
        "owner: AI",
        "created: 2026-12-09",
        "updated: 2026-12-09",
        "source: 逐页面代码审计、30张运行截图、asset-manifest与用户反馈",
        "tags: [assets, audit, batch, pixel-art, furnace-fire]",
        "---",
        "",
        "# 《炉火不熄》逐页素材审计与批量生产计划",
        "",
        "## 结论",
        "",
        f"本次审计覆盖 {len(rows)} 个可见素材/组件，分为 {len(BATCHES)} 个批量生产组，每组约 10 个。每组生成一张 5×2 批量样张，先统一风格，再切片为独立素材。",
        "",
        "## 统一风格",
        "",
        "- 炉城·明亮田园像素风：16/32-bit、明亮、温暖、中国古代田园、玩具感2.5D。",
        "- 主色：米白、暖橙、黄铜、青绿、深青；深色只用于轮廓、工作台与阴影。",
        "- 所有素材禁止烘焙文字、水印、Logo；文字由UI层绘制。",
        "- 图标/组件在32/64/96px三档检查；场景按720×1280检查。",
        "",
        "## 批量组",
        "",
    ]
    for batch in BATCHES:
        batch_rows = [row for row in rows if row["batch_id"] == batch["id"]]
        lines.extend([
            f"### {batch['id']} {batch['title']}（{len(batch_rows)} 项）",
            "",
            "| 序号 | 素材 | 页面/场景 | 类型 | 当前问题 | 优先级 |",
            "|---:|---|---|---|---|---|",
        ])
        for row in batch_rows:
            lines.append(f"| {row['item_no']} | {row['item']} | {row['page_scene']} | {row['type']} | {row['current_issue']} | {row['priority']} |")
        lines.append("")
    lines.extend([
        "## 生产流程",
        "",
        "1. 每组生成一张 5×2 批量样张，固定种子与统一提示词。",
        "2. 人工检查风格、轮廓、对比度、信息槽位与无文字/水印。",
        "3. 用户确认方向后，按网格切片为独立素材。",
        "4. 透明素材去背景；UI组件保留统一边框与状态。",
        "5. 导入Cocos后重新跑构建、包体、截图与真机验收。",
        "",
        "## 当前状态",
        "",
        "审计与分组已完成，批量样张尚未生成。",
        "",
    ])
    out.write_text("\n".join(lines), encoding="utf-8")
    return out


def write_prompts() -> list[Path]:
    PROMPTS.mkdir(parents=True, exist_ok=True)
    outputs: list[Path] = []
    for batch in BATCHES:
        names = "、".join(item[0] for item in batch["items"])
        prompt = (
            f"为《炉火不熄》制作一张{batch['title']}批量素材板。"
            f"画面严格为5列2行共10个等大格子，每格一个独立素材，格子之间留出清晰间隙。"
            f"10个素材依次为：{names}。"
            f"统一风格：{batch['style']}。"
            "必须恰好呈现10个独立对象，禁止合并、禁止遗漏、禁止用装饰代替素材。"
            "所有素材使用同一光源、同一色板、同一像素尺度与同一描边语言。"
            "不要文字、不要字母、不要数字、不要水印、不要Logo、不要边框外装饰。"
            "素材在格子里完整居中，清晰剪影，适合手机小游戏使用。"
        )
        if batch["id"] == "B01":
            prompt += "店铺与场景中的招牌必须是空白木板或纯炉火符号，严禁出现汉字、伪文字、店名文字。"
        if batch["id"] == "B15":
            prompt += (
                "逐格要求：第1格图鉴灯钩，第2格图鉴灯架，第3格图鉴灯罩托，第4格图鉴犁铧，第5格图鉴小铜钟，"
                "第6格完整火纹标记，第7格浅纹标记，第8格余火纹皮肤，第9格流金皮肤，第10格不熄炉心皮肤。"
                "三个皮肤必须分别独立占一个格子，禁止画成一排或合并。"
            )
        if batch["id"] == "B03":
            prompt += (
                "逐格要求：第1格主按钮默认，第2格主按钮按下，第3格主按钮禁用，第4格次按钮默认，第5格次按钮按下，"
                "第6格次按钮禁用，第7格选中态按钮，第8格左箭头按钮，第9格右箭头按钮，第10格底部模块坞按钮。"
                "每个格子只画按钮本体，不画文字；状态必须通过明暗、内阴影、描边和形状清楚区分。"
            )
        if batch["id"] == "B06":
            prompt += (
                "逐格要求：第1格炉热条，第2格核心HP条，第3格场景进度点，第4格宝箱阈值分段条，第5格连击计数器框，"
                "第6格计时器框，第7格护盾层数框，第8格超载倒计时环，第9格通知飘字框，第10格新手提示条。"
                "每个格子只画HUD组件本体，不画数字、不画文字、不画图标；保留空槽供运行时填充。"
            )
        out = PROMPTS / f"{batch['id']}-{batch['title']}.txt"
        out.write_text(prompt, encoding="utf-8")
        outputs.append(out)
    return outputs


def main() -> None:
    rows = build_rows()
    outputs = [write_csv(rows), write_markdown(rows), *write_prompts()]
    manifest = {
        "schemaVersion": 1,
        "createdAt": "2026-12-09",
        "styleId": "furnace-city-bright-pastoral-pixel",
        "batchCount": len(BATCHES),
        "itemCount": len(rows),
        "batches": [
            {"id": batch["id"], "title": batch["title"], "itemCount": len(batch["items"]), "prompt": f"assets-source/furnace-fire/prompts/asset-batches/{batch['id']}-{batch['title']}.txt"}
            for batch in BATCHES
        ],
    }
    (DOCS / "2026-12-09-asset-batch-plan.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({"ok": True, "items": len(rows), "batches": len(BATCHES), "outputs": [str(path.relative_to(ROOT)) for path in outputs]}, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
