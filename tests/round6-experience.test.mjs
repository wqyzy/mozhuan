import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  createInitialSaveData,
  deserialize,
  equipChestItem,
  isPaddleLookUnlocked,
  sanitizeSaveData,
  selectSkin,
  serialize,
  setPaddleLook,
  unequipChestItem,
} from "../game/assets/scripts/core/save.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const viewSource = fs.readFileSync(path.join(ROOT, "game/assets/scripts/presentation/GrayboxView.ts"), "utf8").replace(/\r\n/g, "\n");

function methodSource(name) {
  const candidates = ["  " + name + "(", "  private " + name + "("]
    .map((signature) => viewSource.indexOf(signature))
    .filter((index) => index >= 0);
  assert.ok(candidates.length > 0, "missing method " + name);
  const start = Math.min(...candidates);
  const end = viewSource.indexOf("\n  }", start);
  assert.notEqual(end, -1, "missing method end " + name);
  return viewSource.slice(start, end + 4);
}

function withInventoryAndSets(extra) {
  return sanitizeSaveData({
    ...createInitialSaveData(),
    ...extra,
  });
}

test("paddle looks let the player pick between set rewards and chest paddle skins", () => {
  const initial = createInitialSaveData();
  assert.equal(initial.paddleLook, "default");
  assert.equal(isPaddleLookUnlocked(initial, "default"), true);
  assert.equal(isPaddleLookUnlocked(initial, "ember-pattern"), false);
  assert.equal(isPaddleLookUnlocked(initial, "paddle-hear-fire"), false);
  assert.throws(() => setPaddleLook(initial, "paddle-hear-fire"), /locked/i);
  assert.throws(() => setPaddleLook(initial, "bogus"), /supported/i);

  // 宝箱挡板拥有后即可挑选，不需要先装备。
  // 同时解锁两套套装，后面才能验证“换套装皮肤时挡板道具位自动清空”。
  const withChest = withInventoryAndSets({
    unlockedSetIds: ["shangyuan-lamps", "liujin"],
    inventory: {
      "paddle-hear-fire": { itemId: "paddle-hear-fire", rarity: "rare", count: 1 },
      "paddle-old-wood": { itemId: "paddle-old-wood", rarity: "normal", count: 1 },
    },
  });
  assert.equal(isPaddleLookUnlocked(withChest, "paddle-hear-fire"), true);
  assert.equal(isPaddleLookUnlocked(withChest, "paddle-iron"), false);
  const chosenChest = setPaddleLook(withChest, "paddle-hear-fire");
  assert.equal(chosenChest.paddleLook, "paddle-hear-fire");
  assert.equal(deserialize(serialize(chosenChest)).paddleLook, chosenChest.paddleLook);

  // 套装解锁后也可挑选，点击套装行同样会切换当前挡板外观。
  const withSet = withInventoryAndSets({ unlockedSetIds: ["shangyuan-lamps", "liujin"] });
  assert.equal(isPaddleLookUnlocked(withSet, "ember-pattern"), true);
  assert.equal(isPaddleLookUnlocked(withSet, "liquid-gold"), true);
  assert.equal(setPaddleLook(withSet, "ember-pattern").paddleLook, "ember-pattern");
  assert.equal(selectSkin(withSet, "liquid-gold").paddleLook, "liquid-gold");

  // 装备宝箱挡板时会顺手切到它的外观，玩家仍可再改选回套装外观。
  const equipped = equipChestItem(withChest, "paddle-hear-fire");
  assert.equal(equipped.equipment.paddleItemId, "paddle-hear-fire");
  assert.equal(equipped.paddleLook, "paddle-hear-fire");
  // 2026-12-17 用户要求：两页皮肤共通——换外观时旧挡板自动卸下，新外观有对应宝箱挡板就顺手装上。
  const switched = setPaddleLook(equipped, "paddle-old-wood");
  assert.equal(switched.equipment.paddleItemId, "paddle-old-wood");
  assert.equal(switched.paddleLook, "paddle-old-wood");
  // 换成没有对应宝箱挡板的套装皮肤（流金）：挡板道具位清空，宝箱装备页那一行回到「装备」。
  const switchedSet = setPaddleLook(switched, "liquid-gold");
  assert.equal(switchedSet.paddleLook, "liquid-gold");
  assert.equal(switchedSet.equipment.paddleItemId, null);
  // 在宝箱装备页点「卸下」等于卸掉皮肤：外观回默认，套装页同步显示「已卸下」。
  const unequipped = unequipChestItem(switched, "paddle");
  assert.equal(unequipped.equipment.paddleItemId, null);
  assert.equal(unequipped.paddleLook, "default");
});

