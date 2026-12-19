import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { CHEST_ITEMS, chestQualityRank, getChestItem } from "../game/assets/scripts/data/chests.ts";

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

test("2026-12-19 ball skin aura and trail follow rarity tiers", () => {
  const rank = methodSource("ballSkinQualityRank");
  assert.match(rank, /const item = getChestItem\(itemId\);/);
  assert.match(rank, /chestQualityRank\(item\.rarity\)/);
  const aura = methodSource("ballSkinHasAura");
  assert.match(aura, /this\.ballSkinQualityRank\(itemId\) >= chestQualityRank\("rare"\)/);
  const trail = methodSource("ballSkinHasTrail");
  assert.match(trail, /this\.ballSkinQualityRank\(itemId\) >= chestQualityRank\("epic"\)/);
  // 普通/精良无光晕：drawBallSkinAura 在光晕绘制前按 ballSkinHasAura 拦截；白热提示环保留。
  const drawAura = methodSource("drawBallSkinAura");
  assert.match(drawAura, /if \(!effect\) return;/);
  assert.match(drawAura, /if \(!this\.ballSkinHasAura\(this\.currentBallItemId\)\) \{/);
  assert.match(drawAura, /if \(hot\) \{/);
  const update = methodSource("updateTrails");
  assert.match(update, /const baseLength = effect && this\.ballSkinHasTrail\(this\.currentBallItemId\) \? effect\.length : 0;/);
  assert.doesNotMatch(update, /const baseLength = effect\?\.length \?\? 0;/, "lower rarity skins must not build trail points");
  const draw = methodSource("drawTrails");
  assert.match(draw, /if \(!effect \|\| !this\.ballSkinHasTrail\(this\.currentBallItemId\)\) return;/);
  // 装备说明不再出现与实际表现不符的拖尾字样。
  assert.doesNotMatch(getChestItem("ball-warm-copper").description, /拖尾/);
  assert.doesNotMatch(getChestItem("ball-liquid-gold").description, /拖尾/);
  // 史诗保留拖尾的皮肤说明不变。
  assert.match(getChestItem("ball-prism").description, /拖尾/);
});

test("ball skin rarity tiers: normal/fine no aura or trail, rare aura only, epic+ aura and trail", () => {
  const balls = CHEST_ITEMS.filter((item) => item.slot === "ball");
  const rareRank = chestQualityRank("rare");
  const epicRank = chestQualityRank("epic");
  const noAuraNoTrail = balls.filter((item) => chestQualityRank(item.rarity) < rareRank).map((item) => item.id).sort();
  const auraOnly = balls.filter((item) => chestQualityRank(item.rarity) >= rareRank && chestQualityRank(item.rarity) < epicRank).map((item) => item.id).sort();
  const auraAndTrail = balls.filter((item) => chestQualityRank(item.rarity) >= epicRank).map((item) => item.id).sort();
  assert.equal(balls.length, 17);
  assert.deepEqual(noAuraNoTrail, [
    "ball-bamboo-dust", "ball-bronze-jade", "ball-clean-stone", "ball-copper-furnace", "ball-rough-stone", "ball-warm-copper",
  ]);
  assert.deepEqual(auraOnly, ["ball-cinnabar-cloud", "ball-liquid-gold", "ball-sea-cloud"]);
  assert.deepEqual(auraAndTrail, [
    "ball-azure-dragon", "ball-chaos-taiji", "ball-echo", "ball-iron-starfire",
    "ball-prism", "ball-qilin-flame", "ball-starfire", "ball-undying",
  ]);
  for (const item of balls) {
    assert.ok(viewSource.includes(`"${item.id}": { glowColor: new Color(`), "glow config missing: " + item.id);
    const rarityRank = chestQualityRank(item.rarity);
    assert.equal(rarityRank >= rareRank, !noAuraNoTrail.includes(item.id), item.id + " aura rule");
    assert.equal(rarityRank >= epicRank, auraAndTrail.includes(item.id), item.id + " trail rule");
  }
});
