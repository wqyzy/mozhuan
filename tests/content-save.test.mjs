import test from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import {
  CODEX_ARTIFACT_IDS,
  CURRENT_SAVE_SCHEMA_VERSION,
  ORDER_RARITIES,
  applyRoundResult,
  checkout,
  completeSceneOrder,
  createInitialSaveData,
  deserialize,
  getSetProgress,
  getUnlockedSetIds,
  migrateSaveData,
  purchaseTool,
  queueSettlement,
  sanitizeSaveData,
  selectDailyOrder,
  selectSkin,
  serialize,
  setDailyOffers,
} from "../game/assets/scripts/core/save.ts";
import { validateContentCollection } from "../game/assets/scripts/core/content-validation.ts";
import { SCENE_ORDERS } from "../game/assets/scripts/data/scenes.ts";

// Cocos resolves extensionless TS imports; Node ESM needs a test-only hook.
registerHooks({
  resolve(specifier, context, nextResolve) {
    try {
      return nextResolve(specifier, context);
    } catch (error) {
      if (error?.code === "ERR_MODULE_NOT_FOUND" && specifier.startsWith(".") && !specifier.endsWith(".ts")) {
        return nextResolve(specifier + ".ts", context);
      }
      throw error;
    }
  },
});
const { createLocalPlatform } = await import("../game/assets/scripts/services/local-platform.ts");
const { createDouyinPlatform } = await import("../game/assets/scripts/services/douyin-platform.ts");

const quality = (overrides = {}) => ({
  score: 72,
  grade: "fine",
  completion: 1,
  fireLeftRatio: 0.5,
  maxCombo: 12,
  eyeClearRatio: 0.5,
  result: "clear",
  price: 20,
  reasons: [],
  ...overrides,
});

test("corrupt JSON falls back to an initial save with an explainable diagnostic", () => {
  const restored = deserialize("{not-json");
  assert.equal(restored.schemaVersion, CURRENT_SAVE_SCHEMA_VERSION);
  assert.equal(restored.coins, 0);
  assert.deepEqual(restored.roundLedger, {});
  assert.equal(restored.diagnostics.length, 1);
  assert.equal(restored.diagnostics[0].code, "damaged-root");
  assert.match(restored.diagnostics[0].message, /JSON/);
});

test("v1 migration is additive and preserves historical progress", () => {
  const legacy = {
    schemaVersion: 1,
    contentVersion: "furnace-fire-v0.1",
    coins: 37,
    unlockedToolIds: ["split-hammer"],
    codex: { "manual-light-hook": { clears: 2, fails: 1, firstClearAt: "2026-12-01T00:00:00.000Z" } },
    bonds: ["shangyuan-lamps"],
    records: { bestScore: 81, bestTimeMs: 42000, highestEndless: 0 },
    settings: { sound: false, haptics: true },
  };
  const snapshot = structuredClone(legacy);
  const migrated = migrateSaveData(legacy);
  assert.equal(migrated.schemaVersion, CURRENT_SAVE_SCHEMA_VERSION);
  assert.deepEqual(migrated.roundLedger, {});
  assert.deepEqual(migrated.campaign, { currentOrderIndex: 0, clearedOrderIds: [], chapterCompleted: false });
  assert.equal(migrated.codex["manual-light-hook"].rarities.normal.clears, 2);
  assert.equal(migrated.codex["manual-light-hook"].rarities.normal.fails, 1);
  assert.equal(migrated.contentVersion, "game-design-v0.6-scene-orders");
  for (const key of ["coins", "unlockedToolIds", "bonds", "records"]) {
    assert.deepEqual(migrated[key], legacy[key]);
  }
  assert.deepEqual(migrated.settings, { sound: false, haptics: true, reducedEffects: true });
  assert.deepEqual(legacy, snapshot, "migration must not mutate its input");
});

test("future and invalid root schemas restore initial data with diagnostics", () => {
  const future = sanitizeSaveData({ ...createInitialSaveData(), schemaVersion: 999, coins: 100 });
  assert.equal(future.coins, 0);
  assert.equal(future.diagnostics[0].code, "unsupported-schema");
  const damaged = sanitizeSaveData(null);
  assert.equal(damaged.diagnostics[0].code, "damaged-root");
});

test("duplicate roundId is idempotent for coins, codex and ledger", () => {
  const initial = createInitialSaveData();
  const input = { roundId: "round-1", orderId: "manual-light-hook", result: quality() };
  const once = applyRoundResult(initial, input);
  const twice = applyRoundResult(once, input);
  assert.equal(once.coins, 20);
  assert.equal(twice.coins, 20);
  assert.deepEqual(twice.roundLedger, once.roundLedger);
  assert.deepEqual(twice.codex, once.codex);
  assert.equal(twice.codex["manual-light-hook"].clears, 1);
  assert.equal(twice.codex["manual-light-hook"].rarities.normal.clears, 1);
  assert.equal(twice.records.bestScore, 72);
  assert.equal(initial.coins, 0, "applyRoundResult must not mutate its input");
  assert.deepEqual(initial.roundLedger, {});
});

