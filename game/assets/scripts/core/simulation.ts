import {
  clamp,
  calculateQuality,
  getOrderById,
  getToolById,
  type Grade,
  type OrderDefinition,
  type QualityResult,
  type RoundResult,
  type OrderRarity,
} from "./model";
import { BOSS_INTRO_SECONDS, CORE_SHIELD_COUNT, getRarityConfig, isV05Order } from "./content";
import { getBrickPatternForOrder, getBrickTypeMix, orderBrickPatternCells, type BrickPatternDefinition } from "./brick-layouts";
import { LAYOUTS } from "../data/content";
import { canTransition, transitionState, type GameState } from "./state-machine";
import { circleRectOverlap, reflectVelocity, sweepCircleRect, sweptCircleRectAabbOverlap, type RectLike } from "./geometry";
import { createSeededRandom } from "./random";
import { getChestItem, type ChestItemDefinition } from "../data/chests";

export const FIXED_DT = 1 / 60;
export const MAX_BALLS = 16;
export const SPLIT_HAMMER_MAX_BALLS = 4;
export const MAX_FIRE_DEFAULT = 3;
export const MAX_FIRE_CAP = 4;
export const SLOW_DURATION_SECONDS = 8;
export const SLOW_CAP_SECONDS = 24;
export const WIDE_DURATION_SECONDS = 10;
export const WIDE_CAP_SECONDS = 30;
export const TIME_DROP_SECONDS = 10;
export const TIME_BONUS_CAP_SECONDS = 30;
export const SHIELD_DURATION_SECONDS = 12;
export const SHIELD_MAX_CHARGES = 2;
export const SPLIT_HAMMER_COOLDOWN_SECONDS = 2.5;
export const MIN_PADDLE_HORIZONTAL_SPEED = 70;
export const MIN_BALL_HORIZONTAL_SPEED = 90;
export const STAGNATION_TIMEOUT_MS = 10000;
export const MAX_DROPS = 2;
export const DROP_TTL_SECONDS = 10;
export const RESPAWN_DELAY_SECONDS = 0.8;
export const CHOICE_DURATION_MS = 3000;
export const CORE_HIT_COOLDOWN_SECONDS = 0.12;
export const REBOUND_HIT_COOLDOWN_SECONDS = 0.06;
export const ROUND_START_DELAY_SECONDS = 2.5;
export const BASE_BALL_SPEED = 500;
// 2026-12-17 用户要求：基础球速保持不变，但逐 10 砖的提速幅度与最高球速都下调，避免球越打越快。
export const MAX_BALL_SPEED = 620;
export const PROGRESS_SPEED_STEP = 0.012;
export const CARD_SPEED_MULTIPLIER = 1.05;
// 2026-12-17 用户要求：球速不能突然大幅加速。提速卡/击砖进度带来的加速改为限速渐进，缓时结束后也平滑恢复。
// 2026-12-18 用户反馈局内仍会突然变快：所有球速变化统一改为向目标速度渐进（每秒最多 +8%），
// 缓时结束恢复放慢到约 2 秒，白热倍率也做平滑进出，避免任何一帧速度阶跃。
const MAX_BALL_SPEED_RAMP_PER_SECOND = 0.08;
const SLOW_RELEASE_RATE_PER_SECOND = 0.2;
const OVERDRIVE_SPEED_RAMP_PER_SECOND = 0.12;
// 2026-12-17 用户要求：威力 +1 的溅射只能影响两格内的砖。
const SPLASH_RANGE_CELLS = 2;
const PHYSICS_SUBSTEPS = 3;
const BASE_CARD_IDS = ["add-coal", "change-water", "seal-furnace"] as const;
const CARD_POOL_IDS = ["add-coal", "change-water", "seal-furnace", "ask-help", "heat-boost", "extra-fire"] as const;
const VALID_CARD_IDS = new Set<string>(CARD_POOL_IDS);
const WORLD_LEFT = -360;
const WORLD_RIGHT = 360;
// 2026-12-18 用户要求：顶部新增炉热/连击指标栏后，砖阵、核心、球与挡板整体下移 30px，彼此相对间距保持不变。
export const PLAYFIELD_DROP_Y = 30;
const WORLD_BOTTOM = -550 - PLAYFIELD_DROP_Y;
export const WORLD_TOP = 444 - PLAYFIELD_DROP_Y;
// 2026-12-17 用户要求：把挡板整体下移，增加挡板与砖阵的间距；2026-12-18 随砖阵、核心、球一起再下移 30px。
export const PADDLE_Y = -490 - PLAYFIELD_DROP_Y;
// 2026-12-16 用户要求：挡板相对球与砖略收小，只加宽不加高。基准 140×21，与 A02/A03 杆体 200×30 原图等比换算。
export const BASE_PADDLE_WIDTH = 140;
export const PADDLE_HEIGHT = 21;
/** 挡板接球宽容区：碰撞宽度在可见杆体左右各外扩这么多世界像素，先取 10，等真机测试后再调大或调小。 */
export const PADDLE_CATCH_MARGIN = 10;
export const BALL_RADIUS = 9;
export const OVERDRIVE_DURATION_MS = 8000;
// 2026-12-17 用户要求：白热期间球速加成过高，白热倍率从 8% 降到 4%。
export const OVERDRIVE_SPEED_MULTIPLIER = 1.04;
const OVERDRIVE_PENETRATION_COOLDOWN_SECONDS = 0.35;
const PERFECT_PADDLE_RATIO = 0.25;
// 2026-12-18 用户要求：只剩最后 5 块可破坏砖时加入微量智能偏转，每次最多偏 3°，尽量不让玩家察觉。
export const SMART_AIM_BRICK_THRESHOLD = 5;
export const SMART_AIM_MAX_STEP_RAD = (3 * Math.PI) / 180;
const SMART_AIM_GAIN = 0.5;

/**
 * v0.5 combat grid. The lower edge is -149 in the 720x1280 Y-up world,
 * which is 61.6% of screen height; 2026-12-18 整体下移 30px 给顶部指标栏让位。
 * Bricks are 33x22 so the 24px visual ball reads smaller than a brick.
 */
export const V05_GRID_LAYOUT = Object.freeze({
  cols: 20,
  rows: 23,
  width: 33,
  height: 22,
  gapX: 1,
  gapY: 2,
  startY: 420 - PLAYFIELD_DROP_Y,
  topY: 431 - PLAYFIELD_DROP_Y,
  bottomY: -119 - PLAYFIELD_DROP_Y,
  bottomScreenRatio: 0.616,
  coreY: 120 - PLAYFIELD_DROP_Y,
});

export interface SimulationSnapshot {
  state: GameState;
  orderId: string | null;
  orderName: string | null;
  toolId: string | null;
  layoutId: string | null;
  brickPatternId: string | null;
  brickPatternName: string | null;
  rarity: OrderRarity | null;
  skinId: string | null;
  /** 2026-12-17：玩家选用的挡板外观，供战斗绘制直接使用。 */
  paddleLook: string | null;
  ballItemId: string | null;
  paddleItemId: string | null;
  itemEffectsEnabled: boolean;
  fireLeft: number;
  maxFire: number;
  heat: number;
  overdriveRemainingMs: number;
  overdriveDurationMs: number;
  overdriveScoreMultiplier: number;
  overdriveActive: boolean;
  score: number;
  combo: number;
  maxCombo: number;
  /** 当前生效的连击倍率上限（受炉具与改炉卡影响）。 */
  comboCap: number;
  progress: number;
  bricksRemaining: number;
  bricksTotal: number;
  bumpers: number;
  shieldsRemaining: number;
  coreHp: number;
  coreMaxHp: number;
  coreHits: number;
  coreHitTarget: number;
  coreDefeated: boolean;
  coreBroken: boolean;
  finalePending: boolean;
  timeLimitMs: number;
  timeRemainingMs: number;
  balls: number;
  elapsedMs: number;
  revealDelayMs: number;
  choiceRemainingMs: number;
  offeredCardIds: string[];
  bossPhase: number;
  bossHp: number;
  bossMaxHp: number;
  softTimeoutReached: boolean;
  activeBuffs: {
    slowRemainingMs: number;
    slowMaxMs: number;
    slowAnchorMs: number;
    wideRemainingMs: number;
    wideMaxMs: number;
    wideAnchorMs: number;
    shieldRemainingMs: number;
    shieldAnchorMs: number;
    shieldCharges: number;
    shieldMaxCharges: number;
  };
  grade: Grade | null;
  price: number | null;
  result: RoundResult | null;
}

export type GameCommand =
  | { type: "START_ROUND"; orderId: string; toolId?: string; layoutId?: string; extraCardIds?: string[]; skinId?: string; paddleLook?: string; equipmentItemIds?: string[]; itemEffectsEnabled?: boolean }
  | { type: "MOVE_PADDLE_BY"; deltaX: number }
  | { type: "SET_PADDLE_X"; x: number }
  | { type: "LAUNCH_BALL" }
  | { type: "CHOOSE_CARD"; cardId: string }
  | { type: "RETURN_TO_SHOP" };

export type GameEvent =
  | { type: "STATE_CHANGED"; state: GameState }
  | { type: "BRICK_HIT"; brickId: string; x: number; y: number; brickType: BrickType; hp: number; maxHp: number }
  | { type: "BRICK_DESTROYED"; brickId: string; combo: number; x: number; y: number; brickType: BrickType; overdrive: boolean }
  | { type: "CORE_HIT"; x: number; y: number; hp: number; maxHp: number }
  | { type: "BUMPER_HIT"; x: number; y: number }
  | { type: "PADDLE_HIT"; x: number; y: number; perfect: boolean }
  | { type: "DROP_PICKED_UP"; x: number; y: number; dropType: DropType }
  | { type: "OVERDRIVE_START" }
  | { type: "OVERDRIVE_END" }
  | { type: "COMBO_MILESTONE"; combo: number }
  | { type: "BALL_LOST"; fireLeft: number }
  | { type: "CHOICE_OPEN"; cardIds: string[]; timeoutMs: number }
  | { type: "CARD_APPLIED"; cardId: string }
  | { type: "ROUND_ENDED"; result: QualityResult }
  | { type: "SAVE_FAILED"; error: string };

export type BrickType = "normal" | "heavy" | "rule" | "eye" | "rebound" | "shield" | "core";
export type DropType = "multi" | "slow" | "shield" | "wide" | "time";

export interface RenderBrick {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  hp: number;
  maxHp: number;
  type: BrickType;
  alive: boolean;
}

export interface RenderBall {
  id: number;
  x: number;
  y: number;
  radius: number;
}

export interface RenderDrop {
  id: number;
  x: number;
  y: number;
  type: DropType;
}

export interface RenderState {
  bricks: RenderBrick[];
  balls: RenderBall[];
  drops: RenderDrop[];
  bumpers: RenderBrick[];
  core: RenderBrick | null;
  paddleX: number;
  paddleWidth: number;
  paddleY: number;
}

interface Brick {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  hp: number;
  maxHp: number;
  type: BrickType;
  alive: boolean;
}

