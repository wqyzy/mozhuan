import { CARDS, ORDERS, TOOLS } from "../data/content";
import { SCENE_ORDERS, SCENES, type BuildTag } from "../data/scenes";
import { V05_ORDERS } from "./content";

export { CARDS, LAYOUTS, ORDERS, TOOLS } from "../data/content";
export { SCENE_ORDERS, SCENES, SCENE_CONTENT_VERSION, buildSceneOrderVariant, getSceneById, getSceneOrderById, getSceneOrderRerollCost, getSceneOrders, rollInitialSceneOrderRarity } from "../data/scenes";
export type { BuildTag, SceneDefinition, SceneOrderDefinition } from "../data/scenes";
export {
  BOSS_INTRO_SECONDS,
  CORE_SHIELD_COUNT,
  RARITY_CONFIG,
  RARITY_ORDER,
  V05_CONTENT_VERSION,
  V05_ORDERS,
  generateDailyOffers,
  getRarityConfig,
  getV05OrderById,
  isV05Order,
} from "./content";
export type { DailyOrderOffer, RarityConfig } from "./content";
export type { LayoutDefinition } from "../data/content";
export type { GameState } from "./state-machine";
export type { GameCommand, GameEvent, SimulationSnapshot } from "./simulation";

export const CONTENT_VERSION = "game-design-v0.4";
export const CONFIG_VERSION = 1;

export type Grade = "coarse" | "good" | "fine" | "divine";
export type RoundResult = "clear" | "fail";
export type OrderRarity = "normal" | "fine" | "rare" | "epic" | "mythic";

export interface OrderDefinition {
  version: number;
  id: string;
  name: string;
  customerId: string;
  basePrice: number;
  patternId: string;
  modifiers: string[];
  goal: { type: "clear" | "boss"; timeLimitSoft: number; timeLimitHard: number };
  rewards: { codexId: string; bondId?: string };
  procedural?: boolean;
  seed?: string;
  rarity?: OrderRarity;
  brickCount?: number;
  bumperCount?: number;
  /** Core hit target for v0.5 orders; legacy orders use their own boss HP. */
  coreMaxHp?: number;
  /** Zero-based campaign formation index; defaults from globalIndex. */
  layoutIndex?: number;
  skinId?: string;
  sceneId?: string;
  sceneOrderIndex?: number;
  globalIndex?: number;
  itemId?: string;
  assetId?: string;
  buildTag?: BuildTag;
  requestText?: string;
  deliveryText?: string;
  finale?: boolean;
}

export interface FurnaceToolDefinition {
  version: number;
  id: string;
  name: string;
  price: number;
  ruleId: string;
  tradeoffId: string;
  description: string;
}

export interface ModifierCardDefinition {
  version: number;
  id: string;
  name: string;
  benefit: string;
  cost: string;
}

export interface QualityInput {
  completion: number;
  fireLeftRatio: number;
  maxCombo: number;
  eyeClearRatio: number;
  result: RoundResult;
  coreDefeated?: boolean;
  /** Elapsed active battle time in ms; full time points require finishing within 70% of the soft limit. */
  elapsedMs?: number;
  softLimitMs?: number;
  hardLimitMs?: number;
  /** Fire cap for this run (3 by default, 2 with charcoal-tongs, 4 with long-lamp or extra-fire). */
  maxFire?: number;
}

export interface QualityBreakdownItem {
  key: "completion" | "fireLeft" | "combo" | "eye" | "time";
  earned: number;
  max: number;
}

export interface QualityResult {
  score: number;
  grade: Grade;
  completion: number;
  fireLeftRatio: number;
  maxCombo: number;
  eyeClearRatio: number;
  result: RoundResult;
  coreDefeated: boolean;
  price: number;
  reasons: string[];
  breakdown: QualityBreakdownItem[];
  /** Raw maximum combo and the combo value used for scoring (capped at COMBO_SCORE_CAP). */
  comboRaw: number;
  comboCapped: number;
  elapsedMs: number;
  timeEarned: number;
}

export const GRADE_MULTIPLIER: Record<Grade, number> = {
  coarse: 1.0,
  good: 1.4,
  fine: 2.0,
  divine: 3.0,
};