test("different rounds accumulate rewards and failed deliveries still add codex progress", () => {
  let save = createInitialSaveData();
  save = applyRoundResult(save, { roundId: "round-1", orderId: "manual-light-hook", result: quality() });
  save = applyRoundResult(save, {
    roundId: "round-2",
    orderId: "manual-light-hook",
    result: quality({ result: "fail", score: 40, price: 3 }),
  });
  assert.equal(save.coins, 23);
  assert.equal(save.codex["manual-light-hook"].clears, 1);
  assert.equal(save.codex["manual-light-hook"].fails, 1);
  assert.equal(save.roundLedger["round-2"].result, "fail");
});

test("roundLedger retains only the latest 200 entries after 1000 rounds", () => {
  let save = createInitialSaveData();
  for (let round = 1; round <= 1000; round += 1) {
    save = applyRoundResult(save, {
      roundId: "round-" + round,
      orderId: "manual-light-hook",
      result: quality(),
    });
  }

  const retainedRoundIds = Object.keys(save.roundLedger);
  assert.equal(retainedRoundIds.length, 200);
  assert.equal(retainedRoundIds[0], "round-801");
  assert.equal(retainedRoundIds.at(-1), "round-1000");
  assert.equal(save.roundLedger["round-800"], undefined);
  assert.equal(save.roundLedger["round-1000"].orderId, "manual-light-hook");

  const raw = serialize(save);
  const serializedBytes = Buffer.byteLength(raw, "utf8");
  assert.ok(serializedBytes <= 64 * 1024, "1000-round save must stay bounded, got " + serializedBytes + " bytes");
  const reloaded = deserialize(raw);
  assert.equal(Object.keys(reloaded.roundLedger).length, 200);
  assert.equal(reloaded.roundLedger["round-1000"].orderId, "manual-light-hook");
});

test("sanitize caps an oversized roundLedger to the latest 200 entries", () => {
  const roundLedger = Object.fromEntries(Array.from({ length: 250 }, (_, index) => [
    "stored-" + index,
    {
      orderId: "manual-light-hook",
      result: "clear",
      price: 20,
      score: 72,
      appliedAt: "2026-12-01T00:00:00.000Z",
    },
  ]));
  const clean = sanitizeSaveData({ ...createInitialSaveData(), roundLedger });
  const retainedRoundIds = Object.keys(clean.roundLedger);

  assert.equal(retainedRoundIds.length, 200);
  assert.equal(retainedRoundIds[0], "stored-50");
  assert.equal(retainedRoundIds.at(-1), "stored-249");
  assert.equal(clean.roundLedger["stored-49"], undefined);
});

test("round results use codex id and record best elapsed time", () => {
  let save = createInitialSaveData();
  save = applyRoundResult(save, {
    roundId: "round-codex",
    orderId: "manual-light-hook",
    codexId: "denggou",
    elapsedMs: 61234.8,
    result: quality(),
  });
  assert.equal(save.codex["manual-light-hook"].rarities.normal.clears, 1);
  assert.equal(save.codex.denggou, undefined);
  assert.equal(save.records.bestTimeMs, 61234);
});

test("sanitize cleans NaN, negative and malformed values while retaining valid fields", () => {
  const clean = sanitizeSaveData({
    ...createInitialSaveData(),
    coins: Number.NaN,
    unlockedToolIds: ["split-hammer", "split-hammer", "", 7],
    codex: {
      valid: { clears: -2, fails: Number.POSITIVE_INFINITY, firstClearAt: "bad-date" },
      broken: null,
    },
    bonds: ["shangyuan-lamps", "shangyuan-lamps"],
    records: { bestScore: Number.NaN, bestTimeMs: -1, highestEndless: 3.9 },
    settings: { sound: "yes", haptics: false },
    roundLedger: {
      good: { orderId: "o", result: "clear", price: -4, score: Number.NaN, appliedAt: "2026-12-01T00:00:00.000Z" },
      broken: { orderId: "", result: "unknown" },
    },
  });
  assert.equal(clean.coins, 0);
  assert.deepEqual(clean.unlockedToolIds, ["split-hammer"]);
  assert.equal(clean.codex.valid.clears, 0);
  assert.equal(clean.codex.valid.rarities.normal.clears, 0);
  assert.equal(clean.codex.broken.clears, 0);
  assert.deepEqual(clean.codex.broken.rarities, {});
  assert.deepEqual(clean.bonds, ["shangyuan-lamps"]);
  assert.deepEqual(clean.records, {
    bestScore: 0,
    bestTimeMs: 0,
    highestEndless: 3,
    equipment: { ballItemId: null, paddleItemId: null, itemEffectsEnabled: true },
  });
  assert.deepEqual(clean.settings, { sound: true, haptics: false, reducedEffects: true });
  assert.equal(clean.roundLedger.good.price, 0);
  assert.equal(clean.roundLedger.good.score, 0);
  assert.equal(clean.roundLedger.broken, undefined);
  assert.ok(clean.diagnostics.length >= 8);
});

test("serialize omits diagnostics and deserialize restores a clean save", () => {
  const restored = deserialize("broken");
  const raw = serialize(restored);
  assert.equal(Object.hasOwn(JSON.parse(raw), "diagnostics"), false);
  const loaded = deserialize(raw);
  assert.equal(loaded.diagnostics, undefined);
  assert.equal(loaded.schemaVersion, CURRENT_SAVE_SCHEMA_VERSION);
});

