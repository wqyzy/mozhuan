import {
  Color,
  Graphics,
  Input,
  input,
  Label,
  MaskComponent,
  Node,
  Rect,
  Size,
  Sprite,
  SpriteFrame,
  UITransform,
  Vec3,
  view,
  view as ccView,
} from "cc";
import { BASE_PADDLE_WIDTH, PADDLE_HEIGHT, V05_GRID_LAYOUT, getComboStatus, getCoreVisualState, getHeatStatus, type BrickType, type DropType, type GameEvent, type SimulationSnapshot } from "../core/simulation";
import type { CampaignProgress } from "../core/save";
import { COMBO_SCORE_CAP, getOrderById, getSceneOrderById, getSceneOrderRerollCost, type FurnaceToolDefinition, type ModifierCardDefinition, type OrderDefinition, type QualityResult } from "../core/model";
import { formatText, MVP_TEXT } from "../data/text";
import { chestQualityRank, getChestItem } from "../data/chests";
import { COMBAT_BALL_VISUAL_RADIUS, COMBAT_FEEDBACK_PRESETS, COMBAT_PALETTE, combatUsesHitStop, combatUsesShake, type CombatFeedbackPreset } from "../data/combat-visuals";
import type { ViewCommand } from "./ViewCommand";
import { BATTLE_HUD_LAYOUT, BATTLE_STATUS_LAYOUT } from "../data/combat-hud-layout";
import { AssetCatalog } from "./AssetCatalog";
import { COMPONENT_SPEC, DISPLAY_SIZE_SPEC, type ButtonSize } from "./theme/components";
import { SEMANTIC_COLOR, V3_SEMANTIC_COLOR } from "./theme/semantic";
import { PIXEL_FONT, PIXEL_SPACE, TITLE_FLAME_RECIPE } from "./theme/tokens";
import {
  createPixelLabel,
  drawCompactFrame,
  drawPixelBall,
  drawPixelButton,
  drawPixelCard,
  drawCoreCrackOverlay,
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
  type: "multi" | "slow" | "shield" | "wide" | "time";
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
  /** 当前挡板外观：装备宝箱挡板或套装皮肤都会改这一项，同一时刻只有一个。 */
  paddleLook?: string;
  items: SceneInventoryEntryView[];
}

export interface ChestRewardView {
  itemId: string;
  name: string;
  rarity: DailyOrderView["rarity"];
  slot: "ball" | "paddle";
  description: string;
  duplicate: boolean;
  fragmentValue: number;
}

interface CodexRarityGlowEffect {
  graphics: Graphics;
  rarity: DailyOrderView["rarity"];
  kind: "cell" | "detail" | "slot";
  seed: number;
  selected?: boolean;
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
  /** 2026-12-18：重玩史诗/神话高分订单额外获得的碎片数。 */
  replayFragments?: number;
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
// 2026-12-18：四类砖块改用新重构的贴图素材（普通橙砖 / 火眼红砖 / 重型石砖 / 回弹青砖）。
const BRICK_SKIN_ASSETS: Readonly<Record<BrickType, string>> = {
  normal: "v05.brick.skin.normal",
  heavy: "v05.brick.skin.heavy",
  rule: "v05.brick.skin.eye",
  eye: "v05.brick.skin.eye",
  rebound: "v05.brick.skin.rebound",
  shield: "v05.brick.skin.heavy",
  core: "v05.brick.skin.eye",
};
const B17_BALL_ASSETS: Readonly<Record<string, string>> = {
  // 2026-12-17：原有 7 款宝箱球皮（全部保留）。
  "ball-clean-stone": "v05.ball.bluestone",
  "ball-warm-copper": "v05.ball.ember",
  "ball-liquid-gold": "v05.ball.gold",
  "ball-starfire": "v05.ball.starfire",
  "ball-echo": "v05.ball.echo",
  "ball-undying": "v05.ball.undying",
  "ball-prism": "v05.ball.prism",
  // 2026-12-18：追加 10 款新皮肤余火球（独立 5 档 + 套装 5 档）。
  "ball-rough-stone": "v05.ball.skin.rough-stone",
  "ball-bronze-jade": "v05.ball.skin.bronze-jade",
  "ball-cinnabar-cloud": "v05.ball.skin.cinnabar-cloud",
  "ball-iron-starfire": "v05.ball.skin.iron-starfire",
  "ball-chaos-taiji": "v05.ball.skin.chaos-taiji",
  "ball-bamboo-dust": "v05.ball.skin.bamboo-dust",
  "ball-copper-furnace": "v05.ball.skin.copper-furnace",
  "ball-sea-cloud": "v05.ball.skin.sea-cloud",
  "ball-qilin-flame": "v05.ball.skin.qilin-flame",
  "ball-azure-dragon": "v05.ball.skin.azure-dragon",
};
// 2026-12-17：7 个宝箱余火球统一重画为圆形球（球体占 128 画布约 86%），绘制尺寸统一按核心球约 20 世界像素换算。
const BALL_SKIN_DRAW_SIZE: Readonly<Record<string, number>> = {
  "ball-clean-stone": 24,
  "ball-warm-copper": 24,
  "ball-liquid-gold": 24,
  "ball-starfire": 24,
  "ball-echo": 24,
  "ball-undying": 24,
  "ball-prism": 24,
  "ball-rough-stone": 24,
  "ball-bronze-jade": 24,
  "ball-cinnabar-cloud": 24,
  "ball-iron-starfire": 24,
  "ball-chaos-taiji": 24,
  "ball-bamboo-dust": 24,
  "ball-copper-furnace": 24,
  "ball-sea-cloud": 24,
  "ball-qilin-flame": 24,
  "ball-azure-dragon": 24,
};
// 2026-12-17：每颗圆球皮肤配套的炫光拖尾参数（与候选素材 effects-spec.json 同源），
// 颜色与形态按皮肤区分：细流光 / 短尾 / 流光带 / 星火彗尾 / 回响波纹 / 火焰金屑 / 五彩流光。
type NewBallTrailStyle = "stone-mist" | "jade-ribbon" | "cloud-ribbon" | "thunder" | "taiji-ink" | "bamboo-leaf" | "furnace-flame" | "sea-wave" | "qilin-fire" | "dragon-gold";
interface BallSkinEffect {
  glowColor: Color;
  trailOuter: Color;
  trailInner: Color;
  sparkColor: Color;
  shape: "wisp" | "tail" | "ribbon" | "comet" | "ripple" | "flame" | "rainbow";
  length: number;
  sparks: number;
  glowStrength: number;
  /** 2026-12-18：10 款新皮肤专属的光晕与拖尾形态（按《新球光晕与拖尾效果》参考图复刻）。 */
  style?: NewBallTrailStyle;
  /** 拖尾副色：岩屑/墨色/水波暗部/黑烟等。 */
  secondary?: Color;
}
const BALL_SKIN_EFFECTS: Readonly<Record<string, BallSkinEffect>> = {
  "ball-clean-stone": { glowColor: new Color(143, 216, 196), trailOuter: new Color(79, 158, 144), trailInner: new Color(216, 255, 240), sparkColor: new Color(240, 160, 90), shape: "wisp", length: 6, sparks: 1, glowStrength: 0.18 },
  "ball-warm-copper": { glowColor: new Color(255, 176, 90), trailOuter: new Color(196, 112, 50), trailInner: new Color(255, 226, 160), sparkColor: new Color(255, 210, 122), shape: "tail", length: 9, sparks: 2, glowStrength: 0.28 },
  "ball-liquid-gold": { glowColor: new Color(255, 215, 106), trailOuter: new Color(215, 154, 44), trailInner: new Color(255, 243, 196), sparkColor: new Color(255, 227, 138), shape: "ribbon", length: 12, sparks: 3, glowStrength: 0.38 },
  "ball-starfire": { glowColor: new Color(255, 179, 71), trailOuter: new Color(217, 90, 28), trailInner: new Color(255, 232, 168), sparkColor: new Color(255, 241, 194), shape: "comet", length: 14, sparks: 5, glowStrength: 0.46 },
  "ball-echo": { glowColor: new Color(255, 143, 160), trailOuter: new Color(168, 60, 98), trailInner: new Color(255, 216, 214), sparkColor: new Color(255, 192, 180), shape: "ripple", length: 11, sparks: 3, glowStrength: 0.40 },
  "ball-undying": { glowColor: new Color(255, 224, 138), trailOuter: new Color(217, 138, 36), trailInner: new Color(255, 246, 210), sparkColor: new Color(255, 217, 120), shape: "flame", length: 16, sparks: 7, glowStrength: 0.55 },
  // 2026-12-17：五彩斑斓流光球，自带旋转彩环与彩虹拖尾。
  "ball-prism": { glowColor: new Color(255, 214, 240), trailOuter: new Color(255, 128, 214), trailInner: new Color(255, 255, 255), sparkColor: new Color(255, 244, 180), shape: "rainbow", length: 16, sparks: 6, glowStrength: 0.52 },
  // 2026-12-18：10 款新皮肤光晕与拖尾（参考图：岩雾、玉带、祥云、紫雷、水墨太极、竹叶、炉火、海浪、麒麟炎、金龙）。
  "ball-rough-stone": { glowColor: new Color(150, 200, 170), trailOuter: new Color(120, 150, 138), trailInner: new Color(215, 232, 222), sparkColor: new Color(186, 214, 198), shape: "wisp", length: 22, sparks: 4, glowStrength: 0.30, style: "stone-mist", secondary: new Color(72, 92, 84) },
  "ball-bronze-jade": { glowColor: new Color(230, 214, 140), trailOuter: new Color(150, 190, 120), trailInner: new Color(250, 240, 190), sparkColor: new Color(255, 224, 140), shape: "ribbon", length: 26, sparks: 5, glowStrength: 0.42, style: "jade-ribbon", secondary: new Color(255, 206, 110) },
  "ball-cinnabar-cloud": { glowColor: new Color(255, 140, 84), trailOuter: new Color(214, 86, 44), trailInner: new Color(255, 214, 150), sparkColor: new Color(255, 196, 96), shape: "flame", length: 27, sparks: 6, glowStrength: 0.50, style: "cloud-ribbon", secondary: new Color(255, 236, 190) },
  "ball-iron-starfire": { glowColor: new Color(176, 120, 255), trailOuter: new Color(122, 72, 214), trailInner: new Color(226, 206, 255), sparkColor: new Color(255, 214, 150), shape: "comet", length: 26, sparks: 7, glowStrength: 0.56, style: "thunder", secondary: new Color(70, 60, 80) },
  "ball-chaos-taiji": { glowColor: new Color(236, 232, 220), trailOuter: new Color(58, 58, 66), trailInner: new Color(246, 244, 236), sparkColor: new Color(255, 222, 150), shape: "ribbon", length: 30, sparks: 6, glowStrength: 0.48, style: "taiji-ink", secondary: new Color(210, 205, 195) },
  "ball-bamboo-dust": { glowColor: new Color(150, 220, 130), trailOuter: new Color(96, 168, 92), trailInner: new Color(228, 248, 210), sparkColor: new Color(188, 228, 150), shape: "ribbon", length: 26, sparks: 6, glowStrength: 0.42, style: "bamboo-leaf", secondary: new Color(64, 132, 70) },
  "ball-copper-furnace": { glowColor: new Color(255, 150, 84), trailOuter: new Color(216, 72, 32), trailInner: new Color(255, 224, 160), sparkColor: new Color(255, 206, 120), shape: "flame", length: 25, sparks: 7, glowStrength: 0.55, style: "furnace-flame", secondary: new Color(255, 240, 200) },
  "ball-sea-cloud": { glowColor: new Color(120, 214, 255), trailOuter: new Color(44, 140, 214), trailInner: new Color(224, 246, 255), sparkColor: new Color(190, 236, 255), shape: "ribbon", length: 28, sparks: 7, glowStrength: 0.50, style: "sea-wave", secondary: new Color(30, 90, 160) },
  "ball-qilin-flame": { glowColor: new Color(255, 160, 76), trailOuter: new Color(190, 48, 24), trailInner: new Color(255, 220, 150), sparkColor: new Color(255, 236, 170), shape: "comet", length: 28, sparks: 8, glowStrength: 0.60, style: "qilin-fire", secondary: new Color(58, 40, 38) },
  "ball-azure-dragon": { glowColor: new Color(255, 214, 110), trailOuter: new Color(214, 150, 44), trailInner: new Color(255, 244, 200), sparkColor: new Color(255, 236, 160), shape: "ribbon", length: 30, sparks: 7, glowStrength: 0.58, style: "dragon-gold", secondary: new Color(255, 190, 80) },
};
const B18_PADDLE_ASSETS: Readonly<Record<string, string>> = {
  "paddle-old-wood": "v05.paddle.wooden-tongs",
  // 2026-12-17：宝箱「余火纹挡板」使用独立图标，不再与套装奖励「余火纹」共用。
  "paddle-ember-pattern": "v05.paddle.chest-ember",
  "paddle-hear-fire": "v05.paddle.fire-listener",
  "paddle-prism": "v05.paddle.prism",
  "paddle-echo": "v05.paddle.echo",
};
// 2026-12-16：宝箱/装备列表每件球与挡板使用各自独立图标，不再共用同一张“余火球/火钳”占位图。
const INVENTORY_BALL_ICONS: Readonly<Record<string, string>> = {
  "ball-clean-stone": "v05.ball.bluestone",
  "ball-warm-copper": "v05.ball.ember",
  "ball-liquid-gold": "v05.ball.gold",
  "ball-starfire": "v05.ball.starfire",
  "ball-echo": "v05.ball.echo",
  "ball-undying": "v05.ball.undying",
  "ball-prism": "v05.ball.prism",
  "ball-rough-stone": "v05.ball.skin.rough-stone",
  "ball-bronze-jade": "v05.ball.skin.bronze-jade",
  "ball-cinnabar-cloud": "v05.ball.skin.cinnabar-cloud",
  "ball-iron-starfire": "v05.ball.skin.iron-starfire",
  "ball-chaos-taiji": "v05.ball.skin.chaos-taiji",
  "ball-bamboo-dust": "v05.ball.skin.bamboo-dust",
  "ball-copper-furnace": "v05.ball.skin.copper-furnace",
  "ball-sea-cloud": "v05.ball.skin.sea-cloud",
  "ball-qilin-flame": "v05.ball.skin.qilin-flame",
  "ball-azure-dragon": "v05.ball.skin.azure-dragon",
};
const INVENTORY_PADDLE_ICONS: Readonly<Record<string, string>> = {
  "paddle-old-wood": "v05.paddle.wooden-tongs",
  // 2026-12-17：宝箱余火纹挡板独立图标；套装余火纹仍用 v05.paddle.skin.ember-rune。
  "paddle-ember-pattern": "v05.paddle.chest-ember",
  "paddle-hear-fire": "v05.paddle.fire-listener",
  "paddle-iron": "v05.paddle.ember-rune",
  "paddle-heart": "v05.paddle.skin.undying-heart",
  "paddle-prism": "v05.paddle.prism",
  "paddle-echo": "v05.paddle.echo",
  "paddle-rough-stone": "v05.paddle.skin.rough-stone",
  "paddle-bronze-beast": "v05.paddle.skin.bronze-beast",
  "paddle-vermilion-cloud": "v05.paddle.skin.vermilion-cloud",
  "paddle-iron-thunder": "v05.paddle.skin.iron-thunder",
  "paddle-taiji-heaven": "v05.paddle.skin.taiji-heaven",
  "paddle-bamboo-dust": "v05.paddle.skin.bamboo-dust",
  "paddle-copper-furnace": "v05.paddle.skin.copper-furnace",
  "paddle-sea-cloud": "v05.paddle.skin.sea-cloud",
  "paddle-qilin-flame": "v05.paddle.skin.qilin-flame",
  "paddle-azure-dragon": "v05.paddle.skin.azure-dragon",
};
// 装备的挡板道具直接决定战斗外观：能对应到 A03 皮肤帧的用专属皮肤帧，其余在 A02 待机帧上着色区分。
// 2026-12-17：宝箱「余火纹挡板」使用 A03 frame 05，不再复用套装余火纹的 frame 00。
const PADDLE_ITEM_SKIN_FRAME: Readonly<Record<string, number>> = {
  "paddle-ember-pattern": 5,
  "paddle-hear-fire": 3,
  "paddle-iron": 4,
  "paddle-heart": 2,
  "paddle-prism": 6,
  "paddle-echo": 7,
};
// 2026-12-17 用户要求：套装奖励与宝箱挡板的皮肤由玩家自己挑选，不再让宝箱装备悄悄覆盖套装外观。
// 10 种视觉外观：默认、余火纹、流金、不熄炉心、旧木、余火纹挡板（宝箱独立款）、听火、玄铁、五彩流光、回响。
const PADDLE_LOOK_FRAME: Readonly<Record<string, number>> = {
  "ember-pattern": 0,
  "liquid-gold": 1,
  "undying-heart": 2,
  "paddle-hear-fire": 3,
  "paddle-iron": 4,
  "paddle-ember-pattern": 5,
  "paddle-prism": 6,
  "paddle-echo": 7,
};
// 2026-12-18：追加 10 款新皮肤挡板（A12 独立 10 帧），旧 A03 8 帧全部保留。
const PADDLE_SKIN_FRAME: Readonly<Record<string, number>> = {
  "paddle-rough-stone": 0,
  "paddle-bronze-beast": 1,
  "paddle-vermilion-cloud": 2,
  "paddle-iron-thunder": 3,
  "paddle-taiji-heaven": 4,
  "paddle-bamboo-dust": 5,
  "paddle-copper-furnace": 6,
  "paddle-sea-cloud": 7,
  "paddle-qilin-flame": 8,
  "paddle-azure-dragon": 9,
};
const PADDLE_LOOK_TIER: Readonly<Record<string, number>> = {
  "default": 0,
  "paddle-old-wood": 1,
  "ember-pattern": 2,
  "paddle-ember-pattern": 2,
  "liquid-gold": 3,
  "paddle-hear-fire": 3,
  "paddle-iron": 4,
  "undying-heart": 5,
  // 五彩流光与回响挡板使用独立的专属流光效果，不叠加通用品级光效。
  "paddle-prism": 0,
  "paddle-echo": 0,
  // 新皮肤：按普通/精良/稀有/史诗/神话分档，仅保留轻量品级火星。
  "paddle-rough-stone": 1,
  "paddle-bronze-beast": 2,
  "paddle-vermilion-cloud": 3,
  "paddle-iron-thunder": 4,
  "paddle-taiji-heaven": 5,
  "paddle-bamboo-dust": 1,
  "paddle-copper-furnace": 2,
  "paddle-sea-cloud": 3,
  "paddle-qilin-flame": 4,
  "paddle-azure-dragon": 5,
};
const PADDLE_LOOK_OPTIONS: ReadonlyArray<{ id: string; label: string; source: string }> = [
  { id: "default", label: "默认", source: "初始默认外观" },
  { id: "ember-pattern", label: "余火纹", source: "上元灯器套装奖励" },
  { id: "liquid-gold", label: "流金", source: "流金器坯套装奖励" },
  { id: "undying-heart", label: "不熄炉心", source: "不熄炉心套装 / 炉心挡板" },
  { id: "paddle-old-wood", label: "旧木", source: "宝箱 · 旧木挡板" },
  { id: "paddle-ember-pattern", label: "余火纹挡板", source: "宝箱 · 余火纹挡板" },
  { id: "paddle-hear-fire", label: "听火", source: "宝箱 · 听火挡板" },
  { id: "paddle-iron", label: "玄铁", source: "宝箱 · 玄铁挡板" },
  { id: "paddle-prism", label: "五彩流光", source: "宝箱 · 五彩流光挡板" },
  { id: "paddle-echo", label: "回响", source: "宝箱 · 回响挡板" },
  { id: "paddle-rough-stone", label: "粗木简石", source: "宝箱 · 粗木简石挡板（普通）" },
  { id: "paddle-bronze-beast", label: "青铜兽纹", source: "宝箱 · 青铜兽纹挡板（精良）" },
  { id: "paddle-vermilion-cloud", label: "瑞云朱漆", source: "宝箱 · 瑞云朱漆挡板（稀有）" },
  { id: "paddle-iron-thunder", label: "玄铁天雷", source: "宝箱 · 玄铁天雷挡板（史诗）" },
  { id: "paddle-taiji-heaven", label: "太极乾坤", source: "宝箱 · 太极乾坤挡板（神话）" },
  { id: "paddle-bamboo-dust", label: "竹韵凡尘", source: "宝箱 · 竹韵凡尘挡板（普通套装）" },
  { id: "paddle-copper-furnace", label: "红铜炉火", source: "宝箱 · 红铜炉火挡板（精良套装）" },
  { id: "paddle-sea-cloud", label: "沧海流云", source: "宝箱 · 沧海流云挡板（稀有套装）" },
  { id: "paddle-qilin-flame", label: "麒麟瑞炎", source: "宝箱 · 麒麟瑞炎挡板（史诗套装）" },
  { id: "paddle-azure-dragon", label: "苍龙乾坤", source: "宝箱 · 苍龙乾坤挡板（神话套装）" },
];
// 2026-12-17 用户要求：套装奖励页只放套装皮肤（默认 + 上元灯器 / 流金器坯 / 不熄炉心三套），
// 宝箱挡板皮肤只在宝箱装备页出现，两边不互相掺和，但共用同一份“当前挡板外观”。
const SET_PADDLE_LOOK_OPTIONS: ReadonlyArray<{ id: string; label: string; source: string }> = PADDLE_LOOK_OPTIONS.filter(
  (option) => option.id === "default" || option.id === "ember-pattern" || option.id === "liquid-gold" || option.id === "undying-heart",
);
const SHOP_TOOL_SCROLL = {
  viewport: { x: 0, y: 38, width: 580, height: 596 },
  rowWidth: 532,
  rowHeight: 94,
  rowGap: 12,
} as const;
const B18_SKIN_ASSETS: Readonly<Record<string, string>> = {
  ember: "v05.paddle.skin.ember-rune",
  gold: "v05.paddle.skin.gold",
  heart: "v05.paddle.skin.undying-heart",
};
const A03_SKIN_INDEX: Readonly<Record<string, number>> = { "ember-pattern": 0, "liquid-gold": 1, "undying-heart": 2 };
const B11_DROP_ASSETS: Readonly<Record<DropType, string>> = {
  multi: "v05.drop.multi",
  slow: "v05.drop.slow",
  shield: "v05.drop.shield",
  wide: "v05.drop.wide",
  time: "v05.ui.icon.calendar",
};
const DROP_STYLE: Record<DropType, { color: Color; textId: string }> = {
  multi: { color: new Color(20, 190, 170), textId: "drop.multi.name" },
  slow: { color: new Color(45, 130, 245), textId: "drop.slow.name" },
  shield: { color: new Color(165, 80, 235), textId: "drop.shield.name" },
  wide: { color: new Color(55, 185, 80), textId: "drop.wide.name" },
  time: { color: new Color(232, 168, 36), textId: "drop.time.name" },
};
const MAX_PARTICLES = COMBAT_FEEDBACK_PRESETS.comfort.particleCap;
const MAX_FLOATERS = 10;
const MAX_TRAIL_SEGMENTS = COMBAT_FEEDBACK_PRESETS.comfort.trailNodes;
const MIN_BUTTON_HEIGHT = COMPONENT_SPEC.button.minHeight;
const P02_HOMEPAGE_LAYOUT = {
  title: { x: 21, y: 29, width: 128, height: 34 },
  coins: { x: 163, y: 33, width: 84, height: 24 },
  fragments: { x: 255, y: 33, width: 84, height: 24 },
  // 2026-12-18 用户要求：底部四个按钮（炉具/宝箱/图鉴/设置）排成一行，重玩场景字号与它们一致（24）。
  card: { x: 21, y: 100, width: 318, height: 349 },
  arrowLeft: { x: 19, y: 208, width: 44, height: 44 },
  arrowRight: { x: 297, y: 208, width: 44, height: 44 },
  // 2026-12-18 用户反馈：主按钮与底部四按钮都再往下挪一些，贴近屏幕底部。
  primary: { x: 45, y: 472, width: 270, height: 48 },
  shortcuts: { x: 21, y: 546, width: 75, height: 48, stepX: 81, count: 4 },
  backgroundCrop: { x: 90, y: 160, width: 360, height: 640 },
} as const;
const CHOICE_CARD_COLUMNS: ButtonLayoutOverrides = { iconX: -222, labelLeftX: -176, iconSize: 48, gap: 22, paddingX: 20, fontSize: PIXEL_FONT.body };
// 2026-12-17 用户要求：手指在屏幕上移动 1 格，挡板实际移动 1.2 格，方便快速拖到屏幕边缘。
const PADDLE_TOUCH_SENSITIVITY = 1.2;
// 2026-12-17 用户要求：手机触控时挡板也要有电脑上那种横向移动的微倾斜，所有外观统一生效并平滑过渡。
const PADDLE_TILT_MAX_DEGREES = 5;
const PADDLE_TILT_PER_PIXEL = 0.6;
const PADDLE_TILT_SMOOTHING = 0.32;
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
  // 2026-12-17 用户要求：删掉无效的“交货规则”文字框，把留白还给委托框与订单信息框，并重新分层排版。
  commission: { x: 21, y: 88, width: 318, height: 248 },
  info: { x: 21, y: 352, width: 318, height: 136 },
  primary: { x: 45, y: 520, width: 270, height: 48 },
} as const;
// 用户要求：订单框下面直接是“开炉”，下面再放一个炉具选择大框；不选就是直接开炉，
// 选了炉具就在开炉按钮上显示。开炉按钮、订单框、炉具框三者同宽对齐。
// 2026-12-16：8 件炉具全部适配进 3×3 格子（首格“不带炉具”），下方固定一块得失说明区，
// 不再用“翻页”按钮遮住炉具文字。
const P08_TOOL_SELECT_LAYOUT = {
  back: { x: 21, y: 30, width: 48, height: 48 },
  plaque: { x: 73, y: 34, width: 266, height: 40 },
  summary: { x: 21, y: 94, width: 318, height: 56 },
  primary: { x: 21, y: 158, width: 318, height: 48 },
  box: { x: 21, y: 216, width: 318, height: 404 },
  boxTitleY: 164,
  grid: { x: 31, y: 256, columns: 3, rows: 3, cellWidth: 94, cellHeight: 78, gapX: 8, gapY: 8 },
  detail: { x: 31, y: 516, width: 298, height: 92 },
  cellIconY: 22,
  cellLabelY: -40,
} as const;
const P08_EMPTY_LAYOUT = {
  empty: { x: 21, y: 210, width: 318, height: 210 },
  primary: { x: 45, y: 445, width: 270, height: 48 },
  // 空态次要动作是“返回接单页”，与开炉同尺寸、居中堆叠。
  shop: { x: 45, y: 505, width: 270, height: 48 },
} as const;
const P17_CODEX_LAYOUT = {
  back: { x: 21, y: 30, width: 48, height: 48 },
  plaque: { x: 80, y: 34, width: 259, height: 40 },
  summary: { x: 21, y: 80, width: 318, height: 32 },
  tabs: { x: 21, y: 116, width: 318, height: 32 },
  grid: { x: 32, y: 150, cell: 56, gap: 4, columns: 5, rows: 5 },
  detail: { x: 21, y: 458, width: 318, height: 170 },
  // 2026-12-16：三行套装奖励放大行高，和下方外观框彻底分开，不再压字或互相重叠。
  sets: { x: 21, y: 156, width: 318, height: 88, stepY: 94, count: 3 },
  // 2026-12-17：外观框加高到 184，容纳“当前外观 + 预览 + 来源 + 可选外观按钮”四层。
  appearance: { x: 21, y: 438, width: 318, height: 184 },
} as const;
// 2026-12-16：结算页改为整块内容框垂直分层，分享按钮与状态文字不再压住大框边线。
const P16_SETTLEMENT_LAYOUT = {
  panel: { x: 0, y: 90, width: 640, height: 900 },
  wareY: 394,
  titleY: 250,
  starsY: 204,
  score: { leftX: -150, rightX: 150, y: 130, width: 280, height: 108 },
  breakdown: { x: 0, y: -36, width: 580, height: 196 },
  // 2026-12-18：分项文字放大并把短指标合并成一行，连击单独一行，提示行同步放大。
  breakdownRow1Y: 12,
  breakdownRow2Y: -30,
  breakdownHintY: -82,
  breakdownFont: 24,
  breakdownHintFont: 20,
  breakdownWidth: 548,
  breakdownHintWidth: 540,
  // 2026-12-16：删去底部的“器物已交付到场景/纪录装备”两行后，顾客条下移居中，避免底部空一大块。
  customer: { x: 0, y: -242, width: 580, height: 140 },
  customerAvatarX: -222,
  // 2026-12-18：顾客评语放大为大字号，评语区相应右移并加宽。
  customerTextX: 60,
  customerTextFont: 30,
  customerTextWidth: 420,
  customerTextHeight: 100,
  share: { x: 0, y: -396, width: 260, height: 56 },
  primary: { x: 0, y: -476, width: 460, height: 92 },
  secondary: { x: 0, y: -572, width: 460, height: 88 },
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
// 2026-12-17 用户要求：玩法说明页的 4 个页签下移，与上方标题牌、下方内容框都留出间距。
const GUIDE_TAB_TOP = 489;
const GUIDE_TAB_STEP = 97;
const GUIDE_TAB_HEIGHT = 72;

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
// 2026-12-18：新手指引改为无底框的大号高对比描边字，放在砖阵与挡板之间的空场中央，两侧配提示箭头。
// 2026-12-18：砖阵、核心、球与挡板整体下移 30px，新手指引同步下移保持相对位置。
const TUTORIAL_HINT_Y = -282 - 30;
const TUTORIAL_HINT_COLORS: Readonly<Record<string, Color>> = {
  drag: new Color(255, 242, 170),
  core: new Color(255, 214, 150),
  card: new Color(255, 242, 170),
  heavy: new Color(214, 232, 255),
  eye: new Color(255, 168, 118),
  rebound: new Color(160, 232, 248),
  drop: new Color(188, 244, 160),
};
const HUD_SUCCESS_COLOR = pixelColor(V3_SEMANTIC_COLOR["v3.state.successHighlight"]);
const HUD_DANGER_COLOR = pixelColor(V3_SEMANTIC_COLOR["v3.state.danger"]);
// 2026-12-18：炉热 / 连击状态条配色，全部取自 v3 语义色板。
const HUD_HEAT_COLOR = pixelColor(V3_SEMANTIC_COLOR["v3.action.primary"]);
const HUD_HEAT_WARN_COLOR = pixelColor(V3_SEMANTIC_COLOR["v3.action.primaryHighlight"]);
const HUD_HEAT_GLOW_COLOR = pixelColor(V3_SEMANTIC_COLOR["v3.state.selected"]);
const HUD_BAR_TRACK_COLOR = pixelColor(V3_SEMANTIC_COLOR["v3.frame.woodDark"]);
const HUD_BAR_BORDER_COLOR = pixelColor(V3_SEMANTIC_COLOR["v3.frame.wood"]);
// 2026-12-18：炉心被打碎后的爆散演出时长（毫秒）。
const CORE_SHATTER_MS = 1100;

function formatHudMultiplier(value: number): string {
  const safe = Number.isFinite(value) ? value : 1;
  return Number.isInteger(safe) ? String(safe) : String(Math.round(safe * 100) / 100);
}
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
// 2026-12-18 用户要求：图鉴普通到神话逐级更炫酷；普通只给淡彩底色，神话要明显更金、更有光效。
const RARITY_STYLE: Readonly<Record<DailyOrderView["rarity"], { color: Color; dark: Color; light: Color }>> = {
  normal: { color: new Color(192, 168, 150), dark: new Color(146, 122, 108), light: new Color(238, 226, 214) },
  fine: { color: new Color(150, 190, 172), dark: new Color(110, 146, 132), light: new Color(222, 238, 228) },
  rare: { color: new Color(150, 174, 204), dark: new Color(110, 132, 164), light: new Color(222, 232, 246) },
  epic: { color: new Color(182, 164, 202), dark: new Color(138, 120, 162), light: new Color(236, 228, 244) },
  // 神话改用更浓的金色系，海浪/徽章/名字都能一眼和普通订单区分开。
  mythic: { color: new Color(230, 176, 80), dark: new Color(176, 118, 44), light: new Color(255, 236, 180) },
};
// 2026-12-18：普通到神话全部有底色；稀有以上逐级增加扫光/星屑/光环，神话为浓金渐变。
const CODEX_RARITY_GRADIENT: Readonly<Record<DailyOrderView["rarity"], { deep: Color; mid: Color; bright: Color; sheen: Color; sparkle: Color; ink: Color }>> = {
  normal: { deep: new Color(210, 192, 176), mid: new Color(226, 212, 198), bright: new Color(240, 230, 218), sheen: new Color(252, 246, 238), sparkle: new Color(255, 252, 246), ink: new Color(88, 72, 60) },
  fine: { deep: new Color(176, 204, 190), mid: new Color(198, 220, 208), bright: new Color(218, 234, 224), sheen: new Color(242, 250, 246), sparkle: new Color(250, 255, 251), ink: new Color(62, 92, 80) },
  rare: { deep: new Color(170, 190, 218), mid: new Color(194, 210, 232), bright: new Color(214, 226, 242), sheen: new Color(240, 246, 254), sparkle: new Color(250, 252, 255), ink: new Color(58, 78, 110) },
  epic: { deep: new Color(190, 172, 210), mid: new Color(212, 196, 228), bright: new Color(230, 216, 242), sheen: new Color(246, 238, 253), sparkle: new Color(253, 246, 255), ink: new Color(88, 70, 112) },
  mythic: { deep: new Color(202, 146, 58), mid: new Color(236, 182, 76), bright: new Color(252, 216, 120), sheen: new Color(255, 242, 190), sparkle: new Color(255, 240, 176), ink: new Color(96, 58, 14) },
};
// 各品级图鉴特效强度：普通 0 光效（只有底色）；精良→神话逐级增加扫光、星屑、光环、金边与四角星。
const CODEX_RARITY_FX: Readonly<Record<DailyOrderView["rarity"], {
  beams: number; sparkles: number; breathe: number; halo: number; rim: number; hatch: number;
  ring: number; corners: number; slotWaves: number; slotAlpha: number; detailWaves: number; detailAlpha: number;
}>> = {
  normal: { beams: 0, sparkles: 0, breathe: 0, halo: 0, rim: 0.24, hatch: 0.07, ring: 0, corners: 0, slotWaves: 0, slotAlpha: 0, detailWaves: 0, detailAlpha: 0 },
  fine: { beams: 1, sparkles: 2, breathe: 0.03, halo: 0.14, rim: 0.28, hatch: 0.06, ring: 0, corners: 0, slotWaves: 1, slotAlpha: 0.09, detailWaves: 2, detailAlpha: 0.045 },
  rare: { beams: 1, sparkles: 4, breathe: 0.06, halo: 0.24, rim: 0.34, hatch: 0.06, ring: 0, corners: 0, slotWaves: 2, slotAlpha: 0.17, detailWaves: 3, detailAlpha: 0.075 },
  epic: { beams: 2, sparkles: 7, breathe: 0.1, halo: 0.34, rim: 0.42, hatch: 0.06, ring: 0.18, corners: 0, slotWaves: 3, slotAlpha: 0.23, detailWaves: 4, detailAlpha: 0.1 },
  mythic: { beams: 3, sparkles: 12, breathe: 0.16, halo: 0.5, rim: 0.58, hatch: 0.06, ring: 0.55, corners: 4, slotWaves: 4, slotAlpha: 0.3, detailWaves: 5, detailAlpha: 0.135 },
};
const V05_TOOL_ASSETS: Readonly<Record<string, string>> = {
  "split-hammer": "v05.tool.fengxiang",
  "gold-chisel": "v05.tool.cuojinzhan",
  "official-mold": "v05.tool.guanmo",
  bellows: "v05.tool.fenguangchui",
  // 2026-12-16: new tools. fire-hood reuses the official-mold icon; the other four have dedicated icons.
  "fire-hood": "v05.tool.guanmo",
  "bronze-mirror": "v05.tool.tongjing",
  "charcoal-tongs": "v05.tool.tanjiang",
  "long-lamp": "v05.tool.changmingdeng",
  "core-pick": "v05.tool.pohezhu",
};
const V05_CARD_ASSETS: Readonly<Record<string, string>> = {
  "add-coal": "v05.card.tiantan",
  "change-water": "v05.card.huanshui",
  "seal-furnace": "v05.card.fenglu",
  "ask-help": "v05.card.qingbangshou",
  "heat-boost": "v05.card.tiantan",
  "extra-fire": "v05.card.huanshui",
};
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
        ? "破尽 12 护盾，清空全部砖块并击核 " + target + " 次"
        : "清空全部砖块，并击核 " + target + " 次";
    }
    return order.goal.type === "boss" ? "先破 12 块护盾，再击破炼器核心" : "击破炼器核心，砖块可以不清";
  }
  return order.name + "，火候要稳。";
}

