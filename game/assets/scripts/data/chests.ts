import type { OrderRarity } from "../core/model";

export type ChestSlot = "ball" | "paddle";

export interface ChestItemDefinition {
  id: string;
  name: string;
  rarity: OrderRarity;
  slot: ChestSlot;
  description: string;
  effectId: "cosmetic" | "first-split" | "rebound-combo" | "first-fire-shield" | "perfect-combo";
}

// 2026-12-18 用户要求：宝箱分数从 375/450/500 调整为 250/350/450。
export const CHEST_THRESHOLDS = [250, 350, 450] as const;
export type ChestTier = "bronze" | "silver" | "gold";
// 2026-12-18 用户要求：青铜→白银→黄金，出高稀有（好皮肤）的概率逐级变大。
export const CHEST_QUALITY_WEIGHTS_BY_TIER: Readonly<Record<ChestTier, Readonly<Record<OrderRarity, number>>>> = {
  bronze: { normal: 55, fine: 27, rare: 13, epic: 4, mythic: 1 },
  silver: { normal: 36, fine: 32, rare: 21, epic: 8, mythic: 3 },
  gold: { normal: 16, fine: 28, rare: 30, epic: 18, mythic: 8 },
};
export const CHEST_QUALITY_WEIGHTS: Readonly<Record<OrderRarity, number>> = CHEST_QUALITY_WEIGHTS_BY_TIER.bronze;

export function chestTierByThreshold(threshold: number): ChestTier {
  if (threshold >= 450) return "gold";
  if (threshold >= 350) return "silver";
  return "bronze";
}

export function chestQualityWeights(threshold: number): Readonly<Record<OrderRarity, number>> {
  return CHEST_QUALITY_WEIGHTS_BY_TIER[chestTierByThreshold(threshold)];
}