interface Ball {
  id: number;
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  vx: number;
  vy: number;
  radius: number;
  active: boolean;
  splitCooldown: number;
  coreCooldown: number;
  reboundCooldown: number;
  contactBricks: Set<Brick>;
}

interface Drop {
  id: number;
  x: number;
  y: number;
  vy: number;
  type: DropType;
  active: boolean;
  remainingTtl: number;
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

export const COMBO_TIER_THRESHOLDS = [5, 10, 15, 20] as const;
export const COMBO_MAX_TIER = 5;
export const HEAT_MAX = 100;
export const HEAT_NEAR_READY_PERCENT = 80;

export interface ComboStatus {
  /** 当前连击数（非负整数）。 */
  combo: number;
  /** 按连击数算出的原始档位 1..5。 */
  tier: number;
  /** 受倍率上限约束后的实际生效倍率。 */
  multiplier: number;
  /** 当前生效的倍率上限。 */
  cap: number;
  /** 升到下一档所需连击数；已到上限时为 null。 */
  nextThreshold: number | null;
  /** 距下一档还差几击；已到上限时为 0。 */
  hitsToNext: number;
  /** 是否已达到倍率上限（含上限被卡牌/炉具压低的情况）。 */
  atCap: boolean;
  /** 当前档位内进度 0..1；已到上限时为 1。 */
  progress: number;
}

function rawComboTier(combo: number): number {
  const value = Math.max(0, Math.floor(Number.isFinite(combo) ? combo : 0));
  return value >= 20 ? 5 : value >= 15 ? 4 : value >= 10 ? 3 : value >= 5 ? 2 : 1;
}

function comboMultiplier(combo: number, cap: number): number {
  return Math.min(rawComboTier(combo), Math.max(1, Math.floor(cap)));
}

/** 连击 HUD 数据：连击数、当前倍率档位、距下一档还差几击与档内进度。 */
export function getComboStatus(combo: number, cap: number): ComboStatus {
  const safeCombo = Math.max(0, Math.floor(Number.isFinite(combo) ? combo : 0));
  const safeCap = Math.max(1, Math.floor(Number.isFinite(cap) ? cap : 1));
  const tier = rawComboTier(safeCombo);
  const multiplier = Math.min(tier, safeCap);
  const atCap = tier >= safeCap || tier >= COMBO_MAX_TIER;
  if (atCap) {
    return { combo: safeCombo, tier, multiplier, cap: safeCap, nextThreshold: null, hitsToNext: 0, atCap: true, progress: 1 };
  }
  const tierStart = tier <= 1 ? 0 : COMBO_TIER_THRESHOLDS[tier - 2];
  const nextThreshold = COMBO_TIER_THRESHOLDS[tier - 1];
  const span = Math.max(1, nextThreshold - tierStart);
  return {
    combo: safeCombo,
    tier,
    multiplier,
    cap: safeCap,
    nextThreshold,
    hitsToNext: Math.max(0, nextThreshold - safeCombo),
    atCap: false,
    progress: clamp((safeCombo - tierStart) / span, 0, 1),
  };
}

export interface HeatStatus {
  /** 当前炉热 0..100（白热期间为 0）。 */
  heat: number;
  /** HUD 显示的炉热百分比 0..99（向下取整，未进白热前不会显示 100%）。 */
  percent: number;
  /** 距进入白热还差多少炉热分（向上取整）。 */
  needed: number;
  /** 是否已接近白热（>= HEAT_NEAR_READY_PERCENT）。 */
  nearReady: boolean;
  overdrive: boolean;
  remainingMs: number;
  durationMs: number;
  remainingSeconds: number;
  /** 进度条比例：平时为炉热/100，白热期间为剩余时间/总时长。 */
  progress: number;
}

/** 炉热 HUD 数据：当前炉热、距白热还差多少分、白热剩余秒数与进度条比例。 */
export function getHeatStatus(heat: number, overdriveActive: boolean, overdriveRemainingMs: number, overdriveDurationMs: number): HeatStatus {
  const remainingMs = Math.max(0, Number.isFinite(overdriveRemainingMs) ? overdriveRemainingMs : 0);
  const durationMs = Math.max(1, Number.isFinite(overdriveDurationMs) && overdriveDurationMs > 0 ? overdriveDurationMs : OVERDRIVE_DURATION_MS);
  if (overdriveActive) {
    return {
      heat: 0,
      percent: 0,
      needed: 0,
      nearReady: true,
      overdrive: true,
      remainingMs,
      durationMs,
      remainingSeconds: remainingMs / 1000,
      progress: clamp(remainingMs / durationMs, 0, 1),
    };
  }
  const safeHeat = clamp(Number.isFinite(heat) ? heat : 0, 0, HEAT_MAX);
  return {
    heat: safeHeat,
    percent: Math.min(99, Math.floor(safeHeat + 1e-6)),
    needed: Math.max(0, Math.ceil(HEAT_MAX - safeHeat - 1e-6)),
    nearReady: safeHeat >= HEAT_NEAR_READY_PERCENT,
    overdrive: false,
    remainingMs: 0,
    durationMs,
    remainingSeconds: 0,
    progress: clamp(safeHeat / HEAT_MAX, 0, 1),
  };
}

export type CoreVisualStage = "intact" | "cracked" | "shattered";

export interface CoreVisualState {
  /** 完好 / 裂纹 / 被打碎 三档视觉状态。 */
  stage: CoreVisualStage;
  /** 已损失的击核耐久点数（核心被命中次数按每次伤害累计）。 */
  hits: number;
  maxHp: number;
  /** 累计伤害比例 0..1，用于裂纹阶段逐步增加裂纹数量。 */
  damage: number;
}

/** 2026-12-18：炉心三态判定——未被击中为完好，被击中但未破为裂纹，耐久归零/已击破为打碎。 */
export function getCoreVisualState(coreHp: number, coreMaxHp: number, defeated = false): CoreVisualState {
  const maxHp = Math.max(0, Math.floor(Number.isFinite(coreMaxHp) ? coreMaxHp : 0));
  const safeHp = Number.isFinite(coreHp) ? clamp(coreHp, 0, Math.max(0, maxHp)) : maxHp;
  const shattered = Boolean(defeated) || (maxHp > 0 && safeHp <= 0);
  const hits = maxHp > 0 ? Math.max(0, maxHp - safeHp) : 0;
  const damage = maxHp > 0 ? clamp(hits / maxHp, 0, 1) : 0;
  const stage: CoreVisualStage = shattered ? "shattered" : hits > 0 ? "cracked" : "intact";
  return { stage, hits, maxHp, damage };
}

/** Pure deterministic simulation. Coordinates match the WIP: centred X, Y-up. */
export class RoundSimulation {
  private _state: GameState = "OrderSelect";
  private order: OrderDefinition;
  private toolId: string | null;
  private layoutId: string | null;
  private brickPattern: BrickPatternDefinition | null = null;
  private skinId: string | null;
  private paddleLook: string | null;
  private readonly seed: string;
  private random: () => number;
  private bricks: Brick[] = [];
  private balls: Ball[] = [];
  private drops: Drop[] = [];
  private events: GameEvent[] = [];
  private nextBrickId = 0;
  private nextBallId = 1;
  private nextDropId = 1;
  private accumulator = 0;
  private launchTimer = ROUND_START_DELAY_SECONDS;
  private bossIntroTimer = 0;
  private bossSpawnTimer = 0;
  private bossSpawnWaves = 0;
  private bossIntroStarted = false;
  private bossCoreDestroyed = false;
  private bossCore: Brick | null = null;
  private bossPhase = 0;
  private paddleX = 0;
  private basePaddleWidth = BASE_PADDLE_WIDTH;
  private wideTimer = 0;
  private timeBonusMs = 0;
  private slowTimer = 0;
  private shieldTimer = 0;
  private shieldCharges = 0;
  // 2026-12-17：限时道具每次叠加后的总时长，供战斗底部半圆计时条按比例缩短。
  private slowAnchor = 0;
  private wideAnchor = 0;
  private shieldAnchor = 0;
  private respawnTimer = 0;
  private dropPity = 0;
  private noProgressMs = 0;
  private paddleCenterHitDirection = 1;
  private revealDelayMs = 0;
  private fireLeft = 3;
  private maxFire = 3;
  private heat = 0;
  private overdriveRemainingMs = 0;
  private overdriveActive = false;
  private overdriveHitCooldowns = new Map<string, number>();
  private score = 0;
  private combo = 0;
  private maxCombo = 0;
  private comboTimer = 0;
  private comboWindow = 3;
  private comboCap = 5;
  private heatGainMultiplier = 1;
  private overdriveDurationMs = OVERDRIVE_DURATION_MS;
  private overdriveScoreMultiplier = 2;
  private dropRateMultiplier = 1;
  private dropPityThreshold = 6;
  private toolFirstFireShieldPending = false;
  private clearedBreakable = 0;
  private totalBreakable = 0;
  private clearedEyes = 0;
  private totalEyes = 0;
  private choiceTriggered = false;
  private choiceRemainingMs = 0;
  private offeredCardIds: string[] = [];
  private extraCardIds: string[] = [];
  private waterSplash = false;
  private speedMultiplier = 1;
  private slowSpeedScale = 1;
  private overdriveSpeedScale = 1;
  private elapsedMs = 0;
  private softTimeoutReached = false;
  private qualityResult: QualityResult | null = null;
  private ballItem: ChestItemDefinition | null = null;
  private paddleItem: ChestItemDefinition | null = null;
  private itemEffectsEnabled = true;
  private firstPaddleSplitPending = false;
  private firstFireShieldPending = false;

  constructor(options: { order: OrderDefinition; toolId?: string; layoutId?: string; seed?: string; extraCardIds?: string[]; skinId?: string; paddleLook?: string; equipmentItemIds?: string[]; itemEffectsEnabled?: boolean }) {
    this.order = options.order;
    this.toolId = options.toolId ?? null;
    this.layoutId = options.layoutId ?? null;
    this.skinId = options.skinId ?? null;
    this.paddleLook = options.paddleLook ?? null;
    this.itemEffectsEnabled = options.itemEffectsEnabled !== false;
    this.setEquipment(options.equipmentItemIds ?? []);
    this.extraCardIds = Array.from(new Set(options.extraCardIds ?? []));
    this.seed = options.seed ?? options.order.seed ?? options.order.id;
    this.random = createSeededRandom(this.seed);
  }

  get state(): GameState {
    return this._state;
  }

  private setEquipment(itemIds: string[]): void {
    this.ballItem = null;
    this.paddleItem = null;
    for (const itemId of itemIds) {
      const item = getChestItem(itemId);
      if (!item) continue;
      if (item.slot === "ball") this.ballItem = item;
      else this.paddleItem = item;
    }
  }

