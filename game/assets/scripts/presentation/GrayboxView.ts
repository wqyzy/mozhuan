import {
  Color,
  Graphics,
  Input,
  input,
  Label,
  Node,
  Rect,
  Size,
  Sprite,
  SpriteFrame,
  UITransform,
  Vec3,
  view,
} from "cc";
import type { BrickType, DropType, GameEvent, SimulationSnapshot } from "../core/simulation";
import type { CampaignProgress } from "../core/save";
import type { FurnaceToolDefinition, ModifierCardDefinition, OrderDefinition, QualityResult } from "../core/model";
import { formatText, MVP_TEXT } from "../data/text";
import { COMBAT_BALL_VISUAL_RADIUS, COMBAT_FEEDBACK_PRESETS, COMBAT_PALETTE, combatUsesHitStop, combatUsesShake, type CombatFeedbackPreset } from "../data/combat-visuals";
import type { ViewCommand } from "./ViewCommand";
import { BATTLE_HUD_LAYOUT } from "../data/combat-hud-layout";
import { AssetCatalog } from "./AssetCatalog";
import { COMPONENT_SPEC, DISPLAY_SIZE_SPEC, type ButtonSize } from "./theme/components";
import { SEMANTIC_COLOR, V3_SEMANTIC_COLOR } from "./theme/semantic";
import { PIXEL_FONT, PIXEL_SPACE } from "./theme/tokens";
import {
  createPixelLabel,
  drawCompactFrame,
  drawPixelBall,
  drawPixelButton,
  drawPixelCard,
  drawPixelCore,
  drawPixelDockItem,
  drawPixelPanel,
  measurePixelTextWidth,
  pixelColor,
  resolveButtonLayout,
  type ButtonLayoutOverrides,
  type CompactControlTone,
  type PixelTone,
} from "./components/PixelUI";
import { FlameTitle } from "./components/FlameTitle";
import {
  P0_BRICK_ASSETS,
  V05_ANIMATION_FRAMES,
  V05_FRAME_MS,
  V05_PADDLE_COLLISION_RECT,
  P0_CARD_ASSETS,
  P0_CUSTOMER_ASSETS,
  P0_DROP_ASSETS,
  P0_TOOL_ASSETS,
  resolveCodexAssetId,
  resolveOrderAssetId,
  type P0ResourceId,
} from "../data/asset-manifest";

export interface GrayboxRenderBrick {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  hp: number;
  maxHp: number;
  type: "normal" | "heavy" | "rule" | "eye" | "rebound" | "shield" | "core";
  alive: boolean;
}

export interface GrayboxRenderBall {
  id: string | number;
  x: number;
  y: number;
  radius: number;
}

export interface GrayboxRenderDrop {
  id: string | number;
  x: number;
  y: number;
  type: "multi" | "slow" | "shield" | "wide";
}

export interface GrayboxRenderState {
  bricks: GrayboxRenderBrick[];
  bumpers?: GrayboxRenderBrick[];
  core?: GrayboxRenderBrick | null;
  balls: GrayboxRenderBall[];
  drops: GrayboxRenderDrop[];
  paddleX: number;
  paddleWidth: number;
  paddleY: number;
}

interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  rotation: number;
  spin: number;
  color: Color;
  shard: boolean;
}

interface Floater {
  label: Label;
  life: number;
  maxLife: number;
  drift: number;
}

interface TrailPoint { x: number; y: number; }

interface SpriteCache {
  frame: SpriteFrame | null;
  x: number;
  y: number;
  width: number;
  height: number;
  color: Color;
}

const BRICK_GROUPS: Readonly<Record<GrayboxRenderBrick["type"], string>> = {
  normal: "A04", heavy: "A05", rule: "A06", eye: "A07", rebound: "A08", shield: "A10", core: "A09",
};
const BRICK_RENDER_ORDER: ReadonlyArray<GrayboxRenderBrick["type"]> = ["normal", "heavy", "rule", "eye", "rebound", "shield"];

interface PressableButton {
  node: Node;
  visual: Node;
  backgroundId: string;
  sprite: Sprite | null;
  icon: Sprite | null;
  label: Label;
  width: number;
  height: number;
  visualHeight: number;
  visualShadow: boolean;
  accent: boolean;
  disabled: boolean;
  pressed: boolean;
  pointerId: number | null;
  style: "button" | "card" | "compact";
  compactTone?: CompactControlTone;
}

export interface GrayboxCodexRarityView {
  clears: number;
  fails: number;
}

export interface GrayboxCodexEntry {
  id: string;
  name: string;
  clears: number;
  fails: number;
  wareId?: string;
  itemId?: string;
  assetId?: string;
  highestRarity?: DailyOrderView["rarity"];
  seen: boolean;
  collected: boolean;
  rarities: Partial<Record<DailyOrderView["rarity"], GrayboxCodexRarityView>>;
}

export interface DailyOrderView {
  id: string;
  orderId: string;
  ware: string;
  customerId: string;
  customerName: string;
  rarity: "normal" | "fine" | "rare" | "epic" | "mythic";
  basePrice: number;
  brickCount: number;
  coreHp: number;
}

export interface SceneHubCardView {
  id: string;
  name: string;
  request: string;
  accent: string;
  assetId?: string;
  unlocked: boolean;
  completed: boolean;
  completedCount: number;
  totalScore: number;
}

export interface SceneOrderView {
  id: string;
  name: string;
  assetId?: string;
  buildTag: "multi-ball" | "chain" | "precision";
  rarity: "normal" | "fine" | "rare" | "epic" | "mythic";
  finale: boolean;
  unlocked: boolean;
  completed: boolean;
  bestScore: number;
  bestTimeMs: number;
  requestText: string;
  basePrice: number;
  brickCount: number;
  coreHp: number;
}

export interface SceneChestView {
  threshold: number;
  unlocked: boolean;
  claimed: boolean;
}

export interface SceneOrdersView {
  sceneId: string;
  name: string;
  request: string;
  resultLine: string;
  accent: string;
  assetId?: string;
  totalScore: number;
  completedCount: number;
  orders: SceneOrderView[];
  chests: SceneChestView[];
}

export interface SceneInventoryEntryView {
  id: string;
  name: string;
  rarity: DailyOrderView["rarity"];
  slot: "ball" | "paddle";
  description: string;
  count: number;
  equipped: boolean;
  exchangeCost: number;
}

export interface SceneInventoryView {
  sceneId: string;
  sceneName: string;
  fragments: number;
  itemEffectsEnabled: boolean;
  ballItemId: string | null;
  paddleItemId: string | null;
  items: SceneInventoryEntryView[];
}

export interface GrayboxCodexSetView {
  id: string;
  name: string;
  description: string;
  unlocked: boolean;
  reward: string;
  current: number;
  target: number;
  missing: string[];
}

export interface GrayboxSettlementDetails {
  bondUnlocked?: boolean;
  campaignAdvanced?: boolean;
  chapterCompleted?: boolean;
  sceneId?: string;
  sceneCompleted?: boolean;
  equipmentLabel?: string;
}

// Legacy aliases now resolve to the A-direction semantic palette.
const COLOR_BG = pixelColor(SEMANTIC_COLOR["bg.canvas"]);
const COLOR_TOP = pixelColor(SEMANTIC_COLOR["surface.raised"]);
const COLOR_BOTTOM = pixelColor(SEMANTIC_COLOR["surface.panel"]);
const COLOR_TEXT = pixelColor(SEMANTIC_COLOR["text.primary"]);
const COLOR_MUTED = pixelColor(SEMANTIC_COLOR["text.secondary"]);
const COLOR_ACCENT = pixelColor(SEMANTIC_COLOR["state.warning"]);
const COLOR_RED = pixelColor(SEMANTIC_COLOR["state.danger"]);
const COLOR_BUTTON = pixelColor(SEMANTIC_COLOR["action.secondary"]);
const COLOR_BUTTON_STROKE = pixelColor(SEMANTIC_COLOR["border.frame"]);
const COLOR_DISABLED = pixelColor(SEMANTIC_COLOR["state.disabled"]);
const COLOR_DISABLED_TEXT = pixelColor(SEMANTIC_COLOR["text.secondary"]);
const COLOR_PANEL = pixelColor(SEMANTIC_COLOR["surface.panel"]);
const COLOR_HEAT = pixelColor(SEMANTIC_COLOR["state.warning"]);
const COLOR_HOT = pixelColor(SEMANTIC_COLOR["text.primary"]);
const COLOR_TEAL = pixelColor(SEMANTIC_COLOR["state.success"]);
const COLOR_BLUE = new Color(59, 119, 205);
const COLOR_VIOLET = new Color(139, 91, 185);
const COLOR_GREEN = new Color(61, 157, 103);
const BRICK_COLORS: Record<BrickType, { top: Color; body: Color; edge: Color }> = {
  normal: { top: colorFromHex(COMBAT_PALETTE.bricks.normal.highlight), body: colorFromHex(COMBAT_PALETTE.bricks.normal.body), edge: colorFromHex(COMBAT_PALETTE.bricks.normal.edge) },
  heavy: { top: colorFromHex(COMBAT_PALETTE.bricks.heavy.highlight), body: colorFromHex(COMBAT_PALETTE.bricks.heavy.body), edge: colorFromHex(COMBAT_PALETTE.bricks.heavy.edge) },
  rule: { top: colorFromHex(COMBAT_PALETTE.bricks.eye.highlight), body: colorFromHex(COMBAT_PALETTE.bricks.eye.body), edge: colorFromHex(COMBAT_PALETTE.bricks.eye.edge) },
  eye: { top: colorFromHex(COMBAT_PALETTE.bricks.eye.highlight), body: colorFromHex(COMBAT_PALETTE.bricks.eye.body), edge: colorFromHex(COMBAT_PALETTE.bricks.eye.edge) },
  shield: { top: colorFromHex(COMBAT_PALETTE.bricks.shield.highlight), body: colorFromHex(COMBAT_PALETTE.bricks.shield.body), edge: colorFromHex(COMBAT_PALETTE.bricks.shield.edge) },
  core: { top: colorFromHex(COMBAT_PALETTE.bricks.core.highlight), body: colorFromHex(COMBAT_PALETTE.bricks.core.body), edge: colorFromHex(COMBAT_PALETTE.bricks.core.edge) },
  rebound: { top: colorFromHex(COMBAT_PALETTE.bricks.rebound.highlight), body: colorFromHex(COMBAT_PALETTE.bricks.rebound.body), edge: colorFromHex(COMBAT_PALETTE.bricks.rebound.edge) },
};
const B12_BRICK_ASSETS: Readonly<Record<BrickType, string>> = {
  normal: "v05.combat.brick.normal",
  heavy: "v05.combat.brick.heavy",
  rule: "v05.combat.brick.eye",
  eye: "v05.combat.brick.eye",
  rebound: "v05.combat.brick.rebound",
  shield: "v05.combat.brick.shield",
  core: "v05.combat.core",
};
const B17_BALL_ASSETS: Readonly<Record<string, string>> = {
  "ball-clean-stone": "v05.ball.bluestone",
  "ball-liquid-gold": "v05.ball.gold",
  "ball-starfire": "v05.ball.starfire",
  "ball-echo": "v05.ball.echo",
  "ball-undying": "v05.ball.undying",
};
const B18_PADDLE_ASSETS: Readonly<Record<string, string>> = {
  "paddle-old-wood": "v05.paddle.wooden-tongs",
  "paddle-ember-pattern": "v05.paddle.ember-rune",
  "paddle-hear-fire": "v05.paddle.fire-listener",
};
const B15_SKIN_ASSETS: Readonly<Record<string, string>> = {
  "ember-pattern": "v05.skin.ember",
  "liquid-gold": "v05.skin.gold",
  "undying-heart": "v05.skin.heart",
};
const B18_SKIN_ASSETS: Readonly<Record<string, string>> = {
  ember: "v05.paddle.skin.ember-rune",
  gold: "v05.paddle.skin.gold",
  heart: "v05.paddle.skin.undying-heart",
};
const B11_DROP_ASSETS: Readonly<Record<DropType, string>> = {
  multi: "v05.drop.multi",
  slow: "v05.drop.slow",
  shield: "v05.drop.shield",
  wide: "v05.drop.wide",
};
const DROP_STYLE: Record<DropType, { color: Color; textId: string }> = {
  multi: { color: new Color(20, 190, 170), textId: "drop.multi.name" },
  slow: { color: new Color(45, 130, 245), textId: "drop.slow.name" },
  shield: { color: new Color(165, 80, 235), textId: "drop.shield.name" },
  wide: { color: new Color(55, 185, 80), textId: "drop.wide.name" },
};
const MAX_PARTICLES = COMBAT_FEEDBACK_PRESETS.comfort.particleCap;
const MAX_FLOATERS = 10;
const MAX_TRAIL_SEGMENTS = COMBAT_FEEDBACK_PRESETS.comfort.trailNodes;
const MIN_BUTTON_HEIGHT = COMPONENT_SPEC.button.minHeight;
const P02_HOMEPAGE_LAYOUT = {
  title: { x: 21, y: 29, width: 128, height: 34 },
  coins: { x: 163, y: 33, width: 84, height: 24 },
  fragments: { x: 255, y: 33, width: 84, height: 24 },
  card: { x: 21, y: 104, width: 318, height: 341 },
  arrowLeft: { x: 19, y: 208, width: 44, height: 44 },
  arrowRight: { x: 297, y: 208, width: 44, height: 44 },
  primary: { x: 40, y: 453, width: 184, height: 48 },
  guide: { x: 232, y: 453, width: 88, height: 48 },
  shortcuts: { x: 21, y: 505, width: 153, height: 48, stepX: 165, stepY: 54 },
  backgroundCrop: { x: 90, y: 160, width: 360, height: 640 },
} as const;
// 用户要求图标、文字各自对齐：按固定列排，不再随文案长短整组居中。
const SHORTCUT_COLUMNS: ButtonLayoutOverrides = { iconX: -54, labelLeftX: -30 };
const CHOICE_CARD_COLUMNS: ButtonLayoutOverrides = { iconX: -222, labelLeftX: -176, iconSize: 48, gap: 22, paddingX: 20, fontSize: PIXEL_FONT.body };
const P02_RESOURCE_BAR_SPEC = {
  iconSize: 32,
  iconOffsetX: -62,
  labelOffsetX: -22,
  labelWidth: 36,
  labelHeight: 28,
  labelFontSize: PIXEL_FONT.caption,
  valueOffsetX: 48,
  valueWidth: 54,
  valueHeight: 32,
  valueFontSize: PIXEL_FONT.body,
} as const;
// 128px 原图的 alpha 可见边界；只用于统一运行时可见高度，不改变素材文件。
const P02_RESOURCE_ICON_BOUNDS = {
  "v05.ui.icon.coin": { x: 10, y: 8, width: 108, height: 112 },
  "v05.ui.icon.fire": { x: 27, y: 32, width: 74, height: 88 },
} as const;
const P02_RESOURCE_ICON_TARGET_HEIGHT = P02_RESOURCE_ICON_BOUNDS["v05.ui.icon.coin"].height;
const P02_ARROW_HIT_SIZE = 96;
const P07_ORDER_INTRO_LAYOUT = {
  back: { x: 21, y: 30, width: 48, height: 48 },
  plaque: { x: 73, y: 34, width: 266, height: 40 },
  commission: { x: 21, y: 96, width: 318, height: 204 },
  info: { x: 21, y: 308, width: 318, height: 112 },
  rules: { x: 21, y: 432, width: 318, height: 86 },
  primary: { x: 45, y: 528, width: 270, height: 48 },
} as const;
// 用户要求：订单框下面直接是“开炉”，下面再放一个炉具选择大框；不选就是直接开炉，
// 选了炉具就在开炉按钮上显示。开炉按钮、订单框、炉具框三者同宽对齐。
const P08_TOOL_SELECT_LAYOUT = {
  back: { x: 21, y: 30, width: 48, height: 48 },
  plaque: { x: 73, y: 34, width: 266, height: 40 },
  summary: { x: 21, y: 94, width: 318, height: 56 },
  primary: { x: 21, y: 158, width: 318, height: 48 },
  box: { x: 21, y: 216, width: 318, height: 370 },
  boxTitleY: 160,
  rows: { x: 31, y: 260, width: 298, height: 60, stepY: 64, count: 5 },
  rowIconX: -242,
  rowLabelLeftX: -198,
  rowLabelWidth: 476,
} as const;
const P08_EMPTY_LAYOUT = {
  empty: { x: 21, y: 210, width: 318, height: 210 },
  primary: { x: 45, y: 445, width: 270, height: 48 },
  // 空态次要动作是“返回接单页”，与开炉同尺寸、居中堆叠。
  shop: { x: 45, y: 505, width: 270, height: 48 },
} as const;
const P17_CODEX_LAYOUT = {
  summary: { x: 21, y: 80, width: 318, height: 32 },
  tabs: { x: 21, y: 116, width: 318, height: 32 },
  grid: { x: 32, y: 150, cell: 56, gap: 4, columns: 5, rows: 5 },
  detail: { x: 21, y: 458, width: 318, height: 170 },
  sets: { x: 21, y: 156, width: 318, height: 80, stepY: 84, count: 3 },
  appearance: { x: 21, y: 426, width: 318, height: 164 },
} as const;
const P05_SCENE_ORDERS_LAYOUT = {
  back: { x: 21, y: 34, width: 40, height: 40 },
  plaque: { x: 73, y: 34, width: 266, height: 40 },
  request: { x: 21, y: 80, width: 318, height: 30 },
  progressY: 122,
  orders: { x: 21, y: 144, width: 318, height: 60, stepY: 64, count: 5 },
  chests: { x: 25, y: 466, width: 86, height: 72, stepX: 112 },
  actions: { leftX: 21, rightX: 189, y: 570, width: 150, height: 40 },
} as const;
const P05_SCENE_CHEST_TIERS = ["bronze", "silver", "gold"] as const;
const P06_SCENE_INVENTORY_LAYOUT = {
  back: { x: 21, y: 34, width: 40, height: 40 },
  plaque: { x: 73, y: 34, width: 266, height: 40 },
  equip: { x: 21, y: 84, width: 318, height: 104 },
  prob: { x: 21, y: 194, width: 318, height: 40 },
  heads: { y: 240, height: 26 },
  cards: { leftX: 21, rightX: 189, y: 268, width: 150, height: 62, stepY: 68 },
} as const;
const P01_INTRO_LAYOUT = {
  panelWidth: 620,
  buttonWidth: 420,
  buttonHeight: 96,
} as const;

function p05ScreenRect(rect: { x: number; y: number; width: number; height: number }) {
  return {
    x: (rect.x + rect.width / 2) * 2 - 360,
    y: 640 - (rect.y + rect.height / 2) * 2,
    width: rect.width * 2,
    height: rect.height * 2,
  };
}

function p02ScreenRect(rect: { x: number; y: number; width: number; height: number }) {
  return {
    x: (rect.x + rect.width / 2) * 2 - 360,
    y: 640 - (rect.y + rect.height / 2) * 2,
    width: rect.width * 2,
    height: rect.height * 2,
  };
}

function p02PointInRect(x: number, y: number, rect: { x: number; y: number; width: number; height: number }): boolean {
  return x >= rect.x - rect.width / 2 && x <= rect.x + rect.width / 2
    && y >= rect.y - rect.height / 2 && y <= rect.y + rect.height / 2;
}

function p02CardHit(x: number, y: number): boolean {
  return p02PointInRect(x, y, p02ScreenRect(P02_HOMEPAGE_LAYOUT.card));
}

function p02ArrowHit(x: number, y: number): -1 | 0 | 1 {
  for (const [direction, rect] of [[-1, P02_HOMEPAGE_LAYOUT.arrowLeft], [1, P02_HOMEPAGE_LAYOUT.arrowRight]] as const) {
    const screen = p02ScreenRect(rect);
    if (p02PointInRect(x, y, { ...screen, width: P02_ARROW_HIT_SIZE, height: P02_ARROW_HIT_SIZE })) return direction;
  }
  return 0;
}

const UI_COLOR = {
  canvas: pixelColor(V3_SEMANTIC_COLOR["v3.surface.paper"]),
  panel: pixelColor(V3_SEMANTIC_COLOR["v3.surface.paper"]),
  raised: pixelColor(V3_SEMANTIC_COLOR["v3.surface.paperShade"]),
  text: pixelColor(V3_SEMANTIC_COLOR["v3.text.primary"]),
  muted: pixelColor(V3_SEMANTIC_COLOR["v3.text.secondary"]),
  primary: pixelColor(V3_SEMANTIC_COLOR["v3.action.primary"]),
  primaryText: pixelColor(V3_SEMANTIC_COLOR["v3.text.onDark"]),
  secondary: pixelColor(V3_SEMANTIC_COLOR["v3.surface.paper"]),
  danger: pixelColor(V3_SEMANTIC_COLOR["v3.state.danger"]),
  warning: pixelColor(V3_SEMANTIC_COLOR["v3.action.primaryHighlight"]),
  price: pixelColor(V3_SEMANTIC_COLOR["v3.action.primaryShadow"]),
  success: pixelColor(V3_SEMANTIC_COLOR["v3.state.success"]),
  selected: pixelColor(V3_SEMANTIC_COLOR["v3.state.selected"]),
  disabled: pixelColor(V3_SEMANTIC_COLOR["v3.state.disabledText"]),
  frame: pixelColor(V3_SEMANTIC_COLOR["v3.frame.wood"]),
};
const SCENE_ORDER_MAX_SCORE = 100;
type SceneOrderScoreTone = "full" | "partial" | "unstarted" | "locked";

/** 订单票券的得分说明：同时给出实得分、满分和差值，方便一眼看出是否满分。 */
function describeSceneOrderScore(order: Pick<SceneOrderView, "unlocked" | "completed" | "bestScore">): { text: string; tone: SceneOrderScoreTone } {
  const bestScore = Number.isFinite(order.bestScore) ? Math.max(0, Math.min(SCENE_ORDER_MAX_SCORE, Math.round(order.bestScore))) : 0;
  if (!order.unlocked) return { text: MVP_TEXT["sys.scene.orderScore.locked"], tone: "locked" };
  if (!order.completed) return { text: MVP_TEXT["sys.scene.orderScore.pending"], tone: "unstarted" };
  if (bestScore >= SCENE_ORDER_MAX_SCORE) {
    return { text: formatText(MVP_TEXT["sys.scene.orderScore.full"], { score: bestScore }), tone: "full" };
  }
  return { text: formatText(MVP_TEXT["sys.scene.orderScore.partial"], { score: bestScore, gap: SCENE_ORDER_MAX_SCORE - bestScore }), tone: "partial" };
}
const HUD_TEXT_COLOR = pixelColor(V3_SEMANTIC_COLOR["v3.text.onDark"]);
const HUD_MUTED_COLOR = pixelColor(V3_SEMANTIC_COLOR["v3.text.onDark"], 190);
const HUD_SUCCESS_COLOR = pixelColor(V3_SEMANTIC_COLOR["v3.state.successHighlight"]);
const HUD_DANGER_COLOR = pixelColor(V3_SEMANTIC_COLOR["v3.state.danger"]);
const HIT_STOP_COOLDOWN_MS = 120;
const SHAKE_COOLDOWN_MS = 140;
const PERF_SAMPLE_TARGET = 45;
const BRICK_SPRITE_POOL_SIZE = 480;
const BRICK_LEGEND: Array<{ label: string; color: Color }> = [
  { label: "料砖", color: BRICK_COLORS.normal.body },
  { label: "夹灰器坯", color: BRICK_COLORS.heavy.body },
  { label: "火眼器坯", color: BRICK_COLORS.eye.body },
  { label: "回弹砖", color: BRICK_COLORS.rebound.body },
];

const P0_ORDER_IDS = ["manual-light-hook", "light-rack", "shade-holder", "plowshare", "small-bronze-bell"] as const;
const LAYOUT_IDS = ["wall", "gate", "spiral"] as const;
const GRADE_NAMES = { coarse: "粗品", good: "良品", fine: "精品", divine: "神品" } as const;
const RARITY_STYLE: Readonly<Record<DailyOrderView["rarity"], { color: Color; dark: Color; light: Color }>> = {
  normal: { color: new Color(151, 124, 96), dark: new Color(82, 68, 55), light: new Color(232, 211, 178) },
  fine: { color: new Color(46, 145, 132), dark: new Color(28, 79, 77), light: new Color(190, 235, 218) },
  rare: { color: new Color(55, 112, 190), dark: new Color(31, 58, 112), light: new Color(202, 226, 255) },
  epic: { color: new Color(139, 91, 185), dark: new Color(74, 45, 105), light: new Color(232, 210, 255) },
  mythic: { color: new Color(230, 164, 42), dark: new Color(122, 72, 20), light: new Color(255, 239, 175) },
};
const V05_TOOL_ASSETS: Readonly<Record<string, string>> = { "split-hammer": "v05.tool.fengxiang", "gold-chisel": "v05.tool.cuojinzhan", "official-mold": "v05.tool.guanmo", bellows: "v05.tool.fenguangchui" };
const V05_CARD_ASSETS: Readonly<Record<string, string>> = { "add-coal": "v05.card.tiantan", "change-water": "v05.card.huanshui", "seal-furnace": "v05.card.fenglu", "ask-help": "v05.card.qingbangshou" };
const V05_CUSTOMER_ASSETS: Readonly<Record<string, string>> = { cui: "v05.customer.cui", tie: "v05.customer.tie", monastery: "v05.customer.monastery", alu: "v05.customer.alu", tongbo: "v05.customer.tongbo", zhishi: "v05.customer.zhishi", "lao-kan": "v05.customer.lao-kan", "ding-jiu": "v05.customer.ding-jiu", "su-er": "v05.customer.su-er", "liu-xianzi": "v05.customer.liu-xianzi" };
const GRADE_STAR_COUNTS = { coarse: 1, good: 2, fine: 3, divine: 4 } as const;
const GRADE_STAR_COLORS: Readonly<Record<QualityResult["grade"], Color>> = {
  coarse: new Color(151, 124, 96),
  good: new Color(46, 145, 132),
  fine: new Color(55, 112, 190),
  divine: new Color(230, 164, 42),
};
const RARITY_NAMES = { normal: "普通", fine: "精良", rare: "稀有", epic: "史诗", mythic: "神话" } as const;
const RARITY_TIERS = { normal: 1, fine: 2, rare: 3, epic: 4, mythic: 5 } as const;

function resolveText(id: string): string {
  return (MVP_TEXT as Readonly<Record<string, string>>)[id] ?? id;
}

function orderText(order: OrderDefinition, suffix: "reason" | "goal"): string {
  const legacyId = order.id.replace(/-(normal|fine|rare|epic|mythic)$/, "");
  const key = "line.in.order." + legacyId + "." + suffix;
  const value = resolveText(key);
  if (value !== key) return value;
  if (suffix === "goal") {
    if (order.rarity) {
      const target = order.coreMaxHp ?? 10;
      return order.goal.type === "boss"
        ? "破尽 12 护盾，清空砖块或击核 " + target + " 次"
        : "清空全部砖块，或击核 " + target + " 次";
    }
    return order.goal.type === "boss" ? "先破 12 块护盾，再击破炼器核心" : "击破炼器核心，砖块可以不清";
  }
  return order.name + "，火候要稳。";
}

const SKIN_NAMES: Readonly<Record<string, string>> = { default: "默认外观", "ember-pattern": "余火纹", "liquid-gold": "流金", "undying-heart": "不熄炉心" };
const SET_SKIN_IDS: Readonly<Record<string, string>> = { "shangyuan-lamps": "ember-pattern", liujin: "liquid-gold", buxi: "undying-heart" };
function skinName(id: string): string { return SKIN_NAMES[id] ?? id; }

function equipmentColor(itemId: string | null | undefined, fallback: Color): Color {
  if (itemId === "ball-liquid-gold") return new Color(255, 210, 92);
  if (itemId === "ball-starfire") return new Color(255, 225, 120);
  if (itemId === "ball-echo") return new Color(150, 170, 255);
  if (itemId === "ball-undying") return new Color(255, 150, 80);
  if (itemId === "ball-clean-stone") return new Color(190, 205, 200);
  if (itemId === "paddle-old-wood") return new Color(150, 105, 65);
  if (itemId === "paddle-ember-pattern") return new Color(230, 120, 50);
  if (itemId === "paddle-hear-fire") return new Color(80, 190, 180);
  return fallback;
}

function clamp01(value: number): number {
  return Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : 0;
}

function colorFromHex(value: string, fallback = new Color(255, 255, 255)): Color {
  const match = /^#?([0-9a-f]{6})$/i.exec(value);
  if (!match) return fallback;
  const hex = parseInt(match[1], 16);
  return new Color((hex >> 16) & 255, (hex >> 8) & 255, hex & 255);
}

function hsvToRgb(h: number, s: number, v: number): Color {
  const hue = ((h % 1) + 1) % 1;
  const i = Math.floor(hue * 6);
  const f = hue * 6 - i;
  const p = v * (1 - s);
  const q = v * (1 - f * s);
  const t = v * (1 - (1 - f) * s);
  const rgb = i % 6 === 0 ? [v, t, p] : i % 6 === 1 ? [q, v, p] : i % 6 === 2 ? [p, v, t] : i % 6 === 3 ? [p, q, v] : i % 6 === 4 ? [t, p, v] : [v, p, q];
  return new Color(Math.round(rgb[0] * 255), Math.round(rgb[1] * 255), Math.round(rgb[2] * 255));
}

