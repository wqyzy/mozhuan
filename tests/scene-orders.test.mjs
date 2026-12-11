import test from "node:test";
import assert from "node:assert/strict";
import {
  CURRENT_SAVE_SCHEMA_VERSION,
  TUTORIAL_HINT_IDS,
  claimSceneChest,
  completeSceneOrder,
  createInitialSaveData,
  equipChestItem,
  exchangeChestItem,
  getSceneTotalScore,
  isSceneOrderUnlocked,
  isSceneUnlocked,
  markTutorialHint,
  sanitizeSaveData,
  serialize,
  deserialize,
  setItemEffectsEnabled,
} from "../game/assets/scripts/core/save.ts";
import { SCENES, SCENE_ORDERS, getSceneOrders } from "../game/assets/scripts/data/scenes.ts";
import { CHEST_THRESHOLDS, getChestItem } from "../game/assets/scripts/data/chests.ts";
import { V05_RESOURCE_PATHS, resolveCodexAssetId } from "../game/assets/scripts/data/asset-manifest.ts";

function completeOrder(save, order, score, roundId, elapsedMs = 60000) {
  return completeSceneOrder(save, {
    roundId,
    orderId: order.id,
    rarity: order.rarity ?? "normal",
    score,
    price: 10,
    elapsedMs,
    appliedAt: "2026-12-08T00:00:00.000Z",
  });
}

function completeScene(save, sceneId, score = 100) {
  let next = save;
  const orders = getSceneOrders(sceneId);
  orders.forEach((order, index) => {
    next = completeOrder(next, order, score, `round-${sceneId}-${index}`);
  });
  return next;
}

test("scene content has five scenes and twenty-five deterministic orders", () => {
  assert.equal(SCENES.length, 5);
  assert.equal(SCENE_ORDERS.length, 25);
  assert.equal(new Set(SCENE_ORDERS.map((order) => order.id)).size, 25);
  assert.deepEqual(SCENES.map((scene) => scene.orderIds.length), [5, 5, 5, 5, 5]);
  SCENE_ORDERS.forEach((order, index) => {
    assert.equal(order.globalIndex, index + 1);
    assert.ok(order.brickCount >= 260 && order.brickCount <= 420);
    assert.ok(order.coreMaxHp >= 20 && order.coreMaxHp <= 42);
    assert.equal(order.finale, order.sceneOrderIndex === 4);
    assert.ok(["multi-ball", "chain", "precision"].includes(order.buildTag));
  });
  assert.equal(getSceneOrders("ancient-temple")[4].goal.type, "boss");
  for (const scene of SCENES) assert.ok(V05_RESOURCE_PATHS[scene.assetId], scene.assetId);
  for (const order of SCENE_ORDERS) {
    assert.ok(order.assetId, order.id);
    assert.ok(V05_RESOURCE_PATHS[order.assetId], order.assetId);
    assert.ok(resolveCodexAssetId(order.rewards.codexId), order.rewards.codexId);
  }
});

test("v6 initial save contains scene, chest and equipment state", () => {
  const save = createInitialSaveData();
  assert.equal(CURRENT_SAVE_SCHEMA_VERSION, 6);
  assert.equal(save.contentVersion, "game-design-v0.6-scene-orders");
  assert.deepEqual(save.sceneProgress, {
    currentSceneId: "lantern-street",
    unlockedSceneIds: ["lantern-street"],
    completedOrderIds: [],
    orders: {},
    completed: false,
  });
  assert.deepEqual(save.chestPity, { sinceEpic: 0, sinceMythic: 0 });
  assert.deepEqual(save.equipment, { ballItemId: null, paddleItemId: null });
  assert.deepEqual(save.tutorialHintsSeen, []);
  assert.equal(save.itemEffectsEnabled, true);
  assert.deepEqual(save.records.equipment, { ballItemId: null, paddleItemId: null, itemEffectsEnabled: true });
  assert.equal(save.fragments, 0);
  assert.equal(save.settings.reducedEffects, true);
  const loaded = deserialize(serialize(save));
  assert.deepEqual(loaded.sceneProgress, save.sceneProgress);
});

