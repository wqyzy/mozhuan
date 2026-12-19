import { B01_B06_RESOURCE_PATHS, B01_B06_FALLBACKS, B01_SCENE_CARD_PATHS, B01_SCENE_CARD_FALLBACKS } from "./asset-bundles-b01-b06";
import { B11_B16_RESOURCE_PATHS, B11_B16_FALLBACKS } from "./asset-bundles-b11-b16";
import { B17_B18_RESOURCE_PATHS, B17_B18_FALLBACKS } from "./asset-bundles-b17-b18";
import { UI_NINEPATCH_RESOURCE_PATHS } from "./ui-ninepatch-manifest";
import { UI_USER_PILOT_RESOURCE_PATHS } from "./ui-user-pilot-manifest";
import { UI_USER_FULL_RESOURCE_PATHS } from "./ui-user-full-manifest";

export type P0AssetKind = "background" | "illustration" | "icon" | "audio" | "font";

export interface P0AssetEntry {
  id: string;
  kind: P0AssetKind;
  placeholder: string;
  futurePath: string;
  status: "placeholder" | "ready";
}

/** Extensionless Cocos resource paths; missing entries always degrade to code drawing. */
export const P0_RESOURCE_PATHS = {
  "bg_shop": "p0/backgrounds/bg_shop_bright",
  "bg_town": "p0/backgrounds/bg_town_bright",
  "bg_gameplay": "p0/backgrounds/bg_gameplay",
  "bg_boss": "p0/backgrounds/bg_boss",
  "brick_normal": "p0/gameplay/brick_normal",
  "brick_heavy": "p0/gameplay/brick_heavy",
  "brick_rule": "p0/gameplay/brick_rule",
  "brick_eye": "p0/gameplay/brick_eye",
  "boss_bell": "p0/gameplay/boss_bell",
  "boss_shield": "p0/gameplay/boss_shield",
  "boss_core": "p0/gameplay/boss_core",
  "paddle_old_tongs": "p0/gameplay/paddle_old_tongs",
  "ball_ember": "p0/gameplay/ball_ember",
  "drop_spark": "p0/gameplay/drop_spark",
  "drop_water": "p0/gameplay/drop_water",
  "drop_charcoal": "p0/gameplay/drop_charcoal",
  "drop_tongs": "p0/gameplay/drop_tongs",
  "particle_spark": "p0/gameplay/particle_spark",
  "particle_smoke": "p0/gameplay/particle_smoke",
  "panel_frame": "p0/ui/panel_frame",
  "button_primary": "p0/ui/button_primary",
  "button_secondary": "p0/ui/button_secondary",
  "hud_frame": "p0/ui/hud_frame",
  "icon_fire": "p0/ui/icon_fire",
  "icon_coin": "p0/ui/icon_coin",
  "icon_settings": "p0/ui/icon_settings",
  "lantern_on": "p0/ui/lantern_on",
  "lantern_off": "p0/ui/lantern_off",
  "grade_coarse": "p0/ui/grade_coarse",
  "grade_good": "p0/ui/grade_good",
  "grade_fine": "p0/ui/grade_fine",
  "grade_divine": "p0/ui/grade_divine",
  "progress_fill": "p0/ui/progress_fill",
  "bond_shangyuan": "p0/ui/bond_shangyuan",
  "fire_mark_full": "p0/ui/fire_mark_full",
  "fire_mark_shallow": "p0/ui/fire_mark_shallow",
  "scroll_page": "p0/ui/scroll_page",
  "tool_fengxiang": "p0/content/fengxiang",
  "tool_cuojinzhan": "p0/content/cuojinzhan",
  "tool_guanmo": "p0/content/guanmo",
  "tool_fenguangchui": "p0/content/fenguangchui",
  "card_tiantan": "p0/content/tiantan",
  "card_huanshui": "p0/content/huanshui",
  "card_fenglu": "p0/content/fenglu",
  "card_qingbangshou": "p0/content/qingbangshou",
  "ware_denggou": "p0/content/denggou",
  "ware_dengjia": "p0/content/dengjia",
  "ware_dengzhaotuo": "p0/content/dengzhaotuo",
  "ware_lihua": "p0/content/lihua",
  "ware_xiaotongzhong": "p0/content/xiaotongzhong",
  "customer_cui": "p0/content/cui",
  "customer_alu": "p0/content/alu",
  "customer_tongbo": "p0/content/tongbo",
  "customer_zhishi": "p0/content/zhishi",
  "customer_npc_ajin": "p0/content/npc_ajin",
  "customer_npc_xinbo": "p0/content/npc_xinbo",
  "customer_npc_louxiazi": "p0/content/npc_louxiazi",
  "customer_npc_heisan": "p0/content/npc_heisan",
  "customer_npc_zhupopo": "p0/content/npc_zhupopo",
  "font.body": "p0/fonts/LXGWWenKaiSC-Subset-Regular-cocos",
  "font.title": "p0/fonts/NotoSerifSC-Subset-Bold-cocos",
  "font.button": "p0/fonts/NotoSerifSC-Subset-Bold-cocos",
} as const;

export type P0ResourceId = keyof typeof P0_RESOURCE_PATHS;
export const P0_FONT_IDS: readonly P0ResourceId[] = ["font.body", "font.title", "font.button"];