  get snapshot(): SimulationSnapshot {
    const v05 = isV05Order(this.order);
    const isBoss = this.order?.goal.type === "boss";
    const remaining = this.bricks.reduce((count, brick) => {
      if (!brick.alive) return count;
      if (v05) return count + (brick.type === "normal" || brick.type === "heavy" || brick.type === "eye" || brick.type === "shield" ? 1 : 0);
      return count + (brick.type !== "rule" ? 1 : 0);
    }, 0);
    const coreHp = v05 ? this.bossCore?.hp ?? 0 : isBoss ? this.bossCore?.hp ?? 0 : 0;
    const coreMaxHp = v05 ? this.order?.coreMaxHp ?? this.bossCore?.maxHp ?? 0 : isBoss ? this.bossCore?.maxHp ?? 0 : 0;
    const coreProgress = clamp(1 - coreHp / Math.max(1, coreMaxHp), 0, 1);
    const brickProgress = clamp(this.clearedBreakable / Math.max(1, this.totalBreakable), 0, 1);
    // Either route reaching its target is a win in v0.5, so progress follows the nearer route.
    const progress = v05 ? Math.max(coreProgress, brickProgress) : brickProgress;
    const coreHits = v05 ? clamp(coreMaxHp - coreHp, 0, coreMaxHp) : 0;
    const coreHitTarget = v05 ? coreMaxHp : 0;
    const timeLimitMs = Math.max(0, Math.round((this.order?.goal.timeLimitHard ?? 0) * 1000)) + this.timeBonusMs;
    return {
      state: this._state,
      orderId: this.order?.id ?? null,
      orderName: this.order?.name ?? null,
      toolId: this.toolId,
      layoutId: this.layoutId,
      brickPatternId: this.brickPattern?.id ?? null,
      brickPatternName: this.brickPattern?.name ?? null,
      rarity: this.order?.rarity ?? null,
      skinId: this.skinId,
      paddleLook: this.paddleLook,
      ballItemId: this.ballItem?.id ?? null,
      paddleItemId: this.paddleItem?.id ?? null,
      itemEffectsEnabled: this.itemEffectsEnabled,
      fireLeft: this.fireLeft,
      maxFire: this.maxFire,
      heat: this.heat,
      overdriveRemainingMs: Math.max(0, Math.round(this.overdriveRemainingMs)),
      overdriveDurationMs: Math.max(0, Math.round(this.overdriveDurationMs)),
      overdriveScoreMultiplier: this.overdriveScoreMultiplier,
      overdriveActive: this.overdriveActive,
      score: this.score,
      combo: this.combo,
      maxCombo: this.maxCombo,
      comboCap: this.comboCap,
      progress,
      bricksRemaining: remaining,
      bricksTotal: this.totalBreakable,
      bumpers: this.bricks.filter((brick) => brick.alive && brick.type === "rebound").length,
      shieldsRemaining: this.shieldsRemaining(),
      coreHp,
      coreMaxHp,
      coreHits,
      coreHitTarget,
      coreDefeated: this.bossCoreDestroyed,
      coreBroken: this.bossCoreDestroyed,
      finalePending: this.bossCoreDestroyed && this.clearedBreakable >= this.totalBreakable && this.totalBreakable > 0,
      timeLimitMs,
      timeRemainingMs: Math.max(0, timeLimitMs - Math.round(this.elapsedMs)),
      balls: this.countBalls(),
      elapsedMs: Math.round(this.elapsedMs),
      revealDelayMs: Math.max(0, Math.round(this.revealDelayMs)),
      choiceRemainingMs: Math.max(0, Math.round(this.choiceRemainingMs)),
      offeredCardIds: [...this.offeredCardIds],
      bossPhase: this.bossPhase,
      bossHp: coreHp,
      bossMaxHp: coreMaxHp,
      softTimeoutReached: this.softTimeoutReached,
      activeBuffs: {
        slowRemainingMs: Math.max(0, Math.round(this.slowTimer * 1000)),
        slowMaxMs: SLOW_CAP_SECONDS * 1000,
        slowAnchorMs: this.slowTimer > 0 ? Math.max(0, Math.round((this.slowAnchor > 0 ? this.slowAnchor : this.slowTimer) * 1000)) : 0,
        wideRemainingMs: Math.max(0, Math.round(this.wideTimer * 1000)),
        wideMaxMs: WIDE_CAP_SECONDS * 1000,
        wideAnchorMs: this.wideTimer > 0 ? Math.max(0, Math.round((this.wideAnchor > 0 ? this.wideAnchor : this.wideTimer) * 1000)) : 0,
        shieldRemainingMs: Math.max(0, Math.round(this.shieldTimer * 1000)),
        shieldAnchorMs: this.shieldTimer > 0 ? Math.max(0, Math.round((this.shieldAnchor > 0 ? this.shieldAnchor : this.shieldTimer) * 1000)) : 0,
        shieldCharges: this.shieldCharges,
        shieldMaxCharges: SHIELD_MAX_CHARGES,
      },
      grade: this.qualityResult?.grade ?? null,
      price: this.qualityResult?.price ?? null,
      result: this.qualityResult?.result ?? null,
    };
  }

  /** Fresh copies prevent presentation code from mutating simulation state. */
  getRenderState(): RenderState {
    const renderBrick = (brick: Brick): RenderBrick => ({
      id: brick.id,
      x: brick.x,
      y: brick.y,
      width: brick.width,
      height: brick.height,
      hp: brick.hp,
      maxHp: brick.maxHp,
      type: brick.type,
      alive: brick.alive,
    });
    return {
      bricks: this.bricks.filter((brick) => brick.alive).map(renderBrick),
      balls: this.balls
        .filter((ball) => ball.active)
        .map((ball) => ({ id: ball.id, x: ball.x, y: ball.y, radius: ball.radius })),
      drops: this.drops
        .filter((drop) => drop.active)
        .map((drop) => ({ id: drop.id, x: drop.x, y: drop.y, type: drop.type })),
      bumpers: this.bricks.filter((brick) => brick.alive && brick.type === "rebound").map(renderBrick),
      core: this.bossCore?.alive ? renderBrick(this.bossCore) : null,
      paddleX: this.paddleX,
      paddleWidth: this.effectivePaddleWidth(),
      paddleY: PADDLE_Y,
    };
  }

  handleCommand(command: GameCommand): void {
    switch (command.type) {
      case "START_ROUND":
        this.handleStartRound(command);
        return;
      case "MOVE_PADDLE_BY":
        if (this.canMovePaddle() && isFiniteNumber(command.deltaX)) {
          this.setPaddleX(this.paddleX + command.deltaX);
        }
        return;
      case "SET_PADDLE_X":
        if (this.canMovePaddle() && isFiniteNumber(command.x)) this.setPaddleX(command.x);
        return;
      case "LAUNCH_BALL":
        if (this._state === "RoundStart") this.launchBall();
        return;
      case "CHOOSE_CARD":
        if (this._state === "Choice" && this.offeredCardIds.includes(command.cardId)) {
          this.applyCard(command.cardId);
        }
        return;
      case "RETURN_TO_SHOP":
        if (["GradeSettlement", "Settlement", "FailSettlement"].includes(this._state)) {
          this.transitionTo("Shop");
          this.resetAfterShop();
        }
        return;
    }
  }

  /** Accumulates real frame time but never runs more than five fixed steps. */
  advance(dtSeconds: number): void {
    if (!isFiniteNumber(dtSeconds) || dtSeconds <= 0) return;
    this.accumulator = Math.min(this.accumulator + dtSeconds, FIXED_DT * 5);
    const steps = Math.min(5, Math.floor((this.accumulator + 1e-12) / FIXED_DT));
    if (steps <= 0) return;
    this.accumulator = Math.max(0, this.accumulator - steps * FIXED_DT);
    for (let i = 0; i < steps; i++) this.stepFixed(FIXED_DT);
  }

  /** One simulation tick. Oversized overrides are capped to preserve the fixed tick. */
  stepFixed(dtSeconds = FIXED_DT): void {
    if (!isFiniteNumber(dtSeconds) || dtSeconds <= 0) return;
    const dt = Math.min(dtSeconds, FIXED_DT);
    switch (this._state) {
      case "RoundStart":
        this.launchTimer -= dt;
        if (this.launchTimer <= 1e-9) this.launchBall();
        return;
      case "Choice":
        if (isV05Order(this.order)) return;
        this.choiceRemainingMs = Math.max(0, this.choiceRemainingMs - dt * 1000);
        if (this.choiceRemainingMs <= 0 && this.offeredCardIds.length > 0) {
          this.applyCard(this.offeredCardIds[0]);
        }
        return;
      case "BossIntro":
        this.bossIntroTimer -= dt;
        if (this.bossIntroTimer <= 1e-9) {
          this.transitionTo("Boss");
          if (!isV05Order(this.order) && this.bossCore) this.bossCore.alive = true;
          if (!isV05Order(this.order)) this.bossSpawnTimer = 6;
        }
        return;
      case "Playing":
      case "Boss":
        this.updateActiveTick(dt);
        return;
      default:
        return;
    }
  }

  drainEvents(): GameEvent[] {
    const drained = this.events;
    this.events = [];
    return drained;
  }

  private handleStartRound(command: Extract<GameCommand, { type: "START_ROUND" }>): void {
    if (!["Shop", "OrderSelect", "ToolSelect", "LayoutSelect"].includes(this._state)) return;
    const order = command.orderId === this.order?.id ? this.order : getOrderById(command.orderId);
    if (!order) {
      this.events.push({ type: "SAVE_FAILED", error: `Unknown order: ${command.orderId}` });
      return;
    }
    const requestedTool = command.toolId === "none" ? null : command.toolId ?? this.toolId;
    if (requestedTool && !getToolById(requestedTool)) {
      this.events.push({ type: "SAVE_FAILED", error: `Unknown tool: ${requestedTool}` });
      return;
    }
    if (this._state === "Shop") this.transitionTo("OrderSelect");
    if (this._state === "OrderSelect") this.transitionTo("ToolSelect");
    this.order = order;
    this.toolId = requestedTool;
    if (command.skinId !== undefined) this.skinId = command.skinId;
    if (command.paddleLook !== undefined) this.paddleLook = command.paddleLook;
    if (command.equipmentItemIds !== undefined) this.setEquipment(command.equipmentItemIds);
    if (command.itemEffectsEnabled !== undefined) this.itemEffectsEnabled = command.itemEffectsEnabled;
    this.extraCardIds = Array.from(new Set(command.extraCardIds ?? this.extraCardIds));

    if (this._state === "LayoutSelect") {
      if (!command.layoutId) return;
      if (!LAYOUTS.some((layout) => layout.id === command.layoutId)) {
        this.events.push({ type: "SAVE_FAILED", error: `Unknown layout: ${command.layoutId}` });
        return;
      }
      this.layoutId = command.layoutId;
      this.transitionTo("RoundStart");
      this.startRound();
      return;
    }

    const layoutId = command.layoutId ?? (order.goal.type === "boss" ? "boss" : order.patternId);
    if (!LAYOUTS.some((layout) => layout.id === layoutId)) {
      this.events.push({ type: "SAVE_FAILED", error: `Unknown layout: ${layoutId}` });
      return;
    }
    this.layoutId = layoutId;
    this.transitionTo("RoundStart");
    this.startRound();
  }

