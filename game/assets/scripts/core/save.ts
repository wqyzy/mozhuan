import { SCENE_CONTENT_VERSION, SCENES, SCENE_ORDERS, getSceneOrderById, getSceneOrderRerollCost } from "../data/scenes";
import { TOOLS } from "../data/content";
import {
  CHEST_ITEMS,
  CHEST_THRESHOLDS,
  chestItemsByRarity,
  chestQualityRank,
  chestQualityWeights,
  duplicateFragmentValue,
  exchangeFragmentCost,
  getChestItem,
  replayFragmentReward,
} from "../data/chests";

export const CURRENT_SAVE_SCHEMA_VERSION = 7;
export const CURRENT_CONTENT_VERSION = SCENE_CONTENT_VERSION;
export const MAX_ROUND_LEDGER_ENTRIES = 200;
export const TUTORIAL_HINT_IDS = ["drag", "core", "card", "heavy", "eye", "rebound", "drop"] as const;
export type TutorialHintId = typeof TUTORIAL_HINT_IDS[number];

export const ORDER_RARITIES = ["normal", "fine", "rare", "epic", "mythic"] as const;
export type OrderRarity = typeof ORDER_RARITIES[number];

export const CODEX_ARTIFACT_IDS = [
  "manual-light-hook",
  "light-rack",
  "shade-holder",
  "plowshare",
  "small-bronze-bell",
] as const;

export const SCENE_CODEX_ARTIFACT_IDS = [
  "manual-light-hook",
  "light-rack",
  "shade-holder",
  "carry-lantern-ring",
  "carousel-lamp-rack",
  "bell-clapper",
  "qing-striker",
  "incense-burner",
  "buddhist-lamp-stand",
  "small-bronze-bell",
  "hoe",
  "sickle",
  "rake",
  "sluice-hook",
  "plowshare",
  "thread-scissors",
  "flower-scissors",
  "hand-mirror",
  "hairpin-ring",
  "double-happiness-mirror",
  "tea-lift",
  "kettle-hook",
  "cable-ring",
  "anchor-chain",
  "anchor-hook",
] as const;

export type ArtifactId = typeof CODEX_ARTIFACT_IDS[number] | typeof SCENE_CODEX_ARTIFACT_IDS[number];
const ALL_CODEX_ARTIFACT_IDS: readonly ArtifactId[] = [...CODEX_ARTIFACT_IDS, ...SCENE_CODEX_ARTIFACT_IDS];

export const SET_IDS = ["shangyuan-lamps", "liujin", "buxi"] as const;
export type SetId = typeof SET_IDS[number];

export const SKIN_IDS = ["default", "ember-pattern", "liquid-gold", "undying-heart"] as const;
export type SkinId = typeof SKIN_IDS[number];

// 2026-12-17 用户要求：套装奖励与宝箱挡板的皮肤合并成可挑选的外观列表，由玩家自己决定用哪一个。
export const PADDLE_LOOK_IDS = [
  "default",
  "ember-pattern",
  "liquid-gold",
  "undying-heart",
  "paddle-old-wood",
  "paddle-ember-pattern",
  "paddle-hear-fire",
  "paddle-iron",
  "paddle-prism",
  "paddle-echo",
  // 2026-12-18：追加 10 款新皮肤挡板外观，旧外观全部保留。
  "paddle-rough-stone",
  "paddle-bronze-beast",
  "paddle-vermilion-cloud",
  "paddle-iron-thunder",
  "paddle-taiji-heaven",
  "paddle-bamboo-dust",
  "paddle-copper-furnace",
  "paddle-sea-cloud",
  "paddle-qilin-flame",
  "paddle-azure-dragon",
] as const;
export type PaddleLookId = typeof PADDLE_LOOK_IDS[number];
// 2026-12-17 用户要求：套装奖励「余火纹」与宝箱道具「余火纹挡板」拆成两套不同外观，宝箱挡板使用独立外观 id。
const CHEST_PADDLE_LOOK_IDS: Readonly<Record<string, PaddleLookId>> = {
  "paddle-old-wood": "paddle-old-wood",
  "paddle-ember-pattern": "paddle-ember-pattern",
  "paddle-hear-fire": "paddle-hear-fire",
  "paddle-iron": "paddle-iron",
  "paddle-heart": "undying-heart",
  "paddle-prism": "paddle-prism",
  "paddle-echo": "paddle-echo",
  "paddle-rough-stone": "paddle-rough-stone",
  "paddle-bronze-beast": "paddle-bronze-beast",
  "paddle-vermilion-cloud": "paddle-vermilion-cloud",
  "paddle-iron-thunder": "paddle-iron-thunder",
  "paddle-taiji-heaven": "paddle-taiji-heaven",
  "paddle-bamboo-dust": "paddle-bamboo-dust",
  "paddle-copper-furnace": "paddle-copper-furnace",
  "paddle-sea-cloud": "paddle-sea-cloud",
  "paddle-qilin-flame": "paddle-qilin-flame",
  "paddle-azure-dragon": "paddle-azure-dragon",
};
// 2026-12-17 用户要求：套装奖励页与宝箱装备页的皮肤选择必须共通——反查表用来让“当前外观”和“装备中的挡板道具”永远一致。
const PADDLE_ITEM_BY_LOOK: Readonly<Record<string, string>> = {
  "paddle-old-wood": "paddle-old-wood",
  "paddle-ember-pattern": "paddle-ember-pattern",
  "paddle-hear-fire": "paddle-hear-fire",
  "paddle-iron": "paddle-iron",
  "undying-heart": "paddle-heart",
  "paddle-prism": "paddle-prism",
  "paddle-echo": "paddle-echo",
  "paddle-rough-stone": "paddle-rough-stone",
  "paddle-bronze-beast": "paddle-bronze-beast",
  "paddle-vermilion-cloud": "paddle-vermilion-cloud",
  "paddle-iron-thunder": "paddle-iron-thunder",
  "paddle-taiji-heaven": "paddle-taiji-heaven",
  "paddle-bamboo-dust": "paddle-bamboo-dust",
  "paddle-copper-furnace": "paddle-copper-furnace",
  "paddle-sea-cloud": "paddle-sea-cloud",
  "paddle-qilin-flame": "paddle-qilin-flame",
  "paddle-azure-dragon": "paddle-azure-dragon",
};

export type SaveDiagnosticCode =
  | "damaged-root"
  | "unsupported-schema"
  | "missing-field"
  | "invalid-value"
  | "invalid-reference";

export interface SaveDiagnostic {
  code: SaveDiagnosticCode;
  path: string;
  message: string;
}

export interface CodexRarityProgress {
  clears: number;
  /** Failed deliveries are scorch marks, never successful set progress. */
  fails: number;
  firstClearAt?: string;
}

export interface CodexProgress {
  clears: number;
  fails: number;
  firstClearAt?: string;
  highestRarity?: OrderRarity;
  rarities: Partial<Record<OrderRarity, CodexRarityProgress>>;
}

export interface RoundLedgerEntry {
  orderId: string;
  result: "clear" | "fail";
  price: number;
  score: number;
  appliedAt: string;
}

export interface RecordEquipment {
  ballItemId: string | null;
  paddleItemId: string | null;
  itemEffectsEnabled: boolean;
}

export interface CampaignProgress {
  currentOrderIndex: number;
  clearedOrderIds: string[];
  chapterCompleted: boolean;
}

export interface DailyOrderOffer {
  orderId: string;
  rarity: OrderRarity;
}

export interface SceneOrderProgress {
  bestScore: number;
  bestTimeMs: number;
  clears: number;
  firstClearAt?: string;
}

export interface SceneProgress {
  currentSceneId: string;
  unlockedSceneIds: string[];
  completedOrderIds: string[];
  orders: Record<string, SceneOrderProgress>;
  completed: boolean;
  /** 2026-12-17：每张场景订单当前刷出的品级；缺省回退到订单自带品级。 */
  orderRarities: Record<string, OrderRarity>;
}

export interface ChestClaim {
  sceneId: string;
  threshold: number;
  itemId: string;
  rarity: OrderRarity;
  claimedAt: string;
}

export interface ChestPity {
  sinceEpic: number;
  sinceMythic: number;
}

export interface InventoryEntry {
  itemId: string;
  rarity: OrderRarity;
  count: number;
}

export interface Equipment {
  ballItemId: string | null;
  paddleItemId: string | null;
}

export type SettlementGrade = "coarse" | "good" | "fine" | "divine";

export interface PendingSettlement {
  roundId: string;
  orderId: string;
  artifactId: ArtifactId;
  rarity: OrderRarity;
  result: "clear" | "fail";
  grade: SettlementGrade;
  price: number;
  score: number;
  coreDefeated: boolean;
  appliedAt: string;
  elapsedMs?: number;
  orderIndex?: number;
  advanceCampaign?: boolean;
}

export interface SaveData {
  schemaVersion: number;
  contentVersion: string;
  coins: number;
  unlockedToolIds: string[];
  codex: Record<string, CodexProgress>;
  bonds: string[];
  campaign: CampaignProgress;
  records: { bestScore: number; bestTimeMs: number; highestEndless: number; equipment: RecordEquipment };
  settings: { sound: boolean; haptics: boolean; reducedEffects: boolean };
  roundLedger: Record<string, RoundLedgerEntry>;
  dayNumber: number;
  dailyOffers: DailyOrderOffer[];
  selectedDailyOrder: string | null;
  pendingSettlement: PendingSettlement | null;
  lastCheckoutRoundId: string | null;
  unlockedSetIds: SetId[];
  selectedSkin: SkinId;
  /** 2026-12-17：玩家选用的挡板外观（套装皮肤与宝箱挡板统一在这里选择）。 */
  paddleLook: PaddleLookId;
  seenArtifactIds: ArtifactId[];
  introSeen: boolean;
  tutorialHintsSeen: TutorialHintId[];
  sceneProgress: SceneProgress;
  chestClaims: Record<string, ChestClaim>;
  chestPity: ChestPity;
  inventory: Record<string, InventoryEntry>;
  equipment: Equipment;
  itemEffectsEnabled: boolean;
  fragments: number;
  /** Load-time diagnostics only; serialize() deliberately omits them. */
  diagnostics?: SaveDiagnostic[];
}

export interface RoundResultLike {
  result: "clear" | "fail";
  price: number;
  score: number;
  grade?: SettlementGrade;
}

export interface ApplyRoundResultInput {
  roundId: string;
  orderId: string;
  codexId?: string;
  elapsedMs?: number;
  orderIndex?: number;
  advanceCampaign?: boolean;
  result: RoundResultLike;
}

export interface QueueSettlementInput {
  roundId: string;
  orderId: string;
  artifactId?: ArtifactId;
  rarity: OrderRarity;
  result: RoundResultLike;
  grade?: SettlementGrade;
  basePrice: number;
  coreDefeated: boolean;
  elapsedMs?: number;
  orderIndex?: number;
  advanceCampaign?: boolean;
}

export interface CompleteSceneOrderInput {
  roundId: string;
  orderId: string;
  artifactId?: ArtifactId;
  rarity: OrderRarity;
  grade?: SettlementGrade;
  score: number;
  price: number;
  elapsedMs: number;
  appliedAt?: string;
}

type UnknownRecord = Record<string, unknown>;

const RARITY_RANK: Record<OrderRarity, number> = {
  normal: 0,
  fine: 1,
  rare: 2,
  epic: 3,
  mythic: 4,
};

const LEGACY_CODEX_IDS: Record<string, ArtifactId> = {
  denggou: "manual-light-hook",
  dengjia: "light-rack",
  dengzhaotuo: "shade-holder",
  lihua: "plowshare",
  tongzhong: "small-bronze-bell",
};

const SET_SKIN_IDS: Record<Exclude<SkinId, "default">, SetId> = {
  "ember-pattern": "shangyuan-lamps",
  "liquid-gold": "liujin",
  "undying-heart": "buxi",
};

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isSafeKey(key: string): boolean {
  return key !== "__proto__" && key !== "prototype" && key !== "constructor";
}

function defineOwn<T>(target: Record<string, T>, key: string, value: T): void {
  if (!isSafeKey(key)) return;
  Object.defineProperty(target, key, { value, enumerable: true, configurable: true, writable: true });
}