const SKIN_NAMES: Readonly<Record<string, string>> = { default: "默认外观", "ember-pattern": "余火纹", "liquid-gold": "流金", "undying-heart": "不熄炉心" };
const SET_SKIN_IDS: Readonly<Record<string, string>> = { "shangyuan-lamps": "ember-pattern", liujin: "liquid-gold", buxi: "undying-heart" };
function skinName(id: string): string { return SKIN_NAMES[id] ?? id; }

function equipmentColor(itemId: string | null | undefined, fallback: Color): Color {
  // 2026-12-17：与各圆球新皮肤的主光色保持一致，避免球体和拖尾/光环颜色打架。
  if (itemId === "ball-liquid-gold") return new Color(255, 215, 106);
  if (itemId === "ball-starfire") return new Color(255, 179, 71);
  if (itemId === "ball-echo") return new Color(255, 143, 160);
  if (itemId === "ball-undying") return new Color(255, 224, 138);
  if (itemId === "ball-clean-stone") return new Color(143, 216, 196);
  if (itemId === "ball-warm-copper") return new Color(255, 176, 90);
  if (itemId === "ball-prism") return new Color(255, 168, 224);
  if (itemId === "paddle-old-wood") return new Color(150, 105, 65);
  if (itemId === "paddle-ember-pattern") return new Color(230, 120, 50);
  if (itemId === "paddle-hear-fire") return new Color(80, 190, 180);
  if (itemId === "paddle-iron") return new Color(120, 132, 142);
  if (itemId === "paddle-heart") return new Color(255, 196, 96);
  if (itemId === "paddle-prism") return new Color(255, 168, 224);
  if (itemId === "paddle-echo") return new Color(255, 143, 160);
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

function mixColor(from: Color, to: Color, amount: number): Color {
  const k = clamp01(amount);
  return new Color(
    Math.round(from.r + (to.r - from.r) * k),
    Math.round(from.g + (to.g - from.g) * k),
    Math.round(from.b + (to.b - from.b) * k),
    255,
  );
}

function fadeColor(color: Color, alpha: number): Color {
  return withAlpha(color, alpha);
}

/** 挡板白热火焰复用首页火舌的轮廓与摆动公式，保持整款游戏火焰观感一致。 */
function paddleFlameProfile(u: number): number {
  return Math.pow(Math.sin(Math.PI * Math.pow(Math.max(0, Math.min(1, u)), 0.62)), 0.9);
}

function paddleFlameFlicker(time: number, phase: number): number {
  const value = 0.62 * Math.sin(time * 8.3 + phase) + 0.38 * Math.sin(time * 13.7 + phase * 2.1);
  return 0.5 + 0.5 * Math.max(-1, Math.min(1, value));
}

function paddleFlameSway(time: number, phase: number): number {
  return 0.6 * Math.sin(time * 5.1 + phase * 1.3) + 0.4 * Math.sin(time * 9.7 + phase * 0.7);
}

export class GrayboxView {
  private readonly world: Node;
  private readonly uiRoot: Node;
  private readonly graphics: Graphics;
  private readonly graphicsNode: Node;
  private readonly brickFxGraphics: Graphics;
  private coreFireballSprite: Sprite | null = null;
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
  private tutorialHintArrows: Graphics | null = null;
  private tutorialHintKind = "";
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
  private paddleTiltAngle = 0;
  private ballSquashMs = 0;
  private coreSprite: Sprite | null = null;
  private coreWareSprite: Sprite | null = null;
  private coreFlashMs = 0;
  // 2026-12-18：炉心击碎演出剩余毫秒（爆散碎片与冲击环持续时长）。
  private coreShatterMs = 0;
  private currentCoreAssetId: string | null = null;
  private hudLabels: Label[] = [];
  private bossIntroLabels: Label[] = [];
  private choiceCountdown: Label | null = null;
  private choiceRoulette: { elapsed: number; duration: number; overlay: Node; skipNode: Node | null; spinLabel: Label; cardNodes: Node[]; names: string[]; cursor: number; } | null = null;
  private finaleOverlay: { elapsed: number; node: Node; card: Node; aura: Node | null; hint: Label | null; restY: number } | null = null;
  private codexGlowEffects: CodexRarityGlowEffect[] = [];
  private activePointerId: number | null = null;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private toolScroll: {
    content: Node;
    indicator: Graphics;
    offset: number;
    maxOffset: number;
    viewportHalf: number;
    viewportHeight: number;
    contentHeight: number;
    top: number;
    bottom: number;
    velocity: number;
    dragging: boolean;
    startY: number;
    startOffset: number;
    moved: boolean;
  } | null = null;
  // 2026-12-17：宝箱装备页新增皮肤后卡片超过一屏，两列卡片共用上下拖动滚动。
  private cardScroll: {
    content: Node;
    indicator: Graphics;
    offset: number;
    maxOffset: number;
    viewportHalf: number;
    viewportHeight: number;
    contentHeight: number;
    velocity: number;
    dragging: boolean;
    startY: number;
    startOffset: number;
    moved: boolean;
  } | null = null;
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
  private statusBarsGraphics: Graphics | null = null;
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
  private codexPaddleLook = "default";
  // 2026-12-17：套装奖励页里玩家点中、正在下方预览的皮肤，点「装备」才真正换上。
  private codexSelectedLook = "default";
  private codexAvailablePaddleLooks: string[] = ["default"];
  private guideTab: "win" | "bricks" | "score" | "tools" = "win";
  private lastGuideOnBack: (() => void) | null = null;
  private lastToolSelect: { order: OrderDefinition; tools: FurnaceToolDefinition[]; selectedToolId: string | null } | null = null;
  private codexOnBack?: () => void;
  private introActive = false;
  private introElapsed = 0;
  private introScene = -1;
  private introOnDone?: (skipped: boolean) => void;
  private introFade: Graphics | null = null;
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
    this.bossBackdropSprite = this.makeAssetSprite("v05.boss.bell.phase1", this.backgroundNode, 0, V05_GRID_LAYOUT.coreY, 300, 300);
    this.bossBackdropSprite.color = new Color(255, 255, 255, 90);
    this.bossCoreSprite = this.makeAssetSprite("v05.boss.core.phase2", this.backgroundNode, 0, V05_GRID_LAYOUT.coreY, 220, 220);
    this.bossCoreSprite.color = new Color(255, 255, 255, 70);
    this.bossShieldSprite = this.makeAssetSprite("v05.boss.shield.phase1", this.backgroundNode, 0, V05_GRID_LAYOUT.coreY, 260, 260);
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

    // 2026-12-18：砖块命中闪白/裂纹与核心裂纹画在独立上层，盖在砖块/核心贴图之上、UI 之下。
    const brickFxNode = new Node("BrickFxLayer");
    brickFxNode.parent = this.world;
    brickFxNode.addComponent(UITransform).contentSize = new Size(720, 1280);
    this.brickFxGraphics = brickFxNode.addComponent(Graphics);

    this.uiRoot = new Node("UIRoot");
    this.uiRoot.parent = this.world;
    this.uiRoot.addComponent(UITransform).contentSize = new Size(720, 1280);

    input.on(Input.EventType.TOUCH_START, this.onTouchStart, this);
    input.on(Input.EventType.TOUCH_MOVE, this.onTouchMove, this);
    input.on(Input.EventType.TOUCH_END, this.onTouchEnd, this);
    input.on(Input.EventType.TOUCH_CANCEL, this.onTouchCancel, this);
  }

  /** Loads first-screen critical assets, then continues loading the rest in the background. */
  async loadAssets(): Promise<void> {
    await this.assets.loadCritical();
    this.applyLoadedAssets();
    void this.assets.loadDeferred().then(() => {
      if (!this.world.isValid) return;
      this.applyLoadedAssets();
      console.log("[FurnaceFire] P0 assets ready; failures=" + this.assets.getFailureCount());
    });
  }

  getAssetFailureCount(): number {
    return this.assets.getFailureCount();
  }

  private applyLoadedAssets(): void {
    this.bindAssetSprites(this.world);
    this.applyAssetFonts(this.world);
    this.prepareBrickSpritePool();
    for (const button of this.buttons.values()) this.paintButton(button);
    this.drawBackground();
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

  /** 图鉴里某件器物已通关的最高品级（只看成功交付记录，失败不算收集）。 */
  private highestClearedRarity(rarities: GrayboxCodexEntry["rarities"]): DailyOrderView["rarity"] | null {
    for (const rarity of ["mythic", "epic", "rare", "fine", "normal"] as const) {
      if ((rarities[rarity]?.clears ?? 0) > 0) return rarity;
    }
    return null;
  }

  /**
   * 2026-12-18 用户要求：图鉴普通和精良也要有对应颜色，全部品级改为彩铅 / 马卡龙淡彩风格；
   * 小订单整块淡彩底 + 流动扫光，徽章与详情框叠柔和海浪。特效由 tick 每帧重绘。
   */
  private addCodexRarityGlow(parent: Node, x: number, y: number, rarity: DailyOrderView["rarity"], kind: CodexRarityGlowEffect["kind"], seed: number, selected = false): boolean {
    if (!CODEX_RARITY_GRADIENT[rarity]) return false;
    const node = new Node("CodexRarityGlow:" + rarity + ":" + kind);
    node.parent = parent;
    node.setPosition(x, y, 0);
    const area = kind === "detail" ? new Size(640, 340) : kind === "slot" ? new Size(56, 56) : new Size(112, 112);
    node.addComponent(UITransform).contentSize = area;
    const graphics = node.addComponent(Graphics);
    const effect: CodexRarityGlowEffect = { graphics, rarity, kind, seed, selected };
    this.codexGlowEffects.push(effect);
    this.drawCodexRarityGlow(effect);
    return true;
  }

  private drawCodexGlowEffects(): void {
    for (const effect of this.codexGlowEffects) {
      if (effect.graphics?.isValid) this.drawCodexRarityGlow(effect);
    }
  }

  private drawCodexRarityGlow(effect: CodexRarityGlowEffect): void {
    const g = effect.graphics;
    g.clear();
    if (!CODEX_RARITY_GRADIENT[effect.rarity]) return;
    if (effect.kind === "cell") {
      // 图鉴小订单：普通只铺底色；精良以上逐级叠加扫光、星屑、光环与金边。
      this.drawCodexRarityCellBackground(g, effect.rarity, this.visualTime, effect.seed, Boolean(effect.selected));
      return;
    }
    const fx = CODEX_RARITY_FX[effect.rarity];
    if (effect.kind === "slot") {
      // 品级徽章：普通无海浪；精良以上按品级递增层数与浓度。
      if (fx.slotWaves <= 0) return;
      this.drawFlowingWaves(g, 46, 46, RARITY_STYLE[effect.rarity], this.visualTime, effect.seed, fx.slotWaves, fx.slotAlpha);
      return;
    }
    // 详情框：普通无海浪；精良以上按品级逐级加强。
    if (fx.detailWaves <= 0) return;
    this.drawFlowingWaves(g, 604, 320, RARITY_STYLE[effect.rarity], this.visualTime, effect.seed, fx.detailWaves, fx.detailAlpha);
  }

  /** 圆角矩形某一行的左右内缩量：让整块渐变与扫光在卡片内呈现圆角。 */
  private codexRowInset(edgeY: number, half: number, radius: number): number {
    const over = Math.abs(edgeY) - (half - radius);
    if (over <= 0) return 0;
    return radius - Math.sqrt(Math.max(0, radius * radius - over * over));
  }

  /**
   * 2026-12-18 用户要求：普通订单只给背景颜色、不要流光；从普通到神话视觉效果逐级更炫酷，
   * 神话要有明显更强的金色感。这里按 CODEX_RARITY_FX 的档位逐级叠加：底色 → 扫光 → 星屑 → 图标光环 → 金边/四角星。
   */
  private drawCodexRarityCellBackground(g: Graphics, rarity: DailyOrderView["rarity"], t: number, seed: number, selected: boolean): void {
    const palette = CODEX_RARITY_GRADIENT[rarity];
    const fx = CODEX_RARITY_FX[rarity];
    const size = 104;
    const half = size / 2;
    const radius = 8;
    const bands = 12;
    const bandH = size / bands;
    const breathe = fx.breathe > 0 ? 0.5 + 0.5 * Math.sin(t * 1.4 + seed * 0.7) : 0;
    // 1. 底色：相邻色带轻微明暗交替模拟彩铅排线；普通只有这层底色与极轻的静态亮面，没有任何流动光效。
    for (let band = 0; band < bands; band++) {
      const y0 = -half + band * bandH;
      const edge = Math.max(Math.abs(y0), Math.abs(y0 + bandH));
      const inset = this.codexRowInset(edge, half, radius);
      const u = (band + 0.5) / bands;
      const base = u < 0.55 ? mixColor(palette.deep, palette.mid, u / 0.55) : mixColor(palette.mid, palette.bright, (u - 0.55) / 0.45);
      const pencilStroke = band % 2 === 0 ? fx.hatch + 0.01 : fx.hatch * 0.3;
      let color = mixColor(base, palette.deep, pencilStroke);
      if (fx.beams > 0) {
        const flow = 0.5 + 0.5 * Math.sin(t * 2.15 + seed + u * 5.4);
        color = mixColor(color, palette.sheen, 0.03 + 0.05 * flow * (fx.halo / 0.46) + 0.035 * breathe * (fx.halo / 0.46));
      } else {
        color = mixColor(color, palette.sheen, 0.03);
      }
      g.fillColor = color;
      g.rect(-half + inset, y0, size - inset * 2, bandH + 0.5);
      g.fill();
    }
    // 2. 斜向扫光：数量与浓度按品级递增（普通 0 道、精良 1 道、稀有 1 道更亮、史诗 2 道、神话 3 道）。
    const beamConfigs: ReadonlyArray<{ speed: number; slope: number; width: number; offset: number }> = [
      { speed: 0.4, slope: -0.5, width: 22, offset: 0 },
      { speed: 0.26, slope: 0.38, width: 13, offset: 0.57 },
      { speed: 0.19, slope: 0.12, width: 9, offset: 0.31 },
    ];
    const strength = fx.halo;
    for (let beam = 0; beam < fx.beams; beam++) {
      const cfg = beamConfigs[beam % beamConfigs.length];
      const phase = ((t * cfg.speed + seed * 0.13 + cfg.offset) % 1 + 1) % 1;
      const centerBase = -half - 52 + phase * (size + 104);
      const layers: Array<{ width: number; color: Color }> = beam === 0
        ? [{ width: cfg.width, color: withAlpha(palette.sheen, 0.1 + strength * 0.42) }, { width: cfg.width * 0.36, color: withAlpha(palette.sparkle, 0.12 + strength * 0.55) }]
        : beam === 1
          ? [{ width: cfg.width, color: withAlpha(palette.sheen, 0.08 + strength * 0.3) }]
          : [{ width: cfg.width, color: withAlpha(palette.sparkle, 0.1 + strength * 0.34) }];
      for (let band = 0; band < bands; band++) {
        const y0 = -half + band * bandH;
        const edge = Math.max(Math.abs(y0), Math.abs(y0 + bandH));
        const inset = this.codexRowInset(edge, half, radius);
        const xMin = -half + inset;
        const xMax = half - inset;
        const cx = centerBase + (y0 + bandH / 2) * cfg.slope;
        for (const layer of layers) {
          const x0 = Math.max(xMin, cx - layer.width);
          const x1 = Math.min(xMax, cx + layer.width);
          if (x1 <= x0) continue;
          g.fillColor = layer.color;
          g.rect(x0, y0, x1 - x0, bandH + 0.5);
          g.fill();
        }
      }
    }
    // 3. 星屑：数量按品级递增（普通 0、精良 2、稀有 4、史诗 7、神话 12）。
    for (let i = 0; i < fx.sparkles; i++) {
      const px = (((i * 37 + 17) % 100) / 100 - 0.5) * 76 + Math.sin(t * 1.1 + i * 2.1 + seed) * 2;
      const py = (((i * 53 + 29) % 100) / 100 - 0.5) * 76 + Math.cos(t * 0.9 + i * 1.7 + seed) * 2;
      const twinkle = 0.35 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin(t * 3 + i * 1.9 + seed), 2);
      const s = i % 2 === 0 ? 3 : 2;
      g.fillColor = withAlpha(palette.sparkle, twinkle * (0.72 + strength * 0.5));
      g.rect(px - s / 2, py - s / 2, s, s);
      g.fill();
      if (i % 2 === 0) {
        g.rect(px - s, py - 0.75, s * 2, 1.5);
        g.fill();
        g.rect(px - 0.75, py - s, 1.5, s * 2);
        g.fill();
      }
    }
    // 4. 图标背后光环：普通没有；神话叠两层更亮的金色光晕，强化「金」的感觉。
    if (rarity === "mythic") {
      g.fillColor = withAlpha(palette.sparkle, 0.22 + 0.16 * breathe);
      g.circle(0, 16, 38);
      g.fill();
      g.fillColor = withAlpha(palette.sheen, 0.42 + 0.22 * breathe);
      g.circle(0, 16, 26);
      g.fill();
    } else if (fx.halo > 0) {
      g.fillColor = withAlpha(palette.sheen, fx.halo * (0.85 + 0.35 * breathe));
      g.circle(0, 16, 26);
      g.fill();
    }
    // 5. 边框：深色铅笔内框；史诗起加一层发光内圈；神话再加一圈金色外环与四角星。
    g.strokeColor = withAlpha(palette.ink, fx.rim * (0.85 + 0.35 * breathe));
    g.lineWidth = 2;
    g.roundRect(-half + 1.5, -half + 1.5, size - 3, size - 3, radius - 1);
    g.stroke();
    if (fx.ring > 0) {
      g.strokeColor = withAlpha(rarity === "mythic" ? palette.sparkle : palette.sheen, fx.ring * (0.62 + 0.38 * breathe));
      g.lineWidth = rarity === "mythic" ? 2.5 : 2;
      g.roundRect(-half + 4.5, -half + 4.5, size - 9, size - 9, radius - 2);
      g.stroke();
    }
    if (fx.corners > 0) {
      g.fillColor = withAlpha(palette.sparkle, 0.62 + 0.32 * breathe);
      for (const [sx, sy] of [[-half + 13, half - 15], [half - 13, half - 15], [-half + 13, -half + 14], [half - 13, -half + 14]] as const) {
        g.rect(sx - 4, sy - 0.9, 8, 1.8); g.fill();
        g.rect(sx - 0.9, sy - 4, 1.8, 8); g.fill();
        g.rect(sx - 1.6, sy - 1.6, 3.2, 3.2); g.fill();
      }
    }
    if (selected) {
      // 选中态：整张卡叠一层暖白亮面 + 粗暖棕框 + 左侧竖条，在淡彩底上仍能一眼看出哪张被选中。
      g.fillColor = new Color(255, 250, 236, 78);
      g.roundRect(-half + 2, -half + 2, size - 4, size - 4, radius - 1);
      g.fill();
      g.strokeColor = new Color(176, 120, 62, 255);
      g.lineWidth = 5;
      g.roundRect(-half + 3, -half + 3, size - 6, size - 6, radius - 2);
      g.stroke();
      g.fillColor = new Color(188, 128, 66, 255);
      g.roundRect(-half + 8, -half + 14, 7, size - 28, 3.5);
      g.fill();
    }
  }

  /** 画一条两端收尖、随正弦起伏的渐变光带，模拟海浪缓缓流过的形态。 */
  private drawFlowingWaveBand(g: Graphics, width: number, baseY: number, amplitude: number, wavelength: number, phase: number, thickness: number, color: Color): void {
    const steps = 12;
    const half = width / 2;
    const top: Array<{ x: number; y: number }> = [];
    const bottom: Array<{ x: number; y: number }> = [];
    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      const x = -half + u * width;
      const envelope = Math.pow(Math.sin(Math.PI * u), 0.7);
      const wave = Math.sin((u * width / wavelength) * Math.PI * 2 + phase);
      const y = baseY + wave * amplitude;
      const halfThickness = Math.max(0.01, thickness * envelope);
      top.push({ x, y: y + halfThickness });
      bottom.push({ x, y: y - halfThickness });
    }
    g.fillColor = color;
    g.moveTo(top[0].x, top[0].y);
    for (let i = 1; i < top.length; i++) g.lineTo(top[i].x, top[i].y);
    for (let i = bottom.length - 1; i >= 0; i--) g.lineTo(bottom[i].x, bottom[i].y);
    g.close();
    g.fill();
  }

  /** 在指定区域内叠多层流动海浪：色彩在深色→主色→亮色间渐变，整体透明度带呼吸节奏。 */
  private drawFlowingWaves(g: Graphics, width: number, height: number, style: { color: Color; dark: Color; light: Color }, t: number, seed: number, bandCount: number, baseAlpha: number): void {
    const breath = 0.72 + 0.28 * (0.5 + 0.5 * Math.sin(t * 1.8 + seed));
    const scale = height / 108;
    const sources = [style.dark, style.color, style.light];
    for (let i = 0; i < bandCount; i++) {
      const row = bandCount <= 1 ? 0 : (i / (bandCount - 1) - 0.5);
      const baseY = -row * height * 0.62;
      const phase = t * (0.85 + (i % 3) * 0.14) + seed + i * 1.37;
      const amplitude = (7 + (i % 2) * 2.5) * scale * (0.75 + 0.25 * Math.sin(t * 1.3 + i));
      const wavelength = width * (0.82 + (i % 3) * 0.14);
      const thickness = (15 - (i % 2) * 2) * scale;
      const color = mixColor(sources[i % 3], style.light, 0.18 + 0.28 * (0.5 + 0.5 * Math.sin(t * 1.15 + i * 1.9)));
      const wavePulse = 0.5 + 0.5 * Math.sin(t * 2.0 + i * 0.9 + seed);
      const alpha = baseAlpha * breath * (0.55 + 0.65 * wavePulse);
      this.drawFlowingWaveBand(g, width, baseY, amplitude, wavelength, phase, thickness, withAlpha(color, alpha));
    }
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
    // 2026-12-18 暂停页新增「退出游戏」：点击放弃当前对局并返回首页，不结算本局。
    this.makePanel(overlay, 0, 0, 560, 500);
    const title = this.makeLabel(MVP_TEXT["sys.pause.title"], 0, 160, 40, UI_COLOR.warning, 480, 56);
    title.node.parent = overlay; title.node.setPosition(0, 160, 0);
    const hint = this.makeLabel(MVP_TEXT["sys.pause.hint"], 0, 90, 20, UI_COLOR.muted, 480, 60);
    hint.node.parent = overlay; hint.node.setPosition(0, 90, 0);
    const resume = this.makeButton(MVP_TEXT["sys.pause.resume"], 0, -14, 420, 96, () => this.command({ type: "TOGGLE_PAUSE" }), true, 26);
    resume.parent = overlay; resume.setPosition(0, -14, 0);
    const exit = this.makeButton(MVP_TEXT["sys.pause.exit"], 0, -134, 420, 96, () => this.command({ type: "BACK_TO_HOME" }), false, 26);
    exit.parent = overlay; exit.setPosition(0, -134, 0);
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
        if (event.brickType === "core") {
          // 2026-12-18：炉心被打碎——岩壳碎块与熔岩火星四散，接上 1.1 秒碎裂演出（不用普通砖块的亮金色碎片）。
          this.coreShatterMs = CORE_SHATTER_MS;
          this.emitParticles(event.x, event.y, 10, new Color(44, 27, 19), true, 250);
          this.emitParticles(event.x, event.y, 8, new Color(242, 140, 58), true, 270);
          this.emitParticles(event.x, event.y, 8, new Color(255, 196, 104), false, 300);
        } else {
          this.emitParticles(event.x, event.y, this.feedbackPreset.brickParticles, BRICK_COLORS[event.brickType].body, true, event.overdrive ? 230 : 180);
        }
        if (combatUsesShake("BRICK_DESTROYED", event.brickType, this.feedbackPreset)) this.addShake(this.feedbackPreset.maxShakeMs / 1000, this.feedbackPreset.maxShakePx);
        break;
      case "PADDLE_HIT":
        this.showTutorialHint("drag");
        this.ballSquashMs = 80;
        this.paddleFlash = 0.16;
        this.emitParticles(event.x, event.y, event.perfect ? 4 : 2, event.perfect ? COLOR_HOT : COLOR_ACCENT, false, 140);
        if (event.perfect) this.spawnFloater(MVP_TEXT["sys.fx.perfect"], 0, -485, COLOR_ACCENT, 25);
        break;
      case "DROP_PICKED_UP":
        this.showTutorialHint("drop");
        this.emitParticles(event.x, event.y, 6, DROP_STYLE[event.dropType].color, false, 160);
        this.spawnFloater(formatText(MVP_TEXT["sys.fx.pickup"], { name: resolveText(DROP_STYLE[event.dropType].textId) }), 0, -485, DROP_STYLE[event.dropType].color, 24);
        break;
      case "OVERDRIVE_START":
        this.overdriveActive = true;
        this.trails.clear();
        this.emitParticles(0, -300, 12, COLOR_HOT, false, 420);
        if (combatUsesShake("OVERDRIVE_START", undefined, this.feedbackPreset)) this.addShake(this.feedbackPreset.maxShakeMs / 1000, this.feedbackPreset.maxShakePx);
    // 2026-12-16: the floater used to sit exactly on the paddle; lift it into the empty playfield.
    this.spawnFloater(MVP_TEXT["sys.fx.overdriveStart"], 0, -360, COLOR_RED, 26);
        break;
      case "OVERDRIVE_END":
        this.overdriveActive = false;
        this.spawnFloater(MVP_TEXT["sys.fx.overdriveEnd"], 0, -485, COLOR_MUTED, 24);
        break;
      case "COMBO_MILESTONE":
        if (event.combo > 0) this.spawnFloater(formatText(MVP_TEXT["sys.fx.combo"], { combo: event.combo }), 0, -485, COLOR_ACCENT, 30);
        break;
      case "CARD_APPLIED":
        if (event.cardId === "seal-furnace") this.paddleSealed = true;
        const cardFxKey = event.cardId === "add-coal" ? "coal" : event.cardId === "change-water" ? "water" : event.cardId === "seal-furnace" ? "seal" : event.cardId === "heat-boost" ? "heat" : event.cardId === "extra-fire" ? "fire" : "help";
        this.spawnFloater(resolveText("sys.fx.card." + cardFxKey), 0, -485, event.cardId === "seal-furnace" ? COLOR_HOT : COLOR_ACCENT, 25);
        break;
      case "STATE_CHANGED":
        if (event.state === "RoundStart" || event.state === "Boss" || event.state === "BossIntro") {
          this.trails.clear();
          if (event.state === "Boss" && combatUsesShake("BOSS", undefined, this.feedbackPreset)) this.addShake(this.feedbackPreset.maxShakeMs / 1000, this.feedbackPreset.maxShakePx);
          if (event.state === "RoundStart") this.spawnFloater(MVP_TEXT["sys.fx.roundStart"], 0, -485, COLOR_ACCENT, 28);
          if (event.state === "Boss") this.spawnFloater(MVP_TEXT["sys.fx.bossPhase"], 0, -485, COLOR_RED, 28);
        }
        if (event.state === "OrderSelect" || event.state === "RoundEnd" || event.state === "Settlement") this.resetFeedback();
        break;
      case "CHOICE_OPEN":
        break;
      case "CORE_HIT":
        this.showTutorialHint("core");
        this.coreFlashMs = 260;
        if (combatUsesHitStop("CORE_HIT", undefined, this.feedbackPreset)) this.triggerHitStop();
        if (combatUsesShake("CORE_HIT", undefined, this.feedbackPreset)) this.addShake(0.09, 3);
        // 2026-12-18：击核火花改为熔岩橙金色小火星，不再用浅色碎块盖住炉心裂纹。
        this.emitParticles(event.x, event.y, 5, new Color(255, 190, 90), false, 190);
        this.emitParticles(event.x, event.y, 3, new Color(255, 232, 170), false, 130);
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
    // 2026-12-18 用户反馈：新人提示不能藏在浅色细框里看不清；取消底框，改为大号高对比描边字 + 两侧提示箭头。
    this.tutorialHintKind = hintId;
    this.tutorialHintLabel.string = text;
    this.tutorialHintLabel.color = TUTORIAL_HINT_COLORS[hintId];
    this.tutorialHintLabel.node.active = true;
    if (this.tutorialHintArrows) {
      this.tutorialHintArrows.node.active = true;
      this.drawTutorialHintArrows();
    }
    this.tutorialHintRemaining = 4.2;
    this.command({ type: "MARK_TUTORIAL_HINT", hintId });
  }

  /** 2026-12-18：提示文字两侧的醒目箭头；拖动挡板提示会左右轻微摆动，其他提示保持静止指向。 */
  private drawTutorialHintArrows(): void {
    const g = this.tutorialHintArrows;
    if (!g) return;
    g.clear();
    if (this.tutorialHintRemaining <= 0) return;
    const y = TUTORIAL_HINT_Y;
    const pulse = this.tutorialHintKind === "drag" ? Math.sin(this.visualTime * 7) * 9 : 0;
    for (const dir of [-1, 1] as const) {
      const cx = dir * 318 + pulse * dir;
      // 深色底描边 + 金色三角，保证在任意背景上都醒目。
      g.fillColor = new Color(42, 26, 16, 235);
      g.moveTo(cx - dir * 16, y + 16); g.lineTo(cx + dir * 20, y); g.lineTo(cx - dir * 16, y - 16); g.close(); g.fill();
      g.fillColor = new Color(255, 214, 96, 255);
      g.moveTo(cx - dir * 10, y + 10); g.lineTo(cx + dir * 12, y); g.lineTo(cx - dir * 10, y - 10); g.close(); g.fill();
    }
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
    if (this.finaleOverlay) {
      // 2026-12-16：出炉卡片不再自动消失，入场后持续悬浮/微光呼吸，等玩家自己点击收起。
      const f = this.finaleOverlay;
      f.elapsed += step;
      const reduce = this.reducedEffects;
      const entrance = reduce ? 0.22 : 0.46;
      const t = clamp01(f.elapsed / entrance);
      const c1 = 1.70158;
      const c3 = c1 + 1;
      const eased = t < 1 ? 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2) : 1;
      const scale = (reduce ? 0.8 : 0.5) + (reduce ? 0.2 : 0.5) * Math.max(0, eased);
      f.card.setScale(scale, scale, 1);
      f.card.angle = t < 1 && !reduce ? Math.sin(f.elapsed * 22) * (1 - t) * 7 : 0;
      if (t >= 1 && !reduce) {
        const floatTime = f.elapsed - entrance;
        f.card.setPosition(0, f.restY + Math.sin(floatTime * 1.9) * 5, 0);
        const pulse = 1 + 0.05 * Math.sin(floatTime * 2.4);
        if (f.aura) {
          f.aura.angle = floatTime * 9;
          f.aura.setScale(pulse, pulse, 1);
        }
      }
      if (f.hint) {
        const alpha = 0.78 + 0.22 * (0.5 + 0.5 * Math.sin(f.elapsed * 3.4));
        f.hint.color = pixelColor(TITLE_FLAME_RECIPE.flameCore, Math.round(clamp01(alpha) * 255));
      }
    }
    if (this.choiceRoulette) {
      const r = this.choiceRoulette;
      r.elapsed += step;
      const cycle = Math.floor(r.elapsed / 0.07);
      if (cycle !== r.cursor) {
        r.cursor = cycle;
        r.spinLabel.string = r.names[cycle % r.names.length];
        r.overlay.setPosition((cycle % 2 === 0 ? -1 : 1) * (4 + (cycle % 3) * 2), 60, 0);
      }
      if (r.elapsed >= r.duration) this.finishChoiceRoulette();
    }
    if (this.toolScroll && !this.toolScroll.dragging && Math.abs(this.toolScroll.velocity) > 6) {
      const scroll = this.toolScroll;
      const next = scroll.offset + scroll.velocity * step;
      const clamped = Math.max(0, Math.min(scroll.maxOffset, next));
      this.applyToolScroll(clamped);
      scroll.velocity = clamped === next ? scroll.velocity * Math.exp(-6 * step) : 0;
    }
    if (this.cardScroll && !this.cardScroll.dragging && Math.abs(this.cardScroll.velocity) > 6) {
      const scroll = this.cardScroll;
      const next = scroll.offset + scroll.velocity * step;
      const clamped = Math.max(0, Math.min(scroll.maxOffset, next));
      this.applyCardScroll(clamped);
      scroll.velocity = clamped === next ? scroll.velocity * Math.exp(-6 * step) : 0;
    }
    if (this.hitStopFrames > 0) { this.hitStopFrames--; return; }
    this.ballSquashMs = Math.max(0, this.ballSquashMs - step * 1000);
    this.finisherMs = Math.max(0, this.finisherMs - step * 1000);
    this.visualTime += step * (this.finisherMs > 0 ? 0.25 : 1);
    if (this.codexGlowEffects.length > 0) this.drawCodexGlowEffects();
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
    for (const [id, remaining] of this.brickFlashes) {
      if (remaining <= step) this.brickFlashes.delete(id);
      else this.brickFlashes.set(id, remaining - step);
    }
    this.paddleFlash = Math.max(0, this.paddleFlash - step);
    this.coreFlashMs = Math.max(0, this.coreFlashMs - step * 1000);
    this.coreShatterMs = Math.max(0, this.coreShatterMs - step * 1000);
    if (this.tutorialHintRemaining > 0) {
      this.tutorialHintRemaining = Math.max(0, this.tutorialHintRemaining - step);
      this.drawTutorialHintArrows();
      if (this.tutorialHintRemaining === 0) {
        if (this.tutorialHintLabel) this.tutorialHintLabel.node.active = false;
        if (this.tutorialHintArrows) this.tutorialHintArrows.node.active = false;
      }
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
      // 2026-12-18 用户确认：首页大标题改为「炉火不熄」火焰战徽（右下角带副标题「超级打砖块」），
      // 标题整体上移、标题与中间剧情框之间留出明显间距，不再叠加旧的火焰小字。
      if (this.assets.getSprite("v05.ui.title.ink")) {
        this.makeAssetSprite("v05.ui.title.ink", this.uiRoot, 0, 445, 660, 372);
      } else {
        this.makeLabel("炉火不熄", 0, 445, 64, UI_COLOR.warning, 660, 100);
      }
      this.makeStoryPanel(0, 35, P01_INTRO_LAYOUT.panelWidth, 220, "v05.ui.pilot.home.panel.dialog");
      this.makeLabel(MVP_TEXT["sys.scene.tutorial.role"], 0, 70, 24, UI_COLOR.text, 560, 52);
      this.makeLabel("从今天起，接手半间炉。", 0, 5, 24, UI_COLOR.text, 560, 42);
    } else if (scene === 1) {
      this.makeStoryPanel(0, 390, P01_INTRO_LAYOUT.panelWidth, 96, "v05.ui.pilot.home.panel.dialog");
      this.makeLabel("天生奇宝 · 余火球", 0, 390, 32, UI_COLOR.text, 590, 52);
      this.makeStoryPanel(0, 175, P01_INTRO_LAYOUT.panelWidth, 220, "v05.ui.pilot.home.panel.dialog");
      this.makeLabel(MVP_TEXT["sys.scene.tutorial.gift"], 0, 215, 24, UI_COLOR.text, 560, 48);
      this.makeLabel("拖动挡板，让它替你击破核心。", 0, 150, 24, UI_COLOR.text, 560, 44);
    } else {
      this.makeStoryPanel(0, 235, P01_INTRO_LAYOUT.panelWidth, 96, "v05.ui.pilot.home.panel.dialog");
      this.makeLabel("第一处委托 · 灯市街", 0, 235, 32, UI_COLOR.text, 590, 52);
      this.makeStoryPanel(0, 55, P01_INTRO_LAYOUT.panelWidth, 200, "v05.ui.pilot.home.panel.dialog");
      this.makeLabel(MVP_TEXT["sys.scene.tutorial.request"], 0, 85, 24, UI_COLOR.text, 560, 48);
      this.makeLabel("先选场景，再选订单，最后开炉。", 0, 30, 24, UI_COLOR.text, 560, 36);
    }
    if (home) this.makeButton("开始营业", 0, -260, P01_INTRO_LAYOUT.buttonWidth, P01_INTRO_LAYOUT.buttonHeight, () => this.finishIntro(false), true, 24, false, undefined, "v05.ui.pilot.home.button.primary");
    else this.makeButton(scene < 2 ? "点击继续" : "开始营业", 0, -260, P01_INTRO_LAYOUT.buttonWidth, P01_INTRO_LAYOUT.buttonHeight, () => this.advanceIntro(), true, 24, false, undefined, "v05.ui.pilot.home.button.primary");
    // 2026-12-16 用户要求：玩法说明从场景大厅移到主页「开始营业」下方，并与开始营业同款金框大按钮。
    if (home) this.makeButton(MVP_TEXT["sys.guide.title"], 0, -390, P01_INTRO_LAYOUT.buttonWidth, P01_INTRO_LAYOUT.buttonHeight, () => this.command({ type: "SHOW_GUIDE" }), true, 24, false, undefined, "v05.ui.pilot.home.button.primary");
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
    // 2026-12-18 用户补充：首页大标题改「铁匠打砖块」后，后续页面左上角牌匾仍保持原来的「炉火不熄」。
    this.makeLabel("炉火不熄", title.x, title.y, 40, UI_COLOR.text, title.width - 32, title.height - 8);
    // 2026-12-16 用户要求：点击标题牌匾回主页。透明触摸层不改变牌匾原有像素外观。
    const titleHit = new Node("TitleHomeButton");
    titleHit.parent = this.uiRoot;
    titleHit.setPosition(title.x, title.y, 0);
    titleHit.addComponent(UITransform).contentSize = new Size(title.width, title.height);
    titleHit.on(Input.EventType.TOUCH_END, () => this.command({ type: "BACK_TO_HOME" }), this);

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
    // 2026-12-19 用户要求：最后一张场景卡之后再放一张「更多场景和玩法，敬请期待。」预告卡，可继续向后拖动/翻页看到。
    this.sceneCards.push(this.makeSceneComingSoonCard(cards.length, carousel));
    this.sceneArrowViews = [];
    this.makeP02ArrowButton(-1);
    this.makeP02ArrowButton(1);

    const primaryRect = p02ScreenRect(P02_HOMEPAGE_LAYOUT.primary);
    // 2026-12-18 用户要求：「重玩场景 / 查看场景订单」字号与底部四个按钮一致，统一 24 号。
    const primary = this.makeButton("", primaryRect.x, primaryRect.y, primaryRect.width, primaryRect.height, () => {
      const card = this.sceneCardViews[this.sceneFocusIndex];
      if (card?.unlocked) this.command({ type: "OPEN_SCENE_ORDERS", sceneId: card.id });
    }, true, 24, false, undefined, undefined, "button", "lg");
    this.scenePrimaryLabel = primary.getChildByName("ButtonLabel")?.getComponent(Label) ?? null;

    // 2026-12-18 用户要求：底部快捷入口改为「炉具 / 宝箱 / 图鉴 / 设置」四个按钮，并排放在同一行。
    const shortcut = P02_HOMEPAGE_LAYOUT.shortcuts;
    const shortcuts = [
      { label: "炉具", icon: "v05.ui.icon.furnace", command: () => this.command({ type: "ENTER_SHOP" }) },
      { label: "宝箱", icon: "v05.ui.icon.chest", command: () => {
        const card = this.sceneCardViews[this.sceneFocusIndex];
        if (card?.unlocked) this.command({ type: "OPEN_SCENE_INVENTORY", sceneId: card.id });
      } },
      { label: "图鉴", icon: "v05.ui.icon.codex", command: () => this.command({ type: "SHOW_CODEX" }) },
      { label: "设置", icon: "v05.ui.icon.settings", command: () => this.command({ type: "SHOW_SETTINGS" }) },
    ] as const;
    shortcuts.forEach((item, index) => {
      const rect = p02ScreenRect({
        x: shortcut.x + index * shortcut.stepX,
        y: shortcut.y,
        width: shortcut.width,
        height: shortcut.height,
      });
      this.makeButton(item.label, rect.x, rect.y, rect.width, rect.height, item.command, false, 24, false, item.icon, undefined, "compact", "md", true);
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
    // 2026-12-17 用户要求：古寺场景图整体上移，屋檐落在画框上方约 1/6 的红线位置。
    const artworkCropY = card.id === "ancient-temple" ? 430 : 180;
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

  /**
   * 2026-12-19 用户要求：最后一张场景卡之后新增「更多场景和玩法，敬请期待」预告卡。
   * 这张卡没有场景图，用淡色古风底纹（回纹角饰、祥云、远山与纸面尘点）撑起韵味。
   * 2026-12-19 反馈清理：去掉右上角太阳、主文案句号与右下角「炉」字印章。
   */
  private makeSceneComingSoonCard(index: number, parent: Node): Node {
    const node = new Node("SceneCard:coming-soon");
    node.parent = parent;
    node.setPosition(index * this.sceneCardSpacing, 0, 0);
    const rect = p02ScreenRect(P02_HOMEPAGE_LAYOUT.card);
    node.addComponent(UITransform).contentSize = new Size(rect.width, rect.height);
    const g = node.addComponent(Graphics);
    drawPixelCard(g, rect.width, rect.height, false, false);
    this.drawP02ComingSoonCardTexture(g, rect.width, rect.height);
    // 2026-12-19 用户提供书法字「炉火不熄」：作山水题字放在卡片下方远山上。
    this.makeOptionalAssetSprite("v05.ui.title.calligraphy", node, -16, -216, 292, 128);
    // 古风字体：上句用文楷小字起头，下句用宋体大字压住画面。
    const lead = this.makeLabel(MVP_TEXT["sys.scene.comingSoonLead"], 0, 98, 32, UI_COLOR.muted, 520, 48);
    lead.node.parent = node;
    lead.node.setPosition(0, 98, 0);
    const main = this.makeLabel(MVP_TEXT["sys.scene.comingSoonMain"], 0, -10, 64, UI_COLOR.text, 520, 92);
    main.node.parent = node;
    main.node.setPosition(0, -10, 0);
    return node;
  }

  /** 「敬请期待」预告卡的古风底纹：只用已登记 v3 色值，全部代码绘制，不新增素材。 */
  private drawP02ComingSoonCardTexture(g: Graphics, width: number, height: number): void {
    const halfW = width / 2;
    const halfH = height / 2;
    const paper = UI_COLOR.canvas;
    const paperShade = pixelColor(V3_SEMANTIC_COLOR["v3.surface.paperShade"]);
    const paperDeep = pixelColor(V3_SEMANTIC_COLOR["v3.surface.paperDeep"]);
    const wood = UI_COLOR.frame;
    const woodDark = pixelColor(V3_SEMANTIC_COLOR["v3.frame.woodDark"]);
    const ember = UI_COLOR.primary;
    const onDark = UI_COLOR.primaryText;

    const box = (x1: number, y1: number, x2: number, y2: number): void => {
      g.rect(Math.min(x1, x2), Math.min(y1, y2), Math.abs(x2 - x1), Math.abs(y2 - y1));
    };
    // 祥云：五排像素块叠成云头。
    const cloud = (cx: number, cy: number, unit: number, color: Color): void => {
      const rows: ReadonlyArray<readonly [number, number, number]> = [
        [-3, 8, 7],
        [-6, 4, 13],
        [-10, 0, 23],
        [-14, -4, 31],
        [-12, -8, 27],
      ];
      g.fillColor = color;
      for (const [rx, ry, rw] of rows) g.rect(cx + rx * unit, cy + ry * unit, rw * unit, 4 * unit);
      g.fill();
    };

    // 1) 纸面淡尘：固定种子，重绘不抖动
    let seed = 0x5eed1219;
    const next = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 0x100000000;
    };
    const dustTones = [
      paperShade,
      withAlpha(paperShade, 0.72),
      withAlpha(paperDeep, 0.5),
      withAlpha(onDark, 0.62),
    ];
    for (let i = 0; i < 56; i++) {
      const size = i % 5 === 0 ? 8 : i % 2 === 0 ? 4 : 6;
      const x = Math.round(-halfW + 44 + next() * (width - 88));
      const y = Math.round(-halfH + 44 + next() * (height - 88));
      g.fillColor = dustTones[i % dustTones.length];
      g.rect(x, y, size, size);
      g.fill();
    }

    // 2) 内框双线 + 四角回纹
    g.strokeColor = withAlpha(wood, 0.62);
    g.lineWidth = 3;
    g.rect(-halfW + 32, -halfH + 32, width - 64, height - 64);
    g.stroke();
    g.strokeColor = withAlpha(woodDark, 0.34);
    g.lineWidth = 1;
    g.rect(-halfW + 42, -halfH + 42, width - 84, height - 84);
    g.stroke();
    for (const sx of [-1, 1] as const) {
      for (const sy of [-1, 1] as const) {
        const cornerX = sx * (halfW - 32);
        const cornerY = sy * (halfH - 32);
        g.strokeColor = withAlpha(wood, 0.78);
        g.lineWidth = 3;
        box(cornerX, cornerY, cornerX - sx * 28, cornerY - sy * 28);
        g.stroke();
        g.strokeColor = withAlpha(wood, 0.56);
        g.lineWidth = 2;
        box(cornerX - sx * 9, cornerY - sy * 9, cornerX - sx * 21, cornerY - sy * 21);
        g.stroke();
        g.fillColor = withAlpha(wood, 0.7);
        g.rect(cornerX - sx * 16 - 2, cornerY - sy * 16 - 2, 4, 4);
        g.fill();
      }
    }

    // 3) 上方祥云与飞鸟
    cloud(236, 274, 2, withAlpha(paperShade, 0.96));
    cloud(118, 262, 2, withAlpha(paperShade, 0.96));
    cloud(-176, 232, 3, withAlpha(paperShade, 0.92));
    cloud(-238, 34, 2, withAlpha(paperShade, 0.86));
    cloud(240, -48, 2, withAlpha(paperShade, 0.86));
    const bird = (bx: number, by: number): void => {
      g.fillColor = withAlpha(wood, 0.55);
      g.rect(bx - 8, by + 2, 6, 2);
      g.rect(bx - 2, by, 4, 2);
      g.rect(bx + 2, by + 2, 6, 2);
      g.fill();
    };
    bird(40, 258);
    bird(68, 242);
    bird(10, 234);

    // 4) 两行文字之间的如意菱纹分隔
    g.fillColor = withAlpha(ember, 0.72);
    g.rect(-124, 53, 102, 3);
    g.rect(22, 53, 102, 3);
    g.rect(-136, 52, 8, 5);
    g.rect(128, 52, 8, 5);
    g.fill();
    g.fillColor = withAlpha(ember, 0.88);
    g.rect(-2, 44, 4, 4);
    g.rect(-4, 48, 8, 4);
    g.rect(-6, 52, 12, 4);
    g.rect(-4, 56, 8, 4);
    g.rect(-2, 60, 4, 4);
    g.fill();

    // 5) 下方远山与云雾
    const baseY = -halfH + 44;
    const range = (color: Color, peaks: ReadonlyArray<readonly [number, number, number]>): void => {
      g.fillColor = color;
      for (let x = -halfW + 46; x < halfW - 46; x += 8) {
        const mid = x + 4;
        let peakHeight = 0;
        for (const [px, ph, pw] of peaks) peakHeight = Math.max(peakHeight, ph * Math.max(0, 1 - Math.abs(mid - px) / pw));
        const snapped = Math.round(peakHeight / 8) * 8;
        if (snapped > 0) g.rect(x, baseY, 8, snapped);
      }
      g.fill();
    };
    range(withAlpha(paperShade, 0.96), [[-150, 152, 190], [30, 112, 150], [196, 88, 132]]);
    range(withAlpha(paperDeep, 0.45), [[-232, 86, 128], [-42, 108, 152], [150, 122, 168], [262, 70, 92]]);
    g.fillColor = withAlpha(paper, 0.92);
    g.rect(-268, -246, 150, 10);
    g.rect(-56, -222, 176, 8);
    g.rect(96, -262, 168, 10);
    g.rect(-196, -202, 96, 6);
    g.fill();
  }

  private focusScene(delta: number): void {
    if (this.sceneCardViews.length === 0) return;
    // 2026-12-19：可翻到场景卡之后的「敬请期待」预告页（索引等于场景卡数量）。
    this.sceneFocusIndex = Math.max(0, Math.min(this.sceneCardViews.length, this.sceneFocusIndex + delta));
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
      this.scenePrimaryLabel.string = this.sceneFocusIndex >= this.sceneCardViews.length
        ? MVP_TEXT["sys.scene.comingSoonButton"]
        : !focused || !focused.unlocked
          ? MVP_TEXT["sys.scene.locked"]
          : focused.completed ? MVP_TEXT["sys.scene.replay"] : MVP_TEXT["sys.scene.viewOrders"];
    }
    for (const arrow of this.sceneArrowViews) {
      // 2026-12-19：场景卡之后还有一张「敬请期待」预告卡，最后一张场景卡右侧箭头保持可翻。
      arrow.enabled = arrow.direction < 0 ? this.sceneFocusIndex > 0 : this.sceneFocusIndex < this.sceneCardViews.length;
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
    // 2026-12-18 用户要求：订单页底部两个入口统一改叫「炉具」「宝箱」，两字按钮按居中图文自动适配。
    this.makeButton("炉具", left.x, left.y, left.width, left.height, () => this.command({ type: "ENTER_SHOP" }), false, 24, false, "v05.ui.icon.furnace", undefined, "button", "md", true);
    this.makeButton("宝箱", right.x, right.y, right.width, right.height, () => this.command({ type: "OPEN_SCENE_INVENTORY", sceneId: view.sceneId }), false, 24, false, "v05.ui.icon.chest", undefined, "button", "md", true);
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
    this.makeLabel("挡板 · " + paddleName, 158, cellY, PIXEL_FONT.body, view.paddleItemId ? UI_COLOR.text : UI_COLOR.muted, 300, 32);
    // 2026-12-17：宝箱装备页也标出当前挡板外观，说明「装备哪一件就换成哪一个外观」，与套装奖励页共用同一项。
    const lookLabel = PADDLE_LOOK_OPTIONS.find((option) => option.id === view.paddleLook)?.label ?? "默认";
    this.makeLabel("外观 · " + lookLabel, 158, cellY - 30, 18, UI_COLOR.muted, 300, 26);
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
    this.makeLabel("神话概率：青铜1% · 白银3% · 黄金8%\n5 箱保底史诗 · 15 箱必出未拥有神话 · 重复转碎片", prob.x, prob.y, PIXEL_FONT.body, UI_COLOR.text, prob.width - 36, 64);
    const headY = 640 - (L.heads.y + L.heads.height / 2) * 2;
    const headRect = p05ScreenRect({ x: L.cards.leftX, y: L.heads.y, width: L.cards.width, height: L.heads.height });
    for (const [hx, label] of [[headRect.x, "余火球"], [-headRect.x, "挡板"]] as const) {
      this.makeCompactTag(label, hx, headY, 176, 48, PIXEL_FONT.body, "brown");
    }
    const byRarity = (a: SceneInventoryEntryView, b: SceneInventoryEntryView) => RARITY_TIERS[a.rarity] - RARITY_TIERS[b.rarity];
    const columns = [
      view.items.filter((item) => item.slot === "ball").sort(byRarity),
      view.items.filter((item) => item.slot === "paddle").sort(byRarity),
    ];
    const rowPitch = L.cards.stepY * 2;
    const maxRows = Math.max(1, ...columns.map((column) => column.length));
    const cardHeightScreen = L.cards.height * 2;
    const firstCardTop = this.cardRectForColumn(0).y + cardHeightScreen / 2;
    const viewportWidth = 680;
    // 2026-12-18 用户反馈：下方留白太大，玩家以为只有 5 行皮肤装备、发现不了还能往下拖。
    // 按实际可见屏幕高度把可显示范围向下延伸（保留底部 24px 安全间距，上限 900）：
    // 高屏能完整露出第 6 行并露出第 7 行顶部一角，普通 9:16 屏也会露出第 6 行一截，提示还能继续下滑。
    const visible = ccView.getVisibleSize();
    const visibleScale = this.worldScale > 0 ? this.worldScale : Math.min(visible.width / 720, visible.height / 1280);
    const visibleHalfHeight = visibleScale > 0 ? visible.height / visibleScale / 2 : 640;
    const uiOffsetY = (this.safeArea.bottom - this.safeArea.top) / 2;
    const safeBottomY = -visibleHalfHeight + this.safeArea.bottom - uiOffsetY;
    const availableViewportHeight = firstCardTop - (safeBottomY + 24);
    const viewportHeight = Math.max(680, Math.min(900, Math.round(availableViewportHeight)));
    const viewportCenterY = firstCardTop - viewportHeight / 2;
    const viewport = new Node("InventoryCardViewport");
    viewport.parent = this.uiRoot;
    viewport.setPosition(0, viewportCenterY, 0);
    viewport.addComponent(UITransform).contentSize = new Size(viewportWidth, viewportHeight);
    const mask = viewport.addComponent(MaskComponent);
    mask.type = MaskComponent.Type.GRAPHICS_RECT;
    viewport.on(Input.EventType.TOUCH_START, (event: any) => this.onCardScrollStart(event), this);
    viewport.on(Input.EventType.TOUCH_MOVE, (event: any) => this.onCardScrollMove(event), this);
    viewport.on(Input.EventType.TOUCH_END, () => this.onCardScrollEnd(), this);
    viewport.on(Input.EventType.TOUCH_CANCEL, () => this.onCardScrollEnd(), this);
    const content = new Node("InventoryCardContent");
    content.parent = viewport;
    content.setPosition(0, viewportHeight / 2, 0);
    const contentHeight = cardHeightScreen + (maxRows - 1) * rowPitch;
    const indicator = new Node("InventoryScrollIndicator");
    indicator.parent = viewport;
    indicator.setPosition(viewportWidth / 2 - 6, 0, 0);
    indicator.addComponent(UITransform).contentSize = new Size(10, viewportHeight);
    const indicatorGraphics = indicator.addComponent(Graphics);
    this.drawToolScrollIndicator(indicatorGraphics, viewportHeight, contentHeight, 0);
    columns.forEach((column, columnIndex) => {
      const rectForColumn = this.cardRectForColumn(columnIndex);
      column.forEach((item, row) => this.makeInventoryCard(item, rectForColumn.x, -(cardHeightScreen / 2) - row * rowPitch, view.fragments, content));
    });
    this.cardScroll = {
      content,
      indicator: indicatorGraphics,
      offset: 0,
      maxOffset: Math.max(0, contentHeight - viewportHeight),
      viewportHalf: viewportHeight / 2,
      viewportHeight,
      contentHeight,
      velocity: 0,
      dragging: false,
      startY: 0,
      startOffset: 0,
      moved: false,
    };
  }

  private cardRectForColumn(columnIndex: number) {
    const L = P06_SCENE_INVENTORY_LAYOUT;
    const rect = p05ScreenRect({ x: columnIndex === 0 ? L.cards.leftX : L.cards.rightX, y: L.cards.y, width: L.cards.width, height: L.cards.height });
    return { x: rect.x, y: rect.y, width: rect.width, height: rect.height };
  }

  /** 2026-12-17 用户要求：开启宝箱后在屏幕中央弹出显著奖励卡，不再只在屏幕底部闪一行小字。 */
  showChestReward(reward: ChestRewardView): void {
    const overlay = new Node("ChestRewardOverlay");
    overlay.parent = this.uiRoot;
    overlay.addComponent(UITransform).contentSize = new Size(720, 1280);
    const bg = overlay.addComponent(Graphics);
    bg.fillColor = new Color(9, 7, 6, 196);
    bg.fillRect(-360, -640, 720, 1280);
    bg.fillColor = new Color(242, 163, 58, 18);
    bg.circle(0, 60, 420);
    bg.fill();
    bg.fillColor = new Color(255, 226, 163, 14);
    bg.circle(0, 60, 300);
    bg.fill();
    // 拦截背景点击，避免穿透到底下的列表按钮。
    overlay.on(Input.EventType.TOUCH_START, () => {}, this);
    overlay.on(Input.EventType.TOUCH_END, () => {}, this);

    const card = new Node("ChestRewardCard");
    card.parent = overlay;
    card.setPosition(0, 10, 0);
    card.addComponent(UITransform).contentSize = new Size(560, 800);
    const cg = card.addComponent(Graphics);
    cg.fillColor = new Color(3, 2, 2, 150);
    cg.roundRect(-276, -412, 560, 800, 30);
    cg.fill();
    if (!this.makeOptionalAssetSprite("v05.ui.user.homepage-v3.panel.dialog", card, 0, 0, 560, 800)) {
      cg.fillColor = new Color(243, 230, 200, 255);
      cg.roundRect(-274, -394, 548, 788, 22);
      cg.fill();
      cg.strokeColor = new Color(92, 63, 42, 255);
      cg.lineWidth = 8;
      cg.roundRect(-274, -394, 548, 788, 22);
      cg.stroke();
      cg.strokeColor = new Color(201, 138, 60, 255);
      cg.lineWidth = 3;
      cg.roundRect(-264, -384, 528, 768, 16);
      cg.stroke();
    }
    if (!this.makeOptionalAssetSprite("v05.ui.v3.plaque", card, 0, 350, 400, 80)) {
      cg.fillColor = new Color(120, 52, 26, 255);
      cg.roundRect(-200, 310, 400, 80, 14);
      cg.fill();
    }
    const title = createPixelLabel(card, MVP_TEXT["sys.scene.chestRewardTitle"], 0, 350, { fontSize: 34, color: UI_COLOR.primaryText, width: 340, height: 48 });
    title.font = this.assets.getFont("font.title");

    // 胡桃木展示台 + 暖光，把道具图标放大居中展示。
    const stage = new Node("ChestRewardStage");
    stage.parent = card;
    stage.setPosition(0, 165, 0);
    stage.addComponent(UITransform).contentSize = new Size(380, 264);
    const sg = stage.addComponent(Graphics);
    sg.fillColor = new Color(13, 8, 6, 255);
    sg.roundRect(-190, -132, 380, 264, 20);
    sg.fill();
    sg.fillColor = new Color(56, 35, 23, 255);
    sg.roundRect(-184, -126, 368, 252, 16);
    sg.fill();
    sg.fillColor = new Color(30, 18, 12, 255);
    sg.roundRect(-174, -116, 348, 232, 12);
    sg.fill();
    sg.strokeColor = new Color(201, 138, 60, 255);
    sg.lineWidth = 3;
    sg.roundRect(-186, -128, 372, 256, 18);
    sg.stroke();
    sg.strokeColor = new Color(246, 214, 142, 160);
    sg.lineWidth = 2;
    sg.roundRect(-176, -118, 352, 236, 12);
    sg.stroke();
    sg.fillColor = new Color(242, 163, 58, 26);
    sg.circle(0, 0, 118);
    sg.fill();
    sg.fillColor = new Color(255, 226, 163, 34);
    sg.circle(0, 0, 86);
    sg.fill();
    for (const [sx, sy, size] of [[-146, 96, 5], [140, 82, 4], [-132, -88, 4], [150, -92, 5], [100, 104, 3], [-104, -102, 3]] as const) {
      sg.fillColor = new Color(255, 232, 176, 190);
      sg.moveTo(sx, sy + size);
      sg.lineTo(sx + size, sy);
      sg.lineTo(sx, sy - size);
      sg.lineTo(sx - size, sy);
      sg.close();
      sg.fill();
    }
    const iconAsset = reward.slot === "ball"
      ? INVENTORY_BALL_ICONS[reward.itemId] ?? "v05.ball.ember"
      : INVENTORY_PADDLE_ICONS[reward.itemId] ?? "v05.paddle.wooden-tongs";
    const icon = this.makeAssetSprite(iconAsset, stage, 0, 0, 200, 200);
    if (!icon.spriteFrame) this.makeRarityBadge(stage, reward.rarity, 0, 0, 88, false);

    const name = createPixelLabel(card, reward.name, 0, -30, { fontSize: 38, color: UI_COLOR.text, width: 480, height: 54 });
    name.font = this.assets.getFont("font.title");
    this.makeRarityBadge(card, reward.rarity, 0, -122, 44, true);
    const desc = createPixelLabel(card, reward.description, 0, -214, { fontSize: 20, color: UI_COLOR.muted, width: 440, height: 66, overflow: "wrap" });
    desc.font = this.assets.getFont("font.body");
    const statusText = reward.duplicate
      ? formatText(MVP_TEXT["sys.scene.chestRewardDuplicate"], { value: reward.fragmentValue })
      : MVP_TEXT["sys.scene.chestRewardNew"];
    const status = createPixelLabel(card, statusText, 0, -282, { fontSize: 22, color: UI_COLOR.price, width: 460, height: 34 });
    status.font = this.assets.getFont("font.body");
    const confirm = this.makeButton(MVP_TEXT["sys.scene.chestRewardConfirm"], 0, -350, 300, 76, () => {
      if (overlay.isValid) overlay.destroy();
    }, true, 28);
    confirm.parent = card;
    confirm.setPosition(0, -350, 0);
  }

  /** 铺子炉具列表的滚动条：轨道 + 按可见比例计算的滑块，让玩家知道还能往下拖。 */
  private drawToolScrollIndicator(g: Graphics, viewportHeight: number, contentHeight: number, offset: number): void {
    g.clear();
    const half = viewportHeight / 2;
    const trackWidth = 6;
    const trackX = -trackWidth / 2;
    g.fillColor = new Color(58, 40, 28, 80);
    g.roundRect(trackX, -half + 8, trackWidth, viewportHeight - 16, 3);
    g.fill();
    const ratio = Math.max(0.22, viewportHeight / Math.max(viewportHeight, contentHeight));
    const thumbHeight = (viewportHeight - 16) * ratio;
    const travel = viewportHeight - 16 - thumbHeight;
    const maxOffset = Math.max(1, contentHeight - viewportHeight);
    const thumbTop = half - 8 - travel * clamp01(offset / maxOffset);
    g.fillColor = new Color(201, 138, 60, 215);
    g.roundRect(trackX, thumbTop - thumbHeight, trackWidth, thumbHeight, 3);
    g.fill();
  }

  /** 铺子列表的唯一滚动入口：更新内容位置和滚动条，所有拖动/惯性都走这里。 */
  private applyToolScroll(offset: number): void {
    const scroll = this.toolScroll;
    if (!scroll) return;
    scroll.offset = Math.max(0, Math.min(scroll.maxOffset, offset));
    scroll.content.setPosition(0, scroll.viewportHalf + scroll.offset, 0);
    this.drawToolScrollIndicator(scroll.indicator, scroll.viewportHeight, scroll.contentHeight, scroll.offset);
  }

  private onShopScrollStart(event: any): void {
    const scroll = this.toolScroll;
    if (!scroll || this.paused) return;
    scroll.dragging = true;
    scroll.moved = false;
    scroll.velocity = 0;
    scroll.startY = this.toWorldY(event);
    scroll.startOffset = scroll.offset;
  }

  private onShopScrollMove(event: any): void {
    const scroll = this.toolScroll;
    if (!scroll || !scroll.dragging || this.paused) return;
    const y = this.toWorldY(event);
    // 世界坐标 Y 向上：手指上滑（y 增大）再往下看列表，所以偏移随 y 增大。
    const total = y - scroll.startY;
    if (!scroll.moved && Math.abs(total) > 8) {
      scroll.moved = true;
      // 一旦确认为拖动，立刻撤掉按下的行按钮，松手时不会误触购买。
      this.resetPressedButtons();
    }
    if (!scroll.moved) return;
    const next = Math.max(0, Math.min(scroll.maxOffset, scroll.startOffset + total));
    scroll.velocity = scroll.velocity * 0.55 + (next - scroll.offset) * 60 * 0.45;
    this.applyToolScroll(next);
  }

  private onShopScrollEnd(): void {
    const scroll = this.toolScroll;
    if (!scroll || !scroll.dragging) return;
    scroll.dragging = false;
    if (!scroll.moved) scroll.velocity = 0;
  }

  /** 宝箱装备页两列卡片的上下滚动：同一视口拖动两列一起移动。 */
  private applyCardScroll(offset: number): void {
    const scroll = this.cardScroll;
    if (!scroll) return;
    scroll.offset = Math.max(0, Math.min(scroll.maxOffset, offset));
    scroll.content.setPosition(0, scroll.viewportHalf + scroll.offset, 0);
    this.drawToolScrollIndicator(scroll.indicator, scroll.viewportHeight, scroll.contentHeight, scroll.offset);
  }

  private onCardScrollStart(event: any): void {
    const scroll = this.cardScroll;
    if (!scroll || this.paused) return;
    scroll.dragging = true;
    scroll.moved = false;
    scroll.velocity = 0;
    scroll.startY = this.toWorldY(event);
    scroll.startOffset = scroll.offset;
  }

  private onCardScrollMove(event: any): void {
    const scroll = this.cardScroll;
    if (!scroll || !scroll.dragging || this.paused) return;
    const y = this.toWorldY(event);
    const total = y - scroll.startY;
    if (!scroll.moved && Math.abs(total) > 8) {
      scroll.moved = true;
      this.resetPressedButtons();
    }
    if (!scroll.moved) return;
    const next = Math.max(0, Math.min(scroll.maxOffset, scroll.startOffset + total));
    scroll.velocity = scroll.velocity * 0.55 + (next - scroll.offset) * 60 * 0.45;
    this.applyCardScroll(next);
  }

  private onCardScrollEnd(): void {
    const scroll = this.cardScroll;
    if (!scroll || !scroll.dragging) return;
    scroll.dragging = false;
    if (!scroll.moved) scroll.velocity = 0;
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

  private makeInventoryCard(item: SceneInventoryEntryView, cx: number, cy: number, fragments: number, parent: Node = this.uiRoot): Node {
    const node = new Node("InventoryCard:" + item.id);
    node.parent = parent;
    node.setPosition(cx, cy, 0);
    node.addComponent(UITransform).contentSize = new Size(300, 124);
    const g = node.addComponent(Graphics);
    drawPixelCard(g, 300, 124, item.equipped, item.count <= 0);
    const itemAsset = item.slot === "ball"
      ? INVENTORY_BALL_ICONS[item.id] ?? "v05.ball.ember"
      : INVENTORY_PADDLE_ICONS[item.id] ?? "v05.paddle.wooden-tongs";
    if (!this.makeOptionalAssetSprite(itemAsset, node, -118, 30, 46, 46)) this.makeRarityBadge(node, item.rarity, -118, 30, 40, false);
    this.makeRarityBadge(node, item.rarity, -90, 22, 20, false);
    const title = this.makeLabel(item.name, 40, 38, 24, UI_COLOR.text, 200, 30);
    title.node.parent = node; title.node.setPosition(40, 38, 0); title.horizontalAlign = Label.HorizontalAlign.LEFT;
    const meta = this.makeLabel(RARITY_NAMES[item.rarity] + " · 持有 " + item.count, 40, 14, 18, UI_COLOR.muted, 200, 24);
    meta.node.parent = node; meta.node.setPosition(40, 14, 0); meta.horizontalAlign = Label.HorizontalAlign.LEFT;
    // 2026-12-19：点击卡片上半区（图标/名称）弹出皮肤大图预览；不遮挡下方装备/兑换按钮，拖动滚动时不误触发。
    const previewHit = new Node("InventoryPreviewHit");
    previewHit.parent = node;
    previewHit.setPosition(0, 34, 0);
    previewHit.addComponent(UITransform).contentSize = new Size(292, 54);
    previewHit.addComponent(Graphics);
    let previewPointer: number | null = null;
    previewHit.on(Input.EventType.TOUCH_START, (event: any) => {
      if (this.finaleOverlay) return;
      previewPointer = event?.pointerId ?? 0;
    }, this);
    previewHit.on(Input.EventType.TOUCH_END, (event: any) => {
      if (previewPointer !== (event?.pointerId ?? 0)) return;
      previewPointer = null;
      if (this.finaleOverlay || this.cardScroll?.moved) return;
      this.showSkinPreview(item.slot, item.id, item.name);
    }, this);
    previewHit.on(Input.EventType.TOUCH_CANCEL, (event: any) => {
      if (previewPointer === (event?.pointerId ?? 0)) previewPointer = null;
    }, this);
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
    this.lastGuideOnBack = onBack ?? null;
    this.beginScreen("v05.bg.town");
    // 2026-12-16: title gets its own plaque so it does not sink into the wooden backdrop.
    this.makePanel(this.uiRoot, 0, 586, 380, 70, 226);
    this.makeLabel(MVP_TEXT["sys.guide.title"], 0, 586, 32, UI_COLOR.text, 320, 42);
    const tabs: Array<{ id: "win" | "bricks" | "score" | "tools"; label: string }> = [
      { id: "win", label: MVP_TEXT["sys.guide.tab.win"] },
      { id: "bricks", label: MVP_TEXT["sys.guide.tab.bricks"] },
      { id: "score", label: MVP_TEXT["sys.guide.tab.score"] },
      { id: "tools", label: MVP_TEXT["sys.guide.tab.tools"] },
    ];
    // 2026-12-16: two rows of two tabs keep the labels clear of the 9-patch corner studs.
    // 2026-12-17 用户要求：4 个页签压住了标题牌，整体下移并把两行间距重新分配，上下各留出清晰空隙。
    tabs.forEach((tab, index) => {
      const column = index % 2;
      const row = Math.floor(index / 2);
      // 页签原本按 58 设计，但 makeButton 会把低于 96 的按钮抬回 96，两行就叠在一起压住标题牌；
      // 这里显式允许紧凑高度，并按 72 重排，让标题牌、两行页签、内容框之间都留出均匀间距。
      this.makeButton(tab.label, column === 0 ? -156 : 156, GUIDE_TAB_TOP - row * GUIDE_TAB_STEP, 300, GUIDE_TAB_HEIGHT, () => {
        this.guideTab = tab.id;
        this.showGuide(this.lastGuideOnBack ?? undefined);
      }, this.guideTab === tab.id, 18, false, undefined, undefined, "button", undefined, true);
    });
    this.makePanel(this.uiRoot, 0, 60, 660, 540);
    const bodyKey = "sys.guide." + this.guideTab + ".body";
    const body = resolveText(bodyKey);
    const bodyLabel = this.makeLabel(body, 0, 60, 20, UI_COLOR.text, 580, 460);
    bodyLabel.horizontalAlign = Label.HorizontalAlign.LEFT;
    this.makeButton(MVP_TEXT["sys.guide.back"], 0, -300, 420, 88, () => onBack ? onBack() : this.command({ type: "BACK_TO_SHOP" }), true, 24, false, "v05.ui.icon.back");
  }

  private startFinaleOverlay(order: OrderDefinition, result: QualityResult): void {
    // 2026-12-16 用户要求做成“精品卡片”：羊皮卷九宫格外框 + 胡桃木展示台 + 流光刻度光环 + 星级 + 双成绩牌 + 顾客评价条。
    // 入场后一直悬浮，只有玩家点击才收起（见 tick 与 onTouchStart）。
    const overlay = new Node("FinaleOverlay");
    overlay.parent = this.uiRoot;
    overlay.addComponent(UITransform).contentSize = new Size(720, 1280);
    // 2026-12-17 用户要求：点击任意处继续时不能穿透到下一层的继续 / 返回首页按钮。
    // 全屏遮罩直接接收触摸：首次点击只负责收起出炉卡片，事件不会落到下层按钮上。
    overlay.on(Input.EventType.TOUCH_START, () => {
      if (this.finaleOverlay && this.finaleOverlay.elapsed > 0.28) this.finishFinaleOverlay();
    }, this);
    overlay.on(Input.EventType.TOUCH_END, () => {}, this);
    overlay.on(Input.EventType.TOUCH_CANCEL, () => {}, this);
    const g = overlay.addComponent(Graphics);
    g.fillColor = new Color(9, 7, 6, 214);
    g.fillRect(-360, -640, 720, 1280);
    // 幕布暖光和散落金屑（像素四角星）
    g.fillColor = new Color(242, 163, 58, 16);
    g.circle(0, 60, 430);
    g.fill();
    g.fillColor = new Color(255, 226, 163, 14);
    g.circle(0, 60, 320);
    g.fill();
    for (const [sx, sy, size, alpha] of [[-290, 326, 8, 130], [282, 250, 6, 105], [-274, -212, 6, 95], [296, -286, 9, 140], [-312, 74, 5, 85], [318, 128, 6, 100], [252, -390, 5, 90], [-236, 412, 5, 90], [206, 404, 4, 80], [-300, -372, 4, 85]] as const) {
      g.fillColor = new Color(255, 226, 163, alpha);
      g.moveTo(sx, sy + size);
      g.lineTo(sx + size, sy);
      g.lineTo(sx, sy - size);
      g.lineTo(sx - size, sy);
      g.close();
      g.fill();
    }

    const card = new Node("FinaleCard");
    card.parent = overlay;
    card.setPosition(0, 14, 0);
    card.addComponent(UITransform).contentSize = new Size(560, 720);
    const W = 560;
    const H = 720;
    const halfW = W / 2;
    const halfH = H / 2;
    // 卡片投影落在幕布上，避免压住羊皮卷边角。
    g.fillColor = new Color(3, 2, 2, 150);
    g.roundRect(-halfW + 10, 14 - halfH - 16, W, H, 30);
    g.fill();

    // 羊皮卷九宫格外框（游戏首页 v3 对话框素材）；素材缺失时退回手绘羊皮纸。
    const paper = this.makeOptionalAssetSprite("v05.ui.user.homepage-v3.panel.dialog", card, 0, 0, W, H);
    if (!paper) {
      const cg = card.addComponent(Graphics);
      cg.fillColor = new Color(243, 230, 200, 255);
      cg.roundRect(-halfW + 6, -halfH + 6, W - 12, H - 12, 22);
      cg.fill();
      cg.strokeColor = new Color(92, 63, 42, 255);
      cg.lineWidth = 8;
      cg.roundRect(-halfW + 6, -halfH + 6, W - 12, H - 12, 22);
      cg.stroke();
      cg.strokeColor = new Color(201, 138, 60, 255);
      cg.lineWidth = 3;
      cg.roundRect(-halfW + 16, -halfH + 16, W - 32, H - 32, 16);
      cg.stroke();
    }

    // 胡桃木展示台：深深浅浅三层木底 + 双金线 + 四角回纹钉。
    const stage = new Node("FinaleStage");
    stage.parent = card;
    stage.setPosition(0, 104, 0);
    stage.addComponent(UITransform).contentSize = new Size(488, 336);
    const sg = stage.addComponent(Graphics);
    sg.fillColor = new Color(13, 8, 6, 255);
    sg.roundRect(-244, -168, 488, 336, 22);
    sg.fill();
    sg.fillColor = new Color(56, 35, 23, 255);
    sg.roundRect(-237, -161, 474, 322, 18);
    sg.fill();
    sg.fillColor = new Color(30, 18, 12, 255);
    sg.roundRect(-226, -150, 452, 300, 14);
    sg.fill();
    sg.strokeColor = new Color(201, 138, 60, 255);
    sg.lineWidth = 3;
    sg.roundRect(-240, -164, 480, 328, 20);
    sg.stroke();
    sg.strokeColor = new Color(246, 214, 142, 170);
    sg.lineWidth = 2;
    sg.roundRect(-229, -153, 458, 306, 13);
    sg.stroke();
    for (const [sx, sy] of [[-1, 1], [1, 1], [-1, -1], [1, -1]] as const) {
      const cx = sx * 222;
      const cy = sy * 146;
      sg.fillColor = new Color(255, 236, 182, 235);
      sg.rect(sx > 0 ? cx - 24 : cx, sy > 0 ? cy - 5 : cy, 24, 5);
      sg.fill();
      sg.rect(sx > 0 ? cx - 5 : cx, sy > 0 ? cy - 24 : cy, 5, 24);
      sg.fill();
      sg.fillColor = new Color(201, 138, 60, 255);
      sg.rect(sx > 0 ? cx - 10 : cx - 2, sy > 0 ? cy - 10 : cy - 2, 12, 12);
      sg.fill();
    }

    // 器物背后的流光环：三圈暖光 + 刻度金环 + 16 道柔光 + 四颗菱形星屑，随 tick 缓慢旋转呼吸。
    const aura = new Node("FinaleAura");
    aura.parent = card;
    aura.setPosition(0, 104, 0);
    aura.addComponent(UITransform).contentSize = new Size(360, 360);
    const ag = aura.addComponent(Graphics);
    ag.fillColor = new Color(242, 163, 58, 24);
    ag.circle(0, 0, 160);
    ag.fill();
    ag.fillColor = new Color(255, 226, 163, 32);
    ag.circle(0, 0, 126);
    ag.fill();
    ag.fillColor = new Color(255, 236, 190, 46);
    ag.circle(0, 0, 92);
    ag.fill();
    for (let i = 0; i < 16; i++) {
      const angle = (i / 16) * Math.PI * 2;
      const outer = i % 2 === 0 ? 164 : 144;
      const half = i % 2 === 0 ? 0.05 : 0.032;
      const inner = 88;
      ag.fillColor = new Color(255, 232, 176, i % 2 === 0 ? 34 : 22);
      ag.moveTo(Math.cos(angle - half) * inner, Math.sin(angle - half) * inner);
      ag.lineTo(Math.cos(angle) * outer, Math.sin(angle) * outer);
      ag.lineTo(Math.cos(angle + half) * inner, Math.sin(angle + half) * inner);
      ag.close();
      ag.fill();
    }
    ag.strokeColor = new Color(246, 214, 142, 120);
    ag.lineWidth = 2;
    ag.circle(0, 0, 132);
    ag.stroke();
    ag.fillColor = new Color(255, 226, 163, 170);
    for (let i = 0; i < 24; i++) {
      const angle = (i / 24) * Math.PI * 2;
      const inner = i % 3 === 0 ? 120 : 124;
      const outer = 136;
      const half = i % 3 === 0 ? 0.022 : 0.012;
      ag.moveTo(Math.cos(angle - half) * inner, Math.sin(angle - half) * inner);
      ag.lineTo(Math.cos(angle) * outer, Math.sin(angle) * outer);
      ag.lineTo(Math.cos(angle + half) * inner, Math.sin(angle + half) * inner);
      ag.close();
      ag.fill();
    }
    for (let i = 0; i < 4; i++) {
      const angle = Math.PI / 4 + i * Math.PI / 2;
      const px = Math.cos(angle) * 152;
      const py = Math.sin(angle) * 152;
      ag.fillColor = new Color(255, 236, 190, 220);
      ag.moveTo(px, py + 6);
      ag.lineTo(px + 4, py);
      ag.lineTo(px, py - 6);
      ag.lineTo(px - 4, py);
      ag.close();
      ag.fill();
    }

    // 成品器物 + 星级（在展示台内）
    const wareId = order.assetId ?? resolveOrderAssetId(order.id);
    this.makeAssetSprite(wareId, card, 0, 104, 190, 190);
    this.makeStarRating(card, GRADE_STAR_COUNTS[result.grade], 4, 0, -32, 32, GRADE_STAR_COLORS[result.grade]);

    // 佳作名称（墨色压羊皮纸）+ 细分隔线
    const divider = new Node("FinaleDivider");
    divider.parent = card;
    divider.setPosition(0, -78, 0);
    divider.addComponent(UITransform).contentSize = new Size(420, 12);
    const dg = divider.addComponent(Graphics);
    dg.fillColor = new Color(138, 98, 68, 130);
    dg.rect(-176, -1, 156, 2);
    dg.fill();
    dg.rect(20, -1, 156, 2);
    dg.fill();
    dg.fillColor = new Color(201, 138, 60, 235);
    dg.moveTo(0, 7);
    dg.lineTo(8, 0);
    dg.lineTo(0, -7);
    dg.lineTo(-8, 0);
    dg.close();
    dg.fill();
    const nameLabel = createPixelLabel(card, order.name, 0, -115, { fontSize: 38, color: UI_COLOR.text, width: 460, height: 50 });
    nameLabel.font = this.assets.getFont("font.title");

    // 两块成绩牌：本炉品质 / 交付炉钱
    const makeChip = (x: number, caption: string, value: string, withCoin: boolean) => {
      const chipNode = new Node("FinaleChip");
      chipNode.parent = card;
      chipNode.setPosition(x, -190, 0);
      chipNode.addComponent(UITransform).contentSize = new Size(214, 84);
      if (!this.makeOptionalAssetSprite("v05.ui.user.homepage-v3.panel.compact", chipNode, 0, 0, 214, 84)) {
        const cg = chipNode.addComponent(Graphics);
        cg.fillColor = new Color(243, 230, 200, 235);
        cg.roundRect(-107, -42, 214, 84, 14);
        cg.fill();
        cg.strokeColor = new Color(138, 98, 68, 230);
        cg.lineWidth = 3;
        cg.roundRect(-105, -40, 210, 80, 12);
        cg.stroke();
      }
      const cap = createPixelLabel(chipNode, caption, 0, 20, { fontSize: 18, color: UI_COLOR.muted, width: 190, height: 24 });
      cap.font = this.assets.getFont("font.body");
      const val = createPixelLabel(chipNode, value, withCoin ? 16 : 0, -13, { fontSize: 30, color: UI_COLOR.price, width: withCoin ? 118 : 180, height: 38 });
      val.font = this.assets.getFont("font.title");
      if (withCoin) this.makeOptionalAssetSprite("v05.ui.icon.coin", chipNode, -64, -13, 32, 32);
    };
    makeChip(-116, "本炉品质", result.score + " 分", false);
    makeChip(116, "交付炉钱", "+" + result.price, true);

    // 顾客评价条：深胡桃木底 + 双金线 + 四角金钉 + 头像
    const quote = new Node("FinaleQuote");
    quote.parent = card;
    quote.setPosition(0, -288, 0);
    quote.addComponent(UITransform).contentSize = new Size(424, 96);
    const qg = quote.addComponent(Graphics);
    qg.fillColor = new Color(58, 40, 28, 242);
    qg.roundRect(-212, -48, 424, 96, 16);
    qg.fill();
    qg.strokeColor = new Color(201, 138, 60, 235);
    qg.lineWidth = 3;
    qg.roundRect(-210, -46, 420, 92, 14);
    qg.stroke();
    qg.strokeColor = new Color(246, 214, 142, 105);
    qg.lineWidth = 1;
    qg.roundRect(-203, -39, 406, 78, 11);
    qg.stroke();
    qg.fillColor = new Color(255, 236, 182, 230);
    for (const [px, py] of [[-198, 38], [190, 38], [-198, -46], [190, -46]] as const) {
      qg.rect(px, py, 8, 8);
      qg.fill();
    }
    this.makeAssetSprite(V05_CUSTOMER_ASSETS[order.customerId], quote, -166, 0, 80, 80);
    const lineKey = "sys.finale.line." + result.grade;
    const lineLabel = createPixelLabel(quote, resolveText(lineKey), 44, 0, { fontSize: 21, color: pixelColor(TITLE_FLAME_RECIPE.flameCore), width: 312, height: 72 });
    lineLabel.font = this.assets.getFont("font.body");

    // 顶部喜报牌匾（红金牌匾素材压住卡片上沿，缺失时退回自绘横幅）
    if (!this.makeOptionalAssetSprite("v05.ui.user.homepage-v3.plaque", card, 0, 326, 424, 84)) {
      const banner = new Node("FinaleBanner");
      banner.parent = card;
      banner.setPosition(0, 326, 0);
      banner.addComponent(UITransform).contentSize = new Size(424, 84);
      const bg = banner.addComponent(Graphics);
      bg.fillColor = new Color(120, 52, 26, 255);
      bg.roundRect(-212, -42, 424, 84, 14);
      bg.fill();
      bg.strokeColor = new Color(246, 214, 142, 255);
      bg.lineWidth = 4;
      bg.roundRect(-207, -37, 414, 74, 11);
      bg.stroke();
    }
    const gradeNames = { coarse: "粗品", good: "良品", fine: "精品", divine: "神品" } as const;
    const bannerTitle = createPixelLabel(card, gradeNames[result.grade] + "出炉", 0, 326, { fontSize: 36, color: UI_COLOR.primaryText, width: 360, height: 48 });
    bannerTitle.font = this.assets.getFont("font.title");

    const hint = createPixelLabel(overlay, MVP_TEXT["sys.finale.hint"], 0, -388, { fontSize: 20, color: pixelColor(TITLE_FLAME_RECIPE.flameCore), width: 460, height: 32 });
    hint.font = this.assets.getFont("font.body");
    card.setScale(0.5, 0.5, 1);
    this.finaleOverlay = { elapsed: 0, node: overlay, card, aura, hint, restY: 14 };
  }

  private finishFinaleOverlay(): void {
    const f = this.finaleOverlay;
    if (!f) return;
    this.finaleOverlay = null;
    if (f.node?.isValid) f.node.destroy();
  }

  private finishChoiceRoulette(): void {
    const r = this.choiceRoulette;
    if (!r) return;
    this.choiceRoulette = null;
    if (r.overlay?.isValid) r.overlay.destroy();
    for (const node of r.cardNodes) if (node?.isValid) node.active = true;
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
    // 2026-12-16 用户要求：每个炉具框加高到 94，放不下就下拉滚动。列表放进带遮罩的滚动视口，上下拖动查看全部 8 件炉具。
    this.makePanel(this.uiRoot, 0, 70, 620, 700, 226);
    this.makeLabel(MVP_TEXT["sys.shop.tools"], 0, 384, 30, UI_COLOR.text, 560, 40);
    const sortedTools = [...tools].sort((a, b) => a.price - b.price);
    const scrollSpec = SHOP_TOOL_SCROLL;
    const viewport = new Node("ShopToolViewport");
    viewport.parent = this.uiRoot;
    viewport.setPosition(scrollSpec.viewport.x, scrollSpec.viewport.y, 0);
    viewport.addComponent(UITransform).contentSize = new Size(scrollSpec.viewport.width, scrollSpec.viewport.height);
    // 引擎运行时导出名是 MaskComponent（cc.d.ts 才把 Mask 作为别名）；用 MaskComponent 才能保证 Web 与抖音包都拿到组件类。
    const mask = viewport.addComponent(MaskComponent);
    mask.type = MaskComponent.Type.GRAPHICS_RECT;
    // 行按钮会把触摸事件冒泡到视口节点；在视口上统一接触摸，拖到哪一行都不会被按钮吞掉。
    viewport.on(Input.EventType.TOUCH_START, (event: any) => this.onShopScrollStart(event), this);
    viewport.on(Input.EventType.TOUCH_MOVE, (event: any) => this.onShopScrollMove(event), this);
    viewport.on(Input.EventType.TOUCH_END, () => this.onShopScrollEnd(), this);
    viewport.on(Input.EventType.TOUCH_CANCEL, () => this.onShopScrollEnd(), this);
    const content = new Node("ShopToolContent");
    content.parent = viewport;
    const rowPitch = scrollSpec.rowHeight + scrollSpec.rowGap;
    const contentHeight = sortedTools.length * scrollSpec.rowHeight + Math.max(0, sortedTools.length - 1) * scrollSpec.rowGap;
    const viewportHalf = scrollSpec.viewport.height / 2;
    content.setPosition(0, viewportHalf, 0);
    sortedTools.forEach((tool, index) => {
      const owned = unlockedToolIds.indexOf(tool.id) >= 0;
      const affordable = coins >= tool.price;
      const row = this.makeButton("", 0, 0, scrollSpec.rowWidth, scrollSpec.rowHeight, () => this.command({ type: "UNLOCK_TOOL", toolId: tool.id }), false, 18, owned || !affordable, undefined, undefined, "card");
      row.parent = content;
      row.setPosition(0, -(scrollSpec.rowHeight / 2 + index * rowPitch), 0);
      this.makeAssetSprite(V05_TOOL_ASSETS[tool.id], row, -228, 2, 52, 52);
      const title = this.makeLabel(tool.name + " · " + tool.price + " 炉钱", 0, 0, 22, UI_COLOR.text, 312, 30);
      title.node.parent = row; title.node.setPosition(-32, 24, 0); title.horizontalAlign = Label.HorizontalAlign.LEFT;
      const status = this.makeLabel(owned ? "已置办" : affordable ? "可置办" : "炉钱不足", 0, 0, 17, UI_COLOR.text, 104, 26);
      status.node.parent = row; status.node.setPosition(194, 24, 0); status.horizontalAlign = Label.HorizontalAlign.RIGHT;
      const summary = resolveText("sys.shop.tool." + tool.id);
      const effect = this.makeLabel(summary === "sys.shop.tool." + tool.id ? tool.description : summary, 0, 0, 18, UI_COLOR.text, 420, 26);
      effect.node.parent = row; effect.node.setPosition(14, -18, 0); effect.horizontalAlign = Label.HorizontalAlign.LEFT;
    });
    const indicator = new Node("ShopScrollIndicator");
    indicator.parent = viewport;
    indicator.setPosition(scrollSpec.viewport.width / 2 - 14, 0, 0);
    indicator.addComponent(UITransform).contentSize = new Size(10, scrollSpec.viewport.height);
    const indicatorGraphics = indicator.addComponent(Graphics);
    this.drawToolScrollIndicator(indicatorGraphics, scrollSpec.viewport.height, contentHeight, 0);
    this.toolScroll = {
      content,
      indicator: indicatorGraphics,
      offset: 0,
      maxOffset: Math.max(0, contentHeight - scrollSpec.viewport.height),
      viewportHalf,
      viewportHeight: scrollSpec.viewport.height,
      contentHeight,
      top: scrollSpec.viewport.y + viewportHalf,
      bottom: scrollSpec.viewport.y - viewportHalf,
      velocity: 0,
      dragging: false,
      startY: 0,
      startOffset: 0,
      moved: false,
    };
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
    // 2026-12-16 用户要求：设置页不再显示侧边栏入口；宿主复访能力仍保留在运行时与平台层。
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
    // 2026-12-17 用户要求重排：上面一侧放顾客与委托语。
    this.makeAssetSprite(V05_CUSTOMER_ASSETS[order.customerId], this.uiRoot, commission.x - 236, commission.y + 146, DISPLAY_SIZE_SPEC.pages.P07.customer, DISPLAY_SIZE_SPEC.pages.P07.customer);
    const request = this.makeLabel(this.breakOrderRequest(order.requestText ?? orderText(order, "reason")), 0, 0, 24, UI_COLOR.text, 420, 120);
    request.node.parent = this.uiRoot; request.node.setPosition(62, commission.y + 160, 0); request.horizontalAlign = Label.HorizontalAlign.LEFT; request.verticalAlign = Label.VerticalAlign.TOP;
    // 2026-12-19 用户反馈器物、品级、刷新按钮挤在右侧太丑：改为左器物（淡色月洞托底）+ 右竖列（品级在上、刷新在下），留白均衡且互不压叠。
    const wareX = -122;
    const wareY = commission.y - 44;
    const sideX = 122;
    this.makeOrderIntroWareHalo(wareX, wareY);
    if (order.assetId) this.makeAssetSprite(order.assetId, this.uiRoot, wareX, wareY, DISPLAY_SIZE_SPEC.pages.P07.ware, DISPLAY_SIZE_SPEC.pages.P07.ware);
    else this.drawWareGlyph(order.id, wareX, wareY, DISPLAY_SIZE_SPEC.pages.P07.ware);
    this.makeRarityBadge(this.uiRoot, order.rarity ?? "normal", sideX, wareY + 48, 56, true);
    // 2026-12-17：同一张场景订单可刷新品级，收集图鉴中不同品级的外观；按场景扣铜钱（2/4/6/8/10）。
    if (order.sceneId) {
      const rerollCost = getSceneOrderRerollCost(order.sceneId);
      this.makeButton(formatText(MVP_TEXT["sys.order.rerollCost"], { cost: rerollCost }), sideX, wareY - 54, 184, 60, () => this.command({ type: "REROLL_SCENE_ORDER_RARITY", orderId: order.id }), false, 20, false, undefined, undefined, "compact", "md", true);
    }
    const info = p05ScreenRect(P07_ORDER_INTRO_LAYOUT.info);
    this.makePanel(this.uiRoot, info.x, info.y, info.width, info.height, 250, false, "v05.ui.pilot.order.panel.dialog");
    const ware = this.makeLabel(formatText(MVP_TEXT["sys.order.intro.ware"], { ware: order.name }), 0, 0, 24, UI_COLOR.text, 560, 32);
    ware.node.setPosition(info.x, info.y + 81, 0);
    const base = this.makeLabel(formatText(MVP_TEXT["sys.order.intro.base"], { price: order.basePrice }), 0, 0, 24, UI_COLOR.muted, 560, 32);
    base.node.setPosition(info.x, info.y + 27, 0);
    const goal = this.makeLabel(formatText(MVP_TEXT["sys.order.intro.goal"], { goal: orderText(order, "goal") }), 0, 0, 24, UI_COLOR.text, 560, 32);
    goal.node.setPosition(info.x, info.y - 27, 0);
    const tags = this.makeLabel((order.buildTag ? "推荐打法：" + resolveText("sys.scene.build." + order.buildTag) + " · " : "") + RARITY_NAMES[order.rarity ?? "normal"] + "订单", 0, 0, 24, UI_COLOR.muted, 560, 32);
    tags.node.setPosition(info.x, info.y - 81, 0);
    const primary = p05ScreenRect(P07_ORDER_INTRO_LAYOUT.primary);
    this.makeButton(MVP_TEXT["sys.order.intro.confirm"], primary.x, primary.y, primary.width, primary.height, () => this.command({ type: "CONFIRM_ORDER" }), true, 24, false, undefined, "v05.ui.pilot.order.button.primary");
  }

  /** 2026-12-19：订单详情页器物背后的淡色「月洞」底纹（像素阶梯圆），把器物与品级/刷新区从整片纸面上托出来。 */
  private makeOrderIntroWareHalo(x: number, y: number): void {
    const node = new Node("OrderIntroWareHalo");
    node.parent = this.uiRoot;
    node.setPosition(x, y, 0);
    node.addComponent(UITransform).contentSize = new Size(224, 224);
    const g = node.addComponent(Graphics);
    const paperShade = pixelColor(V3_SEMANTIC_COLOR["v3.surface.paperShade"]);
    const paperDeep = pixelColor(V3_SEMANTIC_COLOR["v3.surface.paperDeep"]);
    const disc = (radius: number, color: Color): void => {
      const snappedRadius = Math.floor(radius / 6) * 6;
      g.fillColor = color;
      for (let row = -snappedRadius; row < snappedRadius; row += 6) {
        const mid = row + 3;
        const rawHalf = Math.sqrt(Math.max(0, snappedRadius * snappedRadius - mid * mid));
        const half = Math.max(6, Math.round(rawHalf / 6) * 6);
        g.rect(-half, row, half * 2, 6);
      }
      g.fill();
    };
    disc(108, withAlpha(paperDeep, 0.42));
    disc(102, withAlpha(paperShade, 0.9));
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
    this.lastToolSelect = { order, tools, selectedToolId };
    const L = P08_TOOL_SELECT_LAYOUT;
    const cellCount = L.grid.columns * L.grid.rows;
    // 全部炉具（最多 8 件）与“不带炉具”一起铺进 3×3 格子，全部直接可见。
    const cellTools: Array<FurnaceToolDefinition | null> = [null, ...tools].slice(0, cellCount);
    cellTools.forEach((tool, index) => {
      const column = index % L.grid.columns;
      const row = Math.floor(index / L.grid.columns);
      const rect = p05ScreenRect({
        x: L.grid.x + column * (L.grid.cellWidth + L.grid.gapX),
        y: L.grid.y + row * (L.grid.cellHeight + L.grid.gapY),
        width: L.grid.cellWidth,
        height: L.grid.cellHeight,
      });
      const selected = tool ? selectedToolId === tool.id : selectedToolId === null;
      const node = this.makeButton("", rect.x, rect.y, rect.width, rect.height, () => this.command(tool ? { type: "SELECT_TOOL", toolId: tool.id } : { type: "SELECT_TOOL" }), false, 1, false, undefined, selected ? "v05.ui.v3.ticket.selected" : "v05.ui.v3.ticket.normal", "button");
      const baseLabel = node.getChildByName("ButtonLabel")?.getComponent(Label);
      if (baseLabel) baseLabel.node.active = false;
      if (tool) {
        this.makeAssetSprite(V05_TOOL_ASSETS[tool.id], node, 0, L.cellIconY, 48, 48);
        const name = this.makeLabel(tool.name, 0, 0, 22, UI_COLOR.text, rect.width - 20, 30);
        name.node.parent = node; name.node.setPosition(0, L.cellLabelY, 0);
      } else {
        const noneName = this.makeLabel(MVP_TEXT["sys.tool.none"], 0, 0, 22, UI_COLOR.text, rect.width - 20, 32);
        noneName.node.parent = node; noneName.node.setPosition(0, 0, 0);
      }
      if (selected) this.markSelectedToolRow(node, rect.width, rect.height, rect.height / 2 - 26);
    });
    // 选中炉具的“得 / 失”统一显示在下方说明区，8 件炉具共用，不挤压、不遮挡。
    const detail = p05ScreenRect(L.detail);
    this.makePanel(this.uiRoot, detail.x, detail.y, detail.width, detail.height);
    if (selectedTool) {
      this.makeLabel(selectedTool.name, 0, detail.y + 52, 24, UI_COLOR.text, detail.width - 60, 32);
      this.makeLabel("得：" + resolveText("tool." + selectedTool.id + ".benefit"), 0, detail.y + 8, 18, UI_COLOR.muted, detail.width - 56, 44);
      this.makeLabel("失：" + resolveText("tool." + selectedTool.id + ".cost"), 0, detail.y - 40, 18, UI_COLOR.muted, detail.width - 56, 44);
    } else {
      this.makeLabel(MVP_TEXT["sys.tool.none"], 0, detail.y + 14, 24, UI_COLOR.text, detail.width - 60, 32);
      this.makeLabel(MVP_TEXT["sys.tool.noneHint"], 0, detail.y - 26, 18, UI_COLOR.muted, detail.width - 56, 32);
    }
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
    const tag = this.makeLabel(MVP_TEXT["sys.tool.selected"], 0, 0, 18, UI_COLOR.price, 68, 26);
    tag.node.parent = node;
    tag.node.setPosition(width / 2 - 40, tagY, 0);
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
    const tutorialActive = Boolean(snapshot.orderId?.startsWith("scene-lantern-street-1-"));
    if (this.mode !== "round") {
      this.clearUI();
      this.mode = "round";
      // 2026-12-18：注意 clearUI 会重置 tutorialOrderActive，必须在清 UI 之后再恢复，否则新手指引永远不触发。
      this.tutorialOrderActive = tutorialActive;
      this.hudRoundNumber = roundNumber;
      this.lastPaddleX = renderState.paddleX;
      this.paddleTiltAngle = 0;
      this.ensureHud(snapshot);
      if (this.tutorialOrderActive) this.showTutorialHint("drag");
    } else {
      this.tutorialOrderActive = tutorialActive;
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
    const cardNodes: Node[] = [];
    cards.forEach((card, index) => {
      // 2026-12-17 用户要求：四张改炉卡的字体和图标必须一样大。标题与说明拆成两行独立标签，
      // 统一字号/列宽，长说明自动换行，不再因为文案长短把某些卡的字缩得更小。
      const cardNode = this.makeButton(
        "", 0, top - index * spacing, 620, fourCards ? 120 : 154,
        () => this.command({ type: "CHOOSE_CARD", cardId: card.id }), index === 0, PIXEL_FONT.body, false, V05_CARD_ASSETS[card.id],
        undefined, "button", undefined, false, undefined, CHOICE_CARD_COLUMNS,
      );
      const baseLabel = cardNode.getChildByName("ButtonLabel")?.getComponent(Label);
      if (baseLabel) baseLabel.node.active = false;
      const titleFont = fourCards ? 24 : 28;
      const descFont = fourCards ? 17 : 20;
      const title = createPixelLabel(cardNode, card.name, 54, fourCards ? 29 : 40, { fontSize: titleFont, color: UI_COLOR.primaryText, width: 460, height: fourCards ? 32 : 38, overflow: "shrink" });
      title.font = this.assets.getFont("font.body");
      title.horizontalAlign = Label.HorizontalAlign.LEFT;
      const desc = createPixelLabel(cardNode, card.benefit + "｜" + card.cost, 54, fourCards ? -20 : -28, { fontSize: descFont, color: UI_COLOR.primaryText, width: 460, height: fourCards ? 56 : 78, overflow: "wrap" });
      desc.font = this.assets.getFont("font.body");
      desc.horizontalAlign = Label.HorizontalAlign.LEFT;
      cardNodes.push(cardNode);
    });
    // 2026-12-16: roulette-style spin before the offered cards settle (result is already locked by the simulation).
    if (!this.reducedEffects && cards.length > 0) {
      cardNodes.forEach((node) => { node.active = false; });
      const overlay = new Node("ChoiceRoulette");
      overlay.parent = this.uiRoot;
      overlay.addComponent(UITransform).contentSize = new Size(620, 300);
      overlay.setPosition(0, 60, 0);
      const g = overlay.addComponent(Graphics);
      g.fillColor = new Color(34, 24, 18, 235);
      g.roundRect(-300, -140, 600, 280, 18);
      g.fill();
      g.strokeColor = UI_COLOR.primary;
      g.lineWidth = 4;
      g.roundRect(-300, -140, 600, 280, 18);
      g.stroke();
      const spinLabel = createPixelLabel(overlay, "抽卡中…", 0, 20, { fontSize: 34, color: UI_COLOR.price, width: 540, height: 60 });
      spinLabel.font = this.assets.getFont("font.title");
      const hint = createPixelLabel(overlay, "抽奖轮转动中，点击跳过", 0, -60, { fontSize: 18, color: UI_COLOR.muted, width: 540, height: 30 });
      hint.font = this.assets.getFont("font.body");
      let skipNode: Node | null = null;
      this.choiceRoulette = {
        elapsed: 0,
        duration: 1.2,
        overlay,
        skipNode,
        spinLabel,
        cardNodes,
        names: ["球数 +1", "威力 +1", "挡板长度 +20%", "球数 +1 · 连击窗口 +1 秒", "炉热获取 +30%", "余火 +1"],
        cursor: 0,
      };
    }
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
      const L = P16_SETTLEMENT_LAYOUT;
      // 2026-12-16：整个结算内容收进同一块大框并逐层留白，分享与继续按钮整体放在框下，不再压住边线。
      this.makePanel(this.uiRoot, L.panel.x, L.panel.y, L.panel.width, L.panel.height);
      const settlementWareId = order.assetId ?? resolveOrderAssetId(order.id);
      this.makeAssetSprite(settlementWareId, this.uiRoot, 0, L.wareY, DISPLAY_SIZE_SPEC.pages.P16.ware, DISPLAY_SIZE_SPEC.pages.P16.ware);
      this.makeLabel(clear ? MVP_TEXT["sys.result.clear"] : "这一炉没成", 0, L.titleY, 42, clear ? UI_COLOR.price : UI_COLOR.danger, 600, 56);
      this.makeStarRating(this.uiRoot, GRADE_STAR_COUNTS[result.grade], 4, 0, L.starsY, 24, GRADE_STAR_COLORS[result.grade]);
      this.makePanel(this.uiRoot, L.score.leftX, L.score.y, L.score.width, L.score.height);
      this.makePanel(this.uiRoot, L.score.rightX, L.score.y, L.score.width, L.score.height);
      this.makeLabel("本炉得分", L.score.leftX, L.score.y + 24, PIXEL_FONT.caption, UI_COLOR.text, 240, 28);
      this.makeLabel(String(result.score), L.score.leftX, L.score.y - 24, 34, UI_COLOR.price, 240, 42);
      this.makeLabel("交付炉钱", L.score.rightX, L.score.y + 24, PIXEL_FONT.caption, UI_COLOR.text, 240, 28);
      this.makeLabel("+" + result.price, L.score.rightX, L.score.y - 24, 34, UI_COLOR.price, 240, 42);
      // 2026-12-16: settlement shows the five quality items with earned/max so 100 points is explainable.
      this.makePanel(this.uiRoot, L.breakdown.x, L.breakdown.y, L.breakdown.width, L.breakdown.height);
      const breakdownLabels: Record<string, string> = {
        completion: MVP_TEXT["sys.result.breakdown.completion"],
        fireLeft: MVP_TEXT["sys.result.breakdown.fireLeft"],
        combo: MVP_TEXT["sys.result.breakdown.combo"],
        eye: MVP_TEXT["sys.result.breakdown.eye"],
        time: MVP_TEXT["sys.result.breakdown.time"],
      };
      const breakdown = result.breakdown ?? [];
      // 2026-12-18：短指标（完成度 / 余火 / 火眼砖 / 用时）合并成一行，连击因带“最高…封顶…”说明单独一行。
      const shortMetrics: string[] = [];
      let comboLine = "";
      breakdown.forEach((item, index) => {
        const earned = Math.round(item.earned);
        if (item.key === "combo") {
          const suffix = "（最高 " + (result.comboRaw ?? result.maxCombo) + " 连击，封顶 " + COMBO_SCORE_CAP + "）";
          comboLine = breakdownLabels[item.key] + " " + earned + "/" + item.max + suffix;
        } else {
          shortMetrics.push(breakdownLabels[item.key] + " " + earned + "/" + item.max);
        }
        void index;
      });
      if (shortMetrics.length > 0) {
        this.makeLabel(shortMetrics.join(" · "), 0, L.breakdownRow1Y, L.breakdownFont, UI_COLOR.text, L.breakdownWidth, 34);
      }
      if (comboLine) {
        this.makeLabel(comboLine, 0, L.breakdownRow2Y, L.breakdownFont, UI_COLOR.text, L.breakdownWidth, 34);
      }
      this.makeLabel("火眼砖＝带红色火纹的器坯，一击就碎，必定掉落道具", 0, L.breakdownHintY, L.breakdownHintFont, UI_COLOR.muted, L.breakdownHintWidth, 28);
      // 2026-12-18：重玩史诗/神话订单拿到 90 分以上时，在结算页说明额外获得的碎片。
      if (details.replayFragments && details.replayFragments > 0) {
        this.makeLabel("重玩高分奖励 · 碎片 +" + details.replayFragments, 0, L.breakdown.y - 116, 18, UI_COLOR.price, 520, 24);
      }
      // 2026-12-16: customer line gets its own strip tall enough for the 112px avatar without spilling over the frame.
      this.makePanel(this.uiRoot, L.customer.x, L.customer.y, L.customer.width, L.customer.height);
      this.makeAssetSprite(V05_CUSTOMER_ASSETS[order.customerId], this.uiRoot, L.customerAvatarX, L.customer.y, DISPLAY_SIZE_SPEC.pages.P16.customer, DISPLAY_SIZE_SPEC.pages.P16.customer);
      this.makeLabel(clear ? (order.deliveryText ?? MVP_TEXT["sys.scene.resultClear"]) : MVP_TEXT["sys.scene.resultFail"], L.customerTextX, L.customer.y, L.customerTextFont, UI_COLOR.text, L.customerTextWidth, L.customerTextHeight);
      this.makeButton(MVP_TEXT["sys.result.share"], L.share.x, L.share.y, L.share.width, L.share.height, () => this.command({ type: "SHARE_RESULT" }), false, PIXEL_FONT.body, false, "v05.ui.icon.share", "compact:paper", "compact", "md", true, undefined, { fontSize: PIXEL_FONT.body, paddingX: 16, gap: 8, iconSize: 28 });
      const continueSceneId = order.sceneId;
      this.makeButton("继续", L.primary.x, L.primary.y, L.primary.width, L.primary.height, () => this.command({ type: "OPEN_SCENE_ORDERS", sceneId: continueSceneId }), true, 25);
      this.makeButton("返回首页", L.secondary.x, L.secondary.y, L.secondary.width, L.secondary.height, () => this.command({ type: "BACK_TO_SHOP" }), false, 23);
      if (clear) this.startFinaleOverlay(order, result);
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

  showCodexV05(entries: GrayboxCodexEntry[], sets: GrayboxCodexSetView[], selectedSkin: string, onBack?: () => void, keepTab = false, paddleLook = "default", availablePaddleLooks: string[] = ["default"]): void {
    this.codexEntries = entries;
    this.codexSets = sets;
    this.codexSelectedSkin = selectedSkin;
    this.codexPaddleLook = paddleLook;
    this.codexSelectedLook = paddleLook;
    this.codexAvailablePaddleLooks = availablePaddleLooks.length > 0 ? availablePaddleLooks : ["default"];
    this.codexOnBack = onBack;
    // 2026-12-16：从“套装奖励”页点套装切换外观会触发整页刷新，keepTab=true 时保留当前页签，不再跳回器物页。
    if (!keepTab) this.codexTab = "wares";
    if (!keepTab || !this.codexSelectedId) this.codexSelectedId = entries.find((entry) => entry.collected)?.id ?? entries.find((entry) => entry.seen)?.id ?? entries[0]?.id ?? "";
    this.renderCodex();
  }

  private renderCodex(): void {
    this.beginScreen("v05.bg.town", 0);
    const totalVariants = this.codexEntries.length * 5;
    const collectedVariants = this.codexEntries.reduce((sum, entry) => sum + (["normal", "fine", "rare", "epic", "mythic"] as const).filter((rarity) => (entry.rarities[rarity]?.clears ?? 0) > 0).length, 0);
    const back = p05ScreenRect(P17_CODEX_LAYOUT.back);
    this.makeRoundIconButton("back", back.x, back.y, back.width, () => this.codexOnBack ? this.codexOnBack() : this.command({ type: "BACK_TO_SHOP" }));
    const plaque = p05ScreenRect(P17_CODEX_LAYOUT.plaque);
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
        const cellRarity = this.highestClearedRarity(entry.rarities);
        // 2026-12-18：普通和精良同样有彩铅淡彩底，不再只有稀有以上才有颜色。
        const cellHasGlow = Boolean(entry.seen && cellRarity);
        if (entry.seen && cellRarity) this.addCodexRarityGlow(node, 0, 0, cellRarity, "cell", index * 1.7, selected);
        if (entry.seen && entry.assetId) this.makeAssetSprite(entry.assetId, node, 0, 16, 40, 40);
        else if (entry.seen) {
          const sprite = this.makeAssetSprite(entry.assetId ?? resolveCodexAssetId(entry.id), node, 0, 16, 40, 40);
          if (!sprite.spriteFrame) this.makeLabel("器", 0, 16, 24, UI_COLOR.muted, 48, 40);
        }
        // 浅色粉彩底上直接用该品级的深色铅笔字色，不再使用暖白字 + 深描边。
        const nameColor = cellHasGlow && cellRarity ? CODEX_RARITY_GRADIENT[cellRarity].ink : entry.seen ? UI_COLOR.text : UI_COLOR.muted;
        const name = this.makeLabel(entry.seen ? entry.name : "未发现", 0, -24, 24, nameColor, 104, 32);
        name.node.parent = node; name.node.setPosition(0, -24, 0);
      });
      const selected = this.codexEntries.find((entry) => entry.id === this.codexSelectedId) ?? this.codexEntries[0];
      if (selected) {
        const detail = p05ScreenRect(P17_CODEX_LAYOUT.detail);
        this.makePanel(this.uiRoot, detail.x, detail.y, detail.width, detail.height);
        const selectedTopRarity = this.highestClearedRarity(selected.rarities);
        if (selected.seen && selectedTopRarity) this.addCodexRarityGlow(this.uiRoot, 0, detail.y, selectedTopRarity, "detail", 0.7);
        if (!selected.seen) this.makeLabel("？", -220, detail.y + 24, 52, UI_COLOR.muted, 120, 90);
        else if (selected.assetId) this.makeAssetSprite(selected.assetId, this.uiRoot, -220, detail.y + 24, DISPLAY_SIZE_SPEC.pages.P17.ware, DISPLAY_SIZE_SPEC.pages.P17.ware);
        else this.drawWareGlyph(selected.itemId ?? selected.wareId ?? selected.id, -220, detail.y + 24, DISPLAY_SIZE_SPEC.pages.P17.ware);
        const title = this.makeLabel(selected.seen ? selected.name : "未发现", 40, detail.y + 116, PIXEL_FONT.body, UI_COLOR.text, 360, 32);
        title.horizontalAlign = Label.HorizontalAlign.LEFT;
        const status = this.makeLabel(!selected.seen ? "尚未发现 · 暂无收集记录" : selected.collected ? "已收集 · 成功交付过" : "已发现 · 尚未成功交付", 40, detail.y + 76, PIXEL_FONT.body, UI_COLOR.text, 360, 32);
        status.horizontalAlign = Label.HorizontalAlign.LEFT;
        // 2026-12-18：详情页「最高稀有度」文字改用对应品级的深色彩铅字色，普通/精良也有颜色区分。
        const rarityColor = selectedTopRarity ? CODEX_RARITY_GRADIENT[selectedTopRarity].ink : UI_COLOR.muted;
        const rarity = this.makeLabel(selected.highestRarity ? "最高稀有度：" + RARITY_NAMES[selected.highestRarity] : "最高稀有度：暂无", 40, detail.y + 36, 24, rarityColor, 360, 32);
        rarity.horizontalAlign = Label.HorizontalAlign.LEFT;
        const rarities: DailyOrderView["rarity"][] = ["normal", "fine", "rare", "epic", "mythic"];
        rarities.forEach((itemRarity, index) => {
          const progress = selected.rarities[itemRarity];
          const x = -110 + index * 72;
          const slot = new Node("CodexRarity:" + itemRarity);
          slot.parent = this.uiRoot;
          slot.setPosition(x, detail.y, 0);
          slot.addComponent(UITransform).contentSize = new Size(48, 48);
          if (progress && progress.clears > 0) this.addCodexRarityGlow(slot, 0, 0, itemRarity, "slot", index * 1.3);
          this.makeRarityBadge(slot, itemRarity, 0, 0, 40, false, progress && progress.clears > 0 ? 1 : 0.28);
          this.makeLabel(RARITY_NAMES[itemRarity], x, detail.y - 36, 24, UI_COLOR.text, 68, 32);
          this.makeLabel(progress ? "成" + progress.clears + " 败" + progress.fails : "0/0", x, detail.y - 72, 24, UI_COLOR.muted, 68, 32);
        });
        this.makeLabel("完成场景订单并击破核心后计入收集。", 0, detail.y - 116, PIXEL_FONT.body, UI_COLOR.muted, 600, 32);
      }
    } else {
      this.codexSets.slice(0, 3).forEach((set, index) => {
        const rect = p05ScreenRect({ x: P17_CODEX_LAYOUT.sets.x, y: P17_CODEX_LAYOUT.sets.y + index * P17_CODEX_LAYOUT.sets.stepY, width: P17_CODEX_LAYOUT.sets.width, height: P17_CODEX_LAYOUT.sets.height });
        // 2026-12-17 用户要求：未解锁的套装皮肤显示为灰色且不可点击/不可使用。
        const locked = !set.unlocked;
        // 2026-12-17 用户要求：点套装行只在下方预览对应皮肤，真正换装走「装备 / 卸下」按钮。
        const rowSkin = SET_SKIN_IDS[set.id];
        const node = this.makeButton("", rect.x, rect.y, rect.width, rect.height, () => {
          if (locked || !rowSkin) return;
          this.codexSelectedLook = rowSkin;
          this.renderCodex();
        }, !locked && rowSkin === this.codexSelectedLook, 1, locked, undefined, locked ? "v05.ui.v3.ticket.locked" : "v05.ui.v3.ticket.selected", "button");
        const baseLabel = node.getChildByName("ButtonLabel")?.getComponent(Label);
        if (baseLabel) baseLabel.node.active = false;
        const textColor = locked ? UI_COLOR.muted : UI_COLOR.text;
        // 行高加大后三行文字上下各留 32px 安全区，避开票券角饰。
        const title = this.makeLabel(set.name + "  " + set.current + "/" + set.target, 0, 0, 24, textColor, 500, 32);
        title.node.parent = node; title.node.setPosition(-14, 40, 0); title.horizontalAlign = Label.HorizontalAlign.LEFT;
        const reward = this.makeLabel((locked ? "未解锁 · " : "") + "奖励：" + set.reward, 0, 0, 24, textColor, 500, 32);
        reward.node.parent = node; reward.node.setPosition(-14, 0, 0); reward.horizontalAlign = Label.HorizontalAlign.LEFT;
        const detailText = set.missing.length > 0
          ? "还差：" + set.missing.join("、")
          : "条件：" + set.description + "（已完成）";
        const detail = this.makeLabel(detailText, 0, 0, 24, textColor, 500, 32);
        detail.node.parent = node; detail.node.setPosition(-14, -40, 0); detail.horizontalAlign = Label.HorizontalAlign.LEFT;
      });
      const appearance = p05ScreenRect(P17_CODEX_LAYOUT.appearance);
      this.makePanel(this.uiRoot, appearance.x, appearance.y, appearance.width, appearance.height);
      // 2026-12-17 用户要求：套装奖励页只列套装皮肤，宝箱挡板皮肤不掺进来；
      // 点一个皮肤先在下方预览，再由「装备 / 卸下」决定是否换上；全游戏同时只保留一个挡板外观。
      const currentLook = PADDLE_LOOK_OPTIONS.find((option) => option.id === this.codexPaddleLook) ?? PADDLE_LOOK_OPTIONS[0];
      const selectedLook = SET_PADDLE_LOOK_OPTIONS.find((option) => option.id === this.codexSelectedLook) ?? currentLook;
      this.makeLabel("当前挡板外观：" + currentLook.label, 0, appearance.y + 148, 24, UI_COLOR.text, 560, 32);
      // 预览与战斗同源：A03 各皮肤帧 / 默认与旧木用 A02 待机帧，按 2:1 原比例绘制并带同款着色。
      const previewLook = this.paddleLookPreview(selectedLook.id);
      const previewSprite = this.makeAssetSprite(previewLook.asset, this.uiRoot, 0, appearance.y + 84, 168, 84);
      this.setSpriteTint(previewSprite, previewLook.tint);
      const previewState = selectedLook.id === currentLook.id ? "已装备" : "预览";
      this.makeLabel(previewState + "：" + selectedLook.label, 0, appearance.y + 26, 20, UI_COLOR.text, 560, 26);
      this.makeLabel("来源：" + selectedLook.source, 0, appearance.y - 2, 18, UI_COLOR.muted, 560, 24);
      // 2026-12-17 用户要求：套装器物没集齐就不能用对应皮肤——即使已经拥有「炉心挡板」这类宝箱挡板，
      // 也只能去宝箱装备页装备它，不能借这条捷径在这里提前放行套装皮肤。
      const setLookUnlocked = (lookId: string) => this.codexSets.some((set) => set.unlocked && SET_SKIN_IDS[set.id] === lookId);
      SET_PADDLE_LOOK_OPTIONS.forEach((option, index) => {
        const available = option.id === "default" || setLookUnlocked(option.id);
        const x = (index - (SET_PADDLE_LOOK_OPTIONS.length - 1) / 2) * 150;
        // 未获得的外观用浅纸色灰字显示，既明显不可点又保持可读；正在预览的那个用橙色高亮。
        this.makeButton(option.label, x, appearance.y - 46, 142, 56, () => {
          if (!available) return;
          this.codexSelectedLook = option.id;
          this.renderCodex();
        }, option.id === selectedLook.id, 20, !available, undefined, available ? undefined : "compact:paper", "compact", "md", true);
      });
      const equipped = selectedLook.id === currentLook.id;
      const actionDisabled = equipped && selectedLook.id === "default";
      const actionLabel = actionDisabled ? "已卸下" : equipped ? "卸下" : "装备";
      // 2026-12-17 用户要求：这个按钮和上面 4 个皮肤按钮重叠了——同样是 makeButton 会把 60 抬回 96，
      // 这里显式允许紧凑高度，并把按钮下移到皮肤行与外观框下边框中间。
      this.makeButton(actionLabel, 0, appearance.y - 120, 300, 60, () => {
        this.command({ type: "SELECT_PADDLE_LOOK", lookId: equipped ? "default" : selectedLook.id });
      }, !equipped, 24, actionDisabled, undefined, undefined, "button", undefined, true);
    }
  }

  /** 图鉴外观预览：返回与战斗一致的皮肤帧素材与着色。 */
  private paddleLookPreview(look: string): { asset: string; tint: Color } {
    const newFrame = PADDLE_SKIN_FRAME[look];
    if (newFrame !== undefined) return { asset: "v05.A12." + newFrame, tint: new Color(255, 255, 255) };
    const frame = PADDLE_LOOK_FRAME[look];
    if (frame !== undefined) return { asset: "v05.A03." + frame, tint: new Color(255, 255, 255) };
    if (look === "paddle-old-wood") return { asset: "v05.A02.0", tint: equipmentColor("paddle-old-wood", new Color(255, 255, 255)) };
    return { asset: "v05.A02.0", tint: new Color(255, 255, 255) };
  }

  /** 2026-12-19：宝箱装备页挡板预览用横版战斗帧（A12 新皮肤 / A03 旧皮肤 / A02 旧木或默认）。 */
  private inventoryPaddlePreview(itemId: string): { asset: string; tint: Color } {
    const white = new Color(255, 255, 255);
    const newFrame = PADDLE_SKIN_FRAME[itemId];
    if (newFrame !== undefined) return { asset: "v05.A12." + newFrame, tint: white };
    const oldFrame = PADDLE_ITEM_SKIN_FRAME[itemId];
    if (oldFrame !== undefined) return { asset: "v05.A03." + oldFrame, tint: white };
    return { asset: "v05.A02.0", tint: itemId === "paddle-old-wood" ? equipmentColor("paddle-old-wood", white) : white };
  }

  /** 2026-12-19 用户要求：点击宝箱与装备页的球/挡板皮肤，在屏幕中央弹出精美卡片做横版大图预览。 */
  showSkinPreview(slot: "ball" | "paddle", itemId: string, name: string): void {
    const existing = this.uiRoot?.getChildByName("SkinPreviewOverlay");
    if (existing) existing.destroy();
    const p = {
      paper: pixelColor(V3_SEMANTIC_COLOR["v3.surface.paper"]),
      paperShade: pixelColor(V3_SEMANTIC_COLOR["v3.surface.paperShade"]),
      paperDeep: pixelColor(V3_SEMANTIC_COLOR["v3.surface.paperDeep"]),
      wood: pixelColor(V3_SEMANTIC_COLOR["v3.frame.wood"]),
      woodDark: pixelColor(V3_SEMANTIC_COLOR["v3.frame.woodDark"]),
      woodDeepest: pixelColor(V3_SEMANTIC_COLOR["v3.frame.woodDeepest"]),
      ink: pixelColor(V3_SEMANTIC_COLOR["v3.text.primary"]),
      inkSoft: pixelColor(V3_SEMANTIC_COLOR["v3.text.secondary"]),
      inkOnDark: pixelColor(V3_SEMANTIC_COLOR["v3.text.onDark"]),
      ember: pixelColor(V3_SEMANTIC_COLOR["v3.action.primary"]),
      emberLight: pixelColor(V3_SEMANTIC_COLOR["v3.action.primaryHighlight"]),
      emberGlow: pixelColor(V3_SEMANTIC_COLOR["v3.state.selected"]),
      emberDark: pixelColor(V3_SEMANTIC_COLOR["v3.action.primaryShadow"]),
      shadow: pixelColor(V3_SEMANTIC_COLOR["v3.fx.shadow"]),
    };
    // 2026-12-19：全屏遮罩按实际可见区域绘制，高屏/异形屏也要盖满上下，不能只盖 720×1280 设计画布。
    const visible = ccView.getVisibleSize();
    const visibleScale = this.worldScale > 0 ? this.worldScale : Math.min(visible.width / 720, visible.height / 1280);
    const coverWidth = visibleScale > 0 ? Math.max(720, visible.width / visibleScale) : 720;
    const coverHeight = visibleScale > 0 ? Math.max(1280, visible.height / visibleScale) : 1280;
    const overlay = new Node("SkinPreviewOverlay");
    overlay.parent = this.uiRoot;
    overlay.addComponent(UITransform).contentSize = new Size(coverWidth, coverHeight);
    const bg = overlay.addComponent(Graphics);
    bg.fillColor = withAlpha(p.shadow, 0.82);
    bg.fillRect(-coverWidth / 2, -coverHeight / 2, coverWidth, coverHeight);
    bg.fill();
    bg.fillColor = withAlpha(p.ember, 0.12);
    bg.circle(0, 40, 380);
    bg.fill();
    bg.fillColor = withAlpha(p.emberLight, 0.1);
    bg.circle(0, 40, 270);
    bg.fill();
    overlay.on(Input.EventType.TOUCH_START, () => {}, this);
    overlay.on(Input.EventType.TOUCH_END, () => { if (overlay.isValid) overlay.destroy(); }, this);

    const card = new Node("SkinPreviewCard");
    card.parent = overlay;
    card.setPosition(0, 24, 0);
    card.addComponent(UITransform).contentSize = new Size(560, 680);
    card.on(Input.EventType.TOUCH_END, (event: any) => { if (event) event.propagationStopped = true; }, this);
    const g = card.addComponent(Graphics);
    // 深色外框 + 木框 + 金/铜双内框 + 暗漆展台
    g.fillColor = withAlpha(p.shadow, 0.7);
    g.roundRect(-270, -344, 560, 680, 28);
    g.fill();
    g.fillColor = p.woodDeepest;
    g.roundRect(-264, -336, 528, 672, 24);
    g.fill();
    g.fillColor = p.woodDark;
    g.roundRect(-257, -329, 514, 658, 20);
    g.fill();
    g.strokeColor = p.wood;
    g.lineWidth = 4;
    g.roundRect(-257, -329, 514, 658, 20);
    g.stroke();
    g.fillColor = withAlpha(p.shadow, 0.96);
    g.roundRect(-243, -315, 486, 630, 12);
    g.fill();
    g.strokeColor = withAlpha(p.emberLight, 0.9);
    g.lineWidth = 3;
    g.roundRect(-234, -306, 468, 612, 8);
    g.stroke();
    g.strokeColor = withAlpha(p.wood, 0.9);
    g.lineWidth = 2;
    g.roundRect(-224, -296, 448, 592, 6);
    g.stroke();
    // 四角金钉与回纹折线
    for (const sx of [-1, 1]) {
      for (const sy of [-1, 1]) {
        const cx = sx * 214;
        const cy = sy * 286;
        g.strokeColor = withAlpha(p.emberGlow, 0.85);
        g.lineWidth = 3;
        g.moveTo(cx - sx * 20, cy + sy * 2);
        g.lineTo(cx - sx * 20, cy + sy * 20);
        g.lineTo(cx - sx * 2, cy + sy * 20);
        g.stroke();
        g.fillColor = withAlpha(p.emberGlow, 0.95);
        g.roundRect(cx - 6, cy - 6, 12, 12, 2);
        g.fill();
        g.fillColor = p.woodDark;
        g.roundRect(cx - 2, cy - 2, 4, 4, 1);
        g.fill();
      }
    }
    // 展台
    const stage = new Node("SkinPreviewStage");
    stage.parent = card;
    stage.setPosition(0, 88, 0);
    stage.addComponent(UITransform).contentSize = new Size(464, 336);
    const sg = stage.addComponent(Graphics);
    sg.fillColor = withAlpha(p.woodDark, 0.86);
    sg.roundRect(-232, -168, 464, 336, 14);
    sg.fill();
    sg.fillColor = withAlpha(p.woodDeepest, 0.92);
    sg.roundRect(-222, -158, 444, 316, 10);
    sg.fill();
    sg.strokeColor = withAlpha(p.emberLight, 0.65);
    sg.lineWidth = 2;
    sg.roundRect(-222, -158, 444, 316, 10);
    sg.stroke();
    sg.strokeColor = withAlpha(p.paperDeep, 0.5);
    sg.lineWidth = 2;
    sg.roundRect(-208, -144, 416, 288, 6);
    sg.stroke();
    sg.fillColor = withAlpha(p.ember, 0.16);
    sg.circle(0, 0, 146);
    sg.fill();
    sg.fillColor = withAlpha(p.emberLight, 0.14);
    sg.circle(0, 0, 96);
    sg.fill();
    for (const [sx, sy, size] of [[-190, 126, 5], [184, 112, 4], [-176, -116, 4], [192, -122, 5], [138, 134, 3], [-136, -132, 3]] as const) {
      sg.fillColor = withAlpha(p.emberGlow, 0.85);
      sg.moveTo(sx, sy + size);
      sg.lineTo(sx + size, sy);
      sg.lineTo(sx, sy - size);
      sg.lineTo(sx - size, sy);
      sg.close();
      sg.fill();
    }
    if (slot === "ball") {
      const asset = INVENTORY_BALL_ICONS[itemId] ?? "v05.ball.ember";
      const sprite = this.makeOptionalAssetSprite(asset, stage, 0, 0, 256, 256);
      if (sprite) sprite.color = new Color(255, 255, 255);
    } else {
      const preview = this.inventoryPaddlePreview(itemId);
      const sprite = this.makeOptionalAssetSprite(preview.asset, stage, 0, 4, 432, 216);
      if (sprite) sprite.color = preview.tint;
    }
    // 分隔纹饰：金线 + 菱形
    g.strokeColor = withAlpha(p.emberLight, 0.65);
    g.lineWidth = 2;
    g.moveTo(-150, -112);
    g.lineTo(-24, -112);
    g.moveTo(24, -112);
    g.lineTo(150, -112);
    g.stroke();
    g.fillColor = withAlpha(p.emberGlow, 0.95);
    g.moveTo(0, -100);
    g.lineTo(12, -112);
    g.lineTo(0, -124);
    g.lineTo(-12, -112);
    g.close();
    g.fill();
    g.fillColor = p.ember;
    g.circle(0, -112, 3);
    g.fill();
    // 底部暗纹
    g.strokeColor = withAlpha(p.emberLight, 0.4);
    g.lineWidth = 2;
    g.moveTo(-92, -282);
    g.lineTo(-12, -282);
    g.moveTo(12, -282);
    g.lineTo(92, -282);
    g.stroke();
    g.fillColor = withAlpha(p.emberLight, 0.55);
    g.moveTo(0, -275);
    g.lineTo(7, -282);
    g.lineTo(0, -289);
    g.lineTo(-7, -282);
    g.close();
    g.fill();
    const nameLabel = createPixelLabel(card, name, 0, -188, { fontSize: 40, color: p.emberGlow, width: 460, height: 58 });
    nameLabel.font = this.assets.getFont("font.title");
    // 右上角关闭按钮（内容区仅皮肤图 + 名称，关闭按钮为操作控件）
    const closeBtn = new Node("SkinPreviewClose");
    closeBtn.parent = card;
    closeBtn.setPosition(228, 288, 0);
    closeBtn.addComponent(UITransform).contentSize = new Size(64, 64);
    const cg = closeBtn.addComponent(Graphics);
    cg.fillColor = withAlpha(p.woodDeepest, 0.95);
    cg.circle(0, 0, 21);
    cg.fill();
    cg.strokeColor = withAlpha(p.emberLight, 0.9);
    cg.lineWidth = 3;
    cg.circle(0, 0, 21);
    cg.stroke();
    const closeLabel = createPixelLabel(closeBtn, "×", 0, 0, { fontSize: 30, color: p.emberGlow, width: 40, height: 40 });
    closeLabel.font = this.assets.getFont("font.body");
    closeBtn.on(Input.EventType.TOUCH_END, (event: any) => {
      if (event) event.propagationStopped = true;
      if (overlay.isValid) overlay.destroy();
    }, this);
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
      this.coreShatterMs = CORE_SHATTER_MS;
      if (combatUsesShake("BRICK_DESTROYED", "core", this.feedbackPreset)) this.addShake(this.feedbackPreset.maxShakeMs / 1000, this.feedbackPreset.maxShakePx);
    }
    const g = this.graphics;
    this.currentBackgroundId = "v05.bg.battle";
    this.currentBallItemId = snapshot.ballItemId ?? null;
    this.overdriveActive = Boolean(snapshot.overdriveActive);
    if (snapshot.orderId) {
      const coreOrder = getSceneOrderById(snapshot.orderId) ?? getOrderById(snapshot.orderId);
      this.currentCoreAssetId = coreOrder ? (coreOrder.assetId ?? resolveOrderAssetId(coreOrder.id) ?? null) : null;
    }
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
    this.brickFxGraphics.clear();
    for (const type of BRICK_RENDER_ORDER) {
      const bucket = this.brickBuckets[type];
      for (let index = 0; index < bucket.length; index++) this.drawV05Brick(bucket[index], snapshot);
    }
    this.pruneDynamicSprites(this.brickSprites, seenBricks, this.brickSpritePool);
    this.drawV05Core(renderState.core ?? null, v);
    this.drawParticles();
    this.drawPaddle(renderState, snapshot.activeBuffs, v.skinId, snapshot.paddleItemId, snapshot.paddleLook);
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
    const g = this.graphics;
    const fg = this.brickFxGraphics;
    const defeated = Boolean(snapshot.coreDefeated);
    if (this.coreWareSprite) this.coreWareSprite.node.active = false;
    if (core) {
      const coreHp = snapshot.coreHp ?? core.hp;
      const coreMaxHp = snapshot.coreMaxHp ?? core.maxHp;
      const visual = getCoreVisualState(coreHp, coreMaxHp, defeated);
      // 2026-12-18：核心换成新熔岩火球贴图；周围叠加缓慢流转的淡光晕，中央放回订单器物图标；裂纹与受击环画在上层。
      this.drawCoreHalo(g, core.x, core.y, visual.stage === "cracked" ? 0.82 : 1);
      const coreFrame = this.assets.getSprite("v05.core.fireball");
      if (coreFrame) {
        if (!this.coreFireballSprite) this.coreFireballSprite = this.makeAssetSprite("v05.core.fireball", this.graphicsNode, core.x, core.y, 94, 94);
        const pulse = 1 + 0.022 * Math.sin(this.visualTime * 3.2);
        this.applySpriteState(this.coreFireballSprite, coreFrame, core.x, core.y, 94 * pulse, 94 * pulse, 1);
        this.coreFireballSprite.node.active = true;
      } else {
        drawPixelCore(g, core.x, core.y, 38, this.visualTime, defeated, { stage: visual.stage, damage: visual.damage });
      }
      if (this.currentCoreAssetId) {
        const wareFrame = this.assets.getSprite(this.currentCoreAssetId);
        if (wareFrame) {
          g.fillColor = new Color(40, 24, 16, 110);
          g.circle(core.x, core.y, 25);
          g.fill();
          if (!this.coreWareSprite) this.coreWareSprite = this.makeAssetSprite(this.currentCoreAssetId, this.graphicsNode, core.x, core.y, 46, 46);
          this.applySpriteState(this.coreWareSprite, wareFrame, core.x, core.y, 46, 46, 1);
          this.coreWareSprite.node.active = true;
        }
      }
      if (visual.stage === "cracked") drawCoreCrackOverlay(fg, core.x, core.y, 39, visual.damage, this.visualTime);
      if (this.coreFlashMs > 0) {
        const ratio = clamp01(this.coreFlashMs / 260);
        fg.strokeColor = new Color(255, 226, 150, Math.round(200 * ratio));
        fg.lineWidth = 2.5;
        fg.circle(core.x, core.y, 47 + (1 - ratio) * 12);
        fg.stroke();
        fg.strokeColor = new Color(255, 150, 60, Math.round(120 * ratio));
        fg.lineWidth = 2;
        fg.circle(core.x, core.y, 54 + (1 - ratio) * 16);
        fg.stroke();
      }
    } else if (this.coreShatterMs > 0) {
      // 炉心已击碎：隐藏贴图与器物图标，在核心原位播放岩壳爆散、碎片与余烬演出。
      if (this.coreFireballSprite) this.coreFireballSprite.node.active = false;
      drawPixelCore(fg, 0, V05_GRID_LAYOUT.coreY, 38, this.visualTime, true, {
        stage: "shattered",
        shatter: clamp01(this.coreShatterMs / CORE_SHATTER_MS),
      });
    }
  }

  /** 2026-12-18：核心周围的淡光晕流转——两层柔光 + 缓慢旋转的弧光与少量环绕火星，画在核心贴图下层。 */
  private drawCoreHalo(g: Graphics, x: number, y: number, strength: number): void {
    const t = this.visualTime;
    const pulse = 0.5 + 0.5 * Math.sin(t * 2.4);
    g.fillColor = new Color(255, 176, 84, Math.round((22 + 10 * pulse) * strength));
    g.circle(x, y, 57 + pulse * 2);
    g.fill();
    g.fillColor = new Color(255, 224, 150, Math.round(18 * strength));
    g.circle(x, y, 49 + pulse * 1.5);
    g.fill();
    const arcs: ReadonlyArray<{ radius: number; span: number; speed: number; offset: number; width: number; color: Color }> = [
      { radius: 52, span: 1.25, speed: 0.9, offset: 0, width: 3.2, color: new Color(255, 214, 130, Math.round(95 * strength)) },
      { radius: 56, span: 0.95, speed: -0.65, offset: 2.1, width: 2.4, color: new Color(255, 168, 86, Math.round(80 * strength)) },
      { radius: 47, span: 1.05, speed: 1.35, offset: 4.0, width: 2.2, color: new Color(255, 240, 196, Math.round(78 * strength)) },
    ];
    for (const arc of arcs) {
      const start = t * arc.speed + arc.offset;
      g.strokeColor = arc.color;
      g.lineWidth = arc.width;
      g.arc(x, y, arc.radius + Math.sin(t * 1.7 + arc.offset) * 1.2, start, start + arc.span, false);
      g.stroke();
    }
    for (let i = 0; i < 3; i++) {
      const a = t * (0.55 + i * 0.12) + i * 2.1;
      const rr = 53 + Math.sin(t * 1.9 + i * 1.4) * 3;
      g.fillColor = new Color(255, 232, 168, Math.round((150 + 50 * Math.sin(t * 3 + i)) * strength));
      g.circle(x + Math.cos(a) * rr, y + Math.sin(a) * rr, 2.1);
      g.fill();
    }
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
    // 2026-12-18：优先使用新砖块贴图；贴图未加载时退回原来的代码绘制矩形。
    const skinAsset = BRICK_SKIN_ASSETS[brick.type];
    const skinFrame = skinAsset ? this.assets.getSprite(skinAsset) : null;
    if (skinFrame) {
      let sprite = this.brickSprites.get(brick.id);
      if (!sprite) {
        sprite = this.brickSpritePool.pop() ?? this.makeAssetSprite(skinAsset, this.graphicsNode, brick.x, brick.y, displayWidth, displayHeight);
        sprite.node.active = true;
        this.brickSprites.set(brick.id, sprite);
      }
      const flash = this.brickFlashes.get(brick.id) ?? 0;
      const flashRatio = flash > 0 ? clamp01(flash / 0.11) : 0;
      const pop = 1 + 0.07 * flashRatio;
      // 2026-12-18：新砖块配色区分度更高（金黄/正红/深灰/青绿），护盾砖改用紫蓝染色避免与青绿回弹砖混淆。
      const tint = brick.type === "shield" ? new Color(186, 150, 240, 255) : new Color(255, 255, 255, 255);
      this.applySpriteState(sprite, skinFrame, brick.x, brick.y, displayWidth * pop, displayHeight * pop, revealAlpha);
      this.setSpriteTint(sprite, tint);
      const fg = this.brickFxGraphics;
      if (flash > 0) {
        fg.fillColor = new Color(255, 255, 246, Math.round(255 * this.feedbackPreset.brickFlashAlpha * flashRatio * revealAlpha));
        fg.fillRect(x + 1, y + 1, displayWidth - 2, displayHeight - 2);
      }
      if ((brick.type === "heavy" || brick.type === "core") && brick.hp < brick.maxHp) this.drawCracks(brick, x, y, fg);
      return;
    }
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

  private drawCracks(brick: GrayboxRenderBrick, x: number, y: number, target: Graphics = this.graphics): void {
    const g = target;
    const damage = clamp01(1 - brick.hp / Math.max(1, brick.maxHp));
    const { displayWidth, displayHeight } = DISPLAY_SIZE_SPEC.brick;
    const cx = brick.x + brick.width * 0.08;
    const cy = brick.y - brick.height * 0.04;
    // 2026-12-19 用户反馈：加强砖（夹灰砖）第一次被打中后裂纹不够明显。
    // 夹灰砖改为“深色裂口 + 暖白裂芯”双层描边：主裂缝贯穿整块砖、首击即带左右两条分叉与两处崩角，32×22 画面下也能一眼看出已受损。
    if (brick.type === "heavy") {
      const fissureDark = withAlpha(new Color(20, 25, 29), 0.98);
      const fissureLight = withAlpha(new Color(255, 247, 228), 0.98);
      const strokeFissure = (points: ReadonlyArray<readonly [number, number]>, coreWidth: number): void => {
        g.strokeColor = fissureDark;
        g.lineWidth = coreWidth + 2.6;
        g.moveTo(points[0][0], points[0][1]);
        for (let index = 1; index < points.length; index++) g.lineTo(points[index][0], points[index][1]);
        g.stroke();
        g.strokeColor = fissureLight;
        g.lineWidth = coreWidth;
        g.moveTo(points[0][0], points[0][1]);
        for (let index = 1; index < points.length; index++) g.lineTo(points[index][0], points[index][1]);
        g.stroke();
      };
      const halfHeight = displayHeight * 0.46;
      strokeFissure([
        [cx + 1.5, cy + halfHeight],
        [cx - 5, cy + 4],
        [cx + 5, cy - 3.5],
        [cx - 2, cy - halfHeight],
      ], 2.1);
      strokeFissure([
        [cx - 5, cy + 4],
        [cx - displayWidth * 0.27, cy + 1.5],
        [cx - displayWidth * 0.4, cy + 4.5],
      ], 1.7);
      strokeFissure([
        [cx + 5, cy - 3.5],
        [cx + displayWidth * 0.29, cy - 1],
        [cx + displayWidth * 0.41, cy - 5.5],
      ], 1.7);
      if (damage > 0.25) {
        strokeFissure([
          [cx - 3, cy - 6.5],
          [cx - displayWidth * 0.21, cy - 8.5],
          [cx - displayWidth * 0.27, cy - 4],
        ], 1.5);
      }
      // 右上角崩掉一大块 + 左下角缺口，并沿断口描亮边，直接显示“已受损、再打一下才碎”。
      const chipDark = withAlpha(new Color(24, 30, 34), 0.96);
      g.fillColor = chipDark;
      g.moveTo(x + displayWidth, y + displayHeight);
      g.lineTo(x + displayWidth - 15, y + displayHeight);
      g.lineTo(x + displayWidth, y + displayHeight - 11);
      g.close();
      g.fill();
      strokeFissure([[x + displayWidth - 15, y + displayHeight], [x + displayWidth, y + displayHeight - 11]], 1.8);
      g.fillColor = chipDark;
      g.moveTo(x, y);
      g.lineTo(x + 8, y);
      g.lineTo(x, y + 7);
      g.close();
      g.fill();
      strokeFissure([[x + 8, y + 0.5], [x + 0.5, y + 7]], 1.5);
      return;
    }
    g.strokeColor = withAlpha(BRICK_COLORS[brick.type].edge, 0.95);
    g.lineWidth = 2.4;
    g.moveTo(cx, cy + brick.height * 0.34); g.lineTo(cx - 6, cy + 3); g.lineTo(cx + 4, cy - 5); g.lineTo(cx - 3, cy - brick.height * 0.36); g.stroke();
    g.strokeColor = withAlpha(new Color(255, 247, 232), 0.92);
    g.lineWidth = 1.3;
    g.moveTo(cx + 1, cy + brick.height * 0.28); g.lineTo(cx - 4, cy + 3); g.lineTo(cx + 5, cy - 4); g.stroke();
    if (damage > 0.25) {
      g.strokeColor = withAlpha(BRICK_COLORS[brick.type].edge, 0.95);
      g.lineWidth = 2;
      g.moveTo(cx - 6, cy + 3); g.lineTo(cx - brick.width * 0.22, cy - 2); g.stroke();
      g.moveTo(cx + 4, cy - 5); g.lineTo(cx + brick.width * 0.2, cy - 9); g.stroke();
    }
    g.fillColor = withAlpha(BRICK_COLORS[brick.type].edge, 0.95);
    g.moveTo(x + displayWidth, y + displayHeight);
    g.lineTo(x + displayWidth - 11, y + displayHeight);
    g.lineTo(x + displayWidth, y + displayHeight - 8);
    g.close();
    g.fill();
  }

  /** 解析本局实际使用的挡板外观：优先玩家明确挑选的 paddleLook，旧数据/未传时才回退到装备或套装皮肤。 */
  private resolvePaddleLook(paddleLook?: string | null, skinId?: string, itemId?: string | null): string {
    if (paddleLook && (paddleLook === "default" || paddleLook === "paddle-old-wood" || PADDLE_LOOK_FRAME[paddleLook] !== undefined || PADDLE_SKIN_FRAME[paddleLook] !== undefined)) return paddleLook;
    if (itemId && PADDLE_ITEM_SKIN_FRAME[itemId] !== undefined) {
      // 宝箱余火纹挡板已有独立外观 id，不再回退成套装余火纹。
      return itemId === "paddle-heart" ? "undying-heart" : itemId;
    }
    // 2026-12-18：新皮肤挡板道具直接使用自己的外观 id。
    if (itemId && PADDLE_SKIN_FRAME[itemId] !== undefined) return itemId;
    if (itemId === "paddle-old-wood") return "paddle-old-wood";
    if (skinId && PADDLE_LOOK_FRAME[skinId] !== undefined) return skinId;
    return "default";
  }

  /** 挡板皮肤稀有度等级：0 默认无皮肤，1 普通，2 精良，3 稀有，4 史诗，5 神话。 */
  private paddleSkinTier(paddleLook: string): number {
    return PADDLE_LOOK_TIER[paddleLook] ?? 0;
  }

  private drawPaddle(state: GrayboxRenderState, buffs: SimulationSnapshot["activeBuffs"], skinId?: string, itemId?: string | null, paddleLook?: string | null): void {
    const shieldCharges = buffs.shieldCharges;
    // 2026-12-17：战斗外观改由玩家挑选的 paddleLook 决定（套装奖励与宝箱挡板都在图鉴外观区里选），
    // 不再让宝箱装备悄悄覆盖套装皮肤；A03 有专属帧的用专属帧，默认与旧木用 A02 动画帧并在旧木上着色。
    const look = this.resolvePaddleLook(paddleLook, skinId, itemId);
    const newFrame = PADDLE_SKIN_FRAME[look];
    const lookFrame = PADDLE_LOOK_FRAME[look];
    const useFrameSkin = lookFrame !== undefined || newFrame !== undefined;
    const group = newFrame !== undefined ? "A12" : useFrameSkin ? "A03" : "A02";
    const skinIndex = newFrame ?? lookFrame ?? 0;
    const skinTier = this.paddleSkinTier(look);
    // 素材里黄铜杆体严格占 256×128 画布的 x=28..228、y=44..74；宽度按 paddleWidth 换算，高度固定为 PADDLE_HEIGHT，
    // 因此加宽道具只把杆体横向拉长，不再连带加高；同时整体比例随基准 140×21 一起收小。
    const sourceBarHeight = 30;
    const displayWidth = state.paddleWidth * 256 / V05_PADDLE_COLLISION_RECT[2];
    const displayHeight = PADDLE_HEIGHT * 128 / sourceBarHeight;
    const brassCenterFromBottom = 1 - (44 + sourceBarHeight / 2) / 128;
    const displayY = state.paddleY - (brassCenterFromBottom - 0.5) * displayHeight;
    const dx = state.paddleX - this.lastPaddleX;
    const moving = Math.abs(dx) > 0.5;
    // 2026-12-17 用户要求：手机触控移动时也要有电脑上的微倾斜，且所有挡板外观统一生效；
    // 按每帧横向位移算目标倾角并做平滑，手停下来时自然回正，不会抖动。
    const tiltTarget = Math.max(-PADDLE_TILT_MAX_DEGREES, Math.min(PADDLE_TILT_MAX_DEGREES, dx * PADDLE_TILT_PER_PIXEL));
    this.paddleTiltAngle += (tiltTarget - this.paddleTiltAngle) * PADDLE_TILT_SMOOTHING;
    if (Math.abs(this.paddleTiltAngle) < 0.02 && Math.abs(tiltTarget) < 0.02) this.paddleTiltAngle = 0;
    // 白热超载：在挡板后面画与首页同款的跳动像素火焰，不再使用椭圆色块。
    if (this.overdriveActive) this.drawPaddleOverdriveFlames(state);
    // 2026-12-18：神话「不熄炉心 / 炉心挡板」改用专用火焰熔岩特效，不再叠加通用金色光效。
    this.drawPaddleEmbers(state, moving, dx, look === "undying-heart" ? 0 : skinTier);
    // 2026-12-17：五彩流光与回响挡板的专属流光效果；2026-12-18 新增神话火焰熔岩风挡板。
    if (look === "paddle-prism") this.drawPrismPaddleSheen(state, moving, dx);
    else if (look === "paddle-echo") this.drawEchoPaddleGlow(state, moving, dx);
    else if (look === "undying-heart") this.drawMythicLavaPaddle(state, moving, dx);
    let frame = Math.floor(this.visualTime * 1000 / V05_FRAME_MS.A02) % 2;
    if (useFrameSkin) {
      frame = skinIndex;
    } else if (this.paddleFlash > 0) {
      frame = 4;
    } else if (shieldCharges > 0) {
      frame = 5;
    } else if (this.overdriveActive) {
      frame = 6;
    } else if (moving) {
      frame = dx < 0 ? 2 : 3;
    }
    if (!this.paddleSprite && this.assets.getAnimationFrames(group).length > 0) this.paddleSprite = this.makeAssetSprite("v05." + group + ".0", this.graphicsNode, 0, 0, 1, 1);
    if (this.paddleSprite) this.paddleSprite.node.angle = this.paddleTiltAngle;
    if (this.paddleSprite && this.setAnimationSprite(this.paddleSprite, group, frame, state.paddleX, displayY, displayWidth, displayHeight)) {
      // 皮肤使用自身配色，默认外观不染色，旧木单独着棕色调；命中瞬间统一提亮作为反馈。
      const tint = this.paddleFlash > 0
        ? new Color(255, 246, 214)
        : look === "paddle-old-wood" ? new Color(150, 105, 65) : new Color(255, 255, 255);
      this.setSpriteTint(this.paddleSprite, tint);
      this.drawPaddleStatus(state, buffs);
      this.lastPaddleX = state.paddleX;
      return;
    }
    const g = this.graphics;
    const x = state.paddleX - state.paddleWidth / 2;
    const y = state.paddleY - PADDLE_HEIGHT / 2;
    g.fillColor = equipmentColor(itemId, new Color(117, 77, 45)); g.roundRect(x, y, state.paddleWidth, PADDLE_HEIGHT, 9); g.fill();
    g.fillColor = this.paddleFlash > 0 ? COLOR_HOT : equipmentColor(itemId, new Color(231, 183, 112)); g.roundRect(x + 2, y + 3, state.paddleWidth - 4, PADDLE_HEIGHT - 6, 7); g.fill();
    g.fillColor = new Color(255, 239, 196); g.roundRect(x + 8, y + PADDLE_HEIGHT - 7, state.paddleWidth - 16, 3, 1.5); g.fill();
    for (const capX of [x + 7, x + state.paddleWidth - 7]) {
      g.fillColor = this.overdriveActive ? COLOR_HOT : COLOR_ACCENT; g.circle(capX, state.paddleY, 4.5); g.fill();
    }
    // Forged iron shoe, brass rim and center pin distinguish the tool from the balls.
    g.fillColor = new Color(66, 68, 65); g.roundRect(x - 3, y - 4, state.paddleWidth + 6, PADDLE_HEIGHT + 8, 10); g.fill();
    g.strokeColor = this.overdriveActive ? COLOR_HOT : new Color(193, 148, 79); g.lineWidth = 2;
    g.roundRect(x - 3, y - 4, state.paddleWidth + 6, PADDLE_HEIGHT + 8, 10); g.stroke();
    g.strokeColor = this.overdriveActive ? COLOR_HOT : COLOR_MUTED; g.lineWidth = 2;
    g.circle(state.paddleX, state.paddleY, 5.5); g.stroke();
    g.moveTo(state.paddleX - 9, state.paddleY); g.lineTo(state.paddleX - 4, state.paddleY);
    g.moveTo(state.paddleX + 4, state.paddleY); g.lineTo(state.paddleX + 9, state.paddleY); g.stroke();
    this.drawPaddleStatus(state, buffs);
    this.lastPaddleX = state.paddleX;
  }

  /** 挡板白热火焰：复用首页标题火焰的宽火舌叠层画法（高低错开、彼此搭成一片火），12 帧一拍像手绘。 */
  private drawPaddleOverdriveFlames(state: GrayboxRenderState): void {
    const g = this.graphics;
    const frameRate = 12;
    const t = Math.floor(this.visualTime * frameRate) / frameRate;
    const baseY = state.paddleY - 14;
    const width = state.paddleWidth * 1.16;
    const left = state.paddleX - width / 2;
    const reduced = this.reducedEffects;
    const tongues = reduced ? 5 : 9;
    const maxHeight = Math.min(88, 52 + BASE_PADDLE_WIDTH * 0.2);
    const layers = [
      { color: TITLE_FLAME_RECIPE.flameOuter, h: 0.9, w: 1.0 },
      { color: TITLE_FLAME_RECIPE.flame, h: 0.78, w: 0.86 },
      { color: TITLE_FLAME_RECIPE.flameInner, h: 0.6, w: 0.66 },
      { color: TITLE_FLAME_RECIPE.flameCore, h: 0.4, w: 0.42 },
    ] as const;
    const heightPattern = reduced ? [0.8, 1.05, 0.92, 1.1, 0.78] : [0.62, 0.88, 1.06, 0.82, 0.68, 1.12, 0.9, 1.04, 0.74];
    for (const layer of layers) {
      g.fillColor = pixelColor(layer.color);
      for (let i = 0; i < tongues; i++) {
        const nx = left + ((i + 0.5) / tongues) * width;
        const phase = i * 1.9;
        const height = maxHeight * layer.h * heightPattern[i] * (0.72 + 0.36 * paddleFlameFlicker(t, phase));
        // 火舌画得比间距宽，彼此重叠搭成连续火海，而不是一排独立三角尖。
        const tongueWidth = (width / tongues) * 2.3 * layer.w;
        const sway = paddleFlameSway(t, phase) * (6 + 5 * (1 - layer.h));
        this.drawPaddleFlameTongue(nx, baseY, tongueWidth, height, sway);
      }
    }
    if (!reduced) {
      for (let i = 0; i < 8; i++) {
        const period = 1 + (i % 3) * 0.2;
        const progress = ((t / period) + i * 0.37) % 1;
        const x = left + ((i + 0.5) / 8) * width + Math.sin(progress * 6 + i) * 6;
        const y = baseY + 8 + progress * (maxHeight + 10);
        g.fillColor = pixelColor(i % 2 === 0 ? TITLE_FLAME_RECIPE.flameCore : TITLE_FLAME_RECIPE.flameInner, Math.round(255 * (1 - progress)));
        const size = i % 3 === 0 ? 4 : 3;
        g.rect(x - size / 2, y - size / 2, size, size);
        g.fill();
      }
    }
  }

  private drawPaddleFlameTongue(cx: number, baseY: number, width: number, height: number, sway: number): void {
    const g = this.graphics;
    const half = Math.max(2, width / 2);
    const steps = 10;
    const bend = (u: number) => sway * Math.pow(u, 1.8);
    // 底边画成向下微鼓的小弧：多根火舌连起来是起伏的火根，和首页标题火焰同一画法。
    g.moveTo(cx - half, baseY);
    for (let i = 1; i <= 3; i++) {
      const v = i / 4;
      g.lineTo(cx - half + v * width, baseY - half * 0.12 * Math.sin(Math.PI * v));
    }
    g.lineTo(cx + half, baseY);
    for (let i = 1; i <= steps; i++) {
      const u = i / steps;
      g.lineTo(cx + bend(u) + paddleFlameProfile(u) * half, baseY + u * height);
    }
    for (let i = steps - 1; i >= 0; i--) {
      const u = i / steps;
      g.lineTo(cx + bend(u) - paddleFlameProfile(u) * half, baseY + u * height);
    }
    g.close();
    g.fill();
  }

  /** 挡板皮肤随稀有度升级的流光/火星：0/1 级朴素无光效，2 级微光起逐级增强；2026-12-19 用户要求去掉上沿三角形火舌，神话档只保留方块星屑。 */
  private drawPaddleEmbers(state: GrayboxRenderState, moving: boolean, dx: number, tier = 0): void {
    const g = this.graphics;
    const t = this.visualTime;
    const halfWidth = state.paddleWidth / 2;
    const baseY = state.paddleY - 12;
    const reduced = this.reducedEffects;
    // 2026-12-18 用户要求：去掉挡板外侧的浅色轮廓线圈和常驻半圆线圈；只保留少量火星/星屑，
    // 半圆时间条仅在接到缓时/宽板等道具时由 drawBuffTimerArc 绘制。
    const emberCount = reduced
      ? (tier <= 1 ? 0 : tier >= 5 ? 3 : 2)
      : ([0, 0, 2, 3, 4, 6][tier] ?? 0);
    const emberA = tier === 3 ? new Color(127, 227, 220) : tier >= 4 ? pixelColor(TITLE_FLAME_RECIPE.flameInner) : pixelColor(TITLE_FLAME_RECIPE.flame);
    const emberB = tier === 3 ? new Color(42, 167, 160) : pixelColor(TITLE_FLAME_RECIPE.flameCore);
    for (let i = 0; i < emberCount; i++) {
      const period = 0.9 + (i % 2) * 0.35;
      const progress = ((t / period) + i * 0.27) % 1;
      const side = i % 2 === 0 ? -1 : 1;
      const offset = i < 2 ? halfWidth * 0.72 : halfWidth * 0.24;
      const originX = state.paddleX + side * offset;
      const x = originX + Math.sin(progress * 6 + i * 1.7) * 4;
      const y = baseY - 10 - progress * (24 + (i % 2) * 10);
      g.fillColor = withAlpha(i % 2 === 0 ? emberA : emberB, 1 - progress);
      const size = tier >= 5 ? 3.5 : 3;
      g.rect(x - size / 2, y - size / 2, size, size);
      g.fill();
    }
    if (tier >= 4 && !reduced) {
      // 史诗及以上：杆体两端的星火缓缓上浮。
      for (let i = 0; i < 2; i++) {
        const side = i === 0 ? -1 : 1;
        const progress = (t * 0.8 + i * 0.5) % 1;
        const px = state.paddleX + side * (halfWidth + 4) + Math.sin(progress * 5 + i) * 3;
        const py = state.paddleY + 8 + progress * 22;
        g.fillColor = withAlpha(tier >= 5 ? new Color(255, 238, 186) : new Color(255, 176, 104), 1 - progress);
        const size = tier >= 5 ? 3 : 2;
        g.rect(px - size / 2, py - size / 2, size, size);
        g.fill();
      }
    }
    if (!moving) return;
    const direction = dx < 0 ? -1 : 1;
    const trailEdge = state.paddleX - direction * (halfWidth + 10);
    const lineColor = tier === 3 ? new Color(127, 227, 220) : pixelColor(TITLE_FLAME_RECIPE.flameInner);
    const alphaScale = tier <= 1 ? 0.45 : 1;
    for (let i = 0; i < 3; i++) {
      const length = 16 + i * 7;
      const x0 = direction < 0 ? trailEdge : trailEdge - length;
      const y = baseY + 4 - i * 7;
      g.fillColor = withAlpha(lineColor, (0.72 - i * 0.18) * alphaScale);
      g.rect(x0, y, length, 3);
      g.fill();
    }
  }

  private drawPaddleStatus(state: GrayboxRenderState, buffs: SimulationSnapshot["activeBuffs"]): void {
    const g = this.graphics;
    const shieldCharges = buffs.shieldCharges;
    // 方形护盾图标不再拉伸成长条盖在挡板上；护盾改为环绕杆体的像素弧线与充能菱形。
    this.paddleShieldSprite.node.active = false;
    const perfectFrame = this.assets.getSprite("v05.fx.paddle-perfect");
    if (this.paddleFlash > 0 && perfectFrame) this.applySpriteState(this.paddlePerfectSprite, perfectFrame, state.paddleX, state.paddleY, 92, 92, 0.95);
    else this.paddlePerfectSprite.node.active = false;
    if (this.paddleSealed) {
      g.strokeColor = COLOR_HOT; g.lineWidth = 4;
      g.roundRect(state.paddleX - state.paddleWidth / 2 - 8, state.paddleY - 20, state.paddleWidth + 16, 40, 16); g.stroke();
      g.fillColor = COLOR_HOT; g.circle(state.paddleX, state.paddleY + 27, 5); g.fill();
    }
    // 2026-12-17 用户要求：缓时、宽板这类限时道具也生成同款半圆弧，剩余时间越少弧越短，时间到就消失；
    // 颜色与掉落道具一致（缓时蓝、宽板绿），护盾仍是紫色弧线加充能菱形。
    this.drawBuffTimerArc(state, state.paddleWidth * 0.58 + 16, buffs.slowRemainingMs, buffs.slowAnchorMs, DROP_STYLE.slow.color);
    this.drawBuffTimerArc(state, state.paddleWidth * 0.58 + 8, buffs.wideRemainingMs, buffs.wideAnchorMs, DROP_STYLE.wide.color);
    if (shieldCharges > 0) {
      g.strokeColor = withAlpha(COLOR_VIOLET, 0.9); g.lineWidth = 4;
      g.arc(state.paddleX, state.paddleY, state.paddleWidth * 0.58, 0.12, Math.PI - 0.12, false); g.stroke();
      g.strokeColor = withAlpha(pixelColor(TITLE_FLAME_RECIPE.flameInner), 0.8); g.lineWidth = 2;
      g.arc(state.paddleX, state.paddleY, state.paddleWidth * 0.58 + 5, 0.16, Math.PI - 0.16, false); g.stroke();
      for (let i = 0; i < shieldCharges; i++) {
        const px = state.paddleX + (i - (shieldCharges - 1) / 2) * 22;
        const py = state.paddleY + 30;
        g.fillColor = withAlpha(COLOR_VIOLET, 0.95);
        g.moveTo(px, py + 6); g.lineTo(px + 6, py); g.lineTo(px, py - 6); g.lineTo(px - 6, py); g.close(); g.fill();
        g.fillColor = pixelColor(TITLE_FLAME_RECIPE.flameCore);
        g.rect(px - 2, py - 2, 4, 4); g.fill();
      }
    }
  }

  /** 半圆计时弧：以挡板正上方为中心向两侧对称收缩，长度 = 剩余时间 / 本次总时长。 */
  private drawBuffTimerArc(state: GrayboxRenderState, radius: number, remainingMs: number, anchorMs: number, color: Color): void {
    if (!(remainingMs > 0) || !(anchorMs > 0)) return;
    const g = this.graphics;
    const ratio = clamp01(remainingMs / anchorMs);
    // 剩余比例很低时保留一小段可见弧，避免最后一秒提示突然消失。
    // 方向与护盾半圆一致：从右侧起顺时针扫过挡板下方的半圈，弧段以正下方为中心对称收缩。
    const half = Math.PI / 2 * Math.max(0.03, ratio);
    g.strokeColor = withAlpha(color, 0.22);
    g.lineWidth = 3;
    g.arc(state.paddleX, state.paddleY, radius, 0.16, -Math.PI + 0.16, false);
    g.stroke();
    g.strokeColor = withAlpha(color, 0.92);
    g.lineWidth = 5;
    g.arc(state.paddleX, state.paddleY, radius, -Math.PI / 2 + half, -Math.PI / 2 - half, false);
    g.stroke();
  }

  private drawBall(ball: GrayboxRenderBall, hot: boolean, itemId?: string | null): void {
    const g = this.graphics;
    const ring = hot
      ? colorFromHex(COMBAT_PALETTE.ballHotRing)
      : equipmentColor(itemId, colorFromHex(COMBAT_PALETTE.ballRing));
    // 2026-12-17 用户要求：白热状态下保留球皮外观，只额外叠加白热光环；
    // 无皮肤的初始球没有任何拖尾/流光特效，只有白热时才发亮。碰撞体积始终按 BALL_RADIUS 不随皮肤改变。
    const skinAsset = itemId ? B17_BALL_ASSETS[itemId] : undefined;
    if (skinAsset) {
      const existing = this.ballSprites.get(ball.id);
      const skinSprite = existing ?? this.dynamicSprite(this.ballSprites, ball.id, skinAsset);
      if (skinSprite) {
        const size = BALL_SKIN_DRAW_SIZE[itemId ?? ""] ?? 24;
        const bob = Math.sin(this.visualTime * 9 + Number(ball.id) * 1.7) * 0.6;
        this.applySpriteState(skinSprite, this.assets.getSprite(skinAsset), ball.x, ball.y + bob, size, size, 1);
        this.drawBallSkinAura(ball, itemId ? BALL_SKIN_EFFECTS[itemId] : undefined, ring, hot);
        if (itemId === "ball-prism") this.drawPrismBallSheen(ball, hot);
        return;
      }
    }
    const stale = this.ballSprites.get(ball.id);
    if (stale) {
      stale.node.removeFromParent();
      this.ballSprites.delete(ball.id);
    }
    // 无皮肤初始球：朴素像素球，不放光环/星屑。
    drawPixelBall(g, ball.x, ball.y, COMBAT_BALL_VISUAL_RADIUS, hot, COMBAT_PALETTE.ballRing);
  }

  /** 2026-12-17：按球皮各自的炫光配置绘制光环/火星/星屑，形状随皮肤区分（回响波纹、星火彗尾、不熄火屑等）。 */
  private drawBallSkinAura(ball: GrayboxRenderBall, effect: BallSkinEffect | undefined, ring: Color, hot: boolean): void {
    if (!effect) return;
    const g = this.graphics;
    // 2026-12-19 用户统一规定：普通/精良球皮肤无光晕、无拖尾；稀有有光晕无拖尾；史诗及以上有光晕有拖尾。
    // 白热超载的白热提示环属于战斗状态反馈、不是球皮光晕，普通/精良在白热时仍保留。
    if (!this.ballSkinHasAura(this.currentBallItemId)) {
      if (hot) {
        g.fillColor = new Color(255, 246, 214, 80);
        g.circle(ball.x, ball.y, COMBAT_BALL_VISUAL_RADIUS + 7);
        g.fill();
        g.strokeColor = new Color(255, 248, 224, 235);
        g.lineWidth = 2.6;
        g.circle(ball.x, ball.y, COMBAT_BALL_VISUAL_RADIUS + 4);
        g.stroke();
      }
      return;
    }
    const t = this.visualTime;
    const idPhase = (Number(ball.id) || 0) * 1.37;
    const pulse = 0.5 + 0.5 * Math.sin(t * 4.2 + idPhase);
    const glow = effect.glowColor;
    const spark = effect.sparkColor;
    if (effect.style) {
      // 2026-12-18：10 款新皮肤余火球使用参考图同款专属光晕与环绕粒子。
      this.drawNewBallAura(ball, effect, hot, idPhase);
      return;
    }
    const main = hot ? new Color(255, 242, 198) : glow;
    const auraR = COMBAT_BALL_VISUAL_RADIUS + 2.2 + effect.glowStrength * 7 + pulse * (1.1 + effect.glowStrength * 1.5);
    g.fillColor = withAlpha(main, hot ? 0.32 : 0.08 + effect.glowStrength * 0.3);
    g.circle(ball.x, ball.y, auraR);
    g.fill();
    if (hot) {
      // 白热：皮肤外面叠亮金白热环 + 柔光，不替换皮肤。
      g.fillColor = new Color(255, 246, 214, 70);
      g.circle(ball.x, ball.y, COMBAT_BALL_VISUAL_RADIUS + 7 + effect.glowStrength * 1.5);
      g.fill();
      g.strokeColor = new Color(255, 248, 224, 235);
      g.lineWidth = 2.6;
      g.circle(ball.x, ball.y, COMBAT_BALL_VISUAL_RADIUS + 4);
      g.stroke();
    } else if (effect.shape === "ripple") {
      // 回响：向外扩散的两圈声纹环。
      for (let r = 0; r < 2; r++) {
        const progress = (t * 0.85 + r * 0.5 + idPhase * 0.1) % 1;
        g.strokeColor = withAlpha(glow, 0.52 * (1 - progress));
        g.lineWidth = 1.5;
        g.circle(ball.x, ball.y, COMBAT_BALL_VISUAL_RADIUS + 3 + progress * 10);
        g.stroke();
      }
    } else if (effect.shape === "rainbow") {
      // 五彩流光：内圈环绕的七彩光环随时间转色流动。
      const segments = this.reducedEffects ? 6 : 12;
      for (let i = 0; i < segments; i++) {
        const hue = (i / segments + t * 0.24 + idPhase * 0.08) % 1;
        const start = t * 1.5 + (i / segments) * Math.PI * 2;
        const span = (Math.PI * 2 / segments) * 0.62;
        g.strokeColor = withAlpha(hsvToRgb(hue, 0.78, 1), 0.82);
        g.lineWidth = 2;
        g.arc(ball.x, ball.y, COMBAT_BALL_VISUAL_RADIUS + 3.4 + pulse * 0.7, start, start + span, false);
        g.stroke();
      }
    } else if (effect.shape === "comet" || effect.shape === "flame" || effect.shape === "ribbon") {
      g.strokeColor = withAlpha(glow, 0.5 + pulse * 0.22);
      g.lineWidth = effect.shape === "flame" ? 2 : 1.5;
      g.circle(ball.x, ball.y, COMBAT_BALL_VISUAL_RADIUS + 3.2 + pulse * 0.8);
      g.stroke();
    }
    const count = this.reducedEffects ? Math.max(0, Math.min(2, effect.sparks)) : Math.min(4, effect.sparks);
    for (let i = 0; i < count; i++) {
      const angle = t * (1.6 + effect.glowStrength * 2.2) + idPhase + i * Math.PI * 2 / Math.max(1, count);
      const orbit = COMBAT_BALL_VISUAL_RADIUS + 5 + (i % 2) * 2.2 + effect.glowStrength * 1.8;
      const px = ball.x + Math.cos(angle) * orbit;
      const py = ball.y + Math.sin(angle) * orbit;
      const size = effect.shape === "flame" ? 3.2 : effect.shape === "wisp" ? 2 : 2.6;
      const sparkColor = effect.shape === "rainbow"
        ? hsvToRgb((t * 0.35 + i / Math.max(1, count) + idPhase * 0.1) % 1, 0.72, 1)
        : i % 2 === 0 ? spark : glow;
      g.fillColor = hot ? new Color(255, 252, 236, 235) : withAlpha(sparkColor, 0.9);
      g.rect(px - size / 2, py - size / 2, size, size);
      g.fill();
    }
    if ((effect.shape === "comet" || effect.shape === "flame") && !hot) {
      // 星火/不熄：球体上方飘起的火屑。
      const embers = this.reducedEffects ? 1 : 3;
      for (let i = 0; i < embers; i++) {
        const progress = (t * 0.9 + i * 0.33 + idPhase * 0.1) % 1;
        const px = ball.x + Math.sin(progress * 5 + i * 2.1) * 5;
        const py = ball.y + COMBAT_BALL_VISUAL_RADIUS + 2 + progress * 12;
        g.fillColor = withAlpha(spark, 0.86 * (1 - progress));
        g.rect(px - 1.5, py - 1.5, 3, 3);
        g.fill();
      }
    }
  }

  /** 五彩流光球：旋转七彩弧光与中心闪动高光，白热时保持炫彩并加亮。 */
  private drawPrismBallSheen(ball: GrayboxRenderBall, hot: boolean): void {
    const g = this.graphics;
    const t = this.visualTime;
    const radius = COMBAT_BALL_VISUAL_RADIUS + 1.4;
    const arcs = this.reducedEffects ? 4 : 8;
    for (let i = 0; i < arcs; i++) {
      const start = t * 2.1 + (i / arcs) * Math.PI * 2;
      const span = (Math.PI * 2 / arcs) * 0.56;
      g.strokeColor = withAlpha(hsvToRgb((i / arcs + t * 0.36) % 1, hot ? 0.35 : 0.72, 1), hot ? 0.95 : 0.8);
      g.lineWidth = hot ? 2.4 : 1.7;
      g.arc(ball.x, ball.y, radius + (i % 2) * 1.1, start, start + span, false);
      g.stroke();
    }
    const glint = 0.55 + 0.45 * Math.sin(t * 5.4);
    g.fillColor = new Color(255, 255, 255, Math.round(150 * glint));
    g.circle(ball.x - 3.2, ball.y + 3.4, 1.9);
    g.fill();
  }

  /** 五彩流光挡板：杆体上五彩光带流动，移动时拖出彩虹残影。 */
  private drawPrismPaddleSheen(state: GrayboxRenderState, moving: boolean, dx: number): void {
    const g = this.graphics;
    const t = this.visualTime;
    const half = state.paddleWidth / 2;
    const pulse = 0.5 + 0.5 * Math.sin(t * 3.2);
    const segments = this.reducedEffects ? 6 : 10;
    for (let i = 0; i < segments; i++) {
      const color = hsvToRgb((i / segments + t * 0.25) % 1, 0.78, 1);
      const x0 = state.paddleX - half - 4 + (i / segments) * (state.paddleWidth + 8);
      const x1 = state.paddleX - half - 4 + ((i + 1) / segments) * (state.paddleWidth + 8);
      g.strokeColor = withAlpha(color, 0.4 + pulse * 0.25);
      g.lineWidth = 2.2;
      g.moveTo(x0, state.paddleY + PADDLE_HEIGHT / 2 + 4);
      g.lineTo(x1, state.paddleY + PADDLE_HEIGHT / 2 + 4);
      g.stroke();
    }
    for (let i = 0; i < segments; i++) {
      const color = hsvToRgb((i / segments + t * 0.42 + 0.35) % 1, 0.55, 1);
      const px = state.paddleX - half + ((i + 0.5) / segments) * state.paddleWidth;
      g.fillColor = withAlpha(color, 0.11 + pulse * 0.08);
      g.roundRect(px - (state.paddleWidth / segments) * 0.42, state.paddleY - PADDLE_HEIGHT / 2 - 2, (state.paddleWidth / segments) * 0.84, PADDLE_HEIGHT + 4, 6);
      g.fill();
    }
    const sparks = this.reducedEffects ? 3 : 7;
    for (let i = 0; i < sparks; i++) {
      const progress = (t * 0.6 + i / sparks) % 1;
      const px = state.paddleX - half * 0.82 + ((i + 0.5) / sparks) * half * 1.64 + Math.sin(progress * 5 + i) * 3;
      const py = state.paddleY + 11 + progress * 24;
      g.fillColor = withAlpha(hsvToRgb((i / sparks + t * 0.3) % 1, 0.72, 1), 0.9 * (1 - progress));
      const size = i % 2 === 0 ? 3 : 2;
      g.rect(px - size / 2, py - size / 2, size, size);
      g.fill();
    }
    if (!moving) return;
    const direction = dx < 0 ? -1 : 1;
    const trailEdge = state.paddleX - direction * (half + 8);
    for (let i = 0; i < 4; i++) {
      const length = 16 + i * 7;
      const x0 = direction < 0 ? trailEdge : trailEdge - length;
      const y = state.paddleY - 10 - i * 6;
      g.fillColor = withAlpha(hsvToRgb((t * 0.5 + i * 0.22) % 1, 0.72, 1), 0.7 - i * 0.14);
      g.rect(x0, y, length, 3);
      g.fill();
    }
  }

  /** 回响挡板：与粉色回响余火球同配色，粉紫柔光、扩散声纹与粉色星屑。 */
  private drawEchoPaddleGlow(state: GrayboxRenderState, moving: boolean, dx: number): void {
    const g = this.graphics;
    const t = this.visualTime;
    const half = state.paddleWidth / 2;
    const pulse = 0.5 + 0.5 * Math.sin(t * 3.6);
    const pink = new Color(255, 143, 160);
    const rose = new Color(255, 196, 206);
    const plum = new Color(168, 60, 98);
    g.strokeColor = withAlpha(pink, 0.28 + pulse * 0.18);
    g.lineWidth = 2.4;
    g.roundRect(state.paddleX - half - 6, state.paddleY - PADDLE_HEIGHT / 2 - 5, state.paddleWidth + 12, PADDLE_HEIGHT + 10, PADDLE_HEIGHT / 2 + 5);
    g.stroke();
    g.fillColor = withAlpha(plum, 0.1 + pulse * 0.06);
    g.roundRect(state.paddleX - half + 4, state.paddleY - PADDLE_HEIGHT / 2 - 2, state.paddleWidth - 8, PADDLE_HEIGHT + 4, PADDLE_HEIGHT / 2 + 2);
    g.fill();
    for (let i = 0; i < 2; i++) {
      const progress = (t * 0.7 + i * 0.5) % 1;
      const expand = progress * 14;
      g.strokeColor = withAlpha(i === 0 ? pink : rose, 0.5 * (1 - progress));
      g.lineWidth = 1.8;
      g.arc(state.paddleX - half - 2 - expand, state.paddleY, PADDLE_HEIGHT * 0.62 + expand * 0.3, Math.PI * 0.62, Math.PI * 1.38, false);
      g.stroke();
      g.arc(state.paddleX + half + 2 + expand, state.paddleY, PADDLE_HEIGHT * 0.62 + expand * 0.3, -Math.PI * 0.38, Math.PI * 0.38, false);
      g.stroke();
    }
    const sparks = this.reducedEffects ? 2 : 5;
    for (let i = 0; i < sparks; i++) {
      const progress = (t * 0.75 + i / sparks) % 1;
      const px = state.paddleX - half * 0.7 + ((i + 0.5) / sparks) * half * 1.4 + Math.sin(progress * 5 + i * 1.3) * 3;
      const py = state.paddleY + 9 + progress * 22;
      g.fillColor = withAlpha(i % 2 === 0 ? rose : pink, 0.85 * (1 - progress));
      const size = i % 2 === 0 ? 3 : 2;
      g.rect(px - size / 2, py - size / 2, size, size);
      g.fill();
    }
    if (!moving) return;
    const direction = dx < 0 ? -1 : 1;
    const trailEdge = state.paddleX - direction * (half + 9);
    for (let i = 0; i < 3; i++) {
      const length = 14 + i * 7;
      const x0 = direction < 0 ? trailEdge : trailEdge - length;
      const y = state.paddleY - 10 - i * 6;
      g.fillColor = withAlpha(i === 1 ? rose : pink, 0.66 - i * 0.16);
      g.rect(x0, y, length, 3);
      g.fill();
    }
  }

  /**
   * 神话·不熄炉心 / 炉心挡板：与首页「炉火不熄」标题同款的火焰熔岩风。
   * 黑曜岩杆身、身后跃动的四层烈焰、流动熔金高光、炉心脉动亮斑与升腾火星；减少特效时自动降档。
   */
  private drawMythicLavaPaddle(state: GrayboxRenderState, moving: boolean, dx: number): void {
    const g = this.graphics;
    const t = this.visualTime;
    const half = state.paddleWidth / 2;
    const reduced = this.reducedEffects;
    const pulse = 0.5 + 0.5 * Math.sin(t * 4.2);
    const lavaRed = new Color(206, 52, 18);
    const lavaOrange = new Color(244, 108, 30);
    const lavaGold = new Color(255, 172, 58);
    const lavaPale = new Color(255, 222, 134);
    const lavaWhite = new Color(255, 246, 206);
    const crimsonDeep = new Color(112, 20, 10);
    const topY = state.paddleY + PADDLE_HEIGHT / 2;
    // 1. 底部熔岩热度光晕，让挡板像烧红的铁条。
    g.fillColor = withAlpha(crimsonDeep, 0.20 + pulse * 0.10);
    g.roundRect(state.paddleX - half - 14, state.paddleY - PADDLE_HEIGHT / 2 - 12, state.paddleWidth + 28, PADDLE_HEIGHT + 24, PADDLE_HEIGHT / 2 + 12);
    g.fill();
    g.strokeColor = withAlpha(lavaOrange, 0.42 + pulse * 0.22);
    g.lineWidth = 2.4;
    g.roundRect(state.paddleX - half - 8, state.paddleY - PADDLE_HEIGHT / 2 - 6, state.paddleWidth + 16, PADDLE_HEIGHT + 12, PADDLE_HEIGHT / 2 + 6);
    g.stroke();
    // 2. 身后动态火舌：四层叠成连续火海，12 帧/秒跳动。
    const frameRate = 12;
    const tf = Math.floor(t * frameRate) / frameRate;
    const tongues = reduced ? 5 : 8;
    const baseY = state.paddleY - 2;
    const width = state.paddleWidth * 1.04;
    const left = state.paddleX - width / 2;
    const layers = [
      { color: crimsonDeep, h: 0.95, w: 1.0 },
      { color: lavaRed, h: 0.8, w: 0.84 },
      { color: lavaOrange, h: 0.62, w: 0.68 },
      { color: lavaGold, h: 0.42, w: 0.46 },
    ] as const;
    const heights = reduced ? [0.75, 1.0, 0.86, 1.04, 0.8] : [0.6, 0.86, 1.02, 0.78, 0.66, 1.06, 0.88, 0.98];
    const maxHeight = reduced ? 26 : 40;
    for (const layer of layers) {
      g.fillColor = withAlpha(layer.color, 0.92);
      for (let i = 0; i < tongues; i++) {
        const nx = left + ((i + 0.5) / tongues) * width;
        const phase = i * 1.9;
        const height = maxHeight * layer.h * heights[i] * (0.72 + 0.36 * paddleFlameFlicker(tf, phase));
        const tongueWidth = (width / tongues) * 2.35 * layer.w;
        const sway = paddleFlameSway(tf, phase) * (5 + 4 * (1 - layer.h));
        this.drawPaddleFlameTongue(nx, baseY, tongueWidth, height, sway);
      }
    }
    // 3. 杆身上的流动熔金高光带横扫而过。
    const barTop = state.paddleY + PADDLE_HEIGHT / 2 - 4;
    const sweep = (t * 0.55) % 1;
    const sweepX = state.paddleX - half + sweep * state.paddleWidth;
    g.fillColor = withAlpha(lavaWhite, 0.50 + pulse * 0.25);
    g.roundRect(sweepX - 10, barTop, 22, 3, 1.5);
    g.fill();
    const sweepX2 = state.paddleX - half + ((sweep + 0.42) % 1) * state.paddleWidth;
    g.fillColor = withAlpha(lavaPale, 0.42);
    g.roundRect(sweepX2 - 5, state.paddleY - PADDLE_HEIGHT / 2 + 2, 12, 2, 1);
    g.fill();
    // 4. 炉心窗的脉动亮斑。
    const corePulse = 0.55 + 0.45 * Math.sin(t * 6.4);
    g.fillColor = withAlpha(lavaGold, 0.5 + corePulse * 0.35);
    g.circle(state.paddleX, state.paddleY - 1, 5 + corePulse * 1.6);
    g.fill();
    g.fillColor = withAlpha(lavaWhite, 0.85);
    g.circle(state.paddleX, state.paddleY - 1, 2.2 + corePulse * 0.6);
    g.fill();
    // 5. 升腾火星：白金橙红四色交替。
    const sparks = reduced ? 5 : 12;
    for (let i = 0; i < sparks; i++) {
      const period = 0.8 + (i % 3) * 0.25;
      const progress = ((t / period) + i * 0.23) % 1;
      const px = state.paddleX - half + ((i + 0.5) / sparks) * state.paddleWidth + Math.sin(progress * 6 + i * 1.7) * 5;
      const py = topY + 4 + progress * (reduced ? 26 : 42);
      const color = i % 4 === 0 ? lavaWhite : i % 4 === 1 ? lavaGold : i % 4 === 2 ? lavaOrange : lavaRed;
      g.fillColor = withAlpha(color, 0.95 * (1 - progress));
      const size = i % 3 === 0 ? 4 : 2.6;
      g.rect(px - size / 2, py - size / 2, size, size);
      g.fill();
    }
    // 6. 移动时拖出熔岩残焰。
    if (!moving) return;
    const direction = dx < 0 ? -1 : 1;
    const trailEdge = state.paddleX - direction * (half + 10);
    for (let i = 0; i < 3; i++) {
      const length = 16 + i * 8;
      const x0 = direction < 0 ? trailEdge : trailEdge - length;
      const y = state.paddleY - 8 - i * 6;
      g.fillColor = withAlpha(i === 0 ? lavaGold : i === 1 ? lavaOrange : lavaRed, 0.78 - i * 0.18);
      g.rect(x0, y, length, 3);
      g.fill();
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
    } else if (drop.type === "time") {
      // 加时沙漏：上下两个三角 + 中轴。
      g.moveTo(drop.x - 5, drop.y + 6); g.lineTo(drop.x + 5, drop.y + 6); g.lineTo(drop.x, drop.y); g.close();
      g.moveTo(drop.x - 5, drop.y - 6); g.lineTo(drop.x + 5, drop.y - 6); g.lineTo(drop.x, drop.y); g.close();
      g.stroke();
      g.moveTo(drop.x, drop.y - 2); g.lineTo(drop.x, drop.y + 2); g.stroke();
    } else {
      g.moveTo(drop.x - 6, drop.y); g.lineTo(drop.x + 6, drop.y);
      g.moveTo(drop.x - 6, drop.y); g.lineTo(drop.x - 2, drop.y + 4); g.moveTo(drop.x - 6, drop.y); g.lineTo(drop.x - 2, drop.y - 4);
      g.moveTo(drop.x + 6, drop.y); g.lineTo(drop.x + 2, drop.y + 4); g.moveTo(drop.x + 6, drop.y); g.lineTo(drop.x + 2, drop.y - 4); g.stroke();
    }
  }

  /** 2026-12-19 用户统一规定：球皮肤按品质分档——普通/精良无光晕无拖尾；稀有有光晕无拖尾；史诗及以上有光晕有拖尾。 */
  private ballSkinQualityRank(itemId: string | null): number {
    if (!itemId) return -1;
    const item = getChestItem(itemId);
    return item !== undefined ? chestQualityRank(item.rarity) : -1;
  }

  /** 稀有及以上品质的球皮肤才绘制光晕与环绕粒子。 */
  private ballSkinHasAura(itemId: string | null): boolean {
    return this.ballSkinQualityRank(itemId) >= chestQualityRank("rare");
  }

  /** 史诗及以上品质的球皮肤才生成与绘制拖尾。 */
  private ballSkinHasTrail(itemId: string | null): boolean {
    return this.ballSkinQualityRank(itemId) >= chestQualityRank("epic");
  }

  private updateTrails(balls: GrayboxRenderBall[]): void {
    const seen = this.seenTrailIds;
    seen.clear();
    const effect = this.currentBallItemId ? BALL_SKIN_EFFECTS[this.currentBallItemId] : undefined;
    const baseLength = effect && this.ballSkinHasTrail(this.currentBallItemId) ? effect.length : 0;
    // 2026-12-17：无皮肤初始球没有拖尾；装备新圆球皮肤后按各皮肤长度生成（精简特效时缩短）。
    // 2026-12-19：史诗以下品质球皮肤 baseLength 固定为 0，不生成也不保留轨迹点。
    const maxSegments = baseLength <= 0 ? 0 : this.reducedEffects ? Math.max(2, Math.round(baseLength * 0.6)) : baseLength;
    for (const ball of balls) {
      seen.add(ball.id);
      const points = this.trails.get(ball.id) ?? [];
      if (maxSegments <= 0) { this.trails.delete(ball.id); continue; }
      const last = points[points.length - 1];
      if (!last || Math.hypot(last.x - ball.x, last.y - ball.y) >= 4) {
        points.push({ x: ball.x, y: ball.y });
        while (points.length > maxSegments) points.shift();
      }
      this.trails.set(ball.id, points);
    }
    for (const id of this.trails.keys()) {
      if (!seen.has(id)) this.trails.delete(id);
    }
  }

  private drawTrails(): void {
    const g = this.graphics;
    const effect = this.currentBallItemId ? BALL_SKIN_EFFECTS[this.currentBallItemId] : undefined;
    if (!effect || !this.ballSkinHasTrail(this.currentBallItemId)) return;
    if (effect.style) {
      this.drawNewSkinTrails(g, effect, this.reducedEffects);
      return;
    }
    const outer = this.overdriveActive ? new Color(255, 236, 190) : effect.trailOuter;
    const inner = this.overdriveActive ? new Color(255, 248, 222) : effect.trailInner;
    const spark = this.overdriveActive ? new Color(255, 244, 208) : effect.sparkColor;
    const reduced = this.reducedEffects;
    const quick = Math.floor(this.visualTime * 12);
    for (const points of this.trails.values()) {
      const count = points.length;
      if (count < 2) continue;
      // 外层柔光带：尾端细、靠近球头宽，颜色随皮肤配置。
      for (let i = 1; i < count; i++) {
        const ratio = i / count;
        const widthScale = effect.shape === "wisp" ? 1.8 : 3.0 + effect.glowStrength * 4.6;
        const outerColor = effect.shape === "rainbow" && !this.overdriveActive
          ? hsvToRgb((this.visualTime * 0.32 + i / count) % 1, 0.78, 1)
          : outer;
        g.strokeColor = withAlpha(outerColor, effect.shape === "wisp" ? 0.08 + 0.14 * ratio : 0.14 + 0.5 * ratio);
        g.lineWidth = (effect.shape === "wisp" ? 0.8 : 1.8) + widthScale * ratio;
        g.moveTo(points[i - 1].x, points[i - 1].y);
        g.lineTo(points[i].x, points[i].y);
        g.stroke();
      }
      // 内层亮芯：越靠近球头越亮。
      for (let i = 1; i < count; i++) {
        const ratio = i / count;
        const innerColor = effect.shape === "rainbow" && !this.overdriveActive
          ? hsvToRgb((this.visualTime * 0.4 + i / count + 0.5) % 1, 0.3, 1)
          : inner;
        g.strokeColor = withAlpha(innerColor, 0.28 + 0.68 * ratio);
        g.lineWidth = 0.8 + (1.2 + effect.glowStrength * 3.2) * ratio;
        g.moveTo(points[i - 1].x, points[i - 1].y);
        g.lineTo(points[i].x, points[i].y);
        g.stroke();
      }
      if (effect.shape === "ribbon") {
        // 鎏金：尾迹旁并行的流动亮线。
        g.strokeColor = withAlpha(spark, 0.55);
        g.lineWidth = 1.4;
        for (let i = 1; i < count; i++) {
          const ratio = i / count;
          const wave = Math.sin(i * 0.8 + this.visualTime * 6) * 2.4 * ratio;
          g.moveTo(points[i - 1].x, points[i - 1].y - 3 + wave);
          g.lineTo(points[i].x, points[i].y - 3 + wave);
        }
        g.stroke();
      }
      if (effect.shape === "flame" && !reduced) {
        // 不熄：沿尾迹跳动的金色火舌。
        for (let i = 1; i < count; i += 2) {
          const ratio = i / count;
          const height = (3 + 4 * ratio) * (0.65 + 0.35 * Math.sin(this.visualTime * 7 + i * 1.4));
          g.fillColor = withAlpha(i % 4 === 1 ? spark : outer, 0.78 * ratio);
          g.moveTo(points[i].x - 2.2, points[i].y);
          g.lineTo(points[i].x + 2.2, points[i].y);
          g.lineTo(points[i].x + Math.sin(this.visualTime * 5 + i) * 1.6, points[i].y + height);
          g.close();
          g.fill();
        }
      }
      // 各皮肤尾迹上的火星/星屑。
      const sparkCount = reduced ? Math.min(1, effect.sparks) : effect.sparks;
      for (let s = 0; s < sparkCount; s++) {
        const index = 1 + ((s * 3 + quick) % Math.max(1, count - 1));
        const ratio = index / count;
        const px = points[index].x + Math.sin(index * 2.1 + this.visualTime * 5) * 3.2;
        const py = points[index].y + Math.cos(index * 1.6 + this.visualTime * 4) * 3.2;
        const size = effect.shape === "comet" || effect.shape === "flame" ? 3 : 2;
        const tailSpark = effect.shape === "rainbow" && !this.overdriveActive
          ? hsvToRgb((this.visualTime * 0.45 + index / count + s * 0.27) % 1, 0.7, 1)
          : spark;
        g.fillColor = withAlpha(tailSpark, 200 / 255 * ratio);
        g.rect(px - size / 2, py - size / 2, size, size);
        g.fill();
      }
      if (effect.shape === "ripple") {
        // 回响：尾迹旁的小光点，呼应球体声纹。
        for (let i = 2; i < count; i += 3) {
          const ratio = i / count;
          g.fillColor = withAlpha(inner, 0.6 * ratio);
          g.circle(points[i].x + (i % 2 === 0 ? 2.5 : -2.5), points[i].y + Math.sin(i + this.visualTime * 4) * 2, 1.2);
          g.fill();
        }
      }
    }
  }

  /** 2026-12-18：10 款新皮肤余火球的专属光晕与环绕特征粒子（对齐《新球光晕与拖尾效果》参考图）。 */
  private drawNewBallAura(ball: GrayboxRenderBall, effect: BallSkinEffect, hot: boolean, phase: number): void {
    const g = this.graphics;
    const t = this.visualTime;
    const style = effect.style!;
    const pulse = 0.5 + 0.5 * Math.sin(t * 4.2 + phase);
    const R = COMBAT_BALL_VISUAL_RADIUS;
    const glow = effect.glowColor;
    const inner = effect.trailInner;
    const accent = effect.sparkColor;
    const secondary = effect.secondary ?? glow;
    const reduced = this.reducedEffects;
    const glowScale = 1 + effect.glowStrength * 0.9;
    // 三层柔光光晕：外圈大而淡、中圈饱和、内圈贴近球体提亮。
    g.fillColor = withAlpha(glow, 0.12 + effect.glowStrength * 0.18);
    g.circle(ball.x, ball.y, (R + 10) * glowScale + pulse * 2);
    g.fill();
    g.fillColor = withAlpha(glow, 0.2 + effect.glowStrength * 0.22);
    g.circle(ball.x, ball.y, (R + 5.6) * glowScale + pulse);
    g.fill();
    g.fillColor = withAlpha(inner, 0.2 + pulse * 0.08);
    g.circle(ball.x, ball.y, R + 2.6);
    g.fill();
    if (hot) {
      g.fillColor = new Color(255, 246, 214, 80);
      g.circle(ball.x, ball.y, R + 8);
      g.fill();
      g.strokeColor = new Color(255, 248, 224, 235);
      g.lineWidth = 2.6;
      g.circle(ball.x, ball.y, R + 4);
      g.stroke();
    }
    const orbit = R + 6.5 + effect.glowStrength * 2.2;
    const spin = t * 1.5 + phase;
    const diamond = (px: number, py: number, size: number, color: Color, alpha: number) => {
      g.fillColor = withAlpha(color, alpha);
      g.moveTo(px, py + size); g.lineTo(px + size * 0.72, py); g.lineTo(px, py - size); g.lineTo(px - size * 0.72, py);
      g.close(); g.fill();
    };
    const leaf = (px: number, py: number, angle: number, length: number, color: Color, alpha: number) => {
      const c = Math.cos(angle), sn = Math.sin(angle);
      const hw = length * 0.34;
      g.fillColor = withAlpha(color, alpha);
      g.moveTo(px - c * length, py - sn * length);
      g.lineTo(px - sn * hw, py + c * hw);
      g.lineTo(px + c * length, py + sn * length);
      g.lineTo(px + sn * hw, py - c * hw);
      g.close(); g.fill();
    };
    const curl = (px: number, py: number, radius: number, color: Color, alpha: number, start: number) => {
      g.strokeColor = withAlpha(color, alpha);
      g.lineWidth = 1.6;
      g.arc(px, py, radius, start, start + Math.PI * 1.25, false);
      g.stroke();
    };
    switch (style) {
      case "stone-mist": {
        // 青石：淡灰绿雾团 + 环绕的深色岩屑。
        for (let i = 0; i < 2; i++) {
          const a = spin * 0.7 + i * 2.4;
          const px = ball.x + Math.cos(a) * (orbit + 2);
          const py = ball.y + Math.sin(a) * (orbit + 1);
          g.fillColor = withAlpha(inner, 0.2);
          g.circle(px, py, 5 + pulse * 1.5);
          g.fill();
        }
        const chips = reduced ? 2 : 4;
        for (let i = 0; i < chips; i++) {
          const a = -spin * 0.8 + i * 1.7;
          const rr = orbit + (i % 2) * 2.4;
          diamond(ball.x + Math.cos(a) * rr, ball.y + Math.sin(a) * rr, i % 2 === 0 ? 2.6 : 2, secondary, 0.85);
        }
        break;
      }
      case "jade-ribbon": {
        for (let i = 0; i < 2; i++) {
          const a = spin + i * Math.PI;
          diamond(ball.x + Math.cos(a) * orbit, ball.y + Math.sin(a) * orbit, 2.6, accent, 0.9);
        }
        g.strokeColor = withAlpha(glow, 0.5 + pulse * 0.2);
        g.lineWidth = 1.6;
        g.arc(ball.x, ball.y, R + 4.2 + pulse * 0.6, spin, spin + Math.PI * 0.75, false);
        g.stroke();
        break;
      }
      case "cloud-ribbon": {
        for (let i = 0; i < 2; i++) {
          const a = spin + i * 2.6;
          curl(ball.x + Math.cos(a) * (orbit + 1), ball.y + Math.sin(a) * (orbit + 1), 4.2, accent, 0.75, a);
        }
        for (let i = 0; i < 2; i++) {
          const a = -spin * 0.9 + i * 2.1;
          leaf(ball.x + Math.cos(a) * (orbit + 2.5), ball.y + Math.sin(a) * (orbit + 2.5), a + 0.9, 3.4, accent, 0.85);
        }
        break;
      }
      case "thunder": {
        // 玄铁：环绕球体的紫电弧。
        const bolts = reduced ? 1 : 2;
        for (let b = 0; b < bolts; b++) {
          const start = t * 4.2 + b * Math.PI + phase;
          const pts: Array<[number, number]> = [];
          for (let k = 0; k <= 5; k++) {
            const a = start + k * 0.24;
            const rr = R + 4 + (k % 2 === 0 ? 1.4 : -1.4) + Math.sin(t * 9 + k + b) * 0.8;
            pts.push([ball.x + Math.cos(a) * rr, ball.y + Math.sin(a) * rr]);
          }
          for (const [color, width, alpha] of [[glow, 3.4, 0.42], [inner, 1.8, 0.85], [new Color(255, 255, 255), 1, 0.85]] as const) {
            g.strokeColor = withAlpha(color, alpha);
            g.lineWidth = width;
            for (let k = 0; k < pts.length; k++) { if (k === 0) g.moveTo(pts[k][0], pts[k][1]); else g.lineTo(pts[k][0], pts[k][1]); }
            g.stroke();
          }
        }
        for (let i = 0; i < 2; i++) {
          const a = spin * 1.2 + i * 2.7;
          diamond(ball.x + Math.cos(a) * (orbit + 2), ball.y + Math.sin(a) * (orbit + 2), 2.2, accent, 0.9);
        }
        break;
      }
      case "taiji-ink": {
        // 混沌太极：一黑一白两道环抱弧线。
        for (let i = 0; i < 2; i++) {
          const start = spin * (i === 0 ? 1 : -1) + i * Math.PI;
          g.strokeColor = withAlpha(i === 0 ? secondary : inner, i === 0 ? 0.55 : 0.8);
          g.lineWidth = i === 0 ? 3.4 : 2.2;
          g.arc(ball.x, ball.y, R + 4.6 + i * 1.6, start, start + Math.PI * 0.95, false);
          g.stroke();
        }
        for (let i = 0; i < (reduced ? 1 : 3); i++) {
          const a = spin * 0.8 + i * 2.1;
          diamond(ball.x + Math.cos(a) * (orbit + 2.2), ball.y + Math.sin(a) * (orbit + 2.2), 2, accent, 0.85);
        }
        break;
      }
      case "bamboo-leaf": {
        for (let i = 0; i < (reduced ? 2 : 3); i++) {
          const a = spin * 0.9 + i * 2.2;
          leaf(ball.x + Math.cos(a) * (orbit + 2), ball.y + Math.sin(a) * (orbit + 2), a + 1.1, 4.2, i === 0 ? secondary : accent, 0.9);
        }
        break;
      }
      case "furnace-flame": {
        for (let i = 0; i < (reduced ? 2 : 3); i++) {
          const a = -Math.PI / 2 + (i - 1) * 0.75 + Math.sin(t * 6 + i) * 0.16;
          const bx = ball.x + Math.cos(a) * (R + 5);
          const by = ball.y + Math.sin(a) * (R + 5);
          const h = (4.5 + pulse * 3.5) * (i === 1 ? 1.25 : 0.85);
          g.fillColor = withAlpha(i === 1 ? accent : glow, 0.78);
          g.moveTo(bx - 2.4, by); g.lineTo(bx + 2.4, by); g.lineTo(bx + Math.sin(t * 8 + i) * 1.4, by + h); g.close(); g.fill();
        }
        break;
      }
      case "sea-wave": {
        for (let i = 0; i < 2; i++) {
          const start = spin * (i === 0 ? 1 : -1) + i * Math.PI;
          g.strokeColor = withAlpha(i === 0 ? inner : glow, 0.6);
          g.lineWidth = 1.8;
          g.arc(ball.x, ball.y, R + 4.4 + i * 1.4 + pulse * 0.5, start, start + Math.PI * 0.8, false);
          g.stroke();
        }
        for (let i = 0; i < (reduced ? 2 : 4); i++) {
          const a = spin + i * 1.57;
          const rr = orbit + (i % 2) * 2.2;
          g.fillColor = withAlpha(i % 2 === 0 ? inner : accent, 0.9);
          g.circle(ball.x + Math.cos(a) * rr, ball.y + Math.sin(a) * rr, i % 2 === 0 ? 1.9 : 1.4);
          g.fill();
        }
        break;
      }
      case "qilin-fire": {
        for (let i = 0; i < (reduced ? 2 : 3); i++) {
          const a = -Math.PI / 2 + (i - 1) * 0.7 + Math.sin(t * 7 + i * 1.3) * 0.2;
          const bx = ball.x + Math.cos(a) * (R + 5.4);
          const by = ball.y + Math.sin(a) * (R + 5.4);
          const h = (5 + pulse * 4) * (i === 1 ? 1.3 : 0.8);
          g.fillColor = withAlpha(i === 1 ? accent : glow, 0.82);
          g.moveTo(bx - 2.6, by); g.lineTo(bx + 2.6, by); g.lineTo(bx + Math.sin(t * 9 + i) * 1.6, by + h); g.close(); g.fill();
        }
        for (let i = 0; i < 2; i++) {
          const a = spin * 1.1 + i * 2.8;
          diamond(ball.x + Math.cos(a) * (orbit + 2), ball.y + Math.sin(a) * (orbit + 2), 2.1, accent, 0.9);
        }
        break;
      }
      case "dragon-gold": {
        for (let i = 0; i < 2; i++) {
          const a = spin + i * 2.5;
          curl(ball.x + Math.cos(a) * (orbit + 1.4), ball.y + Math.sin(a) * (orbit + 1.4), 4.4, accent, 0.8, a);
        }
        for (let i = 0; i < (reduced ? 2 : 4); i++) {
          const a = -spin * 1.2 + i * 1.57;
          diamond(ball.x + Math.cos(a) * (orbit + 3), ball.y + Math.sin(a) * (orbit + 3), i % 2 === 0 ? 2.6 : 1.8, i % 2 === 0 ? accent : inner, 0.9);
        }
        break;
      }
    }
  }

  /** 2026-12-18：10 款新皮肤余火球的专属拖尾（多层飘带 + 参考图特征：岩屑、竹叶、祥云卷、紫电、水墨、海浪、炉火、金云）。 */
  private drawNewSkinTrails(g: Graphics, effect: BallSkinEffect, reduced: boolean): void {
    const t = this.visualTime;
    const style = effect.style!;
    const glow = effect.glowColor;
    const inner = effect.trailInner;
    const accent = effect.sparkColor;
    const outer = effect.trailOuter;
    const secondary = effect.secondary ?? outer;
    const quick = Math.floor(t * 12);
    for (const points of this.trails.values()) {
      const count = points.length;
      if (count < 2) continue;
      const normals = points.map((_p, i) => {
        const a = points[Math.max(0, i - 1)];
        const b = points[Math.min(count - 1, i + 1)];
        const dx = b.x - a.x, dy = b.y - a.y;
        const len = Math.hypot(dx, dy) || 1;
        return { nx: -dy / len, ny: dx / len };
      });
      const at = (i: number, offset: number) => { const k = Math.max(0, Math.min(count - 1, Math.floor(i))); return { x: points[k].x + normals[k].nx * offset, y: points[k].y + normals[k].ny * offset }; };
      const ribbon = (color: Color, baseWidth: number, alpha: number, waveAmp: number, waveFreq: number, wavePhase: number, startRatio = 0) => {
        for (let i = 1; i < count; i++) {
          const ratio = i / count;
          if (ratio < startRatio) continue;
          const local = (ratio - startRatio) / Math.max(0.001, 1 - startRatio);
          const off0 = Math.sin(i * waveFreq + t * 5.2 + wavePhase) * waveAmp * local;
          const off1 = Math.sin((i + 1) * waveFreq + t * 5.2 + wavePhase) * waveAmp * (local + 1 / count);
          const p0 = at(i - 1, off0);
          const p1 = at(i, off1);
          g.strokeColor = withAlpha(color, Math.min(1, alpha * 1.15) * local);
          g.lineWidth = baseWidth * 1.55 * (0.22 + 0.78 * local);
          g.moveTo(p0.x, p0.y);
          g.lineTo(p1.x, p1.y);
          g.stroke();
        }
      };
      const diamondAt = (i: number, offset: number, size: number, color: Color, alpha: number) => {
        const p = at(Math.max(0, Math.min(count - 1, i)), offset);
        g.fillColor = withAlpha(color, alpha);
        g.moveTo(p.x, p.y + size); g.lineTo(p.x + size * 0.7, p.y); g.lineTo(p.x, p.y - size); g.lineTo(p.x - size * 0.7, p.y);
        g.close(); g.fill();
      };
      const leafAt = (i: number, offset: number, angle: number, length: number, color: Color, alpha: number) => {
        const p = at(Math.max(0, Math.min(count - 1, i)), offset);
        const c = Math.cos(angle), sn = Math.sin(angle), hw = length * 0.32;
        g.fillColor = withAlpha(color, alpha);
        g.moveTo(p.x - c * length, p.y - sn * length);
        g.lineTo(p.x - sn * hw, p.y + c * hw);
        g.lineTo(p.x + c * length, p.y + sn * length);
        g.lineTo(p.x + sn * hw, p.y - c * hw);
        g.close(); g.fill();
      };
      const curlAt = (i: number, offset: number, radius: number, color: Color, alpha: number, start: number) => {
        const p = at(Math.max(0, Math.min(count - 1, i)), offset);
        g.strokeColor = withAlpha(color, alpha);
        g.lineWidth = 1.7;
        g.arc(p.x, p.y, radius, start, start + Math.PI * 1.3, false);
        g.stroke();
      };
      switch (style) {
        case "stone-mist": {
          ribbon(outer, 10, 0.26, 3.4, 0.7, 0);
          ribbon(inner, 5, 0.42, 2.2, 0.9, 1.4);
          ribbon(new Color(235, 244, 238), 1.8, 0.55, 1.2, 1.1, 2.4);
          const rocks = reduced ? 2 : 4;
          for (let k = 0; k < rocks; k++) {
            const idx = Math.floor((0.22 + k * 0.2) * (count - 1));
            diamondAt(idx, (k % 2 === 0 ? 1 : -1) * (5 + (k % 3) * 2), 3.2 - k * 0.35, secondary, 0.82 * (idx + 1) / count);
          }
          for (let s = 0; s < (reduced ? 2 : 5); s++) {
            const idx = 2 + ((s * 4 + quick) % Math.max(1, count - 3));
            diamondAt(idx, Math.sin(idx * 2.3 + t * 3) * 6, 1.4, inner, 0.7 * (idx + 1) / count);
          }
          break;
        }
        case "jade-ribbon": {
          ribbon(secondary ?? accent, 9, 0.3, 4.2, 0.62, 0.4);
          ribbon(inner, 5, 0.5, 3.2, 0.62, 0.4 + Math.PI);
          ribbon(accent, 2.2, 0.8, 1.6, 0.9, 1.2);
          for (let s = 0; s < (reduced ? 2 : 5); s++) {
            const idx = 2 + ((s * 4 + quick) % Math.max(1, count - 3));
            diamondAt(idx, (s % 2 === 0 ? 1 : -1) * (4 + (s % 3)), 2.4, accent, 0.9 * (idx + 1) / count);
          }
          break;
        }
        case "cloud-ribbon": {
          ribbon(outer, 10, 0.32, 5, 0.55, 0);
          ribbon(accent, 5.5, 0.55, 3.6, 0.7, 1.1);
          ribbon(new Color(255, 240, 206), 2, 0.8, 2, 0.9, 2.2);
          for (let k = 0; k < (reduced ? 2 : 3); k++) {
            const idx = Math.floor((0.3 + k * 0.22) * (count - 1));
            curlAt(idx, (k % 2 === 0 ? 1 : -1) * 7, 4.6, k % 2 === 0 ? accent : inner, 0.75, t * 2 + k * 1.8);
          }
          for (let s = 0; s < (reduced ? 2 : 5); s++) {
            const idx = 2 + ((s * 5 + quick) % Math.max(1, count - 3));
            leafAt(idx, (s % 2 === 0 ? 1 : -1) * (5 + (s % 3)), t * 2 + s * 1.4, 3.4, accent, 0.85 * (idx + 1) / count);
          }
          break;
        }
        case "thunder": {
          // 紫电折线：沿拖尾两侧锯齿跳动的闪电，外加紫色辉光与深色玄铁碎屑。
          for (const pass of [{ color: glow, width: 6.5, alpha: 0.32, amp: 8 }, { color: inner, width: 3, alpha: 0.78, amp: 7 }, { color: new Color(255, 255, 255), width: 1.3, alpha: 0.9, amp: 6.5 }] as const) {
            for (let i = 1; i < count; i++) {
              const ratio = i / count;
              const zig = (i % 2 === 0 ? 1 : -1) * pass.amp * (0.45 + 0.55 * ratio) * Math.abs(Math.sin(i * 2.3 + t * 6));
              const p0 = at(i - 1, (i % 2 === 0 ? -1 : 1) * pass.amp * 0.5 * ratio);
              const p1 = at(i, zig);
              g.strokeColor = withAlpha(pass.color, pass.alpha * (0.3 + 0.7 * ratio));
              g.lineWidth = pass.width * (0.4 + 0.6 * ratio);
              g.moveTo(p0.x, p0.y);
              g.lineTo(p1.x, p1.y);
              g.stroke();
            }
          }
          ribbon(glow, 7, 0.2, 3, 0.5, 2);
          for (let k = 0; k < (reduced ? 2 : 4); k++) {
            const idx = Math.floor((0.18 + k * 0.2) * (count - 1));
            diamondAt(idx, (k % 2 === 0 ? 1 : -1) * (7 + (k % 2) * 3), 3, secondary, 0.85 * (idx + 1) / count);
          }
          for (let s = 0; s < (reduced ? 2 : 5); s++) {
            const idx = 2 + ((s * 4 + quick) % Math.max(1, count - 3));
            diamondAt(idx, Math.sin(idx * 1.7 + t * 7) * 8, 2, accent, 0.9 * (idx + 1) / count);
          }
          break;
        }
        case "taiji-ink": {
          // 水墨太极：黑墨与银白两条飘带交缠。
          ribbon(secondary, 9, 0.42, 6.5, 0.55, 0);
          ribbon(inner, 6.5, 0.52, 6.5, 0.55, Math.PI);
          ribbon(new Color(255, 255, 255), 2, 0.65, 3.4, 0.75, 1.2);
          for (let s = 0; s < (reduced ? 2 : 6); s++) {
            const idx = 2 + ((s * 4 + quick) % Math.max(1, count - 3));
            diamondAt(idx, (s % 2 === 0 ? 1 : -1) * (4 + (s % 3) * 2), 1.8, s % 3 === 0 ? accent : inner, 0.85 * (idx + 1) / count);
          }
          break;
        }
        case "bamboo-leaf": {
          ribbon(outer, 9, 0.28, 4.4, 0.6, 0.2);
          ribbon(inner, 5, 0.5, 3, 0.72, 1.5);
          ribbon(accent, 1.8, 0.75, 1.6, 0.9, 2.6);
          for (let s = 0; s < (reduced ? 3 : 6); s++) {
            const idx = 2 + ((s * 4 + quick) % Math.max(1, count - 3));
            leafAt(idx, (s % 2 === 0 ? 1 : -1) * (6 + (s % 3) * 2), t * 1.4 + s * 1.2, 4.6, s % 2 === 0 ? secondary : accent, 0.88 * (idx + 1) / count);
          }
          break;
        }
        case "furnace-flame": {
          ribbon(outer, 11, 0.32, 3.6, 0.8, 0);
          ribbon(glow, 7, 0.5, 2.8, 1.0, 1.2);
          ribbon(accent, 3.4, 0.78, 1.8, 1.2, 2.2);
          ribbon(new Color(255, 246, 214), 1.6, 0.8, 1, 1.4, 3);
          // 沿尾迹跳动的炉火舌与火星。
          for (let i = 2; i < count; i += 2) {
            const ratio = i / count;
            const p = at(i, Math.sin(i * 1.6 + t * 6) * 3);
            const h = (3.5 + 5 * ratio) * (0.65 + 0.35 * Math.sin(t * 8 + i * 1.4));
            g.fillColor = withAlpha(i % 4 === 0 ? accent : glow, 0.8 * ratio);
            g.moveTo(p.x - 2.4, p.y); g.lineTo(p.x + 2.4, p.y); g.lineTo(p.x + Math.sin(t * 7 + i) * 1.6, p.y + h); g.close(); g.fill();
          }
          for (let s = 0; s < (reduced ? 2 : 5); s++) {
            const idx = 2 + ((s * 4 + quick) % Math.max(1, count - 3));
            diamondAt(idx, Math.sin(idx * 2 + t * 4) * 7, 1.9, accent, 0.9 * (idx + 1) / count);
          }
          break;
        }
        case "sea-wave": {
          ribbon(secondary ?? outer, 10, 0.3, 5.5, 0.58, 0);
          ribbon(glow, 6.5, 0.48, 4.6, 0.58, 1.8);
          ribbon(inner, 3.4, 0.72, 3.2, 0.72, 3.2);
          ribbon(new Color(255, 255, 255), 1.6, 0.8, 1.8, 0.95, 4.2);
          for (let k = 0; k < (reduced ? 2 : 3); k++) {
            const idx = Math.floor((0.32 + k * 0.22) * (count - 1));
            curlAt(idx, (k % 2 === 0 ? 1 : -1) * 8, 5, inner, 0.75, t * 2.2 + k * 1.6);
          }
          for (let s = 0; s < (reduced ? 3 : 7); s++) {
            const idx = 2 + ((s * 4 + quick) % Math.max(1, count - 3));
            const p = at(idx, Math.sin(idx * 2.1 + t * 5) * 8);
            g.fillColor = withAlpha(s % 2 === 0 ? inner : accent, 0.88 * (idx + 1) / count);
            g.circle(p.x, p.y, s % 3 === 0 ? 2.2 : 1.5);
            g.fill();
          }
          break;
        }
        case "qilin-fire": {
          ribbon(secondary, 12, 0.32, 4.4, 0.55, 0);
          ribbon(outer, 9, 0.46, 3.8, 0.72, 1);
          ribbon(glow, 5.5, 0.62, 2.8, 0.9, 2);
          ribbon(accent, 2.4, 0.85, 1.6, 1.1, 3);
          for (let i = 2; i < count; i += 2) {
            const ratio = i / count;
            const p = at(i, Math.sin(i * 1.5 + t * 5) * 4);
            const h = (4.5 + 6.5 * ratio) * (0.62 + 0.38 * Math.sin(t * 8.5 + i * 1.5));
            g.fillColor = withAlpha(i % 4 === 0 ? accent : glow, 0.85 * ratio);
            g.moveTo(p.x - 3, p.y); g.lineTo(p.x + 3, p.y); g.lineTo(p.x + Math.sin(t * 7 + i) * 2, p.y + h); g.close(); g.fill();
          }
          for (let s = 0; s < (reduced ? 2 : 6); s++) {
            const idx = 2 + ((s * 3 + quick) % Math.max(1, count - 3));
            diamondAt(idx, Math.sin(idx * 2.4 + t * 6) * 8, 2.2, accent, 0.92 * (idx + 1) / count);
          }
          break;
        }
        case "dragon-gold": {
          ribbon(secondary ?? accent, 10, 0.32, 5.4, 0.56, 0.2);
          ribbon(accent, 6.5, 0.55, 4.2, 0.7, 1.4);
          ribbon(inner, 3.2, 0.78, 2.4, 0.88, 2.6);
          ribbon(new Color(255, 255, 255), 1.4, 0.75, 1.4, 1.05, 3.6);
          for (let k = 0; k < (reduced ? 2 : 4); k++) {
            const idx = Math.floor((0.26 + k * 0.18) * (count - 1));
            curlAt(idx, (k % 2 === 0 ? 1 : -1) * 8, 5.2, k % 2 === 0 ? accent : inner, 0.8, t * 1.8 + k * 1.7);
          }
          for (let s = 0; s < (reduced ? 3 : 7); s++) {
            const idx = 2 + ((s * 4 + quick) % Math.max(1, count - 3));
            diamondAt(idx, Math.sin(idx * 2 + t * 4.5) * 8, s % 3 === 0 ? 2.8 : 1.9, s % 2 === 0 ? accent : inner, 0.92 * (idx + 1) / count);
          }
          break;
        }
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
    // 2026-12-18：主 HUD 下方增加「炉热 + 连击」状态条，位于主 HUD 与砖阵顶边之间的空隙。
    const status = BATTLE_STATUS_LAYOUT;
    const statusNode = new Node("CombatStatus");
    statusNode.parent = this.uiRoot;
    statusNode.setPosition(0, status.centerY, 0);
    statusNode.addComponent(UITransform).contentSize = new Size(status.width, status.height);
    const statusGraphics = statusNode.addComponent(Graphics);
    const statusLeft = -status.width / 2;
    const statusBottom = -status.height / 2;
    statusGraphics.fillColor = pixelColor(V3_SEMANTIC_COLOR["v3.fx.shadow"], 200);
    statusGraphics.rect(statusLeft + 4, statusBottom - 4, status.width, status.height); statusGraphics.fill();
    statusGraphics.fillColor = pixelColor(V3_SEMANTIC_COLOR["v3.frame.woodDeepest"], 240);
    statusGraphics.rect(statusLeft, statusBottom, status.width, status.height); statusGraphics.fill();
    statusGraphics.fillColor = pixelColor(V3_SEMANTIC_COLOR["v3.frame.woodDark"]);
    statusGraphics.rect(status.splitX - 1, statusBottom + 8, 2, status.height - 16); statusGraphics.fill();
    statusGraphics.strokeColor = pixelColor(V3_SEMANTIC_COLOR["v3.frame.wood"]);
    statusGraphics.lineWidth = 2;
    statusGraphics.rect(statusLeft + 1, statusBottom + 1, status.width - 2, status.height - 2); statusGraphics.stroke();
    const barsNode = new Node("CombatStatusBars");
    barsNode.parent = statusNode;
    barsNode.addComponent(UITransform).contentSize = new Size(status.width, status.height);
    this.statusBarsGraphics = barsNode.addComponent(Graphics);
    this.hudLabels = [
      this.makeLabel(MVP_TEXT["sys.hud.timeLeft"], layout.timeX, layout.timeCaptionY, layout.captionFont, HUD_MUTED_COLOR, 180, 22),
      this.makeLabel("", layout.timeX, layout.timeValueY, layout.timeValueFont, UI_COLOR.warning, 184, 46),
      this.makeLabel(MVP_TEXT["sys.hud.livesLeft"], layout.livesX, layout.livesCaptionY, layout.captionFont, HUD_MUTED_COLOR, 120, 22),
      this.makeLabel("", layout.livesX, layout.livesValueY, layout.livesValueFont, HUD_TEXT_COLOR, 124, 32),
      this.makeLabel(MVP_TEXT["sys.hud.winEither"], layout.goalsX, layout.goalCaptionY, layout.captionFont, HUD_MUTED_COLOR, 224, 22),
      this.makeLabel("", layout.goalsX, layout.brickGoalY, layout.goalFont, HUD_TEXT_COLOR, 224, 28),
      this.makeLabel("", layout.goalsX, layout.coreGoalY, layout.goalFont, HUD_TEXT_COLOR, 224, 28),
      // 7..10：炉热 / 连击状态条（左半炉热，右半连击）。
      // Cocos Label 的左/右对齐以节点内容框为基准，节点 x 需要取内容框中心，而不是文字边缘。
      this.makeLabel("", -status.width / 2 + status.paddingX + status.mainLabelWidth / 2, status.centerY + status.textY, status.mainFont, HUD_TEXT_COLOR, status.mainLabelWidth, 26, "left"),
      this.makeLabel("", -status.paddingX - status.hintLabelWidth / 2, status.centerY + status.textY, status.hintFont, HUD_MUTED_COLOR, status.hintLabelWidth, 22, "right"),
      this.makeLabel("", status.paddingX + status.mainLabelWidth / 2, status.centerY + status.textY, status.mainFont, HUD_TEXT_COLOR, status.mainLabelWidth, 26, "left"),
      this.makeLabel("", status.width / 2 - status.paddingX - status.hintLabelWidth / 2, status.centerY + status.textY, status.hintFont, HUD_MUTED_COLOR, status.hintLabelWidth, 22, "right"),
    ];
    // The controls hint sits below the brick field, without a text box, so it never covers play space.
    this.hudHintLabel = this.makeLabel(MVP_TEXT["sys.round.controlsHint"], 0, layout.hintY, layout.hintFont, new Color(238, 224, 190), layout.hintWidth, 24);
    this.hudHintLabel.enableOutline = true;
    this.hudHintLabel.outlineColor = new Color(38, 24, 16);
    this.hudHintLabel.outlineWidth = 3;
    // 2026-12-18：新手指引取消浅色细框，改成高对比大号描边字 + 两侧提示箭头，一眼能看清。
    this.tutorialHintLabel = this.makeLabel("", 0, TUTORIAL_HINT_Y, 26, new Color(255, 242, 170), 580, 42);
    this.tutorialHintLabel.enableOutline = true;
    this.tutorialHintLabel.outlineColor = new Color(38, 24, 16);
    this.tutorialHintLabel.outlineWidth = 6;
    this.tutorialHintLabel.isBold = true;
    this.tutorialHintLabel.node.active = false;
    const arrowNode = new Node("TutorialHintArrows");
    arrowNode.parent = this.uiRoot;
    arrowNode.addComponent(UITransform).contentSize = new Size(720, 120);
    arrowNode.setPosition(0, 0, 0);
    this.tutorialHintArrows = arrowNode.addComponent(Graphics);
    this.tutorialHintArrows.node.active = false;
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
    if (this.hudLabels.length < 11) return;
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
    // 2026-12-18：炉热（何时进白热 / 还差多少分）与连击（当前连击数 / 倍率档位 / 距下一档）。
    const statusLayout = BATTLE_STATUS_LAYOUT;
    const heatStatus = getHeatStatus(snapshot.heat ?? 0, Boolean(snapshot.overdriveActive), snapshot.overdriveRemainingMs ?? 0, snapshot.overdriveDurationMs ?? 0);
    const comboStatus = getComboStatus(snapshot.combo ?? 0, snapshot.comboCap ?? 5);
    if (heatStatus.overdrive) {
      this.setHudText(7, formatText(MVP_TEXT["sys.hud.overdrive"], { seconds: heatStatus.remainingSeconds.toFixed(1) }));
      this.setHudText(8, formatText(MVP_TEXT["sys.hud.overdriveBonus"], { mult: formatHudMultiplier(snapshot.overdriveScoreMultiplier ?? 2) }));
    } else {
      this.setHudText(7, formatText(MVP_TEXT["sys.hud.heat"], { heat: heatStatus.percent }));
      this.setHudText(8, formatText(MVP_TEXT["sys.hud.heatNeed"], { need: heatStatus.needed }));
    }
    this.setHudText(9, formatText(MVP_TEXT["sys.hud.combo"], { combo: comboStatus.combo, mult: comboStatus.multiplier }));
    if (comboStatus.atCap) this.setHudText(10, formatText(MVP_TEXT["sys.hud.comboCap"], { cap: comboStatus.cap }));
    else this.setHudText(10, formatText(MVP_TEXT["sys.hud.comboNext"], { need: comboStatus.hitsToNext, next: comboStatus.multiplier + 1 }));
    this.hudLabels[7].color = heatStatus.overdrive ? HUD_HEAT_GLOW_COLOR : heatStatus.nearReady ? HUD_HEAT_WARN_COLOR : HUD_TEXT_COLOR;
    this.hudLabels[8].color = heatStatus.overdrive || heatStatus.nearReady ? HUD_HEAT_WARN_COLOR : HUD_MUTED_COLOR;
    this.hudLabels[9].color = comboStatus.multiplier >= 4 ? HUD_HEAT_GLOW_COLOR : comboStatus.multiplier >= 2 ? HUD_HEAT_WARN_COLOR : HUD_TEXT_COLOR;
    this.hudLabels[10].color = comboStatus.atCap ? HUD_HEAT_GLOW_COLOR : HUD_MUTED_COLOR;
    const bars = this.statusBarsGraphics;
    if (bars) {
      bars.clear();
      const halfBarWidth = statusLayout.width / 2 - statusLayout.paddingX * 2;
      const heatFill = heatStatus.overdrive ? HUD_HEAT_GLOW_COLOR : heatStatus.nearReady ? HUD_HEAT_WARN_COLOR : HUD_HEAT_COLOR;
      const comboFill = comboStatus.multiplier >= 4 ? HUD_HEAT_GLOW_COLOR : comboStatus.multiplier >= 2 ? HUD_HEAT_WARN_COLOR : HUD_HEAT_COLOR;
      this.drawStatusBar(bars, -statusLayout.width / 2 + statusLayout.paddingX, statusLayout.barY, halfBarWidth, statusLayout.barHeight, heatStatus.progress, heatFill);
      this.drawStatusBar(bars, statusLayout.paddingX, statusLayout.barY, halfBarWidth, statusLayout.barHeight, comboStatus.progress, comboFill);
    }
    if (this.hudHintLabel) this.hudHintLabel.node.active = true;
  }

  private drawStatusBar(g: Graphics, x: number, y: number, width: number, height: number, ratio: number, fill: Color): void {
    const clamped = Math.max(0, Math.min(1, Number.isFinite(ratio) ? ratio : 0));
    g.fillColor = HUD_BAR_TRACK_COLOR;
    g.rect(x, y - height / 2, width, height);
    g.fill();
    if (clamped > 0) {
      g.fillColor = fill;
      g.rect(x, y - height / 2, Math.max(0, width * clamped), height);
      g.fill();
    }
    g.strokeColor = HUD_BAR_BORDER_COLOR;
    g.lineWidth = 1;
    g.rect(x, y - height / 2, width, height);
    g.stroke();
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
    this.choiceRoulette = null;
    this.finaleOverlay = null;
    this.codexGlowEffects = [];
    this.uiRoot.removeAllChildren();
    this.resetFeedback();
    this.hudLabels = [];
    this.hudTextCache = [];
    this.renderSamples = [];
    this.frameSamples = [];
    this.lastRenderMs = 0;
    this.hudHintLabel = null;
    this.statusBarsGraphics = null;
    this.tutorialHintLabel = null;
    this.tutorialHintArrows = null;
    this.tutorialHintKind = "";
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
    this.toolScroll = null;
    this.cardScroll = null;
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
    this.coreShatterMs = 0;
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
      // 2026-12-17 用户要求：高屏上战斗界面下方原来会露出空白；按实际可见高度把战斗底板铺满整屏。
      const visible = view.getVisibleSize();
      const scale = this.worldScale > 0 ? this.worldScale : Math.min(visible.width / 720, visible.height / 1280);
      const visibleHalfHeight = scale > 0 ? visible.height / scale / 2 : 640;
      const halfHeight = Math.max(640, visibleHalfHeight);
      g.fillColor = colorFromHex(COMBAT_PALETTE.background);
      g.fillRect(-360, -640, 720, 1280);
      if (halfHeight > 640) {
        g.fillRect(-360, 640, 720, halfHeight - 640);
        g.fillRect(-360, -halfHeight, 720, halfHeight - 640);
      }
      g.strokeColor = new Color(34, 52, 62, 13);
      g.lineWidth = 1;
      for (let x = -352; x <= 352; x += 32) { g.moveTo(x, -(halfHeight - 32)); g.lineTo(x, halfHeight - 32); }
      for (let y = -(halfHeight - 32); y <= halfHeight - 32; y += 32) { g.moveTo(-352, y); g.lineTo(352, y); }
      g.stroke();
      g.fillColor = new Color(11, 26, 34, 220);
      g.fillRect(-360, halfHeight - 50, 720, 50); g.fillRect(-360, -halfHeight, 720, 50);
      g.fillRect(-360, -(halfHeight - 50), 22, (halfHeight - 50) * 2); g.fillRect(338, -(halfHeight - 50), 22, (halfHeight - 50) * 2);
      g.strokeColor = new Color(94, 242, 232, 70); g.lineWidth = 2;
      g.moveTo(-338, halfHeight - 50); g.lineTo(338, halfHeight - 50); g.moveTo(-338, -(halfHeight - 50)); g.lineTo(338, -(halfHeight - 50)); g.stroke();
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
    // 2026-12-16: the full-screen whitehot blob is replaced by the paddle-anchored dynamic flame.
    if (this.whitehotSprite.node.active) this.whitehotSprite.node.active = false;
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
    this.coreShatterMs = 0;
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

  private makeLabel(text: string, x: number, y: number, fontSize = 28, color = UI_COLOR.text, width = 650, height = fontSize + 18, align: "left" | "center" | "right" = "center"): Label {
    const label = createPixelLabel(this.uiRoot, text, x, y, {
      fontSize,
      color,
      width,
      height,
      align,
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
        // 出炉卡片悬浮期间拦截下层按钮，点击只负责收起卡片。
        if (this.finaleOverlay) return;
        if (button.pointerId !== null) return;
        button.pointerId = event?.pointerId ?? 0;
        this.setButtonPressed(button, true);
      }, this);
      node.on(Input.EventType.TOUCH_END, (event: any) => {
        if (this.finaleOverlay) return;
        if (button.pointerId !== (event?.pointerId ?? 0)) return;
        const clicked = button.pressed;
        button.pointerId = null;
        this.setButtonPressed(button, false);
        if (clicked) onClick();
      }, this);
      node.on(Input.EventType.TOUCH_CANCEL, (event: any) => {
        if (this.finaleOverlay) return;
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
    if (this.finaleOverlay) {
      // 出场保护 0.28 秒，避免玩家还在点战斗区把刚落下的喜报直接点掉；之后点击任意处才收起。
      if (this.finaleOverlay.elapsed > 0.28) this.finishFinaleOverlay();
      return;
    }
    if (this.mode === "choice" && this.choiceRoulette) { this.finishChoiceRoulette(); return; }
    if (this.activePointerId !== null) return;
    this.activePointerId = event.pointerId ?? 0;
    this.lastPointerX = this.toWorldX(event);
    this.lastPointerY = this.toWorldY(event);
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
    const y = this.toWorldY(event);
    if (this.activePointerId === null) {
      this.activePointerId = pointerId;
      this.lastPointerX = x;
      this.lastPointerY = y;
      return;
    }
    if (this.activePointerId !== pointerId) return;
    const deltaX = x - this.lastPointerX;
    const deltaY = y - this.lastPointerY;
    this.lastPointerX = x;
    this.lastPointerY = y;
    if (this.mode === "scene-hub") {
      this.sceneSwipeDelta += deltaX;
      if (this.sceneCarousel) this.sceneCarousel.setPosition(-this.sceneFocusIndex * this.sceneCardSpacing + this.sceneSwipeDelta, p02ScreenRect(P02_HOMEPAGE_LAYOUT.card).y, 0);
      return;
    }
    if (Math.abs(deltaX) > 0.01) this.onCommand({ type: "MOVE_PADDLE_BY", deltaX: deltaX * PADDLE_TOUCH_SENSITIVITY });
  }

  private onTouchEnd(event: any): void {
    if (this.paused) return;
    const pointerId = event.pointerId ?? 0;
    if (this.activePointerId === pointerId) this.activePointerId = null;
    this.resetPressedButtons(pointerId);
    if (this.toolScroll && this.toolScroll.dragging) {
      this.toolScroll.dragging = false;
      if (!this.toolScroll.moved) this.toolScroll.velocity = 0;
    }
    if (this.cardScroll && this.cardScroll.dragging) {
      this.cardScroll.dragging = false;
      if (!this.cardScroll.moved) this.cardScroll.velocity = 0;
    }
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
      } else {
        // 2026-12-19：拖得不远不近时回弹到当前卡，避免卡片停在半路。
        this.updateSceneCarousel(false);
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
    if (this.toolScroll) {
      this.toolScroll.dragging = false;
      this.toolScroll.velocity = 0;
    }
    if (this.cardScroll) {
      this.cardScroll.dragging = false;
      this.cardScroll.velocity = 0;
    }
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
