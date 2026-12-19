import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { B11_B16_RESOURCE_PATHS, B11_B16_FALLBACKS, resolveB11B16Asset } from "../game/assets/scripts/data/asset-bundles-b11-b16.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const manifestSource = fs.readFileSync(path.join(ROOT, "game/assets/scripts/data/asset-manifest.ts"), "utf8");
const p0Block = manifestSource.match(/export const P0_RESOURCE_PATHS = \{([\s\S]*?)\} as const;/)?.[1] ?? "";
const P0_RESOURCE_PATHS = Object.fromEntries([...p0Block.matchAll(/"([^"]+)":/g)].map((match) => [match[1], true]));
const expectedCounts = { b11: 14, b13: 10, b14: 10, b15: 10, b16: 11 };
const expectedPngCounts = { b11: 42, b13: 30, b14: 32, b15: 30, b16: 34 };
const allowedPrefixes = ["v05.card.", "v05.drop.", "v05.item.", "v05.fx.", "v05.result.", "v05.tutorial.", "v05.layout.", "v05.banner.", "v05.codex.", "v05.skin.", "v05.ui."];
const BACKGROUND_IDS = ["v05.result.fail", "v05.result.success", "v05.ui.share.card"];
// 2026-12-14 用户确认清理 B02/B15/B17 processed 切割副本（保留原始批次样张）。
const PROCESSED_BATCHES = ["b11", "b13", "b14", "b16"];

function batchOf(resourcePath) {
  const match = resourcePath.match(/^v0\.5\/formal\/(b\d+)\//);
  assert.ok(match, resourcePath + " batch prefix");
  return match[1];
}

function sizesFor(id) {
  return BACKGROUND_IDS.includes(id) ? ["32", "64", "128", "720x1280"] : ["32", "64", "128"];
}

function gameFileOf(resourcePath, size) {
  const base = resourcePath.replace(/-(128|720x1280)$/, "");
  return "game/assets/" + base.replace(/^v0\.5\//, "v05/") + "-" + size + ".png";
}

function pngSize(relative) {
  const png = fs.readFileSync(path.join(ROOT, relative));
  assert.deepEqual([...png.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10], relative + " signature");
  return { width: png.readUInt32BE(16), height: png.readUInt32BE(20), colorType: png[25], bytes: png.length };
}

function sha256(buffer) {
  return crypto.createHash("sha256").update(buffer).digest("hex");
}

// 保留 processed 清单的批次以清单记录的宽高为准（B11-B16 多数素材为等比非正方形）；
// B15 切割副本已按 2026-12-14 清理，游戏侧皮肤条宽为标称尺寸、其余为正方形。
const manifestDims = new Map();
for (const batch of PROCESSED_BATCHES) {
  const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, "assets-source/furnace-fire/assets/asset-batch-20261209/processed", batch, "manifest.json"), "utf8"));
  for (const file of manifest.files) manifestDims.set(file.game.replaceAll("\\", "/"), [file.width, file.height]);
}

test("B11-B16 expose 55 stable logical ids across five formal batches", () => {
  const ids = Object.keys(B11_B16_RESOURCE_PATHS);
  assert.equal(ids.length, 55);
  const counts = {};
  for (const id of ids) {
    assert.ok(allowedPrefixes.some((prefix) => id.startsWith(prefix)), id + " prefix");
    const batch = batchOf(B11_B16_RESOURCE_PATHS[id]);
    counts[batch] = (counts[batch] ?? 0) + 1;
    assert.ok(expectedCounts[batch], batch + " unexpected batch");
  }
  assert.deepEqual(counts, expectedCounts);
});

