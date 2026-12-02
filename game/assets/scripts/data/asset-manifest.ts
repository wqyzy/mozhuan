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
  "font.body": "p0/fonts/NotoSansSC-Subset-Regular-cocos",
  "font.title": "p0/fonts/NotoSerifSC-Subset-Bold-cocos",
} as const;

export type P0ResourceId = keyof typeof P0_RESOURCE_PATHS;
export const P0_FONT_IDS: readonly P0ResourceId[] = ["font.body", "font.title"];

export const P0_ORDER_ASSETS: Readonly<Record<string, P0ResourceId>> = {
  "manual-light-hook": "ware_denggou",
  "light-rack": "ware_dengjia",
  "shade-holder": "ware_dengzhaotuo",
  "plowshare": "ware_lihua",
  "small-bronze-bell": "ware_xiaotongzhong",
};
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
  "v05.bg.daily": "v0.5/backgrounds/d01-720x1280",
  "v05.bg.battle": "v0.5/backgrounds/d02-720x1280",
  "v05.bg.shop": "v0.5/backgrounds/d03-shop-720x1280",
  "v05.bg.town": "v0.5/backgrounds/d03-town-720x1280",
  "v05.font.body": "v0.5/fonts/NotoSansSC-Subset-Regular-cocos",
  "v05.font.title": "v0.5/fonts/NotoSerifSC-Subset-Bold-cocos",
  "v05.ui.panel": "v0.5/ui/c01",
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
  "v05.ui.icon.fire": "v0.5/ui/c06-icon-fire",
  "v05.ui.icon.coin": "v0.5/ui/c06-icon-coin",
  "v05.ui.icon.settings": "v0.5/ui/c06-icon-settings",
  "v05.ui.icon.codex": "v0.5/ui/c06-icon-codex",
  "v05.ui.icon.furnace": "v0.5/ui/c06-icon-furnace",
  "v05.ui.icon.share": "v0.5/ui/c06-icon-share",
  "v05.ui.icon.back": "v0.5/ui/c06-icon-back",
  "v05.ui.icon.calendar": "v0.5/ui/c06-icon-calendar",
  "v05.set.shangyuan": "v0.5/ui/c05-order-tier-1",
  "v05.set.liujin": "v0.5/ui/c05-order-tier-2",
  "v05.set.buxi": "v0.5/ui/c05-order-tier-3",
};
for (let tier = 1; tier <= 5; tier++) V05_PATHS["v05.ui.tier." + tier] = "v0.5/ui/c05-order-tier-" + tier;
for (const state of ["normal", "selected", "locked"]) {
  V05_PATHS["v05.ui.order." + state] = "v0.5/ui/c07-" + state;
  V05_PATHS["v05.ui.tool." + state] = "v0.5/ui/c08-" + state;
}
for (const state of ["normal", "selected", "locked", "discovered", "mythic"]) V05_PATHS["v05.ui.codex." + state] = "v0.5/ui/c09-" + state;
V05_PATHS["v05.ui.codex.locked"] = "v0.5/ui/c09-codex-locked";
V05_PATHS["v05.ui.codex.discovered"] = "v0.5/ui/c09-codex-discovered";
V05_PATHS["v05.ui.codex.mythic"] = "v0.5/ui/c09-codex-mythic";
for (const ware of ["denggou", "dengjia", "dengzhaotuo", "lihua", "xiaotongzhong"]) V05_PATHS["v05.ware." + ware] = "v0.5/content/wares/" + ware;
for (const customer of ["cui", "alu", "laokan", "dingjiu", "suer", "tongbo", "liuxianzi", "laoguan"]) V05_PATHS["v05.customer." + customer] = "v0.5/content/customers/" + customer;
for (const tool of ["fengxiang", "cuojinzhan", "guanmo", "fenguangchui"]) V05_PATHS["v05.tool." + tool] = "v0.5/content/tools/" + tool;
for (const card of ["tiantan", "huanshui", "fenglu", "qingbangshou"]) V05_PATHS["v05.card." + card] = "v0.5/content/cards/" + card;