test("content validation checks duplicate ids, versions, finite numbers and references", () => {
  const valid = validateContentCollection([
    { id: "hook", version: 1, basePrice: 6, rewards: { codexId: "denggou" }, modifiers: [] },
    { id: "stand", version: "v1", basePrice: 10, rewards: { codexId: "denggou" }, modifiers: ["seeded"] },
  ], {
    collectionName: "orders",
    references: [
      { path: "rewards.codexId", validIds: ["denggou"] },
      { path: "modifiers", validIds: ["seeded"] },
    ],
    minimumByPath: { basePrice: 0 },
  });
  assert.equal(valid.ok, true);
  assert.deepEqual(valid.errors, []);

  const invalid = validateContentCollection([
    { id: "hook", version: 1, basePrice: 6, rewards: { codexId: "denggou" } },
    { id: "hook", basePrice: Number.NaN, rewards: { codexId: "missing" } },
    { id: "bad-number", version: "v1", nested: { value: Number.POSITIVE_INFINITY } },
  ], {
    collectionName: "orders",
    references: [{ path: "rewards.codexId", validIds: ["denggou"] }],
    minimumByPath: { basePrice: 0 },
  });
  assert.equal(invalid.ok, false);
  assert.ok(invalid.issues.some((issue) => issue.code === "duplicate-id"));
  assert.ok(invalid.issues.some((issue) => issue.code === "missing-version"));
  assert.ok(invalid.issues.some((issue) => issue.code === "non-finite-number"));
  assert.ok(invalid.issues.some((issue) => issue.code === "broken-reference"));
  assert.ok(invalid.errors.every((error) => error.startsWith("orders.")));
});

test("content validation supports optional references and rejects negative configured minima", () => {
  const result = validateContentCollection([
    { id: "tool", version: "v1", price: -1 },
    { id: "card", version: "v1", price: 0, bondId: "missing" },
  ], {
    references: [{ path: "bondId", validIds: ["known-bond"], optional: true }],
    minimumByPath: { price: 0 },
  });
  assert.equal(result.ok, false);
  assert.ok(result.issues.some((issue) => issue.path.endsWith("[0].price")));
  assert.ok(result.issues.some((issue) => issue.code === "broken-reference" && issue.path.endsWith("[1].bondId")));
});

test("content validation consumes one-shot iterable reference ids only once", () => {
  function* ids() { yield "known-bond"; }
  const result = validateContentCollection([
    { id: "a", version: "v1", bondId: "known-bond" },
    { id: "b", version: "v1", bondId: "known-bond" },
  ], { references: [{ path: "bondId", validIds: ids() }] });
  assert.equal(result.ok, true);
});

test("local platform uses memory by default and supports save/load/clear", async () => {
  const platform = createLocalPlatform();
  assert.equal(await platform.storage.load(), null);
  await platform.storage.save({ ...createInitialSaveData(), coins: 19 });
  const loaded = await platform.storage.load();
  assert.equal(loaded.coins, 19);
  assert.equal(platform.storage.size, 1);
  await platform.storage.clear();
  assert.equal(await platform.storage.load(), null);
});

test("local platform can inject localStorage and exposes controllable fake services", async () => {
  const values = new Map();
  const localStorage = {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: (key) => values.delete(key),
  };
  const platform = createLocalPlatform({
    localStorage,
    storageKey: "test-save",
    safeArea: { top: 24, bottom: 16 },
    windowInfo: { width: 720, height: 1280, pixelRatio: 2 },
  });
  await platform.storage.save({ ...createInitialSaveData(), coins: 7 });
  assert.equal(values.has("test-save"), true);
  assert.equal((await platform.storage.load()).coins, 7);
  platform.audio.playSfx("brick");
  platform.audio.setBgmEnabled(true);
  platform.audio.setBgmEnabled(false);
  platform.haptics.tap("medium");
  assert.deepEqual(platform.audioState.sfxIds, ["brick"]);
  assert.equal(platform.audioState.bgmPlayCount, 1);
  assert.equal(platform.audioState.bgmStopCount, 1);
  assert.deepEqual(platform.hapticPatterns, ["medium"]);
  assert.deepEqual(platform.safeArea.getInsets(), { left: 0, top: 24, right: 0, bottom: 16 });
  assert.deepEqual(platform.safeArea.getWindowInfo(), { width: 720, height: 1280, pixelRatio: 2 });
});

test("local lifecycle listeners fire and unbind independently", () => {
  const platform = createLocalPlatform();
  let shows = 0;
  let hides = 0;
  const unbindShowA = platform.lifecycle.onShow(() => { shows += 1; });
  const unbindShowB = platform.lifecycle.onShow(() => { shows += 1; });
  const unbindHide = platform.lifecycle.onHide(() => { hides += 1; });
  assert.equal(platform.lifecycle.showListenerCount, 2);
  platform.emitShow();
  platform.emitHide();
  assert.equal(shows, 2);
  assert.equal(hides, 1);
  unbindShowA();
  unbindHide();
  assert.equal(platform.lifecycle.showListenerCount, 1);
  assert.equal(platform.lifecycle.hideListenerCount, 0);
  platform.emitShow();
  platform.emitHide();
  assert.equal(shows, 3);
  assert.equal(hides, 1);
  unbindShowB();
  assert.equal(platform.lifecycle.showListenerCount, 0);
});