function animationPhase(id: string, periodMs: number): number {
  let hash = 0;
  for (let index = 0; index < id.length; index++) hash = (hash * 31 + id.charCodeAt(index)) | 0;
  return Math.abs(hash) % Math.max(1, periodMs);
}

function withAlpha(color: Color, alpha: number): Color {
  return new Color(color.r, color.g, color.b, Math.round(clamp01(alpha) * 255));
}

function fadeColor(color: Color, alpha: number): Color {
  return withAlpha(color, alpha);
}

export class GrayboxView {
  private readonly world: Node;
  private readonly uiRoot: Node;
  private readonly graphics: Graphics;
  private readonly graphicsNode: Node;
  private readonly root: Node;
  private readonly onCommand: (command: ViewCommand) => void;
  private readonly assets: AssetCatalog;
  private readonly backgroundNode: Node;
  private readonly backgroundCoverNode: Node;
  private readonly backgroundSprite: Sprite;
  private worldScale = 1;
  private backgroundContainEnabled = false;
  private readonly bossBackdropSprite: Sprite;
  private readonly bossCoreSprite: Sprite;
  private readonly bossShieldSprite: Sprite;
  private readonly whitehotSprite: Sprite;
  private mythicGlows: Array<{ node: Node; graphics: Graphics; width: number; height: number; phase: number }> = [];
  private readonly brickSprites = new Map<string, Sprite>();
  private readonly brickSpritePool: Sprite[] = [];
  private readonly brickBuckets: Record<GrayboxRenderBrick["type"], GrayboxRenderBrick[]> = { normal: [], heavy: [], rule: [], eye: [], rebound: [], shield: [], core: [] };
  private readonly ballSprites = new Map<string | number, Sprite>();
  private readonly ballAuraSprites = new Map<string | number, Sprite>();
  private readonly dropSprites = new Map<string | number, Sprite>();
  private readonly dropAuraSprites = new Map<string | number, Sprite>();
  private readonly spriteCache = new WeakMap<Sprite, SpriteCache>();
  private readonly seenBricks = new Set<string>();
  private readonly seenBalls = new Set<string | number>();
  private readonly seenDrops = new Set<string | number>();
  private readonly seenTrailIds = new Set<string | number>();
  private readonly tmpColor = new Color();
  private paddleSprite: Sprite | null = null;
  private readonly paddleShieldSprite: Sprite;
  private readonly paddlePerfectSprite: Sprite;
  private readonly overdriveSprite: Sprite;
  private readonly hitSparkSprite: Sprite;
  private hudHeatSprite: Sprite | null = null;
  private hudCoreSprite: Sprite | null = null;
  private hudTutorialSprite: Sprite | null = null;
  private currentBackgroundId: string = "v05.bg.shop";
  private backgroundVeilEnabled = true;
  private selectedDailyOrderId = "";
  private selectedToolId: string | null = null;
  private currentBallItemId: string | null = null;
  private sceneCards: Node[] = [];
  private sceneCardViews: SceneHubCardView[] = [];
  private sceneCarousel: Node | null = null;
  private sceneFocusIndex = 0;
  private sceneCardSpacing = 1100;
  private sceneSwipeStartX = 0;
  private sceneSwipeDelta = 0;
  private sceneCarouselTargetX: number | null = null;
  private sceneArrowViews: Array<{ direction: -1 | 1; node: Node; sprite: Sprite; enabled: boolean; pressed: boolean; paint: () => void }> = [];
  private scenePrimaryLabel: Label | null = null;
  private reducedEffects = false;
  private feedbackPreset: CombatFeedbackPreset = COMBAT_FEEDBACK_PRESETS.comfort;
  private hitStopFrames = 0;
  private hitStopRenderPending = false;
  private lastHitStopAtMs = -Infinity;
  private lastShakeAtMs = -Infinity;
  private finisherMs = 0;
  private finisherTriggered = false;
  private lastPaddleX = 0;
  private ballSquashMs = 0;
  private coreSprite: Sprite | null = null;
  private hudLabels: Label[] = [];
  private bossIntroLabels: Label[] = [];
  private choiceCountdown: Label | null = null;
  private activePointerId: number | null = null;
  private lastPointerX = 0;
  private mode: "screen" | "scene-hub" | "round" | "boss-intro" | "choice" = "screen";
  private currentUiPack: "homepage-v3" | "order-original" = "homepage-v3";
  private hudRoundNumber = 1;
  private particles: Particle[] = [];
  private floaters: Floater[] = [];
  private trails = new Map<string | number, TrailPoint[]>();
  private brickFlashes = new Map<string, number>();
  private paddleFlash = 0;
  private paddleSealed = false;
  private shakeTime = 0;
  private shakeDuration = 0;
  private shakeStrength = 0;
  private overdriveActive = false;
  private lastBossPhase = 0;
  private hudHintLabel: Label | null = null;
  private tutorialHintLabel: Label | null = null;
  private tutorialHintRemaining = 0;
  private tutorialHintsSeen = new Set<string>();
  private tutorialOrderActive = false;
  private buttons = new Map<Node, PressableButton>();
  private visualTime = 0;
  private safeArea = { left: 0, top: 0, right: 0, bottom: 0 };
  private renderSamples: number[] = [];
  private frameSamples: number[] = [];
  private lastRenderMs = 0;
  private performanceMode = false;
  private hudTextCache: string[] = [];
  private lastHudUpdateTime = -1;
  private codexEntries: GrayboxCodexEntry[] = [];
  private codexSets: GrayboxCodexSetView[] = [];
  private codexSelectedId = "";
  private codexTab: "wares" | "sets" = "wares";
  private codexSelectedSkin = "default";
  private codexEquipmentLabel = "";
  private codexOnBack?: () => void;
  private introActive = false;
  private introElapsed = 0;
  private introScene = -1;
  private introOnDone?: (skipped: boolean) => void;
  private introFade: Graphics | null = null;
  private introFlameTitle: FlameTitle | null = null;
  private paused = false;
  private pauseOverlay: Node | null = null;
  private shopNoticeMode = false;
  private shopNoticeNode: Node | null = null;
  private shopNoticeRemaining = 0;

  constructor(root: Node, onCommand: (command: ViewCommand) => void, loadBundle?: (name: string) => Promise<void>) {
    this.root = root;
    this.onCommand = onCommand;
    this.assets = new AssetCatalog(loadBundle);
    const visible = view.getVisibleSize();
    const scale = Math.min(visible.width / 720, visible.height / 1280);
    this.worldScale = scale;

    this.world = new Node("GrayboxWorld");
    this.world.parent = root;
    this.world.setPosition(0, 0, 0);
    this.world.setScale(scale, scale, scale);
    const worldTransform = this.world.addComponent(UITransform);
    worldTransform.contentSize = new Size(720, 1280);

    const backdrop = new Node("BackgroundBackdrop");
    backdrop.parent = this.world;
    backdrop.addComponent(UITransform).contentSize = new Size(1280, 1955);
    const backdropGraphics = backdrop.addComponent(Graphics);
    backdropGraphics.fillColor = UI_COLOR.canvas;
    backdropGraphics.fillRect(-640, -977, 1280, 1955);

    this.backgroundCoverNode = new Node("BackgroundCover");
    this.backgroundCoverNode.parent = this.world;
    this.backgroundCoverNode.addComponent(UITransform).contentSize = new Size(720, 1280);
    this.backgroundSprite = this.makeAssetSprite("v05.bg.shop", this.backgroundCoverNode, 0, 0, 720, 1280);
    this.backgroundNode = new Node("AssetBackground");
    this.backgroundNode.parent = this.world;
    this.bossBackdropSprite = this.makeAssetSprite("v05.boss.bell.phase1", this.backgroundNode, 0, 120, 300, 300);
    this.bossBackdropSprite.color = new Color(255, 255, 255, 90);
    this.bossCoreSprite = this.makeAssetSprite("v05.boss.core.phase2", this.backgroundNode, 0, 120, 220, 220);
    this.bossCoreSprite.color = new Color(255, 255, 255, 70);
    this.bossShieldSprite = this.makeAssetSprite("v05.boss.shield.phase1", this.backgroundNode, 0, 120, 260, 260);
    this.bossShieldSprite.color = new Color(255, 255, 255, 80);
    this.whitehotSprite = this.makeAssetSprite("v05.fx.whitehot", this.backgroundNode, 0, 0, 720, 1280);
    this.whitehotSprite.node.active = false;
    this.updateBackgroundCover();

    const graphicsNode = new Node("GameGraphics");
    graphicsNode.parent = this.world;
    graphicsNode.addComponent(UITransform).contentSize = new Size(720, 1280);
    this.graphicsNode = graphicsNode;
    this.graphics = graphicsNode.addComponent(Graphics);
    this.bossBackdropSprite.node.parent = this.graphicsNode;
    this.bossCoreSprite.node.parent = this.graphicsNode;
    this.bossShieldSprite.node.parent = this.graphicsNode;
    this.paddleShieldSprite = this.makeAssetSprite("v05.fx.paddle-shield", this.graphicsNode, 0, 0, 1, 1);
    this.paddlePerfectSprite = this.makeAssetSprite("v05.fx.paddle-perfect", this.graphicsNode, 0, 0, 1, 1);
    this.overdriveSprite = this.makeAssetSprite("v05.fx.overdrive", this.graphicsNode, 0, 0, 1, 1);
    this.hitSparkSprite = this.makeAssetSprite("v05.fx.hit", this.graphicsNode, 0, 0, 1, 1);
    this.paddleShieldSprite.node.active = false;
    this.paddlePerfectSprite.node.active = false;
    this.overdriveSprite.node.active = false;
    this.hitSparkSprite.node.active = false;
    for (let i = 0; i < MAX_PARTICLES; i++) {
      this.particles.push({ active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 1, size: 3, rotation: 0, spin: 0, color: COLOR_ACCENT, shard: false });
    }

    this.uiRoot = new Node("UIRoot");
    this.uiRoot.parent = this.world;
    this.uiRoot.addComponent(UITransform).contentSize = new Size(720, 1280);

    input.on(Input.EventType.TOUCH_START, this.onTouchStart, this);
    input.on(Input.EventType.TOUCH_MOVE, this.onTouchMove, this);
    input.on(Input.EventType.TOUCH_END, this.onTouchEnd, this);
    input.on(Input.EventType.TOUCH_CANCEL, this.onTouchCancel, this);
  }

  /** Loads every P0 resource once; individual failures are logged and never reject. */
  async loadAssets(): Promise<void> {
    await this.assets.loadAll();
    this.bindAssetSprites(this.world);
    this.applyAssetFonts(this.world);
    this.prepareBrickSpritePool();
    for (const button of this.buttons.values()) this.paintButton(button);
    this.drawBackground();
    console.log("[FurnaceFire] P0 assets ready; failures=" + this.assets.getFailureCount());
  }

  private prepareBrickSpritePool(): void {
    while (this.brickSpritePool.length < BRICK_SPRITE_POOL_SIZE) {
      const sprite = this.makeAssetSprite("v05.A04.0", this.graphicsNode, 0, 0, 1, 1);
      sprite.node.active = false;
      this.brickSpritePool.push(sprite);
    }
  }

  private makeAssetSprite(id: string | null | undefined, parent: Node, x: number, y: number, width: number, height: number, alpha = 1): Sprite {
    id = this.resolveUserUiAssetId(id ?? "");
    const node = new Node(id ? "asset:" + id : "AssetSprite");
    node.parent = parent;
    node.setPosition(x, y, 0);
    node.addComponent(UITransform).contentSize = new Size(width, height);
    const sprite = node.addComponent(Sprite);
    const sliced = Boolean(id && this.assets.getUiSliceInsets(id));
    sprite.sizeMode = Sprite.SizeMode.CUSTOM;
    sprite.type = sliced ? Sprite.Type.SLICED : Sprite.Type.SIMPLE;
    sprite.spriteFrame = this.assets.getSprite(id);
    sprite.color = new Color(255, 255, 255, Math.round(clamp01(alpha) * 255));
    return sprite;
  }

  private resolveUserUiAssetId(id: string): string {
    if (!id) return id;
    if (id.startsWith("v05.ui.pilot.")) {
      return id.replace("v05.ui.pilot.", "v05.ui.user.")
        .replace("v05.ui.user.home.", "v05.ui.user.homepage-v3.")
        .replace("v05.ui.user.order.", "v05.ui.user.order-original.");
    }
    if (id.startsWith("v05.ui.user.")) return id;
    const match = /^v05\.ui\.v3\.(button\.(?:primary|secondary|ghost|disabled)|panel\.(?:dialog|card|hud)|ticket\.(?:normal|selected|locked)|plaque|counter|nameplate)(.*)$/.exec(id);
    if (match) {
      let target = match[1];
      if (target === "button.ghost" || target === "button.disabled") target = "button.secondary";
      if (target === "panel.card" || target === "panel.hud") target = "panel.compact";
      if (target === "counter") target = "panel.compact";
      if (target === "nameplate") target = "plaque";
      return "v05.ui.user." + this.currentUiPack + "." + target + match[2];
    }
    if (id.startsWith("v05.ui.setting.")) return "v05.ui.user." + this.currentUiPack + ".button.secondary";
    if (id.startsWith("v05.ui.ticket.wide.")) return "v05.ui.user." + this.currentUiPack + ".ticket." + id.split(".").pop();
    if (id === "v05.ui.card" || id === "v05.ui.panel") return "v05.ui.user." + this.currentUiPack + ".panel.dialog";
    return id;
  }

  private makeOptionalAssetSprite(id: string, parent: Node, x: number, y: number, width: number, height: number, alpha = 1): Sprite | null {
    const sprite = this.makeAssetSprite(id, parent, x, y, width, height, alpha);
    if (sprite.spriteFrame) return sprite;
    sprite.node.active = false;
    return null;
  }

  private makeRarityBadge(parent: Node, rarity: DailyOrderView["rarity"], x: number, y: number, size: number, showLabel = true, alpha = 1): Node {
    const node = new Node("RarityBadge:" + rarity);
    node.parent = parent;
    node.setPosition(x, y, 0);
    const width = Math.max(size, showLabel ? 86 : size);
    const height = size + (showLabel ? 24 : 0);
    node.addComponent(UITransform).contentSize = new Size(width, height);
    const iconY = showLabel ? 10 : 0;
    const sprite = this.makeOptionalAssetSprite("v05.ui.badge." + rarity, node, 0, iconY, size, size, alpha);
    if (!sprite) {
      const style = RARITY_STYLE[rarity];
      const g = node.addComponent(Graphics);
      g.fillColor = withAlpha(style.dark, alpha);
      g.roundRect(-size / 2, iconY - size / 2, size, size, 8);
      g.fill();
      g.strokeColor = withAlpha(style.color, alpha);
      g.lineWidth = 2;
      g.roundRect(-size / 2 + 1, iconY - size / 2 + 1, size - 2, size - 2, 7);
      g.stroke();
    }
    if (showLabel) {
      const label = this.makeLabel(RARITY_NAMES[rarity], 0, -size / 2 - 4, 16, UI_COLOR.text, width, 22);
      label.node.parent = node;
      label.node.setPosition(0, -size / 2 - 4, 0);
    }
    return node;
  }

  private makeStatusLabel(parent: Node, text: string, kind: "locked" | "complete" | "current", x: number, y: number, width = 150, color = UI_COLOR.muted): Label {
    const node = new Node("StatusBadge:" + kind);
    node.parent = parent;
    node.setPosition(x, y, 0);
    node.addComponent(UITransform).contentSize = new Size(width, 30);
    const fontSize = 24;
    const textWidth = Math.min(width, measurePixelTextWidth(text, fontSize));
    const labelX = width / 2 - textWidth / 2;
    if (kind !== "current") {
      const iconX = labelX - textWidth / 2 - 16;
      if (kind === "locked") {
        const icon = this.makeOptionalAssetSprite("v05.ui.badge.status.locked", node, iconX, 0, 28, 28);
        if (!icon) {
          const g = node.addComponent(Graphics);
          g.fillColor = UI_COLOR.disabled;
          g.circle(iconX, 0, 12);
          g.fill();
        }
      } else {
        const g = node.addComponent(Graphics);
        g.strokeColor = UI_COLOR.success;
        g.lineWidth = 7;
        g.moveTo(iconX - 10, 9);
        g.lineTo(iconX - 1, -2);
        g.lineTo(iconX + 12, 11);
        g.stroke();
      }
    }
    const label = this.makeLabel(text, labelX, 0, fontSize, color, textWidth + 4, 32);
    label.node.parent = node;
    label.node.setPosition(labelX, 0, 0);
    label.horizontalAlign = Label.HorizontalAlign.RIGHT;
    return label;
  }

  private makeNameplate(parent: Node, text: string, x: number, y: number, width: number, height = 56, fontSize = 20, color = UI_COLOR.text): Label {
    if (this.assets.getUiSliceInsets("v05.ui.v3.nameplate")) this.makeOptionalAssetSprite("v05.ui.v3.nameplate", parent, x, y, width, height);
    return this.makeLabel(text, x, y, fontSize, pixelColor(SEMANTIC_COLOR["shadow.pixel"]), width - 28, height - 8);
  }

  private makeCompactTag(text: string, x: number, y: number, width: number, height: number, fontSize = PIXEL_FONT.body, tone: CompactControlTone = "brown"): Label {
    const node = new Node("CompactTag");
    node.parent = this.uiRoot;
    node.setPosition(x, y, 0);
    node.addComponent(UITransform).contentSize = new Size(width, height);
    drawCompactFrame(node.addComponent(Graphics), width, height, tone);
    const label = this.makeLabel(text, 0, 0, fontSize, tone === "paper" ? UI_COLOR.text : UI_COLOR.primaryText, width - 20, height - 12);
    label.node.parent = node;
    label.node.setPosition(0, 0, 0);
    return label;
  }

  private breakOrderRequest(text: string): string {
    const clean = text.replace(/\r?\n/g, "");
    if (measurePixelTextWidth(clean, PIXEL_FONT.body) <= 420) return text;
    const preferred = ["能挂", "能提", "照得稳", "照得", "会转", "重新发声", "不闷", "稳当"];
    for (const token of preferred) {
      const index = clean.indexOf(token);
      if (index >= 4 && index <= Math.ceil(clean.length * 0.62)) return clean.slice(0, index) + "\n" + clean.slice(index);
    }
    const middle = Math.ceil(clean.length / 2);
    return clean.slice(0, middle) + "\n" + clean.slice(middle);
  }

  private makePanel(parent: Node, x: number, y: number, width: number, height: number, alpha = 250, forceGraphics = false, assetId?: string): Node {
    const node = new Node("PixelPanel");
    node.parent = parent;
    node.setPosition(x, y, 0);
    node.addComponent(UITransform).contentSize = new Size(width, height);
    const resolvedAssetId = this.resolveUserUiAssetId(assetId ?? (height <= 150 ? "v05.ui.v3.panel.hud" : width <= 420 || height <= 320 ? "v05.ui.v3.panel.card" : "v05.ui.v3.panel.dialog"));
    if (!forceGraphics && this.assets.getUiSliceInsets(resolvedAssetId) && this.makeOptionalAssetSprite(resolvedAssetId, node, 0, 0, width, height, alpha / 255)) return node;
    const g = node.addComponent(Graphics);
    drawPixelPanel(g, width, height, { tone: "panel", shadow: false });
    return node;
  }

  private makeTicketPanel(parent: Node, x: number, y: number, width: number, height: number): Node {
    const node = new Node("PixelOrderTicketPanel");
    node.parent = parent;
    node.setPosition(x, y, 0);
    node.addComponent(UITransform).contentSize = new Size(width, height);
    const assetId = "v05.ui.v3.ticket.normal";
    if (this.assets.getUiSliceInsets(assetId) && this.makeOptionalAssetSprite(assetId, node, 0, 0, width, height)) return node;
    const g = node.addComponent(Graphics);
    drawPixelPanel(g, width, height, { tone: "raised", shadow: true });
    g.strokeColor = withAlpha(UI_COLOR.frame, 0.55); g.lineWidth = 1;
    for (let dash = -height / 2 + 18; dash < height / 2 - 18; dash += 14) {
      g.moveTo(-width / 2 + 26, dash); g.lineTo(-width / 2 + 26, dash + 7); g.stroke();
    }
    g.fillColor = UI_COLOR.canvas; g.circle(-width / 2, 0, 8); g.fill(); g.circle(width / 2, 0, 8); g.fill();
    return node;
  }

  private setAssetSprite(sprite: Sprite | null, id: string | null | undefined, x: number, y: number, width: number, height: number, alpha = 1): boolean {
    if (!sprite) return false;
    return this.applySpriteState(sprite, this.assets.getSprite(id), x, y, width, height, alpha);
  }

  private applySpriteState(sprite: Sprite, frame: SpriteFrame | null, x: number, y: number, width: number, height: number, alpha: number): boolean {
    const cache = this.spriteCache.get(sprite);
    const targetAlpha = Math.round(clamp01(alpha) * 255);
    if (!cache) {
      sprite.spriteFrame = frame;
      sprite.node.setPosition(x, y, 0);
      const ut = sprite.node.getComponent(UITransform);
      if (ut) ut.contentSize = new Size(width, height);
      sprite.color = new Color(255, 255, 255, targetAlpha);
      this.spriteCache.set(sprite, { frame, x, y, width, height, color: new Color(255, 255, 255, targetAlpha) });
      return Boolean(frame);
    }
    if (cache.frame !== frame) { sprite.spriteFrame = frame; cache.frame = frame; }
    if (Math.abs(cache.x - x) > 0.01 || Math.abs(cache.y - y) > 0.01) {
      sprite.node.setPosition(x, y, 0);
      cache.x = x; cache.y = y;
    }
    if (Math.abs(cache.width - width) > 0.01 || Math.abs(cache.height - height) > 0.01) {
      const ut = sprite.node.getComponent(UITransform);
      if (ut) ut.contentSize = new Size(width, height);
      cache.width = width; cache.height = height;
    }
    if (cache.color.r !== 255 || cache.color.g !== 255 || cache.color.b !== 255 || cache.color.a !== targetAlpha) {
      sprite.color = new Color(255, 255, 255, targetAlpha);
      cache.color = new Color(255, 255, 255, targetAlpha);
    }
    return Boolean(frame);
  }

  private setSpriteTint(sprite: Sprite, color: Color): void {
    const cache = this.spriteCache.get(sprite);
    if (cache && cache.color.r === color.r && cache.color.g === color.g && cache.color.b === color.b && cache.color.a === color.a) return;
    sprite.color = color;
    if (cache) cache.color = new Color(color.r, color.g, color.b, color.a);
  }

  setPaused(paused: boolean): void {
    if (this.paused === paused) return;
    this.paused = paused;
    if (this.pauseOverlay) {
      for (const node of this.buttons.keys()) {
        if (node.parent === this.pauseOverlay) this.buttons.delete(node);
      }
      this.pauseOverlay.removeFromParent();
      this.pauseOverlay = null;
    }
    if (!paused) { this.currentUiPack = "homepage-v3"; return; }
    this.currentUiPack = "order-original";
    const overlay = new Node("PauseOverlay");
    overlay.parent = this.uiRoot;
    overlay.addComponent(UITransform).contentSize = new Size(720, 1280);
    const g = overlay.addComponent(Graphics);
    g.fillColor = new Color(7, 24, 27, 225);
    g.fillRect(-360, -640, 720, 1280);
    this.makePanel(overlay, 0, 0, 560, 360);
    const title = this.makeLabel(MVP_TEXT["sys.pause.title"], 0, 90, 40, UI_COLOR.warning, 480, 56);
    title.node.parent = overlay; title.node.setPosition(0, 90, 0);
    const hint = this.makeLabel(MVP_TEXT["sys.pause.hint"], 0, 20, 20, UI_COLOR.muted, 480, 60);
    hint.node.parent = overlay; hint.node.setPosition(0, 20, 0);
    const resume = this.makeButton(MVP_TEXT["sys.pause.resume"], 0, -90, 420, 96, () => this.command({ type: "TOGGLE_PAUSE" }), true, 26);
    resume.parent = overlay; resume.setPosition(0, -90, 0);
    this.pauseOverlay = overlay;
  }

  setReducedEffects(enabled: boolean): void {
    this.reducedEffects = Boolean(enabled);
    this.feedbackPreset = this.reducedEffects ? COMBAT_FEEDBACK_PRESETS.comfort : COMBAT_FEEDBACK_PRESETS.strong;
  }

  /** Hit-stop freezes presentation only; the simulation keeps advancing. */
  shouldSkipRoundRender(): boolean {
    return this.hitStopFrames > 0 && !this.hitStopRenderPending;
  }

  private animationSprite(group: string): Sprite | null {
    if (this.assets.getAnimationFrames(group).length === 0) return null;
    if (!this.coreSprite) this.coreSprite = this.makeAssetSprite("v05." + group + ".0", this.graphicsNode, 0, 0, 1, 1);
    return this.coreSprite;
  }

  private setAnimationSprite(sprite: Sprite | null, group: string, frameIndex: number, x: number, y: number, width: number, height: number, alpha = 1): boolean {
    const frames = this.assets.getAnimationFrames(group);
    if (!sprite || frames.length === 0) return false;
    const index = Math.max(0, Math.min(frames.length - 1, frameIndex));
    return this.applySpriteState(sprite, frames[index], x, y, width, height, alpha);
  }

  private bindAssetSprites(node: Node): void {
    if (node.name.startsWith("asset:")) {
      const sprite = node.getComponent(Sprite);
      if (sprite) sprite.spriteFrame = this.assets.getSprite(node.name.slice(6));
    }
    for (const child of node.children) this.bindAssetSprites(child);
  }

  private applyAssetFonts(node: Node): void {
    const label = node.getComponent(Label);
    if (label) {
      // 按钮文字用思源宋体；对话框/正文用霞鹜文楷；大号标题仍用宋体。
      if (node.name === "ButtonLabel") label.font = this.assets.getFont("font.button");
      else label.font = this.assets.getFont(label.fontSize >= 34 ? "font.title" : "font.body");
    }
    for (const child of node.children) this.applyAssetFonts(child);
  }

  /** Converts platform pixels into the same 720×1280 design space as the UI. */
  setSafeAreaInsets(insets: { left: number; top: number; right: number; bottom: number }, windowInfo: { width: number; height: number }): void {
    const width = Number.isFinite(windowInfo.width) && windowInfo.width > 0 ? windowInfo.width : 720;
    const height = Number.isFinite(windowInfo.height) && windowInfo.height > 0 ? windowInfo.height : 1280;
    const scale = Math.min(width / 720, height / 1280);
    const clean = (value: number) => Number.isFinite(value) ? Math.max(0, value) : 0;
    this.safeArea = {
      left: Math.min(clean(insets.left) / scale, 180),
      top: Math.min(clean(insets.top) / scale, 180),
      right: Math.min(clean(insets.right) / scale, 180),
      bottom: Math.min(clean(insets.bottom) / scale, 180),
    };
    this.uiRoot.setPosition(0, (this.safeArea.bottom - this.safeArea.top) / 2, 0);
    this.updateBackgroundCover();
  }

  private updateBackgroundCover(): void {
    const visible = view.getVisibleSize();
    const coverScale = this.backgroundContainEnabled
      ? Math.min(visible.width / 720, visible.height / 1280)
      : Math.max(visible.width / 720, visible.height / 1280);
    const localScale = this.worldScale > 0 ? coverScale / this.worldScale : 1;
    this.backgroundCoverNode.setScale(localScale, localScale, localScale);
  }

  /** Ephemeral feedback for share outcomes without replacing the settlement. */
  showNotice(message: string, y = -365, drift = 58): void {
    if (!message) return;
    if (this.shopNoticeMode) {
      this.shopNoticeNode?.removeFromParent();
      this.shopNoticeNode = null;
      const width = Math.max(232, Math.ceil(measurePixelTextWidth(message, PIXEL_FONT.body)) + 52);
      const height = 60;
      const node = new Node("ShopNotice");
      node.parent = this.uiRoot;
      node.setPosition(0, 176, 0);
      node.addComponent(UITransform).contentSize = new Size(width, height);
      const g = node.addComponent(Graphics);
      drawCompactFrame(g, width, height, "toast");
      const label = this.makeLabel(message, 0, 0, PIXEL_FONT.body, UI_COLOR.primaryText, width - 28, 36);
      label.node.parent = node;
      label.node.setPosition(0, 0, 0);
      this.shopNoticeNode = node;
      this.shopNoticeRemaining = 2.4;
      return;
    }
    this.spawnFloater(message, 0, y, COLOR_ACCENT, 23, drift);
    const floater = this.floaters[this.floaters.length - 1];
    if (floater) floater.life = floater.maxLife = 2.4;
  }

  destroy(): void {
    this.resetFeedback();
    input.off(Input.EventType.TOUCH_START, this.onTouchStart, this);
    input.off(Input.EventType.TOUCH_MOVE, this.onTouchMove, this);
    input.off(Input.EventType.TOUCH_END, this.onTouchEnd, this);
    input.off(Input.EventType.TOUCH_CANCEL, this.onTouchCancel, this);
    this.buttons.clear();
    this.world.removeFromParent();
  }