function isOrderRarity(value: unknown): value is OrderRarity {
  return typeof value === "string" && (ORDER_RARITIES as readonly string[]).includes(value);
}

function isSettlementGrade(value: unknown): value is SettlementGrade {
  return value === "coarse" || value === "good" || value === "fine" || value === "divine";
}

function isSetId(value: unknown): value is SetId {
  return typeof value === "string" && (SET_IDS as readonly string[]).includes(value);
}

function isSkinId(value: unknown): value is SkinId {
  return typeof value === "string" && (SKIN_IDS as readonly string[]).includes(value);
}

export function resolveArtifactId(value: string): ArtifactId | null {
  if ((ALL_CODEX_ARTIFACT_IDS as readonly string[]).includes(value)) return value as ArtifactId;
  const sceneOrder = getSceneOrderById(value);
  if (sceneOrder) return sceneOrder.rewards.codexId as ArtifactId;
  const legacy = LEGACY_CODEX_IDS[value];
  if (legacy) return legacy;
  if (value === "light-hook" || value.startsWith("light-hook-")) return "manual-light-hook";
  for (const artifactId of ALL_CODEX_ARTIFACT_IDS) {
    if (value.startsWith(artifactId + "-")) return artifactId;
  }
  return null;
}

function createEmptyCodexProgress(): CodexProgress {
  return { clears: 0, fails: 0, rarities: {} };
}

function trimRoundLedger(ledger: Record<string, RoundLedgerEntry>): void {
  const roundIds = Object.keys(ledger);
  const excess = roundIds.length - MAX_ROUND_LEDGER_ENTRIES;
  for (let index = 0; index < excess; index += 1) {
    delete ledger[roundIds[index]];
  }
}

function isIsoDate(value: unknown): value is string {
  return typeof value === "string" && value.length > 0 && Number.isFinite(Date.parse(value));
}

function earliestDate(values: Array<string | undefined>): string | undefined {
  let earliest: string | undefined;
  for (const value of values) {
    if (!isIsoDate(value)) continue;
    if (!earliest || Date.parse(value) < Date.parse(earliest)) earliest = value;
  }
  return earliest;
}

const P0_ORDER_IDS = [
  "manual-light-hook",
  "light-rack",
  "shade-holder",
  "plowshare",
  "small-bronze-bell",
] as const;

function createInitialSceneProgress(): SceneProgress {
  const firstSceneId = SCENES[0]?.id ?? "lantern-street";
  return {
    currentSceneId: firstSceneId,
    unlockedSceneIds: [firstSceneId],
    completedOrderIds: [],
    orders: {},
    completed: false,
    orderRarities: {},
  };
}

export function createInitialSaveData(contentVersion = CURRENT_CONTENT_VERSION): SaveData {
  return {
    schemaVersion: CURRENT_SAVE_SCHEMA_VERSION,
    contentVersion,
    coins: 0,
    unlockedToolIds: [],
    codex: {},
    bonds: [],
    campaign: { currentOrderIndex: 0, clearedOrderIds: [], chapterCompleted: false },
    records: { bestScore: 0, bestTimeMs: 0, highestEndless: 0, equipment: { ballItemId: null, paddleItemId: null, itemEffectsEnabled: true } },
    settings: { sound: true, haptics: true, reducedEffects: true },
    roundLedger: {},
    dayNumber: 1,
    dailyOffers: [],
    selectedDailyOrder: null,
    pendingSettlement: null,
    lastCheckoutRoundId: null,
    unlockedSetIds: [],
    selectedSkin: "default",
    paddleLook: "default",
    seenArtifactIds: [],
    introSeen: false,
    tutorialHintsSeen: [],
    sceneProgress: createInitialSceneProgress(),
    chestClaims: {},
    chestPity: { sinceEpic: 0, sinceMythic: 0 },
    inventory: {},
    equipment: { ballItemId: null, paddleItemId: null },
    itemEffectsEnabled: true,
    fragments: 0,
  };
}

function migrateZeroToV1(input: UnknownRecord): UnknownRecord {
  const initial = createInitialSaveData();
  return {
    ...initial,
    ...input,
    schemaVersion: 1,
    contentVersion: typeof input.contentVersion === "string" ? input.contentVersion : initial.contentVersion,
    codex: isRecord(input.codex) ? input.codex : initial.codex,
    records: isRecord(input.records) ? input.records : initial.records,
    settings: isRecord(input.settings) ? input.settings : initial.settings,
  };
}

function migrateCodexToV4(value: unknown): UnknownRecord {
  const codex: UnknownRecord = {};
  if (!isRecord(value)) return codex;
  for (const key of Object.keys(value)) {
    if (!isSafeKey(key)) continue;
    const raw = value[key];
    const artifactId = resolveArtifactId(key) ?? key;
    if (!isRecord(raw)) {
      defineOwn<unknown>(codex, artifactId, createEmptyCodexProgress());
      continue;
    }
    if (isRecord(raw.rarities)) {
      defineOwn<unknown>(codex, artifactId, raw);
      continue;
    }
    const existingCandidate = codex[artifactId];
    const existing = isRecord(existingCandidate) ? existingCandidate : createEmptyCodexProgress();
    const existingRarities = isRecord(existing.rarities) ? existing.rarities : {};
    const normal = isRecord(existingRarities.normal) ? existingRarities.normal : { clears: 0, fails: 0 };
    const clears = typeof raw.clears === "number" && raw.clears >= 0 ? raw.clears : 0;
    const fails = typeof raw.fails === "number" && raw.fails >= 0 ? raw.fails : 0;
    const normalProgress = {
      clears: (typeof normal.clears === "number" ? normal.clears : 0) + clears,
      fails: (typeof normal.fails === "number" ? normal.fails : 0) + fails,
      firstClearAt: normal.firstClearAt !== undefined ? normal.firstClearAt : raw.firstClearAt,
    };
    defineOwn<unknown>(existingRarities, "normal", normalProgress);
    defineOwn<unknown>(codex, artifactId, {
      clears: (typeof existing.clears === "number" ? existing.clears : 0) + clears,
      fails: (typeof existing.fails === "number" ? existing.fails : 0) + fails,
      firstClearAt: existing.firstClearAt !== undefined ? existing.firstClearAt : raw.firstClearAt,
      rarities: existingRarities,
    });
  }
  return codex;
}

/**
 * Additive migrations only. Legacy payloads keep existing fields and gain
 * roundLedger (v2), campaign progress (v3), and the v0.5 daily/codex/reward model (v4).
 * Inputs are never mutated.
 */
export function migrateSaveData(input: unknown): SaveData {
  if (!isRecord(input)) return createInitialSaveData();
  const schemaVersion = input.schemaVersion;
  let migrated: UnknownRecord = input;
  if (schemaVersion === 0) migrated = migrateZeroToV1(input);
  if (migrated.schemaVersion === 1) {
    migrated = {
      ...migrated,
      schemaVersion: 2,
      roundLedger: isRecord(migrated.roundLedger) ? migrated.roundLedger : {},
    };
  }
  if (migrated.schemaVersion === 2) {
    migrated = {
      ...migrated,
      schemaVersion: 3,
      campaign: isRecord(migrated.campaign) ? migrated.campaign : createInitialSaveData().campaign,
    };
  }
  if (migrated.schemaVersion === 3) {
    const initial = createInitialSaveData();
    migrated = {
      ...migrated,
      schemaVersion: 4,
      codex: migrateCodexToV4(migrated.codex),
      dayNumber: typeof migrated.dayNumber === "number" ? migrated.dayNumber : initial.dayNumber,
      dailyOffers: Array.isArray(migrated.dailyOffers) ? migrated.dailyOffers : initial.dailyOffers,
      selectedDailyOrder: typeof migrated.selectedDailyOrder === "string" ? migrated.selectedDailyOrder : initial.selectedDailyOrder,
      pendingSettlement: isRecord(migrated.pendingSettlement) ? migrated.pendingSettlement : initial.pendingSettlement,
      lastCheckoutRoundId: typeof migrated.lastCheckoutRoundId === "string" ? migrated.lastCheckoutRoundId : initial.lastCheckoutRoundId,
      unlockedSetIds: Array.isArray(migrated.unlockedSetIds) ? migrated.unlockedSetIds : initial.unlockedSetIds,
      selectedSkin: typeof migrated.selectedSkin === "string" ? migrated.selectedSkin : initial.selectedSkin,
    };
  }
  if (migrated.schemaVersion === 4) {
    const initial = createInitialSaveData();
    migrated = {
      ...migrated,
      schemaVersion: 5,
      seenArtifactIds: Array.isArray(migrated.seenArtifactIds) ? migrated.seenArtifactIds : initial.seenArtifactIds,
      introSeen: typeof migrated.introSeen === "boolean" ? migrated.introSeen : initial.introSeen,
    };
  }
  if (migrated.schemaVersion === 5) {
    const initial = createInitialSaveData();
    migrated = {
      ...migrated,
      schemaVersion: 6,
      contentVersion: initial.contentVersion,
      settings: isRecord(migrated.settings) ? { ...initial.settings, ...migrated.settings } : initial.settings,
      sceneProgress: isRecord(migrated.sceneProgress) ? migrated.sceneProgress : initial.sceneProgress,
      chestClaims: isRecord(migrated.chestClaims) ? migrated.chestClaims : initial.chestClaims,
      chestPity: isRecord(migrated.chestPity) ? migrated.chestPity : initial.chestPity,
      inventory: isRecord(migrated.inventory) ? migrated.inventory : initial.inventory,
      equipment: isRecord(migrated.equipment) ? migrated.equipment : initial.equipment,
      itemEffectsEnabled: typeof migrated.itemEffectsEnabled === "boolean" ? migrated.itemEffectsEnabled : initial.itemEffectsEnabled,
      tutorialHintsSeen: Array.isArray(migrated.tutorialHintsSeen) ? migrated.tutorialHintsSeen : initial.tutorialHintsSeen,
      fragments: typeof migrated.fragments === "number" ? migrated.fragments : initial.fragments,
    };
  }
  if (migrated.schemaVersion === 6) {
    // 2026-12-18：宝箱阈值由 375/450/500 改为 250/350/450，旧档领取记录按原档位迁移到新阈值，避免丢箱。
    migrated = {
      ...migrated,
      schemaVersion: 7,
      chestClaims: migrateChestClaimsToV7(migrated.chestClaims),
    };
  }
  if (migrated.schemaVersion === CURRENT_SAVE_SCHEMA_VERSION) {
    return migrated as unknown as SaveData;
  }
  return createInitialSaveData();
}

const LEGACY_CHEST_THRESHOLD_MAP: Readonly<Record<number, number>> = { 375: 250, 450: 350, 500: 450 };

function migrateChestClaimsToV7(value: unknown): UnknownRecord {
  if (!isRecord(value)) return {};
  const next: UnknownRecord = {};
  for (const [key, raw] of Object.entries(value)) {
    if (!isRecord(raw) || typeof raw.sceneId !== "string") {
      defineOwn<unknown>(next, key, raw);
      continue;
    }
    const legacyThreshold = typeof raw.threshold === "number" ? raw.threshold : Number.NaN;
    const threshold = LEGACY_CHEST_THRESHOLD_MAP[legacyThreshold] ?? legacyThreshold;
    const nextKey = isSafeKey(raw.sceneId) && Number.isFinite(threshold)
      ? raw.sceneId + ":" + threshold
      : key;
    if (next[nextKey] !== undefined) continue;
    defineOwn<unknown>(next, nextKey, { ...raw, threshold });
  }
  return next;
}

function sanitizeCount(
  value: unknown,
  path: string,
  errors: SaveDiagnostic[],
): number {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
    errors.push({ code: "invalid-value", path, message: "Expected a finite non-negative number; reset to 0." });
    return 0;
  }
  return Math.min(Math.floor(value), Number.MAX_SAFE_INTEGER);
}

