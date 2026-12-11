import { CARDS, ORDERS, TOOLS } from "../data/content";
import { SCENE_ORDERS, SCENES, type BuildTag } from "../data/scenes";
import { V05_ORDERS } from "./content";

export { CARDS, LAYOUTS, ORDERS, TOOLS } from "../data/content";
export { SCENE_ORDERS, SCENES, SCENE_CONTENT_VERSION, getSceneById, getSceneOrderById, getSceneOrders } from "../data/scenes";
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
  coreMaxHp?: number;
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

export function calculateGrade(score: number): Grade {
  if (!Number.isFinite(score)) return "coarse";
  if (score >= 85) return "divine";
  if (score >= 70) return "fine";
  if (score >= 50) return "good";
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

  const rawScore = completion * 50 + fireLeftRatio * 20 + clamp(maxCombo / 20, 0, 1) * 20 + eyeClearRatio * 10;
  const score = Math.round(clamp(rawScore, 0, 100));
  const failed = input?.result === "fail";
  const grade = failed || invalid ? "coarse" : calculateGrade(score);
  const rawPrice = safeBasePrice * GRADE_MULTIPLIER[grade] * (failed ? FAILURE_MULTIPLIER : 1);
  const roundedPrice = Math.round(rawPrice);
  const price = Number.isFinite(roundedPrice) && roundedPrice >= 0 ? roundedPrice : 0;
  const reasons: string[] = [];
  if (invalid) reasons.push("数值无效，按粗品且价格保护为 0");
  reasons.push(`完成度 ${Math.round(completion * 100)}%`);
  reasons.push(`余火 ${Math.round(fireLeftRatio * 100)}%`);
  reasons.push(`最大连击 ${maxCombo}`);
  reasons.push(`火眼清除 ${Math.round(eyeClearRatio * 100)}%`);
  if (failed) reasons.push("失败回炉，锁定粗品，价格 ×0.5");
  return { score, grade, completion, fireLeftRatio, maxCombo, eyeClearRatio, result: failed ? "fail" : "clear", coreDefeated: input?.coreDefeated ?? !failed, price, reasons };
}