test("resource mapping and fallbacks cover every stable id", () => {
  const ids = Object.keys(B11_B16_RESOURCE_PATHS);
  assert.deepEqual([...ids].sort(), Object.keys(B11_B16_FALLBACKS).sort());
  for (const id of ids) {
    const resourcePath = B11_B16_RESOURCE_PATHS[id];
    assert.ok(resourcePath.startsWith("v0.5/formal/"), id);
    assert.ok(!resourcePath.endsWith(".png"), id + " must be extensionless");
    assert.ok(P0_RESOURCE_PATHS[B11_B16_FALLBACKS[id]], id + " fallback");
    assert.deepEqual(resolveB11B16Asset(id), { path: resourcePath, fallback: B11_B16_FALLBACKS[id] });
  }
  assert.equal(resolveB11B16Asset("v05.unknown"), undefined);
});

test("calibrated object semantics match visible source objects", () => {
  assert.equal(B11_B16_RESOURCE_PATHS["v05.card.tiantan"], "v0.5/formal/b11/card-coal-128");
  assert.equal(B11_B16_RESOURCE_PATHS["v05.drop.slow"], "v0.5/formal/b11/drop-delay-128");
  assert.equal(B11_B16_RESOURCE_PATHS["v05.drop.wide"], "v0.5/formal/b11/drop-wide-128");
  assert.ok(B11_B16_RESOURCE_PATHS["v05.item.tongs.left"].includes("item-tongs-left"));
  assert.ok(B11_B16_RESOURCE_PATHS["v05.item.tongs.right"].includes("item-tongs-right"));
  assert.equal(B11_B16_RESOURCE_PATHS["v05.banner.chapter"], "v0.5/formal/b14/banner-chapter-128");
  assert.equal(B11_B16_RESOURCE_PATHS["v05.banner.lamps"], "v0.5/formal/b14/banner-lamps-128");
  assert.equal(B11_B16_RESOURCE_PATHS["v05.ui.setting.vibration"], "v0.5/formal/b16/setting-vibration-128");
  assert.equal(B11_B16_RESOURCE_PATHS["v05.ui.notice.error"], "v0.5/formal/b16/notice-error-128");
});

test("all 168 formal engine PNGs exist with correct dimensions and nearest-filtered metadata", () => {
  const registeredFiles = new Set();
  const uuids = new Set();
  for (const [id, resourcePath] of Object.entries(B11_B16_RESOURCE_PATHS)) {
    const background = BACKGROUND_IDS.includes(id);
    assert.ok(resourcePath.endsWith(background ? "-720x1280" : "-128"), id + " primary variant");
    for (const size of sizesFor(id)) {
      const relative = gameFileOf(resourcePath, size);
      registeredFiles.add(relative);
      assert.ok(fs.existsSync(path.join(ROOT, relative)), id + " " + relative);
      const info = pngSize(relative);
      assert.equal(info.colorType, 6, relative + " RGBA");
      const expectedDims = manifestDims.get(relative);
      if (expectedDims) {
        assert.deepEqual([info.width, info.height], expectedDims, relative);
      } else if (size === "720x1280") {
        assert.deepEqual([info.width, info.height], [720, 1280], relative);
      } else if (batchOf(resourcePath) === "b15" && path.basename(relative).startsWith("skin-")) {
        // B15 皮肤条为等比长条：宽=标称尺寸，高小于等于宽
        assert.equal(info.width, Number(size), relative + " width");
        assert.ok(info.height > 0 && info.height <= info.width, relative + " strip height");
      } else {
        assert.deepEqual([info.width, info.height], [Number(size), Number(size)], relative);
      }
      const meta = JSON.parse(fs.readFileSync(path.join(ROOT, relative + ".meta"), "utf8"));
      assert.equal(meta.importer, "image", relative + " importer");
      assert.equal(meta.subMetas["6c48a"].userData.minfilter, "nearest", relative + " minfilter");
      assert.equal(meta.subMetas["6c48a"].userData.magfilter, "nearest", relative + " magfilter");
      assert.equal(meta.subMetas["6c48a"].userData.mipfilter, "none", relative + " mipfilter");
      assert.equal(meta.userData.hasAlpha, true, relative + " hasAlpha");
      assert.ok(!uuids.has(meta.uuid), relative + " duplicate uuid");
      uuids.add(meta.uuid);
    }
  }
  assert.equal(registeredFiles.size, 168);
  assert.equal(uuids.size, 168);

  for (const batch of Object.keys(expectedCounts)) {
    const dir = path.join(ROOT, "game/assets/v05/formal", batch);
    const pngs = fs.readdirSync(dir).filter((name) => name.endsWith(".png")).map((name) => "game/assets/v05/formal/" + batch + "/" + name);
    assert.equal(pngs.length, expectedPngCounts[batch], batch + " game PNG count");
    for (const png of pngs) assert.ok(registeredFiles.has(png), png + " 未登记在 B11_B16_RESOURCE_PATHS");
    assert.ok(fs.existsSync(path.join(ROOT, "game/assets/v05/formal", batch + ".meta")), batch + " folder meta");
  }
  const bundleMeta = JSON.parse(fs.readFileSync(path.join(ROOT, "game/assets/scripts/data/asset-bundles-b11-b16.ts.meta"), "utf8"));
  assert.equal(bundleMeta.importer, "typescript");
});