test("tutorial hints are idempotent and sanitized to the supported set", () => {
  let save = markTutorialHint(createInitialSaveData(), "drag");
  save = markTutorialHint(save, "drag");
  assert.deepEqual(save.tutorialHintsSeen, ["drag"]);
  const restored = deserialize(serialize(save));
  assert.deepEqual(restored.tutorialHintsSeen, ["drag"]);
  const cleaned = sanitizeSaveData({ ...restored, tutorialHintsSeen: ["drag", "unknown", "drag", 7] });
  assert.deepEqual(cleaned.tutorialHintsSeen, ["drag"]);
  assert.equal(TUTORIAL_HINT_IDS.length, 7);
});

test("scene orders unlock sequentially and completed scenes unlock the next scene", () => {
  const firstScene = getSceneOrders("lantern-street");
  let save = createInitialSaveData();
  assert.equal(isSceneUnlocked(save, "lantern-street"), true);
  assert.equal(isSceneUnlocked(save, "ancient-temple"), false);
  assert.equal(isSceneOrderUnlocked(save, firstScene[0].id), true);
  assert.equal(isSceneOrderUnlocked(save, firstScene[1].id), false);
  save = completeOrder(save, firstScene[0], 82, "r1");
  assert.equal(isSceneOrderUnlocked(save, firstScene[1].id), true);
  assert.equal(getSceneTotalScore(save, "lantern-street"), 82);
  save = completeOrder(save, firstScene[0], 91, "r2");
  assert.equal(getSceneTotalScore(save, "lantern-street"), 91);
  save = completeOrder(save, firstScene[0], 70, "r3");
  assert.equal(getSceneTotalScore(save, "lantern-street"), 91);
  for (let index = 1; index < firstScene.length; index++) {
    save = completeOrder(save, firstScene[index], 90, `r-${index + 1}`);
  }
  assert.equal(isSceneUnlocked(save, "ancient-temple"), true);
  assert.equal(save.sceneProgress.currentSceneId, "ancient-temple");
  assert.equal(save.sceneProgress.completedOrderIds.length, 5);
});

test("replays only replace best time for a higher or equal score", () => {
  const order = getSceneOrders("lantern-street")[0];
  let save = completeOrder(createInitialSaveData(), order, 90, "best-90", 50000);
  save = completeOrder(save, order, 80, "lower-80", 30000);
  assert.equal(save.sceneProgress.orders[order.id].bestScore, 90);
  assert.equal(save.sceneProgress.orders[order.id].bestTimeMs, 50000);
  save = completeOrder(save, order, 90, "same-90", 45000);
  assert.equal(save.sceneProgress.orders[order.id].bestScore, 90);
  assert.equal(save.sceneProgress.orders[order.id].bestTimeMs, 45000);
  save = completeOrder(save, order, 95, "higher-95", 60000);
  assert.equal(save.sceneProgress.orders[order.id].bestScore, 95);
  assert.equal(save.sceneProgress.orders[order.id].bestTimeMs, 60000);
});

test("practice toggle and record equipment marker persist", () => {
  let save = completeScene(createInitialSaveData(), "lantern-street", 100);
  save = claimSceneChest(save, "lantern-street", 375, 0.999, 0.0);
  const itemId = save.chestClaims["lantern-street:375"].itemId;
  save = equipChestItem(save, itemId);
  save = setItemEffectsEnabled(save, false);
  const order = getSceneOrders("ancient-temple")[0];
  save = completeOrder(save, order, 88, "record-equipment");
  assert.deepEqual(save.records.equipment, {
    ballItemId: itemId,
    paddleItemId: null,
    itemEffectsEnabled: false,
  });
  const restored = deserialize(serialize(save));
  assert.equal(restored.itemEffectsEnabled, false);
  assert.deepEqual(restored.records.equipment, save.records.equipment);
});