export const FAILURE_MULTIPLIER = 0.5;

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function getOrderById(id: string): OrderDefinition | undefined {
  return [...ORDERS, ...V05_ORDERS, ...SCENE_ORDERS].find((order) => order.id === id);
}

export function getToolById(id: string): FurnaceToolDefinition | undefined {
  return TOOLS.find((tool) => tool.id === id);
}

export function getCardById(id: string): ModifierCardDefinition | undefined {
  return CARDS.find((card) => card.id === id);
}

/**
 * 2026-12-16 二次平衡：满分不能再是“过关 + 自动满项”。
 * - 完成度/火眼砖是过关天然项，降低权重（20 + 5），不再白送 45 分；
 * - 余火（25）、连击（25）、用时（25）成为主要区分项。
 * 2026-12-18 用户反馈玩家实测分数集中在 60~80 分，要求拉大分差、分布到 60~100：
 * - 连击封顶由 400 降到 200，并改走 1.5 次幂曲线：中低连击给分更保守、高连击才拿满 25 分；
 * - 用时满分线由软时限 60% 放宽到 70%，同样走 1.5 次幂曲线，拖到软时限后掉分更明显；
 * - 满分 100 需要满余火 + 200 连击 + 软时限 70% 内通关；普通通关仍集中在 60~80。
 */
export const QUALITY_WEIGHTS = { completion: 20, fireLeft: 25, combo: 25, eye: 5, time: 25 } as const;
export const COMBO_SCORE_CAP = 200;
export const TIME_FULL_RATIO = 0.7;
const COMBO_SCORE_CURVE = 1.5;
const TIME_SCORE_CURVE = 1.5;
export const GRADE_THRESHOLDS = { good: 55, fine: 75, divine: 90 } as const;

export function calculateGrade(score: number): Grade {
  if (!Number.isFinite(score)) return "coarse";
  if (score >= GRADE_THRESHOLDS.divine) return "divine";
  if (score >= GRADE_THRESHOLDS.fine) return "fine";
  if (score >= GRADE_THRESHOLDS.good) return "good";
  return "coarse";
}

/**
 * v0.4 quality and settlement contract. Invalid numeric input degrades safely to
 * coarse/zero-price; a failed delivery is locked to coarse before pricing.
 */