test("processed copies, hashes and source boxes stay consistent for retained batches (b15 processed removed 2026-12-14)", () => {
  for (const batch of PROCESSED_BATCHES) {
    const manifestPath = path.join(ROOT, "assets-source/furnace-fire/assets/asset-batch-20261209/processed", batch, "manifest.json");
    const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
    assert.equal(manifest.logicalAssets, expectedCounts[batch], batch + " logicalAssets");
    assert.equal(manifest.files.length, expectedPngCounts[batch], batch + " files count");
    assert.ok(fs.existsSync(path.join(ROOT, "assets-source/furnace-fire/assets/asset-batch-20261209/processed", batch, "contact-sheet.png")), batch + " contact sheet");

    const sourcePng = fs.readFileSync(path.join(ROOT, manifest.source));
    const width = sourcePng.readUInt32BE(16);
    const height = sourcePng.readUInt32BE(20);
    for (const asset of manifest.assets) {
      assert.equal(B11_B16_FALLBACKS[asset.id], asset.fallback, asset.id + " fallback drift");
      const [left, top, right, bottom] = asset.sourceBox;
      assert.ok(left >= 0 && top >= 0 && right <= width && bottom <= height && left < right && top < bottom, asset.id + " source box");
    }
    for (const file of manifest.files) {
      const game = fs.readFileSync(path.join(ROOT, file.game));
      const source = fs.readFileSync(path.join(ROOT, file.source));
      assert.equal(sha256(game), file.sha256, file.game + " sha256");
      assert.equal(game.length, file.bytes, file.game + " bytes");
      assert.deepEqual(source, game, file.source + " copy");
    }
  }

  assert.ok(!fs.existsSync(path.join(ROOT, "assets-source/furnace-fire/assets/asset-batch-20261209/processed/b15")), "B15 processed 已按 2026-12-14 清理移除");
  assert.ok(fs.existsSync(path.join(ROOT, "assets-source/furnace-fire/assets/asset-batch-20261209/B15-batch-sheet.png")), "B15 raw batch sheet retained");
});

test("three page-scale assets expose 720x1280 backgrounds", () => {
  const backgrounds = Object.entries(B11_B16_RESOURCE_PATHS)
    .filter(([, resourcePath]) => resourcePath.endsWith("-720x1280"))
    .map(([id]) => id)
    .sort();
  assert.deepEqual(backgrounds, [...BACKGROUND_IDS].sort());
  for (const id of BACKGROUND_IDS) {
    const resourcePath = B11_B16_RESOURCE_PATHS[id];
    assert.ok(resourcePath.endsWith("-720x1280"), id);
    const relative = gameFileOf(resourcePath, "720x1280");
    assert.deepEqual([pngSize(relative).width, pngSize(relative).height], [720, 1280], id);
  }
});