export const P0_ORDER_ASSETS: Readonly<Record<string, P0ResourceId>> = {
  "manual-light-hook": "ware_denggou",
  "light-hook": "ware_denggou",
  "light-rack": "ware_dengjia",
  "shade-holder": "ware_dengzhaotuo",
  "plowshare": "ware_lihua",
  "small-bronze-bell": "ware_xiaotongzhong",
};
export const P0_CODEX_ASSETS: Readonly<Record<string, P0ResourceId>> = {
  denggou: "ware_denggou",
  dengjia: "ware_dengjia",
  dengzhaotuo: "ware_dengzhaotuo",
  lihua: "ware_lihua",
  tongzhong: "ware_xiaotongzhong",
};
const V05_ORDER_ASSET_IDS: Readonly<Record<string, string>> = {
  "manual-light-hook": "v05.ware.denggou",
  "light-hook": "v05.ware.denggou",
  "light-rack": "v05.ware.dengjia",
  "shade-holder": "v05.ware.dengzhaotuo",
  "plowshare": "v05.ware.lihua",
  "small-bronze-bell": "v05.ware.xiaotongzhong",
};
const V05_CODEX_ASSET_IDS: Readonly<Record<string, string>> = {
  "manual-light-hook": "v05.codex.ware.denggou",
  "light-rack": "v05.codex.ware.dengjia",
  "shade-holder": "v05.codex.ware.dengzhaotuo",
  "plowshare": "v05.codex.ware.lihua",
  "small-bronze-bell": "v05.codex.ware.xiaotongzhong",
  denggou: "v05.codex.ware.denggou",
  dengjia: "v05.codex.ware.dengjia",
  dengzhaotuo: "v05.codex.ware.dengzhaotuo",
  lihua: "v05.codex.ware.lihua",
  tongzhong: "v05.codex.ware.xiaotongzhong",
  "carry-lantern-ring": "v05.ware.scene-order-carry-lantern-ring",
  "carousel-lamp-rack": "v05.ware.scene-order-carousel-lamp-rack",
  "bell-clapper": "v05.ware.scene-order-bell-clapper",
  "qing-striker": "v05.ware.scene-order-qing-striker",
  "incense-burner": "v05.ware.scene-order-incense-burner",
  "buddhist-lamp-stand": "v05.ware.scene-order-buddhist-lamp-stand",
  hoe: "v05.ware.scene-order-hoe",
  sickle: "v05.ware.scene-order-sickle",
  rake: "v05.ware.scene-order-rake",
  "sluice-hook": "v05.ware.scene-order-sluice-hook",
  "thread-scissors": "v05.ware.scene-order-thread-scissors",
  "flower-scissors": "v05.ware.scene-order-flower-scissors",
  "hand-mirror": "v05.ware.scene-order-hand-mirror",
  "hairpin-ring": "v05.ware.scene-order-hairpin-ring",
  "double-happiness-mirror": "v05.ware.scene-order-double-happiness-mirror",
  "tea-lift": "v05.ware.scene-order-tea-lift",
  "kettle-hook": "v05.ware.scene-order-kettle-hook",
  "cable-ring": "v05.ware.scene-order-cable-ring",
  "anchor-chain": "v05.ware.scene-order-anchor-chain",
  "anchor-hook": "v05.ware.scene-order-anchor-hook",
};

function baseOrderId(orderId: string): string {
  return orderId.replace(/-(normal|fine|rare|epic|mythic)$/, "");
}

export function resolveOrderAssetId(orderId: string): string | undefined {
  const base = baseOrderId(orderId);
  return V05_ORDER_ASSET_IDS[base] ?? P0_ORDER_ASSETS[base];
}

export function resolveCodexAssetId(codexId: string): string | undefined {
  return V05_CODEX_ASSET_IDS[codexId] ?? P0_CODEX_ASSETS[codexId];
}
export const P0_TOOL_ASSETS: Readonly<Record<string, P0ResourceId>> = {
  "split-hammer": "tool_fengxiang",
  "gold-chisel": "tool_cuojinzhan",
  "official-mold": "tool_guanmo",
  "bellows": "tool_fenguangchui",
};
export const P0_CARD_ASSETS: Readonly<Record<string, P0ResourceId>> = {
  "add-coal": "card_tiantan",
  "change-water": "card_huanshui",
  "seal-furnace": "card_fenglu",
  "ask-help": "card_qingbangshou",
};
export const P0_CUSTOMER_ASSETS: Readonly<Record<string, P0ResourceId>> = {
  cui: "customer_cui", tie: "customer_alu", monastery: "customer_zhishi",
  alu: "customer_alu", tongbo: "customer_tongbo", zhishi: "customer_zhishi",
};
export const P0_GRADE_ASSETS = {
  coarse: "grade_coarse", good: "grade_good", fine: "grade_fine", divine: "grade_divine",
} as const;
export const P0_BRICK_ASSETS = {
  normal: "brick_normal", heavy: "brick_heavy", rule: "brick_rule", eye: "brick_eye",
  shield: "boss_shield", core: "boss_core",
} as const;
export const P0_DROP_ASSETS = {
  multi: "drop_spark", slow: "drop_water", shield: "drop_tongs", wide: "drop_charcoal",
} as const;


