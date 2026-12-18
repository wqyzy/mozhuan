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
const report = JSON.parse(fs.readFileSync(path.join(ROOT, "_temp/b11-b16-report.json"), "utf8"));
const expectedCounts = { b11: 14, b13: 10, b14: 10, b15: 10, b16: 11 };
const allowedPrefixes = ["v05.card.", "v05.drop.", "v05.item.", "v05.fx.", "v05.result.", "v05.tutorial.", "v05.layout.", "v05.banner.", "v05.codex.", "v05.skin.", "v05.ui."];

function pngInfo(relative) {
  const png = fs.readFileSync(path.join(ROOT, relative));
  assert.deepEqual([...png.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10], relative + " signature");
  return { png, width: png.readUInt32BE(16), height: png.readUInt32BE(20), colorType: png[25] };
}

test("B11-B16 report accounts for 55 visible objects and 168 engine PNGs", () => {
  assert.equal(report.logicalAssets, 55);
  assert.equal(report.gamePngFiles, 168);
  assert.equal(report.assets.length, 55);
  assert.equal(report.files.length, 168);
  assert.deepEqual(Object.fromEntries(Object.entries(report.counts).map(([batch, value]) => [batch, value.logicalAssets])), expectedCounts);
  assert.equal(new Set(report.assets.map((asset) => asset.id)).size, 55);
  for (const asset of report.assets) {
    assert.ok(allowedPrefixes.some((prefix) => asset.id.startsWith(prefix)), asset.id);
    assert.ok(asset.label && asset.suggestedIntegration && asset.knownGap, asset.id + " metadata");
    assert.equal(asset.files.length, asset.shape === "background" ? 4 : 3, asset.id + " variants");
  }
});

test("resource mapping and fallbacks cover every stable id", () => {
  const ids = Object.keys(B11_B16_RESOURCE_PATHS);
  assert.equal(ids.length, 55);
  assert.deepEqual([...ids].sort(), report.assets.map((asset) => asset.id).sort());
  assert.deepEqual(Object.keys(B11_B16_FALLBACKS).sort(), [...ids].sort());
  for (const id of ids) {
    assert.ok(B11_B16_RESOURCE_PATHS[id].startsWith("v0.5/formal/"), id);
    assert.ok(!B11_B16_RESOURCE_PATHS[id].endsWith(".png"), id + " must be extensionless");
    assert.ok(P0_RESOURCE_PATHS[B11_B16_FALLBACKS[id]], id + " fallback");
    assert.deepEqual(resolveB11B16Asset(id), { path: B11_B16_RESOURCE_PATHS[id], fallback: B11_B16_FALLBACKS[id] });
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
  const slow = report.assets.find((asset) => asset.id === "v05.drop.slow");
  const wide = report.assets.find((asset) => asset.id === "v05.drop.wide");
  assert.match(slow.knownGap, /钟/);
  assert.match(wide.knownGap, /木箱/);
});

test("all PNG variants have correct dimensions and RGBA color type", () => {
  for (const file of report.files) {
    const info = pngInfo(file.game);
    assert.equal(info.width, file.width, file.game);
    assert.equal(info.height, file.height, file.game);
    assert.equal(info.colorType, 6, file.game + " RGBA");
    assert.equal(info.png.length, file.bytes, file.game + " bytes");
    assert.equal(crypto.createHash("sha256").update(info.png).digest("hex"), file.sha256, file.game + " hash");
    if (file.size === "720x1280") {
      assert.deepEqual([info.width, info.height], [720, 1280], file.game);
    } else {
      assert.equal(info.width, file.size, file.game + " width variant");
    }
  }
});

test("engine PNGs are paired with nearest-filtered Cocos metadata", () => {
  const uuids = new Set();
  for (const file of report.files) {
    const metaPath = path.join(ROOT, file.game + ".meta");
    assert.ok(fs.existsSync(metaPath), metaPath);
    const meta = JSON.parse(fs.readFileSync(metaPath, "utf8"));
    assert.equal(meta.importer, "image");
    assert.equal(meta.subMetas["6c48a"].userData.minfilter, "nearest", file.game);
    assert.equal(meta.subMetas["6c48a"].userData.magfilter, "nearest", file.game);
    assert.equal(meta.subMetas["6c48a"].userData.mipfilter, "none", file.game);
    assert.equal(meta.userData.hasAlpha, true, file.game);
    assert.ok(!uuids.has(meta.uuid), file.game + " duplicate uuid");
    uuids.add(meta.uuid);
  }
  assert.equal(uuids.size, 168);
  for (const batch of Object.keys(expectedCounts)) {
    assert.ok(fs.existsSync(path.join(ROOT, "game/assets/v05/formal", batch, batch + ".meta")), batch + " folder meta");
  }
  const bundleMeta = JSON.parse(fs.readFileSync(path.join(ROOT, "game/assets/scripts/data/asset-bundles-b11-b16.ts.meta"), "utf8"));
  assert.equal(bundleMeta.importer, "typescript");
});

test("processed copies match engine files and source boxes stay in bounds", () => {
  for (const file of report.files) {
    const source = fs.readFileSync(path.join(ROOT, file.source));
    const game = fs.readFileSync(path.join(ROOT, file.game));
    assert.deepEqual(source, game, file.source + " copy");
  }
  for (const batch of Object.keys(expectedCounts)) {
    const manifestPath = path.join(ROOT, "assets-source/furnace-fire/assets/asset-batch-20261209/processed", batch, "manifest.json");
    const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
    assert.equal(manifest.logicalAssets, expectedCounts[batch]);
    assert.equal(manifest.files.length, report.counts[batch].pngFiles);
    assert.ok(fs.existsSync(path.join(ROOT, "assets-source/furnace-fire/assets/asset-batch-20261209/processed", batch, "contact-sheet.png")));
    const sourcePng = fs.readFileSync(path.join(ROOT, manifest.source));
    const width = sourcePng.readUInt32BE(16);
    const height = sourcePng.readUInt32BE(20);
    for (const asset of manifest.assets) {
      const [left, top, right, bottom] = asset.sourceBox;
      assert.ok(left >= 0 && top >= 0 && right <= width && bottom <= height && left < right && top < bottom, asset.id + " source box");
    }
  }
});

test("three page-scale assets expose 720x1280 backgrounds", () => {
  const backgrounds = report.assets.filter((asset) => asset.shape === "background");
  assert.deepEqual(backgrounds.map((asset) => asset.id).sort(), ["v05.result.fail", "v05.result.success", "v05.ui.share.card"]);
  for (const asset of backgrounds) {
    assert.ok(B11_B16_RESOURCE_PATHS[asset.id].endsWith("-720x1280"));
    assert.ok(asset.files.some((file) => file.size === "720x1280"));
  }
});
