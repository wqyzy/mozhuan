import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {
  PADDLE_LOOK_IDS,
  SET_IDS,
  SKIN_IDS,
  TUTORIAL_HINT_IDS,
  applyTestFullUnlock,
  createInitialSaveData,
  isPaddleLookUnlocked,
  isSceneOrderUnlocked,
  isSceneUnlocked,
  isSkinUnlocked,
} from "../game/assets/scripts/core/save.ts";
import { SCENE_ORDERS, SCENES } from "../game/assets/scripts/data/scenes.ts";
import { CHEST_ITEMS } from "../game/assets/scripts/data/chests.ts";
import { TOOLS } from "../game/assets/scripts/data/content.ts";

const read = (rel) => fs.readFileSync(new URL("../" + rel, import.meta.url), "utf8").replace(/\r\n/g, "\n");

test("test full unlock grants every scene, order, skin and tool on top of an existing save", () => {
  const base = createInitialSaveData();
  base.coins = 12;
  base.inventory = { "ball-clean-stone": { itemId: "ball-clean-stone", rarity: "normal", count: 3 } };
  const unlocked = applyTestFullUnlock(base);
  assert.equal(unlocked.diagnostics, undefined, "the unlocked save must be a clean save");
  assert.ok(unlocked.coins >= 999999);
  assert.ok(unlocked.fragments >= 99999);
  assert.equal(unlocked.unlockedToolIds.length, TOOLS.length);
  for (const tool of TOOLS) assert.ok(unlocked.unlockedToolIds.includes(tool.id), tool.id);
  for (const scene of SCENES) assert.equal(isSceneUnlocked(unlocked, scene.id), true, scene.id);
  for (const order of SCENE_ORDERS) {
    assert.equal(isSceneOrderUnlocked(unlocked, order.id), true, order.id);
    assert.ok(unlocked.sceneProgress.completedOrderIds.includes(order.id), order.id);
    assert.equal(unlocked.sceneProgress.orders[order.id]?.bestScore, 100, order.id);
  }
  for (const item of CHEST_ITEMS) {
    assert.ok((unlocked.inventory[item.id]?.count ?? 0) >= 1, item.id);
    assert.equal(unlocked.inventory[item.id]?.rarity, item.rarity, item.id);
  }
  assert.equal(unlocked.inventory["ball-clean-stone"].count, 3, "existing owned counts are preserved");
  assert.deepEqual([...unlocked.unlockedSetIds].sort(), [...SET_IDS].sort());
  for (const skinId of SKIN_IDS) assert.equal(isSkinUnlocked(unlocked, skinId), true, skinId);
  for (const lookId of PADDLE_LOOK_IDS) assert.equal(isPaddleLookUnlocked(unlocked, lookId), true, lookId);
  assert.equal(unlocked.introSeen, true);
  assert.deepEqual([...unlocked.tutorialHintsSeen].sort(), [...TUTORIAL_HINT_IDS].sort());
  assert.equal(unlocked.seenArtifactIds.length, 25, "all 25 artifacts are marked as seen");
  assert.equal(unlocked.campaign.chapterCompleted, true);
  assert.equal(unlocked.sceneProgress.completed, true);
  assert.equal(applyTestFullUnlock(unlocked).diagnostics, undefined, "unlock stays valid when applied twice");
});

test("settings page wires the test unlock button through command and runtime", () => {
  const view = read("game/assets/scripts/presentation/GrayboxView.ts");
  const game = read("game/assets/scripts/runtime/GrayboxGame.ts");
  const commands = read("game/assets/scripts/presentation/ViewCommand.ts");
  const text = read("game/assets/scripts/data/text.ts");
  assert.match(commands, /\{ type: "TEST_UNLOCK_ALL" \}/);
  assert.match(text, /"sys\.settings\.testUnlock": "测试：解锁全部内容"/);
  const settings = view.slice(view.indexOf("  showSettings("), view.indexOf("  showOrderSelect("));
  assert.match(settings, /MVP_TEXT\["sys\.settings\.testUnlock"\], 0, -300, 540, 72/);
  assert.match(settings, /this\.command\(\{ type: "TEST_UNLOCK_ALL" \}\)/);
  const showSettingButton = settings.indexOf("sys.settings.testUnlock");
  assert.ok(showSettingButton > settings.indexOf("sys.settings.effects") && showSettingButton < settings.indexOf("sys.settings.back"), "test button sits between feedback and back");
  assert.match(game, /case "TEST_UNLOCK_ALL": this\.unlockAllForTesting\(\); return;/);
  const method = game.slice(game.indexOf("  private unlockAllForTesting("), game.indexOf("  private showStorefront("));
  assert.match(method, /this\.saveData = applyTestFullUnlock\(this\.saveData\);/);
  assert.match(method, /void this\.persistSave\(\);/);
  assert.match(method, /this\.showSceneHub\(\);/);
});