function sanitizeIdList(value: unknown, path: string, errors: SaveDiagnostic[]): string[] {
  if (!Array.isArray(value)) {
    errors.push({ code: "missing-field", path, message: "Expected an array of ids; reset to []." });
    return [];
  }
  const ids: string[] = [];
  const seen = new Set<string>();
  value.forEach((entry, index) => {
    if (typeof entry !== "string" || entry.length === 0 || !isSafeKey(entry)) {
      errors.push({ code: "invalid-value", path: path + "[" + index + "]", message: "Expected a non-empty safe id; entry removed." });
      return;
    }
    if (seen.has(entry)) {
      errors.push({ code: "invalid-reference", path: path + "[" + index + "]", message: "Duplicate id removed." });
      return;
    }
    seen.add(entry);
    ids.push(entry);
  });
  return ids;
}

function sanitizeCampaign(value: unknown, errors: SaveDiagnostic[]): CampaignProgress {
  const fallback = createInitialSaveData().campaign;
  if (!isRecord(value)) {
    errors.push({ code: "missing-field", path: "campaign", message: "Expected an object; reset to initial campaign progress." });
    return fallback;
  }
  if (typeof value.chapterCompleted !== "boolean") {
    errors.push({ code: "invalid-value", path: "campaign.chapterCompleted", message: "Expected boolean; reset to false." });
  }
  return {
    currentOrderIndex: sanitizeCount(value.currentOrderIndex, "campaign.currentOrderIndex", errors),
    clearedOrderIds: sanitizeIdList(value.clearedOrderIds, "campaign.clearedOrderIds", errors),
    chapterCompleted: typeof value.chapterCompleted === "boolean"
      ? value.chapterCompleted
      : fallback.chapterCompleted,
  };
}

function sanitizeSceneOrderProgress(value: unknown, path: string, errors: SaveDiagnostic[]): SceneOrderProgress {
  const fallback: SceneOrderProgress = { bestScore: 0, bestTimeMs: 0, clears: 0 };
  if (!isRecord(value)) {
    errors.push({ code: "missing-field", path, message: "Expected scene order progress; reset to empty." });
    return fallback;
  }
  const progress: SceneOrderProgress = {
    bestScore: Math.min(100, sanitizeCount(value.bestScore, path + ".bestScore", errors)),
    bestTimeMs: sanitizeCount(value.bestTimeMs, path + ".bestTimeMs", errors),
    clears: sanitizeCount(value.clears, path + ".clears", errors),
  };
  if (value.firstClearAt !== undefined) {
    if (isIsoDate(value.firstClearAt)) progress.firstClearAt = value.firstClearAt;
    else errors.push({ code: "invalid-value", path: path + ".firstClearAt", message: "Invalid timestamp removed." });
  }
  return progress;
}

function sanitizeSceneOrderRarities(value: unknown, validOrderIds: Set<string>, errors: SaveDiagnostic[]): Record<string, OrderRarity> {
  const out: Record<string, OrderRarity> = {};
  if (value === undefined) return out;
  if (!isRecord(value)) {
    errors.push({ code: "invalid-value", path: "sceneProgress.orderRarities", message: "Expected order rarity map; reset to empty." });
    return out;
  }
  for (const [orderId, rarity] of Object.entries(value)) {
    if (!isSafeKey(orderId) || !validOrderIds.has(orderId)) {
      errors.push({ code: "invalid-reference", path: "sceneProgress.orderRarities." + orderId, message: "Unknown scene order removed." });
      continue;
    }
    if (!isOrderRarity(rarity)) {
      errors.push({ code: "invalid-value", path: "sceneProgress.orderRarities." + orderId, message: "Unsupported order rarity removed." });
      continue;
    }
    defineOwn(out, orderId, rarity);
  }
  return out;
}

function sanitizeSceneProgress(value: unknown, errors: SaveDiagnostic[]): SceneProgress {
  const fallback = createInitialSceneProgress();
  if (!isRecord(value)) {
    errors.push({ code: "missing-field", path: "sceneProgress", message: "Expected scene progress; reset to initial scene." });
    return fallback;
  }
  const validSceneIds = new Set(SCENES.map((scene) => scene.id));
  const validOrderIds = new Set(SCENE_ORDERS.map((order) => order.id));
  const currentSceneId = typeof value.currentSceneId === "string" && validSceneIds.has(value.currentSceneId)
    ? value.currentSceneId
    : fallback.currentSceneId;
  const unlocked = sanitizeIdList(value.unlockedSceneIds, "sceneProgress.unlockedSceneIds", errors)
    .filter((id) => validSceneIds.has(id));
  if (!unlocked.includes(fallback.currentSceneId)) unlocked.unshift(fallback.currentSceneId);
  if (!unlocked.includes(currentSceneId)) unlocked.push(currentSceneId);
  const completedOrderIds = sanitizeIdList(value.completedOrderIds, "sceneProgress.completedOrderIds", errors)
    .filter((id) => validOrderIds.has(id));
  const orders: Record<string, SceneOrderProgress> = {};
  if (isRecord(value.orders)) {
    for (const [orderId, raw] of Object.entries(value.orders)) {
      if (!isSafeKey(orderId) || !validOrderIds.has(orderId)) {
        errors.push({ code: "invalid-reference", path: "sceneProgress.orders." + orderId, message: "Unknown scene order removed." });
        continue;
      }
      defineOwn(orders, orderId, sanitizeSceneOrderProgress(raw, "sceneProgress.orders." + orderId, errors));
    }
  }
  return {
    currentSceneId,
    unlockedSceneIds: unlocked,
    completedOrderIds,
    orders,
    completed: typeof value.completed === "boolean" ? value.completed : false,
    orderRarities: sanitizeSceneOrderRarities(value.orderRarities, validOrderIds, errors),
  };
}

function sanitizeChestClaims(value: unknown, errors: SaveDiagnostic[]): Record<string, ChestClaim> {
  const claims: Record<string, ChestClaim> = {};
  if (value === undefined) return claims;
  if (!isRecord(value)) {
    errors.push({ code: "invalid-value", path: "chestClaims", message: "Expected an object; reset to {}." });
    return claims;
  }
  const validScenes = new Set(SCENES.map((scene) => scene.id));
  for (const [key, raw] of Object.entries(value)) {
    const path = "chestClaims." + key;
    if (!isSafeKey(key) || !isRecord(raw) || typeof raw.sceneId !== "string" || !validScenes.has(raw.sceneId)
      || !CHEST_THRESHOLDS.includes(raw.threshold as typeof CHEST_THRESHOLDS[number])
      || typeof raw.itemId !== "string" || !getChestItem(raw.itemId) || !isOrderRarity(raw.rarity)
      || !isIsoDate(raw.claimedAt)) {
      errors.push({ code: "invalid-reference", path, message: "Invalid chest claim removed." });
      continue;
    }
    defineOwn(claims, key, {
      sceneId: raw.sceneId,
      threshold: raw.threshold as number,
      itemId: raw.itemId,
      rarity: raw.rarity,
      claimedAt: raw.claimedAt,
    });
  }
  return claims;
}

function sanitizeChestPity(value: unknown, errors: SaveDiagnostic[]): ChestPity {
  const fallback: ChestPity = { sinceEpic: 0, sinceMythic: 0 };
  if (value === undefined) return fallback;
  if (!isRecord(value)) {
    errors.push({ code: "invalid-value", path: "chestPity", message: "Expected an object; reset to zero." });
    return fallback;
  }
  return {
    sinceEpic: sanitizeCount(value.sinceEpic, "chestPity.sinceEpic", errors),
    sinceMythic: sanitizeCount(value.sinceMythic, "chestPity.sinceMythic", errors),
  };
}

function sanitizeInventory(value: unknown, errors: SaveDiagnostic[]): Record<string, InventoryEntry> {
  const inventory: Record<string, InventoryEntry> = {};
  if (value === undefined) return inventory;
  if (!isRecord(value)) {
    errors.push({ code: "invalid-value", path: "inventory", message: "Expected an object; reset to {}." });
    return inventory;
  }
  for (const [itemId, raw] of Object.entries(value)) {
    const path = "inventory." + itemId;
    const definition = getChestItem(itemId);
    if (!isSafeKey(itemId) || !definition || !isRecord(raw) || !isOrderRarity(raw.rarity) || raw.rarity !== definition.rarity) {
      errors.push({ code: "invalid-reference", path, message: "Invalid inventory entry removed." });
      continue;
    }
    defineOwn(inventory, itemId, {
      itemId,
      rarity: raw.rarity,
      count: sanitizeCount(raw.count, path + ".count", errors),
    });
  }
  return inventory;
}

function sanitizeEquipment(value: unknown, errors: SaveDiagnostic[]): Equipment {
  const fallback: Equipment = { ballItemId: null, paddleItemId: null };
  if (value === undefined) return fallback;
  if (!isRecord(value)) {
    errors.push({ code: "invalid-value", path: "equipment", message: "Expected an object; reset to empty." });
    return fallback;
  }
  const validItem = (itemId: unknown, slot: "ball" | "paddle"): string | null => {
    if (itemId === null || itemId === undefined) return null;
    const definition = typeof itemId === "string" ? getChestItem(itemId) : undefined;
    if (!definition || definition.slot !== slot) {
      errors.push({ code: "invalid-reference", path: "equipment." + slot, message: "Invalid equipped item removed." });
      return null;
    }
    return definition.id;
  };
  return {
    ballItemId: validItem(value.ballItemId, "ball"),
    paddleItemId: validItem(value.paddleItemId, "paddle"),
  };
}

function sanitizeCodex(value: unknown, errors: SaveDiagnostic[]): Record<string, CodexProgress> {
  const codex: Record<string, CodexProgress> = {};
  if (!isRecord(value)) {
    errors.push({ code: "missing-field", path: "codex", message: "Expected an object; reset to {}." });
    return codex;
  }
  for (const key of Object.keys(value)) {
    if (!isSafeKey(key)) {
      errors.push({ code: "invalid-value", path: "codex." + key, message: "Unsafe codex id removed." });
      continue;
    }
    const artifactId = resolveArtifactId(key) ?? key;
    const path = "codex." + artifactId;
    const raw = value[key];
    if (!isRecord(raw)) {
      errors.push({ code: "invalid-value", path, message: "Expected codex progress; entry reset." });
      defineOwn(codex, artifactId, createEmptyCodexProgress());
      continue;
    }
    let rawRarities: UnknownRecord = {};
    if (raw.rarities === undefined) {
      rawRarities = { normal: raw };
    } else if (isRecord(raw.rarities)) {
      rawRarities = raw.rarities;
    } else {
      errors.push({ code: "invalid-value", path: path + ".rarities", message: "Expected rarity progress object; reset to {}." });
    }
    const rarities: Partial<Record<OrderRarity, CodexRarityProgress>> = {};
    for (const rarity of ORDER_RARITIES) {
      const entry = rawRarities[rarity];
      if (entry === undefined) continue;
      if (!isRecord(entry)) {
        errors.push({ code: "invalid-value", path: path + ".rarities." + rarity, message: "Expected rarity progress; entry reset." });
        continue;
      }
      const progress: CodexRarityProgress = {
        clears: sanitizeCount(entry.clears, path + ".rarities." + rarity + ".clears", errors),
        fails: sanitizeCount(entry.fails, path + ".rarities." + rarity + ".fails", errors),
      };
      if (entry.firstClearAt !== undefined) {
        if (isIsoDate(entry.firstClearAt)) progress.firstClearAt = entry.firstClearAt;
        else errors.push({ code: "invalid-value", path: path + ".rarities." + rarity + ".firstClearAt", message: "Invalid timestamp removed." });
      }
      defineOwn(rarities, rarity, progress);
    }
    let clears = 0;
    let fails = 0;
    let highestRarity: OrderRarity | undefined;
    const firstClearDates: Array<string | undefined> = [];
    for (const rarity of ORDER_RARITIES) {
      const progress = rarities[rarity];
      if (!progress) continue;
      clears += progress.clears;
      fails += progress.fails;
      if (progress.clears > 0 && (!highestRarity || RARITY_RANK[rarity] > RARITY_RANK[highestRarity])) highestRarity = rarity;
      if (progress.firstClearAt) firstClearDates.push(progress.firstClearAt);
    }
    const progress: CodexProgress = { clears, fails, rarities };
    if (highestRarity) progress.highestRarity = highestRarity;
    const firstClearAt = isIsoDate(raw.firstClearAt) ? raw.firstClearAt : earliestDate(firstClearDates);
    if (firstClearAt) progress.firstClearAt = firstClearAt;
    else if (raw.firstClearAt !== undefined) errors.push({ code: "invalid-value", path: path + ".firstClearAt", message: "Invalid timestamp removed." });
    defineOwn(codex, artifactId, progress);
  }
  return codex;
}