const V05_FRAME_FILES: Record<string, string[]> = {
  A01: ["frame_00_待机_A.png", "frame_01_待机_B.png", "frame_02_移动_A.png", "frame_03_移动_B.png", "frame_04_挤压.png", "frame_05_命中.png", "frame_06_白热.png", "frame_07_消失.png"],
  A02: ["frame_00_待机_A.png", "frame_01_待机_B.png", "frame_02_左移.png", "frame_03_右移.png", "frame_04_命中回弹.png", "frame_05_护盾.png", "frame_06_白热.png", "frame_07_回稳.png"],
  A03: ["frame_00_余火纹.png", "frame_01_流金.png", "frame_02_不熄炉心.png"],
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
  V05_PATHS["v05.sheet." + group] = "v0.5/core/" + group + "/sprite-sheet";
  V05_FRAME_FILES[group].forEach((file, index) => { V05_PATHS["v05." + group + "." + index] = "v0.5/core/" + group + "/frames/" + file.replace(/\.png$/, ""); });
}
export const V05_RESOURCE_PATHS: Readonly<Record<string, string>> = Object.freeze(V05_PATHS);
const V05_ANIMATION_FRAME_MAP: Record<string, readonly string[]> = {};
for (const group of Object.keys(V05_FRAME_FILES)) V05_ANIMATION_FRAME_MAP[group] = Object.freeze(V05_FRAME_FILES[group].map((_file, index) => "v05." + group + "." + index));
export const V05_ANIMATION_FRAMES: Readonly<Record<string, readonly string[]>> = Object.freeze(V05_ANIMATION_FRAME_MAP);
export const V05_SHEET_RECTS: Readonly<Record<string, readonly (readonly [number, number, number, number])[]>> = Object.freeze({
  A01: [[0,0,128,128],[128,0,128,128],[256,0,128,128],[384,0,128,128],[0,128,128,128],[128,128,128,128],[256,128,128,128],[384,128,128,128]],
  A02: [[0,0,256,128],[256,0,256,128],[512,0,256,128],[768,0,256,128],[0,128,256,128],[256,128,256,128],[512,128,256,128],[768,128,256,128]],
  A03: [[0,0,256,128],[256,0,256,128],[512,0,256,128]],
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
export const V05_FALLBACK_SPRITES: Readonly<Record<string, P0ResourceId>> = Object.freeze({
  "v05.bg.daily": "bg_shop", "v05.bg.battle": "bg_gameplay", "v05.bg.shop": "bg_shop", "v05.bg.town": "bg_shop",
  "v05.ui.panel": "panel_frame", "v05.ui.button.normal": "button_secondary", "v05.ui.button.primary": "button_primary", "v05.ui.button.secondary": "button_secondary", "v05.ui.button.ghost": "button_secondary",
  "v05.ui.card": "scroll_page", "v05.ui.coreProgress": "progress_fill", "v05.ui.icon.fire": "icon_fire", "v05.ui.icon.coin": "icon_coin", "v05.ui.icon.settings": "icon_settings", "v05.ui.icon.codex": "fire_mark_full", "v05.ui.icon.furnace": "icon_fire", "v05.ui.icon.share": "icon_coin", "v05.ui.icon.back": "panel_frame", "v05.ui.icon.calendar": "lantern_on",
  "v05.ware.denggou": "ware_denggou", "v05.ware.dengjia": "ware_dengjia", "v05.ware.dengzhaotuo": "ware_dengzhaotuo", "v05.ware.lihua": "ware_lihua", "v05.ware.xiaotongzhong": "ware_xiaotongzhong",
  "v05.tool.fengxiang": "tool_fengxiang", "v05.tool.cuojinzhan": "tool_cuojinzhan", "v05.tool.guanmo": "tool_guanmo", "v05.tool.fenguangchui": "tool_fenguangchui",
  "v05.card.tiantan": "card_tiantan", "v05.card.huanshui": "card_huanshui", "v05.card.fenglu": "card_fenglu", "v05.card.qingbangshou": "card_qingbangshou",
  "v05.customer.cui": "customer_cui", "v05.customer.alu": "customer_alu", "v05.customer.tongbo": "customer_tongbo",
  "v05.set.shangyuan": "bond_shangyuan", "v05.set.liujin": "fire_mark_full", "v05.set.buxi": "fire_mark_shallow",
  "v05.ui.order.normal": "button_secondary", "v05.ui.order.selected": "button_primary", "v05.ui.order.locked": "button_secondary",
  "v05.ui.tool.normal": "button_secondary", "v05.ui.tool.selected": "button_primary", "v05.ui.tool.locked": "button_secondary",
  "v05.ui.codex.normal": "panel_frame", "v05.ui.codex.selected": "panel_frame", "v05.ui.codex.locked": "panel_frame",
  "v05.ui.codex.discovered": "fire_mark_full", "v05.ui.codex.mythic": "fire_mark_full",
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
  { id: "font.body", kind: "font", placeholder: "Cocos system font", futurePath: "game/assets/resources/p0/fonts/NotoSansSC-Subset-Regular.otf", status: "ready" },
  { id: "font.title", kind: "font", placeholder: "Cocos system font", futurePath: "game/assets/resources/p0/fonts/NotoSerifSC-Subset-Bold.otf", status: "ready" },
]);

export function getP0AssetById(id: string): P0AssetEntry | undefined {
  return P0_ASSET_MANIFEST.find((asset) => asset.id === id);
}