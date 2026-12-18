import type { OrderDefinition, OrderRarity } from "./model";
import { createSeededRandom } from "./random";

export const V05_CONTENT_VERSION = "game-design-v0.5";
export const CORE_SHIELD_COUNT = 12;
export const BOSS_INTRO_SECONDS = 1.2;

export interface RarityConfig {
  label: string;
  brickCount: number;
  bumperCount: number;
  coreMaxHp: number;
  basePrice: number;
  timeLimitSoft: number;
  timeLimitHard: number;
  weight: number;
  /** 基础球速（世界像素/秒）；神话为当前最高难度 500。 */
  ballSpeed: number;
  /** 每击碎 10 块砖增加的球速系数；神话为当前 0.025。 */
  speedAccelStep: number;
  /** 该品级球速上限；神话为当前 680。 */
  maxBallSpeed: number;
  /** 场景订单以神话为 1.0 的无法击碎铁块（回弹砖）数量倍率；可击碎砖块数量各品级一致。 */
  sceneBumperRatio: number;
  /** 场景订单以神话为 1.0 的核心目标倍率。 */
  sceneCoreRatio: number;
  /** 场景订单以神话为 1.0 的炉钱倍率。 */
  scenePriceRatio: number;
}

export const RARITY_CONFIG: Record<OrderRarity, RarityConfig> = {
  // coreMaxHp is the number of core hits needed, now about half of the former 20/25/30/36/42.
  normal: {
    label: "普通", brickCount: 260, bumperCount: 9, coreMaxHp: 10, basePrice: 12, timeLimitSoft: 120, timeLimitHard: 180, weight: 45,
    // 2026-12-18 修正：减少的是无法打碎的铁块（回弹砖），普通为神话基准 1/4，普通→神话均匀递增 0.1875；可击碎砖块不变。
    ballSpeed: 350, speedAccelStep: 0.006, maxBallSpeed: 470, sceneBumperRatio: 0.25, sceneCoreRatio: 0.75, scenePriceRatio: 0.8,
  },
  fine: {
    label: "精良", brickCount: 300, bumperCount: 11, coreMaxHp: 13, basePrice: 20, timeLimitSoft: 130, timeLimitHard: 190, weight: 30,
    ballSpeed: 390, speedAccelStep: 0.007, maxBallSpeed: 505, sceneBumperRatio: 0.4375, sceneCoreRatio: 0.82, scenePriceRatio: 0.9,
  },
  rare: {
    label: "稀有", brickCount: 340, bumperCount: 13, coreMaxHp: 15, basePrice: 32, timeLimitSoft: 140, timeLimitHard: 200, weight: 18,
    ballSpeed: 430, speedAccelStep: 0.009, maxBallSpeed: 540, sceneBumperRatio: 0.625, sceneCoreRatio: 0.9, scenePriceRatio: 1.0,
  },
  epic: {
    label: "史诗", brickCount: 380, bumperCount: 15, coreMaxHp: 18, basePrice: 50, timeLimitSoft: 150, timeLimitHard: 210, weight: 6,
    ballSpeed: 465, speedAccelStep: 0.011, maxBallSpeed: 575, sceneBumperRatio: 0.8125, sceneCoreRatio: 0.95, scenePriceRatio: 1.1,
  },
  mythic: {
    label: "神话", brickCount: 420, bumperCount: 17, coreMaxHp: 21, basePrice: 80, timeLimitSoft: 160, timeLimitHard: 220, weight: 6,
    ballSpeed: 500, speedAccelStep: 0.012, maxBallSpeed: 620, sceneBumperRatio: 1.0, sceneCoreRatio: 1.0, scenePriceRatio: 1.25,
  },
};

export const RARITY_ORDER: OrderRarity[] = ["normal", "fine", "rare", "epic", "mythic"];

export interface DailyOrderOffer {
  orderId: string;
  rarity: OrderRarity;
}

interface ArtifactSeed {
  id: string;
  name: string;
  customerId: string;
  patternId: string;
  modifiers: string[];
  codexId: string;
  bondId?: string;
  boss?: boolean;
}

const ARTIFACTS: ArtifactSeed[] = [
  { id: "light-hook", name: "灯钩", customerId: "cui", patternId: "wall", modifiers: [], codexId: "denggou", bondId: "shangyuan-lamps" },
  { id: "light-rack", name: "灯架", customerId: "cui", patternId: "seeded-wall", modifiers: ["heavy", "eyes"], codexId: "dengjia", bondId: "shangyuan-lamps" },
  { id: "shade-holder", name: "灯罩托", customerId: "cui", patternId: "gate", modifiers: ["narrow-gate"], codexId: "dengzhaotuo", bondId: "shangyuan-lamps" },
  { id: "plowshare", name: "犁铧", customerId: "tie", patternId: "spiral", modifiers: ["heavy", "chain"], codexId: "lihua" },
  { id: "small-bronze-bell", name: "小铜钟", customerId: "monastery", patternId: "boss", modifiers: ["boss", "two-phase"], codexId: "tongzhong", boss: true },
];