test("legacy saves derive paddleLook from the previously equipped paddle item or set skin", () => {
  const legacyEquipped = createInitialSaveData();
  delete legacyEquipped.paddleLook;
  legacyEquipped.equipment.paddleItemId = "paddle-iron";
  legacyEquipped.inventory = { "paddle-iron": { itemId: "paddle-iron", rarity: "epic", count: 1 } };
  assert.equal(sanitizeSaveData(legacyEquipped).paddleLook, "paddle-iron");

  const legacySkin = createInitialSaveData();
  delete legacySkin.paddleLook;
  legacySkin.selectedSkin = "liquid-gold";
  legacySkin.unlockedSetIds = ["liujin"];
  assert.equal(sanitizeSaveData(legacySkin).paddleLook, "liquid-gold");

  const dirty = sanitizeSaveData({ ...createInitialSaveData(), paddleLook: "bogus" });
  assert.equal(dirty.paddleLook, "default");
  assert.ok(dirty.diagnostics.some((entry) => entry.path === "paddleLook"));

  const locked = sanitizeSaveData({ ...createInitialSaveData(), paddleLook: "paddle-iron" });
  assert.equal(locked.paddleLook, "default");
  assert.ok(locked.diagnostics.some((entry) => entry.path === "paddleLook"));
});

test("set ember skin and chest ember paddle are separate looks", () => {
  const chestOnly = withInventoryAndSets({
    inventory: { "paddle-ember-pattern": { itemId: "paddle-ember-pattern", rarity: "fine", count: 1 } },
  });
  assert.equal(isPaddleLookUnlocked(chestOnly, "ember-pattern"), false, "chest paddle no longer unlocks the set ember skin");
  assert.equal(isPaddleLookUnlocked(chestOnly, "paddle-ember-pattern"), true);
  const equipped = equipChestItem(chestOnly, "paddle-ember-pattern");
  assert.equal(equipped.paddleLook, "paddle-ember-pattern");
  // 旧存档共用 ember-pattern：套装未解锁但拥有宝箱挡板时，读档迁移到独立外观。
  const migrated = sanitizeSaveData({ ...chestOnly, paddleLook: "ember-pattern" });
  assert.equal(migrated.paddleLook, "paddle-ember-pattern");
  assert.equal(migrated.equipment.paddleItemId, "paddle-ember-pattern");
  // 套装余火纹与宝箱余火纹挡板互不顶替：选套装皮肤不会顺手装备宝箱道具。
  const both = withInventoryAndSets({
    unlockedSetIds: ["shangyuan-lamps"],
    inventory: { "paddle-ember-pattern": { itemId: "paddle-ember-pattern", rarity: "fine", count: 1 } },
  });
  assert.equal(isPaddleLookUnlocked(both, "ember-pattern"), true);
  const setChosen = setPaddleLook(both, "ember-pattern");
  assert.equal(setChosen.paddleLook, "ember-pattern");
  assert.equal(setChosen.equipment.paddleItemId, null);
});

test("paddle tilt works for every look on touch input and smooths back to level", () => {
  assert.match(viewSource, /const PADDLE_TILT_MAX_DEGREES = 5;/);
  assert.match(viewSource, /const PADDLE_TILT_PER_PIXEL = 0\.6;/);
  assert.match(viewSource, /const PADDLE_TILT_SMOOTHING = 0\.32;/);
  const paddle = methodSource("drawPaddle");
  assert.match(paddle, /const tiltTarget = Math\.max\(-PADDLE_TILT_MAX_DEGREES, Math\.min\(PADDLE_TILT_MAX_DEGREES, dx \* PADDLE_TILT_PER_PIXEL\)\);/);
  assert.match(paddle, /this\.paddleTiltAngle \+= \(tiltTarget - this\.paddleTiltAngle\) \* PADDLE_TILT_SMOOTHING;/);
  // 不再只在特定皮肤且移动时倾斜；默认外观与手机触控都统一生效，停手后平滑回正。
  assert.doesNotMatch(paddle, /useFrameSkin && moving/);
  assert.match(paddle, /if \(this\.paddleSprite\) this\.paddleSprite\.node\.angle = this\.paddleTiltAngle;/);
  const showRound = methodSource("showRound");
  assert.match(showRound, /this\.lastPaddleX = renderState\.paddleX;/);
  assert.match(showRound, /this\.paddleTiltAngle = 0;/);
});