  /** Presentation-only event effects; safe in every screen and during headless probes. */
  handleEvent(event: GameEvent): void {
    switch (event.type) {
      case "BRICK_HIT":
        if (event.brickType === "heavy") this.showTutorialHint("heavy");
        if (combatUsesHitStop("BRICK_HIT", event.brickType, this.feedbackPreset)) this.triggerHitStop();
        this.brickFlashes.set(event.brickId, 0.11);
        this.emitParticles(event.x, event.y, Math.min(2, this.feedbackPreset.brickParticles), BRICK_COLORS[event.brickType].top, false, 90);
        break;
      case "BRICK_DESTROYED":
        if (event.brickType === "eye") this.showTutorialHint("eye");
        this.brickFlashes.delete(event.brickId);
        this.emitParticles(event.x, event.y, this.feedbackPreset.brickParticles, BRICK_COLORS[event.brickType].body, true, event.overdrive ? 230 : 180);
        if (combatUsesShake("BRICK_DESTROYED", event.brickType, this.feedbackPreset)) this.addShake(this.feedbackPreset.maxShakeMs / 1000, this.feedbackPreset.maxShakePx);
        break;
      case "PADDLE_HIT":
        this.showTutorialHint("drag");
        this.ballSquashMs = 80;
        this.paddleFlash = 0.16;
        this.emitParticles(event.x, event.y, event.perfect ? 4 : 2, event.perfect ? COLOR_HOT : COLOR_ACCENT, false, 140);
        if (event.perfect) this.spawnFloater(MVP_TEXT["sys.fx.perfect"], 0, -455, COLOR_ACCENT, 25);
        break;
      case "DROP_PICKED_UP":
        this.showTutorialHint("drop");
        this.emitParticles(event.x, event.y, 6, DROP_STYLE[event.dropType].color, false, 160);
        this.spawnFloater(formatText(MVP_TEXT["sys.fx.pickup"], { name: resolveText(DROP_STYLE[event.dropType].textId) }), 0, -455, DROP_STYLE[event.dropType].color, 24);
        break;
      case "OVERDRIVE_START":
        this.overdriveActive = true;
        this.trails.clear();
        this.emitParticles(0, -300, 12, COLOR_HOT, false, 420);
        if (combatUsesShake("OVERDRIVE_START", undefined, this.feedbackPreset)) this.addShake(this.feedbackPreset.maxShakeMs / 1000, this.feedbackPreset.maxShakePx);
        this.spawnFloater(MVP_TEXT["sys.fx.overdriveStart"], 0, -455, COLOR_RED, 30);
        break;
      case "OVERDRIVE_END":
        this.overdriveActive = false;
        this.spawnFloater(MVP_TEXT["sys.fx.overdriveEnd"], 0, -455, COLOR_MUTED, 24);
        break;
      case "COMBO_MILESTONE":
        if (event.combo > 0) this.spawnFloater(formatText(MVP_TEXT["sys.fx.combo"], { combo: event.combo }), 0, -455, COLOR_ACCENT, 30);
        break;
      case "CARD_APPLIED":
        if (event.cardId === "seal-furnace") this.paddleSealed = true;
        this.spawnFloater(resolveText("sys.fx.card." + (event.cardId === "add-coal" ? "coal" : event.cardId === "change-water" ? "water" : event.cardId === "seal-furnace" ? "seal" : "help")), 0, -455, event.cardId === "seal-furnace" ? COLOR_HOT : COLOR_ACCENT, 25);
        break;
      case "STATE_CHANGED":
        if (event.state === "RoundStart" || event.state === "Boss" || event.state === "BossIntro") {
          this.trails.clear();
          if (event.state === "Boss" && combatUsesShake("BOSS", undefined, this.feedbackPreset)) this.addShake(this.feedbackPreset.maxShakeMs / 1000, this.feedbackPreset.maxShakePx);
          if (event.state === "RoundStart") this.spawnFloater(MVP_TEXT["sys.fx.roundStart"], 0, -455, COLOR_ACCENT, 28);
          if (event.state === "Boss") this.spawnFloater(MVP_TEXT["sys.fx.bossPhase"], 0, -455, COLOR_RED, 28);
        }
        if (event.state === "OrderSelect" || event.state === "RoundEnd" || event.state === "Settlement") this.resetFeedback();
        break;
      case "CHOICE_OPEN":
        break;
      case "CORE_HIT":
        this.showTutorialHint("core");
        if (combatUsesHitStop("CORE_HIT", undefined, this.feedbackPreset)) this.triggerHitStop();
        if (combatUsesShake("CORE_HIT", undefined, this.feedbackPreset)) this.addShake(this.feedbackPreset.maxShakeMs / 1000, this.feedbackPreset.maxShakePx);
        break;
      case "BUMPER_HIT":
        this.showTutorialHint("rebound");
        this.emitParticles(event.x, event.y, 2, BRICK_COLORS.rebound.top, false, 90);
        break;
    }
  }

  private showTutorialHint(hintId: "drag" | "core" | "card" | "heavy" | "eye" | "rebound" | "drop"): void {
    if (!this.tutorialOrderActive || this.tutorialHintsSeen.has(hintId) || !this.tutorialHintLabel) return;
    const textId = "sys.scene.tutorial.hint." + hintId;
    const text = (MVP_TEXT as Readonly<Record<string, string>>)[textId];
    if (!text) return;
    this.tutorialHintsSeen.add(hintId);
    this.tutorialHintLabel.string = text;
    this.tutorialHintLabel.node.active = true;
    if (this.hudTutorialSprite) this.hudTutorialSprite.node.active = true;
    this.tutorialHintRemaining = 3.2;
    this.command({ type: "MARK_TUTORIAL_HINT", hintId });
  }

  private triggerHitStop(): void {
    if (this.overdriveActive) return;
    const now = Date.now();
    if (now - this.lastHitStopAtMs < HIT_STOP_COOLDOWN_MS) return;
    this.lastHitStopAtMs = now;
    this.hitStopFrames = 1;
    this.hitStopRenderPending = true;
  }

  private effectScale(): number {
    return this.performanceMode ? 0.65 : 1;
  }

  /** Advances purely visual timers. dt is seconds, clamped for lifecycle stalls. */
  tick(dt: number): void {
    if (!Number.isFinite(dt) || dt <= 0) return;
    if (this.mode === "round") {
      this.frameSamples.push(dt);
      if (this.frameSamples.length > 120) this.frameSamples.shift();
      if (!this.performanceMode && this.frameSamples.length >= PERF_SAMPLE_TARGET) {
        let total = 0;
        for (const sample of this.frameSamples) total += sample;
        if (total / this.frameSamples.length > 1 / 38) this.performanceMode = true;
      }
    }
    const step = Math.min(dt, 0.05);
    if (this.hitStopFrames > 0) { this.hitStopFrames--; return; }
    this.ballSquashMs = Math.max(0, this.ballSquashMs - step * 1000);
    this.finisherMs = Math.max(0, this.finisherMs - step * 1000);
    this.visualTime += step * (this.finisherMs > 0 ? 0.25 : 1);
    if (this.introActive) this.updateIntro(step);
    if (this.mode === "scene-hub" && this.sceneCarousel && this.sceneCarouselTargetX !== null) {
      const current = this.sceneCarousel.position.x;
      const next = current + (this.sceneCarouselTargetX - current) * Math.min(1, step * 12);
      this.sceneCarousel.setPosition(next, p02ScreenRect(P02_HOMEPAGE_LAYOUT.card).y, 0);
      if (Math.abs(this.sceneCarouselTargetX - next) < 0.5) {
        this.sceneCarousel.setPosition(this.sceneCarouselTargetX, p02ScreenRect(P02_HOMEPAGE_LAYOUT.card).y, 0);
        this.sceneCarouselTargetX = null;
      }
    }
    this.updateMythicGlows();
    let activeParticles = 0;
    for (const particle of this.particles) {
      if (!particle.active) continue;
      particle.life -= step;
      if (particle.life <= 0) { particle.active = false; continue; }
      if (this.performanceMode && ++activeParticles > 48) { particle.active = false; continue; }
      particle.x += particle.vx * step;
      particle.y += particle.vy * step;
      particle.vy -= 260 * step;
      particle.vx *= 1 - 1.8 * step;
      particle.rotation += particle.spin * step;
    }
    for (let i = this.floaters.length - 1; i >= 0; i--) {
      const floater = this.floaters[i];
      floater.life -= step;
      if (floater.life <= 0) {
        floater.label.node.removeFromParent();
        this.floaters.splice(i, 1);
        continue;
      }
      const progress = 1 - floater.life / floater.maxLife;
      floater.label.node.setPosition(floater.label.node.position.x, floater.label.node.position.y + floater.drift * step, 0);
      floater.label.color = fadeColor(floater.label.color, Math.min(1, (1 - progress) * 2.5));
    }
    for (const [id, points] of this.trails) {
      for (const point of points) point.y -= 95 * step;
      if (points.length > 0) points.shift();
      if (points.length === 0) this.trails.delete(id);
    }
    for (const [id, remaining] of this.brickFlashes) {
      if (remaining <= step) this.brickFlashes.delete(id);
      else this.brickFlashes.set(id, remaining - step);
    }
    this.paddleFlash = Math.max(0, this.paddleFlash - step);
    if (this.tutorialHintRemaining > 0) {
      this.tutorialHintRemaining = Math.max(0, this.tutorialHintRemaining - step);
      if (this.tutorialHintRemaining === 0 && this.tutorialHintLabel) this.tutorialHintLabel.node.active = false;
      if (this.tutorialHintRemaining === 0 && this.hudTutorialSprite) this.hudTutorialSprite.node.active = false;
    }
    if (this.shopNoticeRemaining > 0) {
      this.shopNoticeRemaining = Math.max(0, this.shopNoticeRemaining - step);
      if (this.shopNoticeRemaining === 0 && this.shopNoticeNode) this.shopNoticeNode.active = false;
    }
    this.shakeTime = Math.max(0, this.shakeTime - step);
    this.graphicsNode.setPosition(this.shakeOffsetX(), this.shakeOffsetY(), 0);
  }

  showIntro(onDone: (skipped: boolean) => void): void {
    this.introActive = true;
    this.introElapsed = 0;
    this.introScene = -1;
    this.introOnDone = onDone;
    this.renderIntroScene(0);
  }

  showHome(onStart: () => void): void {
    this.introActive = true;
    this.introElapsed = 0;
    this.introScene = -1;
    this.introOnDone = onStart;
    this.renderIntroScene(0, true);
  }

  setTutorialHintsSeen(hintIds: readonly string[]): void {
    this.tutorialHintsSeen = new Set(hintIds);
  }

  private updateIntro(dt: number): void {
    this.introElapsed += dt;
    const fade = Math.round(255 * clamp01(1 - this.introElapsed / 0.45));
    if (this.introFade) {
      this.introFade.node.active = fade > 0;
      this.introFade.clear();
      this.introFade.fillColor = new Color(18, 14, 11, fade);
      // 按节点实际大小重画：高屏上过渡层要盖满整个可见画面，不能只盖 720×1280。
      const size = this.introFade.node.getComponent(UITransform)?.contentSize;
      const fadeWidth = size?.width ?? 720;
      const fadeHeight = size?.height ?? 1280;
      this.introFade.fillRect(-fadeWidth / 2, -fadeHeight / 2, fadeWidth, fadeHeight);
    }
    if (this.introFlameTitle) this.introFlameTitle.update(this.visualTime);
    // 第二、三幕标题不做逐帧位移：此前这里每帧 y += dt * 2 且从不复位，标题会持续上浮飘出面板。
  }

  private advanceIntro(): void {
    if (!this.introActive) return;
    if (this.introScene < 2) this.renderIntroScene(this.introScene + 1);
    else this.finishIntro(false);
  }

  private renderIntroScene(scene: number, home = false): void {
    this.introScene = scene;
    this.introElapsed = 0;
    const background = scene === 0 ? "v05.bg.storefront" : scene === 1 ? "v05.bg.shopInterior" : "v05.bg.shop";
    this.beginScreen(background, 0, false);
    if (scene === 0) {
      this.introFlameTitle = new FlameTitle(this.uiRoot, "炉火不熄", 0, 430, this.assets.getFont("font.title"));
      this.makeStoryPanel(0, 80, P01_INTRO_LAYOUT.panelWidth, 220, "v05.ui.pilot.home.panel.dialog");
      this.makeLabel(MVP_TEXT["sys.scene.tutorial.role"], 0, 115, 24, UI_COLOR.text, 560, 52);
      this.makeLabel("从今天起，接手半间炉。", 0, 50, 24, UI_COLOR.text, 560, 42);
    } else if (scene === 1) {
      this.makeStoryPanel(0, 390, P01_INTRO_LAYOUT.panelWidth, 96, "v05.ui.pilot.home.panel.dialog");
      this.makeLabel("天生奇宝 · 余火球", 0, 390, 32, UI_COLOR.text, 590, 52);
      this.makeStoryPanel(0, 175, P01_INTRO_LAYOUT.panelWidth, 220, "v05.ui.pilot.home.panel.dialog");
      this.makeLabel(MVP_TEXT["sys.scene.tutorial.gift"], 0, 215, 24, UI_COLOR.text, 560, 48);
      this.makeLabel("拖动老火钳，让它替你击破核心。", 0, 150, 24, UI_COLOR.text, 560, 44);
    } else {
      this.makeStoryPanel(0, 235, P01_INTRO_LAYOUT.panelWidth, 96, "v05.ui.pilot.home.panel.dialog");
      this.makeLabel("第一处委托 · 灯市街", 0, 235, 32, UI_COLOR.text, 590, 52);
      this.makeStoryPanel(0, 55, P01_INTRO_LAYOUT.panelWidth, 200, "v05.ui.pilot.home.panel.dialog");
      this.makeLabel(MVP_TEXT["sys.scene.tutorial.request"], 0, 85, 24, UI_COLOR.text, 560, 48);
      this.makeLabel("先选场景，再选订单，最后开炉。", 0, 30, 24, UI_COLOR.text, 560, 36);
    }
    if (home) this.makeButton("开始营业", 0, -260, P01_INTRO_LAYOUT.buttonWidth, P01_INTRO_LAYOUT.buttonHeight, () => this.finishIntro(false), true, 24, false, undefined, "v05.ui.pilot.home.button.primary");
    else this.makeButton(scene < 2 ? "点击继续" : "开始营业", 0, -260, P01_INTRO_LAYOUT.buttonWidth, P01_INTRO_LAYOUT.buttonHeight, () => this.advanceIntro(), true, 24, false, undefined, "v05.ui.pilot.home.button.primary");
    this.emitParticles(0, 220, 18, COLOR_HOT, false, 180);
    if (scene === 0) {
      // 第一幕是游戏的第一屏，上面不盖任何过渡层（用户 2026-12-13 指定）。
      this.introFade = null;
    } else {
      // 过渡层盖满整个可见画面并留余量：只盖 720×1280 时，高屏上下会露出两条更亮的边。
      const visible = view.getVisibleSize();
      const fadeWidth = Math.max(720, visible.width) + 200;
      const fadeHeight = Math.max(1280, visible.height) + 200;
      const fadeNode = new Node("IntroFade");
      fadeNode.parent = this.uiRoot;
      fadeNode.addComponent(UITransform).contentSize = new Size(fadeWidth, fadeHeight);
      this.introFade = fadeNode.addComponent(Graphics);
      this.introFade.fillColor = new Color(18, 14, 11, 255);
      this.introFade.fillRect(-fadeWidth / 2, -fadeHeight / 2, fadeWidth, fadeHeight);
    }
  }

  private makeStoryPanel(x: number, y: number, width: number, height: number, assetId?: string): void {
    const node = new Node("StoryPanel");
    node.parent = this.uiRoot;
    node.setPosition(x, y, 0);
    node.addComponent(UITransform).contentSize = new Size(width, height);
    const resolvedAssetId = this.resolveUserUiAssetId(assetId ?? (height <= 150 ? "v05.ui.v3.panel.hud" : width <= 420 || height <= 320 ? "v05.ui.v3.panel.card" : "v05.ui.v3.panel.dialog"));
    if (this.assets.getUiSliceInsets(resolvedAssetId) && this.makeOptionalAssetSprite(resolvedAssetId, node, 0, 0, width, height)) return;
    const g = node.addComponent(Graphics);
    g.fillColor = new Color(28, 22, 17, 212);
    g.roundRect(-width / 2, -height / 2, width, height, 22); g.fill();
    g.strokeColor = new Color(198, 151, 88, 235); g.lineWidth = 3;
    g.roundRect(-width / 2, -height / 2, width, height, 22); g.stroke();
    g.strokeColor = new Color(255, 230, 170, 90); g.lineWidth = 1;
    g.roundRect(-width / 2 + 9, -height / 2 + 9, width - 18, height - 18, 16); g.stroke();
    const left = -width / 2 + 18;
    const right = width / 2 - 18;
    const bottom = -height / 2 + 18;
    const top = height / 2 - 18;
    g.strokeColor = new Color(255, 230, 170, 150); g.lineWidth = 2;
    for (const [cx, cy, sx, sy] of [[left, bottom, 1, 1], [right, bottom, -1, 1], [left, top, 1, -1], [right, top, -1, -1]]) {
      g.moveTo(cx, cy + sy * 22); g.lineTo(cx, cy); g.lineTo(cx + sx * 22, cy); g.stroke();
    }
    g.fillColor = COLOR_HOT; g.circle(0, top, 4); g.fill();
  }

  private makeP02ResourceBar(
    rect: { x: number; y: number; width: number; height: number },
    id: "coins" | "fragments",
    iconId: keyof typeof P02_RESOURCE_ICON_BOUNDS,
    labelText: string,
    value: number,
  ): Node {
    const spec = P02_RESOURCE_BAR_SPEC;
    const node = new Node("P02ResourceBar:" + id);
    node.parent = this.uiRoot;
    node.setPosition(rect.x, rect.y, 0);
    node.addComponent(UITransform).contentSize = new Size(rect.width, rect.height);
    drawCompactFrame(node.addComponent(Graphics), rect.width, rect.height, "paper");

    const icon = this.makeOptionalAssetSprite(iconId, node, spec.iconOffsetX, 0, spec.iconSize, spec.iconSize);
    if (icon) {
      const bounds = P02_RESOURCE_ICON_BOUNDS[iconId];
      const scale = P02_RESOURCE_ICON_TARGET_HEIGHT / bounds.height;
      const sourceCenterY = bounds.y + bounds.height / 2;
      const centerOffsetY = (sourceCenterY - 64) / 128 * spec.iconSize * scale;
      icon.node.name = "ResourceIcon:" + id;
      icon.node.setPosition(spec.iconOffsetX, centerOffsetY, 0);
      icon.node.setScale(scale, scale, 1);
    }

    const label = this.makeLabel(labelText, spec.labelOffsetX, 0, spec.labelFontSize, UI_COLOR.muted, spec.labelWidth, spec.labelHeight);
    label.node.parent = node;
    label.node.setPosition(spec.labelOffsetX, 0, 0);
    label.node.name = "ResourceLabel:" + id;

    const valueLabel = this.makeLabel(String(value), spec.valueOffsetX, 0, spec.valueFontSize, UI_COLOR.text, spec.valueWidth, spec.valueHeight);
    valueLabel.node.parent = node;
    valueLabel.node.setPosition(spec.valueOffsetX, 0, 0);
    valueLabel.node.name = "ResourceValue:" + id;
    valueLabel.horizontalAlign = Label.HorizontalAlign.RIGHT;
    return node;
  }

  private finishIntro(skipped: boolean): void {
    if (!this.introActive) return;
    this.introActive = false;
    this.introFade = null;
    this.introFlameTitle = null;
    const done = this.introOnDone;
    this.introOnDone = undefined;
    if (done) done(skipped);
  }

  showStorefront(coins: number): void {
    this.showSceneHub([{
      id: "lantern-street",
      name: "灯市街",
      request: "上元前让灯市街重新亮起来",
      accent: SEMANTIC_COLOR["state.warning"],
      unlocked: true,
      completed: false,
      completedCount: 0,
      totalScore: 0,
    }], "lantern-street", coins, 0);
  }

  showSceneHub(cards: SceneHubCardView[], focusedSceneId: string, coins: number, fragments: number): void {
    this.beginScreen("v05.bg.storefront", 0);
    this.applyP02BackgroundCrop();
    this.graphics.clear();
    this.mode = "scene-hub";
    this.sceneCardViews = cards;
    this.sceneCards = [];
    this.sceneFocusIndex = Math.max(0, cards.findIndex((card) => card.id === focusedSceneId));
    if (this.sceneFocusIndex >= cards.length) this.sceneFocusIndex = 0;

    const title = p02ScreenRect(P02_HOMEPAGE_LAYOUT.title);
    this.makePanel(this.uiRoot, title.x, title.y, title.width, title.height);
    this.makeLabel("炉火不熄", title.x, title.y, 40, UI_COLOR.text, title.width - 32, title.height - 8);

    const coinBar = p02ScreenRect(P02_HOMEPAGE_LAYOUT.coins);
    this.makeP02ResourceBar(coinBar, "coins", "v05.ui.icon.coin", "炉钱", coins);

    const fragmentBar = p02ScreenRect(P02_HOMEPAGE_LAYOUT.fragments);
    this.makeP02ResourceBar(fragmentBar, "fragments", "v05.ui.icon.fire", "碎片", fragments);

    const cardRect = p02ScreenRect(P02_HOMEPAGE_LAYOUT.card);
    const carousel = new Node("SceneCarousel");
    carousel.parent = this.uiRoot;
    carousel.setPosition(0, cardRect.y, 0);
    carousel.addComponent(UITransform).contentSize = new Size(cardRect.width, cardRect.height);
    this.sceneCarousel = carousel;
    cards.forEach((card, index) => this.sceneCards.push(this.makeSceneCard(card, index, carousel)));
    this.sceneArrowViews = [];
    this.makeP02ArrowButton(-1);
    this.makeP02ArrowButton(1);

    const primaryRect = p02ScreenRect(P02_HOMEPAGE_LAYOUT.primary);
    const primary = this.makeButton("", primaryRect.x, primaryRect.y, primaryRect.width, primaryRect.height, () => {
      const card = this.sceneCardViews[this.sceneFocusIndex];
      if (card?.unlocked) this.command({ type: "OPEN_SCENE_ORDERS", sceneId: card.id });
    }, true, 20, false, undefined, undefined, "button", "lg");
    this.scenePrimaryLabel = primary.getChildByName("ButtonLabel")?.getComponent(Label) ?? null;
    const guide = p02ScreenRect(P02_HOMEPAGE_LAYOUT.guide);
    this.makeButton(MVP_TEXT["sys.guide.title"], guide.x, guide.y, guide.width, guide.height, () => this.command({ type: "SHOW_GUIDE" }), false, 18);

    // 2026-12-15 用户更正：保留「场景宝箱」「炉具铺」「设置」，只删与图鉴同页的两个重复记录入口。
    // 首页底部排成 2×2 的四个等宽快捷按钮：炉具铺 / 场景宝箱，图鉴 / 设置。
    const shortcut = P02_HOMEPAGE_LAYOUT.shortcuts;
    const shortcuts = [
      { label: "炉具铺", icon: "v05.ui.icon.furnace", command: () => this.command({ type: "ENTER_SHOP" }) },
      { label: "场景宝箱", icon: "v05.ui.icon.chest", command: () => {
        const card = this.sceneCardViews[this.sceneFocusIndex];
        if (card?.unlocked) this.command({ type: "OPEN_SCENE_INVENTORY", sceneId: card.id });
      } },
      { label: "图鉴", icon: "v05.ui.icon.codex", command: () => this.command({ type: "SHOW_CODEX" }) },
      { label: "设置", icon: "v05.ui.icon.settings", command: () => this.command({ type: "SHOW_SETTINGS" }) },
    ] as const;
    shortcuts.forEach((item, index) => {
      const column = index % 2;
      const row = Math.floor(index / 2);
      const rect = p02ScreenRect({
        x: shortcut.x + column * shortcut.stepX,
        y: shortcut.y + row * shortcut.stepY,
        width: shortcut.width,
        height: shortcut.height,
      });
      this.makeButton(item.label, rect.x, rect.y, rect.width, rect.height, item.command, false, 24, false, item.icon, undefined, "compact", "md", true, undefined, SHORTCUT_COLUMNS);
    });
    this.updateSceneCarousel(true);
  }

  private applyP02BackgroundCrop(): void {
    const frame = this.assets.getSprite("v05.bg.storefront");
    if (!frame) return;
    const cropped = this.makeP02CroppedFrame(frame, 720, 1280, P02_HOMEPAGE_LAYOUT.backgroundCrop);
    if (cropped) this.backgroundSprite.spriteFrame = cropped;
  }

  private makeP02CroppedFrame(frame: SpriteFrame, targetWidth: number, targetHeight: number, crop?: { x: number; y: number; width: number; height: number }): SpriteFrame | null {
    if (!frame.texture) return null;
    const sourceWidth = frame.rect.width || frame.originalSize.width || frame.texture.width;
    const sourceHeight = frame.rect.height || frame.originalSize.height || frame.texture.height;
    if (sourceWidth <= 0 || sourceHeight <= 0) return null;
    const targetAspect = targetWidth / targetHeight;
    const sourceAspect = sourceWidth / sourceHeight;
    const cropWidth = Math.min(sourceWidth, crop?.width ?? (sourceAspect > targetAspect ? sourceHeight * targetAspect : sourceWidth));
    const cropHeight = Math.min(sourceHeight, crop?.height ?? (sourceAspect > targetAspect ? sourceHeight : sourceWidth / targetAspect));
    const cropX = crop?.x ?? (sourceWidth - cropWidth) / 2;
    const cropY = crop?.y ?? (sourceHeight - cropHeight) / 2;
    const cropped = new SpriteFrame();
    cropped.texture = frame.texture;
    cropped.rect = new Rect(frame.rect.x + cropX, frame.rect.y + cropY, cropWidth, cropHeight);
    cropped.originalSize = new Size(cropWidth, cropHeight);
    return cropped;
  }

  private makeP02ArrowButton(direction: -1 | 1): void {
    const rect = p02ScreenRect(direction < 0 ? P02_HOMEPAGE_LAYOUT.arrowLeft : P02_HOMEPAGE_LAYOUT.arrowRight);
    const node = new Node(direction < 0 ? "P02ArrowLeft" : "P02ArrowRight");
    node.parent = this.uiRoot;
    node.setPosition(rect.x, rect.y, 0);
    node.addComponent(UITransform).contentSize = new Size(rect.width, rect.height);
    const assetId = direction < 0 ? "v05.ui.icon.arrowLeft" : "v05.ui.icon.arrowRight";
    const sprite = this.makeAssetSprite(assetId, node, 0, 0, rect.width, rect.height);
    if (!sprite.spriteFrame) {
      // 资源缺失时仍保留可点、可辨的像素箭头，不让翻页入口消失。
      sprite.node.active = false;
      const fallback = node.addComponent(Graphics);
      fallback.fillColor = UI_COLOR.frame;
      fallback.circle(0, 0, rect.width * 0.46); fallback.fill();
      fallback.fillColor = UI_COLOR.text;
      if (direction < 0) { fallback.moveTo(10, -22); fallback.lineTo(-12, 0); fallback.lineTo(10, 22); fallback.lineTo(3, 0); }
      else { fallback.moveTo(-10, -22); fallback.lineTo(12, 0); fallback.lineTo(-10, 22); fallback.lineTo(-3, 0); }
      fallback.close(); fallback.fill();
    }
    const view = {
      direction, node, sprite, enabled: true, pressed: false,
      paint: () => {
        node.setScale(view.pressed && view.enabled ? 0.92 : 1, view.pressed && view.enabled ? 0.92 : 1, 1);
        sprite.color = new Color(255, 255, 255, view.enabled ? (view.pressed ? 228 : 255) : 112);
      },
    };
    this.sceneArrowViews.push(view);
    node.on(Input.EventType.TOUCH_START, () => {
      if (this.paused || !view.enabled) return;
      view.pressed = true; view.paint();
    }, this);
    node.on(Input.EventType.TOUCH_END, () => {
      if (!view.pressed) return;
      view.pressed = false; view.paint();
      if (view.enabled) this.focusScene(direction);
    }, this);
    node.on(Input.EventType.TOUCH_CANCEL, () => { view.pressed = false; view.paint(); }, this);
    view.paint();
  }

