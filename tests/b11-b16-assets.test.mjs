import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { B11_B16_RESOURCE_PATHS, B11_B16_FALLBACKS } from "../game/assets/scripts/data/asset-bundles-b11-b16.ts";
import { V05_RESOURCE_PATHS } from "../game/assets/scripts/data/asset-manifest.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const KEPT = {
  "v05.card.tiantan": "v0.5/formal/b11/card-coal-128",
  "v05.card.huanshui": "v0.5/formal/b11/card-water-128",
  "v05.card.fenglu": "v0.5/formal/b11/card-seal-128",
  "v05.card.qingbangshou": "v0.5/formal/b11/card-helper-128",
};

// 2026-12-19 用户反馈清理：B11 卡牌保留 4 张；B11 掉落/道具，B13/B14/B15/B16 全部清理并退出启动登记。
test("B11-B16 清理后仅保留 4 张天命卡牌在 V05 登记中", () => {
  for (const [id, expected] of Object.entries(KEPT)) {
    assert.equal(B11_B16_RESOURCE_PATHS[id], expected, id);
    assert.equal(V05_RESOURCE_PATHS[id], expected, id);
    const rel = "game/assets/v05/" + expected.replace(/^v0\.5\//, "") + ".png";
    const pngPath = path.join(ROOT, rel);
    assert.ok(fs.existsSync(pngPath), rel);
    const png = fs.readFileSync(pngPath);
    assert.equal(png.readUInt32BE(16), 128, rel + " width");
    assert.equal(png.readUInt32BE(20), 128, rel + " height");
    const meta = JSON.parse(fs.readFileSync(pngPath + ".meta", "utf8"));
    assert.equal(meta.subMetas["6c48a"].userData.minfilter, "nearest");
    assert.equal(meta.subMetas["6c48a"].userData.magfilter, "nearest");
    assert.ok(B11_B16_FALLBACKS[id]);
  }
  for (const id of Object.keys(B11_B16_RESOURCE_PATHS)) {
    if (KEPT[id]) continue;
    assert.equal(V05_RESOURCE_PATHS[id], undefined, id + " cleaned from V05 registry");
  }
  for (const batch of ["b13", "b14", "b15", "b16"]) {
    const dir = path.join(ROOT, "game/assets/v05/formal", batch);
    const pngs = fs.existsSync(dir) ? fs.readdirSync(dir).filter((n) => n.endsWith(".png")) : [];
    assert.equal(pngs.length, 0, batch + " cleaned");
  }
  const b11 = fs.readdirSync(path.join(ROOT, "game/assets/v05/formal/b11")).filter((n) => n.endsWith(".png"));
  assert.equal(b11.length, 4, "B11 only keeps 4 cards");
});

test("B11-B16 源批次 processed 清单保留（清理仅针对游戏侧文件）", () => {
  for (const batch of ["b11", "b13", "b13", "b14", "b16"]) {
    const manifest = path.join(ROOT, "assets-source/furnace-fire/assets/asset-batch-20261209/processed", batch, "manifest.json");
    assert.ok(fs.existsSync(manifest), batch + " source manifest retained");
  }
  assert.ok(fs.existsSync(path.join(ROOT, "assets-source/furnace-fire/assets/asset-batch-20261209/B15-batch-sheet.png")), "B15 raw batch sheet retained");
});