test("scene chest thresholds are claimable once and respect pity", () => {
  let save = completeScene(createInitialSaveData(), "lantern-street", 100);
  assert.equal(getSceneTotalScore(save, "lantern-street"), 500);
  save = claimSceneChest(save, "lantern-street", 375, 0.0, 0.0);
  assert.ok(save.chestClaims["lantern-street:375"]);
  assert.equal(save.fragments, 3);
  const once = serialize(save);
  save = claimSceneChest(save, "lantern-street", 375, 0.0, 0.0);
  assert.equal(serialize(save), once);
  save = { ...save, chestPity: { sinceEpic: 4, sinceMythic: 0 } };
  save = claimSceneChest(save, "lantern-street", 450, 0.0, 0.0);
  assert.equal(save.chestClaims["lantern-street:450"].rarity, "epic");
  save = { ...save, chestPity: { sinceEpic: 0, sinceMythic: 14 } };
  save = claimSceneChest(save, "lantern-street", 500, 0.0, 0.0);
  assert.equal(save.chestClaims["lantern-street:500"].rarity, "mythic");
});

test("duplicate chest items convert to fragments and equipment requires ownership", () => {
  let save = completeScene(createInitialSaveData(), "lantern-street", 100);
  save = claimSceneChest(save, "lantern-street", 375, 0.999, 0.0);
  const first = save.chestClaims["lantern-street:375"].itemId;
  assert.equal(getChestItem(first).rarity, "mythic");
  const before = save.fragments;
  save = claimSceneChest(save, "lantern-street", 450, 0.999, 0.0);
  assert.equal(save.fragments, before + 30 + 3);
  save = equipChestItem(save, first);
  assert.equal(save.equipment.ballItemId, first);
  assert.throws(() => equipChestItem(save, "paddle-old-wood"), /not owned/);
  const costSave = { ...save, fragments: 100 };
  const exchanged = exchangeChestItem(costSave, "paddle-old-wood");
  assert.equal(exchanged.fragments, 85);
  assert.equal(exchanged.inventory["paddle-old-wood"].count, 1);
});

test("v5 migration preserves assets and settles a pending legacy delivery once", () => {
  const legacy = {
    schemaVersion: 5,
    contentVersion: "game-design-v0.5",
    coins: 40,
    unlockedToolIds: ["split-hammer"],
    codex: {},
    bonds: [],
    campaign: { currentOrderIndex: 0, clearedOrderIds: [], chapterCompleted: false },
    records: { bestScore: 0, bestTimeMs: 0, highestEndless: 0 },
    settings: { sound: true, haptics: true },
    roundLedger: {},
    dayNumber: 3,
    dailyOffers: [],
    selectedDailyOrder: null,
    pendingSettlement: {
      roundId: "legacy-round",
      orderId: "manual-light-hook",
      artifactId: "manual-light-hook",
      rarity: "normal",
      result: "clear",
      grade: "fine",
      price: 20,
      score: 72,
      coreDefeated: true,
      appliedAt: "2026-12-07T00:00:00.000Z",
    },
    lastCheckoutRoundId: null,
    unlockedSetIds: [],
    selectedSkin: "default",
    seenArtifactIds: [],
    introSeen: true,
  };
  const migrated = sanitizeSaveData(legacy);
  assert.equal(migrated.schemaVersion, 6);
  assert.equal(migrated.coins, 60);
  assert.equal(migrated.pendingSettlement, null);
  assert.equal(migrated.lastCheckoutRoundId, "legacy-round");
  assert.equal(migrated.codex["manual-light-hook"].clears, 1);
  assert.deepEqual(migrated.unlockedToolIds, ["split-hammer"]);
  assert.equal(migrated.sceneProgress.currentSceneId, "lantern-street");
  const again = sanitizeSaveData(migrated);
  assert.equal(again.coins, 60);
});

test("all configured chest thresholds are exported", () => {
  assert.deepEqual(CHEST_THRESHOLDS, [375, 450, 500]);
});