  private startRound(): void {
    this.random = createSeededRandom(`${this.seed}:${this.order.id}:${this.layoutId ?? "default"}`);
    this.accumulator = 0;
    this.launchTimer = ROUND_START_DELAY_SECONDS;
    const tool = this.toolId;
    this.maxFire = tool === "charcoal-tongs" ? 2 : tool === "long-lamp" ? 4 : MAX_FIRE_DEFAULT;
    this.fireLeft = this.maxFire;
    this.heatGainMultiplier = tool === "charcoal-tongs" ? 1.3 : 1;
    this.overdriveDurationMs = tool === "charcoal-tongs" ? 10000 : tool === "fire-hood" ? 6000 : OVERDRIVE_DURATION_MS;
    this.overdriveScoreMultiplier = tool === "fire-hood" ? 1.5 : 2;
    this.dropRateMultiplier = tool === "fire-hood" ? 2 : tool === "long-lamp" ? 0.5 : 1;
    this.dropPityThreshold = tool === "fire-hood" ? 4 : 6;
    this.toolFirstFireShieldPending = tool === "long-lamp";
    this.heat = 0;
    this.overdriveRemainingMs = 0;
    this.overdriveActive = false;
    this.overdriveHitCooldowns.clear();
    this.score = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.comboTimer = 0;
    this.comboWindow = tool === "bellows" ? 4 : 3;
    this.comboCap = tool === "bellows" || tool === "long-lamp" ? 4 : 5;
    this.basePaddleWidth = tool === "split-hammer" ? BASE_PADDLE_WIDTH * 0.5 : tool === "bellows" ? BASE_PADDLE_WIDTH * 0.9 : tool === "bronze-mirror" ? BASE_PADDLE_WIDTH * 1.35 : BASE_PADDLE_WIDTH;
    this.paddleX = 0;
    this.wideTimer = 0;
    this.timeBonusMs = 0;
    this.slowTimer = 0;
    this.shieldTimer = 0;
    this.shieldCharges = 0;
    this.slowAnchor = 0;
    this.wideAnchor = 0;
    this.shieldAnchor = 0;
    this.respawnTimer = 0;
    this.dropPity = 0;
    this.noProgressMs = 0;
    this.paddleCenterHitDirection = 1;
    this.revealDelayMs = 0;
    this.speedMultiplier = 1;
    this.slowSpeedScale = 1;
    this.overdriveSpeedScale = 1;
    this.waterSplash = false;
    this.clearedBreakable = 0;
    this.clearedEyes = 0;
    this.choiceTriggered = false;
    this.choiceRemainingMs = 0;
    this.offeredCardIds = [];
    this.elapsedMs = 0;
    this.softTimeoutReached = false;
    this.qualityResult = null;
    this.brickPattern = null;
    this.firstPaddleSplitPending = this.itemEffectsEnabled && this.ballItem?.effectId === "first-split";
    this.firstFireShieldPending = this.itemEffectsEnabled && this.ballItem?.effectId === "first-fire-shield";
    this.bossIntroStarted = false;
    this.bossIntroTimer = 0;
    this.bossCoreDestroyed = false;
    this.bossPhase = isV05Order(this.order) ? (this.order.goal.type === "boss" ? 1 : 0) : this.order.goal.type === "boss" ? 1 : 0;
    this.bossSpawnWaves = 0;
    this.bossSpawnTimer = 0;
    this.bossCore = null;
    for (const ball of this.balls) {
      ball.active = false;
      ball.contactBricks.clear();
    }
    for (const drop of this.drops) drop.active = false;
    for (const brick of this.bricks) brick.alive = false;
    this.buildBricks();
  }

  private resetAfterShop(): void {
    this.order = null as unknown as OrderDefinition;
    this.skinId = null;
    this.paddleLook = null;
    this.bossCore = null;
    this.toolId = null;
    this.layoutId = null;
    this.heat = 0;
    this.overdriveRemainingMs = 0;
    this.overdriveActive = false;
    this.overdriveHitCooldowns.clear();
    this.qualityResult = null;
    this.firstPaddleSplitPending = false;
    this.firstFireShieldPending = false;
    this.toolFirstFireShieldPending = false;
    this.maxFire = MAX_FIRE_DEFAULT;
    this.heatGainMultiplier = 1;
    this.overdriveDurationMs = OVERDRIVE_DURATION_MS;
    this.overdriveScoreMultiplier = 2;
    this.dropRateMultiplier = 1;
    this.dropPityThreshold = 6;
    this.elapsedMs = 0;
    this.softTimeoutReached = false;
    this.choiceRemainingMs = 0;
    this.offeredCardIds = [];
    this.slowTimer = 0;
    this.wideTimer = 0;
    this.timeBonusMs = 0;
    this.shieldTimer = 0;
    this.shieldCharges = 0;
    this.slowAnchor = 0;
    this.wideAnchor = 0;
    this.shieldAnchor = 0;
    this.respawnTimer = 0;
    this.dropPity = 0;
    this.noProgressMs = 0;
    this.paddleCenterHitDirection = 1;
    this.revealDelayMs = 0;
    this.slowSpeedScale = 1;
    this.overdriveSpeedScale = 1;
    this.bossPhase = 0;
    this.accumulator = 0;
    for (const ball of this.balls) {
      ball.active = false;
      ball.contactBricks.clear();
    }
    for (const drop of this.drops) drop.active = false;
    for (const brick of this.bricks) brick.alive = false;
  }

  private canMovePaddle(): boolean {
    return this._state === "RoundStart" || this._state === "Playing" || this._state === "Boss";
  }

  private effectivePaddleWidth(): number {
    return this.basePaddleWidth * (this.wideTimer > 0 ? 1.2 : 1);
  }

  private setPaddleX(x: number): void {
    const half = this.effectivePaddleWidth() / 2;
    this.paddleX = clamp(x, WORLD_LEFT + half, WORLD_RIGHT - half);
  }

  private transitionTo(next: GameState): void {
    if (!canTransition(this._state, next)) {
      this.events.push({ type: "SAVE_FAILED", error: `Illegal transition: ${this._state} -> ${next}` });
      return;
    }
    this._state = transitionState(this._state, next);
    this.events.push({ type: "STATE_CHANGED", state: this._state });
  }

  private countBalls(): number {
    let count = 0;
    for (const ball of this.balls) if (ball.active) count++;
    return count;
  }

  private acquireBrick(): Brick {
    const reusable = this.bricks.find((brick) => !brick.alive);
    if (reusable) return reusable;
    const brick: Brick = {
      id: `brick-${this.nextBrickId++}`,
      x: 0,
      y: 0,
      width: 72,
      height: 44,
      hp: 1,
      maxHp: 1,
      type: "normal",
      alive: false,
    };
    this.bricks.push(brick);
    return brick;
  }

  private placeBrick(x: number, y: number, type: BrickType, hp: number, alive = true, width = 72, height = 44): Brick {
    const brick = this.acquireBrick();
    brick.x = x;
    brick.y = y;
    brick.width = width;
    brick.height = height;
    brick.type = type;
    brick.hp = hp;
    brick.maxHp = hp;
    brick.alive = alive;
    return brick;
  }

  private buildV05Bricks(): void {
    if (!isV05Order(this.order)) return;
    const rarityConfig = getRarityConfig(this.order.rarity);
    const config = {
      ...rarityConfig,
      brickCount: this.order.brickCount ?? rarityConfig.brickCount,
      bumperCount: this.order.bumperCount ?? rarityConfig.bumperCount,
      coreMaxHp: this.order.coreMaxHp ?? rarityConfig.coreMaxHp,
    };
    const selection = getBrickPatternForOrder(this.order);
    this.brickPattern = selection.pattern;
    const { cols, rows, width, height, gapX, gapY, startY } = V05_GRID_LAYOUT;
    const startX = -((cols - 1) * (width + gapX)) / 2;
    const key = (col: number, row: number) => `${col}:${row}`;
    const blocked = new Set<string>();
    const coreRow = 11;
    const coreTopRow = coreRow - 2;
    const coreBottomRow = coreRow + 2;
    const coreLeftCol = cols / 2 - 2;
    const coreRightCol = cols / 2 + 1;
    for (let row = coreTopRow; row <= coreBottomRow; row++) {
      for (let col = coreLeftCol; col <= coreRightCol; col++) blocked.add(key(col, row));
    }
    if (this.order.goal.type === "boss") {
      for (let row = coreTopRow - 3; row <= coreTopRow - 2; row++) {
        for (let col = coreLeftCol - 1; col <= coreRightCol + 1; col++) blocked.add(key(col, row));
      }
    }
    const nearCoreBumpers: Array<[number, number]> = [
      [coreLeftCol - 1, coreTopRow - 1], [coreRightCol + 1, coreTopRow - 1],
      [coreLeftCol - 1, coreBottomRow + 1], [coreRightCol + 1, coreBottomRow + 1],
      [coreLeftCol - 2, coreTopRow], [coreRightCol + 2, coreTopRow],
      [coreLeftCol - 2, coreBottomRow], [coreRightCol + 2, coreBottomRow],
      [coreLeftCol - 2, coreRow], [coreRightCol + 2, coreRow],
    ];
    for (const [col, row] of nearCoreBumpers) blocked.add(key(col, row));
    const entryGaps = [
      [cols / 2 - 1, coreTopRow - 1], [cols / 2, coreTopRow - 1],
      [cols / 2 - 1, coreBottomRow + 1], [cols / 2, coreBottomRow + 1],
      [coreLeftCol - 1, coreRow], [coreRightCol + 1, coreRow],
    ].map(([col, row]) => key(col, row));
    // Every campaign order draws its own motif; official mold carves a gate or swirl on top.
    const ordered = orderBrickPatternCells(selection.pattern, cols, rows, {
      layoutId: this.layoutId,
      mold: false,
      reserved: entryGaps,
    }).filter((cell) => !blocked.has(key(cell.col, cell.row)))
      .map((cell) => ({
        ...cell,
        x: startX + cell.col * (width + gapX),
        y: startY - cell.row * (height + gapY),
      }));
    const nearCoreCount = Math.min(nearCoreBumpers.length, config.bumperCount);
    for (let index = 0; index < nearCoreCount; index++) {
      const [col, row] = nearCoreBumpers[index];
      this.placeBrick(startX + col * (width + gapX), startY - row * (height + gapY), "rebound", 1, true, width, height);
    }
    const extraBumpers = Math.max(0, config.bumperCount - nearCoreCount);
    const entryGapKeys = new Set(entryGaps);
    // Extra bumpers fill the motif's lowest-priority holes, preserving its silhouette.
    const extraBumperCells = [...ordered].reverse()
      .filter(({ col, row }) => !entryGapKeys.has(key(col, row)))
      .slice(0, extraBumpers);
    const extraBumperKeys = new Set(extraBumperCells.map(({ col, row }) => key(col, row)));
    for (const cell of extraBumperCells) this.placeBrick(cell.x, cell.y, "rebound", 1, true, width, height);
    const normalCells = ordered.filter(({ col, row }) => !extraBumperKeys.has(key(col, row)));
    const { heavyChance, eyeChance } = getBrickTypeMix(selection.index);
    let cursor = 0;
    let placed = 0;
    while (placed < config.brickCount && cursor < normalCells.length) {
      const cell = normalCells[cursor++];
      const roll = this.random();
      const type: BrickType = roll < heavyChance ? "heavy" : roll > 1 - eyeChance ? "eye" : "normal";
      const hp = type === "heavy" && this.toolId !== "gold-chisel" ? 2 : 1;
      this.placeBrick(cell.x, cell.y, type, hp, true, width, height);
      placed++;
    }
    const active = this.bricks.filter((brick) => brick.alive && brick.type !== "rebound" && brick.type !== "core" && brick.type !== "shield");
    if (!active.some((brick) => brick.type === "eye")) {
      const target = active.find((brick) => brick.type === "normal");
      if (target) {
        target.type = "eye";
        target.hp = 1;
        target.maxHp = 1;
      }
    }
    if (!active.some((brick) => brick.type === "heavy")) {
      const target = active.find((brick) => brick.type === "normal");
      if (target) {
        target.type = "heavy";
        target.hp = this.toolId === "gold-chisel" ? 1 : 2;
        target.maxHp = target.hp;
      }
    }
    if (this.order.goal.type === "boss") {
      for (let row = 0; row < 2; row++) {
        for (let col = 0; col < 6; col++) {
          this.placeBrick(startX + (col + coreLeftCol - 1) * (width + gapX), startY - (row + coreTopRow - 3) * (height + gapY), "shield", 1, true, width, height);
        }
      }
    }
    this.bossCore = this.placeBrick(0, V05_GRID_LAYOUT.coreY, "core", config.coreMaxHp, true, 96, 72);
    this.recountBricks();
  }