function sanitizeRecords(value: unknown, errors: SaveDiagnostic[]): SaveData["records"] {
  const fallback = createInitialSaveData().records;
  if (!isRecord(value)) {
    errors.push({ code: "missing-field", path: "records", message: "Expected an object; reset to initial records." });
    return fallback;
  }
  const equipment = sanitizeEquipment(value.equipment, errors);
  const rawEquipment = isRecord(value.equipment) ? value.equipment : null;
  return {
    bestScore: sanitizeCount(value.bestScore, "records.bestScore", errors),
    bestTimeMs: sanitizeCount(value.bestTimeMs, "records.bestTimeMs", errors),
    highestEndless: sanitizeCount(value.highestEndless, "records.highestEndless", errors),
    equipment: {
      ballItemId: equipment.ballItemId,
      paddleItemId: equipment.paddleItemId,
      itemEffectsEnabled: rawEquipment?.itemEffectsEnabled !== false,
    },
  };
}

function sanitizeTutorialHints(value: unknown, errors: SaveDiagnostic[]): TutorialHintId[] {
  if (value === undefined) return [];
  if (!Array.isArray(value)) {
    errors.push({ code: "invalid-value", path: "tutorialHintsSeen", message: "Expected an array; reset to empty." });
    return [];
  }
  const allowed = new Set<string>(TUTORIAL_HINT_IDS);
  return sanitizeIdList(value, "tutorialHintsSeen", errors).filter((id): id is TutorialHintId => allowed.has(id));
}

function sanitizeSettings(value: unknown, errors: SaveDiagnostic[]): SaveData["settings"] {
  const fallback = createInitialSaveData().settings;
  if (!isRecord(value)) {
    errors.push({ code: "missing-field", path: "settings", message: "Expected an object; reset to initial settings." });
    return fallback;
  }
  if (typeof value.sound !== "boolean") errors.push({ code: "invalid-value", path: "settings.sound", message: "Expected boolean; reset to true." });
  if (typeof value.haptics !== "boolean") errors.push({ code: "invalid-value", path: "settings.haptics", message: "Expected boolean; reset to true." });
  if (typeof value.reducedEffects !== "boolean") errors.push({ code: "invalid-value", path: "settings.reducedEffects", message: "Expected boolean; reset to true." });
  return {
    sound: typeof value.sound === "boolean" ? value.sound : fallback.sound,
    haptics: typeof value.haptics === "boolean" ? value.haptics : fallback.haptics,
    reducedEffects: typeof value.reducedEffects === "boolean" ? value.reducedEffects : fallback.reducedEffects,
  };
}

function sanitizeRoundLedger(value: unknown, errors: SaveDiagnostic[]): Record<string, RoundLedgerEntry> {
  const ledger: Record<string, RoundLedgerEntry> = {};
  if (!isRecord(value)) {
    errors.push({ code: "missing-field", path: "roundLedger", message: "Expected an object; reset to {}." });
    return ledger;
  }
  for (const roundId of Object.keys(value)) {
    const path = "roundLedger." + roundId;
    if (!isSafeKey(roundId) || roundId.length === 0) {
      errors.push({ code: "invalid-value", path, message: "Unsafe or empty round id removed." });
      continue;
    }
    const raw = value[roundId];
    if (!isRecord(raw)) {
      errors.push({ code: "invalid-value", path, message: "Expected ledger entry; entry removed." });
      continue;
    }
    if (typeof raw.orderId !== "string" || raw.orderId.length === 0 || (raw.result !== "clear" && raw.result !== "fail")) {
      errors.push({ code: "invalid-value", path, message: "Entry requires orderId and a clear/fail result; entry removed." });
      continue;
    }
    defineOwn(ledger, roundId, {
      orderId: raw.orderId,
      result: raw.result,
      price: sanitizeCount(raw.price, path + ".price", errors),
      score: sanitizeCount(raw.score, path + ".score", errors),
      appliedAt: isIsoDate(raw.appliedAt) ? raw.appliedAt : new Date(0).toISOString(),
    });
    if (!isIsoDate(raw.appliedAt)) errors.push({ code: "invalid-value", path: path + ".appliedAt", message: "Invalid timestamp reset to epoch." });
  }
  trimRoundLedger(ledger);
  return ledger;
}

function sanitizeDailyOffers(value: unknown, errors: SaveDiagnostic[]): DailyOrderOffer[] {
  if (value === undefined) return [];
  if (!Array.isArray(value)) {
    errors.push({ code: "invalid-value", path: "dailyOffers", message: "Expected an array; reset to []." });
    return [];
  }
  if (value.length > 3) errors.push({ code: "invalid-value", path: "dailyOffers", message: "Expected at most three offers; extra offers removed." });
  const offers: DailyOrderOffer[] = [];
  const seen = new Set<string>();
  value.slice(0, 3).forEach((entry, index) => {
    if (!isRecord(entry) || typeof entry.orderId !== "string" || entry.orderId.length === 0 || !isSafeKey(entry.orderId) || !isOrderRarity(entry.rarity)) {
      errors.push({ code: "invalid-value", path: "dailyOffers[" + index + "]", message: "Expected a safe orderId and supported rarity; offer removed." });
      return;
    }
    if (seen.has(entry.orderId)) {
      errors.push({ code: "invalid-reference", path: "dailyOffers[" + index + "]", message: "Duplicate daily offer removed." });
      return;
    }
    seen.add(entry.orderId);
    offers.push({ orderId: entry.orderId, rarity: entry.rarity });
  });
  return offers;
}

function sanitizeSelectedDailyOrder(value: unknown, offers: DailyOrderOffer[], errors: SaveDiagnostic[]): string | null {
  if (value === undefined || value === null) return null;
  if (typeof value !== "string" || !offers.some((offer) => offer.orderId === value)) {
    errors.push({ code: "invalid-reference", path: "selectedDailyOrder", message: "Selected order is not available; reset to null." });
    return null;
  }
  return value;
}

function sanitizePendingSettlement(value: unknown, errors: SaveDiagnostic[]): PendingSettlement | null {
  if (value === undefined || value === null) return null;
  const path = "pendingSettlement";
  if (!isRecord(value)) {
    errors.push({ code: "invalid-value", path, message: "Expected a settlement object; reset to null." });
    return null;
  }
  const validCoreResult = (value.result === "clear" && value.coreDefeated === true)
    || (value.result === "fail" && value.coreDefeated === false);
  if (typeof value.roundId !== "string" || value.roundId.length === 0 || !isSafeKey(value.roundId)
    || typeof value.orderId !== "string" || value.orderId.length === 0 || !isSafeKey(value.orderId)
    || !isOrderRarity(value.rarity) || !isSettlementGrade(value.grade)
    || (value.result !== "clear" && value.result !== "fail")
    || typeof value.price !== "number" || !Number.isSafeInteger(value.price) || value.price < 0
    || typeof value.score !== "number" || !Number.isSafeInteger(value.score) || value.score < 0
    || typeof value.coreDefeated !== "boolean" || !validCoreResult
    || (value.result === "fail" && value.grade !== "coarse")
    || !isIsoDate(value.appliedAt)) {
    errors.push({ code: "invalid-value", path, message: "Settlement snapshot is invalid; reset to null." });
    return null;
  }
  const artifactId = typeof value.artifactId === "string" && isSafeKey(value.artifactId)
    ? resolveArtifactId(value.artifactId) ?? value.artifactId as ArtifactId
    : resolveArtifactId(value.orderId);
  if (!artifactId) {
    errors.push({ code: "invalid-reference", path: path + ".artifactId", message: "Unknown artifact; settlement reset." });
    return null;
  }
  const pending: PendingSettlement = {
    roundId: value.roundId,
    orderId: value.orderId,
    artifactId,
    rarity: value.rarity,
    result: value.result,
    grade: value.grade,
    price: value.price,
    score: value.score,
    coreDefeated: value.coreDefeated,
    appliedAt: value.appliedAt,
  };
  if (value.elapsedMs !== undefined) {
    if (typeof value.elapsedMs !== "number" || !Number.isFinite(value.elapsedMs) || value.elapsedMs < 0) {
      errors.push({ code: "invalid-value", path: path + ".elapsedMs", message: "Invalid elapsed time removed." });
    } else pending.elapsedMs = Math.floor(value.elapsedMs);
  }
  if (value.orderIndex !== undefined) {
    if (typeof value.orderIndex !== "number" || !Number.isSafeInteger(value.orderIndex) || value.orderIndex < 0) {
      errors.push({ code: "invalid-value", path: path + ".orderIndex", message: "Invalid order index removed." });
    } else pending.orderIndex = value.orderIndex;
  }
  if (value.advanceCampaign !== undefined) {
    if (typeof value.advanceCampaign !== "boolean") {
      errors.push({ code: "invalid-value", path: path + ".advanceCampaign", message: "Invalid campaign flag removed." });
    } else pending.advanceCampaign = value.advanceCampaign;
  }
  return pending;
}

function sanitizeArtifactIds(value: unknown, errors: SaveDiagnostic[]): ArtifactId[] {
  if (value === undefined) return [];
  const ids = sanitizeIdList(value, "seenArtifactIds", errors);
  const valid: ArtifactId[] = [];
  for (const id of ids) {
    const artifactId = resolveArtifactId(id);
    if (!artifactId) errors.push({ code: "invalid-reference", path: "seenArtifactIds", message: "Unknown artifact id removed." });
    else valid.push(artifactId);
  }
  return valid;
}

function sanitizeSetIds(value: unknown, errors: SaveDiagnostic[]): SetId[] {
  if (value === undefined) return [];
  const ids = sanitizeIdList(value, "unlockedSetIds", errors);
  const valid: SetId[] = [];
  for (const id of ids) {
    if (isSetId(id)) valid.push(id);
    else errors.push({ code: "invalid-reference", path: "unlockedSetIds", message: "Unknown set reward removed." });
  }
  return valid;
}

function requiredSetForSkin(skinId: SkinId): SetId | null {
  return skinId === "default" ? null : SET_SKIN_IDS[skinId];
}

function sanitizeSelectedSkin(value: unknown, unlockedSetIds: SetId[], errors: SaveDiagnostic[]): SkinId {
  if (value === undefined) return "default";
  if (!isSkinId(value)) {
    errors.push({ code: "invalid-value", path: "selectedSkin", message: "Unknown skin; reset to default." });
    return "default";
  }
  const requiredSet = requiredSetForSkin(value);
  if (requiredSet && !unlockedSetIds.includes(requiredSet)) {
    errors.push({ code: "invalid-reference", path: "selectedSkin", message: "Skin reward is locked; reset to default." });
    return "default";
  }
  return value;
}

function isPaddleLookId(value: unknown): value is PaddleLookId {
  return typeof value === "string" && (PADDLE_LOOK_IDS as readonly string[]).includes(value);
}

/** 某个挡板外观是否已获得：默认外观人人可用；套装皮肤看套装是否解锁；宝箱挡板看背包是否拥有。 */
function paddleLookAvailable(lookId: PaddleLookId, unlockedSetIds: readonly SetId[], inventory: SaveData["inventory"]): boolean {
  const owned = (itemId: string) => (inventory[itemId]?.count ?? 0) > 0;
  if (lookId === "default") return true;
  // 2026-12-17：套装「余火纹」只由上元灯器套装解锁；宝箱「余火纹挡板」走独立外观 id，只由拥有道具解锁。
  if (lookId === "ember-pattern") return unlockedSetIds.includes("shangyuan-lamps");
  if (lookId === "liquid-gold") return unlockedSetIds.includes("liujin");
  if (lookId === "undying-heart") return unlockedSetIds.includes("buxi") || owned("paddle-heart");
  return owned(lookId);
}

