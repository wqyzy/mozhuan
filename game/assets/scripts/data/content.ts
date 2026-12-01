import type {
  FurnaceToolDefinition,
  ModifierCardDefinition,
  OrderDefinition,
} from "../core/model";

/** All content rows carry an explicit version; bump rows when their rules change. */
export const ORDERS: OrderDefinition[] = [
  {
    version: 1,
    id: "manual-light-hook",
    name: "灯钩",
    customerId: "cui",
    basePrice: 6,
    patternId: "wall",
    modifiers: [],
    goal: { type: "clear", timeLimitSoft: 90, timeLimitHard: 120 },
    rewards: { codexId: "denggou", bondId: "shangyuan-lamps" },
    seed: "2026-12-01",
  },
  {
    version: 1,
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
  {
    version: 1,
    id: "light-rack",
    name: "灯架",
    customerId: "cui",
    basePrice: 10,
    patternId: "seeded-wall",
    modifiers: ["heavy", "eyes"],
    goal: { type: "clear", timeLimitSoft: 90, timeLimitHard: 120 },
    rewards: { codexId: "dengjia", bondId: "shangyuan-lamps" },
  },
  {
    version: 1,
    id: "shade-holder",
    name: "灯罩托",
    customerId: "cui",
    basePrice: 14,
    patternId: "gate",
    modifiers: ["rule-bricks", "narrow-gate"],
    goal: { type: "clear", timeLimitSoft: 90, timeLimitHard: 120 },
    rewards: { codexId: "dengzhaotuo", bondId: "shangyuan-lamps" },
  },
  {
    version: 1,
    id: "plowshare",
    name: "犁铧",
    customerId: "tie",
    basePrice: 18,
    patternId: "spiral",
    modifiers: ["heavy", "chain"],
    goal: { type: "clear", timeLimitSoft: 90, timeLimitHard: 120 },
    rewards: { codexId: "lihua" },
  },
  {
    version: 1,
    id: "small-bronze-bell",
    name: "小铜钟",
    customerId: "monastery",
    basePrice: 30,
    patternId: "boss",
    modifiers: ["boss", "two-phase"],
    goal: { type: "boss", timeLimitSoft: 90, timeLimitHard: 120 },
    rewards: { codexId: "tongzhong" },
  },
];

export const TOOLS: FurnaceToolDefinition[] = [
  {
    version: 3,
    id: "split-hammer",
    name: "分光锤",
    price: 80,
    ruleId: "split-ball",
    tradeoffId: "slow-ball-narrow-paddle",
    description: "碰挡板分裂余火球；2.5 秒分裂冷却；最多 4 球；球速 -50%；挡板宽度 -50%",
  },
  {
    version: 2,
    id: "gold-chisel",
    name: "错金錾",
    price: 140,
    ruleId: "heavy-one-hit",
    tradeoffId: "normal-no-drops",
    description: "夹灰砖一击碎；普通砖一击碎但不掉落",
  },
  {
    version: 1,
    id: "official-mold",
    name: "官模",
    price: 260,
    ruleId: "choose-layout",
    tradeoffId: "no-drops",
    description: "从 3 个砖阵选 1 个；本局无落物",
  },
  {
    version: 1,
    id: "bellows",
    name: "风箱",
    price: 200,
    ruleId: "slow-ball",
    tradeoffId: "combo-cap-down",
    description: "球速 -15%；连击窗口 +1 秒；连击倍率上限 -1 档",
  },
];

export const BASE_CARD_IDS = ["add-coal", "change-water", "seal-furnace"] as const;

export const CARDS: ModifierCardDefinition[] = [
  { version: 1, id: "add-coal", name: "添一把炭", benefit: "+1 球", cost: "球速 +10%" },
  { version: 1, id: "change-water", name: "换一勺水", benefit: "破碎范围 +1 砖", cost: "显形变慢 1.5 秒" },
  { version: 1, id: "seal-furnace", name: "封这一炉", benefit: "挡板 +20% 到终局", cost: "连击倍率上限 -1" },
  { version: 2, id: "ask-help", name: "请帮手", benefit: "+1 球；连击窗口 +1 秒", cost: "球速 +10%；挡板宽度 -10%" },
];

export interface LayoutDefinition {
  version: number;
  id: "wall" | "gate" | "spiral" | "seeded-wall" | "boss";
  name: string;
}

export const LAYOUTS: LayoutDefinition[] = [
  { version: 1, id: "wall", name: "墙" },
  { version: 1, id: "gate", name: "门" },
  { version: 1, id: "spiral", name: "旋" },
  { version: 1, id: "seeded-wall", name: "程序墙" },
  { version: 1, id: "boss", name: " Boss 核心" },
];
