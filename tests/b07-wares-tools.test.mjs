import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { V05_RESOURCE_PATHS, resolveCodexAssetId, resolveOrderAssetId } from "../game/assets/scripts/data/asset-manifest.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SLUGS = [
  "ware-denggou",
  "ware-dengjia",
  "ware-dengzhaotuo",
  "ware-lihua",
  "ware-xiaotongzhong",
  "tool-fengxiang",
  "tool-cuojinzhan",
  "tool-guanmo",
  "tool-fenguangchui",
  "core-furnace",
];

test("B07 keeps stable ware, codex, tool and core resource ids", () => {
  for (const ware of ["denggou", "dengjia", "dengzhaotuo", "lihua", "xiaotongzhong"]) {
    assert.equal(V05_RESOURCE_PATHS["v05.ware." + ware], "v0.5/formal/b07-wares-tools/ware-" + ware + "-128");
    assert.equal(V05_RESOURCE_PATHS["v05.codex.ware." + ware], "v0.5/formal/b15/codex-" + ware + "-128");
  }
  for (const tool of ["fengxiang", "cuojinzhan", "guanmo", "fenguangchui"]) {
    assert.equal(V05_RESOURCE_PATHS["v05.tool." + tool], "v0.5/formal/b07-wares-tools/tool-" + tool + "-128");
  }
  assert.equal(V05_RESOURCE_PATHS["v05.core.furnace"], "v0.5/formal/b07-wares-tools/core-furnace-128");
  assert.equal(resolveOrderAssetId("light-hook-normal"), "v05.ware.denggou");
  assert.equal(resolveCodexAssetId("denggou"), "v05.codex.ware.denggou");
});

test("B07 PNG and Cocos metadata are paired at 32, 64 and 128 pixels", () => {
  for (const slug of SLUGS) {
    for (const size of [32, 64, 128]) {
      const relative = "game/assets/v05/formal/b07-wares-tools/" + slug + "-" + size + ".png";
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
