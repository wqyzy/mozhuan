import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { V05_RESOURCE_PATHS } from "../game/assets/scripts/data/asset-manifest.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
// 2026-12-19 清理后保留的徽章与标准星（旧星级/状态/铭牌与 32/64 变体已删除）。
const KEPT = [
  ["v05.ui.badge.normal", "badge-normal-128.png"],
  ["v05.ui.badge.fine", "badge-fine-128.png"],
  ["v05.ui.badge.rare", "badge-rare-128.png"],
  ["v05.ui.badge.epic", "badge-epic-128.png"],
  ["v05.ui.badge.mythic", "badge-mythic-128.png"],
  ["v05.ui.badge.star.standard.filled", "star-standard-filled-128.png"],
  ["v05.ui.badge.star.standard.empty", "star-standard-empty-128.png"],
];
const REMOVED = [
  "v05.ui.badge.stars-standard",
  "v05.ui.badge.stars-premium",
  "v05.ui.badge.star.premium.filled",
  "v05.ui.badge.star.premium.empty",
  "v05.ui.badge.status.locked",
  "v05.ui.badge.status.complete",
  "v05.ui.badge.nameplate",
];

test("B05 清理后只登记保留的徽章与标准星，旧资源已移除", () => {
  for (const [id, file] of KEPT) {
    assert.equal(V05_RESOURCE_PATHS[id], "v0.5/formal/badges-b05/" + file.replace(/\.png$/, ""), id);
  }
  for (const id of REMOVED) assert.equal(V05_RESOURCE_PATHS[id], undefined, id + " removed");
});

test("B05 保留 PNG 与 Cocos 元数据配对且为 128px", () => {
  for (const [, file] of KEPT) {
    const relative = "game/assets/v05/formal/badges-b05/" + file;
    const pngPath = path.join(ROOT, relative);
    const metaPath = pngPath + ".meta";
    assert.ok(fs.existsSync(pngPath), relative);
    assert.ok(fs.existsSync(metaPath), metaPath);
    const png = fs.readFileSync(pngPath);
    assert.deepEqual([...png.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10], relative + " signature");
    assert.equal(png.readUInt32BE(16), 128, relative + " width");
    assert.equal(png.readUInt32BE(20), 128, relative + " height");
    const meta = JSON.parse(fs.readFileSync(metaPath, "utf8"));
    assert.equal(meta.subMetas["6c48a"].userData.minfilter, "nearest", relative + " min filter");
    assert.equal(meta.subMetas["6c48a"].userData.magfilter, "nearest", relative + " mag filter");
    assert.equal(meta.userData.hasAlpha, true, relative + " alpha");
  }
  const remaining = fs.readdirSync(path.join(ROOT, "game/assets/v05/formal/badges-b05")).filter((n) => n.endsWith(".png"));
  assert.equal(remaining.length, KEPT.length);
});