export function calculateQuality(input: QualityInput, basePrice: number): QualityResult {
  const values = [input?.completion, input?.fireLeftRatio, input?.maxCombo, input?.eyeClearRatio, basePrice];
  const invalidIndex = values.findIndex((value) => typeof value !== "number" || !Number.isFinite(value));
  const invalid = invalidIndex >= 0 || basePrice < 0;
  const completion = invalidIndex === 0 ? 0 : clamp(input.completion, 0, 1);
  const fireLeftRatio = invalidIndex === 1 ? 0 : clamp(input.fireLeftRatio, 0, 1);
  const maxCombo = invalidIndex === 2 ? 0 : Math.max(0, input.maxCombo);
  const eyeClearRatio = invalidIndex === 3 ? 0 : clamp(input.eyeClearRatio, 0, 1);
  const safeBasePrice = invalidIndex === 4 || basePrice < 0 ? 0 : basePrice;
  const failed = input?.result === "fail";

  const completionEarned = completion * QUALITY_WEIGHTS.completion;
  const fireEarned = fireLeftRatio * QUALITY_WEIGHTS.fireLeft;
  const comboCapped = Math.min(maxCombo, COMBO_SCORE_CAP);
  // 1.5 次幂曲线：连击 100 只得约 9 分，200 才满 25 分，把高连击和中低连击拉开差距。
  const comboEarned = Math.pow(clamp(comboCapped / COMBO_SCORE_CAP, 0, 1), COMBO_SCORE_CURVE) * QUALITY_WEIGHTS.combo;
  const eyeEarned = eyeClearRatio * QUALITY_WEIGHTS.eye;

  const elapsedMs = Number.isFinite(input?.elapsedMs) ? Math.max(0, input!.elapsedMs!) : 0;
  const softLimitMs = Number.isFinite(input?.softLimitMs) ? Math.max(0, input!.softLimitMs!) : 0;
  const hardLimitMs = Number.isFinite(input?.hardLimitMs) ? Math.max(softLimitMs, input!.hardLimitMs!) : softLimitMs;
  // 神速线：软时限的 70%；在神速线内拿满用时，之后按 1.5 次幂曲线下滑，到硬时限归零。
  const fullTimeMs = softLimitMs * TIME_FULL_RATIO;
  let timeEarned = 0;
  if (!failed) {
    if (hardLimitMs <= fullTimeMs) timeEarned = elapsedMs <= hardLimitMs ? QUALITY_WEIGHTS.time : 0;
    else if (elapsedMs <= fullTimeMs) timeEarned = QUALITY_WEIGHTS.time;
    else timeEarned = Math.pow(clamp((hardLimitMs - elapsedMs) / (hardLimitMs - fullTimeMs), 0, 1), TIME_SCORE_CURVE) * QUALITY_WEIGHTS.time;
  }

  const rawScore = completionEarned + fireEarned + comboEarned + eyeEarned + timeEarned;
  const score = Math.round(clamp(rawScore, 0, 100));
  const grade = failed || invalid ? "coarse" : calculateGrade(score);
  const rawPrice = safeBasePrice * GRADE_MULTIPLIER[grade] * (failed ? FAILURE_MULTIPLIER : 1);
  const roundedPrice = Math.round(rawPrice);
  const price = Number.isFinite(roundedPrice) && roundedPrice >= 0 ? roundedPrice : 0;
  // 五个整数分项严格加总为总分：先取整，再按小数余数用最大余数法分配，避免结算页“各行相加≠总分”。
  const keys: QualityBreakdownItem["key"][] = ["completion", "fireLeft", "combo", "eye", "time"];
  const weights = [QUALITY_WEIGHTS.completion, QUALITY_WEIGHTS.fireLeft, QUALITY_WEIGHTS.combo, QUALITY_WEIGHTS.eye, QUALITY_WEIGHTS.time];
  const rawItems = [completionEarned, fireEarned, comboEarned, eyeEarned, timeEarned];
  const earnedItems = rawItems.map((value) => Math.floor(value + 1e-9));
  let remainingPoints = score - earnedItems.reduce((sum, value) => sum + value, 0);
  const remainders = rawItems
    .map((value, index) => ({ index, fraction: value - earnedItems[index] }))
    .sort((a, b) => b.fraction - a.fraction || a.index - b.index);
  for (const candidate of remainders) {
    if (remainingPoints <= 0) break;
    const index = candidate.index;
    if (earnedItems[index] >= weights[index]) continue;
    earnedItems[index]++;
    remainingPoints--;
  }
  const breakdown: QualityBreakdownItem[] = keys.map((key, index) => ({ key, earned: earnedItems[index], max: weights[index] }));
  const reasons: string[] = [];
  if (invalid) reasons.push("数值无效，按粗品且价格保护为 0");
  reasons.push(`完成度 ${Math.round(completion * 100)}%（${earnedItems[0]}/${QUALITY_WEIGHTS.completion}）`);
  reasons.push(`余火 ${Math.round(fireLeftRatio * 100)}%（${earnedItems[1]}/${QUALITY_WEIGHTS.fireLeft}）`);
  reasons.push(`最大连击 ${Math.round(maxCombo)}（封顶 ${COMBO_SCORE_CAP}，${earnedItems[2]}/${QUALITY_WEIGHTS.combo}）`);
  reasons.push(`火眼砖击碎率 ${Math.round(eyeClearRatio * 100)}%（${earnedItems[3]}/${QUALITY_WEIGHTS.eye}）`);
  reasons.push(`用时 ${Math.round(elapsedMs / 1000)} 秒（${earnedItems[4]}/${QUALITY_WEIGHTS.time}，神速线 ${Math.round(fullTimeMs / 1000)} 秒内满分）`);
  if (failed) reasons.push("失败回炉，锁定粗品，价格 ×0.5");
  return {
    score,
    grade,
    completion,
    fireLeftRatio,
    maxCombo,
    eyeClearRatio,
    result: failed ? "fail" : "clear",
    coreDefeated: input?.coreDefeated ?? !failed,
    price,
    reasons,
    breakdown,
    comboRaw: Math.round(maxCombo),
    comboCapped: Math.round(comboCapped),
    elapsedMs: Math.round(elapsedMs),
    timeEarned: earnedItems[4],
  };
}
