import { PIXEL_FONT, PIXEL_RADIUS, PIXEL_SPACE, PIXEL_STROKE } from "./tokens";

export const BUTTON_SIZE_SPEC = {
  lg: { height: 96, fontSize: 24, iconSize: 48, gap: 12, paddingX: 20 },
  md: { height: 88, fontSize: 20, iconSize: 40, gap: 10, paddingX: 18 },
  sm: { height: 72, fontSize: 18, iconSize: 32, gap: 8, paddingX: 16 },
  dock: { height: 96, fontSize: 18, iconSize: 32, gap: 8, paddingX: 14 },
} as const;

export type ButtonSize = keyof typeof BUTTON_SIZE_SPEC;

export const COMPONENT_SPEC = {
  screen: {
    width: 720,
    height: 1280,
    safeX: 42,
    safeTop: 58,
    safeBottom: 66,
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
