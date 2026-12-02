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