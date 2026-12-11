import { PIXEL_PALETTE } from "./tokens";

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

export type SemanticColorKey = keyof typeof SEMANTIC_COLOR;