export const CHEST_ITEMS: ChestItemDefinition[] = [
  { id: "ball-clean-stone", name: "青石余火球", rarity: "normal", slot: "ball", description: "青灰石纹外观，不改变碰撞。", effectId: "cosmetic" },
  { id: "paddle-old-wood", name: "旧木挡板", rarity: "normal", slot: "paddle", description: "旧木外观，不改变碰撞。", effectId: "cosmetic" },
  { id: "ball-warm-copper", name: "暖铜余火球", rarity: "fine", slot: "ball", description: "铜色球体与短拖尾，不改变碰撞。", effectId: "cosmetic" },
  { id: "paddle-ember-pattern", name: "余火纹挡板", rarity: "fine", slot: "paddle", description: "余火纹路与轻微火星，不改变碰撞。", effectId: "cosmetic" },
  { id: "ball-liquid-gold", name: "鎏金余火球", rarity: "rare", slot: "ball", description: "鎏金球体、金色流光拖尾与命中金屑，不改变碰撞。", effectId: "cosmetic" },
  { id: "paddle-hear-fire", name: "听火挡板", rarity: "rare", slot: "paddle", description: "完美挡板命中时连击窗口 +0.5 秒。", effectId: "perfect-combo" },
  { id: "paddle-iron", name: "玄铁挡板", rarity: "epic", slot: "paddle", description: "玄铁重框与橙红熔纹，碰撞带火星，不改变碰撞。", effectId: "cosmetic" },
  { id: "ball-starfire", name: "星火余火球", rarity: "epic", slot: "ball", description: "每局首次碰挡板分裂 1 颗余火球。", effectId: "first-split" },
  { id: "ball-echo", name: "回响余火球", rarity: "epic", slot: "ball", description: "命中回弹砖时连击窗口 +0.5 秒。", effectId: "rebound-combo" },
  { id: "paddle-heart", name: "炉心挡板", rarity: "mythic", slot: "paddle", description: "黑曜熔岩杆身与不熄烈焰环绕，移动带熔岩残焰，不改变碰撞。", effectId: "cosmetic" },
  { id: "ball-undying", name: "不熄余火球", rarity: "mythic", slot: "ball", description: "每局首次真正掉球不扣余火。", effectId: "first-fire-shield" },
  // 2026-12-17：新增五彩流光球，以及与粉色回响球配套的挡板皮肤。
  { id: "ball-prism", name: "五彩流光球", rarity: "epic", slot: "ball", description: "五彩球体与流动虹光拖尾，不改变碰撞。", effectId: "cosmetic" },
  { id: "paddle-prism", name: "五彩流光挡板", rarity: "epic", slot: "paddle", description: "与五彩流光球同配色的虹彩挡板，不改变碰撞。", effectId: "cosmetic" },
  { id: "paddle-echo", name: "回响挡板", rarity: "epic", slot: "paddle", description: "与回响余火球同配色的桃粉挡板，不改变碰撞。", effectId: "cosmetic" },
  // 2026-12-18：旧皮肤全部保留，追加 10 套新皮肤（5 档独立 + 5 档套装），展示在宝箱装备页列表末尾。
  { id: "ball-rough-stone", name: "粗朴青石球", rarity: "normal", slot: "ball", description: "粗朴青石外观，不改变碰撞。", effectId: "cosmetic" },
  { id: "paddle-rough-stone", name: "粗木简石挡板", rarity: "normal", slot: "paddle", description: "粗木简石外观，不改变碰撞。", effectId: "cosmetic" },
  { id: "ball-bronze-jade", name: "铜鎏暖玉球", rarity: "fine", slot: "ball", description: "铜鎏暖玉外观，不改变碰撞。", effectId: "cosmetic" },
  { id: "paddle-bronze-beast", name: "青铜兽纹挡板", rarity: "fine", slot: "paddle", description: "青铜兽纹外观，不改变碰撞。", effectId: "cosmetic" },
  { id: "ball-cinnabar-cloud", name: "朱砂祥云球", rarity: "rare", slot: "ball", description: "朱砂祥云外观，不改变碰撞。", effectId: "cosmetic" },
  { id: "paddle-vermilion-cloud", name: "瑞云朱漆挡板", rarity: "rare", slot: "paddle", description: "瑞云朱漆外观，不改变碰撞。", effectId: "cosmetic" },
  { id: "ball-iron-starfire", name: "玄铁星火球", rarity: "epic", slot: "ball", description: "玄铁星火外观，不改变碰撞。", effectId: "cosmetic" },
  { id: "paddle-iron-thunder", name: "玄铁天雷挡板", rarity: "epic", slot: "paddle", description: "玄铁天雷外观，不改变碰撞。", effectId: "cosmetic" },
  { id: "ball-chaos-taiji", name: "混沌太极球", rarity: "mythic", slot: "ball", description: "混沌太极外观，不改变碰撞。", effectId: "cosmetic" },
  { id: "paddle-taiji-heaven", name: "太极乾坤挡板", rarity: "mythic", slot: "paddle", description: "太极乾坤外观，不改变碰撞。", effectId: "cosmetic" },
  { id: "ball-bamboo-dust", name: "竹韵凡尘球", rarity: "normal", slot: "ball", description: "竹韵凡尘外观，不改变碰撞。", effectId: "cosmetic" },
  { id: "paddle-bamboo-dust", name: "竹韵凡尘挡板", rarity: "normal", slot: "paddle", description: "竹韵凡尘外观，不改变碰撞。", effectId: "cosmetic" },
  { id: "ball-copper-furnace", name: "红铜炉火球", rarity: "fine", slot: "ball", description: "红铜炉火外观，不改变碰撞。", effectId: "cosmetic" },
  { id: "paddle-copper-furnace", name: "红铜炉火挡板", rarity: "fine", slot: "paddle", description: "红铜炉火外观，不改变碰撞。", effectId: "cosmetic" },
  { id: "ball-sea-cloud", name: "沧海流云球", rarity: "rare", slot: "ball", description: "沧海流云外观，不改变碰撞。", effectId: "cosmetic" },
  { id: "paddle-sea-cloud", name: "沧海流云挡板", rarity: "rare", slot: "paddle", description: "沧海流云外观，不改变碰撞。", effectId: "cosmetic" },
  { id: "ball-qilin-flame", name: "麒麟瑞炎球", rarity: "epic", slot: "ball", description: "麒麟瑞炎外观，不改变碰撞。", effectId: "cosmetic" },
  { id: "paddle-qilin-flame", name: "麒麟瑞炎挡板", rarity: "epic", slot: "paddle", description: "麒麟瑞炎外观，不改变碰撞。", effectId: "cosmetic" },
  { id: "ball-azure-dragon", name: "苍龙乾坤球", rarity: "mythic", slot: "ball", description: "苍龙乾坤外观，不改变碰撞。", effectId: "cosmetic" },
  { id: "paddle-azure-dragon", name: "苍龙乾坤挡板", rarity: "mythic", slot: "paddle", description: "苍龙乾坤外观，不改变碰撞。", effectId: "cosmetic" },
];

const QUALITY_RANK: Record<OrderRarity, number> = { normal: 0, fine: 1, rare: 2, epic: 3, mythic: 4 };

export function getChestItem(id: string): ChestItemDefinition | undefined {
  return CHEST_ITEMS.find((item) => item.id === id);
}

export function chestQualityRank(rarity: OrderRarity): number {
  return QUALITY_RANK[rarity];
}

export function duplicateFragmentValue(rarity: OrderRarity): number {
  return { normal: 5, fine: 8, rare: 12, epic: 18, mythic: 30 }[rarity];
}

export function exchangeFragmentCost(rarity: OrderRarity): number {
  return { normal: 15, fine: 25, rare: 40, epic: 65, mythic: 100 }[rarity];
}

export function chestItemsByRarity(rarity: OrderRarity): ChestItemDefinition[] {
  return CHEST_ITEMS.filter((item) => item.rarity === rarity);
}

// 2026-12-18 用户拍板：重玩高分订单也能产出少量碎片——只有史诗、神话订单给，史诗更少。
export const REPLAY_FRAGMENT_MIN_SCORE = 90;
export const REPLAY_FRAGMENT_BY_RARITY: Readonly<Partial<Record<OrderRarity, number>>> = { epic: 2, mythic: 4 };

export function replayFragmentReward(rarity: OrderRarity, score: number): number {
  if (!Number.isFinite(score) || score < REPLAY_FRAGMENT_MIN_SCORE) return 0;
  return REPLAY_FRAGMENT_BY_RARITY[rarity] ?? 0;
}