  /** 卡片米纸底的淡色像素点：只出现在主图四周与文字间隙，按固定种子排布，重绘不抖动。 */
  private drawP02SceneCardPaperDots(g: Graphics, width: number, height: number): void {
    let seed = 0x5eed1214;
    const next = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 0x100000000;
    };
    const halfW = width / 2;
    const halfH = height / 2;
    const dust: Array<[number, number, number, number]> = [];
    // 主图左右两侧的窄纸边，以及主图上方与边框之间的留白。
    for (let i = 0; i < 11; i++) {
      const size = i % 4 === 3 ? 8 : i % 2 === 0 ? 4 : 6;
      dust.push([Math.round(-halfW + 18 + next() * 32), Math.round(-halfH + 175 + next() * 452), size, i % 4]);
      dust.push([Math.round(halfW - 50 + next() * 32), Math.round(-halfH + 175 + next() * 452), size, (i + 2) % 4]);
    }
    for (let i = 0; i < 8; i++) dust.push([Math.round(-halfW + 32 + next() * 572), Math.round(halfH - 33 + next() * 11), i % 2 === 0 ? 4 : 6, i % 4]);
    // 说明、进度与底部完成点之间的两条细空带。
    for (let i = 0; i < 12; i++) dust.push([Math.round(-halfW + 22 + next() * 592), Math.round(-halfH + 57 + next() * 8), i % 3 === 0 ? 6 : 4, i % 4]);
    for (let i = 0; i < 10; i++) dust.push([Math.round(-halfW + 22 + next() * 592), Math.round(-halfH + 18 + next() * 7), 4, i % 4]);
    const colors = [
      pixelColor(V3_SEMANTIC_COLOR["v3.surface.paperShade"]),
      withAlpha(pixelColor(V3_SEMANTIC_COLOR["v3.surface.paperShade"]), 0.72),
      withAlpha(pixelColor(V3_SEMANTIC_COLOR["v3.surface.paperDeep"]), 0.5),
      withAlpha(pixelColor(V3_SEMANTIC_COLOR["v3.text.onDark"]), 0.5),
    ];
    for (const [x, y, size, tone] of dust) {
      g.fillColor = colors[tone];
      g.rect(x, y, size, size);
      g.fill();
    }
  }

  private makeSceneCard(card: SceneHubCardView, index: number, parent: Node): Node {
    const node = new Node("SceneCard:" + card.id);
    node.parent = parent;
    node.setPosition(index * this.sceneCardSpacing, 0, 0);
    const rect = p02ScreenRect(P02_HOMEPAGE_LAYOUT.card);
    node.addComponent(UITransform).contentSize = new Size(rect.width, rect.height);
    const g = node.addComponent(Graphics);
    const accent = this.parseHexColor(card.accent, UI_COLOR.warning);
    drawPixelCard(g, rect.width, rect.height, false, !card.unlocked);
    if (!card.unlocked) {
      const lock = this.makeLabel("未解锁", 0, 20, 32, UI_COLOR.muted, 420, 48);
      lock.node.parent = node;
      const hint = this.makeLabel("完成前一处场景后开启", 0, -45, 24, UI_COLOR.muted, 420, 36);
      hint.node.parent = node;
      return node;
    }
    this.drawP02SceneCardPaperDots(g, rect.width, rect.height);
    const sceneAssetId = card.id === "lantern-street" ? "v05.bg.scene.lantern-street.night" : "v05.bg.scene." + card.id;
    this.makePanel(node, 0, 60, 520, 480, 220);
    const sceneFrame = this.assets.getSprite(sceneAssetId);
    const artwork = this.makeAssetSprite(sceneAssetId, node, 0, 60, 520, 480);
    const artworkCropY = card.id === "ancient-temple" ? 152 : 180;
    const cropped = sceneFrame ? this.makeP02CroppedFrame(sceneFrame, 520, 480, { x: 0, y: artworkCropY, width: 720, height: 665 }) : null;
    if (cropped) artwork.spriteFrame = cropped;
    g.strokeColor = UI_COLOR.frame; g.lineWidth = 2;
    g.rect(-260, -180, 520, 480); g.stroke();
    const title = this.makeLabel(card.name, 0, -205, 32, accent, 450, 48);
    title.node.parent = node;
    const request = this.makeLabel(card.request, 0, -250, 24, UI_COLOR.text, 560, 40);
    request.node.parent = node;
    const progress = this.makeLabel(formatText(MVP_TEXT["sys.scene.completedCount"], { completed: card.completedCount, total: 5 }), -170, -300, 18, UI_COLOR.muted, 200, 28);
    progress.node.parent = node; progress.horizontalAlign = Label.HorizontalAlign.LEFT;
    const score = this.makeLabel(formatText(MVP_TEXT["sys.scene.totalScore"], { score: card.totalScore }), 170, -300, 18, accent, 220, 28);
    score.node.parent = node; score.horizontalAlign = Label.HorizontalAlign.RIGHT;
    const dotGraphics = node.addComponent(Graphics);
    for (let dot = 0; dot < 5; dot++) {
      dotGraphics.fillColor = dot < card.completedCount ? accent : UI_COLOR.disabled;
      dotGraphics.rect(-40 + dot * 18, -330, 12, 6);
      dotGraphics.fill();
    }
    return node;
  }

  private focusScene(delta: number): void {
    if (this.sceneCardViews.length === 0) return;
    this.sceneFocusIndex = Math.max(0, Math.min(this.sceneCardViews.length - 1, this.sceneFocusIndex + delta));
    this.updateSceneCarousel(false);
  }

  private updateSceneCarousel(snap: boolean): void {
    if (!this.sceneCarousel) return;
    const target = -this.sceneFocusIndex * this.sceneCardSpacing;
    if (snap) {
      this.sceneCarousel.setPosition(target, p02ScreenRect(P02_HOMEPAGE_LAYOUT.card).y, 0);
      this.sceneCarouselTargetX = null;
    } else {
      this.sceneCarouselTargetX = target;
    }
    const focused = this.sceneCardViews[this.sceneFocusIndex];
    if (this.scenePrimaryLabel) {
      this.scenePrimaryLabel.string = !focused || !focused.unlocked
        ? MVP_TEXT["sys.scene.locked"]
        : focused.completed ? MVP_TEXT["sys.scene.replay"] : MVP_TEXT["sys.scene.viewOrders"];
    }
    for (const arrow of this.sceneArrowViews) {
      arrow.enabled = arrow.direction < 0 ? this.sceneFocusIndex > 0 : this.sceneFocusIndex < this.sceneCardViews.length - 1;
      arrow.paint();
    }
  }

  private parseHexColor(value: string, fallback: Color): Color {
    const match = /^#?([0-9a-f]{6})$/i.exec(value);
    if (!match) return fallback;
    const hex = parseInt(match[1], 16);
    return new Color((hex >> 16) & 255, (hex >> 8) & 255, hex & 255);
  }

  showSceneOrders(view: SceneOrdersView): void {
    this.beginScreen("v05.bg.shopInterior", 0, true, "order-original");
    const back = p05ScreenRect(P05_SCENE_ORDERS_LAYOUT.back);
    this.makeRoundIconButton("back", back.x, back.y, back.width, () => this.command({ type: "OPEN_SCENE_HUB" }));
    const plaque = p05ScreenRect(P05_SCENE_ORDERS_LAYOUT.plaque);
    this.makeOptionalAssetSprite("v05.ui.v3.plaque", this.uiRoot, plaque.x, plaque.y, plaque.width, plaque.height);
    this.makeLabel(formatText(MVP_TEXT["sys.scene.ordersTitle"], { scene: view.name }), plaque.x, plaque.y, 40, UI_COLOR.primaryText, plaque.width - 32, 48);
    const request = p05ScreenRect(P05_SCENE_ORDERS_LAYOUT.request);
    const requestStrip = new Node("OrderRequestStrip");
    requestStrip.parent = this.uiRoot;
    requestStrip.setPosition(request.x, request.y, 0);
    requestStrip.addComponent(UITransform).contentSize = new Size(request.width, request.height);
    drawCompactFrame(requestStrip.addComponent(Graphics), request.width, request.height, "paper");
    this.makeLabel(formatText(MVP_TEXT["sys.scene.request"], { request: view.request }), request.x, request.y, PIXEL_FONT.caption, UI_COLOR.text, request.width - 36, 28);
    const progressY = 640 - P05_SCENE_ORDERS_LAYOUT.progressY * 2;
    const totalScore = this.makeLabel(formatText(MVP_TEXT["sys.scene.totalScore"], { score: view.totalScore }), -168, progressY, 24, UI_COLOR.price, 300, 32);
    totalScore.horizontalAlign = Label.HorizontalAlign.LEFT;
    const chestProgress = this.makeLabel("已打开 " + view.chests.filter((chest) => chest.claimed).length + "/3", 168, progressY, 24, UI_COLOR.muted, 300, 32);
    chestProgress.horizontalAlign = Label.HorizontalAlign.RIGHT;
    view.orders.forEach((order, index) => this.makeSceneOrderCard(order, index));
    view.chests.forEach((chest, index) => {
      const tier = P05_SCENE_CHEST_TIERS[index] ?? "bronze";
      const rect = p05ScreenRect({ x: P05_SCENE_ORDERS_LAYOUT.chests.x + index * P05_SCENE_ORDERS_LAYOUT.chests.stepX, y: P05_SCENE_ORDERS_LAYOUT.chests.y, width: P05_SCENE_ORDERS_LAYOUT.chests.width, height: P05_SCENE_ORDERS_LAYOUT.chests.height });
      const locked = !chest.unlocked && !chest.claimed;
      this.makeSceneChestButton(tier, chest.claimed ? "open" : "closed", rect.x, rect.y, rect.width, rect.height, locked ? 0.6 : 1, () => this.command({ type: "CLAIM_SCENE_CHEST", sceneId: view.sceneId, threshold: chest.threshold }), !chest.unlocked || chest.claimed);
      const plateY = rect.y - rect.height / 2 - 26;
      const text = chest.claimed ? "已打开" : chest.unlocked ? "点击打开" : chest.threshold + " 分解锁";
      const tone: CompactControlTone = chest.claimed ? "paper" : chest.unlocked ? "accent" : "brown";
      const tag = this.makeCompactTag(text, rect.x, plateY, 208, 52, PIXEL_FONT.body, tone);
      const plate = tag.node.parent;
      if (plate && chest.unlocked && !chest.claimed) {
        plate.name = "SceneChestTagButton:" + tier;
        plate.on(Input.EventType.TOUCH_END, () => this.command({ type: "CLAIM_SCENE_CHEST", sceneId: view.sceneId, threshold: chest.threshold }), this);
      }
    });
    const actions = P05_SCENE_ORDERS_LAYOUT.actions;
    const left = p05ScreenRect({ x: actions.leftX, y: actions.y, width: actions.width, height: actions.height });
    const right = p05ScreenRect({ x: actions.rightX, y: actions.y, width: actions.width, height: actions.height });
    this.makeButton("炉具铺", left.x, left.y, left.width, left.height, () => this.command({ type: "ENTER_SHOP" }), false, 24, false, "v05.ui.icon.furnace", undefined, "button", "md", true);
    this.makeButton("宝箱装备", right.x, right.y, right.width, right.height, () => this.command({ type: "OPEN_SCENE_INVENTORY", sceneId: view.sceneId }), false, 24, false, "v05.ui.icon.chest", undefined, "button", "md", true);
  }

  private makeSceneChestButton(
    tier: typeof P05_SCENE_CHEST_TIERS[number],
    state: "closed" | "open",
    x: number, y: number, width: number, height: number, alpha: number,
    onClick: () => void, disabled = false,
  ): Node {
    const node = new Node("SceneChestButton:" + tier + ":" + state);
    node.parent = this.uiRoot;
    node.setPosition(x, y, 0);
    node.addComponent(UITransform).contentSize = new Size(width, height);
    const sprite = this.makeAssetSprite("v05.ui.chest." + tier + "." + state, node, 0, 0, width, height, alpha);
    if (!disabled) {
      let pressed = false;
      const paint = () => {
        sprite.node.setPosition(0, pressed ? -4 : 0, 0);
        const baseAlpha = Math.round(clamp01(alpha) * 255);
        sprite.color = new Color(255, 255, 255, pressed ? Math.round(baseAlpha * 0.86) : baseAlpha);
      };
      paint();
      node.on(Input.EventType.TOUCH_START, () => { pressed = true; paint(); }, this);
      node.on(Input.EventType.TOUCH_END, () => { pressed = false; paint(); onClick(); }, this);
      node.on(Input.EventType.TOUCH_CANCEL, () => { pressed = false; paint(); }, this);
    }
    return node;
  }

  private makeRoundIconButton(symbol: "back" | "pause", x: number, y: number, size: number, onClick: () => void, disabled = false): Node {
    const node = new Node("RoundIconButton:" + symbol);
    node.parent = this.uiRoot;
    node.setPosition(x, y, 0);
    node.addComponent(UITransform).contentSize = new Size(size, size);
    const g = node.addComponent(Graphics);
    let pressed = false;
    const paint = () => {
      g.clear();
      const dy = pressed ? 4 : 0;
      const radius = size / 2;
      if (!pressed && !disabled) {
        g.fillColor = UI_COLOR.frame;
        g.circle(0, -4, radius);
        g.fill();
      }
      g.fillColor = disabled ? UI_COLOR.disabled : UI_COLOR.primary;
      g.circle(0, dy, radius - 2);
      g.fill();
      g.strokeColor = disabled ? UI_COLOR.muted : UI_COLOR.frame;
      g.lineWidth = 4;
      g.circle(0, dy, radius - 4);
      g.stroke();
      g.strokeColor = disabled ? UI_COLOR.muted : UI_COLOR.primaryText;
      g.fillColor = disabled ? UI_COLOR.muted : UI_COLOR.primaryText;
      g.lineWidth = 4;
      if (symbol === "back") {
        g.moveTo(8, dy + 10); g.lineTo(-8, dy); g.lineTo(8, dy - 10); g.stroke();
      } else if (symbol === "pause") {
        g.rect(-9, dy - 12, 6, 24); g.fill(); g.rect(3, dy - 12, 6, 24); g.fill();
      } else {
        g.roundRect(-14, dy - 8, 28, 20, 3); g.stroke();
        g.moveTo(-14, dy - 2); g.lineTo(14, dy - 2); g.stroke();
        g.rect(-3, dy - 2, 6, 8); g.fill();
      }
    };
    paint();
    if (!disabled) {
      node.on(Input.EventType.TOUCH_START, () => { pressed = true; paint(); }, this);
      node.on(Input.EventType.TOUCH_END, () => { pressed = false; paint(); onClick(); }, this);
      node.on(Input.EventType.TOUCH_CANCEL, () => { pressed = false; paint(); }, this);
    }
    return node;
  }

  private makeSceneOrderCard(order: SceneOrderView, index: number): Node {
    const layout = P05_SCENE_ORDERS_LAYOUT.orders;
    const rect = p05ScreenRect({ x: layout.x, y: layout.y + index * layout.stepY, width: layout.width, height: layout.height });
    const selected = order.unlocked && !order.completed;
    const node = this.makeButton("", rect.x, rect.y, rect.width, rect.height, () => this.command({ type: "SELECT_SCENE_ORDER", orderId: order.id }), false, 1, !order.unlocked, undefined, order.unlocked ? "v05.ui.v3.ticket.normal" : "v05.ui.v3.ticket.locked", "button");
    if (selected) this.makeTicketCurrentFrame(node, rect.width, rect.height);
    const baseLabel = node.getChildByName("ButtonLabel")?.getComponent(Label);
    if (baseLabel) baseLabel.node.active = false;
    if (order.assetId) this.makeAssetSprite(order.assetId + ".medium", node, -232, 0, DISPLAY_SIZE_SPEC.ware.medium, DISPLAY_SIZE_SPEC.ware.medium);
    const title = this.makeLabel(order.name, 0, 0, 24, order.unlocked ? UI_COLOR.text : UI_COLOR.muted, 280, 30);
    title.node.parent = node; title.node.setPosition(-30, 32, 0); title.horizontalAlign = Label.HorizontalAlign.LEFT;
    const meta = this.makeLabel(resolveText("sys.scene.build." + order.buildTag) + " · " + RARITY_NAMES[order.rarity], 0, 0, 22, UI_COLOR.muted, 280, 28);
    meta.node.parent = node; meta.node.setPosition(-30, 0, 0); meta.horizontalAlign = Label.HorizontalAlign.LEFT;
    const scoreInfo = describeSceneOrderScore(order);
    const scoreColor = scoreInfo.tone === "full" ? UI_COLOR.success : scoreInfo.tone === "partial" ? UI_COLOR.price : UI_COLOR.muted;
    const score = this.makeLabel(scoreInfo.text, 0, 0, 20, scoreColor, 280, 28);
    score.node.parent = node; score.node.setPosition(-30, -33, 0); score.horizontalAlign = Label.HorizontalAlign.LEFT;
    const statusKind = !order.unlocked ? "locked" : order.completed ? "complete" : "current";
    const status = !order.unlocked ? MVP_TEXT["sys.scene.orderLocked"] : order.completed ? "已交货" : MVP_TEXT["sys.scene.orderCurrent"];
    const statusColor = !order.unlocked ? UI_COLOR.muted : order.completed ? UI_COLOR.text : UI_COLOR.price;
    this.makeStatusLabel(node, status, statusKind, 208, 24, 150, statusColor);
    const reward = this.makeLabel(order.basePrice + " 炉钱", 0, 0, 24, order.unlocked ? UI_COLOR.price : UI_COLOR.muted, 150, 32);
    reward.node.parent = node; reward.node.setPosition(208, -10, 0); reward.horizontalAlign = Label.HorizontalAlign.RIGHT;
    if (order.completed) {
      const best = this.makeLabel("最佳 " + Math.round(order.bestTimeMs / 1000) + " 秒", 0, 0, 18, UI_COLOR.muted, 150, 26);
      best.node.parent = node; best.node.setPosition(208, -38, 0); best.horizontalAlign = Label.HorizontalAlign.RIGHT;
    }
    return node;
  }

  private makeTicketCurrentFrame(parent: Node, width: number, height: number): void {
    const node = new Node("TicketCurrentFrame");
    node.parent = parent;
    node.addComponent(UITransform).contentSize = new Size(width, height);
    const g = node.addComponent(Graphics);
    g.strokeColor = UI_COLOR.price;
    g.lineWidth = 2;
    g.roundRect(-width / 2 + 3, -height / 2 + 3, width - 6, height - 6, 8);
    g.stroke();
    g.strokeColor = UI_COLOR.selected;
    g.lineWidth = 4;
    g.roundRect(-width / 2 + 8, -height / 2 + 8, width - 16, height - 16, 6);
    g.stroke();
  }

  showSceneInventory(view: SceneInventoryView): void {
    this.beginScreen("v05.bg.shopInterior", 0);
    const L = P06_SCENE_INVENTORY_LAYOUT;
    const back = p05ScreenRect(L.back);
    this.makeRoundIconButton("back", back.x, back.y, back.width, () => this.command({ type: "OPEN_SCENE_ORDERS", sceneId: view.sceneId }));
    const plaque = p05ScreenRect(L.plaque);
    this.makeOptionalAssetSprite("v05.ui.v3.plaque", this.uiRoot, plaque.x, plaque.y, plaque.width, plaque.height);
    this.makeLabel(view.sceneName + " · 宝箱与装备", plaque.x, plaque.y, PIXEL_FONT.body, UI_COLOR.primaryText, plaque.width - 48, 40);
    const equip = p05ScreenRect(L.equip);
    this.makePanel(this.uiRoot, equip.x, equip.y, equip.width, equip.height);
    const headerY = equip.y + equip.height / 2 - 34;
    const header = this.makeLabel("当前装备", -138, headerY, PIXEL_FONT.body, UI_COLOR.text, 240, 32);
    header.horizontalAlign = Label.HorizontalAlign.LEFT;
    const fragments = this.makeLabel(formatText(MVP_TEXT["sys.scene.fragments"], { count: view.fragments }), 150, headerY, PIXEL_FONT.body, UI_COLOR.text, 180, 32);
    fragments.horizontalAlign = Label.HorizontalAlign.RIGHT;
    const cellY = headerY - 58;
    const ballName = view.ballItemId ? view.items.find((item) => item.id === view.ballItemId)?.name ?? "已装备" : "未装备";
    const paddleName = view.paddleItemId ? view.items.find((item) => item.id === view.paddleItemId)?.name ?? "已装备" : "未装备";
    this.makeLabel("余火球 · " + ballName, -158, cellY, PIXEL_FONT.body, view.ballItemId ? UI_COLOR.text : UI_COLOR.muted, 300, 32);
    this.makeLabel("老火钳 · " + paddleName, 158, cellY, PIXEL_FONT.body, view.paddleItemId ? UI_COLOR.text : UI_COLOR.muted, 300, 32);
    const switchY = cellY - 68;
    const switchLabel = this.makeLabel("道具效果", -138, switchY, PIXEL_FONT.body, UI_COLOR.text, 240, 32);
    switchLabel.horizontalAlign = Label.HorizontalAlign.LEFT;
    const switchState = this.makeLabel(view.itemEffectsEnabled ? "已开启" : "已关闭", 52, switchY, PIXEL_FONT.body, UI_COLOR.text, 100, 32);
    switchState.horizontalAlign = Label.HorizontalAlign.RIGHT;
    this.makeItemEffectSwitch(200, switchY, view.itemEffectsEnabled, () => this.command({ type: "SET_ITEM_EFFECTS_ENABLED", enabled: !view.itemEffectsEnabled }));
    const prob = p05ScreenRect(L.prob);
    const probStrip = new Node("ProbabilityStrip");
    probStrip.parent = this.uiRoot;
    probStrip.setPosition(prob.x, prob.y, 0);
    probStrip.addComponent(UITransform).contentSize = new Size(prob.width, prob.height);
    drawCompactFrame(probStrip.addComponent(Graphics), prob.width, prob.height, "paper");
    this.makeLabel("普通45% · 精良30% · 稀有18% · 史诗6% · 神话1%\n5 箱保底史诗或更好 · 15 箱保底神话 · 重复转化碎片", prob.x, prob.y, PIXEL_FONT.body, UI_COLOR.text, prob.width - 36, 64);
    const headY = 640 - (L.heads.y + L.heads.height / 2) * 2;
    const headRect = p05ScreenRect({ x: L.cards.leftX, y: L.heads.y, width: L.cards.width, height: L.heads.height });
    for (const [hx, label] of [[headRect.x, "余火球"], [-headRect.x, "老火钳"]] as const) {
      this.makeCompactTag(label, hx, headY, 176, 48, PIXEL_FONT.body, "brown");
    }
    const byRarity = (a: SceneInventoryEntryView, b: SceneInventoryEntryView) => RARITY_TIERS[a.rarity] - RARITY_TIERS[b.rarity];
    const columns = [
      view.items.filter((item) => item.slot === "ball").sort(byRarity),
      view.items.filter((item) => item.slot === "paddle").sort(byRarity),
    ];
    columns.forEach((column, columnIndex) => {
      const rect = p05ScreenRect({ x: columnIndex === 0 ? L.cards.leftX : L.cards.rightX, y: L.cards.y, width: L.cards.width, height: L.cards.height });
      column.forEach((item, row) => this.makeInventoryCard(item, rect.x, rect.y - row * L.cards.stepY * 2, view.fragments));
    });
  }

  private makeItemEffectSwitch(x: number, y: number, on: boolean, onToggle: () => void): void {
    const node = new Node("ItemEffectSwitch");
    node.parent = this.uiRoot;
    node.setPosition(x, y, 0);
    node.addComponent(UITransform).contentSize = new Size(160, 88);
    const g = node.addComponent(Graphics);
    let pressed = false;
    const paint = () => {
      g.clear();
      const dy = pressed ? 2 : 0;
      g.fillColor = on ? UI_COLOR.primary : UI_COLOR.raised;
      g.roundRect(-60, -28 + dy, 120, 56, 28); g.fill();
      g.strokeColor = UI_COLOR.frame; g.lineWidth = 3;
      g.roundRect(-60, -28 + dy, 120, 56, 28); g.stroke();
      const knobX = on ? 28 : -28;
      g.fillColor = on ? UI_COLOR.primaryText : UI_COLOR.muted;
      g.circle(knobX, dy, 20); g.fill();
      g.strokeColor = UI_COLOR.frame; g.lineWidth = 2;
      g.circle(knobX, dy, 20); g.stroke();
    };
    paint();
    node.on(Input.EventType.TOUCH_START, () => { pressed = true; paint(); }, this);
    node.on(Input.EventType.TOUCH_END, () => { pressed = false; paint(); onToggle(); }, this);
    node.on(Input.EventType.TOUCH_CANCEL, () => { pressed = false; paint(); }, this);
  }

  private makeInventoryCard(item: SceneInventoryEntryView, cx: number, cy: number, fragments: number): Node {
    const node = new Node("InventoryCard:" + item.id);
    node.parent = this.uiRoot;
    node.setPosition(cx, cy, 0);
    node.addComponent(UITransform).contentSize = new Size(300, 124);
    const g = node.addComponent(Graphics);
    drawPixelCard(g, 300, 124, item.equipped, item.count <= 0);
    const itemAsset = item.slot === "ball" ? "v05.item.ember.group" : "v05.item.tongs.group";
    if (!this.makeOptionalAssetSprite(itemAsset, node, -118, 30, 40, 40)) this.makeRarityBadge(node, item.rarity, -118, 30, 40, false);
    this.makeRarityBadge(node, item.rarity, -90, 22, 20, false);
    const title = this.makeLabel(item.name, 40, 38, 24, UI_COLOR.text, 200, 30);
    title.node.parent = node; title.node.setPosition(40, 38, 0); title.horizontalAlign = Label.HorizontalAlign.LEFT;
    const meta = this.makeLabel(RARITY_NAMES[item.rarity] + " · 持有 " + item.count, 40, 14, 18, UI_COLOR.muted, 200, 24);
    meta.node.parent = node; meta.node.setPosition(40, 14, 0); meta.horizontalAlign = Label.HorizontalAlign.LEFT;
    const equip = this.makeButton(item.equipped ? "卸下" : "装备", -72, -26, 132, 88, () => {
      if (item.equipped) this.command({ type: "UNEQUIP_CHEST_ITEM", slot: item.slot });
      else this.command({ type: "EQUIP_CHEST_ITEM", itemId: item.id });
    }, item.equipped, 24, item.count <= 0, undefined, undefined, "card", undefined, false, { height: 48, shadow: false });
    equip.parent = node; equip.setPosition(-72, -26, 0);
    const exchange = this.makeButton("兑换 " + item.exchangeCost, 72, -26, 132, 88, () => this.command({ type: "EXCHANGE_CHEST_ITEM", itemId: item.id }), false, 24, fragments < item.exchangeCost, undefined, undefined, "card", undefined, false, { height: 48, shadow: false });
    exchange.parent = node; exchange.setPosition(72, -26, 0);
    return node;
  }

  private makeStorefrontHotspot(x: number, y: number, width: number, height: number, onClick: () => void): void {
    const node = new Node("StorefrontHotspot");
    node.parent = this.uiRoot;
    node.setPosition(x, y, 0);
    node.addComponent(UITransform).contentSize = new Size(width, height);
    const g = node.addComponent(Graphics);
    g.fillColor = new Color(16, 36, 40, 225);
    g.roundRect(-width / 2, -height / 2, width, height, 18); g.fill();
    g.strokeColor = new Color(240, 197, 104, 220); g.lineWidth = 3;
    g.roundRect(-width / 2, -height / 2, width, height, 18); g.stroke();
    const label = this.makeLabel("进入铁匠铺", 0, 0, 28, COLOR_HOT, width - 40, 48);
    label.node.parent = node;
    label.node.setPosition(0, 0, 0);
    node.on(Input.EventType.TOUCH_END, () => onClick(), this);
  }

  showDailyOrders(orders: DailyOrderView[], dayNumber: number, coins: number, selectedOrderId = ""): void {
    this.beginScreen("v05.bg.daily", 250, true, "order-original");
    this.selectedDailyOrderId = selectedOrderId || (orders.length === 1 ? orders[0].id : "");
    this.makeAssetSprite("v05.ui.icon.calendar", this.uiRoot, -245, 555, 42, 42);
    this.makeLabel(formatText(MVP_TEXT["sys.daily.title"], { day: dayNumber }), 0, 555, 38, COLOR_ACCENT);
    this.makeLabel(formatText(MVP_TEXT["sys.shop.coins"], { coins }), 0, 500, 24, COLOR_MUTED);
    orders.slice(0, 3).forEach((offer, index) => {
      const selected = offer.id === this.selectedDailyOrderId;
      const y = 360 - index * 180;
      const text = formatText(MVP_TEXT["sys.daily.offer"], {
        rarity: RARITY_NAMES[offer.rarity], ware: offer.ware, customer: offer.customerName,
        price: offer.basePrice, bricks: offer.brickCount, core: offer.coreHp,
      });
      const node = this.makeButton(text, 0, y, 640, 170, () => {
        this.selectedDailyOrderId = offer.id;
        this.command({ type: "SELECT_DAILY_ORDER", orderId: offer.orderId, offerId: offer.id });
      }, false, 22, false, resolveOrderAssetId(offer.orderId), "v05.ui.ticket.wide.normal");
      this.decorateOrderTicket(node, offer.rarity, 640, 170, selected);
    });
    const selected = orders.find((offer) => offer.id === this.selectedDailyOrderId);
    this.makeButton(selected ? MVP_TEXT["sys.daily.confirm"] : MVP_TEXT["sys.daily.select"], 0, -205, 540, 96, () => {
      if (selected) this.command({ type: "CONFIRM_DAILY_ORDER", orderId: selected.orderId, offerId: selected.id });
    }, true, 27, !selected);
    this.makeButton(MVP_TEXT["sys.guide.title"], -160, -320, 300, 96, () => this.command({ type: "SHOW_GUIDE" }), false, 22, false, "v05.ui.icon.codex");
    this.makeButton(MVP_TEXT["sys.shop.title"], 160, -320, 300, 96, () => this.command({ type: "BACK_TO_SHOP" }), false, 22, false, "v05.ui.icon.furnace");
    this.makeButton(MVP_TEXT["sys.shop.settings"], 0, -435, 460, 96, () => this.command({ type: "SHOW_SETTINGS" }), false, 22, false, "v05.ui.icon.settings");
  }

  showGuide(onBack?: () => void): void {
    this.beginScreen("v05.bg.town");
    this.makeLabel(MVP_TEXT["sys.guide.title"], 0, 520, 38, COLOR_ACCENT);
    this.makeLabel(MVP_TEXT["sys.guide.goal"], 0, 430, 24, COLOR_TEXT, 650, 80);
    this.makeAssetSprite("v05.tutorial.drag", this.uiRoot, -180, 300, 100, 100);
    this.makeAssetSprite("v05.tutorial.core", this.uiRoot, 0, 300, 100, 100);
    this.makeAssetSprite("v05.tutorial.cards", this.uiRoot, 180, 300, 100, 100);
    this.makeLabel("拖动火钳", -180, 235, 18, COLOR_MUTED);
    this.makeLabel("击破核心", 0, 235, 18, COLOR_MUTED);
    this.makeLabel("选择改炉", 180, 235, 18, COLOR_MUTED);
    this.makeLabel(MVP_TEXT["sys.guide.controls"], 0, 185, 21, COLOR_TEXT, 650, 70);
    this.makeLabel(MVP_TEXT["sys.guide.elements"], 0, 105, 20, COLOR_MUTED, 650, 60);
    this.makeLabel(MVP_TEXT["sys.guide.drops"], 0, 25, 20, COLOR_TEXT, 650, 70);
    this.makeLabel(MVP_TEXT["sys.guide.beginner"], 0, -65, 21, COLOR_ACCENT, 650, 100);
    this.makeButton(MVP_TEXT["sys.guide.back"], 0, -210, 460, 96, () => onBack ? onBack() : this.command({ type: "BACK_TO_SHOP" }), true, 25, false, "v05.ui.icon.back");
  }

  showShop(coins: number, campaign: CampaignProgress, unlockedToolIds: string[], tools: FurnaceToolDefinition[], notice = ""): void {
    this.beginScreen("v05.bg.shopInterior", 0);
    this.shopNoticeMode = true;
    if (!this.makeOptionalAssetSprite("v05.ui.v3.plaque", this.uiRoot, 0, 550, 560, 90)) this.makePanel(this.uiRoot, 0, 550, 560, 90);
    this.makeLabel(MVP_TEXT["sys.shop.title"], 0, 550, 40, UI_COLOR.primaryText, 520, 50);
    this.makeStoryPanel(-190, 465, 300, 70);
    this.makeLabel(formatText(MVP_TEXT["sys.shop.coins"], { coins }), -190, 465, 24, UI_COLOR.text, 280, 34);
    this.makeStoryPanel(190, 465, 300, 70);
    this.makeLabel(
      campaign.chapterCompleted
        ? MVP_TEXT["sys.shop.chapterComplete"]
        : formatText(MVP_TEXT["sys.shop.chapter"], { cleared: campaign.clearedOrderIds.length, total: P0_ORDER_IDS.length }),
      190, 465, 18, UI_COLOR.text, 280, 34,
    );
    this.makePanel(this.uiRoot, 0, 20, 620, 560, 226);
    this.makeLabel(MVP_TEXT["sys.shop.tools"], 0, 235, 32, UI_COLOR.text);
    const sortedTools = [...tools].sort((a, b) => a.price - b.price);
    const toolSummary: Record<string, string> = {
      "split-hammer": "碰挡板分裂球；最多 4 球；球速、挡板宽度减半",
      "gold-chisel": "夹灰砖与普通砖一击碎；普通砖不掉落",
      "official-mold": "自选 3 种砖阵之一；本局无落物",
      bellows: "球速 -15%；连击窗口 +1 秒；倍率上限 -1 档",
    };
    sortedTools.forEach((tool, index) => {
      const owned = unlockedToolIds.indexOf(tool.id) >= 0;
      const affordable = coins >= tool.price;
      const row = this.makeButton("", 0, 150 - index * 100, 532, 104, () => this.command({ type: "UNLOCK_TOOL", toolId: tool.id }), false, 16, owned || !affordable, undefined, undefined, "card");
      this.makeAssetSprite(V05_TOOL_ASSETS[tool.id], row, -220, 0, 48, 48);
      const title = this.makeLabel(tool.name + " · " + tool.price + " 炉钱", 0, 0, 24, UI_COLOR.text, 360, 32);
      title.node.parent = row; title.node.setPosition(0, 18, 0); title.horizontalAlign = Label.HorizontalAlign.LEFT;
      const status = this.makeLabel(owned ? "已置办" : affordable ? "可置办" : "炉钱不足", 0, 0, 18, UI_COLOR.text, 124, 26);
      status.node.parent = row; status.node.setPosition(182, 18, 0); status.horizontalAlign = Label.HorizontalAlign.RIGHT;
      const effect = this.makeLabel(toolSummary[tool.id] ?? tool.description, 0, 0, 16, UI_COLOR.text, 400, 40);
      effect.node.parent = row; effect.node.setPosition(20, -16, 0); effect.horizontalAlign = Label.HorizontalAlign.LEFT;
    });
    this.makeButton(MVP_TEXT["sys.shop.codex"], 0, -350, 460, 78, () => this.command({ type: "SHOW_CODEX" }));
    this.makeButton(MVP_TEXT["sys.shop.next"], 0, -450, 460, 82, () => this.command({ type: "OPEN_CURRENT_SCENE_ORDERS" }), true);
    if (notice) this.showNotice(notice);
  }

  showQuickStart(coins: number, campaign: CampaignProgress, order: OrderDefinition): void {
    this.beginScreen("v05.bg.shop", 250, true, "order-original");
    this.makeLabel(MVP_TEXT["sys.quick.title"], 0, 555, 40, COLOR_ACCENT);
    this.makeLabel(formatText(MVP_TEXT["sys.shop.coins"], { coins }), 0, 505, 24, COLOR_MUTED);
    this.makeLabel(MVP_TEXT["sys.quick.today"], 0, 435, 25, COLOR_ACCENT);
    this.makeAssetSprite(V05_CUSTOMER_ASSETS[order.customerId], this.uiRoot, -235, 330, 130, 130);
    this.drawWareGlyph(order.id, 0, 330);
    this.makeLabel(formatText(MVP_TEXT["line.in.goal.01"], { ware: order.name }), 0, 235, 34);
    this.makeLabel(formatText(MVP_TEXT["sys.order.intro.goal"], { goal: resolveText("line.in.order." + order.id + ".goal") }), 0, 165, 23, COLOR_TEXT, 650, 96);
    this.makeLabel(MVP_TEXT["sys.quick.hint"], 0, 80, 21, COLOR_MUTED);
    this.makeButton(MVP_TEXT["sys.quick.start"], 0, -10, 540, 96, () => this.command({ type: "START_QUICK_ORDER" }), true, 28);
    this.makeButton(MVP_TEXT["sys.quick.shop"], -160, -135, 300, 88, () => this.command({ type: "BACK_TO_SHOP" }));
    this.makeButton(MVP_TEXT["sys.quick.codex"], 160, -135, 300, 88, () => this.command({ type: "SHOW_CODEX" }));
    this.makeButton(MVP_TEXT["sys.quick.settings"], 0, -245, 460, 88, () => this.command({ type: "SHOW_SETTINGS" }));
    const status = campaign.clearedOrderIds.length === 0
      ? formatText(MVP_TEXT["sys.shop.chapter"], { cleared: 0, total: P0_ORDER_IDS.length })
      : MVP_TEXT["sys.shop.chapterComplete"];
    this.makeLabel(status, 0, -335, 20, COLOR_MUTED);
  }

  showSettings(settings: { sound: boolean; haptics: boolean }, onBack?: () => void, reducedEffects = this.reducedEffects, sidebarAvailable = false): void {
    this.beginScreen("v05.bg.shop", 0);
    this.makePanel(this.uiRoot, 0, 0, 680, 1000);
    this.makeLabel(MVP_TEXT["sys.settings.title"], 0, 330, PIXEL_FONT.title, UI_COLOR.text);
    this.makeAssetSprite("v05.ui.icon.settings", this.uiRoot, 0, 415, 64, 64);
    this.makeLabel(MVP_TEXT["sys.settings.saved"], 0, 260, 22, UI_COLOR.muted);
    this.makeButton(settings.sound ? MVP_TEXT["sys.settings.sound.on"] : MVP_TEXT["sys.settings.sound.off"], 0, 100, 540, 96, () => this.command({ type: "SET_SOUND", enabled: !settings.sound }), settings.sound, 28, false, undefined, "v05.ui.setting.sound");
    this.makeButton(settings.haptics ? MVP_TEXT["sys.settings.haptics.on"] : MVP_TEXT["sys.settings.haptics.off"], 0, -50, 540, 96, () => this.command({ type: "SET_HAPTICS", enabled: !settings.haptics }), settings.haptics, 28, false, undefined, "v05.ui.setting.vibration");
    this.makeButton(reducedEffects ? MVP_TEXT["sys.settings.effects.off"] : MVP_TEXT["sys.settings.effects.on"], 0, -200, 540, 96, () => { this.reducedEffects = !reducedEffects; this.command({ type: "SET_REDUCED_EFFECTS", enabled: this.reducedEffects }); }, !reducedEffects, 24, false, undefined, "v05.ui.setting.feedback");
    if (sidebarAvailable) {
      // 抖音侧边栏为必接复访能力：仅在宿主确认支持时显示，不改变未支持端与其他页面布局。
      this.makeButton(MVP_TEXT["sys.settings.sidebar"], 0, -304, 540, 64, () => this.command({ type: "GO_SIDEBAR" }), false, 22, false, undefined, "compact:brown", "compact", "md", true);
    }
    this.makeButton(MVP_TEXT["sys.settings.back"], 0, -400, 460, 96, () => onBack ? onBack() : this.command({ type: "BACK_TO_SHOP" }), true);
  }

  showOrderSelect(orders: OrderDefinition[], campaign: CampaignProgress): void {
    this.beginScreen("bg_town", 250, true, "order-original");
    this.makeAssetSprite("v05.ui.card", this.uiRoot, 0, 40, 640, 930);
    this.makeAssetSprite(campaign.chapterCompleted ? "lantern_on" : "lantern_off", this.uiRoot, 275, 495, 44, 44);
    this.makeLabel(MVP_TEXT["sys.order.select"], 0, 550, 38, COLOR_ACCENT);
    this.makeLabel(
      campaign.chapterCompleted
        ? MVP_TEXT["sys.shop.chapterComplete"]
        : formatText(MVP_TEXT["sys.shop.chapter"], { cleared: campaign.clearedOrderIds.length, total: P0_ORDER_IDS.length }),
      0, 495, 22, COLOR_MUTED,
    );
    orders.forEach((order, index) => {
      const cleared = campaign.clearedOrderIds.indexOf(order.id) >= 0;
      const unlocked = index <= campaign.currentOrderIndex;
      const statusId = cleared ? "sys.order.status.cleared" : unlocked ? "sys.order.status.current" : "sys.order.status.locked";
      const text = formatText(MVP_TEXT["sys.order.entry"], {
        index: index + 1,
        ware: order.name,
        price: order.basePrice,
        status: resolveText(statusId),
      });
      this.makeButton(text, 0, 385 - index * 130, 620, 112, () => this.command({ type: "SELECT_ORDER", orderId: order.id }), unlocked && !cleared, 22, !unlocked, resolveOrderAssetId(order.id));
    });
    this.makeButton(MVP_TEXT["sys.order.back"], 0, -335, 420, 78, () => this.command({ type: "BACK_TO_SHOP" }));
  }

  showOrderIntro(order: OrderDefinition, orderIndex: number): void {
    this.beginScreen("v05.bg.shopInterior", 0, true, "order-original");
    this.selectedToolId = null;
    const back = p05ScreenRect(P07_ORDER_INTRO_LAYOUT.back);
    this.makeRoundIconButton("back", back.x, back.y, back.width, () => order.sceneId
      ? this.command({ type: "OPEN_SCENE_ORDERS", sceneId: order.sceneId })
      : this.command({ type: "OPEN_ORDERS" }));
    const plaque = p05ScreenRect(P07_ORDER_INTRO_LAYOUT.plaque);
    this.makeOptionalAssetSprite("v05.ui.v3.plaque", this.uiRoot, plaque.x, plaque.y, plaque.width, plaque.height);
    this.makeLabel(formatText(MVP_TEXT["sys.order.intro.title"], { index: orderIndex + 1 }), plaque.x, plaque.y, 40, UI_COLOR.primaryText, plaque.width - 32, 48);
    const commission = p05ScreenRect(P07_ORDER_INTRO_LAYOUT.commission);
    this.makePanel(this.uiRoot, commission.x, commission.y, commission.width, commission.height, 250, false, "v05.ui.pilot.order.panel.dialog");
    this.makeAssetSprite(V05_CUSTOMER_ASSETS[order.customerId], this.uiRoot, -210, 330, DISPLAY_SIZE_SPEC.pages.P07.customer, DISPLAY_SIZE_SPEC.pages.P07.customer);
    const request = this.makeLabel(this.breakOrderRequest(order.requestText ?? orderText(order, "reason")), 0, 0, 24, UI_COLOR.text, 420, 120);
    request.node.parent = this.uiRoot; request.node.setPosition(70, 350, 0); request.horizontalAlign = Label.HorizontalAlign.LEFT; request.verticalAlign = Label.VerticalAlign.TOP;
    if (order.assetId) this.makeAssetSprite(order.assetId, this.uiRoot, 0, 165, DISPLAY_SIZE_SPEC.pages.P07.ware, DISPLAY_SIZE_SPEC.pages.P07.ware);
    else this.drawWareGlyph(order.id, 0, 165, DISPLAY_SIZE_SPEC.pages.P07.ware);
    this.makeRarityBadge(this.uiRoot, order.rarity ?? "normal", 150, 105, 48, true);
    const info = p05ScreenRect(P07_ORDER_INTRO_LAYOUT.info);
    this.makePanel(this.uiRoot, info.x, info.y, info.width, info.height, 250, false, "v05.ui.pilot.order.panel.dialog");
    const ware = this.makeLabel(formatText(MVP_TEXT["sys.order.intro.ware"], { ware: order.name }), 0, 0, 24, UI_COLOR.text, 560, 32);
    ware.node.setPosition(info.x, info.y + 56, 0);
    const base = this.makeLabel(formatText(MVP_TEXT["sys.order.intro.base"], { price: order.basePrice }), 0, 0, 24, UI_COLOR.muted, 560, 32);
    base.node.setPosition(info.x, info.y + 16, 0);
    const goal = this.makeLabel(formatText(MVP_TEXT["sys.order.intro.goal"], { goal: orderText(order, "goal") }), 0, 0, 24, UI_COLOR.text, 560, 32);
    goal.node.setPosition(info.x, info.y - 24, 0);
    const tags = this.makeLabel((order.buildTag ? "推荐打法：" + resolveText("sys.scene.build." + order.buildTag) + " · " : "") + RARITY_NAMES[order.rarity ?? "normal"] + "订单", 0, 0, 24, UI_COLOR.muted, 560, 32);
    tags.node.setPosition(info.x, info.y - 64, 0);
    const rules = p05ScreenRect(P07_ORDER_INTRO_LAYOUT.rules);
    this.makeTicketPanel(this.uiRoot, rules.x, rules.y, rules.width, rules.height);
    this.makeLabel("交货规则", rules.x, rules.y + 52, 24, UI_COLOR.text, rules.width - 48, 32);
    const rulesText = order.rarity
      ? order.goal.type === "boss"
        ? "先破 12 块护盾，再清空砖块\n清砖或击核达标，任一即交差\n失败后可再试一次，不推进场景"
        : "清空全部砖块，或击核达标\n任一达成即交差，失败可重打\n已完成订单可重玩刷新纪录"
      : order.goal.type === "boss"
        ? "先破 12 块护盾，再击破炼器核心\n失败后可再试一次，不推进场景\n已完成订单可重玩刷新纪录"
        : "击破炼器核心即可交差\n料砖可以不清，回弹砖不可击碎\n失败按粗品半价结算";
    this.makeLabel(rulesText, rules.x, rules.y - 20, 24, UI_COLOR.text, rules.width - 48, 96);
    const primary = p05ScreenRect(P07_ORDER_INTRO_LAYOUT.primary);
    this.makeButton(MVP_TEXT["sys.order.intro.confirm"], primary.x, primary.y, primary.width, primary.height, () => this.command({ type: "CONFIRM_ORDER" }), true, 24, false, undefined, "v05.ui.pilot.order.button.primary");
  }

  showToolSelect(order: OrderDefinition, tools: FurnaceToolDefinition[], selectedToolId: string | null = null): void {
    this.beginScreen("v05.bg.shopInterior", 0, true, "order-original");
    this.selectedToolId = selectedToolId;
    const back = p05ScreenRect(P08_TOOL_SELECT_LAYOUT.back);
    this.makeRoundIconButton("back", back.x, back.y, back.width, () => order.sceneId
      ? this.command({ type: "OPEN_SCENE_ORDERS", sceneId: order.sceneId })
      : this.command({ type: "OPEN_ORDERS" }));
    const plaque = p05ScreenRect(P08_TOOL_SELECT_LAYOUT.plaque);
    this.makeOptionalAssetSprite("v05.ui.v3.plaque", this.uiRoot, plaque.x, plaque.y, plaque.width, plaque.height);
    this.makeLabel(formatText(MVP_TEXT["line.in.goal.01"], { ware: order.name }), plaque.x, plaque.y, 40, UI_COLOR.primaryText, plaque.width - 32, 48);
    const summary = p05ScreenRect(P08_TOOL_SELECT_LAYOUT.summary);
    this.makePanel(this.uiRoot, summary.x, summary.y, summary.width, summary.height);
    this.makeAssetSprite(order.assetId ?? resolveOrderAssetId(order.id), this.uiRoot, -245, summary.y, DISPLAY_SIZE_SPEC.pages.P08.ware, DISPLAY_SIZE_SPEC.pages.P08.ware);
    this.makeAssetSprite(V05_CUSTOMER_ASSETS[order.customerId], this.uiRoot, 245, summary.y, DISPLAY_SIZE_SPEC.pages.P08.customer, DISPLAY_SIZE_SPEC.pages.P08.customer);
    this.makeLabel(MVP_TEXT["sys.tool.select"], 0, summary.y + 18, 24, UI_COLOR.muted, 300, 32);
    this.makeLabel(order.buildTag ? "推荐打法：" + resolveText("sys.scene.build." + order.buildTag) : MVP_TEXT["line.out.ajin.tool.01"], 0, summary.y - 18, 24, UI_COLOR.text, 300, 32);
    const selectedTool = tools.find((tool) => tool.id === selectedToolId) ?? null;
    // 订单框下面直接是开炉主按钮；选了炉具就在按钮上显示炉具名，不选就是空手开炉。
    const primary = p05ScreenRect(tools.length === 0 ? P08_EMPTY_LAYOUT.primary : P08_TOOL_SELECT_LAYOUT.primary);
    const primaryLabel = selectedTool ? formatText(MVP_TEXT["sys.tool.primaryWith"], { tool: selectedTool.name }) : MVP_TEXT["sys.tool.primary"];
    this.makeButton(primaryLabel, primary.x, primary.y, primary.width, primary.height, () => this.command({ type: "CONFIRM_TOOL" }), true, 24);
    if (tools.length === 0) {
      const empty = p05ScreenRect(P08_EMPTY_LAYOUT.empty);
      this.makePanel(this.uiRoot, empty.x, empty.y, empty.width, empty.height);
      this.makeAssetSprite(order.assetId ?? resolveOrderAssetId(order.id), this.uiRoot, 0, empty.y + 48, DISPLAY_SIZE_SPEC.pages.P08.emptyWare, DISPLAY_SIZE_SPEC.pages.P08.emptyWare);
      this.makeLabel(MVP_TEXT["sys.tool.emptyBody"], 0, empty.y - 48, 24, UI_COLOR.text, 520, 56);
      this.makeLabel(MVP_TEXT["sys.tool.emptyHint"], 0, empty.y - 104, 24, UI_COLOR.muted, 520, 32);
      const shop = p05ScreenRect(P08_EMPTY_LAYOUT.shop);
      this.makeButton("返回", shop.x, shop.y, shop.width, shop.height, () =>
        order.sceneId
          ? this.command({ type: "OPEN_SCENE_ORDERS", sceneId: order.sceneId })
          : this.command({ type: "OPEN_ORDERS" }), false, 24);
      return;
    }
    const box = p05ScreenRect(P08_TOOL_SELECT_LAYOUT.box);
    this.makePanel(this.uiRoot, box.x, box.y, box.width, box.height);
    this.makeLabel(MVP_TEXT["sys.tool.boxTitle"], 0, P08_TOOL_SELECT_LAYOUT.boxTitleY, 20, UI_COLOR.muted, 560, 28);
    const rows = P08_TOOL_SELECT_LAYOUT.rows;
    // 第一行是“不带炉具”（默认选中），其余行是已解锁炉具；全部收在同一个大框里。
    const none = p05ScreenRect({ x: rows.x, y: rows.y, width: rows.width, height: rows.height });
    const noneNode = this.makeButton(MVP_TEXT["sys.tool.none"], none.x, none.y, none.width, none.height, () => this.command({ type: "SELECT_TOOL" }), false, 24, false, undefined, selectedToolId === null ? "v05.ui.v3.ticket.selected" : "v05.ui.v3.ticket.normal", "button");
    if (selectedToolId === null) this.markSelectedToolRow(noneNode, none.width, none.height, 0);
    const labelX = P08_TOOL_SELECT_LAYOUT.rowLabelLeftX + P08_TOOL_SELECT_LAYOUT.rowLabelWidth / 2;
    tools.forEach((tool, index) => {
      const rect = p05ScreenRect({ x: rows.x, y: rows.y + (index + 1) * rows.stepY, width: rows.width, height: rows.height });
      const selected = selectedToolId === tool.id;
      const node = this.makeButton("", rect.x, rect.y, rect.width, rect.height, () => this.command({ type: "SELECT_TOOL", toolId: tool.id }), false, 1, false, undefined, selected ? "v05.ui.v3.ticket.selected" : "v05.ui.v3.ticket.normal", "button");
      const baseLabel = node.getChildByName("ButtonLabel")?.getComponent(Label);
      if (baseLabel) baseLabel.node.active = false;
      this.makeAssetSprite(V05_TOOL_ASSETS[tool.id], node, P08_TOOL_SELECT_LAYOUT.rowIconX, 0, 48, 48);
      const name = this.makeLabel(tool.name, 0, 0, 24, UI_COLOR.text, P08_TOOL_SELECT_LAYOUT.rowLabelWidth, 32);
      name.node.parent = node; name.node.setPosition(labelX, 30, 0); name.horizontalAlign = Label.HorizontalAlign.LEFT;
      const benefit = this.makeLabel("得：" + resolveText("tool." + tool.id + ".benefit"), 0, 0, 24, UI_COLOR.muted, P08_TOOL_SELECT_LAYOUT.rowLabelWidth, 32);
      benefit.node.parent = node; benefit.node.setPosition(labelX, 0, 0); benefit.horizontalAlign = Label.HorizontalAlign.LEFT;
      const cost = this.makeLabel("失：" + resolveText("tool." + tool.id + ".cost"), 0, 0, 24, UI_COLOR.muted, P08_TOOL_SELECT_LAYOUT.rowLabelWidth, 32);
      cost.node.parent = node; cost.node.setPosition(labelX, -30, 0); cost.horizontalAlign = Label.HorizontalAlign.LEFT;
      if (selected) this.markSelectedToolRow(node, rect.width, rect.height, 30);
    });
  }

  // 票券底图的选中/未选中几乎同色，选中行额外描一圈铜橙边并加“已选”角标，保证一眼能看出带的是哪件炉具。
  // 注意：UI_COLOR.selected（#FFE2A3）在纸色底上几乎看不见，这里用主色铜橙描边 + 深铜色文字。
  private markSelectedToolRow(node: Node, width: number, height: number, tagY: number): void {
    const frame = new Node("ToolSelectedFrame");
    frame.parent = node;
    frame.addComponent(UITransform).contentSize = new Size(width, height);
    const g = frame.addComponent(Graphics);
    g.strokeColor = UI_COLOR.primary;
    g.lineWidth = 6;
    g.rect(-width / 2 + 6, -height / 2 + 6, width - 12, height - 12);
    g.stroke();
    const tag = this.makeLabel(MVP_TEXT["sys.tool.selected"], 0, 0, 20, UI_COLOR.price, 80, 28);
    tag.node.parent = node;
    tag.node.setPosition(width / 2 - 52, tagY, 0);
  }

  showLayoutSelect(order: OrderDefinition): void {
    this.beginScreen("v05.bg.shop", 0, true, "order-original");
    this.makePanel(this.uiRoot, 0, 0, 680, 888);
    this.makeLabel(MVP_TEXT["sys.layout.select"], 0, 365, PIXEL_FONT.title, UI_COLOR.text);
    this.makeLabel(formatText(MVP_TEXT["line.in.goal.01"], { ware: order.name }), 0, 306, PIXEL_FONT.body, UI_COLOR.muted);
    LAYOUT_IDS.forEach((layout, index) => {
      const node = this.makeButton(resolveText("sys.layout." + layout), 0, 188 - index * 174, 560, 156, () => this.command({ type: "SELECT_LAYOUT", layoutId: layout }), index === 0, PIXEL_FONT.body, false);
      this.makeAssetSprite("v05.layout." + layout, node, 0, 24, 220, 70);
      const labelNode = node.getChildByName("ButtonLabel");
      const labelTransform = labelNode?.getComponent(UITransform);
      if (labelNode && labelTransform) {
        labelTransform.contentSize = new Size(420, 40);
        labelNode.setPosition(0, -42, 0);
      }
    });
    this.makeButton(MVP_TEXT["sys.layout.back"], 0, -318, 420, MIN_BUTTON_HEIGHT, () => this.command({ type: "SELECT_TOOL" }), false, PIXEL_FONT.body);
  }

  showRound(snapshot: SimulationSnapshot, renderState: GrayboxRenderState, roundNumber = 1): void {
    this.currentUiPack = "homepage-v3";
    this.tutorialOrderActive = Boolean(snapshot.orderId?.startsWith("scene-lantern-street-1-"));
    if (this.mode !== "round") {
      this.clearUI();
      this.mode = "round";
      this.hudRoundNumber = roundNumber;
      this.ensureHud(snapshot);
    } else {
      this.hudRoundNumber = roundNumber;
    }
    this.render(snapshot, renderState);
  }

  showChoice(cards: ModifierCardDefinition[], timeoutMs: number): void {
    const showCardHint = this.tutorialOrderActive && !this.tutorialHintsSeen.has("card");
    const fourCards = cards.length >= 4;
    this.clearUI();
    this.currentUiPack = "order-original";
    this.mode = "choice";
    this.currentBackgroundId = "v05.bg.shop";
    this.backgroundVeilEnabled = true;
    this.makePanel(this.uiRoot, 0, 0, 680, showCardHint ? 840 : 800);
    this.drawBackground();
    this.makeLabel(fourCards ? MVP_TEXT["sys.choice.titleFour"] : MVP_TEXT["sys.choice.title"], 0, 336, PIXEL_FONT.title, UI_COLOR.text);
    if (fourCards) this.makeLabel(MVP_TEXT["sys.choice.bond"], 0, 286, PIXEL_FONT.caption, UI_COLOR.text, 620, 36);
    else this.makeLabel(MVP_TEXT["line.in.card.hint"], 0, 280, PIXEL_FONT.body, UI_COLOR.muted);
    const top = fourCards ? 196 : 163;
    const spacing = fourCards ? 132 : 182;
    cards.forEach((card, index) => {
      const text = card.name + "\n" + card.benefit + "｜" + card.cost;
      this.makeButton(
        text, 0, top - index * spacing, 620, fourCards ? 120 : 154,
        () => this.command({ type: "CHOOSE_CARD", cardId: card.id }), index === 0, PIXEL_FONT.body, false, V05_CARD_ASSETS[card.id],
        undefined, "button", undefined, false, undefined, CHOICE_CARD_COLUMNS,
      );
    });
    this.choiceCountdown = null;
    const manualY = fourCards ? -314 : -334;
    this.makeLabel(MVP_TEXT["sys.choice.manual"], 0, manualY, PIXEL_FONT.body, UI_COLOR.text, 640, 36);
    if (showCardHint) {
      this.makeLabel(MVP_TEXT["sys.scene.tutorial.hint.card"], 0, manualY - 44, PIXEL_FONT.caption, UI_COLOR.text, 620, 34);
      this.tutorialHintsSeen.add("card");
      this.command({ type: "MARK_TUTORIAL_HINT", hintId: "card" });
    }
  }

  setChoiceCountdown(timeoutMs: number): void {
    if (!this.choiceCountdown) return;
    const seconds = Math.max(0, Math.ceil(timeoutMs / 1000));
    this.choiceCountdown.string = formatText(MVP_TEXT["sys.choice.countdown"], { seconds });
  }

  showBossIntro(snapshot: SimulationSnapshot, renderState: GrayboxRenderState): void {
    if (this.mode !== "boss-intro") {
      this.clearUI();
      this.mode = "boss-intro";
      this.ensureHud(snapshot);
    }
    this.currentUiPack = "order-original";
    this.render(snapshot, renderState);
    this.makePanel(this.uiRoot, 0, 40, 640, 260);
    if (this.bossIntroLabels.length < 3) {
      this.bossIntroLabels = [
        this.makeLabel(MVP_TEXT["sys.boss.intro.title"], 0, 120, 32, UI_COLOR.warning, 560, 40),
        this.makeLabel(MVP_TEXT["sys.boss.intro.body"], 0, 40, 18, UI_COLOR.text, 560, 72),
        this.makeLabel(formatText(MVP_TEXT["sys.boss.hp"], { hp: this.bossHp(snapshot), maxHp: this.bossMaxHp(snapshot) }), 0, -40, 24, UI_COLOR.muted, 560, 32),
      ];
    }
  }

  showSettlement(order: OrderDefinition, result: QualityResult, details: GrayboxSettlementDetails = {}): void {
    this.beginScreen(order.sceneId ? "v05.bg.shopInterior" : "v05.bg.shop", order.sceneId ? 0 : 250);
    if (order.sceneId) {
      const clear = result.result === "clear";
      const hasExtraReasons = result.reasons.length > 4;
      this.makePanel(this.uiRoot, 0, 70, 640, 920);
      const settlementWareId = order.assetId ?? resolveOrderAssetId(order.id);
      this.makeAssetSprite(settlementWareId, this.uiRoot, 0, 364, DISPLAY_SIZE_SPEC.pages.P16.ware, DISPLAY_SIZE_SPEC.pages.P16.ware);
      this.makeLabel(clear ? MVP_TEXT["sys.result.clear"] : "这一炉没成", 0, 220, 44, clear ? UI_COLOR.price : UI_COLOR.danger, 600, 56);
      this.makeStarRating(this.uiRoot, GRADE_STAR_COUNTS[result.grade], 4, 0, 174, 24, GRADE_STAR_COLORS[result.grade]);
      this.makePanel(this.uiRoot, -150, 90, 280, 118);
      this.makePanel(this.uiRoot, 150, 90, 280, 118);
      this.makeLabel("本炉得分", -150, 110, PIXEL_FONT.caption, UI_COLOR.text, 240, 26);
      this.makeLabel(String(result.score), -150, 63, 34, UI_COLOR.price, 240, 42);
      this.makeLabel("交付炉钱", 150, 110, PIXEL_FONT.caption, UI_COLOR.text, 240, 26);
      this.makeLabel("+" + result.price, 150, 63, 34, UI_COLOR.price, 240, 42);
      this.makePanel(this.uiRoot, 0, hasExtraReasons ? -96 : -82, 560, hasExtraReasons ? 204 : 176);
      this.makeAssetSprite(V05_CUSTOMER_ASSETS[order.customerId], this.uiRoot, -218, -76, DISPLAY_SIZE_SPEC.pages.P16.customer, DISPLAY_SIZE_SPEC.pages.P16.customer);
      this.makeLabel(clear ? (order.deliveryText ?? MVP_TEXT["sys.scene.resultClear"]) : MVP_TEXT["sys.scene.resultFail"], 55, -42, 20, UI_COLOR.text, 400, 48);
      result.reasons.slice(0, 4).forEach((reason, index) => {
        const x = index % 2 === 0 ? -35 : 175;
        const y = -88 - Math.floor(index / 2) * 36;
        const metric = this.makeLabel(reason, x, y, 20, UI_COLOR.text, 180, 26);
        metric.horizontalAlign = Label.HorizontalAlign.CENTER;
      });
      const extraReasons = result.reasons.slice(4).join("｜");
      if (extraReasons) this.makeLabel(extraReasons, 55, -160, PIXEL_FONT.caption, UI_COLOR.text, 400, 24);
      this.makeLabel(details.sceneCompleted ? MVP_TEXT["sys.scene.resultComplete"] : clear ? MVP_TEXT["sys.scene.resultClear"] : MVP_TEXT["sys.scene.resultFailStatus"], 0, hasExtraReasons ? -228 : -198, 20, UI_COLOR.text, 600, 30);
      if (details.equipmentLabel) this.makeLabel(details.equipmentLabel, 0, hasExtraReasons ? -270 : -238, PIXEL_FONT.caption, UI_COLOR.muted, 560, 26);
      this.makeButton(MVP_TEXT["sys.result.share"], 0, hasExtraReasons ? -330 : -304, 220, hasExtraReasons ? 76 : 80, () => this.command({ type: "SHARE_RESULT" }), false, PIXEL_FONT.body, false, "v05.ui.icon.share", "compact:paper", "compact", "md", true, undefined, { fontSize: PIXEL_FONT.body, paddingX: 16, gap: 8, iconSize: 28 });
      const continueSceneId = order.sceneId;
      this.makeButton("继续", 0, -456, 460, 96, () => this.command({ type: "OPEN_SCENE_ORDERS", sceneId: continueSceneId }), true, 25);
      this.makeButton("返回首页", 0, -584, 460, 96, () => this.command({ type: "BACK_TO_SHOP" }), false, 23);
      return;
    }
    this.makeLabel(result.result === "fail" ? MVP_TEXT["sys.result.fail"] : MVP_TEXT["sys.result.clear"], 0, 540, 40, COLOR_ACCENT);
    this.makeStarRating(this.uiRoot, GRADE_STAR_COUNTS[result.grade], 4, 0, 505, 24, GRADE_STAR_COLORS[result.grade]);
    this.makeLabel(formatText(MVP_TEXT["sys.result.grade"], { ware: order.name, grade: GRADE_NAMES[result.grade], score: result.score }), 0, 465, 29);
    this.makeLabel(formatText(MVP_TEXT["sys.result.price"], { price: result.price }), 0, 400, 28);
    this.makeAssetSprite(result.result === "fail" ? "v05.result.fail" : "v05.result.success", this.uiRoot, 0, 325, 180, 180, 0.18);
    this.drawWareGlyph(order.id, 0, 325, 90);
    this.makeLabel(formatText(MVP_TEXT["sys.result.reasons"], { reasons: result.reasons.join("｜") }), 0, 245, 18, COLOR_MUTED, 650, 70);
    const legacyOrderId = order.id.replace(/-(normal|fine|rare|epic|mythic)$/, "");
    const epilogueId = result.result === "fail"
      ? "line.in.order." + legacyOrderId + ".aftermath"
      : "line.in.order." + legacyOrderId + ".delivery." + result.grade;
    const epilogue = resolveText(epilogueId);
    this.makeAssetSprite(V05_CUSTOMER_ASSETS[order.customerId], this.uiRoot, -235, 135, 90, 90);
    this.makeLabel(epilogue === epilogueId ? (result.result === "fail" ? "炉火暂歇，明日再接着打。" : "器物交付，炉火继续。") : epilogue, 45, 135, 21, COLOR_TEXT, 470, 82);
    if (details.campaignAdvanced) this.makeLabel(MVP_TEXT["sys.result.campaignAdvanced"], 0, 55, 20, COLOR_ACCENT);
    else if (details.chapterCompleted) this.makeLabel(MVP_TEXT["sys.result.chapterComplete"], 0, 55, 20, COLOR_ACCENT);
    else this.makeLabel(MVP_TEXT["sys.result.codexRecorded"], 0, 55, 18, COLOR_MUTED);
    if (details.bondUnlocked) {
      this.makeLabel(MVP_TEXT["sys.result.bondUnlocked"], 0, -35, 20, COLOR_ACCENT, 650, 64);
      this.makeAssetSprite("bond_shangyuan", this.uiRoot, 245, -35, 58, 58);
    }
    if (details.chapterCompleted || details.bondUnlocked) {
      this.makeAssetSprite(details.chapterCompleted ? "v05.banner.chapter" : "v05.banner.lamps", this.uiRoot, 0, -110, 620, 90);
    }
    this.makeButton(MVP_TEXT["sys.result.checkout"], 0, -190, 460, 96, () => this.command({ type: "CHECKOUT" }), true, 25);
    this.makeButton(MVP_TEXT["sys.result.share"], 0, -305, 460, 96, () => this.command({ type: "SHARE_RESULT" }), false, 24, false, "v05.ui.icon.share");
    this.makeButton(MVP_TEXT["sys.result.return"], 0, -420, 460, 96, () => this.command({ type: "RETURN_TO_SHOP" }), false, 24);
  }

  showCodex(entries: GrayboxCodexEntry[], bondActive: boolean, onBack?: () => void): void {
    this.beginScreen("bg_town");
    this.makeAssetSprite("v05.ui.card", this.uiRoot, 0, 40, 640, 930);
    this.makeLabel(MVP_TEXT["sys.codex.title"], 0, 550, 40, COLOR_ACCENT);
    const discovered = entries.filter((entry) => entry.clears + entry.fails > 0).length;
    this.makeLabel(formatText(MVP_TEXT["sys.codex.summary"], { discovered, total: entries.length }), 0, 490, 23, COLOR_MUTED);
    entries.forEach((entry, index) => {
      const found = entry.clears + entry.fails > 0;
      const text = found
        ? formatText(MVP_TEXT["sys.codex.entry"], { name: entry.name, clears: entry.clears, fails: entry.fails })
        : MVP_TEXT["sys.codex.unknown"];
      this.makeButton(text, 0, 380 - index * 126, 620, 108, () => undefined, false, 22, !found, resolveCodexAssetId(entry.id));
      this.makeAssetSprite(entry.clears > 0 ? "v05.codex.fire.full" : "v05.codex.fire.shallow", this.uiRoot, 275, 380 - index * 126, 32, 32);
    });
    this.makeLabel(bondActive ? MVP_TEXT["sys.codex.bondActive"] : MVP_TEXT["sys.codex.bondLocked"], 0, -320, 21, bondActive ? COLOR_ACCENT : COLOR_MUTED, 650, 80);
    this.makeAssetSprite("bond_shangyuan", this.uiRoot, 260, -320, 54, 54);
    this.makeButton(MVP_TEXT["sys.codex.back"], 0, -455, 420, 88, () => onBack ? onBack() : this.command({ type: "BACK_TO_SHOP" }), true);
  }

  showCodexV05(entries: GrayboxCodexEntry[], sets: GrayboxCodexSetView[], selectedSkin: string, onBack?: () => void, equipmentLabel = ""): void {
    this.codexEntries = entries;
    this.codexSets = sets;
    this.codexSelectedSkin = selectedSkin;
    this.codexEquipmentLabel = equipmentLabel;
    this.codexOnBack = onBack;
    this.codexTab = "wares";
    this.codexSelectedId = entries.find((entry) => entry.collected)?.id ?? entries.find((entry) => entry.seen)?.id ?? entries[0]?.id ?? "";
    this.renderCodex();
  }

  private renderCodex(): void {
    this.beginScreen("v05.bg.town", 0);
    const totalVariants = this.codexEntries.length * 5;
    const collectedVariants = this.codexEntries.reduce((sum, entry) => sum + (["normal", "fine", "rare", "epic", "mythic"] as const).filter((rarity) => (entry.rarities[rarity]?.clears ?? 0) > 0).length, 0);
    const back = p05ScreenRect(P07_ORDER_INTRO_LAYOUT.back);
    this.makeRoundIconButton("back", back.x, back.y, back.width, () => this.codexOnBack ? this.codexOnBack() : this.command({ type: "BACK_TO_SHOP" }));
    const plaque = p05ScreenRect(P07_ORDER_INTRO_LAYOUT.plaque);
    this.makeOptionalAssetSprite("v05.ui.v3.plaque", this.uiRoot, plaque.x, plaque.y, plaque.width, plaque.height);
    this.makeLabel(MVP_TEXT["sys.codex.title"], plaque.x, plaque.y, PIXEL_FONT.body, UI_COLOR.primaryText, plaque.width - 48, 40);
    const summary = p05ScreenRect(P17_CODEX_LAYOUT.summary);
    this.makePanel(this.uiRoot, summary.x, summary.y, summary.width, summary.height);
    this.makeLabel("已收集品级 " + collectedVariants + "/" + totalVariants + " · 25 件场景器物", summary.x, summary.y, 24, UI_COLOR.text, summary.width - 24, 32);
    const tabs = p05ScreenRect(P17_CODEX_LAYOUT.tabs);
    this.makeButton("器物", -96, tabs.y, 176, tabs.height, () => { this.codexTab = "wares"; this.renderCodex(); }, this.codexTab === "wares", PIXEL_FONT.body, false, undefined, undefined, "compact", "md", true);
    this.makeButton("套装奖励", 96, tabs.y, 176, tabs.height, () => { this.codexTab = "sets"; this.renderCodex(); }, this.codexTab === "sets", PIXEL_FONT.body, false, undefined, undefined, "compact", "md", true);
    if (this.codexTab === "wares") {
      this.codexEntries.forEach((entry, index) => {
        const grid = P17_CODEX_LAYOUT.grid;
        const column = index % grid.columns;
        const row = Math.floor(index / grid.columns);
        const x = (grid.x + grid.cell / 2 + column * (grid.cell + grid.gap)) * 2 - 360;
        const y = 640 - (grid.y + grid.cell / 2 + row * (grid.cell + grid.gap)) * 2;
        const selected = entry.id === this.codexSelectedId;
        const node = this.makeButton("", x, y, 112, 112, () => {
          this.codexSelectedId = entry.id;
          this.renderCodex();
        }, selected, 1, !entry.seen, undefined, undefined, "card");
        const baseLabel = node.getChildByName("ButtonLabel")?.getComponent(Label);
        if (baseLabel) baseLabel.node.active = false;
        if (entry.seen && entry.assetId) this.makeAssetSprite(entry.assetId, node, 0, 16, 40, 40);
        else if (entry.seen) {
          const sprite = this.makeAssetSprite(entry.assetId ?? resolveCodexAssetId(entry.id), node, 0, 16, 40, 40);
          if (!sprite.spriteFrame) this.makeLabel("器", 0, 16, 24, UI_COLOR.muted, 48, 40);
        }
        const name = this.makeLabel(entry.seen ? entry.name : "未发现", 0, -24, 24, entry.seen ? UI_COLOR.text : UI_COLOR.muted, 104, 32);
        name.node.parent = node; name.node.setPosition(0, -24, 0);
      });
      const selected = this.codexEntries.find((entry) => entry.id === this.codexSelectedId) ?? this.codexEntries[0];
      if (selected) {
        const detail = p05ScreenRect(P17_CODEX_LAYOUT.detail);
        this.makePanel(this.uiRoot, detail.x, detail.y, detail.width, detail.height);
        if (!selected.seen) this.makeLabel("？", -220, detail.y + 24, 52, UI_COLOR.muted, 120, 90);
        else if (selected.assetId) this.makeAssetSprite(selected.assetId, this.uiRoot, -220, detail.y + 24, DISPLAY_SIZE_SPEC.pages.P17.ware, DISPLAY_SIZE_SPEC.pages.P17.ware);
        else this.drawWareGlyph(selected.itemId ?? selected.wareId ?? selected.id, -220, detail.y + 24, DISPLAY_SIZE_SPEC.pages.P17.ware);
        const title = this.makeLabel(selected.seen ? selected.name : "未发现", 40, detail.y + 116, PIXEL_FONT.body, UI_COLOR.text, 360, 32);
        title.horizontalAlign = Label.HorizontalAlign.LEFT;
        const status = this.makeLabel(!selected.seen ? "尚未发现 · 暂无收集记录" : selected.collected ? "已收集 · 成功交付过" : "已发现 · 尚未成功交付", 40, detail.y + 76, PIXEL_FONT.body, UI_COLOR.text, 360, 32);
        status.horizontalAlign = Label.HorizontalAlign.LEFT;
        const rarity = this.makeLabel(selected.highestRarity ? "最高稀有度：" + RARITY_NAMES[selected.highestRarity] : "最高稀有度：暂无", 40, detail.y + 36, 24, UI_COLOR.muted, 360, 32);
        rarity.horizontalAlign = Label.HorizontalAlign.LEFT;
        const rarities: DailyOrderView["rarity"][] = ["normal", "fine", "rare", "epic", "mythic"];
        rarities.forEach((itemRarity, index) => {
          const progress = selected.rarities[itemRarity];
          const x = -110 + index * 72;
          const slot = new Node("CodexRarity:" + itemRarity);
          slot.parent = this.uiRoot;
          slot.setPosition(x, detail.y, 0);
          slot.addComponent(UITransform).contentSize = new Size(48, 48);
          this.makeRarityBadge(slot, itemRarity, 0, 0, 40, false, progress && progress.clears > 0 ? 1 : 0.28);
          this.makeLabel(RARITY_NAMES[itemRarity], x, detail.y - 36, 24, UI_COLOR.text, 68, 32);
          this.makeLabel(progress ? "成" + progress.clears + " 败" + progress.fails : "0/0", x, detail.y - 72, 24, UI_COLOR.muted, 68, 32);
        });
        this.makeLabel("完成场景订单并击破核心后计入收集。", 0, detail.y - 116, PIXEL_FONT.body, UI_COLOR.muted, 600, 32);
      }
    } else {
      this.codexSets.slice(0, 3).forEach((set, index) => {
        const rect = p05ScreenRect({ x: P17_CODEX_LAYOUT.sets.x, y: P17_CODEX_LAYOUT.sets.y + index * P17_CODEX_LAYOUT.sets.stepY, width: P17_CODEX_LAYOUT.sets.width, height: P17_CODEX_LAYOUT.sets.height });
        const node = this.makeButton("", rect.x, rect.y, rect.width, rect.height, () => {
          if (set.unlocked && SET_SKIN_IDS[set.id]) this.command({ type: "SELECT_SKIN", skinId: SET_SKIN_IDS[set.id] });
        }, set.unlocked, 1, false, undefined, set.unlocked ? "v05.ui.v3.ticket.selected" : "v05.ui.v3.ticket.normal", "button");
        const baseLabel = node.getChildByName("ButtonLabel")?.getComponent(Label);
        if (baseLabel) baseLabel.node.active = false;
        const title = this.makeLabel(set.name + "  " + set.current + "/" + set.target, 0, 0, 24, UI_COLOR.text, 520, 32);
        title.node.parent = node; title.node.setPosition(-16, 28, 0); title.horizontalAlign = Label.HorizontalAlign.LEFT;
        const reward = this.makeLabel("奖励：" + set.reward, 0, 0, 24, UI_COLOR.text, 520, 32);
        reward.node.parent = node; reward.node.setPosition(-16, -4, 0); reward.horizontalAlign = Label.HorizontalAlign.LEFT;
        const detail = this.makeLabel(set.missing.length > 0 ? "还差：" + set.missing.join("、") : "条件已完成", 0, 0, 24, UI_COLOR.text, 520, 32);
        detail.node.parent = node; detail.node.setPosition(-16, -36, 0); detail.horizontalAlign = Label.HorizontalAlign.LEFT;
      });
      const appearance = p05ScreenRect(P17_CODEX_LAYOUT.appearance);
      this.makePanel(this.uiRoot, appearance.x, appearance.y, appearance.width, appearance.height);
      this.makeLabel("当前外观：" + skinName(this.codexSelectedSkin), 0, appearance.y + 48, 24, UI_COLOR.text, 520, 32);
      const skinAsset = B15_SKIN_ASSETS[this.codexSelectedSkin];
      if (skinAsset) this.makeAssetSprite(skinAsset, this.uiRoot, 180, appearance.y + 48, 72, 72);
      if (this.codexEquipmentLabel) this.makeLabel(this.codexEquipmentLabel, 0, appearance.y - 24, 24, UI_COLOR.muted, 520, 32);
    }
  }

  showError(message: string): void {
    this.beginScreen();
    this.makeLabel(MVP_TEXT["sys.error.title"], 0, 480, 40, COLOR_ACCENT);
    this.makeLabel(message || MVP_TEXT["sys.error.body"], 0, 360, 23, COLOR_MUTED, 650, 100);
  }

  render(snapshot: SimulationSnapshot, renderState: GrayboxRenderState): void {
    if (this.hitStopFrames > 0) {
      if (!this.hitStopRenderPending) return;
      this.hitStopRenderPending = false;
    }
    const renderStart = Date.now();
    const v = snapshot as SimulationSnapshot & {
      rarity?: DailyOrderView["rarity"]; skinId?: string; coreHp?: number; coreMaxHp?: number;
      coreDefeated?: boolean; bumpers?: number; shieldsRemaining?: number;
    };
    if (v.coreDefeated && !this.finisherTriggered) {
      this.finisherTriggered = true;
      this.finisherMs = this.reducedEffects ? 0 : 400;
      if (combatUsesShake("BRICK_DESTROYED", "core", this.feedbackPreset)) this.addShake(this.feedbackPreset.maxShakeMs / 1000, this.feedbackPreset.maxShakePx);
    }
    const g = this.graphics;
    this.currentBackgroundId = "v05.bg.battle";
    this.currentBallItemId = snapshot.ballItemId ?? null;
    this.overdriveActive = Boolean(snapshot.overdriveActive);
    const phase = this.bossPhase(snapshot);
    this.drawBackground(phase > 0, phase);
    if (this.bossMaxHp(snapshot) > 0 && phase > 0 && phase !== this.lastBossPhase) {
      if (this.lastBossPhase > 0) {
        if (combatUsesShake("BOSS", undefined, this.feedbackPreset)) this.addShake(this.feedbackPreset.maxShakeMs / 1000, this.feedbackPreset.maxShakePx);
        this.spawnFloater(MVP_TEXT["sys.fx.bossPhase"], 0, 110, COLOR_RED, 27);
      }
      this.lastBossPhase = phase;
    }
    this.updateTrails(renderState.balls);
    this.drawTrails();
    const seenBricks = this.seenBricks;
    this.hitSparkSprite.node.active = false;
    seenBricks.clear();
    for (const type of BRICK_RENDER_ORDER) this.brickBuckets[type].length = 0;
    for (const brick of renderState.bricks) {
      if (!brick.alive || brick.type === "core") continue;
      seenBricks.add(brick.id);
      this.brickBuckets[brick.type].push(brick);
    }
    for (const bumper of renderState.bumpers ?? []) {
      if (!bumper.alive || seenBricks.has(bumper.id)) continue;
      seenBricks.add(bumper.id);
      this.brickBuckets[bumper.type].push(bumper);
    }
    for (const type of BRICK_RENDER_ORDER) {
      const bucket = this.brickBuckets[type];
      for (let index = 0; index < bucket.length; index++) this.drawV05Brick(bucket[index], snapshot);
    }
    this.pruneDynamicSprites(this.brickSprites, seenBricks, this.brickSpritePool);
    this.drawV05Core(renderState.core ?? null, v);
    this.drawParticles();
    this.drawPaddle(renderState, snapshot.activeBuffs.shieldCharges, v.skinId, snapshot.paddleItemId);
    const seenBalls = this.seenBalls;
    seenBalls.clear();
    for (const ball of renderState.balls) {
      seenBalls.add(ball.id);
      this.drawBall(ball, this.overdriveActive, snapshot.ballItemId);
    }
    this.pruneDynamicSprites(this.ballSprites, seenBalls);
    this.pruneDynamicSprites(this.ballAuraSprites, seenBalls);
    const seenDrops = this.seenDrops;
    seenDrops.clear();
    for (const drop of renderState.drops) {
      seenDrops.add(drop.id);
      const style = DROP_STYLE[drop.type];
      this.drawDropAura(drop, style.color);
      this.drawDrop(drop);
    }
    this.pruneDynamicSprites(this.dropSprites, seenDrops);
    this.pruneDynamicSprites(this.dropAuraSprites, seenDrops);
    if (this.visualTime - this.lastHudUpdateTime >= 0.1) {
      this.lastHudUpdateTime = this.visualTime;
      this.updateHud(snapshot);
    }
    if (this.shakeTime <= 0) this.graphicsNode.setPosition(0, 0, 0);
    this.lastRenderMs = Date.now() - renderStart;
    this.renderSamples.push(this.lastRenderMs);
    if (this.renderSamples.length > 120) this.renderSamples.shift();
    if (!this.performanceMode && this.renderSamples.length >= PERF_SAMPLE_TARGET) {
      let total = 0;
      for (const sample of this.renderSamples) total += sample;
      if (total / this.renderSamples.length > 18) this.performanceMode = true;
    }
  }

  getPerformanceStats(): { lastRenderMs: number; avgRenderMs: number; maxRenderMs: number; performanceMode: boolean; brickSprites: number; brickSpritePool: number; activeParticles: number; trailSegments: number; feedbackMode: "comfort" | "strong"; particleCap: number; trailNodeCap: number; shakeEnabled: boolean } {
    let total = 0;
    let max = 0;
    for (const sample of this.renderSamples) { total += sample; if (sample > max) max = sample; }
    let activeParticles = 0;
    for (const particle of this.particles) if (particle.active) activeParticles++;
    let trailSegments = 0;
    for (const points of this.trails.values()) trailSegments += points.length;
    return {
      lastRenderMs: this.lastRenderMs,
      avgRenderMs: this.renderSamples.length ? total / this.renderSamples.length : 0,
      maxRenderMs: max,
      performanceMode: this.performanceMode,
      brickSprites: this.brickSprites.size,
      brickSpritePool: this.brickSpritePool.length,
      activeParticles,
      trailSegments,
      feedbackMode: this.reducedEffects ? "comfort" : "strong",
      particleCap: this.feedbackPreset.particleCap,
      trailNodeCap: this.feedbackPreset.trailNodes,
      shakeEnabled: this.feedbackPreset.shakeEnabled,
    };
  }

  private drawV05Brick(brick: GrayboxRenderBrick, snapshot: SimulationSnapshot): void {
    const revealAlpha = this.brickRevealAlpha(snapshot);
    this.drawBrickBacking(brick, revealAlpha);
    this.drawBrick(brick, revealAlpha);
  }

  private drawV05Core(core: GrayboxRenderBrick | null, snapshot: { coreHp?: number; coreMaxHp?: number; coreDefeated?: boolean }): void {
    if (this.coreSprite) this.coreSprite.node.active = false;
    this.overdriveSprite.node.active = false;
    if (core) drawPixelCore(this.graphics, core.x, core.y, 38, this.visualTime, Boolean(snapshot.coreDefeated));
  }

  private dynamicAnimationSprite<K extends string | number>(map: Map<K, Sprite>, key: K, group: string, pool?: Sprite[]): Sprite | null {
    if (this.assets.getAnimationFrames(group).length === 0) return null;
    const existing = map.get(key);
    if (existing) return existing;
    const sprite = pool && pool.length > 0 ? pool.pop()! : this.makeAssetSprite("v05." + group + ".0", this.graphicsNode, 0, 0, 1, 1);
    sprite.node.active = true;
    map.set(key, sprite);
    return sprite;
  }

  private dynamicSprite<K extends string | number>(map: Map<K, Sprite>, key: K, id: string, pool?: Sprite[]): Sprite | null {
    if (!this.assets.getSprite(id)) return null;
    const existing = map.get(key);
    if (existing) return existing;
    const sprite = pool && pool.length > 0 ? pool.pop()! : this.makeAssetSprite(id, this.graphicsNode, 0, 0, 1, 1);
    sprite.node.active = true;
    map.set(key, sprite);
    return sprite;
  }

  private pruneDynamicSprites<K extends string | number>(map: Map<K, Sprite>, seen: Set<K>, pool?: Sprite[]): void {
    for (const [key, sprite] of map) {
      if (seen.has(key)) continue;
      if (pool) {
        sprite.node.active = false;
        pool.push(sprite);
      } else {
        sprite.node.removeFromParent();
      }
      map.delete(key);
    }
  }

  private brickRevealAlpha(snapshot: SimulationSnapshot): number {
    const delay = snapshot.revealDelayMs;
    if (typeof delay !== "number" || !Number.isFinite(delay) || delay <= 0) return 1;
    return Math.max(0.12, clamp01(1 - delay / 1500));
  }

  private drawBrickBacking(brick: GrayboxRenderBrick, revealAlpha: number): void {
    const g = this.graphics;
    const { displayWidth, displayHeight } = DISPLAY_SIZE_SPEC.brick;
    const x = brick.x - displayWidth / 2 - 1;
    const y = brick.y - displayHeight / 2 - 1;
    g.fillColor = new Color(11, 26, 34, Math.round(170 * revealAlpha));
    g.fillRect(x, y, displayWidth + 2, displayHeight + 2);
  }

  private drawBrick(brick: GrayboxRenderBrick, revealAlpha: number): void {
    const g = this.graphics;
    const source = BRICK_COLORS[brick.type];
    const palette = revealAlpha < 1 ? { top: withAlpha(source.top, revealAlpha), body: withAlpha(source.body, revealAlpha), edge: withAlpha(source.edge, revealAlpha) } : source;
    const { displayWidth, displayHeight } = DISPLAY_SIZE_SPEC.brick;
    const x = brick.x - displayWidth / 2;
    const y = brick.y - displayHeight / 2;
    const bevel = Math.max(2, Math.min(5, displayHeight * 0.22));
    g.fillColor = palette.edge; g.fillRect(x, y, displayWidth, displayHeight);
    g.fillColor = palette.body; g.fillRect(x + 1, y + 1, displayWidth - 2, displayHeight - 2);
    g.fillColor = palette.top; g.fillRect(x + 2, y + displayHeight - bevel, displayWidth - 4, bevel - 1);
    if (revealAlpha < 1) {
      g.strokeColor = withAlpha(colorFromHex(COMBAT_PALETTE.ballRing), 0.8); g.lineWidth = 2;
      g.roundRect(x - 1, y - 1, displayWidth + 2, displayHeight + 2, 3); g.stroke();
    }
    const flash = this.brickFlashes.get(brick.id) ?? 0;
    if (flash > 0) {
      g.fillColor = new Color(255, 255, 246, Math.round(255 * this.feedbackPreset.brickFlashAlpha * flash / 0.11 * revealAlpha));
      g.fillRect(x + 1, y + 1, displayWidth - 2, displayHeight - 2);
    }
    if ((brick.type === "heavy" || brick.type === "core") && brick.hp < brick.maxHp) this.drawCracks(brick, x, y);
    if (brick.type === "heavy") {
      g.strokeColor = withAlpha(palette.edge, 0.9); g.lineWidth = 2;
      g.moveTo(brick.x - 6, brick.y - 2); g.lineTo(brick.x + 6, brick.y - 2);
      g.moveTo(brick.x - 6, brick.y + 3); g.lineTo(brick.x + 6, brick.y + 3); g.stroke();
    } else if (brick.type === "eye" || brick.type === "rule") {
      g.fillColor = withAlpha(palette.top, revealAlpha); g.circle(brick.x, brick.y, 5); g.fill();
      g.fillColor = palette.edge; g.circle(brick.x, brick.y, 2.3); g.fill();
    } else if (brick.type === "rebound") {
      g.strokeColor = withAlpha(palette.top, revealAlpha); g.lineWidth = 2;
      g.moveTo(brick.x - 6, brick.y - 3); g.lineTo(brick.x, brick.y + 3); g.lineTo(brick.x + 6, brick.y - 3); g.stroke();
    } else if (brick.type === "shield") {
      g.strokeColor = withAlpha(palette.top, 0.9); g.lineWidth = 2;
      g.circle(brick.x, brick.y, displayHeight * 0.23); g.stroke();
    } else if (brick.type === "core") {
      g.strokeColor = palette.top; g.lineWidth = 2.5; g.circle(brick.x, brick.y, 8); g.stroke();
    }
  }

  private drawCracks(brick: GrayboxRenderBrick, x: number, y: number): void {
    const g = this.graphics;
    const damage = clamp01(1 - brick.hp / Math.max(1, brick.maxHp));
    const cx = brick.x + brick.width * 0.08;
    const cy = brick.y - brick.height * 0.04;
    g.strokeColor = withAlpha(BRICK_COLORS[brick.type].edge, 0.9);
    g.lineWidth = 1.6;
    g.moveTo(cx, cy + brick.height * 0.28); g.lineTo(cx - 5, cy + 2); g.lineTo(cx + 3, cy - 5); g.lineTo(cx - 3, cy - brick.height * 0.3); g.stroke();
    if (damage > 0.25) {
      g.moveTo(cx - 5, cy + 2); g.lineTo(cx - brick.width * 0.2, cy - 2); g.stroke();
      g.moveTo(cx + 3, cy - 5); g.lineTo(cx + brick.width * 0.18, cy - 9); g.stroke();
    }
  }

  private drawPaddle(state: GrayboxRenderState, shieldCharges: number, skinId?: string, itemId?: string | null): void {
    const skinned = Boolean(skinId && skinId !== "default");
    const skinIndex = skinId === "undying-heart" ? 2 : skinId === "liquid-gold" ? 1 : 0;
    const group = skinned ? "A03" : "A02";
    const displayWidth = state.paddleWidth * 256 / V05_PADDLE_COLLISION_RECT[2];
    const displayHeight = displayWidth * 128 / 256;
    const brassCenterFromBottom = 1 - (V05_PADDLE_COLLISION_RECT[1] + V05_PADDLE_COLLISION_RECT[3] / 2) / 128;
    const displayY = state.paddleY - (brassCenterFromBottom - 0.5) * displayHeight;
    if (this.paddleSprite) this.paddleSprite.node.angle = 0;
    if (skinned) {
      const skinAsset = skinId === "undying-heart" ? "v05.skin.heart" : skinId === "liquid-gold" ? "v05.skin.gold" : "v05.skin.ember";
      const skinFrame = this.assets.getSprite(skinAsset);
      if (skinFrame) {
        if (!this.paddleSprite) this.paddleSprite = this.makeAssetSprite(skinAsset, this.graphicsNode, 0, 0, 1, 1);
        if (this.applySpriteState(this.paddleSprite, skinFrame, state.paddleX, displayY, displayWidth, displayHeight, 1)) {
          this.setSpriteTint(this.paddleSprite, equipmentColor(itemId, new Color(255, 255, 255)));
          this.drawPaddleStatus(state, shieldCharges);
          return;
        }
      }
    }
    if (this.paddleSprite) this.paddleSprite.node.angle = 0;
    if (!this.paddleSprite && this.assets.getAnimationFrames(group).length > 0) this.paddleSprite = this.makeAssetSprite("v05." + group + ".0", this.graphicsNode, 0, 0, 1, 1);
    let frame = skinIndex > 0 ? skinIndex : Math.floor(this.visualTime * 1000 / V05_FRAME_MS.A02) % 2;
    if (!skinned && Math.abs(state.paddleX - this.lastPaddleX) > 0.5) frame = state.paddleX < this.lastPaddleX ? 2 : 3;
    if (!skinned && this.paddleFlash > 0) frame = 4;
    else if (!skinned && shieldCharges > 0) frame = 5;
    else if (!skinned && this.overdriveActive) frame = 6;
    this.lastPaddleX = state.paddleX;
    if (this.paddleSprite && this.setAnimationSprite(this.paddleSprite, group, frame, state.paddleX, displayY, displayWidth, displayHeight)) {
      this.setSpriteTint(this.paddleSprite, equipmentColor(itemId, new Color(255, 255, 255)));
      this.drawPaddleStatus(state, shieldCharges);
      return;
    }
    const g = this.graphics;
    const x = state.paddleX - state.paddleWidth / 2;
    const y = state.paddleY - 12;
    if (this.overdriveActive) {
      g.fillColor = new Color(255, 178, 63, 65); g.roundRect(x - 8, y - 8, state.paddleWidth + 16, 40, 18); g.fill();
    }
    g.fillColor = equipmentColor(itemId, new Color(117, 77, 45)); g.roundRect(x, y, state.paddleWidth, 24, 10); g.fill();
    g.fillColor = this.paddleFlash > 0 ? COLOR_HOT : equipmentColor(itemId, new Color(231, 183, 112)); g.roundRect(x + 2, y + 3, state.paddleWidth - 4, 16, 8); g.fill();
    g.fillColor = new Color(255, 239, 196); g.roundRect(x + 8, y + 14, state.paddleWidth - 16, 4, 2); g.fill();
    for (const capX of [x + 7, x + state.paddleWidth - 7]) {
      g.fillColor = this.overdriveActive ? COLOR_HOT : COLOR_ACCENT; g.circle(capX, state.paddleY, 5); g.fill();
    }
    // Forged iron shoe, brass rim and center pin distinguish the tool from the balls.
    g.fillColor = new Color(66, 68, 65); g.roundRect(x - 3, y - 4, state.paddleWidth + 6, 31, 11); g.fill();
    g.strokeColor = this.overdriveActive ? COLOR_HOT : new Color(193, 148, 79); g.lineWidth = 2;
    g.roundRect(x - 3, y - 4, state.paddleWidth + 6, 31, 11); g.stroke();
    g.strokeColor = this.overdriveActive ? COLOR_HOT : COLOR_MUTED; g.lineWidth = 2;
    g.circle(state.paddleX, state.paddleY, 6); g.stroke();
    g.moveTo(state.paddleX - 10, state.paddleY); g.lineTo(state.paddleX - 4, state.paddleY);
    g.moveTo(state.paddleX + 4, state.paddleY); g.lineTo(state.paddleX + 10, state.paddleY); g.stroke();
    this.drawPaddleStatus(state, shieldCharges);
  }

  private drawPaddleStatus(state: GrayboxRenderState, shieldCharges: number): void {
    const g = this.graphics;
    const shieldFrame = this.assets.getSprite("v05.fx.paddle-shield");
    if (shieldCharges > 0 && shieldFrame) this.applySpriteState(this.paddleShieldSprite, shieldFrame, state.paddleX, state.paddleY, state.paddleWidth * 1.45, 86, 0.9);
    else this.paddleShieldSprite.node.active = false;
    const perfectFrame = this.assets.getSprite("v05.fx.paddle-perfect");
    if (this.paddleFlash > 0 && perfectFrame) this.applySpriteState(this.paddlePerfectSprite, perfectFrame, state.paddleX, state.paddleY, 92, 92, 0.95);
    else this.paddlePerfectSprite.node.active = false;
    if (this.paddleSealed) {
      g.strokeColor = COLOR_HOT; g.lineWidth = 4;
      g.roundRect(state.paddleX - state.paddleWidth / 2 - 8, state.paddleY - 20, state.paddleWidth + 16, 40, 16); g.stroke();
      g.fillColor = COLOR_HOT; g.circle(state.paddleX, state.paddleY + 27, 5); g.fill();
    }
    if (shieldCharges > 0) {
      g.strokeColor = withAlpha(COLOR_VIOLET, 0.9); g.lineWidth = 4;
      g.arc(state.paddleX, state.paddleY, state.paddleWidth * 0.58, 0.12, Math.PI - 0.12, false); g.stroke();
    }
  }

  private drawBall(ball: GrayboxRenderBall, hot: boolean, itemId?: string | null): void {
    const ring = hot
      ? colorFromHex(COMBAT_PALETTE.ballHotRing)
      : equipmentColor(itemId, colorFromHex(COMBAT_PALETTE.ballRing));
    drawPixelBall(this.graphics, ball.x, ball.y, COMBAT_BALL_VISUAL_RADIUS, hot, COMBAT_PALETTE.ballRing);
    if (!hot && itemId) {
      this.graphics.strokeColor = ring;
      this.graphics.lineWidth = 2;
      this.graphics.circle(ball.x, ball.y, COMBAT_BALL_VISUAL_RADIUS + 6);
      this.graphics.stroke();
    }
  }

  private drawDropAura(drop: GrayboxRenderDrop, color: Color): void {
    const g = this.graphics;
    g.fillColor = withAlpha(color, 0.22); g.circle(drop.x, drop.y, 26); g.fill();
    g.strokeColor = withAlpha(color, 0.9); g.lineWidth = 4; g.circle(drop.x, drop.y, 21); g.stroke();
    g.fillColor = withAlpha(color, 0.9); g.circle(drop.x, drop.y, 5); g.fill();
  }

  private drawDrop(drop: GrayboxRenderDrop): void {
    const g = this.graphics;
    const style = DROP_STYLE[drop.type];
    g.fillColor = withAlpha(style.color, 0.16); g.circle(drop.x, drop.y, 19); g.fill();
    g.fillColor = new Color(255, 252, 242); g.circle(drop.x, drop.y, 13); g.fill();
    g.strokeColor = style.color; g.lineWidth = 2.5; g.circle(drop.x, drop.y, 13); g.stroke();
    g.strokeColor = style.color; g.lineWidth = 2.2;
    if (drop.type === "multi") {
      g.moveTo(drop.x - 5, drop.y - 4); g.lineTo(drop.x - 5, drop.y + 4);
      g.moveTo(drop.x, drop.y - 4); g.lineTo(drop.x, drop.y + 4);
      g.moveTo(drop.x + 5, drop.y - 4); g.lineTo(drop.x + 5, drop.y + 4); g.stroke();
    } else if (drop.type === "slow") {
      g.circle(drop.x, drop.y, 5.5); g.stroke();
      g.moveTo(drop.x, drop.y); g.lineTo(drop.x, drop.y + 3.5); g.moveTo(drop.x, drop.y); g.lineTo(drop.x + 3, drop.y); g.stroke();
    } else if (drop.type === "shield") {
      g.moveTo(drop.x, drop.y + 6); g.lineTo(drop.x + 5, drop.y + 3); g.lineTo(drop.x + 4, drop.y - 3); g.lineTo(drop.x, drop.y - 6);
      g.lineTo(drop.x - 4, drop.y - 3); g.lineTo(drop.x - 5, drop.y + 3); g.close(); g.stroke();
    } else {
      g.moveTo(drop.x - 6, drop.y); g.lineTo(drop.x + 6, drop.y);
      g.moveTo(drop.x - 6, drop.y); g.lineTo(drop.x - 2, drop.y + 4); g.moveTo(drop.x - 6, drop.y); g.lineTo(drop.x - 2, drop.y - 4);
      g.moveTo(drop.x + 6, drop.y); g.lineTo(drop.x + 2, drop.y + 4); g.moveTo(drop.x + 6, drop.y); g.lineTo(drop.x + 2, drop.y - 4); g.stroke();
    }
  }

  private updateTrails(balls: GrayboxRenderBall[]): void {
    const seen = this.seenTrailIds;
    seen.clear();
    for (const ball of balls) {
      seen.add(ball.id);
      const points = this.trails.get(ball.id) ?? [];
      const last = points[points.length - 1];
      if (!last || Math.hypot(last.x - ball.x, last.y - ball.y) >= 5) {
        points.push({ x: ball.x, y: ball.y });
        while (points.length > MAX_TRAIL_SEGMENTS) points.shift();
      }
      this.trails.set(ball.id, points);
    }
    for (const id of this.trails.keys()) {
      if (!seen.has(id)) this.trails.delete(id);
    }
  }

  private drawTrails(): void {
    const g = this.graphics;
    for (const points of this.trails.values()) {
      for (let i = 1; i < points.length; i++) {
        const ratio = i / points.length;
        const alpha = Math.round(255 * this.feedbackPreset.trailMaxAlpha * ratio);
        if (this.overdriveActive) this.tmpColor.set(255, 250, 224, alpha);
        else {
          const tint = equipmentColor(this.currentBallItemId, colorFromHex(COMBAT_PALETTE.ballRing));
          this.tmpColor.set(tint.r, tint.g, tint.b, alpha);
        }
        g.strokeColor = this.tmpColor;
        g.lineWidth = 1 + (this.feedbackPreset.trailMaxWidth - 1) * ratio;
        g.moveTo(points[i - 1].x, points[i - 1].y); g.lineTo(points[i].x, points[i].y); g.stroke();
      }
    }
  }

  private drawParticles(): void {
    const g = this.graphics;
    for (const particle of this.particles) {
      if (!particle.active) continue;
      const alpha = Math.round(255 * clamp01(particle.life / particle.maxLife));
      this.tmpColor.set(particle.color.r, particle.color.g, particle.color.b, alpha);
      g.fillColor = this.tmpColor;
      if (particle.shard) {
        const angle = particle.rotation * Math.PI / 180;
        const cos = Math.cos(angle); const sin = Math.sin(angle);
        const halfW = particle.size;
        const halfH = particle.size * 0.6;
        g.moveTo(particle.x - halfW * cos + halfH * sin, particle.y - halfW * sin - halfH * cos);
        g.lineTo(particle.x + halfW * cos + halfH * sin, particle.y + halfW * sin - halfH * cos);
        g.lineTo(particle.x + halfW * cos - halfH * sin, particle.y + halfW * sin + halfH * cos);
        g.lineTo(particle.x - halfW * cos - halfH * sin, particle.y - halfW * sin + halfH * cos);
        g.close(); g.fill();
      } else {
        g.circle(particle.x, particle.y, particle.size * clamp01(particle.life / particle.maxLife)); g.fill();
      }
    }
  }

  private ensureHud(snapshot: SimulationSnapshot): void {
    if (this.hudLabels.length >= 7) return;
    const layout = BATTLE_HUD_LAYOUT;
    const strip = new Node("CombatHud");
    strip.parent = this.uiRoot;
    strip.setPosition(0, layout.centerY, 0);
    strip.addComponent(UITransform).contentSize = new Size(layout.width, layout.height);
    const g = strip.addComponent(Graphics);
    const left = -layout.width / 2;
    const bottom = -layout.height / 2;
    g.fillColor = pixelColor(V3_SEMANTIC_COLOR["v3.fx.shadow"], 210);
    g.rect(left + 4, bottom - 4, layout.width, layout.height); g.fill();
    g.fillColor = pixelColor(V3_SEMANTIC_COLOR["v3.frame.woodDeepest"], 246);
    g.rect(left, bottom, layout.width, layout.height); g.fill();
    g.fillColor = pixelColor(V3_SEMANTIC_COLOR["v3.action.primary"]);
    g.rect(left + 4, layout.height / 2 - 5, layout.width - 8, 3); g.fill();
    g.fillColor = pixelColor(V3_SEMANTIC_COLOR["v3.frame.woodDark"]);
    g.rect(left + 4, layout.height / 2 - 11, layout.width - 8, 2); g.fill();
    for (const x of layout.separatorXs) {
      g.fillColor = pixelColor(V3_SEMANTIC_COLOR["v3.frame.woodDark"]);
      g.rect(x - 1, bottom + 10, 2, layout.height - 22); g.fill();
    }
    g.strokeColor = pixelColor(V3_SEMANTIC_COLOR["v3.frame.wood"]);
    g.lineWidth = 2;
    g.rect(left + 1, bottom + 1, layout.width - 2, layout.height - 2); g.stroke();
    this.hudLabels = [
      this.makeLabel(MVP_TEXT["sys.hud.timeLeft"], layout.timeX, layout.timeCaptionY, layout.captionFont, HUD_MUTED_COLOR, 180, 22),
      this.makeLabel("", layout.timeX, layout.timeValueY, layout.timeValueFont, UI_COLOR.warning, 184, 46),
      this.makeLabel(MVP_TEXT["sys.hud.livesLeft"], layout.livesX, layout.livesCaptionY, layout.captionFont, HUD_MUTED_COLOR, 120, 22),
      this.makeLabel("", layout.livesX, layout.livesValueY, layout.livesValueFont, HUD_TEXT_COLOR, 124, 32),
      this.makeLabel(MVP_TEXT["sys.hud.winEither"], layout.goalsX, layout.goalCaptionY, layout.captionFont, HUD_MUTED_COLOR, 224, 22),
      this.makeLabel("", layout.goalsX, layout.brickGoalY, layout.goalFont, HUD_TEXT_COLOR, 224, 28),
      this.makeLabel("", layout.goalsX, layout.coreGoalY, layout.goalFont, HUD_TEXT_COLOR, 224, 28),
    ];
    // The controls hint sits below the brick field, without a text box, so it never covers play space.
    this.hudHintLabel = this.makeLabel(MVP_TEXT["sys.round.controlsHint"], 0, layout.hintY, layout.hintFont, HUD_MUTED_COLOR, layout.hintWidth, 24);
    this.hudTutorialSprite = this.makeOptionalAssetSprite("v05.ui.user.order-original.panel.compact", this.uiRoot, 0, -345, 620, 30, 0.9);
    this.tutorialHintLabel = this.makeLabel("", 0, -345, 18, UI_COLOR.warning, 620, 30);
    this.tutorialHintLabel.node.active = false;
    if (this.hudTutorialSprite) this.hudTutorialSprite.node.active = false;
    this.makeRoundIconButton("pause", layout.pauseX, layout.pauseY, layout.pauseSize, () => this.command({ type: "TOGGLE_PAUSE" }));
    this.updateHud(snapshot);
    this.lastHudUpdateTime = this.visualTime;
  }

  private setHudText(index: number, text: string): void {
    if (this.hudTextCache[index] === text) return;
    this.hudTextCache[index] = text;
    if (this.hudLabels[index]) this.hudLabels[index].string = text;
  }

  private updateHud(snapshot: SimulationSnapshot): void {
    if (this.hudLabels.length < 7) return;
    const layout = BATTLE_HUD_LAYOUT;
    const remainingMs = Math.max(0, Number.isFinite(snapshot.timeRemainingMs) ? snapshot.timeRemainingMs : 0);
    const totalSeconds = Math.ceil(remainingMs / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    const timeText = String(minutes).padStart(2, "0") + ":" + String(seconds).padStart(2, "0");
    const fireLeft = Math.max(0, Math.min(3, Math.floor(snapshot.fireLeft)));
    const lives = Array.from({ length: 3 }, (_, index) => index < fireLeft ? "●" : "○").join(" ");
    const bricksRemaining = Math.max(0, snapshot.bricksRemaining);
    const bricksTotal = Math.max(bricksRemaining, snapshot.bricksTotal ?? bricksRemaining);
    const coreTarget = Math.max(0, snapshot.coreHitTarget ?? 0);
    const coreHits = Math.min(coreTarget, Math.max(0, snapshot.coreHits ?? 0));
    const urgentTime = remainingMs <= layout.urgentSeconds * 1000;
    this.setHudText(0, MVP_TEXT["sys.hud.timeLeft"]);
    this.setHudText(1, timeText);
    this.setHudText(2, MVP_TEXT["sys.hud.livesLeft"]);
    this.setHudText(3, lives);
    this.setHudText(4, coreTarget > 0 ? MVP_TEXT["sys.hud.winEither"] : "清空全部砖块");
    this.setHudText(5, formatText(MVP_TEXT["sys.hud.brickGoal"], { remaining: bricksRemaining, total: bricksTotal }));
    this.setHudText(6, coreTarget > 0 ? formatText(MVP_TEXT["sys.hud.coreGoal"], { hits: coreHits, target: coreTarget }) : "");
    this.hudLabels[0].color = urgentTime ? HUD_DANGER_COLOR : HUD_MUTED_COLOR;
    this.hudLabels[1].color = urgentTime ? HUD_DANGER_COLOR : UI_COLOR.warning;
    this.hudLabels[2].color = fireLeft <= 1 ? HUD_DANGER_COLOR : HUD_MUTED_COLOR;
    this.hudLabels[3].color = fireLeft <= 1 ? HUD_DANGER_COLOR : HUD_TEXT_COLOR;
    this.hudLabels[5].color = bricksRemaining === 0 ? HUD_SUCCESS_COLOR : HUD_TEXT_COLOR;
    this.hudLabels[6].color = coreTarget > 0 && coreHits >= coreTarget ? HUD_SUCCESS_COLOR : HUD_TEXT_COLOR;
    this.hudLabels[6].node.active = coreTarget > 0;
    if (this.hudHintLabel) this.hudHintLabel.node.active = true;
  }
  private bossPhase(snapshot: SimulationSnapshot): number { return snapshot.bossPhase ?? 0; }
  private bossHp(snapshot: SimulationSnapshot): number { return snapshot.bossHp ?? 0; }
  private bossMaxHp(snapshot: SimulationSnapshot): number { return snapshot.bossMaxHp ?? 0; }

  private beginScreen(backgroundId = "v05.bg.shop", panelAlpha = 250, backgroundVeil = true, uiPack: "homepage-v3" | "order-original" = "homepage-v3"): void {
    this.setPaused(false);
    this.clearUI();
    this.mode = "screen";
    this.currentUiPack = uiPack;
    this.backgroundContainEnabled = false;
    this.currentBackgroundId = backgroundId;
    this.backgroundVeilEnabled = backgroundVeil;
    if (panelAlpha > 0) this.makePanel(this.uiRoot, 0, 0, 680, 1200, panelAlpha);
    this.drawBackground();
  }

  private clearUI(): void {
    this.uiRoot.removeAllChildren();
    this.resetFeedback();
    this.hudLabels = [];
    this.hudTextCache = [];
    this.renderSamples = [];
    this.frameSamples = [];
    this.lastRenderMs = 0;
    this.hudHintLabel = null;
    this.tutorialHintLabel = null;
    this.tutorialHintRemaining = 0;
    this.tutorialOrderActive = false;
    this.bossIntroLabels = [];
    this.choiceCountdown = null;
    this.activePointerId = null;
    this.sceneCarousel = null;
    this.sceneCards = [];
    this.sceneCardViews = [];
    this.sceneArrowViews = [];
    this.scenePrimaryLabel = null;
    this.sceneCarouselTargetX = null;
    this.shopNoticeMode = false;
    this.shopNoticeNode = null;
    this.shopNoticeRemaining = 0;
    this.resetPressedButtons();
    this.buttons.clear();
    this.mythicGlows = [];
    this.clearDynamicSprites();
  }

  private clearDynamicSprites(): void {
    for (const sprite of this.brickSprites.values()) {
      sprite.node.active = false;
      this.brickSpritePool.push(sprite);
    }
    for (const sprite of this.ballSprites.values()) sprite.node.removeFromParent();
    for (const sprite of this.ballAuraSprites.values()) sprite.node.removeFromParent();
    for (const sprite of this.dropSprites.values()) sprite.node.removeFromParent();
    for (const sprite of this.dropAuraSprites.values()) sprite.node.removeFromParent();
    this.brickSprites.clear();
    this.ballSprites.clear();
    this.ballAuraSprites.clear();
    this.dropSprites.clear();
    this.dropAuraSprites.clear();
    if (this.paddleSprite) this.paddleSprite.node.removeFromParent();
    this.paddleSprite = null;
    this.paddleShieldSprite.node.active = false;
    this.paddlePerfectSprite.node.active = false;
    this.overdriveSprite.node.active = false;
    this.hitSparkSprite.node.active = false;
    this.coreSprite = null;
    this.finisherTriggered = false;
  }

  private drawBackground(showBoss = false, bossPhase = 1): void {
    const g = this.graphics;
    g.clear();
    if (this.currentBackgroundId === "v05.bg.battle") {
      this.backgroundSprite.node.active = false;
      this.bossBackdropSprite.node.active = false;
      this.bossCoreSprite.node.active = false;
      this.bossShieldSprite.node.active = false;
      this.whitehotSprite.node.active = false;
      g.fillColor = colorFromHex(COMBAT_PALETTE.background);
      g.fillRect(-360, -640, 720, 1280);
      g.strokeColor = new Color(34, 52, 62, 13);
      g.lineWidth = 1;
      for (let x = -352; x <= 352; x += 32) { g.moveTo(x, -608); g.lineTo(x, 608); }
      for (let y = -608; y <= 608; y += 32) { g.moveTo(-352, y); g.lineTo(352, y); }
      g.stroke();
      g.fillColor = new Color(11, 26, 34, 220);
      g.fillRect(-360, 590, 720, 50); g.fillRect(-360, -640, 720, 50);
      g.fillRect(-360, -590, 22, 1180); g.fillRect(338, -590, 22, 1180);
      g.strokeColor = new Color(94, 242, 232, 70); g.lineWidth = 2;
      g.moveTo(-338, 590); g.lineTo(338, 590); g.moveTo(-338, -590); g.lineTo(338, -590); g.stroke();
      return;
    }
    const background = this.assets.getSprite(this.currentBackgroundId);
    if (this.backgroundSprite.spriteFrame !== background) this.backgroundSprite.spriteFrame = background;
    const backgroundActive = Boolean(background);
    if (this.backgroundSprite.node.active !== backgroundActive) this.backgroundSprite.node.active = backgroundActive;
    const phase = bossPhase >= 2 ? 2 : 1;
    const bossFrame = this.assets.getSprite("v05.boss.bell.phase" + phase);
    if (this.bossBackdropSprite.spriteFrame !== bossFrame) this.bossBackdropSprite.spriteFrame = bossFrame;
    const bossActive = backgroundActive && showBoss;
    if (this.bossBackdropSprite.node.active !== bossActive) this.bossBackdropSprite.node.active = bossActive;
    const coreFrame = this.assets.getSprite("v05.boss.core.phase" + phase);
    if (this.bossCoreSprite.spriteFrame !== coreFrame) this.bossCoreSprite.spriteFrame = coreFrame;
    const coreActive = bossActive && phase >= 2;
    if (this.bossCoreSprite.node.active !== coreActive) this.bossCoreSprite.node.active = coreActive;
    const shieldFrame = this.assets.getSprite("v05.boss.shield.phase" + phase);
    if (this.bossShieldSprite.spriteFrame !== shieldFrame) this.bossShieldSprite.spriteFrame = shieldFrame;
    const shieldActive = bossActive && phase === 1;
    if (this.bossShieldSprite.node.active !== shieldActive) this.bossShieldSprite.node.active = shieldActive;
    const whitehotActive = backgroundActive && this.overdriveActive;
    if (this.whitehotSprite.node.active !== whitehotActive) this.whitehotSprite.node.active = whitehotActive;
    if (background) {
      if (this.backgroundVeilEnabled) {
        g.fillColor = new Color(255, 251, 241, 58);
        g.fillRect(-360, -640, 720, 1280);
      }
      if (this.currentBackgroundId === "v05.bg.battle") this.drawBattleVignette();
      return;
    }
    g.fillColor = COLOR_BG;
    g.fillRect(-360, -640, 720, 1280);
    g.fillColor = COLOR_TOP;
    g.roundRect(-326, 445, 652, 150, 28); g.fill();
    g.fillColor = COLOR_BOTTOM;
    g.roundRect(-326, -625, 652, 110, 26); g.fill();
    g.strokeColor = new Color(225, 198, 158);
    g.lineWidth = 1.5;
    g.roundRect(-330, -590, 660, 1140, 24); g.stroke();
    g.strokeColor = new Color(236, 216, 184);
    g.lineWidth = 1;
    for (let i = 0; i < 7; i++) {
      const y = 420 - i * 150;
      g.moveTo(-330, y); g.lineTo(330, y); g.stroke();
    }
    // Furnace mouth: nested soot/copper arches and code-drawn flames give the playfield a world.
    g.fillColor = new Color(88, 55, 36, 28); g.roundRect(-284, -626, 568, 178, 62); g.fill();
    g.strokeColor = new Color(138, 85, 46, 95); g.lineWidth = 10;
    g.arc(0, -548, 238, 0, Math.PI, false); g.stroke();
    g.strokeColor = new Color(224, 139, 57, 90); g.lineWidth = 4;
    g.arc(0, -548, 215, 0, Math.PI, false); g.stroke();
    for (let i = 0; i < 5; i++) {
      const x = -144 + i * 72;
      const sway = Math.sin(this.visualTime * 2.1 + i * 1.7) * 7;
      const height = 32 + (i % 3) * 12;
      g.fillColor = new Color(235, 111 + i * 7, 39, 55);
      g.moveTo(x - 19, -604); g.lineTo(x - 8 + sway, -604 + height); g.lineTo(x + sway, -596 + height * 0.55);
      g.lineTo(x + 10 + sway, -604 + height); g.lineTo(x + 20, -604); g.close(); g.fill();
      g.fillColor = new Color(255, 213, 107, 110);
      g.moveTo(x - 7, -604); g.lineTo(x + sway, -590); g.lineTo(x + 8, -604); g.close(); g.fill();
    }
    // Header seal and corner rivets frame the paper menu without external art.
    g.strokeColor = new Color(180, 77, 43, 110); g.lineWidth = 2;
    g.roundRect(-60, 610, 120, 28, 6); g.stroke();
    for (const x of [-338, 338]) for (const y of [-586, 590]) {
      g.fillColor = new Color(151, 100, 58, 130); g.circle(x, y, 5); g.fill();
      g.fillColor = new Color(255, 231, 174, 180); g.circle(x - 1, y + 1, 1.8); g.fill();
    }
    const embers = [[-302, 410], [288, 390], [-270, -330], [305, -180], [-315, -80], [270, 80]];
    for (const [x, y] of embers) {
      g.fillColor = new Color(233, 181, 104); g.circle(x, y, 3); g.fill();
    }
  }

  private drawBattleVignette(): void {
    const g = this.graphics;
    g.fillColor = new Color(18, 14, 11, 52);
    g.fillRect(-360, -640, 720, 22); g.fillRect(-360, 618, 720, 22);
    g.fillRect(-360, -640, 22, 1280); g.fillRect(338, -640, 22, 1280);
    g.fillColor = new Color(18, 14, 11, 24);
    g.fillRect(-360, -618, 720, 12); g.fillRect(-360, 606, 720, 12);
    g.fillRect(-338, -640, 12, 1280); g.fillRect(326, -640, 12, 1280);
  }

  private resetFeedback(): void {
    for (const floater of this.floaters) floater.label.node.removeFromParent();
    this.floaters = [];
    for (const particle of this.particles) particle.active = false;
    this.trails.clear();
    this.brickFlashes.clear();
    this.paddleFlash = 0;
    this.paddleSealed = false;
    this.overdriveActive = false;
    this.lastBossPhase = 0;
    this.hitStopFrames = 0;
    this.hitStopRenderPending = false;
    this.lastHitStopAtMs = -Infinity;
    this.lastShakeAtMs = -Infinity;
    this.shakeTime = 0;
    this.shakeDuration = 0;
    this.shakeStrength = 0;
    this.graphicsNode.setPosition(0, 0, 0);
  }

  private emitParticles(x: number, y: number, count: number, color: Color, shard: boolean, speed: number): void {
    count = Math.ceil(count * this.effectScale());
    let active = 0;
    for (const particle of this.particles) if (particle.active) active++;
    count = Math.min(count, Math.max(0, this.feedbackPreset.particleCap - active));
    let emitted = 0;
    for (const particle of this.particles) {
      if (particle.active) continue;
      const angle = Math.random() * Math.PI * 2;
      const velocity = speed * (0.35 + Math.random() * 0.65);
      particle.active = true;
      particle.x = x; particle.y = y;
      particle.vx = Math.cos(angle) * velocity;
      particle.vy = Math.sin(angle) * velocity + speed * 0.18;
      particle.maxLife = 0.35 + Math.random() * 0.4;
      particle.life = particle.maxLife;
      particle.size = shard ? 3 + Math.random() * 5 : 1.8 + Math.random() * 3.2;
      particle.rotation = Math.random() * 360;
      particle.spin = (Math.random() - 0.5) * 520;
      particle.color = color;
      particle.shard = shard;
      if (++emitted >= count) break;
    }
  }

  private spawnFloater(text: string, x: number, y: number, color: Color, fontSize: number, drift = 58): void {
    if (this.floaters.length >= MAX_FLOATERS) {
      const oldest = this.floaters.shift();
      oldest?.label.node.removeFromParent();
    }
    const label = this.makeLabel(text, clamp01((x + 290) / 580) * 580 - 290, y, fontSize, color, 580, fontSize + 16);
    this.floaters.push({ label, life: 0.9, maxLife: 0.9, drift });
  }

  private addShake(duration: number, strength: number): void {
    if (!this.feedbackPreset.shakeEnabled) return;
    const now = Date.now();
    if (now - this.lastShakeAtMs < SHAKE_COOLDOWN_MS) return;
    this.lastShakeAtMs = now;
    duration = Math.min(this.feedbackPreset.maxShakeMs / 1000, Math.max(0, duration));
    strength = Math.min(this.feedbackPreset.maxShakePx, Math.max(0, strength));
    if (duration <= 0 || strength <= 0) return;
    if (duration >= this.shakeDuration) { this.shakeDuration = duration; this.shakeStrength = strength; }
    this.shakeTime = Math.max(this.shakeTime, duration);
  }

  private shakeOffsetX(): number {
    if (this.shakeTime <= 0 || this.shakeDuration <= 0) return 0;
    return Math.sin(this.shakeTime * 133) * this.shakeStrength * (this.shakeTime / this.shakeDuration);
  }

  private shakeOffsetY(): number {
    if (this.shakeTime <= 0 || this.shakeDuration <= 0) return 0;
    return Math.cos(this.shakeTime * 117) * this.shakeStrength * 0.65 * (this.shakeTime / this.shakeDuration);
  }

  private drawWareGlyph(orderId: string, x: number, y: number, size = 150): void {
    const sprite = this.makeAssetSprite(resolveOrderAssetId(orderId), this.uiRoot, x, y, size, size);
    if (sprite.spriteFrame) return;
    sprite.node.active = false;
    const blank = this.makeAssetSprite("v05.ware.blank", this.uiRoot, x, y, size, size);
    if (blank.spriteFrame) return;
    blank.node.active = false;
    const node = new Node("WareGlyphFallback");
    node.parent = this.uiRoot;
    node.addComponent(UITransform).contentSize = new Size(size, size);
    const g = node.addComponent(Graphics);
    const scale = size / 150;
    const X = (value: number) => x + value * scale;
    const Y = (value: number) => y + value * scale;
    const itemId = ["carry-lantern-ring", "carousel-lamp-rack", "bell-clapper", "qing-striker", "incense-burner", "buddhist-lamp-stand", "hoe", "sickle", "rake", "sluice-hook", "thread-scissors", "flower-scissors", "hand-mirror", "hairpin-ring", "double-happiness-mirror", "tea-lift", "kettle-hook", "cable-ring", "anchor-chain", "anchor-hook", "manual-light-hook", "light-rack", "shade-holder", "plowshare", "small-bronze-bell"]
      .find((candidate) => orderId === candidate || orderId.endsWith("-" + candidate)) ?? orderId;
    g.strokeColor = COLOR_ACCENT;
    g.fillColor = new Color(92, 60, 35);
    g.lineWidth = 6;
    if (itemId.includes("scissors")) {
      g.moveTo(X(-35), Y(35)); g.lineTo(X(30), Y(-35)); g.moveTo(X(35), Y(35)); g.lineTo(X(-30), Y(-35)); g.stroke();
      g.circle(X(-38), Y(38), 12 * scale); g.stroke(); g.circle(X(38), Y(38), 12 * scale); g.stroke();
    } else if (itemId.includes("mirror")) {
      g.circle(X(0), Y(-15), 42 * scale); g.stroke(); g.moveTo(X(0), Y(27)); g.lineTo(X(0), Y(55)); g.stroke();
    } else if (itemId.includes("hoe") || itemId.includes("rake") || itemId.includes("sickle") || itemId.includes("plowshare")) {
      g.moveTo(X(-45), Y(45)); g.lineTo(X(35), Y(-35)); g.stroke();
      g.moveTo(X(20), Y(-35)); g.lineTo(X(55), Y(-15)); g.lineTo(X(35), Y(15)); g.close(); g.fill(); g.stroke();
    } else if (itemId.includes("anchor")) {
      g.moveTo(X(0), Y(-50)); g.lineTo(X(0), Y(40)); g.moveTo(X(-30), Y(-15)); g.lineTo(X(30), Y(-15)); g.stroke();
      g.arc(X(0), Y(5), 38 * scale, 0, Math.PI, false); g.stroke();
    } else if (itemId.includes("chain") || itemId.includes("ring") || itemId.includes("hook") || itemId.includes("hairpin")) {
      g.circle(X(0), Y(-5), 34 * scale); g.stroke(); g.moveTo(X(0), Y(29)); g.lineTo(X(0), Y(55)); g.stroke();
    } else if (itemId.includes("bell") || itemId.includes("clapper") || itemId.includes("striker")) {
      g.arc(X(0), Y(-10), 42 * scale, 0, Math.PI, false); g.lineTo(X(-42 * scale), Y(25)); g.lineTo(X(42 * scale), Y(25)); g.close(); g.fill(); g.stroke();
      g.moveTo(X(0), Y(25)); g.lineTo(X(0), Y(50)); g.stroke();
    } else if (itemId.includes("lamp") || itemId.includes("burner") || itemId.includes("tea")) {
      g.moveTo(X(-40), Y(10)); g.lineTo(X(40), Y(10)); g.lineTo(X(25), Y(40)); g.lineTo(X(-25), Y(40)); g.close(); g.fill(); g.stroke();
      g.moveTo(X(0), Y(10)); g.lineTo(X(0), Y(-35)); g.stroke();
    } else if (itemId === "light-rack" || itemId === "carousel-lamp-rack") {
      g.moveTo(X(-50), Y(35)); g.lineTo(X(50), Y(35)); g.moveTo(X(-30), Y(35)); g.lineTo(X(-30), Y(-40)); g.moveTo(X(30), Y(35)); g.lineTo(X(30), Y(-40)); g.moveTo(X(-50), Y(-15)); g.lineTo(X(50), Y(-15)); g.stroke();
    } else {
      g.roundRect(X(-40), Y(-40), 80 * scale, 80 * scale, 10 * scale); g.stroke();
    }
  }

  private reserveButtonLabel(node: Node, width: number, leftInset: number, rightInset: number): void {
    const labelNode = node.getChildByName("ButtonLabel");
    const transform = labelNode?.getComponent(UITransform);
    if (!labelNode || !transform) return;
    transform.contentSize = new Size(Math.max(120, width - leftInset - rightInset), transform.contentSize.height);
    labelNode.setPosition((rightInset - leftInset) / 2, labelNode.position.y, 0);
  }

  private decorateOrderTicket(node: Node, rarity: DailyOrderView["rarity"], width: number, height: number, selected = false): void {
    const style = RARITY_STYLE[rarity];
    const decor = new Node("OrderTicketDecor");
    decor.parent = node;
    decor.addComponent(UITransform).contentSize = new Size(width, height);
    const g = decor.addComponent(Graphics);
    const left = -width / 2;
    g.fillColor = new Color(255, 255, 255, 26);
    g.roundRect(left + 8, -height / 2 + 8, 104, height - 16, 12); g.fill();
    g.strokeColor = withAlpha(style.color, 0.72); g.lineWidth = 2;
    for (let y = -height / 2 + 18; y < height / 2 - 18; y += 14) {
      g.moveTo(left + 122, y); g.lineTo(left + 122, y + 7); g.stroke();
    }
    g.fillColor = withAlpha(style.dark, 0.2);
    g.circle(left, 0, 7); g.fill();
    g.circle(width / 2, 0, 7); g.fill();
    if (selected) {
      g.strokeColor = withAlpha(COLOR_HOT, 0.35); g.lineWidth = 12;
      g.roundRect(-width / 2 + 2, -height / 2 + 2, width - 4, height - 4, 20); g.stroke();
      g.strokeColor = COLOR_RED; g.lineWidth = 5;
      g.roundRect(-width / 2 + 5, -height / 2 + 5, width - 10, height - 10, 18); g.stroke();
      g.fillColor = COLOR_RED; g.circle(left + 30, height / 2 - 28, 15); g.fill();
      g.strokeColor = new Color(255, 250, 239); g.lineWidth = 4;
      g.moveTo(left + 23, height / 2 - 28); g.lineTo(left + 29, height / 2 - 22); g.lineTo(left + 38, height / 2 - 35); g.stroke();
      const selectedPill = new Node("SelectedPill");
      selectedPill.parent = decor;
      selectedPill.setPosition(left + 92, height / 2 - 28, 0);
      selectedPill.addComponent(UITransform).contentSize = new Size(104, 30);
      const pill = selectedPill.addComponent(Graphics);
      pill.fillColor = COLOR_RED; pill.roundRect(-52, -15, 104, 30, 12); pill.fill();
      const selectedLabel = this.makeLabel("已选择", 0, 0, 15, new Color(255, 250, 239), 100, 24);
      selectedLabel.node.parent = selectedPill;
      selectedLabel.node.setPosition(0, 0, 0);
    }
    this.makeRarityBadge(decor, rarity, width / 2 - 78, 0, 64, true);
    if (rarity === "mythic") {
      const glowNode = new Node("MythicGlow");
      glowNode.parent = decor;
      glowNode.addComponent(UITransform).contentSize = new Size(width, height);
      const glowGraphics = glowNode.addComponent(Graphics);
      this.mythicGlows.push({ node: glowNode, graphics: glowGraphics, width, height, phase: this.mythicGlows.length * 0.17 });
      this.drawMythicGlow(glowGraphics, width, height, this.visualTime + this.mythicGlows.length * 0.17);
    }
    this.reserveButtonLabel(node, width, 132, 150);
  }

  private updateMythicGlows(): void {
    for (const glow of this.mythicGlows) this.drawMythicGlow(glow.graphics, glow.width, glow.height, this.visualTime + glow.phase);
  }

  private drawMythicGlow(g: Graphics, width: number, height: number, time: number): void {
    g.clear();
    for (let layer = 0; layer < 3; layer++) {
      const color = hsvToRgb(time * 0.12 + layer / 3, 0.72, 1);
      g.strokeColor = withAlpha(color, layer === 0 ? 0.18 : 0.88);
      g.lineWidth = layer === 0 ? 12 : layer === 1 ? 6 : 3;
      const inset = 2 + layer * 3;
      g.roundRect(-width / 2 + inset, -height / 2 + inset, width - inset * 2, height - inset * 2, 20); g.stroke();
    }
    for (let index = 0; index < 3; index++) {
      const progress = (time * 0.22 + index / 3) % 1;
      const x = -width / 2 + 24 + progress * (width - 48);
      const color = hsvToRgb(time * 0.2 + index * 0.21, 0.55, 1);
      g.fillColor = withAlpha(color, 0.95); g.circle(x, height / 2 + 2, 4); g.fill();
    }
  }

  private makeStarRating(parent: Node, count: number, total: number, x: number, y: number, size: number, color = COLOR_ACCENT): Node {
    const safeTotal = Math.max(1, total);
    const safeCount = Math.max(0, Math.min(safeTotal, count));
    const spacing = size * 1.12;
    const width = safeTotal * spacing;
    const node = new Node("StarRating:" + safeCount + "/" + safeTotal);
    node.parent = parent;
    node.setPosition(x, y, 0);
    node.addComponent(UITransform).contentSize = new Size(width, size + 8);
    const assetIds = Array.from({ length: safeTotal }, (_, index) => "v05.ui.badge.star.standard." + (index < safeCount ? "filled" : "empty"));
    if (assetIds.every((id) => Boolean(this.assets.getSprite(id)))) {
      for (let index = 0; index < safeTotal; index++) {
        const cx = -width / 2 + spacing / 2 + index * spacing;
        this.makeOptionalAssetSprite(assetIds[index], node, cx, 0, size, size);
      }
      return node;
    }
    const g = node.addComponent(Graphics);
    for (let index = 0; index < safeTotal; index++) {
      const cx = -width / 2 + spacing / 2 + index * spacing;
      const outer = size * 0.5;
      const inner = outer * 0.45;
      for (let point = 0; point < 10; point++) {
        const angle = -Math.PI / 2 + point * Math.PI / 5;
        const radius = point % 2 === 0 ? outer : inner;
        const px = cx + Math.cos(angle) * radius;
        const py = Math.sin(angle) * radius;
        if (point === 0) g.moveTo(px, py); else g.lineTo(px, py);
      }
      g.close();
      if (index < safeCount) {
        g.fillColor = color; g.fill();
        g.strokeColor = withAlpha(color, 0.95); g.lineWidth = 1.5; g.stroke();
      } else {
        g.strokeColor = withAlpha(color, 0.32); g.lineWidth = 2; g.stroke();
      }
    }
    return node;
  }

  private makeLabel(text: string, x: number, y: number, fontSize = 28, color = UI_COLOR.text, width = 650, height = fontSize + 18): Label {
    const label = createPixelLabel(this.uiRoot, text, x, y, {
      fontSize,
      color,
      width,
      height,
      overflow: height >= fontSize * 1.8 ? "wrap" : "shrink",
    });
    label.font = this.assets.getFont(fontSize >= 34 ? "font.title" : "font.body");
    return label;
  }

  private makeButton(text: string, x: number, y: number, width: number, height: number, onClick: () => void, accent = false, fontSize = 24, disabled = false, iconId?: string, backgroundId?: string, style: "button" | "card" | "compact" = "button", size?: ButtonSize, allowCompactHeight = false, visual?: { height?: number; offsetY?: number; shadow?: boolean }, layoutOverrides?: ButtonLayoutOverrides): Node {
    height = style === "card" ? Math.max(56, height) : style === "compact" ? Math.max(56, height) : allowCompactHeight ? height : Math.max(MIN_BUTTON_HEIGHT, height);
    const visualHeight = style === "card" && visual ? Math.max(40, Math.min(visual.height ?? height, height)) : height;
    const visualOffsetY = style === "card" && visual ? visual.offsetY ?? 0 : 0;
    const visualShadow = visual ? visual.shadow !== false : true;
    const node = new Node(style === "card" ? "PixelCardButton" : "PixelButton");
    node.parent = this.uiRoot;
    node.setPosition(new Vec3(x, y, 0));
    const ut = node.addComponent(UITransform);
    ut.contentSize = new Size(width, height);
    let host = node;
    if (visualHeight !== height || visualOffsetY !== 0) {
      host = new Node("ButtonVisual");
      host.parent = node;
      host.setPosition(0, visualOffsetY, 0);
      host.addComponent(UITransform).contentSize = new Size(width, visualHeight);
    }
    const g = host.addComponent(Graphics);
    const compactTone: CompactControlTone | undefined = style === "compact"
      ? (backgroundId?.startsWith("compact:") ? backgroundId.slice("compact:".length) as CompactControlTone : accent ? "accent" : "brown")
      : undefined;
    const resolvedBackground = style === "compact" ? "" : this.resolveUserUiAssetId(backgroundId ?? (accent ? "v05.ui.v3.button.primary" : "v05.ui.v3.button.secondary"));
    const sprite = style === "compact" ? null : this.makeAssetSprite(resolvedBackground, host, 0, 0, width, visualHeight);
    const layout = resolveButtonLayout(width, visualHeight, text, fontSize, Boolean(iconId), size, layoutOverrides);
    const iconSprite = iconId ? this.makeAssetSprite(iconId, host, layout.iconX, 0, layout.iconSize, layout.iconSize) : null;
    const labelNode = new Node("ButtonLabel");
    labelNode.parent = host;
    labelNode.addComponent(UITransform).contentSize = new Size(layout.labelWidth, visualHeight - 12);
    labelNode.setPosition(layout.labelX, 0, 0);
    const label = labelNode.addComponent(Label);
    label.string = text;
    label.fontSize = layout.fontSize;
    label.lineHeight = layout.fontSize + 6;
    label.color = disabled ? UI_COLOR.muted : UI_COLOR.text;
    label.horizontalAlign = iconId ? Label.HorizontalAlign.LEFT : Label.HorizontalAlign.CENTER;
    label.verticalAlign = Label.VerticalAlign.CENTER;
    label.overflow = Label.Overflow.SHRINK;
    label.font = this.assets.getFont("font.button");
    const button: PressableButton = { node, visual: host, backgroundId: resolvedBackground, sprite, icon: iconSprite, label, width, height, visualHeight, visualShadow, accent, disabled, pressed: false, pointerId: null, style, compactTone };
    this.buttons.set(node, button);
    this.paintButton(button);
    if (!disabled) {
      node.on(Input.EventType.TOUCH_START, (event: any) => {
        if (button.pointerId !== null) return;
        button.pointerId = event?.pointerId ?? 0;
        this.setButtonPressed(button, true);
      }, this);
      node.on(Input.EventType.TOUCH_END, (event: any) => {
        if (button.pointerId !== (event?.pointerId ?? 0)) return;
        const clicked = button.pressed;
        button.pointerId = null;
        this.setButtonPressed(button, false);
        if (clicked) onClick();
      }, this);
      node.on(Input.EventType.TOUCH_CANCEL, (event: any) => {
        if (button.pointerId === (event?.pointerId ?? 0)) button.pointerId = null;
        this.setButtonPressed(button, false);
      }, this);
    }
    return node;
  }

  private paintButton(button: PressableButton): void {
    const g = button.visual.getComponent(Graphics);
    if (!g) return;
    const { width, visualHeight, visualShadow, disabled, accent, pressed, sprite, icon, style, compactTone } = button;
    const stateId = this.buttonStateId(button.backgroundId, pressed, disabled);
    const stateFrame = this.assets.getSprite(stateId) ?? this.assets.getSprite(button.backgroundId);
    const useSprite = style === "button" && Boolean(stateFrame) && Boolean(this.assets.getUiSliceInsets(stateId) ?? this.assets.getUiSliceInsets(button.backgroundId));
    const paperBackedButton = style === "button" && (button.backgroundId.includes(".ticket.") || button.backgroundId.includes(".panel."));
    if (icon) {
      icon.color = disabled
        ? UI_COLOR.muted
        : style === "compact"
          ? compactTone === "paper" ? new Color(255, 255, 255, 255) : UI_COLOR.primaryText
          : style === "button" && useSprite
            ? paperBackedButton ? new Color(255, 255, 255, 255) : UI_COLOR.primaryText
            : new Color(255, 255, 255, 255);
    }
    if (sprite) {
      sprite.node.active = useSprite;
      if (useSprite) this.applySpriteState(sprite, stateFrame, 0, 0, width, visualHeight, 1);
    }
    g.clear();
    if (style === "compact") {
      drawCompactFrame(g, width, visualHeight, compactTone ?? (accent ? "accent" : "brown"), pressed);
    } else if (style === "card") {
      drawPixelCard(g, width, visualHeight, accent, disabled, visualShadow);
    } else if (!useSprite) {
      const tone: PixelTone = disabled ? "disabled" : accent ? "primary" : "secondary";
      drawPixelButton(g, width, visualHeight, { tone, pressed, disabled, selected: accent });
    }
    button.label.color = button.disabled
      ? button.style === "card" ? UI_COLOR.text : UI_COLOR.muted
      : button.style === "card"
        ? UI_COLOR.text
        : button.style === "compact"
          ? compactTone === "paper" ? UI_COLOR.text : UI_COLOR.primaryText
          : useSprite
            ? paperBackedButton ? UI_COLOR.text : UI_COLOR.primaryText
            : button.accent ? UI_COLOR.primaryText : UI_COLOR.text;
    button.label.node.setPosition(button.label.node.position.x, pressed ? -2 : 0, 0);
  }

  private buttonStateId(id: string, pressed: boolean, disabled: boolean): string {
    if (id.includes(".button.")) {
      if (disabled) return id + ".disabled";
      if (pressed) return id + ".pressed";
      return id;
    }
    return id;
  }

  private setButtonPressed(button: PressableButton, pressed: boolean): void {
    if (button.disabled || button.pressed === pressed) return;
    button.pressed = pressed;
    this.paintButton(button);
  }

  private resetPressedButtons(exceptPointerId?: number): void {
    for (const button of this.buttons.values()) {
      if (exceptPointerId !== undefined && button.pointerId === exceptPointerId) continue;
      button.pointerId = null;
      this.setButtonPressed(button, false);
    }
  }

  private command(command: ViewCommand): void {
    this.onCommand(command);
  }

  private onTouchStart(event: any): void {
    if (this.paused) return;
    if (this.activePointerId !== null) return;
    this.activePointerId = event.pointerId ?? 0;
    this.lastPointerX = this.toWorldX(event);
    if (this.mode === "scene-hub") {
      this.sceneSwipeStartX = this.lastPointerX;
      this.sceneSwipeDelta = 0;
      this.sceneCarouselTargetX = null;
    }
  }

  private onTouchMove(event: any): void {
    if (this.paused) return;
    const pointerId = event.pointerId ?? 0;
    const x = this.toWorldX(event);
    if (this.activePointerId === null) {
      this.activePointerId = pointerId;
      this.lastPointerX = x;
      return;
    }
    if (this.activePointerId !== pointerId) return;
    const deltaX = x - this.lastPointerX;
    this.lastPointerX = x;
    if (this.mode === "scene-hub") {
      this.sceneSwipeDelta += deltaX;
      if (this.sceneCarousel) this.sceneCarousel.setPosition(-this.sceneFocusIndex * this.sceneCardSpacing + this.sceneSwipeDelta, p02ScreenRect(P02_HOMEPAGE_LAYOUT.card).y, 0);
      return;
    }
    if (Math.abs(deltaX) > 0.01) this.onCommand({ type: "MOVE_PADDLE_BY", deltaX: deltaX * 1.15 });
  }

  private onTouchEnd(event: any): void {
    if (this.paused) return;
    const pointerId = event.pointerId ?? 0;
    if (this.activePointerId === pointerId) this.activePointerId = null;
    this.resetPressedButtons(pointerId);
    if (this.mode === "scene-hub") {
      if (Math.abs(this.sceneSwipeDelta) > 60) this.focusScene(this.sceneSwipeDelta < 0 ? 1 : -1);
      else if (Math.abs(this.sceneSwipeDelta) < 12) {
        const x = this.toWorldX(event);
        const y = this.toWorldY(event);
        // 翻页箭头由箭头节点自己的 TOUCH_END 驱动；这里只负责避让与卡片点击。
        const arrowDirection = p02ArrowHit(x, y);
        const card = this.sceneCardViews[this.sceneFocusIndex];
        if (arrowDirection === 0 && card?.unlocked && p02CardHit(x, y)) {
          this.command({ type: "OPEN_SCENE_ORDERS", sceneId: card.id });
        }
      }
      this.sceneSwipeDelta = 0;
      return;
    }
    if (this.mode === "round") this.onCommand({ type: "LAUNCH_BALL" });
  }

  private onTouchCancel(event: any): void {
    if (this.paused) return;
    const pointerId = event.pointerId ?? 0;
    if (this.activePointerId === pointerId) this.activePointerId = null;
    if (this.mode === "scene-hub") {
      this.sceneSwipeDelta = 0;
      this.updateSceneCarousel(false);
    }
    this.resetPressedButtons(pointerId);
  }

  /** getLocation() 是物理像素；命中判定必须使用和 getVisibleSize() 同一坐标系的 UI 坐标。 */
  private touchUiLocation(event: any): { x: number; y: number } {
    const location = typeof event?.getUILocation === "function" ? event.getUILocation() : event?.getLocation?.();
    return { x: Number(location?.x) || 0, y: Number(location?.y) || 0 };
  }

  private toWorldX(event: any): number {
    const location = this.touchUiLocation(event);
    const visible = view.getVisibleSize();
    const scale = Math.min(visible.width / 720, visible.height / 1280);
    const x = (location.x - visible.width / 2) / scale;
    return Number.isFinite(x) ? x : 0;
  }

  private toWorldY(event: any): number {
    const location = this.touchUiLocation(event);
    const visible = view.getVisibleSize();
    const scale = Math.min(visible.width / 720, visible.height / 1280);
    const y = (location.y - visible.height / 2) / scale;
    return Number.isFinite(y) ? y : 0;
  }
}
