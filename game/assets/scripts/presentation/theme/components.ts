import { PIXEL_FONT, PIXEL_RADIUS, PIXEL_SPACE, PIXEL_STROKE } from "./tokens";

export const BUTTON_SIZE_SPEC = {
  lg: { height: 96, fontSize: 24, iconSize: 48, gap: 12, paddingX: 20 },
  md: { height: 88, fontSize: 24, iconSize: 48, gap: 12, paddingX: 16 },
  sm: { height: 72, fontSize: 18, iconSize: 32, gap: 8, paddingX: 16 },
  dock: { height: 96, fontSize: 24, iconSize: 32, gap: 8, paddingX: 14 },
} as const;

export type ButtonSize = keyof typeof BUTTON_SIZE_SPEC;

/** Display sizes in 720×1280 design pixels; production assets are half these dimensions. */
export const DISPLAY_SIZE_SPEC = {
  ware: { small: 64, medium: 96, large: 128, hero: 192 },
  customer: { medium: 96, large: 112 },
  brick: { displayWidth: 32, displayHeight: 22, collisionWidth: 33, collisionHeight: 22 },
  ball: { displayWidth: 18, displayHeight: 18 },
  pages: {
    P07: { customer: 112, ware: 192 },
    P08: { customer: 96, ware: 96, emptyWare: 128 },
    P16: { customer: 112, ware: 192 },
    P17: { ware: 96 },
  },
} as const;

export type UiSliceInsets = readonly [left: number, top: number, right: number, bottom: number];

export const UI_SLICE_INSETS = {
  legacyPanel: [24, 24, 24, 24],
  fullPanel: [48, 48, 48, 48],
  pixelPanel: [80, 150, 80, 150],
  compactPanel: [12, 16, 12, 16],
  pixelButton: [12, 16, 12, 16],
  legacyButton: [26, 26, 26, 26],
  header: [24, 24, 24, 24],
  ticket: [40, 60, 40, 60],
} as const satisfies Record<string, UiSliceInsets>;

export function resolveUiSliceInsets(id: string): UiSliceInsets | null {
  if (id === "v05.ui.card") return UI_SLICE_INSETS.legacyPanel;
  if (id === "v05.ui.panel") return UI_SLICE_INSETS.fullPanel;
  if (id.startsWith("v05.ui.button.")) return UI_SLICE_INSETS.pixelButton;
  if (id === "v05.ui.badge.nameplate") return UI_SLICE_INSETS.pixelButton;
  if (id.startsWith("v05.ui.header.")) return UI_SLICE_INSETS.header;
  if (id.startsWith("v05.ui.ticket.") || id.startsWith("v05.ui.panel.order.")) return UI_SLICE_INSETS.ticket;
  if (id === "v05.ui.panel.main.compact") return UI_SLICE_INSETS.compactPanel;
  if (id === "v05.ui.panel.combat-hud" || id === "v05.ui.panel.inventory") return UI_SLICE_INSETS.compactPanel;
  if (id.startsWith("v05.ui.panel.")) return UI_SLICE_INSETS.pixelPanel;
  if (/^v05\.ui\.(order|tool|codex)\./.test(id)) return UI_SLICE_INSETS.legacyButton;
  return null;
}

export const COMPONENT_SPEC = {
  screen: {
    width: 720,
    height: 1280,
    safeX: 42,
    safeTop: 58,
    safeBottom: 66,
    minTouchTarget: 40,
    minTouchTargetScreen: 80,
    iconTouchTarget: 48,
    iconTouchTargetScreen: 96,
    contentGap: PIXEL_SPACE.xl,
  },
  panel: {
    radius: PIXEL_RADIUS.panel,
    stroke: PIXEL_STROKE.thick,
    innerStroke: PIXEL_STROKE.thin,
    inset: 10,
    shadowOffset: 6,
  },
  button: {
    minHeight: 96,
    height: 96,
    paddingX: 28,
    radius: PIXEL_RADIUS.pixel,
    stroke: PIXEL_STROKE.thick,
    shadowOffset: 6,
    fontSize: PIXEL_FONT.button,
  },
  label: {
    display: PIXEL_FONT.display,
    title: PIXEL_FONT.title,
    section: PIXEL_FONT.section,
    body: PIXEL_FONT.body,
    caption: PIXEL_FONT.caption,
    minFontSize: PIXEL_FONT.minimum,
    lineGap: 8,
  },
  card: {
    minHeight: 132,
    padding: PIXEL_SPACE.lg,
    gap: PIXEL_SPACE.lg,
    artSize: 92,
    radius: PIXEL_RADIUS.panel,
  },
  progress: {
    height: 14,
    segmentGap: 8,
    radius: PIXEL_RADIUS.pixel,
  },
  dock: {
    height: 132,
    padding: 10,
    itemHeight: 96,
    gap: 6,
    radius: PIXEL_RADIUS.pixel,
  },
  dialog: {
    padding: 32,
    radius: PIXEL_RADIUS.panel,
    stroke: PIXEL_STROKE.frame,
  },
} as const;