function sanitizePaddleLook(
  value: unknown,
  equipment: Equipment,
  selectedSkin: SkinId,
  unlockedSetIds: SetId[],
  inventory: SaveData["inventory"],
  errors: SaveDiagnostic[],
): PaddleLookId {
  if (value === undefined) {
    // 旧存档迁移：优先沿用当前已装备的宝箱挡板外观，其次沿用已选套装皮肤，保持升级前看到的挡板。
    const equipped = equipment.paddleItemId ? CHEST_PADDLE_LOOK_IDS[equipment.paddleItemId] : undefined;
    if (equipped && paddleLookAvailable(equipped, unlockedSetIds, inventory)) return equipped;
    if (selectedSkin !== "default" && paddleLookAvailable(selectedSkin, unlockedSetIds, inventory)) return selectedSkin;
    return "default";
  }
  if (!isPaddleLookId(value)) {
    errors.push({ code: "invalid-value", path: "paddleLook", message: "Unknown paddle look; reset to default." });
    return "default";
  }
  // 旧存档里宝箱「余火纹挡板」与套装「余火纹」共用 ember-pattern；套装未解锁但拥有宝箱挡板时迁移到新外观。
  if (value === "ember-pattern" && !paddleLookAvailable("ember-pattern", unlockedSetIds, inventory) && paddleLookAvailable("paddle-ember-pattern", unlockedSetIds, inventory)) {
    return "paddle-ember-pattern";
  }
  if (!paddleLookAvailable(value, unlockedSetIds, inventory)) {
    errors.push({ code: "invalid-reference", path: "paddleLook", message: "Paddle look is locked; reset to default." });
    return "default";
  }
  return value;
}

/**
 * 2026-12-17 用户要求：套装奖励页与宝箱装备页的皮肤选择必须共通。
 * 让“装备中的挡板道具”永远等于“当前外观对应的、且已拥有的宝箱挡板”：
 * 在套装页换了皮肤，宝箱装备页那一行会立刻从「卸下」变回「装备」，不会两页各说各话。
 */
function syncPaddleEquipment(save: SaveData): void {
  const lookItemId = PADDLE_ITEM_BY_LOOK[save.paddleLook];
  const owned = lookItemId ? (save.inventory[lookItemId]?.count ?? 0) > 0 : false;
  save.equipment.paddleItemId = owned ? lookItemId : null;
}

function hasClearAtLeast(codex: SaveData["codex"], artifactId: ArtifactId, minimumRarity: OrderRarity): boolean {
  const progress = codex[artifactId];
  if (!progress) return false;
  for (const rarity of ORDER_RARITIES) {
    if (RARITY_RANK[rarity] < RARITY_RANK[minimumRarity]) continue;
    if ((progress.rarities[rarity]?.clears ?? 0) > 0) return true;
  }
  return false;
}

export interface SetProgress {
  id: SetId;
  current: number;
  target: number;
  /** 未达成项 id：上元灯器为器物 id，流金器坯为订单 id，不熄炉心为场景 id。 */
  missingIds: string[];
}

/**
 * 2026-12-17：套装解锁与图鉴「套装奖励」行进度共用同一份规则，
 * 规则为 2026-12-16 定下的可达条件（灯市街单 ≥55 分解锁流金器坯，每个场景至少一单 ≥90 分解锁不熄炉心）。
 */
export function getSetProgress(codex: SaveData["codex"], sceneProgress?: SaveData["sceneProgress"]): SetProgress[] {
  const lampArtifacts = CODEX_ARTIFACT_IDS.slice(0, 3);
  const missingLamps = lampArtifacts.filter((artifactId) => !hasClearAtLeast(codex, artifactId, "normal"));
  const lanternOrders = SCENE_ORDERS.filter((order) => order.sceneId === "lantern-street");
  const missingLanternOrders = lanternOrders
    .filter((order) => (sceneProgress?.orders[order.id]?.bestScore ?? 0) < 55)
    .map((order) => order.id);
  const sceneIds = SCENES.map((scene) => scene.id);
  const missingScenes = sceneIds.filter((sceneId) => {
    const orders = SCENE_ORDERS.filter((order) => order.sceneId === sceneId);
    return !orders.some((order) => (sceneProgress?.orders[order.id]?.bestScore ?? 0) >= 90);
  });
  return [
    { id: "shangyuan-lamps", current: lampArtifacts.length - missingLamps.length, target: lampArtifacts.length, missingIds: missingLamps },
    {
      id: "liujin",
      current: lanternOrders.length === 0 ? 0 : lanternOrders.length - missingLanternOrders.length,
      target: lanternOrders.length,
      missingIds: lanternOrders.length === 0 ? ["lantern-street"] : missingLanternOrders,
    },
    { id: "buxi", current: sceneIds.length - missingScenes.length, target: sceneIds.length, missingIds: missingScenes },
  ];
}

export function getUnlockedSetIds(codex: SaveData["codex"], sceneProgress?: SaveData["sceneProgress"]): SetId[] {
  const unlocked: SetId[] = [];
  for (const progress of getSetProgress(codex, sceneProgress)) {
    if (progress.missingIds.length === 0) unlocked.push(progress.id);
  }
  return unlocked;
}

function syncSetRewards(save: SaveData): void {
  const unlocked = new Set<SetId>(save.unlockedSetIds);
  for (const setId of getUnlockedSetIds(save.codex, save.sceneProgress)) unlocked.add(setId);
  save.unlockedSetIds = SET_IDS.filter((setId) => unlocked.has(setId));
  if (save.unlockedSetIds.includes("shangyuan-lamps") && !save.bonds.includes("shangyuan-lamps")) save.bonds.push("shangyuan-lamps");
}

/** Always returns a usable save. Field-level damage is reset and diagnosed. */
export function sanitizeSaveData(input: unknown): SaveData {
  const initial = createInitialSaveData();
  if (!isRecord(input)) {
    return {
      ...initial,
      diagnostics: [{ code: "damaged-root", path: "$", message: "Save root is not an object; restored initial save." }],
    };
  }
  const errors: SaveDiagnostic[] = [];
  const schemaVersion = input.schemaVersion;
  if (typeof schemaVersion !== "number" || !Number.isInteger(schemaVersion) || schemaVersion < 0) {
    errors.push({ code: "invalid-value", path: "schemaVersion", message: "Missing or invalid schema version; treated as legacy v1." });
  } else if (schemaVersion > CURRENT_SAVE_SCHEMA_VERSION) {
    return {
      ...initial,
      diagnostics: [{ code: "unsupported-schema", path: "schemaVersion", message: "Save schema " + schemaVersion + " is newer than supported schema " + CURRENT_SAVE_SCHEMA_VERSION + "; restored initial save." }],
    };
  }
  const migrated = migrateSaveData({ ...input, schemaVersion: typeof schemaVersion === "number" && schemaVersion >= 0 ? schemaVersion : 1 });
  const contentVersion = typeof migrated.contentVersion === "string" && migrated.contentVersion.length > 0
    ? migrated.contentVersion
    : initial.contentVersion;
  if (contentVersion !== migrated.contentVersion) errors.push({ code: "invalid-value", path: "contentVersion", message: "Missing content version; reset to current content version." });
  let dayNumber = 1;
  if (typeof migrated.dayNumber === "number" && Number.isSafeInteger(migrated.dayNumber) && migrated.dayNumber > 0) dayNumber = migrated.dayNumber;
  else if (migrated.dayNumber !== undefined) errors.push({ code: "invalid-value", path: "dayNumber", message: "Expected a positive safe integer; reset to 1." });
  const dailyOffers = sanitizeDailyOffers(migrated.dailyOffers, errors);
  const selectedDailyOrder = sanitizeSelectedDailyOrder(migrated.selectedDailyOrder, dailyOffers, errors);
  const pendingSettlement = sanitizePendingSettlement(migrated.pendingSettlement, errors);
  const unlockedSetIds = sanitizeSetIds(migrated.unlockedSetIds, errors);
  const seenArtifactIds = sanitizeArtifactIds(migrated.seenArtifactIds, errors);
  for (const key of Object.keys(isRecord(migrated.codex) ? migrated.codex : {})) {
    const artifactId = resolveArtifactId(key);
    if (artifactId && !seenArtifactIds.includes(artifactId)) seenArtifactIds.push(artifactId);
  }
  for (const offer of dailyOffers) {
    const artifactId = resolveArtifactId(offer.orderId);
    if (artifactId && !seenArtifactIds.includes(artifactId)) seenArtifactIds.push(artifactId);
  }
  let introSeen = false;
  if (migrated.introSeen !== undefined) {
    if (typeof migrated.introSeen === "boolean") introSeen = migrated.introSeen;
    else errors.push({ code: "invalid-value", path: "introSeen", message: "Expected a boolean; reset to false." });
  }
  let lastCheckoutRoundId: string | null = null;
  if (migrated.lastCheckoutRoundId !== undefined && migrated.lastCheckoutRoundId !== null) {
    if (typeof migrated.lastCheckoutRoundId === "string" && migrated.lastCheckoutRoundId.length > 0 && isSafeKey(migrated.lastCheckoutRoundId)) lastCheckoutRoundId = migrated.lastCheckoutRoundId;
    else errors.push({ code: "invalid-value", path: "lastCheckoutRoundId", message: "Invalid round id; reset to null." });
  }
  const data: SaveData = {
    schemaVersion: CURRENT_SAVE_SCHEMA_VERSION,
    contentVersion,
    coins: sanitizeCount(migrated.coins, "coins", errors),
    unlockedToolIds: sanitizeIdList(migrated.unlockedToolIds, "unlockedToolIds", errors).filter((id) => TOOLS.some((tool) => tool.id === id)),
    codex: sanitizeCodex(migrated.codex, errors),
    bonds: sanitizeIdList(migrated.bonds, "bonds", errors),
    campaign: sanitizeCampaign(migrated.campaign, errors),
    records: sanitizeRecords(migrated.records, errors),
    settings: sanitizeSettings(migrated.settings, errors),
    roundLedger: sanitizeRoundLedger(migrated.roundLedger, errors),
    dayNumber,
    dailyOffers,
    selectedDailyOrder,
    pendingSettlement,
    lastCheckoutRoundId,
    unlockedSetIds,
    selectedSkin: "default",
    paddleLook: "default",
    seenArtifactIds,
    introSeen,
    tutorialHintsSeen: sanitizeTutorialHints(migrated.tutorialHintsSeen, errors),
    sceneProgress: sanitizeSceneProgress(migrated.sceneProgress, errors),
    chestClaims: sanitizeChestClaims(migrated.chestClaims, errors),
    chestPity: sanitizeChestPity(migrated.chestPity, errors),
    inventory: sanitizeInventory(migrated.inventory, errors),
    equipment: sanitizeEquipment(migrated.equipment, errors),
    itemEffectsEnabled: typeof migrated.itemEffectsEnabled === "boolean" ? migrated.itemEffectsEnabled : true,
    fragments: sanitizeCount(migrated.fragments, "fragments", errors),
  };
  if (data.equipment.ballItemId && !data.inventory[data.equipment.ballItemId]) data.equipment.ballItemId = null;
  if (data.equipment.paddleItemId && !data.inventory[data.equipment.paddleItemId]) data.equipment.paddleItemId = null;
  syncSetRewards(data);
  data.selectedSkin = sanitizeSelectedSkin(migrated.selectedSkin, data.unlockedSetIds, errors);
  if (schemaVersion === 5 && pendingSettlement) {
    data.coins = Math.min(data.coins + pendingSettlement.price, Number.MAX_SAFE_INTEGER);
    defineOwn(data.roundLedger, pendingSettlement.roundId, {
      orderId: pendingSettlement.orderId,
      result: pendingSettlement.result,
      price: pendingSettlement.price,
      score: pendingSettlement.score,
      appliedAt: pendingSettlement.appliedAt,
    });
    trimRoundLedger(data.roundLedger);
    recordCodexResult(data, pendingSettlement);
    applyRecordProgress(data, pendingSettlement);
    data.pendingSettlement = null;
    data.lastCheckoutRoundId = pendingSettlement.roundId;
    syncSetRewards(data);
  }
  data.paddleLook = sanitizePaddleLook(migrated.paddleLook, data.equipment, data.selectedSkin, data.unlockedSetIds, data.inventory, errors);
  // 读档时把挡板道具装备状态与当前外观对齐，旧存档里“外观是 A、装备是 B”的不一致直接修正。
  syncPaddleEquipment(data);
  if (errors.length > 0) data.diagnostics = errors;
  return data;
}