test("missing Douyin API safely degrades with explicit storage errors and diagnostics", async () => {
  const platform = createDouyinPlatform({});
  await assert.rejects(platform.storage.load(), /Douyin API is unavailable/);
  await assert.rejects(platform.storage.save(createInitialSaveData()), /Douyin API is unavailable/);
  await assert.rejects(platform.storage.clear(), /Douyin API is unavailable/);
  assert.doesNotThrow(() => platform.audio.playSfx("brick"));
  assert.doesNotThrow(() => platform.haptics.tap("light"));
  const unbind = platform.lifecycle.onShow(() => {});
  assert.equal(typeof unbind, "function");
  unbind();
  assert.deepEqual(platform.safeArea.getInsets(), { left: 0, top: 0, right: 0, bottom: 0 });
  assert.ok(platform.getDiagnostics().some((entry) => entry.operation === "storage.load"));
  assert.ok(platform.getDiagnostics().some((entry) => entry.operation === "audio.playSfx"));
});


const v05DailyOffers = [
  { orderId: "light-hook-normal", rarity: "normal" },
  { orderId: "light-rack-rare-gate", rarity: "rare" },
  { orderId: "small-bronze-bell-epic-boss", rarity: "epic" },
];

const completeV05Round = (save, input) => checkout(queueSettlement(save, input), input.roundId);

test("daily order selection locks and pending settlement survives restart before checkout", () => {
  let save = setDailyOffers(createInitialSaveData(), v05DailyOffers);
  assert.deepEqual(save.seenArtifactIds, ["manual-light-hook", "light-rack", "small-bronze-bell"]);
  save = selectDailyOrder(save, v05DailyOffers[0].orderId);
  assert.equal(save.selectedDailyOrder, v05DailyOffers[0].orderId);
  save = selectDailyOrder(save, v05DailyOffers[1].orderId);
  assert.equal(save.selectedDailyOrder, v05DailyOffers[1].orderId, "selection can change before a round starts");
  save = selectDailyOrder(save, v05DailyOffers[0].orderId);

  save = queueSettlement(save, {
    roundId: "daily-round-1",
    orderId: v05DailyOffers[0].orderId,
    rarity: "normal",
    result: quality({ price: 12 }),
    basePrice: 12,
    coreDefeated: true,
  });
  assert.equal(save.coins, 0, "queueing must not pay before checkout");
  assert.equal(save.pendingSettlement.roundId, "daily-round-1");
  assert.throws(() => selectDailyOrder(save, v05DailyOffers[1].orderId), /settlement is pending|already locked/);

  const restored = deserialize(serialize(save));
  assert.deepEqual(restored.pendingSettlement, save.pendingSettlement);
  assert.equal(restored.selectedDailyOrder, v05DailyOffers[0].orderId);

  const checkedOut = checkout(restored, "daily-round-1");
  assert.equal(checkedOut.coins, 12);
  assert.equal(checkedOut.dayNumber, 2, "checkout advances exactly one day");
  assert.equal(checkedOut.pendingSettlement, null);
  assert.equal(checkedOut.selectedDailyOrder, null);
  assert.deepEqual(checkedOut.dailyOffers, []);
  assert.equal(checkedOut.lastCheckoutRoundId, "daily-round-1");
  assert.equal(checkedOut.codex["manual-light-hook"].rarities.normal.clears, 1);
  assert.equal(checkedOut.codex["manual-light-hook"].highestRarity, "normal");
  assert.ok(checkedOut.codex["manual-light-hook"].firstClearAt);
});

test("checkout is idempotent across repeated clicks and restart", () => {
  const queued = queueSettlement(createInitialSaveData(), {
    roundId: "idempotent-round",
    orderId: "manual-light-hook",
    rarity: "normal",
    result: quality({ price: 20 }),
    basePrice: 20,
    coreDefeated: true,
  });
  const once = checkout(queued, "idempotent-round");
  const restarted = deserialize(serialize(once));
  const twice = checkout(restarted, "idempotent-round");

  assert.equal(twice.coins, once.coins);
  assert.equal(twice.dayNumber, once.dayNumber);
  assert.equal(Object.keys(twice.roundLedger).length, 1);
  assert.deepEqual(twice.codex, once.codex);
  assert.deepEqual(twice.records, once.records);
});

test("failed rounds pay coarse half price and record only scorch progress", () => {
  const checkedOut = completeV05Round(createInitialSaveData(), {
    roundId: "failed-round",
    orderId: "light-rack",
    rarity: "rare",
    result: quality({ result: "fail", grade: "divine", score: 99, price: 32 }),
    basePrice: 32,
    coreDefeated: false,
  });
  const progress = checkedOut.codex["light-rack"];

  assert.equal(checkedOut.coins, 16);
  assert.equal(checkedOut.roundLedger["failed-round"].result, "fail");
  assert.equal(progress.rarities.rare.clears, 0);
  assert.equal(progress.rarities.rare.fails, 1);
  assert.equal(progress.highestRarity, undefined);
  assert.equal(progress.firstClearAt, undefined);
  assert.deepEqual(checkedOut.unlockedSetIds, []);
});

