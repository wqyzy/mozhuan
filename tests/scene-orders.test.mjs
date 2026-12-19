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
import { CHEST_ITEMS, CHEST_QUALITY_WEIGHTS_BY_TIER, CHEST_THRESHOLDS, chestQualityWeights, chestTierByThreshold, getChestItem } from "../game/assets/scripts/data/chests.ts";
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
    assert.ok(order.brickCount >= 260 && order.brickCount <= 360);
    assert.ok(order.coreMaxHp >= 10 && order.coreMaxHp <= 32);
    assert.equal(order.layoutIndex, index);
    assert.equal(order.finale, order.sceneOrderIndex === 4);
    assert.ok(["multi-ball", "chain", "precision"].includes(order.buildTag));
  });
  assert.equal(getSceneOrders("ancient-temple")[4].goal.type, "boss");
  // 2026-12-19：旧 B01 场景卡已清理，scene.assetId 不再登记；场景背景改用 v05.bg.scene.*。
  for (const scene of SCENES) assert.equal(V05_RESOURCE_PATHS[scene.assetId], undefined, scene.assetId + " cleaned");
  for (const order of SCENE_ORDERS) {
    assert.ok(order.assetId, order.id);
    assert.ok(V05_RESOURCE_PATHS[order.assetId], order.assetId);
    assert.ok(resolveCodexAssetId(order.rewards.codexId), order.rewards.codexId);
  }
});