export function serialize(data: SaveData): string {
  const clean = sanitizeSaveData(data);
  const { diagnostics: _diagnostics, ...persisted } = clean;
  return JSON.stringify(persisted);
}

export function deserialize(raw: string): SaveData {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (error) {
    return {
      ...createInitialSaveData(),
      diagnostics: [{ code: "damaged-root", path: "$", message: "Save JSON could not be parsed: " + (error instanceof Error ? error.message : String(error)) }],
    };
  }
  return sanitizeSaveData(parsed);
}

function validateDailyOffers(offers: unknown): DailyOrderOffer[] {
  if (!Array.isArray(offers) || offers.length !== 3) throw new TypeError("setDailyOffers requires exactly three offers.");
  const clean: DailyOrderOffer[] = [];
  const seen = new Set<string>();
  for (const offer of offers) {
    if (!isRecord(offer) || typeof offer.orderId !== "string" || offer.orderId.length === 0 || !isSafeKey(offer.orderId) || !isOrderRarity(offer.rarity)) {
      throw new TypeError("Each daily offer requires a safe orderId and supported rarity.");
    }
    if (seen.has(offer.orderId)) throw new TypeError("Daily offer orderIds must be unique.");
    seen.add(offer.orderId);
    clean.push({ orderId: offer.orderId, rarity: offer.rarity });
  }
  return clean;
}

export function setDailyOffers(save: SaveData, offers: DailyOrderOffer[]): SaveData {
  const cleanOffers = validateDailyOffers(offers);
  const next = sanitizeSaveData(save);
  delete next.diagnostics;
  if (next.pendingSettlement) throw new TypeError("Cannot replace daily offers while a settlement is pending.");
  if (next.selectedDailyOrder) {
    const same = next.dailyOffers.length === cleanOffers.length
      && next.dailyOffers.every((offer, index) => offer.orderId === cleanOffers[index].orderId && offer.rarity === cleanOffers[index].rarity);
    if (!same) throw new TypeError("Cannot replace locked daily offers.");
    return next;
  }
  next.dailyOffers = cleanOffers;
  for (const offer of cleanOffers) {
    const artifactId = resolveArtifactId(offer.orderId);
    if (artifactId && !next.seenArtifactIds.includes(artifactId)) next.seenArtifactIds.push(artifactId);
  }
  return next;
}

export function selectDailyOrder(save: SaveData, orderId: string): SaveData {
  if (typeof orderId !== "string" || orderId.length === 0 || !isSafeKey(orderId)) throw new TypeError("selectDailyOrder requires a safe orderId.");
  const next = sanitizeSaveData(save);
  delete next.diagnostics;
  if (next.pendingSettlement) throw new TypeError("Cannot select another order while a settlement is pending.");
  const offer = next.dailyOffers.find((entry) => entry.orderId === orderId);
  if (!offer) throw new TypeError("Selected order is not in today's offers.");
  if (next.selectedDailyOrder && next.selectedDailyOrder !== orderId && next.pendingSettlement) throw new TypeError("Today's order is already locked.");
  next.selectedDailyOrder = orderId;
  return next;
}

function gradeForScore(score: number): SettlementGrade {
  if (score >= 85) return "divine";
  if (score >= 70) return "fine";
  if (score >= 50) return "good";
  return "coarse";
}

export function queueSettlement(save: SaveData, input: QueueSettlementInput): SaveData {
  if (!input || typeof input.roundId !== "string" || input.roundId.length === 0 || !isSafeKey(input.roundId)) throw new TypeError("queueSettlement requires a non-empty safe roundId.");
  if (typeof input.orderId !== "string" || input.orderId.length === 0 || !isSafeKey(input.orderId)) throw new TypeError("queueSettlement requires a safe orderId.");
  if (!isOrderRarity(input.rarity)) throw new TypeError("queueSettlement requires a supported rarity.");
  if (!input.result || (input.result.result !== "clear" && input.result.result !== "fail")) throw new TypeError("queueSettlement requires a clear/fail result.");
  if (!Number.isFinite(input.result.price) || input.result.price < 0 || !Number.isFinite(input.result.score) || input.result.score < 0) throw new TypeError("queueSettlement requires finite non-negative price and score.");
  if (typeof input.basePrice !== "number" || !Number.isFinite(input.basePrice) || input.basePrice < 0) throw new TypeError("queueSettlement requires a finite non-negative basePrice.");
  if (typeof input.coreDefeated !== "boolean") throw new TypeError("queueSettlement requires coreDefeated.");
  if (input.grade !== undefined && !isSettlementGrade(input.grade)) throw new TypeError("queueSettlement grade is invalid.");
  if (input.orderIndex !== undefined && (!Number.isSafeInteger(input.orderIndex) || input.orderIndex < 0)) throw new TypeError("queueSettlement orderIndex must be a non-negative safe integer.");
  if (input.advanceCampaign !== undefined && typeof input.advanceCampaign !== "boolean") throw new TypeError("queueSettlement advanceCampaign must be boolean.");
  if (input.elapsedMs !== undefined && (typeof input.elapsedMs !== "number" || !Number.isFinite(input.elapsedMs) || input.elapsedMs < 0)) throw new TypeError("queueSettlement elapsedMs must be a finite non-negative number.");

  const next = sanitizeSaveData(save);
  delete next.diagnostics;
  if (next.pendingSettlement) {
    if (next.pendingSettlement.roundId === input.roundId) return next;
    throw new TypeError("Another settlement is already pending.");
  }
  if (next.lastCheckoutRoundId === input.roundId || Object.prototype.hasOwnProperty.call(next.roundLedger, input.roundId)) return next;
  if (next.dailyOffers.length > 0) {
    if (!next.selectedDailyOrder) throw new TypeError("Select today's order before queueing a settlement.");
    if (next.selectedDailyOrder !== input.orderId) throw new TypeError("Settlement order does not match the selected daily order.");
    const offer = next.dailyOffers.find((entry) => entry.orderId === input.orderId);
    if (!offer || offer.rarity !== input.rarity) throw new TypeError("Settlement rarity does not match the selected daily offer.");
  }
  const artifactId = input.artifactId
    ? resolveArtifactId(input.artifactId) ?? input.artifactId
    : resolveArtifactId(input.orderId);
  if (!artifactId || !isSafeKey(artifactId)) throw new TypeError("queueSettlement requires a safe artifactId.");
  if (!input.artifactId && !(CODEX_ARTIFACT_IDS as readonly string[]).includes(artifactId)) throw new TypeError("queueSettlement requires a known artifactId.");
  const failed = input.result.result === "fail" || !input.coreDefeated;
  const score = Math.min(Math.floor(input.result.score), Number.MAX_SAFE_INTEGER);
  const grade: SettlementGrade = failed ? "coarse" : input.grade ?? gradeForScore(score);
  const price = failed
    ? Math.min(Math.round(input.basePrice * 0.5), Number.MAX_SAFE_INTEGER)
    : Math.min(Math.floor(input.result.price), Number.MAX_SAFE_INTEGER);
  const pending: PendingSettlement = {
    roundId: input.roundId,
    orderId: input.orderId,
    artifactId,
    rarity: input.rarity,
    result: failed ? "fail" : "clear",
    grade,
    price,
    score,
    coreDefeated: failed ? false : true,
    appliedAt: new Date().toISOString(),
  };
  if (input.elapsedMs !== undefined) pending.elapsedMs = Math.floor(input.elapsedMs);
  if (input.orderIndex !== undefined) pending.orderIndex = input.orderIndex;
  if (input.advanceCampaign !== undefined) pending.advanceCampaign = input.advanceCampaign;
  next.pendingSettlement = pending;
  return next;
}

function recordCodexResult(save: SaveData, pending: PendingSettlement): void {
  const progress = Object.prototype.hasOwnProperty.call(save.codex, pending.artifactId)
    ? save.codex[pending.artifactId]
    : createEmptyCodexProgress();
  const rarityProgress = progress.rarities[pending.rarity] ?? { clears: 0, fails: 0 };
  if (pending.result === "clear") {
    rarityProgress.clears += 1;
    if (!rarityProgress.firstClearAt || Date.parse(pending.appliedAt) < Date.parse(rarityProgress.firstClearAt)) rarityProgress.firstClearAt = pending.appliedAt;
    progress.clears += 1;
    if (!progress.highestRarity || RARITY_RANK[pending.rarity] > RARITY_RANK[progress.highestRarity]) progress.highestRarity = pending.rarity;
    if (!progress.firstClearAt || Date.parse(pending.appliedAt) < Date.parse(progress.firstClearAt)) progress.firstClearAt = pending.appliedAt;
  } else {
    rarityProgress.fails += 1;
    progress.fails += 1;
  }
  defineOwn(progress.rarities, pending.rarity, rarityProgress);
  defineOwn(save.codex, pending.artifactId, progress);
}

function applyCampaignProgress(save: SaveData, pending: PendingSettlement): void {
  if (pending.result !== "clear" || pending.advanceCampaign !== true) return;
  if (!save.campaign.clearedOrderIds.includes(pending.orderId)) save.campaign.clearedOrderIds.push(pending.orderId);
  if (pending.orderIndex !== undefined) save.campaign.currentOrderIndex = Math.max(save.campaign.currentOrderIndex, pending.orderIndex + 1);
  save.campaign.chapterCompleted = save.campaign.chapterCompleted
    || P0_ORDER_IDS.every((orderId) => save.campaign.clearedOrderIds.includes(orderId));
}

function applyRecordProgress(save: SaveData, pending: PendingSettlement): void {
  save.records.bestScore = Math.max(save.records.bestScore, pending.score);
  if (pending.elapsedMs !== undefined && pending.elapsedMs > 0) {
    const elapsed = Math.floor(pending.elapsedMs);
    if (save.records.bestTimeMs === 0 || elapsed < save.records.bestTimeMs) save.records.bestTimeMs = elapsed;
  }
  save.records.equipment = {
    ballItemId: save.equipment.ballItemId,
    paddleItemId: save.equipment.paddleItemId,
    itemEffectsEnabled: save.itemEffectsEnabled,
  };
}

export function checkout(save: SaveData, roundId: string): SaveData {
  if (typeof roundId !== "string" || roundId.length === 0 || !isSafeKey(roundId)) throw new TypeError("checkout requires a non-empty safe roundId.");
  const next = sanitizeSaveData(save);
  delete next.diagnostics;
  if (!next.pendingSettlement) {
    if (next.lastCheckoutRoundId === roundId || Object.prototype.hasOwnProperty.call(next.roundLedger, roundId)) return next;
    throw new TypeError("No pending settlement for roundId.");
  }
  const pending = next.pendingSettlement;
  if (pending.roundId !== roundId) throw new TypeError("checkout roundId does not match the pending settlement.");
  if (next.lastCheckoutRoundId === roundId || Object.prototype.hasOwnProperty.call(next.roundLedger, roundId)) {
    next.pendingSettlement = null;
    next.dailyOffers = [];
    next.selectedDailyOrder = null;
    next.lastCheckoutRoundId = roundId;
    return next;
  }
  next.coins = Math.min(next.coins + pending.price, Number.MAX_SAFE_INTEGER);
  defineOwn(next.roundLedger, roundId, {
    orderId: pending.orderId,
    result: pending.result,
    price: pending.price,
    score: pending.score,
    appliedAt: pending.appliedAt,
  });
  trimRoundLedger(next.roundLedger);
  recordCodexResult(next, pending);
  applyCampaignProgress(next, pending);
  applyRecordProgress(next, pending);
  syncSetRewards(next);
  next.dayNumber = Math.min(next.dayNumber + 1, Number.MAX_SAFE_INTEGER);
  next.dailyOffers = [];
  next.selectedDailyOrder = null;
  next.pendingSettlement = null;
  next.lastCheckoutRoundId = roundId;
  return next;
}

export function getSceneOrderProgress(save: SaveData, orderId: string): SceneOrderProgress {
  return save.sceneProgress.orders[orderId] ?? { bestScore: 0, bestTimeMs: 0, clears: 0 };
}

/** 当前订单刷出的品级；从未刷新过时沿用订单自带的初始品级。 */
export function getSceneOrderRarity(save: SaveData, orderId: string): OrderRarity {
  const stored = save.sceneProgress.orderRarities[orderId];
  if (stored) return stored;
  return getSceneOrderById(orderId)?.rarity ?? "normal";
}

