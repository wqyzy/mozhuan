export const PIXEL_PALETTE = {
  canvas: "#0E2226",
  panel: "#102428",
  raised: "#213A3E",
  raisedStrong: "#2C4A4E",
  copper: "#B9532B",
  copperDark: "#6F351D",
  gold: "#F0C568",
  teal: "#58B7AA",
  ink: "#F8ECD2",
  muted: "#B9C6BD",
  danger: "#E06A5A",
  disabled: "#334B4D",
  shadow: "#07181B",
  white: "#FFF7E8",
  black: "#0B1A22",
} as const;

// v3 炉城界面色板：20 个唯一界面色 + 3 个新增场景色（主库称 24+3，实为 23 个必需色）。
// 旧 PIXEL_PALETTE 暂保留，待旧界面迁移完成后另行评审是否移除。
export const FURNACE_CITY_PALETTE = {
  paper: "#F3E6C8",
  paperShade: "#E2D2AE",
  paperDeep: "#C9B48A",
  wood: "#8A6244",
  woodDark: "#5C3F2A",
  woodDeepest: "#3A281C",
  ink: "#383846",
  inkSoft: "#5E5A58",
  inkOnDark: "#FFF7E8",
  ember: "#D97836",
  emberLight: "#F2A33A",
  emberGlow: "#FFE2A3",
  emberDark: "#A8522A",
  cinnabar: "#C46B4E",
  jade: "#4E8E8D",
  jadeLight: "#5AB6B3",
  moss: "#76B46D",
  locked: "#9A9488",
  lockedBg: "#C4BFAE",
  shadow: "#2A2018",
  sceneTemple: "#4D6D8A",
  sceneFarm: "#60AB63",
  sceneDock: "#47ABA9",
} as const;

export const PIXEL_SPACE = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
} as const;

export const PIXEL_FONT = {
  display: 52,
  title: 40,
  section: 32,
  body: 24,
  caption: 18,
  minimum: 16,
  button: 24,
} as const;

export const PIXEL_RADIUS = {
  pixel: 0,
  panel: 8,
  chip: 4,
} as const;

export const PIXEL_STROKE = {
  thin: 1,
  medium: 2,
  thick: 3,
  frame: 4,
} as const;

// 2026-12-13 用户指定：开场标题“炉火不熄”为金色带火焰。
// 金色取已登记的 gold，其余取 v3 色板；只组合已登记色值，不新增颜色。
export const TITLE_FLAME_RECIPE = {
  body: PIXEL_PALETTE.gold,
  highlight: FURNACE_CITY_PALETTE.emberGlow,
  lowlight: FURNACE_CITY_PALETTE.emberLight,
  shade: FURNACE_CITY_PALETTE.emberDark,
  outline: FURNACE_CITY_PALETTE.woodDeepest,
  flameOuter: FURNACE_CITY_PALETTE.emberDark,
  flame: FURNACE_CITY_PALETTE.ember,
  flameInner: FURNACE_CITY_PALETTE.emberLight,
  flameCore: FURNACE_CITY_PALETTE.emberGlow,
} as const;