test("a clear result without a defeated core is normalized to failed half-price settlement", () => {
  const queued = queueSettlement(createInitialSaveData(), {
    roundId: "false-clear",
    orderId: "manual-light-hook",
    rarity: "normal",
    result: quality({ price: 20 }),
    basePrice: 20,
    coreDefeated: false,
  });
  assert.equal(queued.pendingSettlement.result, "fail");
  assert.equal(queued.pendingSettlement.grade, "coarse");
  assert.equal(queued.pendingSettlement.price, 10);
  const checkedOut = checkout(queued, "false-clear");
  assert.equal(checkedOut.codex["manual-light-hook"].rarities.normal.clears, 0);
  assert.deepEqual(checkedOut.unlockedSetIds, []);
});

test("codex set rewards use the 2026-12-16 reachable scene-based conditions", () => {
  let save = createInitialSaveData();
  const complete = (order, roundId, score) => {
    save = completeSceneOrder(save, {
      roundId,
      orderId: order.id,
      rarity: order.rarity ?? "normal",
      score,
      price: 10,
      elapsedMs: 60000,
    });
  };
  const lantern = SCENE_ORDERS.filter((order) => order.sceneId === "lantern-street");
  complete(lantern[0], "set-l1", 90);
  assert.deepEqual(save.unlockedSetIds, []);
  for (const [index, order] of lantern.entries()) {
    if (index === 0) continue;
    complete(order, "set-l" + (index + 1), 55);
  }
  assert.ok(save.unlockedSetIds.includes("liujin"), "lantern street five good clears unlock liujin");
  assert.ok(!save.unlockedSetIds.includes("buxi"));

  const scenes = ["ancient-temple", "farmstead", "embroidery-workshop", "ferry-crossing"];
  for (const [sceneIndex, sceneId] of scenes.entries()) {
    const orders = SCENE_ORDERS.filter((order) => order.sceneId === sceneId);
    for (const [index, order] of orders.entries()) {
      complete(order, "set-s" + sceneIndex + "-" + index, index === 0 ? 90 : 60);
    }
  }
  assert.deepEqual(save.unlockedSetIds, ["shangyuan-lamps", "liujin", "buxi"]);
});

test("codex set progress uses the same conditions as set unlock", () => {
  let save = createInitialSaveData();
  const lantern = SCENE_ORDERS.filter((order) => order.sceneId === "lantern-street");
  save = completeSceneOrder(save, {
    roundId: "progress-l1",
    orderId: lantern[0].id,
    rarity: lantern[0].rarity ?? "normal",
    score: 55,
    price: 10,
    elapsedMs: 60000,
  });
  let liujin = getSetProgress(save.codex, save.sceneProgress).find((entry) => entry.id === "liujin");
  assert.equal(liujin.current, 1);
  assert.equal(liujin.target, lantern.length);
  assert.deepEqual(liujin.missingIds, lantern.slice(1).map((order) => order.id));
  assert.ok(!getUnlockedSetIds(save.codex, save.sceneProgress).includes("liujin"));
  for (const [index, order] of lantern.entries()) {
    if (index === 0) continue;
    save = completeSceneOrder(save, {
      roundId: "progress-l" + (index + 1),
      orderId: order.id,
      rarity: order.rarity ?? "normal",
      score: 55,
      price: 10,
      elapsedMs: 60000,
    });
  }
  liujin = getSetProgress(save.codex, save.sceneProgress).find((entry) => entry.id === "liujin");
  assert.equal(liujin.current, liujin.target);
  assert.deepEqual(liujin.missingIds, []);
  assert.ok(getUnlockedSetIds(save.codex, save.sceneProgress).includes("liujin"));
  save = completeSceneOrder(save, {
    roundId: "progress-l-divine",
    orderId: lantern[0].id,
    rarity: lantern[0].rarity ?? "normal",
    score: 90,
    price: 10,
    elapsedMs: 60000,
  });
  let buxi = getSetProgress(save.codex, save.sceneProgress).find((entry) => entry.id === "buxi");
  assert.equal(buxi.current, 1);
  assert.equal(buxi.missingIds.length, buxi.target - 1);
  assert.ok(!getUnlockedSetIds(save.codex, save.sceneProgress).includes("buxi"));
  for (const [sceneIndex, sceneId] of ["ancient-temple", "farmstead", "embroidery-workshop", "ferry-crossing"].entries()) {
    const orders = SCENE_ORDERS.filter((order) => order.sceneId === sceneId);
    for (const [orderIndex, order] of orders.entries()) {
      save = completeSceneOrder(save, {
        roundId: "progress-b" + sceneIndex + "-" + orderIndex,
        orderId: order.id,
        rarity: order.rarity ?? "normal",
        score: orderIndex === 0 ? 90 : 60,
        price: 10,
        elapsedMs: 60000,
      });
    }
  }
  buxi = getSetProgress(save.codex, save.sceneProgress).find((entry) => entry.id === "buxi");
  assert.equal(buxi.current, buxi.target);
  assert.deepEqual(buxi.missingIds, []);
  assert.ok(getUnlockedSetIds(save.codex, save.sceneProgress).includes("buxi"));
});