const SCENE_ORDER_REROLL_WEIGHTS: Record<OrderRarity, number> = {
  normal: 30,
  fine: 26,
  rare: 22,
  epic: 14,
  mythic: 8,
};

/**
 * 2026-12-17：订单品级刷新。必定换到与当前不同的品级；图鉴中尚未收集过的品级权重 ×2.2，
 * 已收集过的权重 ×0.7，既保证五种品级都可能刷出，又让缺的图鉴更快补齐。
 * 2026-12-17 追加：刷新不再免费，按所属场景扣铜钱（2/4/6/8/10）。
 */
export function rerollSceneOrderRarity(save: SaveData, orderId: string, roll = Math.random()): SaveData {
  if (typeof orderId !== "string" || orderId.length === 0 || !isSafeKey(orderId)) throw new TypeError("rerollSceneOrderRarity requires a safe orderId.");
  const order = getSceneOrderById(orderId);
  if (!order) throw new TypeError("rerollSceneOrderRarity requires a known scene order.");
  const next = sanitizeSaveData(save);
  delete next.diagnostics;
  if (next.pendingSettlement) throw new TypeError("Cannot reroll scene order rarity while a settlement is pending.");
  if (!isSceneOrderUnlocked(next, orderId)) throw new TypeError("Scene order is locked.");
  const cost = getSceneOrderRerollCost(order.sceneId);
  if (next.coins < cost) throw new TypeError("Not enough coins to reroll scene order rarity.");
  next.coins -= cost;
  const current = getSceneOrderRarity(next, orderId);
  const artifactId = resolveArtifactId(order.rewards.codexId);
  const progress = artifactId ? next.codex[artifactId] : undefined;
  const weights = ORDER_RARITIES.map((rarity) => {
    if (rarity === current) return 0;
    const collected = (progress?.rarities[rarity]?.clears ?? 0) > 0;
    return SCENE_ORDER_REROLL_WEIGHTS[rarity] * (collected ? 0.7 : 2.2);
  });
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  const safeRoll = Number.isFinite(roll) ? Math.max(0, Math.min(0.999999, roll)) : 0;
  let cursor = safeRoll * total;
  let chosen: OrderRarity = ORDER_RARITIES.find((rarity) => rarity !== current) ?? "normal";
  for (let index = 0; index < ORDER_RARITIES.length; index++) {
    if (weights[index] <= 0) continue;
    cursor -= weights[index];
    if (cursor < 0) {
      chosen = ORDER_RARITIES[index];
      break;
    }
  }
  defineOwn(next.sceneProgress.orderRarities, orderId, chosen);
  return next;
}

export function getSceneTotalScore(save: SaveData, sceneId: string): number {
  return SCENE_ORDERS
    .filter((order) => order.sceneId === sceneId)
    .reduce((total, order) => total + getSceneOrderProgress(save, order.id).bestScore, 0);
}

export function isSceneUnlocked(save: SaveData, sceneId: string): boolean {
  return save.sceneProgress.unlockedSceneIds.includes(sceneId);
}

export function isSceneOrderUnlocked(save: SaveData, orderId: string): boolean {
  const order = getSceneOrderById(orderId);
  if (!order || !isSceneUnlocked(save, order.sceneId)) return false;
  if (order.sceneOrderIndex === 0) return true;
  const previous = SCENE_ORDERS.find((candidate) => candidate.sceneId === order.sceneId && candidate.sceneOrderIndex === order.sceneOrderIndex - 1);
  return Boolean(previous && save.sceneProgress.completedOrderIds.includes(previous.id));
}

export function completeSceneOrder(save: SaveData, input: CompleteSceneOrderInput): SaveData {
  if (!input || typeof input.roundId !== "string" || input.roundId.length === 0 || !isSafeKey(input.roundId)) {
    throw new TypeError("completeSceneOrder requires a non-empty safe roundId.");
  }
  const order = getSceneOrderById(input.orderId);
  if (!order) throw new TypeError("completeSceneOrder requires a known scene order.");
  if (!Number.isFinite(input.score) || !Number.isFinite(input.price) || !Number.isFinite(input.elapsedMs)) {
    throw new TypeError("completeSceneOrder requires finite score, price and elapsedMs.");
  }
  const next = sanitizeSaveData(save);
  delete next.diagnostics;
  if (next.lastCheckoutRoundId === input.roundId || Object.prototype.hasOwnProperty.call(next.roundLedger, input.roundId)) return next;
  if (!isSceneOrderUnlocked(next, order.id)) throw new TypeError("Scene order is locked.");
  const wasCompleted = next.sceneProgress.completedOrderIds.includes(order.id);
  const score = Math.max(0, Math.min(100, Math.floor(input.score)));
  const price = Math.max(0, Math.floor(input.price));
  const elapsedMs = Math.max(0, Math.floor(input.elapsedMs));
  const appliedAt = input.appliedAt && Number.isFinite(Date.parse(input.appliedAt)) ? input.appliedAt : new Date().toISOString();
  const artifactId = input.artifactId ? resolveArtifactId(input.artifactId) ?? input.artifactId : order.rewards.codexId as ArtifactId;
  const rarity = input.rarity ?? order.rarity ?? "normal";
  const grade = input.grade ?? gradeForScore(score);
  const pending: PendingSettlement = {
    roundId: input.roundId,
    orderId: order.id,
    artifactId,
    rarity,
    result: "clear",
    grade,
    price,
    score,
    coreDefeated: true,
    appliedAt,
    elapsedMs,
  };
  next.coins = Math.min(next.coins + price, Number.MAX_SAFE_INTEGER);
  defineOwn(next.roundLedger, input.roundId, {
    orderId: order.id,
    result: "clear",
    price,
    score,
    appliedAt,
  });
  trimRoundLedger(next.roundLedger);
  recordCodexResult(next, pending);
  applyRecordProgress(next, pending);
  if (!next.seenArtifactIds.includes(artifactId)) next.seenArtifactIds.push(artifactId);
  const progress = next.sceneProgress.orders[order.id] ?? { bestScore: 0, bestTimeMs: 0, clears: 0 };
  if (score > progress.bestScore) {
    progress.bestScore = score;
    progress.bestTimeMs = elapsedMs;
  } else if (score === progress.bestScore && (progress.bestTimeMs === 0 || elapsedMs < progress.bestTimeMs)) {
    progress.bestTimeMs = elapsedMs;
  }
  progress.clears += 1;
  if (!progress.firstClearAt || Date.parse(appliedAt) < Date.parse(progress.firstClearAt)) progress.firstClearAt = appliedAt;
  defineOwn(next.sceneProgress.orders, order.id, progress);
  // 2026-12-18 用户拍板：重玩史诗/神话订单拿到 90 分以上，额外给少量碎片（史诗少于神话）。
  if (wasCompleted) {
    const replayReward = replayFragmentReward(rarity, score);
    if (replayReward > 0) next.fragments = Math.min(Number.MAX_SAFE_INTEGER, next.fragments + replayReward);
  }
  if (!next.sceneProgress.completedOrderIds.includes(order.id)) next.sceneProgress.completedOrderIds.push(order.id);
  const sceneOrders = SCENE_ORDERS.filter((candidate) => candidate.sceneId === order.sceneId);
  const sceneCompleted = sceneOrders.every((candidate) => next.sceneProgress.completedOrderIds.includes(candidate.id));
  if (sceneCompleted) {
    const sceneIndex = SCENES.findIndex((scene) => scene.id === order.sceneId);
    const nextScene = SCENES[sceneIndex + 1];
    if (nextScene && !next.sceneProgress.unlockedSceneIds.includes(nextScene.id)) next.sceneProgress.unlockedSceneIds.push(nextScene.id);
    if (next.sceneProgress.currentSceneId === order.sceneId) {
      if (nextScene) {
        next.sceneProgress.currentSceneId = nextScene.id;
        next.sceneProgress.completed = false;
      } else {
        next.sceneProgress.completed = true;
      }
    }
  }
  next.lastCheckoutRoundId = input.roundId;
  syncSetRewards(next);
  return next;
}

export function chestClaimKey(sceneId: string, threshold: number): string {
  return sceneId + ":" + threshold;
}

function rollChestRarity(roll: number, threshold: number): OrderRarity {
  const weights = chestQualityWeights(threshold);
  const total = ORDER_RARITIES.reduce((sum, rarity) => sum + weights[rarity], 0);
  let cursor = Math.max(0, Math.min(0.999999, roll)) * total;
  for (const rarity of ORDER_RARITIES) {
    cursor -= weights[rarity];
    if (cursor < 0) return rarity;
  }
  return "mythic";
}

export function claimSceneChest(save: SaveData, sceneId: string, threshold: number, qualityRoll: number, itemRoll = qualityRoll): SaveData {
  if (!SCENES.some((scene) => scene.id === sceneId)) throw new TypeError("Unknown scene.");
  if (!CHEST_THRESHOLDS.includes(threshold as typeof CHEST_THRESHOLDS[number])) throw new TypeError("Invalid chest threshold.");
  if (!Number.isFinite(qualityRoll) || !Number.isFinite(itemRoll)) throw new TypeError("Chest rolls must be finite.");
  const next = sanitizeSaveData(save);
  delete next.diagnostics;
  if (!isSceneUnlocked(next, sceneId)) throw new TypeError("Scene is locked.");
  if (getSceneTotalScore(next, sceneId) < threshold) throw new TypeError("Scene score is below chest threshold.");
  const key = chestClaimKey(sceneId, threshold);
  if (next.chestClaims[key]) return next;
  let rarity = rollChestRarity(qualityRoll, threshold);
  if (next.chestPity.sinceEpic >= 4 && chestQualityRank(rarity) < chestQualityRank("epic")) rarity = "epic";
  if (next.chestPity.sinceMythic >= 14) rarity = "mythic";
  next.chestPity.sinceEpic = chestQualityRank(rarity) >= chestQualityRank("epic") ? 0 : next.chestPity.sinceEpic + 1;
  next.chestPity.sinceMythic = rarity === "mythic" ? 0 : next.chestPity.sinceMythic + 1;
  const pool = chestItemsByRarity(rarity);
  // 2026-12-18 用户拍板：抽到史诗/神话时优先给未拥有的皮肤；15 箱保底的神话若还有未拥有神话必出未拥有，
  // 两件神话都齐了之后才会重复并转化为碎片。
  const unowned = pool.filter((candidate) => (next.inventory[candidate.id]?.count ?? 0) === 0);
  const chosenPool = (rarity === "epic" || rarity === "mythic") && unowned.length > 0 ? unowned : pool;
  const item = chosenPool[Math.min(chosenPool.length - 1, Math.max(0, Math.floor(itemRoll * chosenPool.length)))];
  if (!item) throw new TypeError("Chest reward pool is empty.");
  const owned = next.inventory[item.id]?.count ?? 0;
  if (owned > 0) next.fragments += duplicateFragmentValue(rarity);
  else defineOwn(next.inventory, item.id, { itemId: item.id, rarity, count: 1 });
  next.fragments += 3;
  defineOwn(next.chestClaims, key, {
    sceneId,
    threshold,
    itemId: item.id,
    rarity,
    claimedAt: new Date().toISOString(),
  });
  return next;
}

export function markTutorialHint(save: SaveData, hintId: TutorialHintId): SaveData {
  const next = sanitizeSaveData(save);
  delete next.diagnostics;
  if (!next.tutorialHintsSeen.includes(hintId)) next.tutorialHintsSeen.push(hintId);
  return next;
}

export function setItemEffectsEnabled(save: SaveData, enabled: boolean): SaveData {
  const next = sanitizeSaveData(save);
  delete next.diagnostics;
  next.itemEffectsEnabled = Boolean(enabled);
  return next;
}

export function equipChestItem(save: SaveData, itemId: string): SaveData {
  const item = getChestItem(itemId);
  if (!item) throw new TypeError("Unknown chest item.");
  const next = sanitizeSaveData(save);
  delete next.diagnostics;
  if ((next.inventory[itemId]?.count ?? 0) <= 0) throw new TypeError("Item is not owned.");
  if (item.slot === "ball") next.equipment.ballItemId = itemId;
  else {
    next.equipment.paddleItemId = itemId;
    // 2026-12-17：装备挡板道具时顺便把外观切到它，玩家仍可在图鉴外观区自由改选。
    next.paddleLook = CHEST_PADDLE_LOOK_IDS[itemId] ?? "default";
    // 2026-12-18 排查修正：宝箱挡板外观与套装皮肤互斥，旧的套装皮肤记录同步清回默认，避免存档里两套状态打架。
    next.selectedSkin = "default";
  }
  return next;
}

