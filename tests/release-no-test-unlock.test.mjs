import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");

test("release code contains no test unlock entry or test-only grant path", () => {
  const save = read("game/assets/scripts/core/save.ts");
  const game = read("game/assets/scripts/runtime/GrayboxGame.ts");
  const view = read("game/assets/scripts/presentation/GrayboxView.ts");
  const commands = read("game/assets/scripts/presentation/ViewCommand.ts");
  const text = read("game/assets/scripts/data/text.ts");
  assert.doesNotMatch(save, /applyTestFullUnlock/, "test-only save grant must not ship");
  assert.doesNotMatch(game, /unlockAllForTesting|applyTestFullUnlock|TEST_UNLOCK_ALL/, "test unlock runtime path must not ship");
  assert.doesNotMatch(view, /sys\.settings\.testUnlock|TEST_UNLOCK_ALL|测试：解锁全部内容/, "settings test button must not ship");
  assert.doesNotMatch(commands, /TEST_UNLOCK_ALL/, "test unlock command must not ship");
  assert.doesNotMatch(text, /测试：解锁全部内容|sys\.settings\.testUnlock/, "test unlock copy must not ship");
  const settings = view.slice(view.indexOf("  showSettings("), view.indexOf("  showOrderSelect("));
  assert.match(settings, /sys\.settings\.effects\.[^;]*?, 0, -200, 540, 96/, "effects button stays at its original slot");
  assert.match(settings, /sys\.settings\.back"\], 0, -400, 460, 96/, "back button stays at its original slot");
  assert.doesNotMatch(settings, /-300, 540, 72/, "no leftover test button slot between effects and back");
});

test("release keeps the recent user-facing fixes", () => {
  const view = read("game/assets/scripts/presentation/GrayboxView.ts");
  const chests = read("game/assets/scripts/data/chests.ts");
  // 球皮肤光效分档、史诗以下去拖尾、挡板神话档去三角火舌、预告卡清理。
  assert.match(view, /private ballSkinQualityRank\(/);
  assert.match(view, /private ballSkinHasAura\(/);
  assert.match(view, /private ballSkinHasTrail\(/);
  assert.match(view, /if \(!this\.ballSkinHasAura\(this\.currentBallItemId\)\) \{/);
  const embers = view.slice(view.indexOf("  private drawPaddleEmbers("), view.indexOf("  private drawPaddleStatus("));
  assert.doesNotMatch(embers, /g\.moveTo\(/, "paddle mythic triangular tongues stay removed");
  assert.doesNotMatch(embers, /if \(tier >= 5\) \{/);
  assert.match(chests, /"ball-warm-copper"[^\n]*"铜色球体外观，不改变碰撞。"/);
  assert.match(chests, /"ball-liquid-gold"[^\n]*"鎏金球体与金色星屑，不改变碰撞。"/);
  const text = read("game/assets/scripts/data/text.ts");
  assert.match(text, /"sys\.scene\.comingSoonMain": "敬请期待",/);
  assert.doesNotMatch(text, /"sys\.scene\.comingSoonMain": "敬请期待。"/);
  const comingSoon = view.slice(view.indexOf("  private drawP02ComingSoonCardTexture("), view.indexOf("  private focusScene("));
  assert.doesNotMatch(comingSoon, /pixelDisc\(|g\.rect\(210, -280, 52, 52\)/, "coming-soon card sun and seal stay removed");
  const makeCard = view.slice(view.indexOf("  private makeSceneComingSoonCard("), view.indexOf("  private drawP02ComingSoonCardTexture("));
  assert.doesNotMatch(makeCard, /seal\.font/, "coming-soon card seal label stays removed");
});