/** v0.5 engine-ready resources. Individual frames avoid atlas slicing and preserve frame timing. */
const V05_PATHS: Record<string, string> = {
  "v05.bg.daily": "v0.5/formal/backgrounds/art-005-shop-720x1280",
  "v05.bg.battle": "v0.5/backgrounds/d02-720x1280",
  "v05.bg.shop": "v0.5/formal/backgrounds/art-005-shop-720x1280",
  "v05.bg.town": "v0.5/formal/backgrounds/art-005-shop-720x1280",
  "v05.bg.storefront": "v0.5/backgrounds/d03-shop-720x1280",
  "v05.bg.shopInterior": "v0.5/formal/backgrounds/art-006-battle-720x1280",
  "v05.font.body": "v0.5/fonts/LXGWWenKaiSC-Subset-Regular-cocos",
  "v05.font.title": "v0.5/fonts/NotoSerifSC-Subset-Bold-cocos",
  "v05.font.button": "v0.5/fonts/NotoSerifSC-Subset-Bold-cocos",
  "v05.ui.panel": "v0.5/ui/c01",
  "v05.ui.panel.main.compact": "v0.5/formal/b02/panel-main-128h",
  "v05.ui.button.normal": "v0.5/ui/c02-normal",
  "v05.ui.button.pressed": "v0.5/ui/c02-pressed",
  "v05.ui.button.disabled": "v0.5/ui/c02-disabled",
  "v05.ui.button.primary": "v0.5/ui/c02-primary-normal",
  "v05.ui.button.primary.pressed": "v0.5/ui/c02-primary-pressed",
  "v05.ui.button.primary.disabled": "v0.5/ui/c02-primary-disabled",
  "v05.ui.button.secondary": "v0.5/ui/c02-secondary-normal",
  "v05.ui.button.secondary.pressed": "v0.5/ui/c02-secondary-pressed",
  "v05.ui.button.secondary.disabled": "v0.5/ui/c02-secondary-disabled",
  "v05.ui.button.ghost": "v0.5/ui/c02-ghost-normal",
  "v05.ui.button.ghost.pressed": "v0.5/ui/c02-ghost-pressed",
  "v05.ui.button.ghost.disabled": "v0.5/ui/c02-ghost-disabled",
  "v05.ui.card": "v0.5/ui/c03",
  "v05.ui.coreProgress": "v0.5/ui/c04-core-progress",
  "v05.ui.icon.fire": "v0.5/formal/icons-b04/icon-fire-128",
  "v05.ui.icon.coin": "v0.5/formal/icons-b04/icon-coin-128",
  "v05.ui.icon.settings": "v0.5/formal/icons-b04/icon-settings-128",
  "v05.ui.icon.codex": "v0.5/formal/icons-b04/icon-codex-128",
  "v05.ui.icon.furnace": "v0.5/formal/icons-b04/icon-furnace-128",
  "v05.ui.icon.share": "v0.5/formal/icons-b04/icon-share-128",
  "v05.ui.icon.back": "v0.5/formal/icons-b04/icon-back-128",
  "v05.ui.icon.calendar": "v0.5/formal/icons-b04/icon-calendar-128",
  "v05.ui.icon.record": "v0.5/formal/icons-b04/icon-record-128",
  "v05.ui.icon.map": "v0.5/formal/icons-b04/icon-map-128",
  "v05.ui.icon.chest": "v0.5/formal/icons-b04/icon-chest-128",
  "v05.ui.chest.bronze.closed": "v0.5/formal/chests-b19/scene-chest-bronze-closed",
  "v05.ui.chest.bronze.open": "v0.5/formal/chests-b19/scene-chest-bronze-open",
  "v05.ui.chest.silver.closed": "v0.5/formal/chests-b19/scene-chest-silver-closed",
  "v05.ui.chest.silver.open": "v0.5/formal/chests-b19/scene-chest-silver-open",
  "v05.ui.chest.gold.closed": "v0.5/formal/chests-b19/scene-chest-gold-closed",
  "v05.ui.chest.gold.open": "v0.5/formal/chests-b19/scene-chest-gold-open",
  "v05.ui.icon.arrowLeft": "v0.5/formal/icons-b04/icon-arrow-left-128",
  "v05.ui.icon.arrowRight": "v0.5/formal/icons-b04/icon-arrow-right-128",
  "v05.ui.badge.normal": "v0.5/formal/badges-b05/badge-normal-128",
  "v05.ui.badge.fine": "v0.5/formal/badges-b05/badge-fine-128",
  "v05.ui.badge.rare": "v0.5/formal/badges-b05/badge-rare-128",
  "v05.ui.badge.epic": "v0.5/formal/badges-b05/badge-epic-128",
  "v05.ui.badge.mythic": "v0.5/formal/badges-b05/badge-mythic-128",
  "v05.ui.badge.stars-standard": "v0.5/formal/badges-b05/stars-standard-128",
  "v05.ui.badge.stars-premium": "v0.5/formal/badges-b05/stars-premium-128",
  "v05.ui.badge.star.standard.filled": "v0.5/formal/badges-b05/star-standard-filled-128",
  "v05.ui.badge.star.standard.empty": "v0.5/formal/badges-b05/star-standard-empty-128",
  "v05.ui.badge.star.premium.filled": "v0.5/formal/badges-b05/star-premium-filled-128",
  "v05.ui.badge.star.premium.empty": "v0.5/formal/badges-b05/star-premium-empty-128",
  "v05.ui.badge.status.locked": "v0.5/formal/badges-b05/status-locked-128",
  "v05.ui.badge.status.complete": "v0.5/formal/badges-b05/status-complete-128",
  "v05.ui.badge.nameplate": "v0.5/formal/badges-b05/nameplate-128",
  "v05.set.shangyuan": "v0.5/ui/c05-order-tier-1",
  "v05.set.liujin": "v0.5/ui/c05-order-tier-2",
  "v05.set.buxi": "v0.5/ui/c05-order-tier-3",
};
Object.assign(V05_PATHS, B01_B06_RESOURCE_PATHS, B01_SCENE_CARD_PATHS, B11_B16_RESOURCE_PATHS, B17_B18_RESOURCE_PATHS, UI_NINEPATCH_RESOURCE_PATHS, UI_USER_PILOT_RESOURCE_PATHS, UI_USER_FULL_RESOURCE_PATHS);
// 2026-12-17：宝箱「余火纹挡板」拆出独立图标，不再复用套装「余火纹」图标。
V05_PATHS["v05.paddle.chest-ember"] = "v0.5/formal/b18/paddle-chest-ember-128";
// 2026-12-17：新增五彩流光球、五彩流光挡板与回响（粉）挡板资源。
V05_PATHS["v05.ball.prism"] = "v0.5/formal/b17/ball-prism-128";
// 2026-12-18：新皮肤包（余火球/挡板/砖块/核心）资源路径；旧皮肤全部保留，新皮肤追加在 skin-pack。
for (const slug of ["rough-stone", "bronze-jade", "cinnabar-cloud", "iron-starfire", "chaos-taiji", "bamboo-dust", "copper-furnace", "sea-cloud", "qilin-flame", "azure-dragon"]) {
  V05_PATHS["v05.ball.skin." + slug] = "v0.5/formal/skin-pack/ball-" + slug + "-128";
}
for (const slug of ["rough-stone", "bronze-beast", "vermilion-cloud", "iron-thunder", "taiji-heaven", "bamboo-dust", "copper-furnace", "sea-cloud", "qilin-flame", "azure-dragon"]) {
  V05_PATHS["v05.paddle.skin." + slug] = "v0.5/formal/skin-pack/paddle-" + slug + "-128";
}
V05_PATHS["v05.brick.skin.normal"] = "v0.5/formal/skin-pack/brick-normal-132";
V05_PATHS["v05.brick.skin.eye"] = "v0.5/formal/skin-pack/brick-eye-132";
V05_PATHS["v05.brick.skin.heavy"] = "v0.5/formal/skin-pack/brick-heavy-132";
V05_PATHS["v05.brick.skin.rebound"] = "v0.5/formal/skin-pack/brick-rebound-132";
V05_PATHS["v05.core.fireball"] = "v0.5/formal/skin-pack/core-fireball-256";
V05_PATHS["v05.paddle.prism"] = "v0.5/formal/b18/paddle-prism-128";
V05_PATHS["v05.paddle.echo"] = "v0.5/formal/b18/paddle-echo-128";
// 2026-12-18：标题定为「炉火不熄」火焰战徽（右下角副标题「超级打砖块」），2 倍图，运行时显示 660×372。
V05_PATHS["v05.ui.title.ink"] = "v0.5/formal/title/fire-emblem-title-1280x720";
// 2026-12-19：用户提供的「炉火不熄」书法字，作场景大厅「敬请期待」预告卡底部的山水题字与落款。
V05_PATHS["v05.ui.title.calligraphy"] = "v0.5/formal/title/fire-calligraphy-ink-592x260";
V05_PATHS["v05.ui.button.primary"] = B01_B06_RESOURCE_PATHS["v05.ui.button.primary.normal"];
V05_PATHS["v05.ui.button.secondary"] = B01_B06_RESOURCE_PATHS["v05.ui.button.secondary.normal"];
V05_PATHS["v05.bg.storefront"] = "v0.5/backgrounds/d03-shop-720x1280";
V05_PATHS["v05.bg.shopInterior"] = "v0.5/formal/backgrounds/art-006-battle-720x1280";
V05_PATHS["v05.bg.shop"] = "v0.5/formal/backgrounds/art-005-shop-720x1280";
V05_PATHS["v05.bg.town"] = "v0.5/formal/backgrounds/art-005-shop-720x1280";
V05_PATHS["v05.scene.lantern-street"] = B01_SCENE_CARD_PATHS["v05.scene.card.lantern-street"];
V05_PATHS["v05.scene.ancient-temple"] = B01_SCENE_CARD_PATHS["v05.scene.card.ancient-temple"];
V05_PATHS["v05.scene.farmstead"] = B01_SCENE_CARD_PATHS["v05.scene.card.farmstead"];
V05_PATHS["v05.scene.embroidery-workshop"] = B01_SCENE_CARD_PATHS["v05.scene.card.embroidery-workshop"];
V05_PATHS["v05.scene.ferry-crossing"] = B01_SCENE_CARD_PATHS["v05.scene.card.ferry-crossing"];
for (let tier = 1; tier <= 5; tier++) V05_PATHS["v05.ui.tier." + tier] = "v0.5/ui/c05-order-tier-" + tier;
for (const state of ["normal", "selected", "locked"]) {
  V05_PATHS["v05.ui.order." + state] = "v0.5/ui/c07-" + state;
  V05_PATHS["v05.ui.tool." + state] = "v0.5/ui/c08-" + state;
}
for (const state of ["normal", "selected", "locked", "discovered", "mythic"]) V05_PATHS["v05.ui.codex." + state] = "v0.5/ui/c09-" + state;
V05_PATHS["v05.ui.codex.locked"] = "v0.5/ui/c09-codex-locked";
V05_PATHS["v05.ui.codex.discovered"] = "v0.5/ui/c09-codex-discovered";
V05_PATHS["v05.ui.codex.mythic"] = "v0.5/ui/c09-codex-mythic";
for (const ware of ["denggou", "dengjia", "dengzhaotuo", "lihua", "xiaotongzhong"]) V05_PATHS["v05.ware." + ware] = "v0.5/formal/b07-wares-tools/ware-" + ware + "-128";
for (const itemId of ["carry-lantern-ring", "carousel-lamp-rack", "bell-clapper", "qing-striker", "incense-burner", "buddhist-lamp-stand", "hoe", "sickle", "rake", "sluice-hook"]) {
  V05_PATHS["v05.ware.scene-order-" + itemId] = "v0.5/formal/b08-scene-wares/" + itemId + "-128";
}
for (const itemId of ["thread-scissors", "flower-scissors", "hand-mirror", "hairpin-ring", "double-happiness-mirror", "tea-lift", "kettle-hook", "cable-ring", "anchor-chain", "anchor-hook"]) {
  V05_PATHS["v05.ware.scene-order-" + itemId] = "v0.5/formal/b09-scene-wares/" + itemId + "-128";
}
V05_PATHS["v05.ware.blank"] = "v0.5/formal/b09-scene-wares/ware-blank-128";
const B10_CUSTOMER_SLUGS: Readonly<Record<string, string>> = {
  cui: "cui",
  tie: "apprentice",
  monastery: "monastery",
  alu: "alu",
  tongbo: "tongbo",
  zhishi: "weaver",
  "lao-kan": "lao-kan",
  "ding-jiu": "ding-jiu",
  "su-er": "su-er",
  "liu-xianzi": "liu-xianzi",
};
for (const [customer, slug] of Object.entries(B10_CUSTOMER_SLUGS)) V05_PATHS["v05.customer." + customer] = "v0.5/formal/b10-characters/" + slug + "-128";
V05_PATHS["v05.customer.cui"] = "v0.5/formal/b10-characters/cui-128";
for (const tool of ["fengxiang", "cuojinzhan", "guanmo", "fenguangchui", "tongjing", "tanjiang", "changmingdeng", "pohezhu"]) V05_PATHS["v05.tool." + tool] = "v0.5/formal/b07-wares-tools/tool-" + tool + "-128";
V05_PATHS["v05.core.furnace"] = "v0.5/formal/b07-wares-tools/core-furnace-128";
V05_PATHS["v05.combat.ball.ember"] = "v0.5/formal/b12-combat/ball-ember-128";
V05_PATHS["v05.combat.paddle.tongs"] = "v0.5/formal/b12-combat/paddle-tongs-128";
V05_PATHS["v05.combat.brick.normal"] = "v0.5/formal/b12-combat/brick-normal-128";
V05_PATHS["v05.combat.brick.heavy"] = "v0.5/formal/b12-combat/brick-heavy-128";
V05_PATHS["v05.combat.brick.eye"] = "v0.5/formal/b12-combat/brick-eye-128";
V05_PATHS["v05.combat.brick.rebound"] = "v0.5/formal/b12-combat/brick-rebound-128";
V05_PATHS["v05.combat.brick.shield"] = "v0.5/formal/b12-combat/brick-shield-128";
V05_PATHS["v05.combat.core"] = "v0.5/formal/b12-combat/core-furnace-128";

