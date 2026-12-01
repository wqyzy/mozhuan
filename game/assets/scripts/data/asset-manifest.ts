export type P0AssetKind = "background" | "illustration" | "icon" | "audio" | "font";

export interface P0AssetEntry {
  id: string;
  kind: P0AssetKind;
  placeholder: string;
  futurePath: string;
  status: "placeholder" | "ready";
}

/**
 * Stable P0 asset ids. Missing files never gate a build: presentation keeps its
 * code-drawn silhouettes and platform adapters keep procedural audio until a
 * licensed resource is registered and imported at the future path.
 */
export const P0_ASSET_MANIFEST: readonly P0AssetEntry[] = Object.freeze([
  { id: "bg.furnace-shop", kind: "background", placeholder: "code-drawn paper, furnace arch and embers", futurePath: "game/assets/resources/p0/bg_furnace_shop.png", status: "placeholder" },
  { id: "bg.round", kind: "background", placeholder: "code-drawn dark workshop", futurePath: "game/assets/resources/p0/bg_round.png", status: "placeholder" },
  { id: "art.light-hook", kind: "illustration", placeholder: "code-drawn hook glyph", futurePath: "game/assets/resources/p0/art_light_hook.png", status: "placeholder" },
  { id: "art.light-rack", kind: "illustration", placeholder: "code-drawn rack glyph", futurePath: "game/assets/resources/p0/art_light_rack.png", status: "placeholder" },
  { id: "art.shade-holder", kind: "illustration", placeholder: "code-drawn holder glyph", futurePath: "game/assets/resources/p0/art_shade_holder.png", status: "placeholder" },
  { id: "art.plowshare", kind: "illustration", placeholder: "code-drawn plow glyph", futurePath: "game/assets/resources/p0/art_plowshare.png", status: "placeholder" },
  { id: "art.small-bronze-bell", kind: "illustration", placeholder: "code-drawn bell glyph", futurePath: "game/assets/resources/p0/art_small_bronze_bell.png", status: "placeholder" },
  { id: "icon.tool.split-hammer", kind: "icon", placeholder: "tool name button", futurePath: "game/assets/resources/p0/icon_split_hammer.png", status: "placeholder" },
  { id: "icon.tool.gold-chisel", kind: "icon", placeholder: "tool name button", futurePath: "game/assets/resources/p0/icon_gold_chisel.png", status: "placeholder" },
  { id: "icon.tool.official-mold", kind: "icon", placeholder: "tool name button", futurePath: "game/assets/resources/p0/icon_official_mold.png", status: "placeholder" },
  { id: "icon.tool.bellows", kind: "icon", placeholder: "tool name button", futurePath: "game/assets/resources/p0/icon_bellows.png", status: "placeholder" },
  { id: "sfx.brick-break", kind: "audio", placeholder: "procedural Web Audio brick-break tone", futurePath: "game/assets/resources/p0/sfx_brick_break.mp3", status: "placeholder" },
  { id: "sfx.ball-lost", kind: "audio", placeholder: "procedural Web Audio low tone", futurePath: "game/assets/resources/p0/sfx_ball_lost.mp3", status: "placeholder" },
  { id: "sfx.round-clear", kind: "audio", placeholder: "procedural Web Audio clear arpeggio", futurePath: "game/assets/resources/p0/sfx_round_clear.mp3", status: "placeholder" },
  { id: "sfx.round-fail", kind: "audio", placeholder: "procedural Web Audio fail tone", futurePath: "game/assets/resources/p0/sfx_round_fail.mp3", status: "placeholder" },
  { id: "bgm.shop", kind: "audio", placeholder: "silent / not yet authored", futurePath: "game/assets/resources/p0/bgm_shop.mp3", status: "placeholder" },
  { id: "bgm.round", kind: "audio", placeholder: "silent / not yet authored", futurePath: "game/assets/resources/p0/bgm_round.mp3", status: "placeholder" },
  { id: "font.body", kind: "font", placeholder: "Cocos system font", futurePath: "game/assets/resources/p0/font_body.ttf", status: "placeholder" },
]);

export function getP0AssetById(id: string): P0AssetEntry | undefined {
  return P0_ASSET_MANIFEST.find((asset) => asset.id === id);
}
