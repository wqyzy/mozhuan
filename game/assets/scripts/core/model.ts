export type Grade = "coarse" | "good" | "fine" | "divine";
export type RoundResult = "clear" | "fail";
export type GameState =
  | "Shop" | "OrderSelect" | "ToolSelect" | "LayoutSelect"
  | "RoundStart" | "Playing" | "Choice" | "RoundEnd" | "Settlement" | "Failed";

export interface OrderDefinition {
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
}

export interface FurnaceToolDefinition {
  id: string;
  name: string;
  price: number;
  ruleId: string;
  tradeoffId: string;
  description: string;
}

export interface ModifierCardDefinition {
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
}

export interface QualityResult {
  score: number;
  grade: Grade;
  completion: number;
  fireLeftRatio: number;
  maxCombo: number;
  eyeClearRatio: number;
  result: RoundResult;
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

export const ORDERS: OrderDefinition[] = [
  {
    id: "manual-light-hook",
    name: "灯钩",
    customerId: "cui",
    basePrice: 6,
    patternId: "wall",
    modifiers: [],
    goal: { type: "clear", timeLimitSoft: 90, timeLimitHard: 120 },
    rewards: { codexId: "denggou", bondId: "shangyuan-lamps" },
  },
  {
    id: "variant-light-hook",
    name: "灯钩·程序变体",
    customerId: "cui",
    basePrice: 6,
    patternId: "seeded-wall",
    modifiers: ["seeded"],
    goal: { type: "clear", timeLimitSoft: 90, timeLimitHard: 120 },
    rewards: { codexId: "denggou", bondId: "shangyuan-lamps" },
    procedural: true,
    seed: "2026-12-01",
  },
];

export const TOOLS: FurnaceToolDefinition[] = [
  {
    id: "split-hammer",
    name: "分光锤",
    price: 60,
    ruleId: "split-ball",
    tradeoffId: "narrow-paddle",
    description: "碰挡板分裂余火球；挡板宽度 -15%",
  },
  {
    id: "gold-chisel",
    name: "错金錾",
    price: 140,
    ruleId: "heavy-one-hit",
    tradeoffId: "normal-two-hit",
    description: "夹灰砖一击碎；普通杂质砖需两击",
  },
  {
    id: "official-mold",
    name: "官模",
    price: 260,
    ruleId: "choose-layout",
    tradeoffId: "no-drops",
    description: "从 3 个砖阵选 1 个；本局无落物",
  },
  {
    id: "bellows",
    name: "风箱",
    price: 200,
    ruleId: "slow-ball",
    tradeoffId: "combo-cap-down",
    description: "球速 -15%，连击窗口 +1 秒；连击倍率上限 -1",
  },
];

export const CARDS: ModifierCardDefinition[] = [
  { id: "add-coal", name: "添一把炭", benefit: "+1 球", cost: "球速 +10%" },
  { id: "change-water", name: "换一勺水", benefit: "破碎范围 +1 砖", cost: "显形变慢 1.5 秒" },
  { id: "seal-furnace", name: "封这一炉", benefit: "挡板 +20% 到终局", cost: "连击倍率上限 -1" },
];

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function getOrderById(id: string): OrderDefinition | undefined {
  return ORDERS.find((order) => order.id === id);
}

export function getToolById(id: string): FurnaceToolDefinition | undefined {
  return TOOLS.find((tool) => tool.id === id);
}

export function getCardById(id: string): ModifierCardDefinition | undefined {
  return CARDS.find((card) => card.id === id);
}

export function calculateGrade(score: number): Grade {
  if (score >= 85) return "divine";
  if (score >= 70) return "fine";
  if (score >= 50) return "good";
  return "coarse";
}

export function calculateQuality(input: QualityInput, basePrice: number): QualityResult {
  const completion = clamp(input.completion, 0, 1);
  const fireLeftRatio = clamp(input.fireLeftRatio, 0, 1);
  const eyeClearRatio = clamp(input.eyeClearRatio, 0, 1);
  const maxCombo = Math.max(0, input.maxCombo);
  const rawScore = completion * 50 + fireLeftRatio * 20 + clamp(maxCombo / 20, 0, 1) * 20 + eyeClearRatio * 10;
  const score = Math.round(clamp(rawScore, 0, 100));
  const grade = calculateGrade(score);
  const price = Math.round(basePrice * GRADE_MULTIPLIER[grade] * (input.result === "fail" ? FAILURE_MULTIPLIER : 1));
  const reasons: string[] = [];
  reasons.push(`完成度 ${Math.round(completion * 100)}%`);
  reasons.push(`余火 ${Math.round(fireLeftRatio * 100)}%`);
  reasons.push(`最大连击 ${maxCombo}`);
  reasons.push(`火眼清除 ${Math.round(eyeClearRatio * 100)}%`);
  if (input.result === "fail") reasons.push("失败回炉，价格 ×0.5");
  return { score, grade, completion, fireLeftRatio, maxCombo, eyeClearRatio, result: input.result, price, reasons };
}

export function createInitialSaveData() {
  return {
    schemaVersion: 1,
    contentVersion: "furnace-fire-v0.1",
    coins: 0,
    unlockedToolIds: [] as string[],
    codex: {} as Record<string, { clears: number; fails: number; firstClearAt?: string }>,
    bonds: [] as string[],
    records: { bestScore: 0, bestTimeMs: 0, highestEndless: 0 },
    settings: { sound: true, haptics: true },
  };
}