export function unequipChestItem(save: SaveData, slot: "ball" | "paddle"): SaveData {
  const next = sanitizeSaveData(save);
  delete next.diagnostics;
  if (slot === "ball") next.equipment.ballItemId = null;
  else {
    // 卸下挡板等于卸掉皮肤：外观回到默认，套装页也会同步显示「已卸下」。
    next.equipment.paddleItemId = null;
    next.paddleLook = "default";
    next.selectedSkin = "default";
  }
  return next;
}

export function exchangeChestItem(save: SaveData, itemId: string): SaveData {
  const item = getChestItem(itemId);
  if (!item) throw new TypeError("Unknown chest item.");
  const cost = exchangeFragmentCost(item.rarity);
  const next = sanitizeSaveData(save);
  delete next.diagnostics;
  if (next.fragments < cost) throw new TypeError("Not enough fragments.");
  next.fragments -= cost;
  const existing = next.inventory[itemId];
  if (existing) existing.count += 1;
  else defineOwn(next.inventory, itemId, { itemId, rarity: item.rarity, count: 1 });
  return next;
}

/**
 * @deprecated v0.4 compatibility wrapper. New runtime code must use
 * queueSettlement() followed by an explicit player-triggered checkout().
 */
export function applyRoundResult(save: SaveData, input: ApplyRoundResultInput): SaveData {
  if (!input || typeof input.roundId !== "string" || input.roundId.length === 0 || !isSafeKey(input.roundId)) {
    throw new TypeError("applyRoundResult requires a non-empty safe roundId.");
  }
  if (!input.result || typeof input.orderId !== "string" || input.orderId.length === 0) {
    throw new TypeError("applyRoundResult requires orderId and result.");
  }
  if (!Number.isFinite(input.result.price) || input.result.price < 0 || !Number.isFinite(input.result.score) || input.result.score < 0) {
    throw new TypeError("applyRoundResult requires finite non-negative price and score.");
  }
  if (input.result.result !== "clear" && input.result.result !== "fail") {
    throw new TypeError("applyRoundResult result must be clear or fail.");
  }
  if (input.orderIndex !== undefined && (!Number.isSafeInteger(input.orderIndex) || input.orderIndex < 0)) {
    throw new TypeError("applyRoundResult orderIndex must be a non-negative safe integer.");
  }
  if (input.advanceCampaign !== undefined && typeof input.advanceCampaign !== "boolean") {
    throw new TypeError("applyRoundResult advanceCampaign must be boolean.");
  }
  const artifactId = (resolveArtifactId(input.codexId ?? input.orderId) ?? input.codexId ?? input.orderId) as ArtifactId;
  const basePrice = input.result.result === "fail" ? input.result.price * 2 : input.result.price;
  const queued = queueSettlement(save, {
    roundId: input.roundId,
    orderId: input.orderId,
    artifactId,
    rarity: "normal",
    result: input.result,
    grade: input.result.grade,
    basePrice,
    coreDefeated: input.result.result === "clear",
    elapsedMs: input.elapsedMs,
    orderIndex: input.orderIndex,
    advanceCampaign: input.advanceCampaign,
  });
  return checkout(queued, input.roundId);
}

export function isSkinUnlocked(save: SaveData, skinId: SkinId): boolean {
  if (!isSkinId(skinId)) return false;
  const requiredSet = requiredSetForSkin(skinId);
  if (!requiredSet) return true;
  const unlocked = new Set<SetId>([...save.unlockedSetIds, ...getUnlockedSetIds(save.codex, save.sceneProgress)]);
  return unlocked.has(requiredSet);
}

export function selectSkin(save: SaveData, skinId: SkinId): SaveData {
  if (!isSkinId(skinId)) throw new TypeError("selectSkin requires a supported skinId.");
  const next = sanitizeSaveData(save);
  delete next.diagnostics;
  const requiredSet = requiredSetForSkin(skinId);
  if (requiredSet && !next.unlockedSetIds.includes(requiredSet)) throw new TypeError("Selected skin is locked.");
  next.selectedSkin = skinId;
  // 2026-12-17：点击已解锁套装同样视为一次明确的挡板外观选择。
  next.paddleLook = skinId;
  syncPaddleEquipment(next);
  return next;
}

/** 玩家是否已可选择某个挡板外观（套装解锁或宝箱挡板已拥有）。 */
export function isPaddleLookUnlocked(save: SaveData, lookId: string): boolean {
  if (!isPaddleLookId(lookId)) return false;
  // 注意：这里用 Array.from 而不是展开运算符，避免旧构建链把 Set 展开错误地编译成 concat。
  const unlocked = new Set<SetId>([...save.unlockedSetIds, ...getUnlockedSetIds(save.codex, save.sceneProgress)]);
  return paddleLookAvailable(lookId, Array.from(unlocked), save.inventory);
}

/** 显式挑选挡板外观，套装奖励与宝箱挡板共用这一入口；未解锁时抛错。 */
export function setPaddleLook(save: SaveData, lookId: string): SaveData {
  if (!isPaddleLookId(lookId)) throw new TypeError("setPaddleLook requires a supported lookId.");
  const next = sanitizeSaveData(save);
  delete next.diagnostics;
  if (!isPaddleLookUnlocked(next, lookId)) throw new TypeError("Paddle look is locked.");
  next.paddleLook = lookId;
  // 2026-12-18 排查修正：selectedSkin 只记录当前生效的「套装皮肤」，选宝箱挡板时回到默认，避免旧字段和 paddleLook 不一致。
  if ((lookId === "ember-pattern" || lookId === "liquid-gold" || lookId === "undying-heart") && isSkinUnlocked(next, lookId)) {
    next.selectedSkin = lookId;
  } else {
    next.selectedSkin = "default";
  }
  syncPaddleEquipment(next);
  return next;
}

/** Purchase one configured tool without mutating the supplied save. */
export function purchaseTool(save: SaveData, toolId: string, price: number): SaveData {
  if (typeof toolId !== "string" || toolId.length === 0 || !isSafeKey(toolId)) {
    throw new TypeError("purchaseTool requires a non-empty safe toolId.");
  }
  if (typeof price !== "number" || !Number.isSafeInteger(price) || price < 0) {
    throw new TypeError("purchaseTool requires a non-negative safe integer price.");
  }

  const next = sanitizeSaveData(save);
  delete next.diagnostics;
  if (next.unlockedToolIds.includes(toolId) || next.coins < price) return next;

  next.coins -= price;
  next.unlockedToolIds.push(toolId);
  return next;
}

/**
 * 2026-12-19 测试用全解锁：把全部场景、订单、宝箱皮肤、套装外观、炉具与资源并入当前存档；
 * 图鉴与宝箱按“测试样本”生成：已发现 20 件器物覆盖普通/精良/稀有/史诗/神话五档最高品级，
 * 另留 5 件未发现（未解锁）图鉴；场景宝箱保留 7 只已打开与 8 只未打开供界面验收。
 * 仅由设置页的“测试：解锁全部内容”按钮触发；不改动正式流程的解锁规则。
 */
export function applyTestFullUnlock(save: SaveData): SaveData {
  const next = sanitizeSaveData(save);
  delete next.diagnostics;
  const now = new Date().toISOString();
  next.coins = Math.max(next.coins, 999999);
  next.fragments = Math.max(next.fragments, 99999);
  next.unlockedToolIds = TOOLS.map((tool) => tool.id);
  const sceneIds = SCENES.map((scene) => scene.id);
  const fallbackSceneId = sceneIds[0] ?? "lantern-street";
  next.sceneProgress.currentSceneId = sceneIds.includes(next.sceneProgress.currentSceneId) ? next.sceneProgress.currentSceneId : fallbackSceneId;
  next.sceneProgress.unlockedSceneIds = [...sceneIds];
  next.sceneProgress.completedOrderIds = SCENE_ORDERS.map((order) => order.id);
  for (const order of SCENE_ORDERS) {
    defineOwn(next.sceneProgress.orders, order.id, { bestScore: 100, bestTimeMs: 30000, clears: 1, firstClearAt: now });
  }
  next.sceneProgress.completed = true;
  const inventory: Record<string, InventoryEntry> = { ...next.inventory };
  for (const item of CHEST_ITEMS) {
    defineOwn(inventory, item.id, { itemId: item.id, rarity: item.rarity, count: Math.max(1, inventory[item.id]?.count ?? 0) });
  }
  next.inventory = inventory;
  next.unlockedSetIds = [...SET_IDS];
  if (!next.bonds.includes("shangyuan-lamps")) next.bonds = [...next.bonds, "shangyuan-lamps"];
  // 图鉴样本：五档最高品级各 4 件（品级由普通累积到最高档），剩余 5 件保持未发现；每次覆盖为确定样本。
  const codexTopRarity: ReadonlyArray<readonly [OrderRarity, ReadonlyArray<ArtifactId>]> = [
    ["normal", ["manual-light-hook", "small-bronze-bell", "hand-mirror", "cable-ring"]],
    ["fine", ["light-rack", "bell-clapper", "sickle", "flower-scissors"]],
    ["rare", ["shade-holder", "qing-striker", "rake", "hairpin-ring"]],
    ["epic", ["carry-lantern-ring", "buddhist-lamp-stand", "sluice-hook", "double-happiness-mirror"]],
    ["mythic", ["plowshare", "kettle-hook", "anchor-chain", "anchor-hook"]],
  ];
  const codex: Record<string, CodexProgress> = {};
  const seenArtifactIds: ArtifactId[] = [];
  for (const [topRarity, artifactIds] of codexTopRarity) {
    const topIndex = ORDER_RARITIES.indexOf(topRarity);
    for (const artifactId of artifactIds) {
      const rarities: Partial<Record<OrderRarity, CodexRarityProgress>> = {};
      for (let index = 0; index <= topIndex; index++) {
        defineOwn(rarities as Record<string, CodexRarityProgress>, ORDER_RARITIES[index], { clears: 1, fails: 0, firstClearAt: now });
      }
      defineOwn(codex, artifactId, { clears: topIndex + 1, fails: 0, highestRarity: topRarity, firstClearAt: now, rarities });
      seenArtifactIds.push(artifactId);
    }
  }
  next.codex = codex;
  next.seenArtifactIds = seenArtifactIds;
  // 宝箱样本：订单均 100 分 → 每场景总分 500，三档宝箱都解锁；固定 7 只已打开、8 只未打开。
  // 灯市街 250/350 已开（450 未开）；古寺 250 已开（350/450 未开）；农庄全未开；绣坊全已开；渡口 250 已开（350/450 未开）。
  const chestClaims: Record<string, ChestClaim> = {};
  const sampleClaims: ReadonlyArray<readonly [string, number, string, OrderRarity]> = [
    ["lantern-street", 250, "paddle-rough-stone", "normal"],
    ["lantern-street", 350, "ball-bronze-jade", "fine"],
    ["ancient-temple", 250, "ball-clean-stone", "normal"],
    ["embroidery-workshop", 250, "ball-bronze-jade", "fine"],
    ["embroidery-workshop", 350, "ball-rough-stone", "normal"],
    ["embroidery-workshop", 450, "ball-iron-starfire", "epic"],
    ["ferry-crossing", 250, "paddle-rough-stone", "normal"],
  ];
  for (const [sceneId, threshold, itemId, rarity] of sampleClaims) {
    defineOwn(chestClaims, chestClaimKey(sceneId, threshold), { sceneId, threshold, itemId, rarity, claimedAt: now });
  }
  next.chestClaims = chestClaims;
  next.campaign = { currentOrderIndex: P0_ORDER_IDS.length - 1, clearedOrderIds: [...P0_ORDER_IDS], chapterCompleted: true };
  next.introSeen = true;
  next.tutorialHintsSeen = [...TUTORIAL_HINT_IDS];
  next.pendingSettlement = null;
  return sanitizeSaveData(next);
}