  private buildBricks(): void {
    if (isV05Order(this.order)) {
      this.buildV05Bricks();
      return;
    }
    const layoutId = this.layoutId ?? "wall";
    if (this.order.goal.type === "boss") {
      this.buildBoss();
      return;
    }
    const cols = this.order.id === "light-rack" || this.order.id === "shade-holder" ? 9 : 10;
    const rows = 5;
    const width = cols === 10 ? 64 : 72;
    const height = 44;
    const gapX = 8;
    const gapY = 8;
    const startX = -((cols - 1) * (width + gapX)) / 2;
    const startY = 250;
    let seededSkips = 0;
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        if (layoutId === "gate" && col === Math.floor(cols / 2) && row < 2) continue;
        if (layoutId === "spiral" && (row + col) % 5 === 0) continue;
        if (layoutId === "seeded-wall" && seededSkips < 5 && this.random() < 0.12) {
          seededSkips++;
          continue;
        }
        const roll = this.random();
        let type: BrickType = "normal";
        if (roll > 0.93) type = "eye";
        else if (roll > 0.82) type = "rule";
        else if (roll > 0.55) type = "heavy";
        const hp = type === "heavy" && this.toolId !== "gold-chisel" ? 2 : 1;
        const brick = this.placeBrick(startX + col * (width + gapX), startY - row * (height + gapY), type, hp);
        brick.width = width;
      }
    }