test("v7 initial save contains scene, chest and equipment state", () => {
  const save = createInitialSaveData();
  assert.equal(CURRENT_SAVE_SCHEMA_VERSION, 7);
  assert.equal(save.contentVersion, "game-design-v0.6-scene-orders");
  assert.deepEqual(save.sceneProgress, {
    currentSceneId: "lantern-street",
    unlockedSceneIds: ["lantern-street"],
    completedOrderIds: [],
    orders: {},
    completed: false,
    orderRarities: {},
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
  save = claimSceneChest(save, "lantern-street", 250, 0.999, 0.0);
  const itemId = save.chestClaims["lantern-street:250"].itemId;
  save = equipChestItem(save, itemId);
  save = setItemEffectsEnabled(save, false);
  const order = getSceneOrders("ancient-temple")[0];
  save = completeOrder(save, order, 88, "record-equipment");
  const itemSlot = getChestItem(itemId).slot;
  assert.deepEqual(save.records.equipment, {
    ballItemId: itemSlot === "ball" ? itemId : null,
    paddleItemId: itemSlot === "paddle" ? itemId : null,
    itemEffectsEnabled: false,
  });
  const restored = deserialize(serialize(save));
  assert.equal(restored.itemEffectsEnabled, false);
  assert.deepEqual(restored.records.equipment, save.records.equipment);
});

test("scene chest thresholds are claimable once and respect pity", () => {
  let save = completeScene(createInitialSaveData(), "lantern-street", 100);
  assert.equal(getSceneTotalScore(save, "lantern-street"), 500);
  save = claimSceneChest(save, "lantern-street", 250, 0.0, 0.0);
  assert.ok(save.chestClaims["lantern-street:250"]);
  assert.equal(save.fragments, 3);
  const once = serialize(save);
  save = claimSceneChest(save, "lantern-street", 250, 0.0, 0.0);
  assert.equal(serialize(save), once);
  save = { ...save, chestPity: { sinceEpic: 4, sinceMythic: 0 } };
  save = claimSceneChest(save, "lantern-street", 350, 0.0, 0.0);
  assert.equal(save.chestClaims["lantern-street:350"].rarity, "epic");
  save = { ...save, chestPity: { sinceEpic: 0, sinceMythic: 14 } };
  save = claimSceneChest(save, "lantern-street", 450, 0.0, 0.0);
  assert.equal(save.chestClaims["lantern-street:450"].rarity, "mythic");
});

test("duplicate chest items convert to fragments and equipment requires ownership", () => {
  let save = completeScene(createInitialSaveData(), "lantern-street", 100);
  // 2026-12-18：神话池扩充到多件后，先验证“优先给未拥有”，再把神话池填满验证重复转碎片。
  save = claimSceneChest(save, "lantern-street", 250, 0.999, 0.0);
  const first = save.chestClaims["lantern-street:250"].itemId;
  assert.equal(getChestItem(first).rarity, "mythic");
  save = claimSceneChest(save, "lantern-street", 350, 0.999, 0.0);
  const second = save.chestClaims["lantern-street:350"].itemId;
  assert.equal(getChestItem(second).rarity, "mythic");
  assert.notEqual(second, first, "epic/mythic chests prefer unowned items");
  // 拥有全部神话道具后，再开出神话才转碎片（重复神话 30 碎片 + 每箱 3 碎片）。
  const mythicIds = CHEST_ITEMS.filter((item) => item.rarity === "mythic").map((item) => item.id);
  save = {
    ...save,
    inventory: Object.fromEntries(mythicIds.map((id) => [id, { itemId: id, rarity: "mythic", count: 1 }])),
  };
  const before = save.fragments;
  save = claimSceneChest(save, "lantern-street", 450, 0.999, 0.0);
  assert.equal(getChestItem(save.chestClaims["lantern-street:450"].itemId).rarity, "mythic");
  assert.equal(save.fragments, before + 30 + 3);
  save = equipChestItem(save, first);
  assert.equal(getChestItem(first).slot === "ball" ? save.equipment.ballItemId : save.equipment.paddleItemId, first);
  assert.throws(() => equipChestItem(save, "paddle-old-wood"), /not owned/);
  const costSave = { ...save, fragments: 100 };
  const exchanged = exchangeChestItem(costSave, "paddle-old-wood");
  assert.equal(exchanged.fragments, 85);
  assert.equal(exchanged.inventory["paddle-old-wood"].count, 1);
});

test("fifteenth chest guarantees an unowned mythic before turning into fragments", () => {
  // 先把五个场景各做到 500 分并解锁全部场景，再依次开完 15 个宝箱。
  let save = createInitialSaveData();
  for (const scene of SCENES) save = completeScene(save, scene.id, 100);
  assert.equal(save.fragments, 0, "first clears of normal/fine/rare/epic/mythic do not grant replay fragments");
  // 预先只拥有其中一件神话（炉心挡板），第 15 箱保底应必出另一件未拥有神话（不熄余火球）。
  save = {
    ...save,
    inventory: { "paddle-heart": { itemId: "paddle-heart", rarity: "mythic", count: 1 } },
  };
  let opened = 0;
  for (const scene of SCENES) {
    for (const threshold of CHEST_THRESHOLDS) {
      save = claimSceneChest(save, scene.id, threshold, 0.0, 0.0);
      opened += 1;
    }
  }
  assert.equal(opened, 15);
  const mythicClaims = Object.values(save.chestClaims).filter((claim) => claim.rarity === "mythic");
  assert.equal(mythicClaims.length, 1, "15th chest pity produces a mythic");
  assert.equal(mythicClaims[0].threshold, 450, "the 15th chest is the gold chest of the last scene");
  assert.equal(mythicClaims[0].itemId, "ball-undying", "mythic pity picks the unowned mythic");
  assert.equal(save.inventory["ball-undying"].count, 1);
  assert.equal(save.inventory["paddle-heart"].count, 1, "the owned mythic is untouched");
});

test("replaying epic and mythic orders with a high score grants small fragments, epic less than mythic", () => {
  const order = getSceneOrders("lantern-street")[0];
  const base = createInitialSaveData();
  const first = completeSceneOrder(base, { roundId: "replay-1", orderId: order.id, rarity: "epic", score: 95, price: 10, elapsedMs: 60000 });
  assert.equal(first.fragments, 0, "first clear does not grant replay fragments");
  const epicReplay = completeSceneOrder(first, { roundId: "replay-2", orderId: order.id, rarity: "epic", score: 95, price: 10, elapsedMs: 55000 });
  assert.equal(epicReplay.fragments, 2, "epic replay at 90+ grants small fragments");
  const mythicReplay = completeSceneOrder(epicReplay, { roundId: "replay-3", orderId: order.id, rarity: "mythic", score: 95, price: 10, elapsedMs: 50000 });
  assert.equal(mythicReplay.fragments, 2 + 4, "mythic replay grants more fragments than epic");
  const lowScore = completeSceneOrder(mythicReplay, { roundId: "replay-4", orderId: order.id, rarity: "mythic", score: 89, price: 10, elapsedMs: 50000 });
  assert.equal(lowScore.fragments, 6, "below 90 points grants no replay fragments");
  const normalReplay = completeSceneOrder(lowScore, { roundId: "replay-5", orderId: order.id, rarity: "normal", score: 100, price: 10, elapsedMs: 40000 });
  assert.equal(normalReplay.fragments, 6, "normal/fine/rare orders do not grant replay fragments");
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
  assert.equal(migrated.schemaVersion, 7);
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
  // 2026-12-18 用户要求：宝箱分数调整为 250 / 350 / 450。
  assert.deepEqual(CHEST_THRESHOLDS, [250, 350, 450]);
});

test("bronze to gold chests give progressively better skin odds", () => {
  assert.equal(chestTierByThreshold(250), "bronze");
  assert.equal(chestTierByThreshold(350), "silver");
  assert.equal(chestTierByThreshold(450), "gold");
  assert.deepEqual(chestQualityWeights(250), CHEST_QUALITY_WEIGHTS_BY_TIER.bronze);
  assert.deepEqual(chestQualityWeights(350), CHEST_QUALITY_WEIGHTS_BY_TIER.silver);
  assert.deepEqual(chestQualityWeights(450), CHEST_QUALITY_WEIGHTS_BY_TIER.gold);
  const tiers = [CHEST_QUALITY_WEIGHTS_BY_TIER.bronze, CHEST_QUALITY_WEIGHTS_BY_TIER.silver, CHEST_QUALITY_WEIGHTS_BY_TIER.gold];
  for (const weights of tiers) {
    assert.equal(Object.values(weights).reduce((sum, value) => sum + value, 0), 100, "each tier is a full 100-point weight table");
  }
  // 好皮肤（稀有及以上 / 史诗及以上 / 神话）的出率青铜 < 白银 < 黄金。
  for (const rarities of [["rare", "epic", "mythic"], ["epic", "mythic"], ["mythic"]]) {
    const odds = tiers.map((weights) => rarities.reduce((sum, rarity) => sum + weights[rarity], 0));
    assert.ok(odds[0] < odds[1], rarities.join("+") + " silver should beat bronze: " + odds.join(" / "));
    assert.ok(odds[1] < odds[2], rarities.join("+") + " gold should beat silver: " + odds.join(" / "));
  }
  assert.ok(CHEST_QUALITY_WEIGHTS_BY_TIER.bronze.normal > CHEST_QUALITY_WEIGHTS_BY_TIER.gold.normal, "gold drops normal items less often");
});

test("legacy 375/450/500 chest claims migrate to the new thresholds without losing items", () => {
  const legacySave = {
    ...createInitialSaveData(),
    schemaVersion: 6,
    chestClaims: {
      "lantern-street:375": { sceneId: "lantern-street", threshold: 375, itemId: "paddle-old-wood", rarity: "normal", claimedAt: "2026-12-15T00:00:00.000Z" },
      "lantern-street:450": { sceneId: "lantern-street", threshold: 450, itemId: "ball-warm-copper", rarity: "fine", claimedAt: "2026-12-15T00:00:00.000Z" },
      "lantern-street:500": { sceneId: "lantern-street", threshold: 500, itemId: "paddle-heart", rarity: "mythic", claimedAt: "2026-12-15T00:00:00.000Z" },
    },
  };
  const migrated = deserialize(JSON.stringify(legacySave));
  assert.equal(migrated.schemaVersion, 7);
  assert.equal(migrated.chestClaims["lantern-street:250"].itemId, "paddle-old-wood");
  assert.equal(migrated.chestClaims["lantern-street:250"].threshold, 250);
  assert.equal(migrated.chestClaims["lantern-street:350"].itemId, "ball-warm-copper");
  assert.equal(migrated.chestClaims["lantern-street:450"].itemId, "paddle-heart");
  assert.equal(migrated.chestClaims["lantern-street:450"].threshold, 450);
});