test("skin selection is locked by set rewards and changes presentation only", () => {
  assert.throws(() => selectSkin(createInitialSaveData(), "ember-pattern"), /locked/);
  let save = createInitialSaveData();
  for (const [index, artifactId] of CODEX_ARTIFACT_IDS.slice(0, 3).entries()) {
    save = completeV05Round(save, {
      roundId: "skin-unlock-" + index,
      orderId: artifactId,
      artifactId,
      rarity: "normal",
      result: quality({ price: 20 }),
      basePrice: 20,
      coreDefeated: true,
    });
  }
  const before = structuredClone(save);
  const selected = selectSkin(save, "ember-pattern");
  assert.equal(selected.selectedSkin, "ember-pattern");
  for (const key of ["coins", "unlockedToolIds", "codex", "bonds", "campaign", "records", "settings", "roundLedger", "dayNumber", "dailyOffers", "pendingSettlement", "unlockedSetIds"]) {
    assert.deepEqual(selected[key], before[key], key + " must remain unchanged by skin selection");
  }
  assert.equal(selectSkin(selected, "default").selectedSkin, "default");
});

test("sanitize validates v0.5 daily, pending settlement and skin fields", () => {
  const clean = sanitizeSaveData({
    ...createInitialSaveData(),
    dayNumber: -2,
    dailyOffers: [{ orderId: "manual-light-hook-normal-wall", rarity: "unknown" }],
    selectedDailyOrder: "missing",
    pendingSettlement: { roundId: "broken" },
    lastCheckoutRoundId: "__proto__",
    unlockedSetIds: ["unknown-set"],
    selectedSkin: "liquid-gold",
    seenArtifactIds: ["unknown-artifact"],
    introSeen: "yes",
  });
  assert.equal(clean.dayNumber, 1);
  assert.deepEqual(clean.dailyOffers, []);
  assert.equal(clean.selectedDailyOrder, null);
  assert.equal(clean.pendingSettlement, null);
  assert.equal(clean.lastCheckoutRoundId, null);
  assert.deepEqual(clean.unlockedSetIds, []);
  assert.equal(clean.selectedSkin, "default");
  assert.deepEqual(clean.seenArtifactIds, []);
  assert.equal(clean.introSeen, false);
  assert.ok(clean.diagnostics.some((entry) => entry.path === "dayNumber"));
  assert.ok(clean.diagnostics.some((entry) => entry.path === "pendingSettlement"));
  assert.ok(clean.diagnostics.some((entry) => entry.path === "selectedSkin"));
});

const p0OrderIds = ["manual-light-hook", "light-rack", "shade-holder", "plowshare", "small-bronze-bell"];

test("v2 to v4 migration is additive, preserves old fields and does not mutate input", () => {
  const legacy = {
    ...createInitialSaveData(),
    schemaVersion: 2,
    coins: 88,
    unlockedToolIds: ["split-hammer"],
    codex: { denggou: { clears: 2, fails: 1 } },
    bonds: ["existing-bond"],
    roundLedger: { old: { orderId: "manual-light-hook", result: "clear", price: 6, score: 70, appliedAt: "2026-12-01T00:00:00.000Z" } },
  };
  delete legacy.campaign;
  const snapshot = structuredClone(legacy);
  const migrated = migrateSaveData(legacy);
  assert.equal(migrated.schemaVersion, CURRENT_SAVE_SCHEMA_VERSION);
  assert.deepEqual(migrated.campaign, { currentOrderIndex: 0, clearedOrderIds: [], chapterCompleted: false });
  assert.equal(migrated.codex["manual-light-hook"].rarities.normal.clears, 2);
  assert.equal(migrated.codex["manual-light-hook"].rarities.normal.fails, 1);
  for (const key of ["contentVersion", "coins", "unlockedToolIds", "bonds", "records", "settings", "roundLedger"]) {
    assert.deepEqual(migrated[key], legacy[key]);
  }
  assert.deepEqual(legacy, snapshot);
});

test("initial and deserialized saves always contain campaign, codex discovery and onboarding fields", () => {
  assert.equal(CURRENT_SAVE_SCHEMA_VERSION, 7);
  assert.equal(CODEX_ARTIFACT_IDS.length * ORDER_RARITIES.length, 25);
  const initial = createInitialSaveData();
  assert.deepEqual(initial.campaign, { currentOrderIndex: 0, clearedOrderIds: [], chapterCompleted: false });
  assert.equal(initial.dayNumber, 1);
  assert.deepEqual(initial.dailyOffers, []);
  assert.equal(initial.selectedDailyOrder, null);
  assert.equal(initial.pendingSettlement, null);
  assert.equal(initial.lastCheckoutRoundId, null);
  assert.deepEqual(initial.unlockedSetIds, []);
  assert.equal(initial.selectedSkin, "default");
  assert.deepEqual(initial.seenArtifactIds, []);
  assert.equal(initial.introSeen, false);
  const loaded = deserialize(JSON.stringify({ ...createInitialSaveData(), schemaVersion: 2 }));
  assert.deepEqual(loaded.campaign, { currentOrderIndex: 0, clearedOrderIds: [], chapterCompleted: false });
  assert.equal(loaded.dayNumber, 1);
});

