import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { V05_RESOURCE_PATHS, resolveCodexAssetId } from "../game/assets/scripts/data/asset-manifest.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SLUGS = [
  "thread-scissors",
  "flower-scissors",
  "hand-mirror",
  "hairpin-ring",
  "double-happiness-mirror",
  "tea-lift",
  "kettle-hook",
  "cable-ring",
  "anchor-chain",
  "anchor-hook",
  "ware-blank",
];

test("B09 keeps stable scene-order and blank resource ids", () => {
  for (const slug of SLUGS.filter((slug) => slug !== "ware-blank")) {
    assert.equal(V05_RESOURCE_PATHS["v05.ware.scene-order-" + slug], "v0.5/formal/b09-scene-wares/" + slug + "-128");
  }
  assert.equal(V05_RESOURCE_PATHS["v05.ware.blank"], "v0.5/formal/b09-scene-wares/ware-blank-128");
  assert.equal(V05_RESOURCE_PATHS["v05.ware.scene-order-tea-lift"], "v0.5/formal/b09-scene-wares/tea-lift-128");
  assert.equal(resolveCodexAssetId("thread-scissors"), "v05.ware.scene-order-thread-scissors");
});

test("B09 PNG and Cocos metadata are paired at 32, 64 and 128 pixels", () => {
  for (const slug of SLUGS) {
    for (const size of [32, 48, 64, 128]) {
      const relative = "game/assets/v05/formal/b09-scene-wares/" + slug + "-" + size + ".png";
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