for (const state of ["normal", "selected", "locked"]) {
  V05_PATHS["v05.ui.ticket.wide." + state] = "v0.5/formal/ui/art-001_ticket-wide-" + state;
  V05_PATHS["v05.ui.ticket.tall." + state] = "v0.5/formal/ui/art-001_ticket-tall-" + state;
}
for (const phase of [1, 2]) {
  V05_PATHS["v05.boss.bell.phase" + phase] = "v0.5/formal/b12-combat/boss-bell-128";
  V05_PATHS["v05.boss.core.phase" + phase] = "v0.5/formal/b12-combat/core-furnace-128";
  V05_PATHS["v05.boss.shield.phase" + phase] = "v0.5/formal/b12-combat/boss-shield-128";
}

const V05_FRAME_FILES: Record<string, string[]> = {
  A01: ["frame_00_待机_A.png", "frame_01_待机_B.png", "frame_02_移动_A.png", "frame_03_移动_B.png", "frame_04_挤压.png", "frame_05_命中.png", "frame_06_白热.png", "frame_07_消失.png"],
  A02: ["frame_00_待机_A.png", "frame_01_待机_B.png", "frame_02_左移.png", "frame_03_右移.png", "frame_04_命中回弹.png", "frame_05_护盾.png", "frame_06_白热.png", "frame_07_回稳.png"],
  A03: ["frame_00_余火纹.png", "frame_01_流金.png", "frame_02_不熄炉心.png", "frame_03_听火.png", "frame_04_玄铁.png", "frame_05_余火纹挡板.png", "frame_06_五彩流光.png", "frame_07_回响.png"],
  // 2026-12-18：新增 10 款新皮肤挡板帧（独立 5 档 + 套装 5 档），与旧 A03 并存。
  A12: ["frame_00_粗木简石.png", "frame_01_青铜兽纹.png", "frame_02_瑞云朱漆.png", "frame_03_玄铁天雷.png", "frame_04_太极乾坤.png", "frame_05_竹韵凡尘.png", "frame_06_红铜炉火.png", "frame_07_沧海流云.png", "frame_08_麒麟瑞炎.png", "frame_09_苍龙乾坤.png"],
  A04: ["frame_00_料砖.png"],
  A05: ["frame_00_完整.png", "frame_01_裂纹_1.png", "frame_02_裂纹_2.png"],
  A06: ["frame_00_官模砖.png"],
  A07: ["frame_00_微光.png", "frame_01_亮.png", "frame_02_脉冲.png", "frame_03_高亮.png"],
  A08: ["frame_00_待机_A.png", "frame_01_待机_B.png", "frame_02_待机_C.png", "frame_03_命中.png"],
  A09: ["frame_00_呼吸_A.png", "frame_01_呼吸_B.png", "frame_02_呼吸_C.png", "frame_03_呼吸_D.png", "frame_04_受击.png", "frame_05_半血_A.png", "frame_06_半血_B.png", "frame_07_半血_C.png", "frame_08_残血_A.png", "frame_09_残血_B.png", "frame_10_收光.png", "frame_11_爆闪.png"],
  A10: ["frame_00_完整_A.png", "frame_01_完整_B.png", "frame_02_完整_C.png", "frame_03_接缝开裂.png", "frame_04_破盾.png", "frame_05_消散.png"],
  A11: ["frame_00_灯钩器坯.png", "frame_01_灯架器坯.png", "frame_02_灯罩托器坯.png", "frame_03_犁铧器坯.png", "frame_04_小铜钟器坯.png"],
  B01: ["frame_00_星火.png", "frame_01_金屑.png", "frame_02_十字火星.png", "frame_03_白热火星.png"],
  B02: ["frame_00_暖灰烟.png", "frame_01_灰褐烟.png", "frame_02_暖金烟.png", "frame_03_稀烟.png"],
  B03: ["frame_00_料砖砂砾.png", "frame_01_夹灰块状.png", "frame_02_核心金片.png"],
  B04: ["frame_00_普通拖尾.png"],
  B05: ["frame_00_命中星芒.png"],
  B06: ["frame_00_炉纹环收拢_A.png", "frame_01_炉纹环收拢_B.png", "frame_02_炉纹环收拢_C.png", "frame_03_收光.png", "frame_04_白热爆闪.png", "frame_05_碎片悬停_A.png", "frame_06_碎片悬停_B.png", "frame_07_碎片悬停_C.png"],
  B07: ["frame_00_超载暖光环.png"],
};
for (const group of Object.keys(V05_FRAME_FILES)) {
  // 2026-12-19 清理：动画单帧 png 进包但不被 AssetCatalog 单独加载，逐帧 SpriteFrame 由 buildSheetFrames 从雪碧图切出。
  V05_PATHS["v05.sheet." + group] = "v0.5/core/" + group + "/sprite-sheet";
}
for (const [id, resourcePath] of Object.entries(V05_PATHS)) {
  if (!id.startsWith("v05.ware.") || id.endsWith(".medium") || !resourcePath.includes("/formal/")) continue;
  V05_PATHS[id + ".medium"] = resourcePath.endsWith("-128") ? resourcePath.slice(0, -4) + "-48" : resourcePath + "-48";
}
// 2026-12-19 用户确认清理的素材（见 docs/validation/2026-12-19-cleanup-feedback-validation.md）：
// 移除这些已被删除的资源路径，避免启动预载和 UI/九宫格清单继续引用不存在的文件。
const REMOVED_V05_PATHS_20261219 = new Set<string>([
  "v0.5/backgrounds/d02-720x1280",
  "v0.5/core/A01/sprite-sheet",
  "v0.5/core/A04/sprite-sheet",
  "v0.5/core/A05/sprite-sheet",
  "v0.5/core/A06/sprite-sheet",
  "v0.5/core/A07/sprite-sheet",
  "v0.5/core/A08/sprite-sheet",
  "v0.5/core/A09/sprite-sheet",
  "v0.5/core/A10/sprite-sheet",
  "v0.5/core/A11/sprite-sheet",
  "v0.5/core/B01/sprite-sheet",
  "v0.5/core/B02/sprite-sheet",
  "v0.5/core/B03/sprite-sheet",
  "v0.5/core/B04/sprite-sheet",
  "v0.5/core/B05/sprite-sheet",
  "v0.5/core/B06/sprite-sheet",
  "v0.5/core/B07/sprite-sheet",
  "v0.5/formal/b01/chapter-transition-720x1280",
  "v0.5/formal/b01/lantern-street-day-720x1280",
  "v0.5/formal/b01/scene-card-ancient-temple-880x280",
  "v0.5/formal/b01/scene-card-embroidery-workshop-880x280",
  "v0.5/formal/b01/scene-card-farmstead-880x280",
  "v0.5/formal/b01/scene-card-ferry-crossing-880x280",
  "v0.5/formal/b01/scene-card-lantern-street-880x280",
  "v0.5/formal/b01/shop-interior-720x1280",
  "v0.5/formal/b01/town-atlas-720x1280",
  "v0.5/formal/b02/panel-card-720w",
  "v0.5/formal/b02/panel-codex-720w",
  "v0.5/formal/b02/panel-combat-hud-720w",
  "v0.5/formal/b02/panel-dialog-720w",
  "v0.5/formal/b02/panel-inventory-720w",
  "v0.5/formal/b02/panel-main-128h",
  "v0.5/formal/b02/panel-main-720w",
  "v0.5/formal/b02/panel-pause-720w",
  "v0.5/formal/b02/panel-reward-720w",
  "v0.5/formal/b02/ticket-tall-720w",
  "v0.5/formal/b02/ticket-wide-720w",
  "v0.5/formal/b03/button-arrow-left-128h",
  "v0.5/formal/b03/button-arrow-right-128h",
  "v0.5/formal/b03/button-ghost-128h",
  "v0.5/formal/b03/button-primary-disabled-128h",
  "v0.5/formal/b03/button-primary-normal-128h",
  "v0.5/formal/b03/button-primary-pressed-128h",
  "v0.5/formal/b03/button-secondary-disabled-128h",
  "v0.5/formal/b03/button-secondary-normal-128h",
  "v0.5/formal/b03/button-secondary-pressed-128h",
  "v0.5/formal/b03/button-selected-128h",
  "v0.5/formal/b06/hud-chest-threshold-128h",
  "v0.5/formal/b06/hud-combo-128h",
  "v0.5/formal/b06/hud-core-hp-128h",
  "v0.5/formal/b06/hud-heat-128h",
  "v0.5/formal/b06/hud-notification-128h",
  "v0.5/formal/b06/hud-overdrive-128h",
  "v0.5/formal/b06/hud-scene-progress-128h",
  "v0.5/formal/b06/hud-shield-128h",
  "v0.5/formal/b06/hud-timer-128h",
  "v0.5/formal/b06/hud-tutorial-128h",
  "v0.5/formal/b07-wares-tools/core-furnace-128",
  "v0.5/formal/b09-scene-wares/ware-blank-128",
  "v0.5/formal/b09-scene-wares/ware-blank-48",
  "v0.5/formal/b10-characters/ding-jiu-128",
  "v0.5/formal/b11/drop-delay-128",
  "v0.5/formal/b11/drop-multiball-128",
  "v0.5/formal/b11/drop-shield-128",
  "v0.5/formal/b11/drop-wide-128",
  "v0.5/formal/b11/item-ember-core-128",
  "v0.5/formal/b11/item-ember-group-128",
  "v0.5/formal/b11/item-ember-sparks-128",
  "v0.5/formal/b11/item-tongs-group-128",
  "v0.5/formal/b11/item-tongs-left-128",
  "v0.5/formal/b11/item-tongs-right-128",
  "v0.5/formal/b12-combat/ball-ember-128",
  "v0.5/formal/b12-combat/boss-bell-128",
  "v0.5/formal/b12-combat/boss-shield-128",
  "v0.5/formal/b12-combat/brick-eye-128",
  "v0.5/formal/b12-combat/brick-heavy-128",
  "v0.5/formal/b12-combat/brick-normal-128",
  "v0.5/formal/b12-combat/brick-rebound-128",
  "v0.5/formal/b12-combat/brick-shield-128",
  "v0.5/formal/b12-combat/core-furnace-128",
  "v0.5/formal/b12-combat/paddle-tongs-128",
  "v0.5/formal/b13/boss-flash-128",
  "v0.5/formal/b13/drop-ring-128",
  "v0.5/formal/b13/furnace-collapse-128",
  "v0.5/formal/b13/hit-star-128",
  "v0.5/formal/b13/overdrive-ring-128",
  "v0.5/formal/b13/particle-debris-128",
  "v0.5/formal/b13/particle-smoke-128",
  "v0.5/formal/b13/particle-spark-128",
  "v0.5/formal/b13/trail-ember-128",
  "v0.5/formal/b13/whitehot-edge-128",
  "v0.5/formal/b14/banner-chapter-128",
  "v0.5/formal/b14/banner-lamps-128",
  "v0.5/formal/b14/layout-gate-128",
  "v0.5/formal/b14/layout-spiral-128",
  "v0.5/formal/b14/layout-wall-128",
  "v0.5/formal/b14/result-fail-720x1280",
  "v0.5/formal/b14/result-success-720x1280",
  "v0.5/formal/b14/tutorial-cards-128",
  "v0.5/formal/b14/tutorial-core-128",
  "v0.5/formal/b14/tutorial-drag-128",
  "v0.5/formal/b15/codex-denggou-128",
  "v0.5/formal/b15/codex-dengjia-128",
  "v0.5/formal/b15/codex-dengzhaotuo-128",
  "v0.5/formal/b15/codex-lihua-128",
  "v0.5/formal/b15/codex-xiaotongzhong-128",
  "v0.5/formal/b15/fire-mark-full-128",
  "v0.5/formal/b15/fire-mark-shallow-128",
  "v0.5/formal/b15/skin-ember-128",
  "v0.5/formal/b15/skin-gold-128",
  "v0.5/formal/b15/skin-heart-128",
  "v0.5/formal/b16/empty-state-128",
  "v0.5/formal/b16/header-furnace-128",
  "v0.5/formal/b16/header-scenes-128",
  "v0.5/formal/b16/notice-error-128",
  "v0.5/formal/b16/notice-warning-128",
  "v0.5/formal/b16/panel-help-128",
  "v0.5/formal/b16/setting-feedback-128",
  "v0.5/formal/b16/setting-sound-128",
  "v0.5/formal/b16/setting-vibration-128",
  "v0.5/formal/b16/share-card-720x1280",
  "v0.5/formal/b16/title-stamp-128",
  "v0.5/formal/b17/fx-ball-trail-aura-128",
  "v0.5/formal/b17/fx-echo-combo-128",
  "v0.5/formal/b17/fx-first-shield-128",
  "v0.5/formal/b17/fx-split-128",
  "v0.5/formal/b18/fx-paddle-hit-recover-128",
  "v0.5/formal/b18/fx-paddle-perfect-128",
  "v0.5/formal/b18/fx-paddle-shield-128",
  "v0.5/formal/b18/fx-paddle-wide-128",
  "v0.5/formal/badges-b05/nameplate-128",
  "v0.5/formal/badges-b05/star-premium-empty-128",
  "v0.5/formal/badges-b05/star-premium-filled-128",
  "v0.5/formal/badges-b05/stars-premium-128",
  "v0.5/formal/badges-b05/stars-standard-128",
  "v0.5/formal/badges-b05/status-complete-128",
  "v0.5/formal/badges-b05/status-locked-128",
  "v0.5/formal/icons-b04/icon-calendar-128",
  "v0.5/formal/icons-b04/icon-map-128",
  "v0.5/formal/icons-b04/icon-record-128",
  "v0.5/formal/ui/art-001_ticket-tall-locked",
  "v0.5/formal/ui/art-001_ticket-tall-normal",
  "v0.5/formal/ui/art-001_ticket-tall-selected",
  "v0.5/formal/ui/art-001_ticket-wide-locked",
  "v0.5/formal/ui/art-001_ticket-wide-normal",
  "v0.5/formal/ui/art-001_ticket-wide-selected",
  "v0.5/ui/c01",
  "v0.5/ui/c02-disabled",
  "v0.5/ui/c02-ghost-disabled",
  "v0.5/ui/c02-ghost-pressed",
  "v0.5/ui/c02-normal",
  "v0.5/ui/c02-pressed",
  "v0.5/ui/c03",
  "v0.5/ui/c04-core-progress",
  "v0.5/ui/c05-order-tier-1",
  "v0.5/ui/c05-order-tier-2",
  "v0.5/ui/c05-order-tier-3",
  "v0.5/ui/c05-order-tier-4",
  "v0.5/ui/c05-order-tier-5",
  "v0.5/ui/c07-locked",
  "v0.5/ui/c07-normal",
  "v0.5/ui/c07-selected",
  "v0.5/ui/c08-locked",
  "v0.5/ui/c08-normal",
  "v0.5/ui/c08-selected",
  "v0.5/ui/c09-codex-discovered",
  "v0.5/ui/c09-codex-locked",
  "v0.5/ui/c09-codex-mythic",
  "v0.5/ui/c09-normal",
  "v0.5/ui/c09-selected",
  "v0.5/ui/user-pilot/homepage-v3/home-button-disabled",
  "v0.5/ui/user-pilot/homepage-v3/home-button-normal",
  "v0.5/ui/user-pilot/homepage-v3/home-button-pressed",
  "v0.5/ui/user-pilot/homepage-v3/home-dialog",
  "v0.5/ui/user-pilot/order-original/order-button-disabled",
  "v0.5/ui/user-pilot/order-original/order-button-normal",
  "v0.5/ui/user-pilot/order-original/order-button-pressed",
  "v0.5/ui/user-pilot/order-original/order-dialog",
  "v0.5/ui/v3/button-disabled-disabled",
  "v0.5/ui/v3/button-disabled-normal",
  "v0.5/ui/v3/button-disabled-pressed",
  "v0.5/ui/v3/button-ghost-disabled",
  "v0.5/ui/v3/button-ghost-normal",
  "v0.5/ui/v3/button-ghost-pressed",
  "v0.5/ui/v3/button-primary-disabled",
  "v0.5/ui/v3/button-primary-normal",
  "v0.5/ui/v3/button-primary-pressed",
  "v0.5/ui/v3/button-secondary-disabled",
  "v0.5/ui/v3/button-secondary-normal",
  "v0.5/ui/v3/button-secondary-pressed",
  "v0.5/ui/v3/counter",
  "v0.5/ui/v3/nameplate",
  "v0.5/ui/v3/panel-card",
  "v0.5/ui/v3/panel-dialog",
  "v0.5/ui/v3/panel-hud",
  "v0.5/ui/v3/plaque",
  "v0.5/ui/v3/progress-track",
  "v0.5/ui/v3/ticket-locked",
  "v0.5/ui/v3/ticket-normal",
  "v0.5/ui/v3/ticket-selected",
]);
for (const [id, resourcePath] of Object.entries(V05_PATHS)) {
  if (REMOVED_V05_PATHS_20261219.has(resourcePath)) delete V05_PATHS[id];
}
export const V05_RESOURCE_PATHS: Readonly<Record<string, string>> = Object.freeze(V05_PATHS);
const V05_ANIMATION_FRAME_MAP: Record<string, readonly string[]> = {};
for (const group of Object.keys(V05_FRAME_FILES)) V05_ANIMATION_FRAME_MAP[group] = Object.freeze(V05_FRAME_FILES[group].map((_file, index) => "v05." + group + "." + index));
export const V05_ANIMATION_FRAMES: Readonly<Record<string, readonly string[]>> = Object.freeze(V05_ANIMATION_FRAME_MAP);
export const V05_SHEET_RECTS: Readonly<Record<string, readonly (readonly [number, number, number, number])[]>> = Object.freeze({
  A01: [[0,0,128,128],[128,0,128,128],[256,0,128,128],[384,0,128,128],[0,128,128,128],[128,128,128,128],[256,128,128,128],[384,128,128,128]],
  A02: [[0,0,256,128],[256,0,256,128],[512,0,256,128],[768,0,256,128],[0,128,256,128],[256,128,256,128],[512,128,256,128],[768,128,256,128]],
  A03: [[0,0,256,128],[256,0,256,128],[512,0,256,128],[768,0,256,128],[1024,0,256,128],[1280,0,256,128],[1536,0,256,128],[1792,0,256,128]],
  A12: [[0,0,256,128],[256,0,256,128],[512,0,256,128],[768,0,256,128],[1024,0,256,128],[1280,0,256,128],[1536,0,256,128],[1792,0,256,128],[2048,0,256,128],[2304,0,256,128]],
  A04: [[0,0,96,48]],
  A05: [[0,0,96,56],[96,0,96,56],[192,0,96,56]],
  A06: [[0,0,96,48]],
  A07: [[0,0,96,56],[96,0,96,56],[192,0,96,56],[288,0,96,56]],
  A08: [[0,0,96,48],[96,0,96,48],[192,0,96,48],[288,0,96,48]],
  A09: [[0,0,256,256],[256,0,256,256],[512,0,256,256],[768,0,256,256],[0,256,256,256],[256,256,256,256],[512,256,256,256],[768,256,256,256],[0,512,256,256],[256,512,256,256],[512,512,256,256],[768,512,256,256]],
  A10: [[0,0,128,128],[128,0,128,128],[256,0,128,128],[384,0,128,128],[512,0,128,128],[640,0,128,128]],
  A11: [[0,0,256,256],[256,0,256,256],[512,0,256,256],[768,0,256,256],[1024,0,256,256]],
});
export const V05_FRAME_MS: Readonly<Record<string, number>> = Object.freeze({ A01: 128, A02: 120, A03: 120, A04: 120, A05: 140, A06: 120, A07: 140, A08: 140, A09: 140, A10: 140, A11: 140, B01: 100, B02: 160, B03: 120, B04: 90, B05: 90, B06: 100, B07: 120 });
export const V05_FALLBACK_SPRITES: Readonly<Record<string, string>> = Object.freeze({
  "v05.bg.daily": "bg_shop", "v05.bg.battle": "bg_gameplay", "v05.bg.shop": "bg_shop", "v05.bg.town": "bg_shop", "v05.bg.shopInterior": "bg_gameplay",
  "v05.ui.panel": "panel_frame", "v05.ui.panel.main.compact": "panel_frame", "v05.ui.button.normal": "button_secondary", "v05.ui.button.primary": "button_primary", "v05.ui.button.secondary": "button_secondary",
  "v05.ui.card": "scroll_page", "v05.ui.coreProgress": "progress_fill", "v05.ui.icon.fire": "icon_fire", "v05.ui.icon.coin": "icon_coin", "v05.ui.icon.settings": "icon_settings", "v05.ui.icon.codex": "fire_mark_full", "v05.ui.icon.furnace": "icon_fire", "v05.ui.icon.share": "icon_coin", "v05.ui.icon.back": "panel_frame", "v05.ui.icon.calendar": "lantern_on",
  "v05.ui.badge.normal": "grade_coarse", "v05.ui.badge.fine": "grade_good", "v05.ui.badge.rare": "grade_fine", "v05.ui.badge.epic": "grade_divine", "v05.ui.badge.mythic": "grade_divine",
  "v05.ui.badge.star.standard.filled": "grade_good", "v05.ui.badge.star.standard.empty": "grade_coarse", "v05.ui.badge.star.premium.filled": "grade_fine", "v05.ui.badge.star.premium.empty": "grade_good",
  "v05.ui.badge.status.locked": "lantern_off", "v05.ui.badge.status.complete": "lantern_on", "v05.ui.badge.nameplate": "panel_frame",
  "v05.ware.denggou": "ware_denggou", "v05.ware.dengjia": "ware_dengjia", "v05.ware.dengzhaotuo": "ware_dengzhaotuo", "v05.ware.lihua": "ware_lihua", "v05.ware.xiaotongzhong": "ware_xiaotongzhong",
  "v05.tool.fengxiang": "tool_fengxiang", "v05.tool.cuojinzhan": "tool_cuojinzhan", "v05.tool.guanmo": "tool_guanmo", "v05.tool.fenguangchui": "tool_fenguangchui",
  "v05.tool.tongjing": "tool_tongjing", "v05.tool.tanjiang": "tool_tanjiang", "v05.tool.changmingdeng": "tool_changmingdeng", "v05.tool.pohezhu": "tool_pohezhu",
  "v05.core.furnace": "boss_core",
  "v05.combat.ball.ember": "icon_fire", "v05.combat.paddle.tongs": "tool_fengxiang",
  "v05.combat.brick.normal": "brick_normal", "v05.combat.brick.heavy": "brick_heavy", "v05.combat.brick.eye": "brick_eye", "v05.combat.brick.rebound": "brick_normal", "v05.combat.brick.shield": "boss_shield",
  "v05.ui.ticket.wide.normal": "button_secondary", "v05.ui.ticket.wide.selected": "button_primary", "v05.ui.ticket.wide.locked": "button_secondary",
  "v05.ui.ticket.tall.normal": "panel_frame", "v05.ui.ticket.tall.selected": "panel_frame", "v05.ui.ticket.tall.locked": "panel_frame",
  "v05.boss.bell.phase1": "boss_bell", "v05.boss.bell.phase2": "boss_bell", "v05.boss.core.phase1": "boss_core", "v05.boss.core.phase2": "boss_core", "v05.boss.shield.phase1": "boss_shield", "v05.boss.shield.phase2": "boss_shield",
  "v05.set.shangyuan": "bond_shangyuan", "v05.set.liujin": "fire_mark_full", "v05.set.buxi": "fire_mark_shallow",
  "v05.ui.order.normal": "button_secondary", "v05.ui.order.selected": "button_primary", "v05.ui.order.locked": "button_secondary",
  "v05.ui.tool.normal": "button_secondary", "v05.ui.tool.selected": "button_primary", "v05.ui.tool.locked": "button_secondary",
  "v05.ui.codex.normal": "panel_frame", "v05.ui.codex.selected": "panel_frame", "v05.ui.codex.locked": "panel_frame",
  "v05.ui.codex.discovered": "fire_mark_full", "v05.ui.codex.mythic": "fire_mark_full",
  ...B01_B06_FALLBACKS,
  ...B01_SCENE_CARD_FALLBACKS,
  ...B11_B16_FALLBACKS,
  ...B17_B18_FALLBACKS,
  "v05.paddle.chest-ember": "v05.combat.paddle.tongs",
  "v05.ball.prism": "v05.combat.ball.ember",
  "v05.paddle.prism": "v05.combat.paddle.tongs",
  "v05.paddle.echo": "v05.combat.paddle.tongs",
});
export const V05_PADDLE_COLLISION_RECT = [28, 46, 200, 24] as const;

