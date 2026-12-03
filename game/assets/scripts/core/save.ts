export const CURRENT_SAVE_SCHEMA_VERSION = 4;
export const CURRENT_CONTENT_VERSION = "game-design-v0.5";
export const MAX_ROUND_LEDGER_ENTRIES = 200;

export const ORDER_RARITIES = ["normal", "fine", "rare", "epic", "mythic"] as const;
export type OrderRarity = typeof ORDER_RARITIES[number];

export const CODEX_ARTIFACT_IDS = [
  "manual-light-hook",
  "light-rack",
  "shade-holder",
  "plowshare",
  "small-bronze-bell",
] as const;
export type ArtifactId = typeof CODEX_ARTIFACT_IDS[number];

export const SET_IDS = ["shangyuan-lamps", "liujin", "buxi"] as const;
export type SetId = typeof SET_IDS[number];

export const SKIN_IDS = ["default", "ember-pattern", "liquid-gold", "undying-heart"] as const;
export type SkinId = typeof SKIN_IDS[number];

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

export interface CampaignProgress {
  currentOrderIndex: number;
  clearedOrderIds: string[];
  chapterCompleted: boolean;
}

export interface DailyOrderOffer {
  orderId: string;
  rarity: OrderRarity;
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
  records: { bestScore: number; bestTimeMs: number; highestEndless: number };
  settings: { sound: boolean; haptics: boolean };
  roundLedger: Record<string, RoundLedgerEntry>;
  dayNumber: number;
  dailyOffers: DailyOrderOffer[];
  selectedDailyOrder: string | null;
  pendingSettlement: PendingSettlement | null;
  lastCheckoutRoundId: string | null;
  unlockedSetIds: SetId[];
  selectedSkin: SkinId;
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

function resolveArtifactId(value: string): ArtifactId | null {
  if ((CODEX_ARTIFACT_IDS as readonly string[]).includes(value)) return value as ArtifactId;
  const legacy = LEGACY_CODEX_IDS[value];
  if (legacy) return legacy;
  if (value === "light-hook" || value.startsWith("light-hook-")) return "manual-light-hook";
  for (const artifactId of CODEX_ARTIFACT_IDS) {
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

export function createInitialSaveData(contentVersion = CURRENT_CONTENT_VERSION): SaveData {
  return {
    schemaVersion: CURRENT_SAVE_SCHEMA_VERSION,
    contentVersion,
    coins: 0,
    unlockedToolIds: [],
    codex: {},
    bonds: [],
    campaign: { currentOrderIndex: 0, clearedOrderIds: [], chapterCompleted: false },
    records: { bestScore: 0, bestTimeMs: 0, highestEndless: 0 },
    settings: { sound: true, haptics: true },
    roundLedger: {},
    dayNumber: 1,
    dailyOffers: [],
    selectedDailyOrder: null,
    pendingSettlement: null,
    lastCheckoutRoundId: null,
    unlockedSetIds: [],
    selectedSkin: "default",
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
    const existing = isRecord(codex[artifactId]) ? codex[artifactId] : createEmptyCodexProgress();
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
  if (migrated.schemaVersion === CURRENT_SAVE_SCHEMA_VERSION) {
    return migrated as unknown as SaveData;
  }
  return createInitialSaveData();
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
  return {
    bestScore: sanitizeCount(value.bestScore, "records.bestScore", errors),
    bestTimeMs: sanitizeCount(value.bestTimeMs, "records.bestTimeMs", errors),
    highestEndless: sanitizeCount(value.highestEndless, "records.highestEndless", errors),
  };
}

function sanitizeSettings(value: unknown, errors: SaveDiagnostic[]): SaveData["settings"] {
  const fallback = createInitialSaveData().settings;
  if (!isRecord(value)) {
    errors.push({ code: "missing-field", path: "settings", message: "Expected an object; reset to initial settings." });
    return fallback;
  }
  if (typeof value.sound !== "boolean") errors.push({ code: "invalid-value", path: "settings.sound", message: "Expected boolean; reset to true." });
  if (typeof value.haptics !== "boolean") errors.push({ code: "invalid-value", path: "settings.haptics", message: "Expected boolean; reset to true." });
  return {
    sound: typeof value.sound === "boolean" ? value.sound : fallback.sound,
    haptics: typeof value.haptics === "boolean" ? value.haptics : fallback.haptics,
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

function hasClearAtLeast(codex: SaveData["codex"], artifactId: ArtifactId, minimumRarity: OrderRarity): boolean {
  const progress = codex[artifactId];
  if (!progress) return false;
  for (const rarity of ORDER_RARITIES) {
    if (RARITY_RANK[rarity] < RARITY_RANK[minimumRarity]) continue;
    if ((progress.rarities[rarity]?.clears ?? 0) > 0) return true;
  }
  return false;
}

export function getUnlockedSetIds(codex: SaveData["codex"]): SetId[] {
  const unlocked: SetId[] = [];
  if (CODEX_ARTIFACT_IDS.slice(0, 3).every((artifactId) => hasClearAtLeast(codex, artifactId, "normal"))) unlocked.push("shangyuan-lamps");
  if (CODEX_ARTIFACT_IDS.slice(0, 4).every((artifactId) => hasClearAtLeast(codex, artifactId, "rare"))) unlocked.push("liujin");
  if (CODEX_ARTIFACT_IDS.every((artifactId) => hasClearAtLeast(codex, artifactId, "epic"))) unlocked.push("buxi");
  return unlocked;
}

function syncSetRewards(save: SaveData): void {
  const unlocked = new Set<SetId>(save.unlockedSetIds);
  for (const setId of getUnlockedSetIds(save.codex)) unlocked.add(setId);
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
  let lastCheckoutRoundId: string | null = null;
  if (migrated.lastCheckoutRoundId !== undefined && migrated.lastCheckoutRoundId !== null) {
    if (typeof migrated.lastCheckoutRoundId === "string" && migrated.lastCheckoutRoundId.length > 0 && isSafeKey(migrated.lastCheckoutRoundId)) lastCheckoutRoundId = migrated.lastCheckoutRoundId;
    else errors.push({ code: "invalid-value", path: "lastCheckoutRoundId", message: "Invalid round id; reset to null." });
  }
  const data: SaveData = {
    schemaVersion: CURRENT_SAVE_SCHEMA_VERSION,
    contentVersion,
    coins: sanitizeCount(migrated.coins, "coins", errors),
    unlockedToolIds: sanitizeIdList(migrated.unlockedToolIds, "unlockedToolIds", errors),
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
  };
  syncSetRewards(data);
  data.selectedSkin = sanitizeSelectedSkin(migrated.selectedSkin, data.unlockedSetIds, errors);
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

export function selectSkin(save: SaveData, skinId: SkinId): SaveData {
  if (!isSkinId(skinId)) throw new TypeError("selectSkin requires a supported skinId.");
  const next = sanitizeSaveData(save);
  delete next.diagnostics;
  const requiredSet = requiredSetForSkin(skinId);
  if (requiredSet && !next.unlockedSetIds.includes(requiredSet)) throw new TypeError("Selected skin is locked.");
  next.selectedSkin = skinId;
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