test("sanitize cleans campaign index, ids and boolean with diagnostics", () => {
  const clean = sanitizeSaveData({
    ...createInitialSaveData(),
    campaign: {
      currentOrderIndex: -3,
      clearedOrderIds: ["manual-light-hook", "manual-light-hook", "", 4, "__proto__"],
      chapterCompleted: "yes",
    },
  });
  assert.deepEqual(clean.campaign, { currentOrderIndex: 0, clearedOrderIds: ["manual-light-hook"], chapterCompleted: false });
  assert.ok(clean.diagnostics.some((entry) => entry.path === "campaign.currentOrderIndex"));
  assert.ok(clean.diagnostics.some((entry) => entry.path === "campaign.clearedOrderIds[1]"));
  assert.ok(clean.diagnostics.some((entry) => entry.path === "campaign.chapterCompleted"));
  const valid = sanitizeSaveData({ ...createInitialSaveData(), campaign: { currentOrderIndex: 2.9, clearedOrderIds: [], chapterCompleted: true } });
  assert.deepEqual(valid.campaign, { currentOrderIndex: 2, clearedOrderIds: [], chapterCompleted: true });
  assert.equal(valid.diagnostics, undefined);
  assert.deepEqual(sanitizeSaveData({ ...createInitialSaveData(), campaign: null }).campaign, createInitialSaveData().campaign);
});

test("campaign advances only on clear with advanceCampaign and never moves backwards", () => {
  const initial = createInitialSaveData();
  const failed = applyRoundResult(initial, { roundId: "r1", orderId: "manual-light-hook", orderIndex: 0, advanceCampaign: true, result: quality({ result: "fail" }) });
  assert.deepEqual(failed.campaign, initial.campaign);
  const clearWithoutAdvance = applyRoundResult(initial, { roundId: "r2", orderId: "manual-light-hook", orderIndex: 0, result: quality() });
  assert.deepEqual(clearWithoutAdvance.campaign, initial.campaign);
  let save = applyRoundResult(initial, { roundId: "r3", orderId: "manual-light-hook", orderIndex: 0, advanceCampaign: true, result: quality() });
  assert.deepEqual(save.campaign, { currentOrderIndex: 1, clearedOrderIds: ["manual-light-hook"], chapterCompleted: false });
  save = applyRoundResult(save, { roundId: "r4", orderId: "light-rack", orderIndex: 1, advanceCampaign: true, result: quality() });
  save = applyRoundResult(save, { roundId: "r5", orderId: "manual-light-hook", orderIndex: 0, advanceCampaign: true, result: quality() });
  assert.deepEqual(save.campaign, { currentOrderIndex: 2, clearedOrderIds: ["manual-light-hook", "light-rack"], chapterCompleted: false });
  assert.deepEqual(initial.campaign, { currentOrderIndex: 0, clearedOrderIds: [], chapterCompleted: false });
});

test("campaign supports omitted orderIndex without inventing progress", () => {
  const save = applyRoundResult(createInitialSaveData(), { roundId: "r1", orderId: "manual-light-hook", advanceCampaign: true, result: quality() });
  assert.deepEqual(save.campaign, { currentOrderIndex: 0, clearedOrderIds: ["manual-light-hook"], chapterCompleted: false });
});

test("all five P0 clears complete the chapter exactly once", () => {
  let save = createInitialSaveData();
  p0OrderIds.forEach((orderId, orderIndex) => {
    save = applyRoundResult(save, { roundId: "p0-" + orderIndex, orderId, orderIndex, advanceCampaign: true, result: quality() });
    assert.equal(save.campaign.chapterCompleted, orderIndex === p0OrderIds.length - 1);
  });
  assert.deepEqual(save.campaign, { currentOrderIndex: 5, clearedOrderIds: p0OrderIds, chapterCompleted: true });
  const completed = applyRoundResult(save, { roundId: "extra", orderId: "extra-order", orderIndex: 5, advanceCampaign: true, result: quality() });
  assert.equal(completed.campaign.chapterCompleted, true);
  assert.equal(completed.campaign.currentOrderIndex, 6);
});

test("three cleared lamp codex entries automatically unlock shangyuan-lamps once", () => {
  let save = createInitialSaveData();
  for (const [index, codexId] of ["denggou", "dengjia", "dengzhaotuo"].entries()) {
    save = applyRoundResult(save, { roundId: "lamp-" + index, orderId: p0OrderIds[index], codexId, result: quality() });
    assert.equal(save.bonds.includes("shangyuan-lamps"), index === 2);
  }
  const repeated = applyRoundResult(save, { roundId: "lamp-again", orderId: "manual-light-hook", codexId: "denggou", result: quality() });
  assert.deepEqual(repeated.bonds, ["shangyuan-lamps"]);
});

test("fails alone do not unlock the lamp bond", () => {
  let save = createInitialSaveData();
  for (const [index, codexId] of ["denggou", "dengjia", "dengzhaotuo"].entries()) {
    save = applyRoundResult(save, { roundId: "fail-" + index, orderId: p0OrderIds[index], codexId, result: quality({ result: "fail" }) });
  }
  assert.deepEqual(save.bonds, []);
});

test("purchaseTool deducts coins and unlocks one tool without mutating input", () => {
  const initial = { ...createInitialSaveData(), coins: 60 };
  const purchased = purchaseTool(initial, "split-hammer", 60);
  assert.equal(purchased.coins, 0);
  assert.deepEqual(purchased.unlockedToolIds, ["split-hammer"]);
  assert.equal(initial.coins, 60);
  assert.deepEqual(initial.unlockedToolIds, []);
  const free = purchaseTool(initial, "official-mold", 0);
  assert.equal(free.coins, 60);
  assert.deepEqual(free.unlockedToolIds, ["official-mold"]);
});

