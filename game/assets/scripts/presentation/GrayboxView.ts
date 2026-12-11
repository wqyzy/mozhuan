import {
  Color,
  Graphics,
  Input,
  input,
  Label,
  Node,
  Size,
  Sprite,
  type SpriteFrame,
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
import { AssetCatalog } from "./AssetCatalog";
import { COMPONENT_SPEC, type ButtonSize } from "./theme/components";
import { SEMANTIC_COLOR } from "./theme/semantic";
import {
  createPixelLabel,
  drawPixelBall,
  drawPixelButton,
  drawPixelCard,
  drawPixelCore,
  drawPixelDockItem,
  drawPixelPanel,
  drawPixelProgress,
  pixelColor,
  resolveButtonLayout,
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
  backgroundId: string;
  sprite: Sprite | null;
  icon: Sprite | null;
  label: Label;
  width: number;
  height: number;
  accent: boolean;
  disabled: boolean;
  pressed: boolean;
  pointerId: number | null;
  style: "button" | "card";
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
const VISUAL_BALL_RADIUS = COMBAT_BALL_VISUAL_RADIUS;
const MAX_FLOATERS = 10;
const MAX_TRAIL_SEGMENTS = COMBAT_FEEDBACK_PRESETS.comfort.trailNodes;
const MIN_BUTTON_HEIGHT = COMPONENT_SPEC.button.minHeight;
const UI_COLOR = {
  canvas: pixelColor(SEMANTIC_COLOR["bg.canvas"]),
  panel: pixelColor(SEMANTIC_COLOR["surface.panel"]),
  raised: pixelColor(SEMANTIC_COLOR["surface.raised"]),
  text: pixelColor(SEMANTIC_COLOR["text.primary"]),
  muted: pixelColor(SEMANTIC_COLOR["text.secondary"]),
  primary: pixelColor(SEMANTIC_COLOR["action.primary"]),
  primaryText: pixelColor(SEMANTIC_COLOR["action.primaryText"]),
  secondary: pixelColor(SEMANTIC_COLOR["action.secondary"]),
  danger: pixelColor(SEMANTIC_COLOR["state.danger"]),
  warning: pixelColor(SEMANTIC_COLOR["state.warning"]),
  success: pixelColor(SEMANTIC_COLOR["state.success"]),
  selected: pixelColor(SEMANTIC_COLOR["state.selected"]),
  disabled: pixelColor(SEMANTIC_COLOR["state.disabled"]),
  frame: pixelColor(SEMANTIC_COLOR["border.frame"]),
};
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
  return suffix === "goal"
    ? (order.goal.type === "boss" ? "先破 12 块护盾，再击破炼器核心" : "击破炼器核心，砖块可以不清")
    : order.name + "，火候要稳。";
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
  private readonly backgroundSprite: Sprite;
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
  private selectedDailyOrderId = "";
  private selectedToolId: string | null = null;
  private currentBallItemId: string | null = null;
  private sceneCards: Node[] = [];
  private sceneCardViews: SceneHubCardView[] = [];
  private sceneCarousel: Node | null = null;
  private sceneFocusIndex = 0;
  private sceneCardSpacing = 520;
  private sceneSwipeStartX = 0;
  private sceneSwipeDelta = 0;
  private sceneCarouselTargetX: number | null = null;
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
  private codexSelectedSkin = "default";
  private codexEquipmentLabel = "";
  private codexOnBack?: () => void;
  private introActive = false;
  private introElapsed = 0;
  private introScene = -1;
  private introOnDone?: (skipped: boolean) => void;
  private introFade: Graphics | null = null;
  private introTitle: Label | null = null;
  private paused = false;
  private pauseOverlay: Node | null = null;

  constructor(root: Node, onCommand: (command: ViewCommand) => void, loadBundle?: (name: string) => Promise<void>) {
    this.root = root;
    this.onCommand = onCommand;
    this.assets = new AssetCatalog(loadBundle);
    const visible = view.getVisibleSize();
    const scale = Math.min(visible.width / 720, visible.height / 1280);

    this.world = new Node("GrayboxWorld");
    this.world.parent = root;
    this.world.setPosition(0, 0, 0);
    this.world.setScale(scale, scale, scale);
    const worldTransform = this.world.addComponent(UITransform);
    worldTransform.contentSize = new Size(720, 1280);

    this.backgroundNode = new Node("AssetBackground");
    this.backgroundNode.parent = this.world;
    this.backgroundSprite = this.makeAssetSprite("v05.bg.shop", this.backgroundNode, 0, 0, 720, 1280);
    this.bossBackdropSprite = this.makeAssetSprite("v05.boss.bell.phase1", this.backgroundNode, 0, 120, 300, 300);
    this.bossBackdropSprite.color = new Color(255, 255, 255, 90);
    this.bossCoreSprite = this.makeAssetSprite("v05.boss.core.phase2", this.backgroundNode, 0, 120, 220, 220);
    this.bossCoreSprite.color = new Color(255, 255, 255, 70);
    this.bossShieldSprite = this.makeAssetSprite("v05.boss.shield.phase1", this.backgroundNode, 0, 120, 260, 260);
    this.bossShieldSprite.color = new Color(255, 255, 255, 80);
    this.whitehotSprite = this.makeAssetSprite("v05.fx.whitehot", this.backgroundNode, 0, 0, 720, 1280);
    this.whitehotSprite.node.active = false;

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
    const node = new Node(id ? "asset:" + id : "AssetSprite");
    node.parent = parent;
    node.setPosition(x, y, 0);
    node.addComponent(UITransform).contentSize = new Size(width, height);
    const sprite = node.addComponent(Sprite);
    const sliced = Boolean(id && (id.includes("button") || id.includes("panel") || id.includes("card") || id.includes("order.") || id.includes("tool.") || id.includes("codex.")));
    sprite.sizeMode = Sprite.SizeMode.CUSTOM;
    sprite.type = sliced ? Sprite.Type.SLICED : Sprite.Type.SIMPLE;
    sprite.spriteFrame = this.assets.getSprite(id);
    sprite.color = new Color(255, 255, 255, Math.round(clamp01(alpha) * 255));
    return sprite;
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

  private makeStatusLabel(parent: Node, text: string, kind: "locked" | "complete", x: number, y: number, width = 150, color = UI_COLOR.muted): Label {
    const node = new Node("StatusBadge:" + kind);
    node.parent = parent;
    node.setPosition(x, y, 0);
    node.addComponent(UITransform).contentSize = new Size(width, 30);
    const icon = this.makeOptionalAssetSprite("v05.ui.badge.status." + kind, node, -width / 2 + 14, 0, 26, 26);
    if (!icon) {
      const g = node.addComponent(Graphics);
      g.fillColor = kind === "locked" ? UI_COLOR.disabled : UI_COLOR.success;
      g.circle(-width / 2 + 14, 0, 11);
      g.fill();
    }
    const label = this.makeLabel(text, 8, 0, 17, color, width - 34, 26);
    label.node.parent = node;
    label.node.setPosition(8, 0, 0);
    label.horizontalAlign = Label.HorizontalAlign.RIGHT;
    return label;
  }

  private makeNameplate(parent: Node, text: string, x: number, y: number, width: number, height = 56, fontSize = 20, color = UI_COLOR.text): Label {
    this.makeOptionalAssetSprite("v05.ui.badge.nameplate", parent, x, y, width, height);
    return this.makeLabel(text, x, y, fontSize, color, width - 28, height - 8);
  }

  private makePanel(parent: Node, x: number, y: number, width: number, height: number, alpha = 250): Node {
    const node = new Node("PixelPanel");
    node.parent = parent;
    node.setPosition(x, y, 0);
    node.addComponent(UITransform).contentSize = new Size(width, height);
    if (this.makeOptionalAssetSprite("v05.ui.panel.main", node, 0, 0, width, height, alpha / 255)) return node;
    const g = node.addComponent(Graphics);
    drawPixelPanel(g, width, height, { tone: "panel", shadow: false });
    return node;
  }

  private makeTicketPanel(parent: Node, x: number, y: number, width: number, height: number): Node {
    const node = new Node("PixelOrderTicketPanel");
    node.parent = parent;
    node.setPosition(x, y, 0);
    node.addComponent(UITransform).contentSize = new Size(width, height);
    const assetId = width >= height ? "v05.ui.panel.order.wide" : "v05.ui.panel.order.tall";
    if (this.makeOptionalAssetSprite(assetId, node, 0, 0, width, height)) return node;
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
    if (!paused) return;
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
    if (label) label.font = this.assets.getFont(label.fontSize >= 34 ? "font.title" : "font.body");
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
  }

  /** Ephemeral feedback for share outcomes without replacing the settlement. */
  showNotice(message: string): void {
    if (!message) return;
    this.spawnFloater(message, 0, -365, COLOR_ACCENT, 23);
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
      this.sceneCarousel.setPosition(next, 0, 0);
      if (Math.abs(this.sceneCarouselTargetX - next) < 0.5) {
        this.sceneCarousel.setPosition(this.sceneCarouselTargetX, 0, 0);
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
      this.introFade.fillRect(-360, -640, 720, 1280);
    }
    if (this.introTitle) this.introTitle.node.setPosition(0, this.introTitle.node.position.y + dt * 2, 0);
  }

  private advanceIntro(): void {
    if (!this.introActive) return;
    if (this.introScene < 2) this.renderIntroScene(this.introScene + 1);
    else this.finishIntro(false);
  }

  private renderIntroScene(scene: number): void {
    this.introScene = scene;
    this.introElapsed = 0;
    const background = scene === 0 ? "v05.bg.storefront" : scene === 1 ? "v05.bg.shopInterior" : "v05.bg.battle";
    this.beginScreen(background, 0);
    if (scene === 0) {
      this.makePanel(this.uiRoot, 0, 430, 420, 90);
      this.makeLabel("炉火不熄", 0, 430, 54, COLOR_HOT, 650, 80);
      this.makeAssetSprite("v05.ware.denggou", this.uiRoot, 0, 300, 150, 150);
      this.makeStoryPanel(0, 80, 600, 220);
      this.makeLabel(MVP_TEXT["sys.scene.tutorial.role"], 0, 115, 27, new Color(255, 246, 224), 560, 52);
      this.makeLabel("从今天起，接手半间炉。", 0, 50, 22, new Color(255, 246, 224), 560, 42);
    } else if (scene === 1) {
      this.makeStoryPanel(0, 390, 620, 96);
      this.introTitle = this.makeLabel("天生奇宝 · 余火球", 0, 390, 30, COLOR_HOT, 590, 52);
      this.makeStoryPanel(0, 175, 600, 220);
      this.makeLabel(MVP_TEXT["sys.scene.tutorial.gift"], 0, 215, 26, new Color(255, 246, 224), 560, 48);
      this.makeLabel("拖动老火钳，让它替你击破核心。", 0, 150, 21, new Color(255, 246, 224), 560, 44);
    } else {
      this.makeAssetSprite("v05.scene.lantern-street", this.uiRoot, 0, 365, 320, 160);
      this.makeStoryPanel(0, 235, 620, 96);
      this.introTitle = this.makeLabel("第一处委托 · 灯市街", 0, 235, 31, COLOR_HOT, 590, 52);
      this.makeStoryPanel(0, 55, 600, 200);
      this.makeLabel(MVP_TEXT["sys.scene.tutorial.request"], 0, 85, 27, new Color(255, 246, 224), 560, 48);
      this.makeLabel("先选场景，再选订单，最后开炉。", 0, 30, 21, new Color(255, 246, 224), 560, 36);
    }
    this.makeButton(scene < 2 ? "点击继续" : "开始营业", 0, -260, 420, 96, () => this.advanceIntro(), true, 26);
    this.makeButton("跳过过场", 0, -390, 260, 72, () => this.finishIntro(true), false, 19);
    this.emitParticles(0, 220, 18, COLOR_HOT, false, 180);
    const fadeNode = new Node("IntroFade");
    fadeNode.parent = this.uiRoot;
    fadeNode.addComponent(UITransform).contentSize = new Size(720, 1280);
    this.introFade = fadeNode.addComponent(Graphics);
    this.introFade.fillColor = new Color(18, 14, 11, 255);
    this.introFade.fillRect(-360, -640, 720, 1280);
  }

  private makeStoryPanel(x: number, y: number, width: number, height: number): void {
    const node = new Node("StoryPanel");
    node.parent = this.uiRoot;
    node.setPosition(x, y, 0);
    node.addComponent(UITransform).contentSize = new Size(width, height);
    if (this.makeOptionalAssetSprite("v05.ui.panel.dialog", node, 0, 0, width, height)) return;
    if (this.makeOptionalAssetSprite("v05.ui.panel.help", node, 0, 0, width, height)) return;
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

  private finishIntro(skipped: boolean): void {
    if (!this.introActive) return;
    this.introActive = false;
    this.introFade = null;
    this.introTitle = null;
    const done = this.introOnDone;
    this.introOnDone = undefined;
    if (done) done(skipped);
  }

  showStorefront(coins: number): void {
    this.showSceneHub([{
      id: "lantern-street",
      name: "灯市街",
      request: "上元前让灯市街重新亮起来",
      accent: "#D97836",
      unlocked: true,
      completed: false,
      completedCount: 0,
      totalScore: 0,
    }], "lantern-street", coins, 0);
  }

  showSceneHub(cards: SceneHubCardView[], focusedSceneId: string, coins: number, fragments: number): void {
    this.beginScreen("v05.bg.storefront", 0);
    this.mode = "scene-hub";
    this.sceneCardViews = cards;
    this.sceneCards = [];
    this.sceneFocusIndex = Math.max(0, cards.findIndex((card) => card.id === focusedSceneId));
    if (this.sceneFocusIndex >= cards.length) this.sceneFocusIndex = 0;
    if (!this.makeOptionalAssetSprite("v05.ui.header.scenes", this.uiRoot, 0, 520, 636, 120)) this.makePanel(this.uiRoot, 0, 520, 636, 120);
    this.makeLabel(MVP_TEXT["sys.scene.hubTitle"], -70, 548, 30, UI_COLOR.text, 420, 42);
    this.makeLabel("场景大厅", -70, 510, 18, UI_COLOR.muted, 420, 28);
    this.makeLabel(formatText(MVP_TEXT["sys.shop.coins"], { coins }), 220, 548, 20, UI_COLOR.warning, 180, 30);
    this.makeLabel(formatText(MVP_TEXT["sys.scene.fragments"], { count: fragments }), 220, 514, 16, UI_COLOR.muted, 180, 24);
    const carousel = new Node("SceneCarousel");
    carousel.parent = this.uiRoot;
    carousel.setPosition(0, 190, 0);
    carousel.addComponent(UITransform).contentSize = new Size(720, 560);
    this.sceneCarousel = carousel;
    cards.forEach((card, index) => this.sceneCards.push(this.makeSceneCard(card, index, carousel)));
    this.makeButton("‹", -305, 190, 72, 96, () => this.focusScene(-1), false, 28, false, undefined, undefined, "button", "sm");
    this.makeButton("›", 305, 190, 72, 96, () => this.focusScene(1), false, 28, false, undefined, undefined, "button", "sm");
    const primary = this.makeButton("", 0, -120, 540, 96, () => {
      const card = this.sceneCardViews[this.sceneFocusIndex];
      if (card?.unlocked) this.command({ type: "OPEN_SCENE_ORDERS", sceneId: card.id });
    }, true, 24, false, undefined, undefined, "button", "lg");
    this.scenePrimaryLabel = primary.getChildByName("ButtonLabel")?.getComponent(Label) ?? null;
    this.makeButton("重玩纪录", -150, -235, 280, 88, () => this.command({ type: "SHOW_CODEX" }), false, 20, false, "v05.ui.icon.record", undefined, "button", "md");
    this.makeButton("场景宝箱", 150, -235, 280, 88, () => {
      const card = this.sceneCardViews[this.sceneFocusIndex];
      if (card?.unlocked) this.command({ type: "OPEN_SCENE_INVENTORY", sceneId: card.id });
    }, false, 20, false, "v05.ui.icon.chest", undefined, "button", "md");
    this.makePanel(this.uiRoot, 0, -430, 636, 132);
    this.makeButton("炉具铺", -240, -430, 150, 96, () => this.command({ type: "ENTER_SHOP" }), false, 18, false, "v05.ui.icon.furnace", undefined, "button", "dock");
    this.makeButton("图鉴", -80, -430, 150, 96, () => this.command({ type: "SHOW_CODEX" }), true, 18, false, "v05.ui.icon.codex", undefined, "button", "dock");
    this.makeButton("纪录", 80, -430, 150, 96, () => this.command({ type: "SHOW_CODEX" }), false, 18, false, "v05.ui.icon.record", undefined, "button", "dock");
    this.makeButton("设置", 240, -430, 150, 96, () => this.command({ type: "SHOW_SETTINGS" }), false, 18, false, "v05.ui.icon.settings", undefined, "button", "dock");
    this.updateSceneCarousel(true);
  }

  private makeSceneCard(card: SceneHubCardView, index: number, parent: Node): Node {
    const node = new Node("SceneCard:" + card.id);
    node.parent = parent;
    node.setPosition(index * this.sceneCardSpacing, 0, 0);
    node.addComponent(UITransform).contentSize = new Size(500, 430);
    const g = node.addComponent(Graphics);
    const accent = this.parseHexColor(card.accent, UI_COLOR.warning);
    drawPixelCard(g, 500, 430, false, !card.unlocked);
    if (!card.unlocked) {
      const lock = this.makeLabel("未解锁", 0, 20, 34, UI_COLOR.muted, 420, 60);
      lock.node.parent = node;
      const hint = this.makeLabel("完成前一处场景后开启", 0, -45, 18, UI_COLOR.muted, 420, 36);
      hint.node.parent = node;
      return node;
    }
    if (card.assetId) this.makeAssetSprite(card.assetId, node, 0, 145, 440, 140);
    else this.makePanel(node, 0, 145, 440, 140, 220);
    const title = this.makeLabel(card.name, 0, 55, 36, accent, 450, 52);
    title.node.parent = node;
    const request = this.makeLabel(card.request, 0, 15, 20, UI_COLOR.text, 440, 56);
    request.node.parent = node;
    const progress = this.makeLabel(formatText(MVP_TEXT["sys.scene.completedCount"], { completed: card.completedCount, total: 5 }), 0, -45, 21, UI_COLOR.muted, 440, 34);
    progress.node.parent = node;
    const score = this.makeLabel(formatText(MVP_TEXT["sys.scene.totalScore"], { score: card.totalScore }), 0, -85, 24, accent, 440, 38);
    score.node.parent = node;
    const status = this.makeLabel(card.completed ? "场景已完成 · 可重玩" : "点击场景查看订单", 0, -125, 17, UI_COLOR.muted, 440, 30);
    status.node.parent = node;
    const dotGraphics = node.addComponent(Graphics);
    for (let dot = 0; dot < 5; dot++) {
      dotGraphics.fillColor = dot < card.completedCount ? accent : UI_COLOR.disabled;
      dotGraphics.rect(-40 + dot * 18, -171, 12, 6);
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
      this.sceneCarousel.setPosition(target, 0, 0);
      this.sceneCarouselTargetX = null;
    } else {
      this.sceneCarouselTargetX = target;
    }
    this.sceneCards.forEach((card, index) => {
      const scale = index === this.sceneFocusIndex ? 1 : 0.92;
      card.setScale(scale, scale, 1);
    });
    const focused = this.sceneCardViews[this.sceneFocusIndex];
    if (this.scenePrimaryLabel) {
      this.scenePrimaryLabel.string = !focused || !focused.unlocked
        ? MVP_TEXT["sys.scene.locked"]
        : focused.completed ? MVP_TEXT["sys.scene.replay"] : MVP_TEXT["sys.scene.viewOrders"];
    }
  }

  private parseHexColor(value: string, fallback: Color): Color {
    const match = /^#?([0-9a-f]{6})$/i.exec(value);
    if (!match) return fallback;
    const hex = parseInt(match[1], 16);
    return new Color((hex >> 16) & 255, (hex >> 8) & 255, hex & 255);
  }

  showSceneOrders(view: SceneOrdersView): void {
    this.beginScreen("v05.bg.shopInterior", 0);
    if (view.assetId) this.makeAssetSprite(view.assetId, this.uiRoot, 0, 505, 620, 150, 0.18);
    const accent = this.parseHexColor(view.accent, UI_COLOR.warning);
    this.makePanel(this.uiRoot, 0, 510, 636, 156);
    this.makeLabel(formatText(MVP_TEXT["sys.scene.ordersTitle"], { scene: view.name }), 0, 552, 36, accent, 600, 48);
    this.makeLabel(formatText(MVP_TEXT["sys.scene.request"], { request: view.request }), 0, 505, 20, UI_COLOR.text, 600, 40);
    this.makeLabel(formatText(MVP_TEXT["sys.scene.totalScore"], { score: view.totalScore }), -150, 462, 22, UI_COLOR.warning, 280, 32);
    this.makeLabel(formatText(MVP_TEXT["sys.scene.chestProgress"], { claimed: view.chests.filter((chest) => chest.claimed).length }), 170, 462, 17, UI_COLOR.muted, 280, 28);
    view.orders.forEach((order, index) => this.makeSceneOrderCard(order, index, 340 - index * 128));
    this.makePanel(this.uiRoot, 0, -300, 636, 116);
    view.chests.forEach((chest, index) => {
      const text = chest.claimed
        ? MVP_TEXT["sys.scene.chestClaimed"]
        : chest.unlocked
          ? formatText(MVP_TEXT["sys.scene.chestClaim"], { threshold: chest.threshold })
          : formatText(MVP_TEXT["sys.scene.chestLocked"], { threshold: chest.threshold });
      this.makeButton(text, -205 + index * 205, -300, 190, 88, () => this.command({ type: "CLAIM_SCENE_CHEST", sceneId: view.sceneId, threshold: chest.threshold }), chest.unlocked && !chest.claimed, 17, !chest.unlocked || chest.claimed);
    });
    this.makeButton("炉具与装备", -150, -430, 280, 88, () => this.command({ type: "ENTER_SHOP" }), false, 20);
    this.makeButton("宝箱与装备", 150, -430, 280, 88, () => this.command({ type: "OPEN_SCENE_INVENTORY", sceneId: view.sceneId }), false, 20);
    this.makeButton(MVP_TEXT["sys.scene.backHub"], 0, -545, 460, 88, () => this.command({ type: "OPEN_SCENE_HUB" }), true, 23);
  }

  private makeSceneOrderCard(order: SceneOrderView, index: number, y: number): Node {
    const selected = index === 0 && order.unlocked && !order.completed;
    const node = this.makeButton("", 0, y, 620, 120, () => this.command({ type: "SELECT_SCENE_ORDER", orderId: order.id }), selected, 1, !order.unlocked, undefined, undefined, "card");
    const baseLabel = node.getChildByName("ButtonLabel")?.getComponent(Label);
    if (baseLabel) baseLabel.node.active = false;
    if (order.assetId) this.makeAssetSprite(order.assetId, node, -232, 0, 84, 84);
    const title = this.makeLabel(order.name, -160, 30, 28, UI_COLOR.text, 300, 40);
    title.node.parent = node; title.node.setPosition(-25, 30, 0); title.horizontalAlign = Label.HorizontalAlign.LEFT;
    const meta = this.makeLabel(resolveText("sys.scene.build." + order.buildTag) + " · " + RARITY_NAMES[order.rarity], -160, -6, 17, UI_COLOR.muted, 300, 28);
    meta.node.parent = node; meta.node.setPosition(-25, -6, 0); meta.horizontalAlign = Label.HorizontalAlign.LEFT;
    const status = !order.unlocked ? MVP_TEXT["sys.scene.orderLocked"] : order.completed ? MVP_TEXT["sys.scene.orderCompleted"] : MVP_TEXT["sys.scene.orderCurrent"];
    this.makeStatusLabel(node, status, !order.unlocked ? "locked" : "complete", 232, 30, 150, selected ? UI_COLOR.warning : UI_COLOR.muted);
    const reward = this.makeLabel(order.basePrice + " 炉钱", 232, -2, 20, UI_COLOR.warning, 150, 30);
    reward.node.parent = node; reward.node.setPosition(232, -2, 0); reward.horizontalAlign = Label.HorizontalAlign.RIGHT;
    if (order.completed) {
      const best = this.makeLabel(Math.round(order.bestTimeMs / 1000) + " 秒", 232, -32, 16, UI_COLOR.muted, 150, 24);
      best.node.parent = node; best.node.setPosition(232, -32, 0); best.horizontalAlign = Label.HorizontalAlign.RIGHT;
    }
    return node;
  }

  showSceneInventory(view: SceneInventoryView): void {
    this.beginScreen("v05.bg.shopInterior", 0);
    this.makePanel(this.uiRoot, 0, 560, 636, 100);
    this.makeLabel(view.sceneName + " · 宝箱与装备", 0, 570, 34, UI_COLOR.warning, 600, 44);
    this.makeLabel(formatText(MVP_TEXT["sys.scene.fragments"], { count: view.fragments }), 0, 532, 18, UI_COLOR.muted, 600, 26);
    this.makePanel(this.uiRoot, 0, 405, 636, 200);
    this.makeButton(view.itemEffectsEnabled ? "关闭道具效果" : "开启道具效果", 0, 445, 460, 96, () => this.command({ type: "SET_ITEM_EFFECTS_ENABLED", enabled: !view.itemEffectsEnabled }), view.itemEffectsEnabled, 21);
    const ballName = view.ballItemId ? view.items.find((item) => item.id === view.ballItemId)?.name ?? "已装备" : "未装备";
    const paddleName = view.paddleItemId ? view.items.find((item) => item.id === view.paddleItemId)?.name ?? "已装备" : "未装备";
    this.makeLabel("余火球：" + ballName, -150, 380, 18, UI_COLOR.text, 280, 28);
    this.makeLabel("老火钳：" + paddleName, 150, 380, 18, UI_COLOR.text, 280, 28);
    this.makeLabel("普通 45% · 精良 30% · 稀有 18% · 史诗 6% · 神话 1%\n5 箱保底史诗或更好 · 15 箱保底神话 · 重复转化碎片", 0, 325, 16, UI_COLOR.muted, 600, 42);
    view.items.forEach((item, index) => {
      const column = index % 2;
      const row = Math.floor(index / 2);
      const x = column === 0 ? -160 : 160;
      const y = 220 - row * 160;
      const node = new Node("InventoryCard:" + item.id);
      node.parent = this.uiRoot;
      node.setPosition(x, y, 0);
      node.addComponent(UITransform).contentSize = new Size(300, 150);
      const g = node.addComponent(Graphics);
      drawPixelCard(g, 300, 150, item.equipped, item.count <= 0);
      const tile = new Node("RarityTile");
      tile.parent = node;
      tile.setPosition(-104, 28, 0);
      tile.addComponent(UITransform).contentSize = new Size(64, 64);
      const itemAsset = item.slot === "ball" ? "v05.item.ember.group" : "v05.item.tongs.group";
      const itemAlpha = item.count > 0 ? 1 : 0.35;
      if (!this.makeOptionalAssetSprite(itemAsset, tile, 0, 6, 52, 52, itemAlpha)) this.makeRarityBadge(tile, item.rarity, 0, 6, 44, true, itemAlpha);
      else this.makeRarityBadge(tile, item.rarity, 20, -18, 20, false, itemAlpha);
      const title = this.makeLabel(item.name, -52, 48, 20, UI_COLOR.warning, 190, 28);
      title.node.parent = node; title.node.setPosition(35, 48, 0); title.horizontalAlign = Label.HorizontalAlign.LEFT;
      const meta = this.makeLabel((item.slot === "ball" ? "余火球" : "老火钳") + " · 持有 " + item.count, -52, 20, 16, UI_COLOR.muted, 190, 24);
      meta.node.parent = node; meta.node.setPosition(35, 20, 0); meta.horizontalAlign = Label.HorizontalAlign.LEFT;
      const equip = this.makeButton(item.equipped ? "卸下" : "装备", -72, -52, 128, 56, () => {
        if (item.equipped) this.command({ type: "UNEQUIP_CHEST_ITEM", slot: item.slot });
        else this.command({ type: "EQUIP_CHEST_ITEM", itemId: item.id });
      }, item.equipped, 16, item.count <= 0, undefined, undefined, "card");
      equip.parent = node; equip.setPosition(-72, -52, 0);
      const exchange = this.makeButton("兑换 " + item.exchangeCost, 72, -52, 128, 56, () => this.command({ type: "EXCHANGE_CHEST_ITEM", itemId: item.id }), false, 16, view.fragments < item.exchangeCost, undefined, undefined, "card");
      exchange.parent = node; exchange.setPosition(72, -52, 0);
    });
    this.makeButton("返回场景订单", 0, -450, 460, 96, () => this.command({ type: "OPEN_SCENE_ORDERS", sceneId: view.sceneId }), true, 23);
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
    this.beginScreen("v05.bg.daily");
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
    if (!this.makeOptionalAssetSprite("v05.ui.header.furnace", this.uiRoot, 0, 550, 560, 90)) this.makeStoryPanel(0, 550, 560, 90);
    this.makeLabel(MVP_TEXT["sys.shop.title"], 0, 550, 34, COLOR_HOT, 520, 50);
    this.makeStoryPanel(-190, 465, 300, 70);
    this.makeLabel(formatText(MVP_TEXT["sys.shop.coins"], { coins }), -190, 465, 21, new Color(255, 246, 224), 280, 34);
    this.makeStoryPanel(190, 465, 300, 70);
    this.makeLabel(
      campaign.chapterCompleted
        ? MVP_TEXT["sys.shop.chapterComplete"]
        : formatText(MVP_TEXT["sys.shop.chapter"], { cleared: campaign.clearedOrderIds.length, total: P0_ORDER_IDS.length }),
      190, 465, 18, new Color(255, 246, 224), 280, 34,
    );
    this.makeButton(MVP_TEXT["sys.shop.codex"], 0, 355, 460, 78, () => this.command({ type: "SHOW_CODEX" }));
    this.makeButton(MVP_TEXT["sys.shop.next"], 0, 255, 460, 82, () => this.command({ type: "OPEN_CURRENT_SCENE_ORDERS" }), true);
    this.makePanel(this.uiRoot, 0, -100, 620, 520, 226);
    this.makeLabel(MVP_TEXT["sys.shop.tools"], 0, 120, 26, COLOR_ACCENT);
    tools.forEach((tool, index) => {
      const owned = unlockedToolIds.indexOf(tool.id) >= 0;
      const affordable = coins >= tool.price;
      const text = owned
        ? tool.name + " · 已置办"
        : affordable
          ? tool.name + " · " + tool.price + " 炉钱\n" + tool.description
          : tool.name + " · " + tool.price + " 炉钱\n炉钱不足";
      this.makeButton(text, 0, 45 - index * 115, 570, 100, () => this.command({ type: "UNLOCK_TOOL", toolId: tool.id }), false, 20, owned || !affordable, V05_TOOL_ASSETS[tool.id]);
    });
    this.makeButton(MVP_TEXT["sys.shop.settings"], 0, -480, 460, 88, () => this.command({ type: "SHOW_SETTINGS" }), false, 24, false, "icon_settings");
    if (notice) this.showNotice(notice);
    else this.makeLabel(MVP_TEXT["line.out.ajin.idle.01"], 0, -570, 20, COLOR_MUTED);
  }

  showQuickStart(coins: number, campaign: CampaignProgress, order: OrderDefinition): void {
    this.beginScreen();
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

  showSettings(settings: { sound: boolean; haptics: boolean }, onBack?: () => void, reducedEffects = this.reducedEffects): void {
    this.beginScreen();
    this.makeLabel(MVP_TEXT["sys.settings.title"], 0, 480, 40, COLOR_ACCENT);
    this.makeAssetSprite("v05.ui.icon.settings", this.uiRoot, 0, 565, 64, 64);
    this.makeOptionalAssetSprite("v05.ui.title.stamp", this.uiRoot, -250, 480, 80, 80);
    this.makeOptionalAssetSprite("v05.ui.notice.warning", this.uiRoot, 0, 410, 360, 50, 0.9);
    this.makeLabel(MVP_TEXT["sys.settings.saved"], 0, 410, 22, COLOR_MUTED);
    this.makeButton(settings.sound ? MVP_TEXT["sys.settings.sound.on"] : MVP_TEXT["sys.settings.sound.off"], 0, 250, 540, 96, () => this.command({ type: "SET_SOUND", enabled: !settings.sound }), settings.sound, 28, false, undefined, "v05.ui.setting.sound");
    this.makeButton(settings.haptics ? MVP_TEXT["sys.settings.haptics.on"] : MVP_TEXT["sys.settings.haptics.off"], 0, 100, 540, 96, () => this.command({ type: "SET_HAPTICS", enabled: !settings.haptics }), settings.haptics, 28, false, undefined, "v05.ui.setting.vibration");
    this.makeButton(reducedEffects ? MVP_TEXT["sys.settings.effects.off"] : MVP_TEXT["sys.settings.effects.on"], 0, -50, 540, 96, () => { this.reducedEffects = !reducedEffects; this.command({ type: "SET_REDUCED_EFFECTS", enabled: this.reducedEffects }); }, !reducedEffects, 24, false, undefined, "v05.ui.setting.feedback");
    this.makeButton(MVP_TEXT["sys.settings.back"], 0, -250, 460, 96, () => onBack ? onBack() : this.command({ type: "BACK_TO_SHOP" }), true);
  }

  showOrderSelect(orders: OrderDefinition[], campaign: CampaignProgress): void {
    this.beginScreen("bg_town");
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
    this.beginScreen();
    this.selectedToolId = null;
    this.makeLabel(formatText(MVP_TEXT["sys.order.intro.title"], { index: orderIndex + 1 }), 0, 550, 38, COLOR_ACCENT);
    this.makeLabel(order.requestText ?? orderText(order, "reason"), 0, 455, 23, COLOR_TEXT, 650, 70);
    this.makeAssetSprite(V05_CUSTOMER_ASSETS[order.customerId], this.uiRoot, -210, 330, 120, 120);
    if (order.assetId) this.makeAssetSprite(order.assetId, this.uiRoot, 0, 330, 120, 120);
    else this.drawWareGlyph(order.id, 0, 330, 120);
    this.makeStarRating(this.uiRoot, RARITY_TIERS[order.rarity ?? "normal"], 5, 210, 330, 22, RARITY_STYLE[order.rarity ?? "normal"].color, "standard");
    this.makeLabel(formatText(MVP_TEXT["sys.order.intro.ware"], { ware: order.name }), 0, 245, 27);
    this.makeLabel(formatText(MVP_TEXT["sys.order.intro.base"], { price: order.basePrice }), 0, 205, 23, COLOR_MUTED);
    this.makeLabel(formatText(MVP_TEXT["sys.order.intro.goal"], { goal: orderText(order, "goal") }), 0, 145, 21, COLOR_TEXT, 650, 70);
    this.makeLabel(order.buildTag ? resolveText("sys.scene.build." + order.buildTag) + " · " + RARITY_NAMES[order.rarity ?? "normal"] + "订单" : RARITY_NAMES[order.rarity ?? "normal"] + "订单", 0, 95, 20, COLOR_ACCENT);
    if (order.sceneId) this.makeTicketPanel(this.uiRoot, 0, -110, 560, 250);
    else {
      const ticket = this.makeAssetSprite("v05.ui.ticket.tall.normal", this.uiRoot, 0, -110, 560, 250);
      if (!ticket.spriteFrame) this.makeTicketPanel(this.uiRoot, 0, -110, 560, 250);
    }
    this.makeLabel("交货规则", 0, -10, 24, COLOR_ACCENT);
    this.makeLabel(order.sceneId
      ? "击破炼器核心即可交差\n失败可立即重打，不推进场景\n已完成订单可重玩刷新纪录"
      : "击破炼器核心即可交差\n料砖可以不清，回弹砖不可击碎\n失败按粗品半价结算", 0, -105, 21, COLOR_TEXT, 520, 120);
    this.makeButton(MVP_TEXT["sys.order.intro.confirm"], 0, -300, 460, 96, () => this.command({ type: "CONFIRM_ORDER" }), true);
    this.makeButton(MVP_TEXT["sys.order.intro.back"], 0, -420, 420, 96, () => order.sceneId
      ? this.command({ type: "OPEN_SCENE_ORDERS", sceneId: order.sceneId })
      : this.command({ type: "OPEN_ORDERS" }));
  }

  showToolSelect(order: OrderDefinition, tools: FurnaceToolDefinition[], selectedToolId: string | null = null): void {
    this.beginScreen();
    this.selectedToolId = selectedToolId;
    this.makeLabel(formatText(MVP_TEXT["line.in.goal.01"], { ware: order.name }), 0, 550, 36, COLOR_ACCENT);
    this.makeLabel(MVP_TEXT["sys.tool.select"], 0, 488, 26);
    this.makeNameplate(this.uiRoot, order.buildTag ? "推荐打法：" + resolveText("sys.scene.build." + order.buildTag) : MVP_TEXT["line.out.ajin.tool.01"], 0, 440, 390, 58, 20, COLOR_MUTED);
    this.makeAssetSprite(order.assetId ?? resolveOrderAssetId(order.id), this.uiRoot, -245, 500, 74, 74);
    this.makeAssetSprite(V05_CUSTOMER_ASSETS[order.customerId], this.uiRoot, 245, 500, 74, 74);
    tools.forEach((tool, index) => {
      const text = formatText(MVP_TEXT["sys.tool.entry"], {
        name: tool.name,
        benefit: resolveText("tool." + tool.id + ".benefit"),
        cost: resolveText("tool." + tool.id + ".cost"),
      });
      this.makeButton(text, 0, 310 - index * 132, 620, 116, () => this.command({ type: "SELECT_TOOL", toolId: tool.id }), selectedToolId === tool.id, 21, false, V05_TOOL_ASSETS[tool.id]);
    });
    const noneY = tools.length > 0 ? 310 - tools.length * 132 : -80;
    if (tools.length === 0) {
      this.makePanel(this.uiRoot, 0, 180, 560, 320);
      this.makeAssetSprite(order.assetId ?? resolveOrderAssetId(order.id), this.uiRoot, 0, 255, 140, 140);
      this.makeLabel(MVP_TEXT["sys.tool.emptyBody"], 0, 150, 23, COLOR_TEXT, 520, 54);
      this.makeLabel(MVP_TEXT["sys.tool.emptyHint"], 0, -300, 18, COLOR_MUTED);
    }
    this.makeButton(MVP_TEXT["sys.tool.none"], 0, noneY, 540, 96, () => this.command({ type: "SELECT_TOOL" }), selectedToolId === null, 24);
    this.makeButton("开炉", 0, noneY - 125, 540, 96, () => this.command({ type: "CONFIRM_TOOL" }), true, 26);
    this.makeButton(MVP_TEXT["sys.tool.back"], 0, noneY - 245, 540, 88, () => order.sceneId
      ? this.command({ type: "OPEN_SCENE_ORDERS", sceneId: order.sceneId })
      : this.command({ type: "OPEN_ORDERS" }), false, 21);
  }

  showLayoutSelect(order: OrderDefinition): void {
    this.beginScreen();
    this.makeLabel(MVP_TEXT["sys.layout.select"], 0, 535, 38, COLOR_ACCENT);
    this.makeLabel(formatText(MVP_TEXT["line.in.goal.01"], { ware: order.name }), 0, 470, 25, COLOR_MUTED);
    LAYOUT_IDS.forEach((layout, index) => {
      const node = this.makeButton(resolveText("sys.layout." + layout), 0, 330 - index * 145, 460, 102, () => this.command({ type: "SELECT_LAYOUT", layoutId: layout }), index === 0, 22, false);
      this.makeAssetSprite("v05.layout." + layout, node, 0, 18, 220, 70);
      const labelNode = node.getChildByName("ButtonLabel");
      const labelTransform = labelNode?.getComponent(UITransform);
      if (labelNode && labelTransform) {
        labelTransform.contentSize = new Size(420, 30);
        labelNode.setPosition(0, -28, 0);
      }
    });
    this.makeButton(MVP_TEXT["sys.layout.back"], 0, -170, 420, 78, () => this.command({ type: "SELECT_TOOL" }));
  }

  showRound(snapshot: SimulationSnapshot, renderState: GrayboxRenderState, roundNumber = 1): void {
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
    this.clearUI();
    this.mode = "choice";
    this.currentBackgroundId = "v05.bg.shop";
    this.makePanel(this.uiRoot, 0, 0, 680, 1100);
    this.drawBackground();
    this.makeLabel(cards.length >= 4 ? MVP_TEXT["sys.choice.titleFour"] : MVP_TEXT["sys.choice.title"], 0, 520, 36, COLOR_ACCENT);
    this.makeLabel(MVP_TEXT["line.in.card.hint"], 0, 460, 23, COLOR_MUTED);
    if (cards.length >= 4) this.makeLabel(MVP_TEXT["sys.choice.bond"], 0, 410, 20, COLOR_ACCENT, 650, 54);
    const top = cards.length >= 4 ? 300 : 310;
    const spacing = cards.length >= 4 ? 140 : 185;
    cards.forEach((card, index) => {
      const text = card.name + "\n" + card.benefit + "｜" + card.cost;
      this.makeButton(text, 0, top - index * spacing, 620, cards.length >= 4 ? 120 : 154, () => this.command({ type: "CHOOSE_CARD", cardId: card.id }), index === 0, 22, false, V05_CARD_ASSETS[card.id]);
    });
    this.choiceCountdown = null;
    this.makeLabel(MVP_TEXT["sys.choice.manual"], 0, -430, 22, COLOR_ACCENT);
    if (showCardHint) {
      this.makeLabel(MVP_TEXT["sys.scene.tutorial.hint.card"], 0, -490, 20, COLOR_HOT, 620, 34);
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
    this.render(snapshot, renderState);
    const g = this.graphics;
    drawPixelPanel(g, 640, 260, { tone: "panel", shadow: false });
    if (this.bossIntroLabels.length < 3) {
      this.bossIntroLabels = [
        this.makeLabel(MVP_TEXT["sys.boss.intro.title"], 0, 175, 34, COLOR_ACCENT),
        this.makeLabel(MVP_TEXT["sys.boss.intro.body"], 0, 95, 22, COLOR_TEXT, 580, 76),
        this.makeLabel(formatText(MVP_TEXT["sys.boss.hp"], { hp: this.bossHp(snapshot), max: this.bossMaxHp(snapshot) }), 0, 20, 23, COLOR_MUTED),
      ];
    }
  }

  showSettlement(order: OrderDefinition, result: QualityResult, details: GrayboxSettlementDetails = {}): void {
    this.beginScreen(order.sceneId ? "v05.bg.shopInterior" : "v05.bg.shop", order.sceneId ? 0 : 250);
    if (order.sceneId) {
      const clear = result.result === "clear";
      this.makePanel(this.uiRoot, 0, 60, 640, 900);
      this.makeAssetSprite(clear ? "v05.result.success" : "v05.result.fail", this.uiRoot, 0, 350, 190, 190);
      this.makeLabel(clear ? MVP_TEXT["sys.result.clear"] : "这一炉没成", 0, 225, 44, clear ? UI_COLOR.warning : UI_COLOR.danger, 600, 56);
      this.makeStarRating(this.uiRoot, GRADE_STAR_COUNTS[result.grade], 4, 0, 175, 24, GRADE_STAR_COLORS[result.grade], result.grade === "fine" || result.grade === "divine" ? "premium" : "standard");
      this.makePanel(this.uiRoot, -150, 70, 280, 100);
      this.makePanel(this.uiRoot, 150, 70, 280, 100);
      this.makeLabel("本炉得分", -150, 92, 17, UI_COLOR.muted, 240, 24);
      this.makeLabel(String(result.score), -150, 52, 34, UI_COLOR.warning, 240, 42);
      this.makeLabel("交付炉钱", 150, 92, 17, UI_COLOR.muted, 240, 24);
      this.makeLabel("+" + result.price, 150, 52, 34, UI_COLOR.warning, 240, 42);
      this.makePanel(this.uiRoot, 0, -80, 560, 120);
      this.makeAssetSprite(V05_CUSTOMER_ASSETS[order.customerId], this.uiRoot, -220, -80, 80, 80);
      this.makeLabel(clear ? (order.deliveryText ?? MVP_TEXT["sys.scene.resultClear"]) : MVP_TEXT["sys.scene.resultFail"], 35, -65, 20, UI_COLOR.text, 450, 56);
      this.makeLabel(formatText(MVP_TEXT["sys.result.reasons"], { reasons: result.reasons.join("｜") }), 0, -145, 16, UI_COLOR.muted, 600, 28);
      this.makeLabel(details.sceneCompleted ? MVP_TEXT["sys.scene.resultComplete"] : clear ? MVP_TEXT["sys.scene.resultClear"] : MVP_TEXT["sys.scene.resultFailStatus"], 0, -195, 20, details.sceneCompleted ? UI_COLOR.warning : UI_COLOR.muted, 600, 30);
      if (details.equipmentLabel) this.makeLabel(details.equipmentLabel, -120, -270, 16, UI_COLOR.muted, 360, 26);
      this.makeButton(MVP_TEXT["sys.result.share"], 210, -270, 170, 96, () => this.command({ type: "SHARE_RESULT" }), false, 20, false, "v05.ui.icon.share");
      if (!clear) {
        this.makeButton(MVP_TEXT["sys.scene.retry"], 0, -460, 460, 96, () => this.command({ type: "RETRY_SCENE_ORDER" }), true, 25);
        this.makeButton(MVP_TEXT["sys.scene.backHub"], 0, -560, 460, 96, () => this.command({ type: "OPEN_SCENE_ORDERS", sceneId: order.sceneId! }), false, 23);
      } else {
        this.makeButton(MVP_TEXT["sys.scene.backHub"], 0, -460, 460, 96, () => this.command({ type: "OPEN_SCENE_ORDERS", sceneId: order.sceneId! }), true, 25);
        this.makeButton("重玩本单", 0, -560, 460, 96, () => this.command({ type: "RETRY_SCENE_ORDER" }), false, 23);
      }
      return;
    }
    this.makeLabel(result.result === "fail" ? MVP_TEXT["sys.result.fail"] : MVP_TEXT["sys.result.clear"], 0, 540, 40, COLOR_ACCENT);
    this.makeStarRating(this.uiRoot, GRADE_STAR_COUNTS[result.grade], 4, 0, 505, 24, GRADE_STAR_COLORS[result.grade], result.grade === "fine" || result.grade === "divine" ? "premium" : "standard");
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
    this.codexSelectedId = entries.find((entry) => entry.collected)?.id ?? entries.find((entry) => entry.seen)?.id ?? entries[0]?.id ?? "";
    this.renderCodex();
  }

  private renderCodex(): void {
    this.beginScreen("v05.bg.town", 0);
    const totalVariants = this.codexEntries.length * 5;
    const collectedVariants = this.codexEntries.reduce((sum, entry) => sum + (["normal", "fine", "rare", "epic", "mythic"] as const).filter((rarity) => (entry.rarities[rarity]?.clears ?? 0) > 0).length, 0);
    this.makePanel(this.uiRoot, 0, 545, 636, 120);
    this.makeLabel(MVP_TEXT["sys.codex.title"], 0, 572, 38, UI_COLOR.warning, 600, 48);
    this.makeLabel("已收集品级 " + collectedVariants + "/" + totalVariants + " · 25 件场景器物", 0, 528, 18, UI_COLOR.muted, 600, 28);
    this.codexEntries.forEach((entry, index) => {
      const column = index % 5;
      const row = Math.floor(index / 5);
      const x = -248 + column * 124;
      const y = 440 - row * 76;
      const selected = entry.id === this.codexSelectedId;
      this.makeButton(entry.seen ? entry.name : "未发现", x, y, 112, 64, () => {
        this.codexSelectedId = entry.id;
        this.renderCodex();
      }, selected, 18, !entry.seen, undefined, undefined, "card");
    });
    const selected = this.codexEntries.find((entry) => entry.id === this.codexSelectedId) ?? this.codexEntries[0];
    if (selected) {
      this.makePanel(this.uiRoot, 0, -20, 640, 240);
      if (!selected.seen) this.makeLabel("？", -220, -10, 52, UI_COLOR.muted, 120, 90);
      else if (selected.assetId) this.makeAssetSprite(selected.assetId, this.uiRoot, -220, -10, 120, 120);
      else this.drawWareGlyph(selected.itemId ?? selected.wareId ?? selected.id, -220, -10, 120);
      const title = this.makeLabel(selected.name, 80, 55, 28, UI_COLOR.warning, 440, 38);
      title.horizontalAlign = Label.HorizontalAlign.LEFT; title.node.setPosition(80, 55, 0);
      const status = this.makeLabel(!selected.seen ? "尚未在场景订单中出现" : selected.collected ? "已收集 · 成功交付过" : "已发现 · 尚未成功交付", 80, 17, 18, selected.collected ? UI_COLOR.warning : UI_COLOR.text, 440, 30);
      status.horizontalAlign = Label.HorizontalAlign.LEFT; status.node.setPosition(80, 17, 0);
      const rarity = this.makeLabel(selected.highestRarity ? "最高稀有度：" + RARITY_NAMES[selected.highestRarity] : "最高稀有度：暂无", 80, -17, 17, UI_COLOR.muted, 440, 26);
      rarity.horizontalAlign = Label.HorizontalAlign.LEFT; rarity.node.setPosition(80, -17, 0);
      const rarities: DailyOrderView["rarity"][] = ["normal", "fine", "rare", "epic", "mythic"];
      rarities.forEach((itemRarity, index) => {
        const progress = selected.rarities[itemRarity];
        const x = -110 + index * 72;
        const slot = new Node("CodexRarity:" + itemRarity);
        slot.parent = this.uiRoot;
        slot.setPosition(x, -73, 0);
        slot.addComponent(UITransform).contentSize = new Size(48, 48);
        this.makeRarityBadge(slot, itemRarity, 0, 0, 44, false, progress && progress.clears > 0 ? 1 : 0.28);
        this.makeLabel(RARITY_NAMES[itemRarity], x, -107, 16, UI_COLOR.text, 68, 22);
        this.makeLabel(progress ? "成" + progress.clears + " 败" + progress.fails : "0/0", x, -129, 16, UI_COLOR.muted, 68, 20);
      });
      this.makeLabel("完成场景订单并击破核心后计入收集。", 0, -165, 16, UI_COLOR.muted, 600, 24);
    }
    this.makeLabel("套装奖励", 0, -215, 24, UI_COLOR.warning, 600, 32);
    this.codexSets.slice(0, 3).forEach((set, index) => {
      const y = -270 - index * 82;
      const node = this.makeButton("", 0, y, 640, 72, () => {
        if (set.unlocked && SET_SKIN_IDS[set.id]) this.command({ type: "SELECT_SKIN", skinId: SET_SKIN_IDS[set.id] });
      }, set.unlocked, 1, false, undefined, undefined, "card");
      const baseLabel = node.getChildByName("ButtonLabel")?.getComponent(Label);
      if (baseLabel) baseLabel.node.active = false;
      const title = this.makeLabel(set.name + "  " + set.current + "/" + set.target, -180, 18, 19, UI_COLOR.warning, 420, 26);
      title.node.parent = node; title.node.setPosition(-90, 18, 0); title.horizontalAlign = Label.HorizontalAlign.LEFT;
      const reward = this.makeLabel("奖励：" + set.reward, 190, 18, 17, UI_COLOR.text, 220, 24);
      reward.node.parent = node; reward.node.setPosition(190, 18, 0); reward.horizontalAlign = Label.HorizontalAlign.RIGHT;
      const detail = this.makeLabel(set.missing.length > 0 ? "还差：" + set.missing.join("、") : "条件已完成", 0, -16, 16, UI_COLOR.muted, 600, 22);
      detail.node.parent = node; detail.node.setPosition(0, -16, 0);
    });
    this.makeLabel("当前外观：" + skinName(this.codexSelectedSkin), 0, -500, 17, UI_COLOR.muted);
    const skinAsset = B15_SKIN_ASSETS[this.codexSelectedSkin];
    if (skinAsset) this.makeAssetSprite(skinAsset, this.uiRoot, 250, -500, 72, 72);
    if (this.codexEquipmentLabel) this.makeLabel(this.codexEquipmentLabel, 0, -530, 16, UI_COLOR.muted, 650, 24);
    this.makeButton(MVP_TEXT["sys.codex.back"], 0, -580, 420, 80, () => this.codexOnBack ? this.codexOnBack() : this.command({ type: "BACK_TO_SHOP" }), true, 22, false, "v05.ui.icon.back");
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
      const aura = this.dynamicSprite(this.dropAuraSprites, drop.id, "v05.fx.dropRing");
      if (!aura || !this.applySpriteState(aura, this.assets.getSprite("v05.fx.dropRing"), drop.x, drop.y, 70, 70, 0.85)) this.drawDropAura(drop, style.color);
      const id = B11_DROP_ASSETS[drop.type];
      const sprite = this.dynamicSprite(this.dropSprites, drop.id, id);
      if (!this.setAssetSprite(sprite, id, drop.x, drop.y, 52, 52)) this.drawDrop(drop);
      else if (sprite) this.setSpriteTint(sprite, style.color);
    }
    this.pruneDynamicSprites(this.dropSprites, seenDrops);
    this.pruneDynamicSprites(this.dropAuraSprites, seenDrops);
    this.drawHudBars(snapshot);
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
    const assetId = B12_BRICK_ASSETS[brick.type];
    const sprite = this.dynamicSprite(this.brickSprites, brick.id, assetId, this.brickSpritePool);
    const spriteSize = Math.min(brick.width, brick.height);
    const flash = this.brickFlashes.get(brick.id) ?? 0;
    if (flash > 0) this.applySpriteState(this.hitSparkSprite, this.assets.getSprite("v05.fx.hit"), brick.x, brick.y, 48, 48, Math.min(1, flash / 0.11));
    if (sprite && this.applySpriteState(sprite, this.assets.getSprite(assetId), brick.x, brick.y, spriteSize, spriteSize, revealAlpha)) return;
    this.drawBrickBacking(brick, revealAlpha);
    this.drawBrick(brick, revealAlpha);
  }

  private drawV05Core(core: GrayboxRenderBrick | null, snapshot: { coreHp?: number; coreMaxHp?: number; coreDefeated?: boolean }): void {
    if (!core) { if (this.coreSprite) this.coreSprite.node.active = false; this.overdriveSprite.node.active = false; return; }
    const frame = this.assets.getSprite("v05.combat.core") ?? this.assets.getSprite("v05.core.furnace");
    if (!this.coreSprite) this.coreSprite = this.makeAssetSprite("v05.combat.core", this.graphicsNode, 0, 0, 1, 1);
    if (frame) {
      const pulse = 1 + Math.sin(this.visualTime * 3.2) * 0.025;
      const size = 92 * pulse;
      this.coreSprite.node.active = true;
      this.coreSprite.node.setPosition(core.x, core.y, 0);
      const transform = this.coreSprite.node.getComponent(UITransform);
      if (transform) transform.contentSize = new Size(size, size);
      this.coreSprite.spriteFrame = frame;
      this.coreSprite.color = new Color(255, 255, 255, snapshot.coreDefeated ? 120 : 255);
      if (this.overdriveActive) this.applySpriteState(this.overdriveSprite, this.assets.getSprite("v05.fx.overdrive"), core.x, core.y, 170, 170, 0.55);
      else this.overdriveSprite.node.active = false;
      return;
    }
    if (this.coreSprite) this.coreSprite.node.active = false;
    drawPixelCore(this.graphics, core.x, core.y, 38, this.visualTime, Boolean(snapshot.coreDefeated));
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
    const x = brick.x - brick.width / 2 - 1;
    const y = brick.y - brick.height / 2 - 1;
    g.fillColor = new Color(11, 26, 34, Math.round(170 * revealAlpha));
    g.fillRect(x, y, brick.width + 2, brick.height + 2);
  }

  private drawBrick(brick: GrayboxRenderBrick, revealAlpha: number): void {
    const g = this.graphics;
    const source = BRICK_COLORS[brick.type];
    const palette = revealAlpha < 1 ? { top: withAlpha(source.top, revealAlpha), body: withAlpha(source.body, revealAlpha), edge: withAlpha(source.edge, revealAlpha) } : source;
    const x = brick.x - brick.width / 2;
    const y = brick.y - brick.height / 2;
    const bevel = Math.max(2, Math.min(5, brick.height * 0.22));
    g.fillColor = palette.edge; g.fillRect(x, y, brick.width, brick.height);
    g.fillColor = palette.body; g.fillRect(x + 1, y + 1, brick.width - 2, brick.height - 2);
    g.fillColor = palette.top; g.fillRect(x + 2, y + brick.height - bevel, brick.width - 4, bevel - 1);
    if (revealAlpha < 1) {
      g.strokeColor = withAlpha(colorFromHex(COMBAT_PALETTE.ballRing), 0.8); g.lineWidth = 2;
      g.roundRect(x - 1, y - 1, brick.width + 2, brick.height + 2, 3); g.stroke();
    }
    const flash = this.brickFlashes.get(brick.id) ?? 0;
    if (flash > 0) {
      g.fillColor = new Color(255, 255, 246, Math.round(255 * this.feedbackPreset.brickFlashAlpha * flash / 0.11 * revealAlpha));
      g.fillRect(x + 1, y + 1, brick.width - 2, brick.height - 2);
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
      g.circle(brick.x, brick.y, Math.min(brick.width, brick.height) * 0.23); g.stroke();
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
      const skinAsset = B18_SKIN_ASSETS[skinId ?? ""] ?? "v05.paddle.skin.ember-rune";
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
    if (!skinned) {
      const defaultAsset = itemId ? B18_PADDLE_ASSETS[itemId] ?? "v05.paddle.wooden-tongs" : "v05.paddle.wooden-tongs";
      const defaultFrame = this.assets.getSprite(defaultAsset);
      if (defaultFrame) {
        if (!this.paddleSprite) this.paddleSprite = this.makeAssetSprite(defaultAsset, this.graphicsNode, 0, 0, 1, 1);
        this.paddleSprite.node.angle = -90;
        if (this.applySpriteState(this.paddleSprite, defaultFrame, state.paddleX, displayY, displayHeight, displayWidth, 1)) {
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
    const assetId = itemId ? B17_BALL_ASSETS[itemId] ?? "v05.ball.ember" : "v05.ball.ember";
    const size = VISUAL_BALL_RADIUS * (hot ? 3.2 : 2.8);
    if (itemId) {
      const aura = this.dynamicSprite(this.ballAuraSprites, ball.id, "v05.fx.ball-trail-aura");
      if (aura) this.applySpriteState(aura, this.assets.getSprite("v05.fx.ball-trail-aura"), ball.x, ball.y, size * 1.7, size * 1.7, 0.55);
    }
    const sprite = this.dynamicSprite(this.ballSprites, ball.id, assetId);
    if (sprite && this.applySpriteState(sprite, this.assets.getSprite(assetId), ball.x, ball.y, size, size, 1)) {
      this.setSpriteTint(sprite, hot ? new Color(255, 246, 214) : equipmentColor(itemId, new Color(255, 255, 255)));
      return;
    }
    const ring = hot
      ? colorFromHex(COMBAT_PALETTE.ballHotRing)
      : equipmentColor(itemId, colorFromHex(COMBAT_PALETTE.ballRing));
    drawPixelBall(this.graphics, ball.x, ball.y, VISUAL_BALL_RADIUS, hot, COMBAT_PALETTE.ballRing);
    if (!hot && itemId) {
      this.graphics.strokeColor = ring;
      this.graphics.lineWidth = 2;
      this.graphics.circle(ball.x, ball.y, VISUAL_BALL_RADIUS + 6);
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

  private drawHudBars(snapshot: SimulationSnapshot): void {
    if (this.hudHeatSprite) this.hudHeatSprite.node.active = true;
    if (this.hudCoreSprite) this.hudCoreSprite.node.active = true;
    const heat = this.overdriveActive ? 1 : clamp01((Number.isFinite(snapshot.heat) ? snapshot.heat : 0) / 100);
    drawPixelProgress(this.graphics, 500, 10, heat, this.overdriveActive ? SEMANTIC_COLOR["fx.overdrive"] : SEMANTIC_COLOR["state.warning"], 0, 492);
    const v = snapshot as SimulationSnapshot & { coreHp?: number; coreMaxHp?: number };
    const progress = v.coreMaxHp ? clamp01(1 - (v.coreHp ?? 0) / v.coreMaxHp) : clamp01(snapshot.progress);
    drawPixelProgress(this.graphics, 500, 8, progress, SEMANTIC_COLOR["state.success"], 0, 478);
  }

  private ensureHud(snapshot: SimulationSnapshot): void {
    if (this.hudLabels.length >= 3) return;
    const panel = new Node("CombatHud");
    panel.parent = this.uiRoot;
    panel.setPosition(0, 525, 0);
    panel.addComponent(UITransform).contentSize = new Size(560, 110);
    this.makeOptionalAssetSprite("v05.ui.panel.combat-hud", panel, 0, 0, 560, 110);
    const g = panel.addComponent(Graphics);
    drawPixelPanel(g, 560, 110, { tone: "panel", shadow: false });
    this.hudLabels = [
      this.makeLabel("", 0, 552, 20, UI_COLOR.warning, 520, 30),
      this.makeLabel("", 0, 523, 17, UI_COLOR.text, 520, 26),
      this.makeLabel("", 0, 497, 16, UI_COLOR.muted, 520, 24),
    ];
    this.hudHeatSprite = this.makeOptionalAssetSprite("v05.ui.hud.heat", this.uiRoot, 0, 492, 500, 10, 0.35);
    this.hudCoreSprite = this.makeOptionalAssetSprite("v05.ui.hud.core-hp", this.uiRoot, 0, 478, 500, 8, 0.35);
    this.hudHintLabel = this.makeLabel(MVP_TEXT["sys.round.controlsHint"], 0, -395, 18, UI_COLOR.muted);
    this.hudTutorialSprite = this.makeOptionalAssetSprite("v05.ui.hud.tutorial", this.uiRoot, 0, -345, 620, 30, 0.9);
    this.tutorialHintLabel = this.makeLabel("", 0, -345, 18, UI_COLOR.warning, 620, 30);
    this.tutorialHintLabel.node.active = false;
    if (this.hudTutorialSprite) this.hudTutorialSprite.node.active = false;
    this.makeButton(MVP_TEXT["sys.pause.button"], 220, 525, 72, 64, () => this.command({ type: "TOGGLE_PAUSE" }), false, 18, false, undefined, undefined, "card");
    this.updateHud(snapshot);
    this.lastHudUpdateTime = this.visualTime;
  }

  private setHudText(index: number, text: string): void {
    if (this.hudTextCache[index] === text) return;
    this.hudTextCache[index] = text;
    if (this.hudLabels[index]) this.hudLabels[index].string = text;
  }

  private updateHud(snapshot: SimulationSnapshot): void {
    if (this.hudLabels.length < 3) return;
    this.setHudText(0, formatText(MVP_TEXT["line.in.goal.01"], { ware: snapshot.orderName ?? "" }));
    const v = snapshot as SimulationSnapshot & { coreHp?: number; coreMaxHp?: number; shieldsRemaining?: number };
    const core = v.coreMaxHp
      ? formatText(MVP_TEXT["sys.round.core"], { hp: v.coreHp ?? 0, max: v.coreMaxHp })
      : MVP_TEXT["line.in.hud.fire"] + " " + "●".repeat(Math.max(0, snapshot.fireLeft)) + "○".repeat(Math.max(0, 3 - snapshot.fireLeft));
    const shields = (v.shieldsRemaining ?? 0) > 0 ? " · " + formatText(MVP_TEXT["sys.round.shields"], { remaining: v.shieldsRemaining }) : "";
    this.setHudText(1, core + shields);
    const status = formatText(MVP_TEXT["sys.round.scoreCombo"], { score: snapshot.score, combo: snapshot.combo })
      + " · " + formatText(MVP_TEXT["sys.round.time"], { seconds: Math.floor(snapshot.elapsedMs / 1000) });
    const overdrive = snapshot.overdriveActive
      ? " · " + formatText(MVP_TEXT["sys.hud.overdrive"], { seconds: Math.max(0, Math.ceil(snapshot.overdriveRemainingMs / 1000)) })
      : "";
    this.setHudText(2, status + overdrive);
    if (this.hudHintLabel) {
      this.hudHintLabel.node.active = snapshot.state === "RoundStart" || (snapshot.state === "Playing" && snapshot.elapsedMs < 1500);
    }
  }

  private bossPhase(snapshot: SimulationSnapshot): number { return snapshot.bossPhase ?? 0; }
  private bossHp(snapshot: SimulationSnapshot): number { return snapshot.bossHp ?? 0; }
  private bossMaxHp(snapshot: SimulationSnapshot): number { return snapshot.bossMaxHp ?? 0; }

  private beginScreen(backgroundId = "v05.bg.shop", panelAlpha = 250): void {
    this.setPaused(false);
    this.clearUI();
    this.mode = "screen";
    this.currentBackgroundId = backgroundId;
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
    this.scenePrimaryLabel = null;
    this.sceneCarouselTargetX = null;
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
      const phase = bossPhase >= 2 ? 2 : 1;
      this.backgroundSprite.node.active = false;
      this.bossBackdropSprite.spriteFrame = this.assets.getSprite("v05.boss.bell.phase" + phase);
      this.bossCoreSprite.spriteFrame = this.assets.getSprite("v05.boss.core.phase" + phase);
      this.bossShieldSprite.spriteFrame = this.assets.getSprite("v05.boss.shield.phase" + phase);
      this.bossBackdropSprite.node.active = showBoss;
      this.bossCoreSprite.node.active = showBoss && phase >= 2;
      this.bossShieldSprite.node.active = showBoss && phase === 1;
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
      g.fillColor = new Color(255, 251, 241, 58);
      g.fillRect(-360, -640, 720, 1280);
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

  private spawnFloater(text: string, x: number, y: number, color: Color, fontSize: number): void {
    if (this.floaters.length >= MAX_FLOATERS) {
      const oldest = this.floaters.shift();
      oldest?.label.node.removeFromParent();
    }
    const label = this.makeLabel(text, clamp01((x + 290) / 580) * 580 - 290, y, fontSize, color, 580, fontSize + 16);
    this.floaters.push({ label, life: 0.9, maxLife: 0.9, drift: 58 });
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

  private makeStarRating(parent: Node, count: number, total: number, x: number, y: number, size: number, color = COLOR_ACCENT, style: "standard" | "premium" = "standard"): Node {
    const safeTotal = Math.max(1, total);
    const safeCount = Math.max(0, Math.min(safeTotal, count));
    const spacing = size * 1.12;
    const width = safeTotal * spacing;
    const node = new Node("StarRating:" + safeCount + "/" + safeTotal);
    node.parent = parent;
    node.setPosition(x, y, 0);
    node.addComponent(UITransform).contentSize = new Size(width, size + 8);
    const assetIds = Array.from({ length: safeTotal }, (_, index) => "v05.ui.badge.star." + style + "." + (index < safeCount ? "filled" : "empty"));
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
      overflow: height >= fontSize * 1.8 ? "wrap" : "none",
    });
    label.font = this.assets.getFont(fontSize >= 34 ? "font.title" : "font.body");
    return label;
  }

  private makeButton(text: string, x: number, y: number, width: number, height: number, onClick: () => void, accent = false, fontSize = 24, disabled = false, iconId?: string, backgroundId?: string, style: "button" | "card" = "button", size?: ButtonSize): Node {
    height = style === "card" ? Math.max(56, height) : Math.max(MIN_BUTTON_HEIGHT, height);
    const node = new Node(style === "card" ? "PixelCardButton" : "PixelButton");
    node.parent = this.uiRoot;
    node.setPosition(new Vec3(x, y, 0));
    const ut = node.addComponent(UITransform);
    ut.contentSize = new Size(width, height);
    const g = node.addComponent(Graphics);
    const resolvedBackground = backgroundId ?? (accent ? "v05.ui.button.primary" : "v05.ui.button.secondary");
    const sprite = this.makeAssetSprite(resolvedBackground, node, 0, 0, width, height);
    const layout = resolveButtonLayout(width, height, text, fontSize, Boolean(iconId), size);
    const iconSprite = iconId ? this.makeAssetSprite(iconId, node, layout.iconX, 0, layout.iconSize, layout.iconSize) : null;
    const labelNode = new Node("ButtonLabel");
    labelNode.parent = node;
    labelNode.addComponent(UITransform).contentSize = new Size(layout.labelWidth, height - 12);
    labelNode.setPosition(layout.labelX, 0, 0);
    const label = labelNode.addComponent(Label);
    label.string = text;
    label.fontSize = layout.fontSize;
    label.lineHeight = layout.fontSize + 6;
    label.color = disabled ? UI_COLOR.muted : UI_COLOR.text;
    label.horizontalAlign = iconId ? Label.HorizontalAlign.LEFT : Label.HorizontalAlign.CENTER;
    label.verticalAlign = Label.VerticalAlign.CENTER;
    label.overflow = Label.Overflow.NONE;
    label.font = this.assets.getFont(fontSize >= 34 ? "font.title" : "font.body");
    const button: PressableButton = { node, backgroundId: resolvedBackground, sprite, icon: iconSprite, label, width, height, accent, disabled, pressed: false, pointerId: null, style };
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
    const g = button.node.getComponent(Graphics);
    if (!g) return;
    const { width, height, disabled, accent, pressed, sprite, icon, style } = button;
    if (icon) icon.color = disabled ? UI_COLOR.muted : accent ? UI_COLOR.primaryText : UI_COLOR.text;
    const stateId = this.buttonStateId(button.backgroundId, pressed, disabled);
    const stateFrame = this.assets.getSprite(stateId) ?? this.assets.getSprite(button.backgroundId);
    const useSprite = style !== "card" && Boolean(stateFrame);
    if (sprite) {
      sprite.node.active = useSprite;
      if (useSprite) this.applySpriteState(sprite, stateFrame, 0, 0, width, height, 1);
    }
    g.clear();
    if (style === "card") {
      drawPixelCard(g, width, height, accent, disabled);
    } else if (!useSprite) {
      const tone: PixelTone = disabled ? "disabled" : accent ? "primary" : "secondary";
      drawPixelButton(g, width, height, { tone, pressed, disabled, selected: accent });
    }
    button.label.color = button.disabled ? UI_COLOR.muted : button.style === "card" ? UI_COLOR.text : button.accent ? UI_COLOR.primaryText : UI_COLOR.text;
    button.label.node.setPosition(button.label.node.position.x, pressed ? -2 : 0, 0);
  }

  private buttonStateId(id: string, pressed: boolean, disabled: boolean): string {
    if (id.startsWith("v05.ui.button.")) {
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
      if (this.sceneCarousel) this.sceneCarousel.setPosition(-this.sceneFocusIndex * this.sceneCardSpacing + this.sceneSwipeDelta, 0, 0);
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
        const card = this.sceneCardViews[this.sceneFocusIndex];
        if (card?.unlocked && Math.abs(x) < 250 && y > -35 && y < 415) {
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

  private toWorldX(event: any): number {
    const location = event.getLocation();
    const visible = view.getVisibleSize();
    const scale = Math.min(visible.width / 720, visible.height / 1280);
    const x = (location.x - visible.width / 2) / scale;
    return Number.isFinite(x) ? x : 0;
  }

  private toWorldY(event: any): number {
    const location = event.getLocation();
    const visible = view.getVisibleSize();
    const scale = Math.min(visible.width / 720, visible.height / 1280);
    const y = (visible.height / 2 - location.y) / scale;
    return Number.isFinite(y) ? y : 0;
  }
}
