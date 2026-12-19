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

test("2026-12-19 ball trails are restricted to epic and mythic skins", () => {
  const helper = methodSource("ballSkinHasTrail");
  assert.match(helper, /const item = getChestItem\(itemId\);/);
  assert.match(helper, /chestQualityRank\(item\.rarity\) >= chestQualityRank\("epic"\)/);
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

test("ball skin rarity split: 9 lower-rarity skins without trail, 8 epic+ skins keeping trail", () => {
  const balls = CHEST_ITEMS.filter((item) => item.slot === "ball");
  const epicRank = chestQualityRank("epic");
  const noTrail = balls.filter((item) => chestQualityRank(item.rarity) < epicRank).map((item) => item.id).sort();
  const keepTrail = balls.filter((item) => chestQualityRank(item.rarity) >= epicRank).map((item) => item.id).sort();
  assert.deepEqual(noTrail, [
    "ball-bamboo-dust", "ball-bronze-jade", "ball-cinnabar-cloud", "ball-clean-stone", "ball-copper-furnace",
    "ball-liquid-gold", "ball-rough-stone", "ball-sea-cloud", "ball-warm-copper",
  ]);
  assert.deepEqual(keepTrail, [
    "ball-azure-dragon", "ball-chaos-taiji", "ball-echo", "ball-iron-starfire",
    "ball-prism", "ball-qilin-flame", "ball-starfire", "ball-undying",
  ]);
  for (const item of balls) {
    assert.ok(viewSource.includes(`"${item.id}": { glowColor: new Color(`), "glow config missing: " + item.id);
  }
});