/** 25 deterministic order rows: five artifacts across five rarities. */
export const V05_ORDERS: OrderDefinition[] = [];
let v05LayoutIndex = 0;
for (const rarity of RARITY_ORDER) {
  const config = RARITY_CONFIG[rarity];
  for (const artifact of ARTIFACTS) {
    V05_ORDERS.push({
      version: 2,
      id: `${artifact.id}-${rarity}`,
      name: `${artifact.name}·${config.label}`,
      customerId: artifact.customerId,
      basePrice: config.basePrice,
      patternId: artifact.patternId,
      modifiers: [rarity, ...artifact.modifiers],
      goal: { type: artifact.boss ? "boss" : "clear", timeLimitSoft: config.timeLimitSoft, timeLimitHard: config.timeLimitHard },
      rewards: { codexId: artifact.codexId, bondId: artifact.bondId },
      rarity,
      brickCount: config.brickCount,
      bumperCount: config.bumperCount,
      coreMaxHp: config.coreMaxHp,
      skinId: `skin-${artifact.codexId}-${rarity}`,
      layoutIndex: v05LayoutIndex++,
      procedural: true,
      seed: `${V05_CONTENT_VERSION}:${artifact.id}:${rarity}`,
    });
  }
}

export function getV05OrderById(id: string): OrderDefinition | undefined {
  return V05_ORDERS.find((order) => order.id === id);
}

export function getRarityConfig(rarity: OrderRarity): RarityConfig {
  return RARITY_CONFIG[rarity];
}

export function isV05Order(order: OrderDefinition | null | undefined): order is OrderDefinition & { rarity: OrderRarity } {
  return Boolean(order?.rarity && RARITY_CONFIG[order.rarity]);
}

/**
 * Deterministic daily offers. The local calendar date anchors the sequence;
 * dayNumber advances it after checkout without relying on wall-clock changes.
 */
export function generateDailyOffers(dayNumber: number, localDate: string): DailyOrderOffer[] {
  const safeDay = Number.isFinite(dayNumber) ? Math.max(1, Math.floor(dayNumber)) : 1;
  const safeDate = localDate && localDate.length > 0 ? localDate : "1970-01-01";
  const random = createSeededRandom(`${V05_CONTENT_VERSION}:${safeDate}:${safeDay}`);
  const remaining = [...V05_ORDERS];
  const offers: DailyOrderOffer[] = [];
  for (let i = 0; i < 3; i++) {
    const totalWeight = remaining.reduce((sum, order) => sum + RARITY_CONFIG[order.rarity!].weight, 0);
    let roll = random() * totalWeight;
    let selectedIndex = remaining.length - 1;
    for (let index = 0; index < remaining.length; index++) {
      roll -= RARITY_CONFIG[remaining[index].rarity!].weight;
      if (roll <= 0) {
        selectedIndex = index;
        break;
      }
    }
    const selected = remaining.splice(selectedIndex, 1)[0];
    offers.push({ orderId: selected.id, rarity: selected.rarity! });
  }
  if (offers.every((offer) => offer.rarity === "rare" || offer.rarity === "epic" || offer.rarity === "mythic")) {
    const normalPool = V05_ORDERS.filter((order) => order.rarity === "normal" && !offers.some((offer) => offer.orderId === order.id));
    if (normalPool.length > 0) {
      const replacement = normalPool[Math.floor(random() * normalPool.length)];
      const lowestIndex = offers.findIndex((offer) => offer.rarity === "rare");
      offers[lowestIndex >= 0 ? lowestIndex : offers.length - 1] = { orderId: replacement.id, rarity: "normal" };
    }
  }
  if (safeDay % 5 === 0 && !offers.some((offer) => offer.rarity === "mythic")) {
    const mythicPool = V05_ORDERS.filter((order) => order.rarity === "mythic" && !offers.some((offer) => offer.orderId === order.id));
    if (mythicPool.length > 0) {
      const replacement = mythicPool[Math.floor(random() * mythicPool.length)];
      offers[offers.length - 1] = { orderId: replacement.id, rarity: "mythic" };
    }
  }
  return offers;
}
