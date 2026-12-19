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
  getUnlockedSetIds,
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
  // 2026-12-19 用户要求：图鉴要覆盖普通~神话五档并留出未发现空格；宝箱要有未打开状态。
  assert.equal(unlocked.seenArtifactIds.length, 20, "20 artifacts are marked as seen");
  const topByRarity = { normal: 0, fine: 0, rare: 0, epic: 0, mythic: 0 };
  let collectedVariants = 0;
  for (const progress of Object.values(unlocked.codex)) {
    assert.ok(progress.highestRarity, "every seen artifact records its highest rarity");
    topByRarity[progress.highestRarity] += 1;
    collectedVariants += Object.keys(progress.rarities).length;
  }
  assert.deepEqual(topByRarity, { normal: 4, fine: 4, rare: 4, epic: 4, mythic: 4 }, "all five rarities are represented");
  assert.equal(collectedVariants, 60, "sample codex collects 60 of 125 rarity slots");
  const unseenArtifactIds = ["carousel-lamp-rack", "incense-burner", "hoe", "thread-scissors", "tea-lift"];
  for (const artifactId of unseenArtifactIds) {
    assert.equal(unlocked.seenArtifactIds.includes(artifactId), false, artifactId + " stays unseen");
    assert.equal(unlocked.codex[artifactId], undefined, artifactId + " has no codex progress");
  }
  assert.deepEqual([...getUnlockedSetIds(unlocked.codex, unlocked.sceneProgress)].sort(), [...SET_IDS].sort(), "all three sets remain unlocked with the sample codex");
  // 宝箱样本：7 只已打开、8 只未打开；绣坊全已开、农庄全未开、其余场景混合。
  assert.equal(Object.keys(unlocked.chestClaims).length, 7, "7 sample chests are opened");
  for (const key of ["lantern-street:250", "lantern-street:350", "ancient-temple:250", "embroidery-workshop:250", "embroidery-workshop:350", "embroidery-workshop:450", "ferry-crossing:250"]) {
    assert.ok(unlocked.chestClaims[key], key + " is opened in the sample");
  }
  for (const key of ["lantern-street:450", "ancient-temple:350", "ancient-temple:450", "farmstead:250", "farmstead:350", "farmstead:450", "ferry-crossing:350", "ferry-crossing:450"]) {
    assert.equal(unlocked.chestClaims[key], undefined, key + " stays unopened");
  }
  assert.equal(unlocked.campaign.chapterCompleted, true);
  assert.equal(unlocked.sceneProgress.completed, true);
  const twice = applyTestFullUnlock(unlocked);
  assert.equal(twice.diagnostics, undefined, "unlock stays valid when applied twice");
  assert.equal(Object.keys(twice.chestClaims).length, 7, "sample chest state stays stable after re-applying");
  assert.equal(twice.seenArtifactIds.length, 20, "sample codex stays stable after re-applying");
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
