import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { V05_RESOURCE_PATHS } from "../game/assets/scripts/data/asset-manifest.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ASSETS = [
  ["v05.combat.ball.ember", "ball-ember"],
  ["v05.combat.paddle.tongs", "paddle-tongs"],
  ["v05.combat.brick.normal", "brick-normal"],
  ["v05.combat.brick.heavy", "brick-heavy"],
  ["v05.combat.brick.eye", "brick-eye"],
  ["v05.combat.brick.rebound", "brick-rebound"],
  ["v05.combat.brick.shield", "brick-shield"],
  ["v05.combat.core", "core-furnace"],
  ["v05.boss.bell.phase1", "boss-bell"],
  ["v05.boss.bell.phase2", "boss-bell"],
  ["v05.boss.core.phase2", "core-furnace"],
  ["v05.boss.shield.phase1", "boss-shield"],
  ["v05.boss.shield.phase2", "boss-shield"],
];

test("B12 maps combat and boss resource ids to the legacy asset set", () => {
  for (const [id, slug] of ASSETS) {
    assert.equal(V05_RESOURCE_PATHS[id], "v0.5/formal/b12-combat/" + slug + "-128");
  }
});

test("B12 PNG and Cocos metadata are paired at 32, 64 and 128 pixels", () => {
  const slugs = [...new Set(ASSETS.map(([, slug]) => slug))];
  for (const slug of slugs) {
    for (const size of [32, 64, 128]) {
      const relative = "game/assets/v05/formal/b12-combat/" + slug + "-" + size + ".png";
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
