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

export const CHEST_THRESHOLDS = [375, 450, 500] as const;
export const CHEST_QUALITY_WEIGHTS: Readonly<Record<OrderRarity, number>> = {
  normal: 45,
  fine: 30,
  rare: 18,
  epic: 6,
  mythic: 1,
};

export const CHEST_ITEMS: ChestItemDefinition[] = [
  { id: "ball-clean-stone", name: "青石余火", rarity: "normal", slot: "ball", description: "青石纹理外观，不改变碰撞。", effectId: "cosmetic" },
  { id: "paddle-old-wood", name: "旧木火钳", rarity: "normal", slot: "paddle", description: "旧木外观，不改变碰撞。", effectId: "cosmetic" },
  { id: "paddle-ember-pattern", name: "余火纹火钳", rarity: "fine", slot: "paddle", description: "余火纹挡板皮肤。", effectId: "cosmetic" },
  { id: "ball-liquid-gold", name: "流金余火", rarity: "rare", slot: "ball", description: "暖金拖尾外观，不改变碰撞。", effectId: "cosmetic" },
  { id: "paddle-hear-fire", name: "听火火钳", rarity: "rare", slot: "paddle", description: "完美挡板命中时连击窗口 +0.5 秒。", effectId: "perfect-combo" },
  { id: "ball-starfire", name: "星火余火", rarity: "epic", slot: "ball", description: "每局首次碰挡板分裂 1 颗余火球。", effectId: "first-split" },
  { id: "ball-echo", name: "回响余火", rarity: "epic", slot: "ball", description: "命中回弹砖时连击窗口 +0.5 秒。", effectId: "rebound-combo" },
  { id: "ball-undying", name: "不熄余火", rarity: "mythic", slot: "ball", description: "每局首次真正掉球不扣余火。", effectId: "first-fire-shield" },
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
