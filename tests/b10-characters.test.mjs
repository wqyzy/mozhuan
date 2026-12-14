import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { V05_FALLBACK_SPRITES, V05_RESOURCE_PATHS } from "../game/assets/scripts/data/asset-manifest.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CHARACTERS = [
  ["cui", "cui"],
  ["tie", "apprentice"],
  ["monastery", "monastery"],
  ["alu", "alu"],
  ["tongbo", "tongbo"],
  ["zhishi", "weaver"],
  ["lao-kan", "lao-kan"],
  ["ding-jiu", "ding-jiu"],
  ["su-er", "su-er"],
  ["liu-xianzi", "liu-xianzi"],
];

test("B10 keeps stable customer ids and maps all ten characters", () => {
  for (const [customerId, slug] of CHARACTERS) {
    const file = slug + "-128";
    assert.equal(V05_RESOURCE_PATHS["v05.customer." + customerId], "v0.5/formal/b10-characters/" + file);
  }
});

test("customer visuals never fall back to legacy P0 character art", () => {
  for (const [customerId] of CHARACTERS) {
    assert.equal(V05_FALLBACK_SPRITES["v05.customer." + customerId], undefined, customerId + " must use current B10 art only");
  }
});

test("B10 PNG and Cocos metadata are paired at 32, 64 and 128 pixels", () => {
  for (const [, slug] of CHARACTERS) {
    for (const size of [32, 64, 128]) {
      const relative = "game/assets/v05/formal/b10-characters/" + slug + "-" + size + ".png";
      const pngPath = path.join(ROOT, relative);
      const metaPath = pngPath + ".meta";
      assert.ok(fs.existsSync(pngPath), relative);
      assert.ok(fs.existsSync(metaPath), metaPath);
      const png = fs.readFileSync(pngPath);
      assert.deepEqual([...png.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10], relative + " signature");
      assert.equal(png.readUInt32BE(16), size, relative + " width");
      assert.equal(png.readUInt32BE(20), size, relative + " height");
      const meta = JSON.parse(fs.readFileSync(metaPath, "utf8"));
      assert.equal(meta.subMetas["6c48a"].userData.minfilter, "nearest", relative + " min filter");
      assert.equal(meta.subMetas["6c48a"].userData.magfilter, "nearest", relative + " mag filter");
      assert.equal(meta.userData.hasAlpha, true, relative + " alpha");
    }
  }
});