    // Guarantee representative brick types for readable MVP rounds and stable tests.
    const active = this.bricks.filter((brick) => brick.alive);
    if (!active.some((brick) => brick.type === "eye")) {
      const target = active.find((brick) => brick.type === "normal") ?? active[0];
      if (target) target.type = "eye";
    }
    if (!active.some((brick) => brick.type === "rule")) {
      const target = [...active].reverse().find((brick) => brick.type !== "eye") ?? active[active.length - 1];
      if (target) target.type = "rule";
    }
    if (!active.some((brick) => brick.type === "heavy")) {
      const target = active.find((brick) => brick.type === "normal") ?? active[0];
      if (target && target.type !== "rule" && target.type !== "eye") {
        target.type = "heavy";
        target.hp = this.toolId === "gold-chisel" ? 1 : 2;
        target.maxHp = target.hp;
      }
    }
    this.recountBricks();
  }

  private buildBoss(): void {
    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < 6; col++) {
        this.placeBrick(-200 + col * 80, 250 - row * 52, "shield", 1);
      }
    }
    // Pooled extra shields used by the two six-second reinforcement waves.
    for (let i = 0; i < 8; i++) this.placeBrick(-240 + (i % 4) * 160, 146 - Math.floor(i / 4) * 52, "shield", 1, false);
    // Place the hidden core last so inactive-object reuse cannot overwrite it.
    this.bossCore = this.placeBrick(0, 120, "core", 3, false);
    this.recountBricks();
  }

  private recountBricks(): void {
    this.totalBreakable = 0;
    this.totalEyes = 0;
    const v05 = isV05Order(this.order);
    for (const brick of this.bricks) {
      if (v05) {
        if (!brick.alive) continue;
        // Shields are destructible bricks too; the new win rule counts every clearable block.
        if (brick.type !== "normal" && brick.type !== "heavy" && brick.type !== "eye" && brick.type !== "shield") continue;
      } else {
        if (brick.type === "rule") continue;
        if (!brick.alive && brick.type !== "core") continue;
      }
      this.totalBreakable++;
      if (brick.type === "eye") this.totalEyes++;
    }
  }

  private launchBall(): void {
    const ball = this.spawnBall();
    if (!ball) return;
    if (this._state === "RoundStart") this.transitionTo("Playing");
  }

  private ballLimit(): number {
    return MAX_BALLS;
  }

  private spawnBall(source?: Ball, vx?: number, vy?: number): Ball | null {
    if (this.countBalls() >= MAX_BALLS) return null;
    const ball = this.balls.find((candidate) => !candidate.active);
    if (ball) {
      ball.active = true;
      ball.contactBricks.clear();
    } else {
      const created: Ball = {
        id: this.nextBallId++,
        x: 0,
        y: 0,
        prevX: 0,
        prevY: 0,
        vx: 0,
        vy: 0,
        radius: BALL_RADIUS,
        active: true,
        splitCooldown: 0,
        coreCooldown: 0,
        reboundCooldown: 0,
        contactBricks: new Set<Brick>(),
      };
      this.balls.push(created);
      created.active = false;
      return this.spawnBall(source, vx, vy);
    }
    const speed = this.currentBaseSpeed();
    const direction = this.random() > 0.5 ? 1 : -1;
    const angle = direction * Math.PI / 12;
    ball.x = source?.x ?? this.paddleX;
    ball.y = source?.y ?? PADDLE_Y + BALL_RADIUS + 4;
    ball.prevX = ball.x;
    ball.prevY = ball.y;
    ball.vx = vx ?? source?.vx ?? Math.sin(angle) * speed;
    ball.vy = vy ?? source?.vy ?? Math.cos(angle) * speed;
    ball.radius = BALL_RADIUS;
    ball.splitCooldown = source?.splitCooldown ?? 0;
    ball.coreCooldown = 0;
    ball.reboundCooldown = 0;
    this.capBallSpeed(ball);
    return ball;
  }

  private rarityConfig() {
    return this.order?.rarity ? getRarityConfig(this.order.rarity) : null;
  }

  private currentMaxSpeed(): number {
    return this.rarityConfig()?.maxBallSpeed ?? MAX_BALL_SPEED;
  }

  private currentBaseSpeed(): number {
    const config = this.rarityConfig();
    const baseSpeed = config?.ballSpeed ?? BASE_BALL_SPEED;
    const accelStep = config?.speedAccelStep ?? PROGRESS_SPEED_STEP;
    const maxSpeed = config?.maxBallSpeed ?? MAX_BALL_SPEED;
    const destructionStep = 1 + Math.floor(this.clearedBreakable / 10) * accelStep;
    const toolSpeed = this.toolId === "bellows" ? 0.75 : this.toolId === "split-hammer" ? 0.65 : this.toolId === "bronze-mirror" ? 1.12 : 1;
    return Math.min(maxSpeed, baseSpeed * toolSpeed * this.speedMultiplier * destructionStep);
  }

  private nudgeStalledBalls(): void {
    for (const ball of this.balls) {
      if (!ball.active) continue;
      const speed = Math.hypot(ball.vx, ball.vy);
      const safeSpeed = speed > 1 ? speed : this.currentBaseSpeed();
      const baseAngle = speed > 1 ? Math.atan2(ball.vy, ball.vx) : Math.PI / 4;
      const direction = ball.id % 2 === 0 ? 1 : -1;
      const angle = baseAngle + direction * Math.PI / 36;
      ball.vx = Math.cos(angle) * safeSpeed;
      ball.vy = Math.sin(angle) * safeSpeed;
      this.capBallSpeed(ball);
    }
  }

  private capBallSpeed(ball: Ball): void {
    const speed = Math.hypot(ball.vx, ball.vy);
    const maxSpeed = this.currentMaxSpeed();
    if (speed > maxSpeed) {
      const scale = maxSpeed / speed;
      ball.vx *= scale;
      ball.vy *= scale;
    }
  }

  private avoidVerticalLoop(ball: Ball): void {
    const speed = Math.hypot(ball.vx, ball.vy);
    if (Math.abs(ball.vx) >= MIN_BALL_HORIZONTAL_SPEED || speed <= 1e-9) return;
    const safeSpeed = Math.max(speed, MIN_BALL_HORIZONTAL_SPEED);
    const direction = ball.vx !== 0 ? Math.sign(ball.vx) : ball.id % 2 === 0 ? 1 : -1;
    ball.vx = direction * MIN_BALL_HORIZONTAL_SPEED;
    ball.vy = Math.sign(ball.vy || 1) * Math.sqrt(Math.max(0, safeSpeed * safeSpeed - ball.vx * ball.vx));
  }

  private updateActiveTick(dt: number): void {
    // Playing and Boss are active operation time; Choice and BossIntro never call this method.
    this.elapsedMs += dt * 1000;
    const soft = this.order.goal.timeLimitSoft * 1000;
    const hard = this.order.goal.timeLimitHard * 1000 + this.timeBonusMs;
    if (!this.softTimeoutReached && this.elapsedMs + 1e-6 >= soft) this.softTimeoutReached = true;
    if (this.elapsedMs + 1e-6 >= hard) {
      this.finishRound("fail");
      return;
    }
    // Win as soon as both conditions hold, even while waiting for a ball respawn.
    if (this.checkClear()) return;

    this.noProgressMs += dt * 1000;
    if (this.noProgressMs + 1e-6 >= STAGNATION_TIMEOUT_MS) {
      this.noProgressMs = Math.max(0, this.noProgressMs - STAGNATION_TIMEOUT_MS);
      this.nudgeStalledBalls();
    }

    if (this.countBalls() === 0 && this.respawnTimer > 0) {
      this.respawnTimer = Math.max(0, this.respawnTimer - dt);
      if (this.respawnTimer <= 1e-9) {
        this.respawnTimer = 0;
        this.spawnBall();
      }
      return;
    }
    if (this.overdriveActive) {
      this.overdriveRemainingMs = Math.max(0, this.overdriveRemainingMs - dt * 1000);
      for (const brickId of Array.from(this.overdriveHitCooldowns.keys())) {
        const remaining = this.overdriveHitCooldowns.get(brickId) ?? 0;
        if (remaining <= dt + 1e-9) this.overdriveHitCooldowns.delete(brickId);
        else this.overdriveHitCooldowns.set(brickId, remaining - dt);
      }
      if (this.overdriveRemainingMs <= 1e-9) this.endOverdrive();
    }

    if (this.combo > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) {
        this.combo = Math.max(0, this.combo - 1);
        this.comboTimer = this.comboWindow;
      }
    }
    if (this.slowTimer > 0) this.slowTimer = this.slowTimer - dt <= 1e-9 ? 0 : this.slowTimer - dt;
    // 缓时生效时立即降到 0.7 倍；结束后不再瞬间弹回原速，而是按固定速率平滑恢复，避免玩家感到突然提速。
    if (this.slowTimer > 0) this.slowSpeedScale = 0.7;
    else this.slowSpeedScale = Math.min(1, this.slowSpeedScale + dt * SLOW_RELEASE_RATE_PER_SECOND);
    // 白热倍率进出都平滑过渡，不再在开始/结束那一帧突然 +4% / -4%。
    const overdriveTargetScale = this.overdriveActive ? OVERDRIVE_SPEED_MULTIPLIER : 1;
    const overdriveStep = dt * OVERDRIVE_SPEED_RAMP_PER_SECOND;
    if (this.overdriveSpeedScale < overdriveTargetScale) this.overdriveSpeedScale = Math.min(overdriveTargetScale, this.overdriveSpeedScale + overdriveStep);
    else if (this.overdriveSpeedScale > overdriveTargetScale) this.overdriveSpeedScale = Math.max(overdriveTargetScale, this.overdriveSpeedScale - overdriveStep);
    if (this.wideTimer > 0) this.wideTimer = this.wideTimer - dt <= 1e-9 ? 0 : this.wideTimer - dt;
    if (this.shieldTimer > 0) {
      this.shieldTimer = this.shieldTimer - dt <= 1e-9 ? 0 : this.shieldTimer - dt;
      if (this.shieldTimer === 0) this.shieldCharges = 0;
    }
    // 2026-12-17：限时道具结束后清掉计时基准，半圆计时条随之消失，快照里也不会残留旧时长。
    if (this.slowTimer <= 0) this.slowAnchor = 0;
    if (this.wideTimer <= 0) this.wideAnchor = 0;
    if (this.shieldTimer <= 0) this.shieldAnchor = 0;
    if (this.revealDelayMs > 0) this.revealDelayMs = Math.max(0, this.revealDelayMs - dt * 1000);
    for (const ball of this.balls) {
      if (!ball.active) continue;
      ball.splitCooldown = Math.max(0, ball.splitCooldown - dt);
      ball.coreCooldown = Math.max(0, ball.coreCooldown - dt);
      ball.reboundCooldown = Math.max(0, ball.reboundCooldown - dt);
    }

    if (this._state === "Boss" && !isV05Order(this.order)) {
      this.bossSpawnTimer -= dt;
      if (this.bossSpawnTimer <= 0 && this.bossSpawnWaves < 2) this.spawnBossShields();
    }

    this.rampBallSpeeds(dt);
    for (const ball of this.balls) ball.contactBricks.clear();
    this.updatePhysics(dt);
    if (this._state !== "Playing" && this._state !== "Boss") return;
    this.updateDrops(dt);
    if (this._state !== "Playing" && this._state !== "Boss") return;

    if (this.checkClear()) return;
    const v05 = isV05Order(this.order);
    if (v05 && this.order.goal.type === "boss" && !this.bossIntroStarted && this.shieldsRemaining() === 0) {
      this.bossIntroStarted = true;
      this.bossIntroTimer = BOSS_INTRO_SECONDS;
      this.bossPhase = 2;
      this.transitionTo("BossIntro");
      return;
    }
    if (!v05 && this.order.goal.type === "boss" && this.choiceTriggered && !this.bossIntroStarted && this.shieldsRemaining() === 0) {
      this.bossIntroStarted = true;
      this.bossIntroTimer = 1.2;
      this.bossPhase = 2;
      this.transitionTo("BossIntro");
      return;
    }
    if (!this.choiceTriggered && this.snapshot.progress >= 0.5) this.openChoice();
  }

  /**
   * 2026-12-18：所有球速变化统一由这里平滑推进——每帧把活跃球的速度向当前目标速度靠拢，
   * 每秒最多提升 8%，且不超过品级上限；不瞬间跳升、也不把球速往回拉。
   * 击砖进度提速、提速卡、加时都不会直接改球速；新生成的球直接取当前目标速度，避免二次叠加。
   */
  private rampBallSpeeds(dt: number): void {
    const target = this.currentBaseSpeed();
    const maxSpeed = this.currentMaxSpeed();
    const maxGrowth = 1 + dt * MAX_BALL_SPEED_RAMP_PER_SECOND;
    for (const ball of this.balls) {
      if (!ball.active) continue;
      const speed = Math.hypot(ball.vx, ball.vy);
      if (speed < 1e-6) continue;
      const wanted = Math.min(target, maxSpeed, speed * maxGrowth);
      if (wanted > speed + 1e-9) {
        const scale = wanted / speed;
        ball.vx *= scale;
        ball.vy *= scale;
      }
      this.capBallSpeed(ball);
    }
  }

  private updatePhysics(dt: number): void {
    const subDt = dt / PHYSICS_SUBSTEPS;
    const movementScale = this.slowSpeedScale * this.overdriveSpeedScale;
    for (let substep = 0; substep < PHYSICS_SUBSTEPS; substep++) {
      for (const ball of this.balls) {
        if (!ball.active) continue;
        ball.prevX = ball.x;
        ball.prevY = ball.y;
        ball.x += ball.vx * subDt * movementScale;
        ball.y += ball.vy * subDt * movementScale;
        this.capBallSpeed(ball);

        if (ball.x - ball.radius < WORLD_LEFT) {
          ball.x = WORLD_LEFT + ball.radius;
          ball.vx = Math.abs(ball.vx);
        } else if (ball.x + ball.radius > WORLD_RIGHT) {
          ball.x = WORLD_RIGHT - ball.radius;
          ball.vx = -Math.abs(ball.vx);
        }
        if (ball.y + ball.radius > WORLD_TOP) {
          ball.y = WORLD_TOP - ball.radius;
          ball.vy = -Math.abs(ball.vy);
        }

        if (ball.vy < 0) this.collidePaddle(ball);
        this.collideBricks(ball);
        if (this._state !== "Playing" && this._state !== "Boss") return;
        if (ball.active && ball.y - ball.radius < WORLD_BOTTOM - 10) this.loseBall(ball);
        if (this._state !== "Playing" && this._state !== "Boss") return;
      }
    }
  }

  private paddleRect(): RectLike {
    const width = this.effectivePaddleWidth();
    // 可见杆体宽度保持不变，只在左右各加一小段“可接球宽容区”，减少看起来能接到却漏球的情况。
    const margin = PADDLE_CATCH_MARGIN;
    return { x: this.paddleX - width / 2 - margin, y: PADDLE_Y - PADDLE_HEIGHT / 2, width: width + margin * 2, height: PADDLE_HEIGHT };
  }

  private remainingTargetBricks(): Brick[] {
    return this.bricks.filter((brick) => {
      if (!brick.alive) return false;
      return brick.type === "normal" || brick.type === "heavy" || brick.type === "eye" || brick.type === "shield";
    });
  }

  /**
   * 2026-12-18：只剩最后 5 块可破坏砖时，挡板出球方向朝最接近的目标砖轻推一小步：
   * 每次最多 3°、按当前偏差的 50% 收敛，不改球速、不加提示，尽量不被玩家察觉；多于 5 块时完全不影响原有反弹。
   */
  private applySmartAim(ball: Ball): void {
    const targets = this.remainingTargetBricks();
    if (targets.length === 0 || targets.length > SMART_AIM_BRICK_THRESHOLD) return;
    const speed = Math.hypot(ball.vx, ball.vy);
    if (speed <= 1e-6) return;
    const currentAngle = Math.atan2(ball.vx, ball.vy);
    let bestError = Infinity;
    for (const target of targets) {
      const dx = target.x - ball.x;
      const dy = target.y - ball.y;
      if (dy <= 0) continue;
      let error = Math.atan2(dx, dy) - currentAngle;
      while (error > Math.PI) error -= Math.PI * 2;
      while (error < -Math.PI) error += Math.PI * 2;
      if (Math.abs(error) < Math.abs(bestError)) bestError = error;
    }
    if (!Number.isFinite(bestError)) return;
    const step = clamp(bestError * SMART_AIM_GAIN, -SMART_AIM_MAX_STEP_RAD, SMART_AIM_MAX_STEP_RAD);
    const nextAngle = currentAngle + step;
    ball.vx = Math.sin(nextAngle) * speed;
    ball.vy = Math.cos(nextAngle) * speed;
  }

  private collidePaddle(ball: Ball): void {
    const hit = sweepCircleRect({ x: ball.prevX, y: ball.prevY }, ball, ball.radius, this.paddleRect());
    if (!hit || hit.ny <= 0) return;
    ball.x = hit.x + hit.nx * (hit.penetration + 0.01);
    ball.y = hit.y + hit.ny * (hit.penetration + 0.01);
    const offset = clamp((hit.x - this.paddleX) / (this.effectivePaddleWidth() / 2), -1, 1);
    const angle = offset * Math.PI / 3;
    const speed = Math.min(this.currentMaxSpeed(), Math.max(MIN_PADDLE_HORIZONTAL_SPEED, Math.hypot(ball.vx, ball.vy)));
    let vx = Math.sin(angle) * speed;
    let vy = Math.cos(angle) * speed;
    if (Math.abs(vx) < MIN_PADDLE_HORIZONTAL_SPEED) {
      if (Math.abs(offset) <= 1e-9) {
        this.paddleCenterHitDirection *= -1;
        vx = this.paddleCenterHitDirection * MIN_PADDLE_HORIZONTAL_SPEED;
      } else {
        vx = Math.sign(offset) * MIN_PADDLE_HORIZONTAL_SPEED;
      }
      vy = Math.sqrt(Math.max(0, speed * speed - vx * vx));
    }
    ball.vx = vx;
    ball.vy = vy;
    this.applySmartAim(ball);
    const perfect = Math.abs(offset) <= PERFECT_PADDLE_RATIO;
    this.events.push({ type: "PADDLE_HIT", x: hit.x, y: PADDLE_Y + PADDLE_HEIGHT / 2, perfect });
    if (perfect) {
      this.addHeat(6);
      if (this.itemEffectsEnabled && this.paddleItem?.effectId === "perfect-combo") this.comboTimer += 0.5;
    }
    if (this.firstPaddleSplitPending) {
      this.firstPaddleSplitPending = false;
      this.spawnBall(ball, -ball.vx, ball.vy);
    }
    if (this.toolId === "split-hammer" && ball.splitCooldown <= 0 && this.countBalls() < SPLIT_HAMMER_MAX_BALLS) {
      this.spawnBall(ball, -ball.vx, ball.vy);
      for (const activeBall of this.balls) {
        if (activeBall.active) activeBall.splitCooldown = SPLIT_HAMMER_COOLDOWN_SECONDS;
      }
    }
  }

  private collideBricks(ball: Ball): void {
    const prev = { x: ball.prevX, y: ball.prevY };
    const rect: RectLike = { x: 0, y: 0, width: 0, height: 0 };
    if (this.overdriveActive) {
      for (const brick of this.bricks) {
        if (!brick.alive || (this.overdriveHitCooldowns.get(brick.id) ?? 0) > 0) continue;
        if (brick.type === "core" && isV05Order(this.order) && ball.coreCooldown > 0) continue;
        rect.x = brick.x - brick.width / 2;
        rect.y = brick.y - brick.height / 2;
        rect.width = brick.width;
        rect.height = brick.height;
        if (!sweptCircleRectAabbOverlap(prev.x, prev.y, ball.x, ball.y, ball.radius, rect.x, rect.y, rect.width, rect.height)) continue;
        const hit = sweepCircleRect(prev, ball, ball.radius, rect);
        if (!hit || ball.vx * hit.nx + ball.vy * hit.ny >= 0) continue;
        const shieldedCore = brick.type === "core" && isV05Order(this.order) && this.order.goal.type === "boss" && this.shieldsRemaining() > 0;
        if (brick.type === "rebound" || shieldedCore) {
          ball.x = hit.x + hit.nx * (hit.penetration + 0.01);
          ball.y = hit.y + hit.ny * (hit.penetration + 0.01);
          const reflected = reflectVelocity(ball.vx, ball.vy, hit.nx, hit.ny);
          ball.vx = reflected.vx;
          ball.vy = reflected.vy;
          this.avoidVerticalLoop(ball);
        }
        if (brick.type === "rebound") {
          const freshBumper = ball.reboundCooldown <= 0;
          ball.reboundCooldown = REBOUND_HIT_COOLDOWN_SECONDS;
          if (freshBumper) {
            if (this.itemEffectsEnabled && this.ballItem?.effectId === "rebound-combo") this.comboTimer += 0.5;
            this.events.push({ type: "BUMPER_HIT", x: brick.x, y: brick.y });
          }
          continue;
        }
        if (brick.type === "core" && isV05Order(this.order)) {
          ball.coreCooldown = CORE_HIT_COOLDOWN_SECONDS;
          if (shieldedCore) continue;
        }
        this.overdriveHitCooldowns.set(brick.id, OVERDRIVE_PENETRATION_COOLDOWN_SECONDS);
        this.damageBrick(brick);
        // 白热穿透时，沿途的可破坏砖块一次穿过就彻底击碎；夹灰砖也不再残留半血。
        if (brick.alive && brick.type === "heavy") {
          let shatterGuard = 0;
          while (brick.alive && shatterGuard < 4) {
            shatterGuard++;
            if (this.damageBrick(brick)) break;
          }
        }
        if (this._state !== "Playing" && this._state !== "Boss") return;
      }
      return;
    }
    let earliestBrick: Brick | null = null;
    let earliestTime = Infinity;
    let earliestX = 0;
    let earliestY = 0;
    let earliestNx = 0;
    let earliestNy = 0;
    let earliestPenetration = 0;
    for (const brick of this.bricks) {
      if (!brick.alive) continue;
      if (brick.type === "core" && isV05Order(this.order) && ball.coreCooldown > 0) continue;
      if (ball.contactBricks.has(brick)) continue;
      rect.x = brick.x - brick.width / 2;
      rect.y = brick.y - brick.height / 2;
      rect.width = brick.width;
      rect.height = brick.height;
      if (!sweptCircleRectAabbOverlap(prev.x, prev.y, ball.x, ball.y, ball.radius, rect.x, rect.y, rect.width, rect.height)) continue;
      const hit = sweepCircleRect(prev, ball, ball.radius, rect);
      if (!hit) continue;
      if (!earliestBrick || hit.time < earliestTime || (hit.time === earliestTime && brick.id < earliestBrick.id)) {
        earliestBrick = brick;
        earliestTime = hit.time;
        earliestX = hit.x;
        earliestY = hit.y;
        earliestNx = hit.nx;
        earliestNy = hit.ny;
        earliestPenetration = hit.penetration;
      }
    }
    if (!earliestBrick) return;
    const brick = earliestBrick;
    ball.x = earliestX + earliestNx * (earliestPenetration + 0.01);
    ball.y = earliestY + earliestNy * (earliestPenetration + 0.01);
    const dot = ball.vx * earliestNx + ball.vy * earliestNy;
    ball.contactBricks.add(brick);
    if (brick.type === "rebound") {
      // 冷却只抑制重复的碰撞反馈，碰撞本身始终生效，避免球在连续回弹砖之间被漏判穿过。
      const freshBumper = ball.reboundCooldown <= 0;
      ball.reboundCooldown = REBOUND_HIT_COOLDOWN_SECONDS;
      if (freshBumper) {
        if (this.itemEffectsEnabled && this.ballItem?.effectId === "rebound-combo") this.comboTimer += 0.5;
        this.events.push({ type: "BUMPER_HIT", x: brick.x, y: brick.y });
      }
    }
    if (brick.type === "core" && isV05Order(this.order)) ball.coreCooldown = CORE_HIT_COOLDOWN_SECONDS;
    if (dot < 0) {
      const reflected = reflectVelocity(ball.vx, ball.vy, earliestNx, earliestNy);
      ball.vx = reflected.vx;
      ball.vy = reflected.vy;
      this.avoidVerticalLoop(ball);
      this.damageBrick(brick);
    }
  }

  private addHeat(amount: number): void {
    if (this.overdriveActive) return;
    this.heat = clamp(this.heat + amount * this.heatGainMultiplier, 0, 100);
    if (this.heat >= 100) this.startOverdrive();
  }

  private startOverdrive(): void {
    this.overdriveActive = true;
    this.overdriveRemainingMs = this.overdriveDurationMs;
    this.heat = 0;
    this.overdriveHitCooldowns.clear();
    this.events.push({ type: "OVERDRIVE_START" });
  }

  private endOverdrive(): void {
    this.overdriveActive = false;
    this.overdriveRemainingMs = 0;
    this.heat = 0;
    this.overdriveHitCooldowns.clear();
    this.events.push({ type: "OVERDRIVE_END" });
  }

  private damageBrick(brick: Brick, fromSplash = false): boolean {
    if (!brick.alive || brick.type === "rule" || brick.type === "rebound") return false;
    const overdrive = this.overdriveActive;
    if (isV05Order(this.order) && brick.type === "core") {
      if (this.order.goal.type === "boss" && this.shieldsRemaining() > 0) return false;
      const coreDamage = this.toolId === "core-pick" ? 2 : 1;
      brick.hp = Math.max(0, brick.hp - coreDamage);
      this.noProgressMs = 0;
      if (this.toolId !== "core-pick") {
        this.combo++;
        this.maxCombo = Math.max(this.maxCombo, this.combo);
        this.comboTimer = this.comboWindow;
        if (this.combo % 5 === 0) this.events.push({ type: "COMBO_MILESTONE", combo: this.combo });
        if (!this.softTimeoutReached) this.score += 250 * comboMultiplier(this.combo, this.comboCap) * (overdrive ? this.overdriveScoreMultiplier : 1);
      } else if (!this.softTimeoutReached) {
        this.score += 125 * (overdrive ? this.overdriveScoreMultiplier : 1);
      }
      this.events.push({
        type: "BRICK_HIT", brickId: brick.id, x: brick.x, y: brick.y,
        brickType: brick.type, hp: brick.hp, maxHp: brick.maxHp,
      });
      this.events.push({ type: "CORE_HIT", x: brick.x, y: brick.y, hp: brick.hp, maxHp: brick.maxHp });
      if (this.toolId !== "core-pick") this.addHeat(10);
      if (brick.hp > 0) return false;
      brick.alive = false;
      this.bossCoreDestroyed = true;
      this.events.push({
        type: "BRICK_DESTROYED", brickId: brick.id, combo: this.combo,
        x: brick.x, y: brick.y, brickType: brick.type, overdrive,
      });
      if (this.toolId !== "core-pick") this.addHeat(20);
      return true;
    }
    brick.hp -= 1;
    this.events.push({
      type: "BRICK_HIT", brickId: brick.id, x: brick.x, y: brick.y,
      brickType: brick.type, hp: brick.hp, maxHp: brick.maxHp,
    });
    if (brick.hp > 0) return false;
    brick.alive = false;
    this.noProgressMs = 0;
    this.lastDestroyedX = brick.x + brick.width / 2;
    this.lastDestroyedY = brick.y;
    this.clearedBreakable++;
    this.combo++;
    this.maxCombo = Math.max(this.maxCombo, this.combo);
    this.comboTimer = this.comboWindow;
    if (this.combo % 5 === 0) this.events.push({ type: "COMBO_MILESTONE", combo: this.combo });
    if (!this.softTimeoutReached) {
      const base = brick.type === "eye" ? 200 : brick.type === "heavy" ? 150 : brick.type === "core" ? 500 : 100;
      this.score += base * comboMultiplier(this.combo, this.comboCap) * (overdrive ? this.overdriveScoreMultiplier : 1);
    }
    if (brick.type === "eye") this.clearedEyes++;
    if (brick.type === "core") this.bossCoreDestroyed = true;

    // 2026-12-18：击碎砖块只改变目标速度（currentBaseSpeed 会按已清砖数计算），
    // 当前球速由 rampBallSpeeds 每帧限速跟进，不再维护额外的待分摊倍率，避免与新生成球二次叠加。
    this.events.push({
      type: "BRICK_DESTROYED", brickId: brick.id, combo: this.combo,
      x: brick.x, y: brick.y, brickType: brick.type, overdrive,
    });
    const normalCannotDrop = this.toolId === "gold-chisel" && brick.type === "normal";
    if (!normalCannotDrop) {
      this.dropPity++;
      const guaranteed = brick.type === "eye" || this.dropPity >= this.dropPityThreshold;
      if (this.spawnDrop(undefined, guaranteed)) this.dropPity = 0;
    }
    if (this.waterSplash && !fromSplash) {
      let nearest: Brick | null = null;
      let nearestDistance = Infinity;
      // 2026-12-17 用户要求：威力 +1 只清理两格内的相邻砖块，距离超过两格不再被震碎。
      const cellWidth = brick.width + (isV05Order(this.order) ? V05_GRID_LAYOUT.gapX : 8);
      const cellHeight = brick.height + (isV05Order(this.order) ? V05_GRID_LAYOUT.gapY : 8);
      for (const candidate of this.bricks) {
        if (!candidate.alive || (candidate.type !== "normal" && candidate.type !== "heavy" && candidate.type !== "eye") || candidate.id === brick.id) continue;
        const dx = Math.abs(candidate.x - brick.x);
        const dy = Math.abs(candidate.y - brick.y);
        if (dx > cellWidth * SPLASH_RANGE_CELLS + 0.01 || dy > cellHeight * SPLASH_RANGE_CELLS + 0.01) continue;
        const distance = Math.hypot(dx, dy);
        if (distance < nearestDistance) {
          nearest = candidate;
          nearestDistance = distance;
        }
      }
      if (nearest) this.damageBrick(nearest, true);
    }
    const heat = brick.type === "eye" ? 8 : brick.type === "heavy" ? 6 : brick.type === "core" ? 20 : 4;
    this.addHeat(heat);
    return true;
  }

  private loseBall(ball: Ball): void {
    if (!ball || !ball.active) return;
    ball.active = false;
    if (this.countBalls() > 0) return;
    if (this.firstFireShieldPending) {
      this.firstFireShieldPending = false;
      this.respawnTimer = RESPAWN_DELAY_SECONDS;
      return;
    }
    if (this.toolFirstFireShieldPending) {
      this.toolFirstFireShieldPending = false;
      this.respawnTimer = RESPAWN_DELAY_SECONDS;
      return;
    }
    if (this.shieldCharges > 0) {
      this.shieldCharges = Math.max(0, this.shieldCharges - 1);
      if (this.shieldCharges === 0) {
        this.shieldTimer = 0;
        this.shieldAnchor = 0;
      }
      this.respawnTimer = RESPAWN_DELAY_SECONDS;
      return;
    }
    this.fireLeft = Math.max(0, this.fireLeft - 1);
    this.combo = Math.max(0, this.combo - 1);
    this.events.push({ type: "BALL_LOST", fireLeft: this.fireLeft });
    if (this.fireLeft <= 0) this.finishRound("fail");
    else this.respawnTimer = RESPAWN_DELAY_SECONDS;
  }

  private spawnDrop(forcedType?: DropType, force = false): boolean {
    const dropRate = (this.overdriveActive ? 0.24 : 0.12) * this.dropRateMultiplier;
    if (!force && this.random() >= dropRate) return false;
    let type = forcedType;
    if (!type) {
      const roll = this.random();
      type = roll < 0.27 ? "multi" : roll < 0.52 ? "slow" : roll < 0.72 ? "shield" : roll < 0.89 ? "wide" : "time";
    }
    if (this.drops.filter((drop) => drop.active).length >= MAX_DROPS) return false;
    const drop = this.drops.find((candidate) => !candidate.active);
    if (drop) {
      drop.id = this.nextDropId++;
      drop.x = this.lastDestroyedX;
      drop.y = this.lastDestroyedY;
      drop.vy = -120;
      drop.type = type;
      drop.remainingTtl = DROP_TTL_SECONDS;
      drop.active = true;
    } else {
      this.drops.push({
        id: this.nextDropId++,
        x: this.lastDestroyedX,
        y: this.lastDestroyedY,
        vy: -120,
        type,
        remainingTtl: DROP_TTL_SECONDS,
        active: true,
      });
    }
    return true;
  }

  private lastDestroyedX = 0;
  private lastDestroyedY = 0;

  private updateDrops(dt: number): void {
    const paddle = this.paddleRect();
    for (const drop of this.drops) {
      if (!drop.active) continue;
      drop.remainingTtl = Math.max(0, drop.remainingTtl - dt);
      if (drop.remainingTtl <= 1e-9) {
        drop.active = false;
        continue;
      }
      drop.y += drop.vy * dt;
      if (circleRectOverlap(drop.x, drop.y, 14, paddle)) {
        drop.active = false;
        this.events.push({ type: "DROP_PICKED_UP", x: drop.x, y: drop.y, dropType: drop.type });
        this.applyDrop(drop.type);
      } else if (drop.y < WORLD_BOTTOM - 20) {
        drop.active = false;
      }
    }
  }

  private applyDrop(type: DropType): void {
    if (type === "multi") {
      const source = this.balls.find((ball) => ball.active);
      if (source) this.spawnBall(source, -source.vx, source.vy);
      else if (this.respawnTimer > 0) {
        this.spawnBall();
        this.respawnTimer = 0;
      }
    } else if (type === "slow") {
      this.slowTimer = Math.min(SLOW_CAP_SECONDS, this.slowTimer + SLOW_DURATION_SECONDS);
      this.slowAnchor = this.slowTimer;
    } else if (type === "shield") {
      this.shieldTimer = SHIELD_DURATION_SECONDS;
      this.shieldAnchor = this.shieldTimer;
      this.shieldCharges = Math.min(SHIELD_MAX_CHARGES, this.shieldCharges + 1);
    } else if (type === "wide") {
      this.wideTimer = Math.min(WIDE_CAP_SECONDS, this.wideTimer + WIDE_DURATION_SECONDS);
      this.wideAnchor = this.wideTimer;
    } else if (type === "time") {
      this.timeBonusMs = Math.min(TIME_BONUS_CAP_SECONDS * 1000, this.timeBonusMs + TIME_DROP_SECONDS * 1000);
    }
  }

  private openChoice(): void {
    this.choiceTriggered = true;
    const v05 = isV05Order(this.order);
    this.choiceRemainingMs = v05 ? 0 : CHOICE_DURATION_MS;
    if (!v05) {
      // Legacy v0.4 daily orders keep the fixed three-card offer for backward-compatible tests/flow.
      const legacy = Array.from(new Set([...BASE_CARD_IDS, ...this.extraCardIds])).filter((cardId) => VALID_CARD_IDS.has(cardId));
      this.offeredCardIds = legacy;
    } else {
      const pool = CARD_POOL_IDS.filter((cardId) => VALID_CARD_IDS.has(cardId));
      const drawCount = this.extraCardIds.length > 0 ? 4 : 3;
      const shuffleRandom = createSeededRandom(`${this.seed}:${this.order.id}:choice:${this.clearedBreakable}:${this.bossCore?.hp ?? 0}`);
      const shuffled = [...pool];
      for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(shuffleRandom() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
      }
      this.offeredCardIds = shuffled.slice(0, Math.min(drawCount, shuffled.length));
    }
    this.transitionTo("Choice");
    this.events.push({ type: "CHOICE_OPEN", cardIds: [...this.offeredCardIds], timeoutMs: v05 ? 0 : CHOICE_DURATION_MS });
  }

  private applyCard(cardId: string): void {
    if (cardId === "add-coal" || cardId === "ask-help") {
      // 2026-12-18：提速卡只改目标球速（speedMultiplier），现有球由 rampBallSpeeds 限速跟进；
      // 原来同时乘 pendingSpeedFactor 会让选卡后新生成的球吃到两次 +5%。
      this.speedMultiplier *= CARD_SPEED_MULTIPLIER;
      const source = this.balls.find((ball) => ball.active);
      if (source) this.spawnBall(source, -source.vx, source.vy);
      else this.spawnBall();
      if (cardId === "ask-help") {
        this.comboWindow += 1;
        this.basePaddleWidth *= 0.9;
        this.setPaddleX(this.paddleX);
      }
    } else if (cardId === "change-water") {
      this.waterSplash = true;
      this.revealDelayMs = 1500;
    } else if (cardId === "seal-furnace") {
      this.basePaddleWidth *= 1.2;
      this.comboCap = Math.max(1, this.comboCap - 1);
      this.setPaddleX(this.paddleX);
    } else if (cardId === "heat-boost") {
      this.heatGainMultiplier *= 1.3;
      this.speedMultiplier *= CARD_SPEED_MULTIPLIER;
    } else if (cardId === "extra-fire") {
      this.maxFire = Math.min(MAX_FIRE_CAP, this.maxFire + 1);
      this.fireLeft = Math.min(this.maxFire, this.fireLeft + 1);
      this.comboCap = Math.max(1, this.comboCap - 1);
    }
    this.choiceRemainingMs = 0;
    this.transitionTo("Playing");
    this.events.push({ type: "CARD_APPLIED", cardId });
  }

  private shieldsRemaining(): number {
    return this.bricks.filter((brick) => brick.alive && brick.type === "shield").length;
  }

  private spawnBossShields(): void {
    this.bossSpawnWaves++;
    this.bossSpawnTimer = 6;
    let spawned = 0;
    for (const brick of this.bricks) {
      if (brick.type !== "shield" || brick.alive) continue;
      brick.alive = true;
      brick.hp = 1;
      spawned++;
      if (spawned === 4) break;
    }
    if (spawned > 0) {
      this.totalBreakable += spawned;
      this.bossCoreDestroyed = false;
    }
  }

  private checkClear(): boolean {
    // v0.5 (2026-12-16): clear every destructible brick AND break the core.
    const allBricksCleared = this.totalBreakable > 0 && this.clearedBreakable >= this.totalBreakable;
    const clear = isV05Order(this.order)
      ? this.bossCoreDestroyed && allBricksCleared
      : this.order.goal.type === "boss"
        ? this.bossCoreDestroyed
        : allBricksCleared;
    if (!clear) return false;
    this.finishRound("clear");
    return true;
  }

  private finishRound(result: RoundResult): void {
    if (this._state !== "Playing" && this._state !== "Boss") return;
    if (this.overdriveActive) this.endOverdrive();
    const brickCompletion = clamp(this.clearedBreakable / Math.max(1, this.totalBreakable), 0, 1);
    const coreCompletion = clamp(1 - (this.bossCore?.hp ?? 0) / Math.max(1, this.order.coreMaxHp ?? this.bossCore?.maxHp ?? 1), 0, 1);
    const completion = result === "clear"
      ? 1
      : isV05Order(this.order)
        ? Math.max(brickCompletion, coreCompletion)
        : brickCompletion;
    this.qualityResult = calculateQuality({
      completion,
      fireLeftRatio: this.fireLeft / Math.max(1, this.maxFire),
      maxCombo: this.maxCombo,
      eyeClearRatio: this.totalEyes > 0 ? this.clearedEyes / this.totalEyes : 0,
      result,
      // Settlement requires clear => true and fail => false.
      coreDefeated: result === "clear",
      elapsedMs: this.elapsedMs,
      softLimitMs: this.order.goal.timeLimitSoft * 1000,
      hardLimitMs: this.order.goal.timeLimitHard * 1000,
      maxFire: this.maxFire,
    }, this.order.basePrice);
    this.events.push({ type: "ROUND_ENDED", result: this.qualityResult });
    if (result === "fail") {
      this.transitionTo("Failed");
      this.transitionTo("FailSettlement");
    } else {
      this.transitionTo("RoundEnd");
      this.transitionTo("GradeSettlement");
    }
  }
}