/** Legacy stable ids remain available to documentation and validation tooling. */
export const P0_ASSET_MANIFEST: readonly P0AssetEntry[] = Object.freeze([
  { id: "bg.furnace-shop", kind: "background", placeholder: "code-drawn paper, furnace arch and embers", futurePath: "game/assets/resources/p0/backgrounds/bg_shop_bright.jpg", status: "ready" },
  { id: "bg.round", kind: "background", placeholder: "code-drawn dark workshop", futurePath: "game/assets/resources/p0/backgrounds/bg_gameplay.png", status: "ready" },
  { id: "bg.boss", kind: "background", placeholder: "code-drawn boss furnace", futurePath: "game/assets/resources/p0/backgrounds/bg_boss.png", status: "ready" },
  { id: "art.light-hook", kind: "illustration", placeholder: "code-drawn hook glyph", futurePath: "game/assets/resources/p0/content/denggou.png", status: "ready" },
  { id: "art.light-rack", kind: "illustration", placeholder: "code-drawn rack glyph", futurePath: "game/assets/resources/p0/content/dengjia.png", status: "ready" },
  { id: "art.shade-holder", kind: "illustration", placeholder: "code-drawn holder glyph", futurePath: "game/assets/resources/p0/content/dengzhaotuo.png", status: "ready" },
  { id: "art.plowshare", kind: "illustration", placeholder: "code-drawn plow glyph", futurePath: "game/assets/resources/p0/content/lihua.png", status: "ready" },
  { id: "art.small-bronze-bell", kind: "illustration", placeholder: "code-drawn bell glyph", futurePath: "game/assets/resources/p0/content/xiaotongzhong.png", status: "ready" },
  { id: "icon.tool.split-hammer", kind: "icon", placeholder: "tool name button", futurePath: "game/assets/resources/p0/content/fengxiang.png", status: "ready" },
  { id: "icon.tool.gold-chisel", kind: "icon", placeholder: "tool name button", futurePath: "game/assets/resources/p0/content/cuojinzhan.png", status: "ready" },
  { id: "icon.tool.official-mold", kind: "icon", placeholder: "tool name button", futurePath: "game/assets/resources/p0/content/guanmo.png", status: "ready" },
  { id: "icon.tool.bellows", kind: "icon", placeholder: "tool name button", futurePath: "game/assets/resources/p0/content/fenguangchui.png", status: "ready" },
  { id: "sfx.brick-break", kind: "audio", placeholder: "procedural Web Audio brick-break tone", futurePath: "game/assets/resources/p0/sfx_brick_break.mp3", status: "placeholder" },
  { id: "sfx.ball-lost", kind: "audio", placeholder: "procedural Web Audio low tone", futurePath: "game/assets/resources/p0/sfx_ball_lost.mp3", status: "placeholder" },
  { id: "sfx.round-clear", kind: "audio", placeholder: "procedural Web Audio clear arpeggio", futurePath: "game/assets/resources/p0/sfx_round_clear.mp3", status: "placeholder" },
  { id: "sfx.round-fail", kind: "audio", placeholder: "procedural Web Audio fail tone", futurePath: "game/assets/resources/p0/sfx_round_fail.mp3", status: "placeholder" },
  { id: "bgm.shop", kind: "audio", placeholder: "silent / not yet authored", futurePath: "game/assets/resources/p0/bgm_shop.mp3", status: "placeholder" },
  { id: "bgm.round", kind: "audio", placeholder: "silent / not yet authored", futurePath: "game/assets/resources/p0/bgm_round.mp3", status: "placeholder" },
  { id: "font.body", kind: "font", placeholder: "LXGW WenKai (SIL OFL 1.1)", futurePath: "game/assets/p0/fonts/LXGWWenKaiSC-Subset-Regular.otf", status: "ready" },
  { id: "font.title", kind: "font", placeholder: "Source Han Serif / Noto Serif CJK (SIL OFL 1.1)", futurePath: "game/assets/p0/fonts/NotoSerifSC-Subset-Bold.otf", status: "ready" },
  { id: "font.button", kind: "font", placeholder: "Source Han Serif / Noto Serif CJK (SIL OFL 1.1)", futurePath: "game/assets/p0/fonts/NotoSerifSC-Subset-Bold.otf", status: "ready" },
]);

export function getP0AssetById(id: string): P0AssetEntry | undefined {
  return P0_ASSET_MANIFEST.find((asset) => asset.id === id);
}
