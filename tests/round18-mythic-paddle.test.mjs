import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

import {
  createInitialSaveData,
  deserialize,
  equipChestItem,
  isPaddleLookUnlocked,
  isSkinUnlocked,
  sanitizeSaveData,
  selectSkin,
  serialize,
  setPaddleLook,
  unequipChestItem,
} from "../game/assets/scripts/core/save.ts";
import { RoundSimulation } from "../game/assets/scripts/core/simulation.ts";
import { SCENE_ORDERS } from "../game/assets/scripts/data/scenes.ts";
import { CHEST_ITEMS } from "../game/assets/scripts/data/chests.ts";
import { V05_ANIMATION_FRAMES, V05_RESOURCE_PATHS, V05_SHEET_RECTS } from "../game/assets/scripts/data/asset-manifest.ts";

const ROOT = path.resolve(new URL("..", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1"));
const viewSource = fs.readFileSync(path.join(ROOT, "game/assets/scripts/presentation/GrayboxView.ts"), "utf8").replace(/\r\n/g, "\n");

function methodSource(name) {
  const candidates = ["  " + name + "(", "  private " + name + "("]
    .map((signature) => viewSource.indexOf(signature))
    .filter((index) => index >= 0);
  assert.ok(candidates.length > 0, "missing GrayboxView method " + name);
  const start = Math.min(...candidates);
  const end = viewSource.indexOf("\n  }", start);
  assert.notEqual(end, -1, "missing method end for " + name);
  return viewSource.slice(start, end + 4);
}

function withInventory(overrides = {}) {
  return sanitizeSaveData({
    ...createInitialSaveData(),
    ...overrides,
  });
}

function snapshotFor(save, order = SCENE_ORDERS[0]) {
  const itemIds = [save.equipment.ballItemId, save.equipment.paddleItemId].filter(Boolean);
  const simulation = new RoundSimulation({
    order,
    seed: "paddle-look-audit",
    skinId: save.selectedSkin,
    paddleLook: save.paddleLook,
    equipmentItemIds: itemIds,
    itemEffectsEnabled: save.itemEffectsEnabled,
  });
  simulation.handleCommand({ type: "START_ROUND", orderId: order.id, skinId: save.selectedSkin, paddleLook: save.paddleLook, equipmentItemIds: itemIds });
  return simulation.snapshot;
}

test("default paddle skin is always available and resolves to the default A02 look", () => {
  const initial = createInitialSaveData();
  assert.equal(initial.paddleLook, "default");
  assert.equal(initial.selectedSkin, "default");
  assert.equal(initial.equipment.paddleItemId, null);
  assert.equal(isPaddleLookUnlocked(initial, "default"), true);
  assert.equal(isSkinUnlocked(initial, "default"), true);
  assert.equal(sanitizeSaveData(initial).paddleLook, "default");
  assert.match(methodSource("resolvePaddleLook"), /return "default";/);
  assert.equal(viewSource.includes('"default": 0,'), true, "default look tier stays 0");
});

test("equipping a chest paddle item and switching looks keeps selectedSkin, equipment and paddleLook in sync", () => {
  const base = withInventory({
    unlockedSetIds: ["shangyuan-lamps", "liujin"],
    inventory: {
      "paddle-hear-fire": { itemId: "paddle-hear-fire", rarity: "rare", count: 1 },
      "paddle-prism": { itemId: "paddle-prism", rarity: "epic", count: 1 },
    },
  });
  // 宝箱装备：装备道具 → 外观切到该道具，旧套装皮肤记录清回默认。
  const equipped = equipChestItem(base, "paddle-hear-fire");
  assert.equal(equipped.equipment.paddleItemId, "paddle-hear-fire");
  assert.equal(equipped.paddleLook, "paddle-hear-fire");
  assert.equal(equipped.selectedSkin, "default");
  const roundTrip = deserialize(serialize(equipped));
  assert.equal(roundTrip.paddleLook, "paddle-hear-fire");
  assert.equal(roundTrip.equipment.paddleItemId, "paddle-hear-fire");
  assert.equal(roundTrip.selectedSkin, "default");

  // 换选套装皮肤：selectedSkin 与 paddleLook 同步为套装，没有对应宝箱道具时道具位清空。
  const setPicked = setPaddleLook(equipped, "liquid-gold");
  assert.equal(setPicked.paddleLook, "liquid-gold");
  assert.equal(setPicked.selectedSkin, "liquid-gold");
  assert.equal(setPicked.equipment.paddleItemId, null);
  assert.equal(deserialize(serialize(setPicked)).selectedSkin, "liquid-gold");

  // 换回宝箱外观：selectedSkin 清回默认，对应道具自动装上。
  const chestPicked = setPaddleLook(setPicked, "paddle-prism");
  assert.equal(chestPicked.paddleLook, "paddle-prism");
  assert.equal(chestPicked.selectedSkin, "default");
  assert.equal(chestPicked.equipment.paddleItemId, "paddle-prism");
  assert.equal(deserialize(serialize(chestPicked)).paddleLook, "paddle-prism");

  // 旧套装入口 selectSkin 与外观入口统一。
  const viaSelectSkin = selectSkin(base, "liquid-gold");
  assert.equal(viaSelectSkin.selectedSkin, "liquid-gold");
  assert.equal(viaSelectSkin.paddleLook, "liquid-gold");

  // 卸下挡板 = 回默认外观、清空道具位，并同步 selectedSkin。
  const unequipped = unequipChestItem(chestPicked, "paddle");
  assert.equal(unequipped.paddleLook, "default");
  assert.equal(unequipped.selectedSkin, "default");
  assert.equal(unequipped.equipment.paddleItemId, null);
  assert.equal(deserialize(serialize(unequipped)).paddleLook, "default");
});

test("mythic paddle skin is unlocked by the buxi set or owning paddle-heart and drives battle appearance", () => {
  const chestOnly = withInventory({
    inventory: { "paddle-heart": { itemId: "paddle-heart", rarity: "mythic", count: 1 } },
  });
  assert.equal(isPaddleLookUnlocked(chestOnly, "undying-heart"), true, "owning the mythic paddle unlocks the look");
  const equipped = equipChestItem(chestOnly, "paddle-heart");
  assert.equal(equipped.paddleLook, "undying-heart");
  assert.equal(equipped.equipment.paddleItemId, "paddle-heart");
  assert.equal(equipped.selectedSkin, "default", "chest item does not fake set-skin progress");
  const snapshot = snapshotFor(equipped);
  assert.equal(snapshot.paddleLook, "undying-heart");
  assert.equal(snapshot.paddleItemId, "paddle-heart");

  const setOnly = withInventory({ unlockedSetIds: ["buxi"] });
  assert.equal(isPaddleLookUnlocked(setOnly, "undying-heart"), true);
  const chosen = setPaddleLook(setOnly, "undying-heart");
  assert.equal(chosen.paddleLook, "undying-heart");
  assert.equal(chosen.selectedSkin, "undying-heart");
  assert.equal(chosen.equipment.paddleItemId, null);

  // 图鉴套装页与战斗预览/局内走同一份 A03 frame 2。
  assert.match(viewSource, /"undying-heart": 2,/);
  assert.match(viewSource, /"undying-heart": 5,/);
  assert.match(methodSource("paddleLookPreview"), /const frame = PADDLE_LOOK_FRAME\[look\];/);
});

test("mythic paddle uses the new fire-lava frame and dedicated animated flame effects", () => {
  const drawPaddle = methodSource("drawPaddle");
  assert.match(drawPaddle, /this\.drawPaddleEmbers\(state, moving, dx, look === "undying-heart" \? 0 : skinTier\);/);
  assert.match(drawPaddle, /else if \(look === "undying-heart"\) this\.drawMythicLavaPaddle\(state, moving, dx\);/);
  const lava = methodSource("drawMythicLavaPaddle");
  assert.match(lava, /drawPaddleFlameTongue/);
  assert.match(lava, /withAlpha\(lavaWhite/);
  assert.match(lava, /reduced/);

  const heartItem = CHEST_ITEMS.find((item) => item.id === "paddle-heart");
  assert.ok(heartItem?.description.includes("熔岩"));
  assert.equal(V05_RESOURCE_PATHS["v05.paddle.skin.undying-heart"], "v0.5/formal/b18/paddle-skin-undying-heart-128");
  assert.deepEqual(V05_SHEET_RECTS.A03[2], [512, 0, 256, 128], "A03 frame 02 rect");
  const sheetPath = path.join(ROOT, "game/assets/v05/core/A03/sprite-sheet.png");
  const png = fs.readFileSync(sheetPath);
  assert.equal(png.toString("ascii", 1, 4), "PNG");
  assert.equal(png.readUInt32BE(16), 2048);
  assert.equal(png.readUInt32BE(20), 128);
  assert.equal(png[25], 6, "RGBA sprite-sheet expected");
  for (const size of [128]) {
    const icon = fs.readFileSync(path.join(ROOT, `game/assets/v05/formal/b18/paddle-skin-undying-heart-${size}.png`));
    assert.equal(icon.toString("ascii", 1, 4), "PNG");
    assert.equal(icon.readUInt32BE(16), size);
    assert.equal(icon.readUInt32BE(20), size);
  }
  for (const size of [32, 64]) {
    assert.ok(!fs.existsSync(path.join(ROOT, `game/assets/v05/formal/b18/paddle-skin-undying-heart-${size}.png`)), "cleaned size " + size);
  }
  const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, "game/assets/v05/asset-manifest.json"), "utf8"));
  for (const rel of ["core/A03/sprite-sheet.png", "formal/b18/paddle-skin-undying-heart-128.png"]) {
    const entry = manifest.files.find((item) => item.path === rel);
    assert.ok(entry, "manifest entry " + rel);
    const digest = crypto.createHash("sha256").update(fs.readFileSync(path.join(ROOT, "game/assets/v05", rel))).digest("hex");
    assert.equal(entry.sha256, digest, "manifest hash matches " + rel);
  }
});
