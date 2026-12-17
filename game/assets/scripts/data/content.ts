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
    version: 4,
    id: "gold-chisel",
    name: "错金錾",
    price: 180,
    ruleId: "heavy-one-hit",
    tradeoffId: "normal-no-drops",
    description: "得：夹灰砖与普通砖均 1 击击碎；失：普通砖不再掉落道具",
  },
  {
    version: 1,
    id: "bronze-mirror",
    name: "铜镜",
    price: 300,
    ruleId: "wide-paddle",
    tradeoffId: "faster-ball",
    description: "得：挡板宽度 +35%；失：球速 +12%",
  },
  {
    version: 2,
    id: "bellows",
    name: "风箱",
    price: 420,
    ruleId: "slow-ball",
    tradeoffId: "combo-cap-down",
    description: "得：球速 -25%；连击窗口 +1 秒；失：连击倍率上限 -1 档；挡板宽度 -10%",
  },
  {
    version: 1,
    id: "charcoal-tongs",
    name: "炭夹",
    price: 560,
    ruleId: "heat-surge",
    tradeoffId: "one-less-fire",
    description: "得：炉热获取 +30%；白热超载持续 +2 秒；失：余火 -1 条（本局 2 条）",
  },
  {
    version: 4,
    id: "split-hammer",
    name: "分光锤",
    price: 700,
    ruleId: "split-ball",
    tradeoffId: "narrow-paddle",
    description: "得：碰挡板每 2.5 秒分裂 1 球（自身最多 4 球）；球速 -35%；失：挡板宽度 -50%",
  },
  {
    version: 1,
    id: "fire-hood",
    name: "聚火罩",
    price: 860,
    ruleId: "double-drops",
    tradeoffId: "weaker-overdrive",
    description: "得：普通砖掉落率翻倍（12%→24%，超载 24%→48%）；保底 4 块；失：白热超载得分 ×1.5、持续 6 秒",
  },
  {
    version: 1,
    id: "long-lamp",
    name: "长明灯",
    price: 1020,
    ruleId: "extra-fire-shield",
    tradeoffId: "half-drops-cap-down",
    description: "得：余火 +1 条（本局 4 条）；每局首次掉球不扣余火；失：掉落率减半；连击倍率上限 -1 档",
  },
  {
    version: 1,
    id: "core-pick",
    name: "破核锥",
    price: 1280,
    ruleId: "core-double-damage",
    tradeoffId: "no-core-combo-heat",
    description: "得：每次命中核心造成 2 点耐久伤害；失：命中核心不加连击与炉热，核心分减半",
  },
];

export const BASE_CARD_IDS = ["add-coal", "change-water", "seal-furnace"] as const;

export const CARDS: ModifierCardDefinition[] = [
  { version: 2, id: "add-coal", name: "球数 +1", benefit: "立刻多 1 颗球", cost: "球速 +5%" },
  { version: 2, id: "change-water", name: "威力 +1", benefit: "击碎一块砖时溅射两格内最近另一块砖 1 点伤害", cost: "选后 1.5 秒砖阵几乎隐去（仅视觉）" },
  { version: 2, id: "seal-furnace", name: "挡板长度 +20%", benefit: "挡板宽度 ×1.2 到终局", cost: "连击倍率上限 -1 档" },
  { version: 3, id: "ask-help", name: "球数 +1 · 连击窗口 +1 秒", benefit: "立刻多 1 颗球；连击窗口 +1 秒", cost: "球速 +5%；挡板宽度 -10%" },
  { version: 1, id: "heat-boost", name: "炉热获取 +30%", benefit: "击砖、命中核心、正中接球所得炉热 ×1.3", cost: "球速 +5%" },
  { version: 1, id: "extra-fire", name: "余火 +1", benefit: "本局余火上限与当前余火 +1（最多 4 条）", cost: "连击倍率上限 -1 档" },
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
