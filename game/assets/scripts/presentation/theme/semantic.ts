import { FURNACE_CITY_PALETTE, PIXEL_PALETTE } from "./tokens";

export const SEMANTIC_COLOR = {
  "bg.canvas": PIXEL_PALETTE.canvas,
  "surface.panel": PIXEL_PALETTE.panel,
  "surface.raised": PIXEL_PALETTE.raised,
  "surface.raisedStrong": PIXEL_PALETTE.raisedStrong,
  "text.primary": PIXEL_PALETTE.ink,
  "text.secondary": PIXEL_PALETTE.muted,
  "action.primary": PIXEL_PALETTE.copper,
  "action.primaryText": PIXEL_PALETTE.white,
  "action.secondary": PIXEL_PALETTE.raised,
  "action.secondaryText": PIXEL_PALETTE.ink,
  "state.danger": PIXEL_PALETTE.danger,
  "state.warning": PIXEL_PALETTE.gold,
  "state.success": PIXEL_PALETTE.teal,
  "state.selected": PIXEL_PALETTE.gold,
  "state.disabled": PIXEL_PALETTE.disabled,
  "fx.overdrive": PIXEL_PALETTE.gold,
  "fx.boss": PIXEL_PALETTE.danger,
  "border.frame": PIXEL_PALETTE.gold,
  "border.subtle": PIXEL_PALETTE.raisedStrong,
  "shadow.pixel": PIXEL_PALETTE.shadow,
} as const;

// v3 语义键与旧键并存；新界面必须使用 v3.*，旧键仅供未迁移界面使用。
export const V3_SEMANTIC_COLOR = {
  "v3.surface.paper": FURNACE_CITY_PALETTE.paper,
  "v3.surface.paperShade": FURNACE_CITY_PALETTE.paperShade,
  "v3.surface.paperDeep": FURNACE_CITY_PALETTE.paperDeep,
  "v3.frame.wood": FURNACE_CITY_PALETTE.wood,
  "v3.frame.woodDark": FURNACE_CITY_PALETTE.woodDark,
  "v3.frame.woodDeepest": FURNACE_CITY_PALETTE.woodDeepest,
  "v3.text.primary": FURNACE_CITY_PALETTE.ink,
  "v3.text.secondary": FURNACE_CITY_PALETTE.inkSoft,
  "v3.text.onDark": FURNACE_CITY_PALETTE.inkOnDark,
  "v3.action.primary": FURNACE_CITY_PALETTE.ember,
  "v3.action.primaryHighlight": FURNACE_CITY_PALETTE.emberLight,
  "v3.action.primaryShadow": FURNACE_CITY_PALETTE.emberDark,
  "v3.state.selected": FURNACE_CITY_PALETTE.emberGlow,
  "v3.state.danger": FURNACE_CITY_PALETTE.cinnabar,
  "v3.state.success": FURNACE_CITY_PALETTE.jade,
  "v3.state.successHighlight": FURNACE_CITY_PALETTE.jadeLight,
  "v3.state.complete": FURNACE_CITY_PALETTE.moss,
  "v3.state.disabledText": FURNACE_CITY_PALETTE.locked,
  "v3.state.disabledSurface": FURNACE_CITY_PALETTE.lockedBg,
  "v3.fx.shadow": FURNACE_CITY_PALETTE.shadow,
  "v3.scene.temple": FURNACE_CITY_PALETTE.sceneTemple,
  "v3.scene.farm": FURNACE_CITY_PALETTE.sceneFarm,
  "v3.scene.dock": FURNACE_CITY_PALETTE.sceneDock,
} as const;

export type SemanticColorKey = keyof typeof SEMANTIC_COLOR | keyof typeof V3_SEMANTIC_COLOR;
