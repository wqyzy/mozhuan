export const CURRENT_SAVE_SCHEMA_VERSION = 3;
export const CURRENT_CONTENT_VERSION = "furnace-fire-v0.1";
export const MAX_ROUND_LEDGER_ENTRIES = 200;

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

export interface CodexProgress {
  clears: number;
  fails: number;
  firstClearAt?: string;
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
  /** Load-time diagnostics only; serialize() deliberately omits them. */
  diagnostics?: SaveDiagnostic[];
}

export interface RoundResultLike {
  result: "clear" | "fail";
  price: number;
  score: number;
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

type UnknownRecord = Record<string, unknown>;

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

/**
 * Additive migrations only. Legacy payloads keep existing fields and gain
 * roundLedger (v2) and campaign progress (v3). Inputs are never mutated.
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
  for (const id of Object.keys(value)) {
    if (!isSafeKey(id)) {
      errors.push({ code: "invalid-value", path: "codex." + id, message: "Unsafe codex id removed." });
      continue;
    }
    const raw = value[id];
    if (!isRecord(raw)) {
      errors.push({ code: "invalid-value", path: "codex." + id, message: "Expected codex progress; entry reset." });
      defineOwn(codex, id, { clears: 0, fails: 0 });
      continue;
    }
    const progress: CodexProgress = {
      clears: sanitizeCount(raw.clears, "codex." + id + ".clears", errors),
      fails: sanitizeCount(raw.fails, "codex." + id + ".fails", errors),
    };
    if (raw.firstClearAt !== undefined) {
      if (isIsoDate(raw.firstClearAt)) progress.firstClearAt = raw.firstClearAt;
      else errors.push({ code: "invalid-value", path: "codex." + id + ".firstClearAt", message: "Invalid timestamp removed." });
    }
    defineOwn(codex, id, progress);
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
  };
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

/** Pure settlement: input is never mutated and an applied roundId is a no-op. */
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
  const next = sanitizeSaveData(save);
  delete next.diagnostics;
  if (Object.prototype.hasOwnProperty.call(next.roundLedger, input.roundId)) return next;
  const price = Math.min(Math.floor(input.result.price), Number.MAX_SAFE_INTEGER);
  const score = Math.min(Math.floor(input.result.score), Number.MAX_SAFE_INTEGER);
  next.coins = Math.min(next.coins + price, Number.MAX_SAFE_INTEGER);
  defineOwn(next.roundLedger, input.roundId, {
    orderId: input.orderId,
    result: input.result.result,
    price,
    score,
    appliedAt: new Date().toISOString(),
  });
  trimRoundLedger(next.roundLedger);
  const codexId = typeof input.codexId === "string" && input.codexId.length > 0 && isSafeKey(input.codexId)
    ? input.codexId
    : input.orderId;
  const progress = Object.prototype.hasOwnProperty.call(next.codex, codexId)
    ? next.codex[codexId]
    : { clears: 0, fails: 0 };
  const updated: CodexProgress = {
    clears: progress.clears + (input.result.result === "clear" ? 1 : 0),
    fails: progress.fails + (input.result.result === "fail" ? 1 : 0),
  };
  if (input.result.result === "clear" && !progress.firstClearAt) updated.firstClearAt = new Date().toISOString();
  else if (progress.firstClearAt) updated.firstClearAt = progress.firstClearAt;
  defineOwn(next.codex, codexId, updated);

  if (input.result.result === "clear" && input.advanceCampaign === true) {
    if (!next.campaign.clearedOrderIds.includes(input.orderId)) {
      next.campaign.clearedOrderIds.push(input.orderId);
    }
    if (input.orderIndex !== undefined) {
      next.campaign.currentOrderIndex = Math.max(next.campaign.currentOrderIndex, input.orderIndex + 1);
    }
    next.campaign.chapterCompleted = next.campaign.chapterCompleted
      || P0_ORDER_IDS.every((orderId) => next.campaign.clearedOrderIds.includes(orderId));
  }

  if (!next.bonds.includes("shangyuan-lamps")
    && ["denggou", "dengjia", "dengzhaotuo"].every((id) => (next.codex[id]?.clears ?? 0) > 0)) {
    next.bonds.push("shangyuan-lamps");
  }

  next.records.bestScore = Math.max(next.records.bestScore, score);
  if (typeof input.elapsedMs === "number" && Number.isFinite(input.elapsedMs) && input.elapsedMs > 0) {
    const elapsed = Math.floor(input.elapsedMs);
    if (next.records.bestTimeMs === 0 || elapsed < next.records.bestTimeMs) next.records.bestTimeMs = elapsed;
  }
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