test("purchaseTool repeat purchase and insufficient coins return cleaned save unchanged economically", () => {
  const owned = { ...createInitialSaveData(), coins: 100, unlockedToolIds: ["split-hammer", "split-hammer"] };
  const repeated = purchaseTool(owned, "split-hammer", 60);
  assert.equal(repeated.coins, 100);
  assert.deepEqual(repeated.unlockedToolIds, ["split-hammer"]);
  const poor = { ...createInitialSaveData(), coins: 59 };
  const declined = purchaseTool(poor, "split-hammer", 60);
  assert.equal(declined.coins, 59);
  assert.deepEqual(declined.unlockedToolIds, []);
  assert.equal(poor.diagnostics, undefined);
});

test("purchaseTool rejects invalid ids and prices with explicit TypeError", () => {
  for (const toolId of ["", "__proto__", null, 7]) {
    assert.throws(() => purchaseTool(createInitialSaveData(), toolId, 1), { name: "TypeError", message: /toolId/ });
  }
  for (const price of [-1, 1.5, Number.NaN, Number.POSITIVE_INFINITY, "60", null]) {
    assert.throws(() => purchaseTool(createInitialSaveData(), "split-hammer", price), { name: "TypeError", message: /price/ });
  }
});


test("Douyin adapter writes and reads storage and unbinds lifecycle listeners", async () => {
  const values = new Map();
  const showListeners = new Set();
  const hideListeners = new Set();
  const vibrations = [];
  const tones = [];
  const tt = {
    getStorageSync: (key) => values.get(key) ?? "",
    setStorageSync: (key, value) => values.set(key, value),
    removeStorageSync: (key) => values.delete(key),
    onShow: (callback) => { showListeners.add(callback); return () => showListeners.delete(callback); },
    onHide: (callback) => { hideListeners.add(callback); return () => hideListeners.delete(callback); },
    vibrateShort: (options) => vibrations.push(options.type),
    createWebAudioContext: () => ({
      destination: {},
      currentTime: 0,
      createOscillator: () => ({
        frequency: { setValueAtTime: (value) => tones.push(value) },
        connect() {},
        start() {},
        stop() {},
      }),
      createGain: () => ({
        gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} },
        connect() {},
      }),
    }),
    getWindowInfo: () => ({ windowWidth: 720, windowHeight: 1280, pixelRatio: 3, safeArea: { left: 0, top: 40, right: 12, bottom: 20 } }),
  };
  const platform = createDouyinPlatform({ tt });
  await platform.storage.save({ ...createInitialSaveData(), coins: 11 });
  assert.equal((await platform.storage.load()).coins, 11);
  await platform.storage.clear();
  assert.equal(await platform.storage.load(), null);

  let shows = 0;
  let hides = 0;
  const unbindShow = platform.lifecycle.onShow(() => { shows += 1; });
  const unbindHide = platform.lifecycle.onHide(() => { hides += 1; });
  for (const callback of showListeners) callback();
  for (const callback of hideListeners) callback();
  assert.equal(shows, 1);
  assert.equal(hides, 1);
  unbindShow();
  unbindHide();
  assert.equal(showListeners.size, 0);
  assert.equal(hideListeners.size, 0);

  platform.audio.playSfx("brick-break");
  platform.audio.setBgmEnabled(true);
  platform.audio.setBgmEnabled(false);
  platform.haptics.tap("medium");
  assert.deepEqual(tones, [520]);
  assert.deepEqual(vibrations, ["medium"]);
  // Douyin safeArea.right/bottom are screen coordinates, not inset lengths.
  assert.deepEqual(platform.safeArea.getInsets(), { left: 0, top: 40, right: 708, bottom: 1260 });
  assert.deepEqual(platform.safeArea.getWindowInfo(), { width: 720, height: 1280, pixelRatio: 3 });
  assert.deepEqual(platform.getDiagnostics(), []);
});

test("Douyin collision sfx use a bounded two-voice pool and seek instead of stop-play churn", () => {
  const contexts = [];
  const tt = {
    createInnerAudioContext: () => {
      const context = {
        src: "",
        loop: false,
        autoplay: false,
        volume: 1,
        playCalls: 0,
        stopCalls: 0,
        seekCalls: [],
        play() { this.playCalls += 1; },
        stop() { this.stopCalls += 1; },
        seek(position) { this.seekCalls.push(position); },
        destroy() {},
        onError() {},
      };
      contexts.push(context);
      return context;
    },
  };
  const platform = createDouyinPlatform({ tt });
  platform.audio.playSfx("paddle-hit");
  platform.audio.playSfx("brick-hit");
  assert.equal(contexts.length, 2);
  assert.deepEqual(contexts.map((context) => context.seekCalls), [[0], [0]]);
  assert.deepEqual(contexts.map((context) => context.playCalls), [1, 1]);
  assert.deepEqual(contexts.map((context) => context.stopCalls), [0, 0]);
  platform.audio.setBgmEnabled(false);
  assert.deepEqual(contexts.map((context) => context.stopCalls), [1, 1]);
});
