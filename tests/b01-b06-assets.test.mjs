import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { B01_B06_RESOURCE_PATHS, B01_B06_FALLBACKS } from "../game/assets/scripts/data/asset-bundles-b01-b06.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const BATCHES = ["B01", "B02", "B03", "B06"];
const PROCESSED_BATCHES = ["B01", "B03", "B06"];
const EXPECTED_COUNTS = { B01: 20, B02: 40, B03: 30, B06: 30 };

// 2026-12-14 用户确认清理 B02/B15/B17 processed 切割副本（只保留原始批次样张），
// 因此 B02 的 processed manifest 已不存在；B02 直接核对游戏侧 40 张正式素材与 TS 映射。
const PROCESSED_REMOVED = new Set(["B02"]);

function sha256(buffer) {
  return createHash("sha256").update(buffer).digest("hex");
}

function readManifest(batch) {
  const relative = "assets-source/furnace-fire/assets/asset-batch-20261209/processed/" + batch.toLowerCase() + "/manifest.json";
  const full = path.join(ROOT, relative);
  return fs.existsSync(full) ? JSON.parse(fs.readFileSync(full, "utf8")) : null;
}

function listGamePngs(batch) {
  const dir = path.join(ROOT, "game/assets/v05/formal", batch.toLowerCase());
  return fs.readdirSync(dir).filter((name) => name.endsWith(".png")).sort();
}

function decodePng(buffer) {
  assert.deepEqual([...buffer.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10], "PNG signature");
  let offset = 8;
  let width = 0;
  let height = 0;
  let colorType = 0;
  const idat = [];
  while (offset < buffer.length) {
    const length = buffer.readUInt32BE(offset);
    const type = buffer.toString("ascii", offset + 4, offset + 8);
    const data = buffer.subarray(offset + 8, offset + 8 + length);
    if (type === "IHDR") {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      colorType = data[9];
    } else if (type === "IDAT") {
      idat.push(data);
    }
    offset += 12 + length;
  }
  const channels = colorType === 6 ? 4 : colorType === 2 ? 3 : 0;
  assert.ok(channels > 0, "unsupported PNG color type " + colorType);
  const raw = zlib.inflateSync(Buffer.concat(idat));
  const rowBytes = width * channels;
  const pixels = Buffer.alloc(rowBytes * height);
  let source = 0;
  for (let y = 0; y < height; y++) {
    const filter = raw[source++];
    const rowStart = y * rowBytes;
    for (let x = 0; x < rowBytes; x++) {
      const value = raw[source++];
      const left = x >= channels ? pixels[rowStart + x - channels] : 0;
      const up = y > 0 ? pixels[rowStart - rowBytes + x] : 0;
      const upperLeft = y > 0 && x >= channels ? pixels[rowStart - rowBytes + x - channels] : 0;
      let predictor = 0;
      if (filter === 1) predictor = left;
      else if (filter === 2) predictor = up;
      else if (filter === 3) predictor = Math.floor((left + up) / 2);
      else if (filter === 4) {
        const p = left + up - upperLeft;
        const pa = Math.abs(p - left);
        const pb = Math.abs(p - up);
        const pc = Math.abs(p - upperLeft);
        predictor = pa <= pb && pa <= pc ? left : pb <= pc ? up : upperLeft;
      } else assert.equal(filter, 0, "PNG filter");
      pixels[rowStart + x] = (value + predictor) & 255;
    }
  }
  return { width, height, channels, pixels };
}

function inspectPixels(decoded) {
  const colors = new Set();
  let transparent = 0;
  let opaque = 0;
  for (let i = 0; i < decoded.pixels.length; i += decoded.channels) {
    if (decoded.channels === 4) {
      const alpha = decoded.pixels[i + 3];
      if (alpha === 0) transparent++;
      if (alpha > 0) {
        opaque++;
        colors.add((decoded.pixels[i] << 24) | (decoded.pixels[i + 1] << 16) | (decoded.pixels[i + 2] << 8) | alpha);
      }
    } else {
      opaque++;
      colors.add((decoded.pixels[i] << 16) | (decoded.pixels[i + 1] << 8) | decoded.pixels[i + 2]);
    }
  }
  return { colors: colors.size, transparent, opaque };
}

for (const batch of PROCESSED_BATCHES) {
  test(batch + " processed manifest, resource mapping, PNG metadata and size matrix", () => {
    const manifest = readManifest(batch);
    assert.ok(manifest, batch + " processed manifest (仅 B02 已按 2026-12-14 清理移除)");
    assert.equal(manifest.assets.length, 10);
    assert.equal(manifest.files.length, EXPECTED_COUNTS[batch]);
    assert.equal(new Set(manifest.assets.map((asset) => asset.id)).size, 10);

    for (const asset of manifest.assets) {
      assert.ok(B01_B06_RESOURCE_PATHS[asset.id], asset.id + " path");
      assert.ok(B01_B06_FALLBACKS[asset.id], asset.id + " fallback");
      assert.equal(B01_B06_RESOURCE_PATHS[asset.id], "v0.5/formal/" + batch.toLowerCase() + "/" + path.basename(asset.primary, ".png"));
      assert.equal(B01_B06_FALLBACKS[asset.id], asset.fallback);
    }

    const uuids = new Set();
    for (const file of manifest.files) {
      const gamePath = path.join(ROOT, file.game);
      const sourcePath = path.join(ROOT, file.source);
      assert.ok(fs.existsSync(gamePath), file.game);
      assert.ok(fs.existsSync(sourcePath), file.source);
      const png = fs.readFileSync(gamePath);
      const sourcePng = fs.readFileSync(sourcePath);
      assert.equal(sha256(png), file.sha256, file.game + " sha256");
      assert.deepEqual(png, sourcePng, file.game + " source copy");
      assert.ok(png.length < 512 * 1024, file.game + " under 512KiB");
      const decoded = decodePng(png);
      assert.equal(decoded.width, file.width, file.game + " width");
      assert.equal(decoded.height, file.height, file.game + " height");
      const { colors, transparent, opaque } = inspectPixels(decoded);
      assert.ok(colors <= 96, file.game + " palette " + colors);
      if (file.alpha) assert.ok(transparent > 0 && opaque > 0, file.game + " alpha range");
      else assert.equal(transparent, 0, file.game + " opaque background");
      const meta = JSON.parse(fs.readFileSync(gamePath + ".meta", "utf8"));
      assert.equal(meta.subMetas["6c48a"].userData.minfilter, "nearest", file.game + " minfilter");
      assert.equal(meta.subMetas["6c48a"].userData.magfilter, "nearest", file.game + " magfilter");
      assert.equal(meta.userData.hasAlpha, file.alpha, file.game + " hasAlpha");
      assert.ok(!uuids.has(meta.uuid), file.game + " unique uuid");
      uuids.add(meta.uuid);
    }

    for (const asset of manifest.assets) {
      const files = manifest.files.filter((file) => file.id === asset.id);
      if (batch === "B01") {
        assert.deepEqual(files.map((file) => file.sizeLabel).sort(), ["360x640", "720x1280"]);
        for (const file of files) {
          assert.equal(file.width, Number(file.sizeLabel.split("x")[0]));
          assert.equal(file.height, Number(file.sizeLabel.split("x")[1]));
        }
      } else {
        assert.deepEqual(files.map((file) => file.sizeLabel).sort(), ["128h", "32h", "64h"]);
        for (const file of files) {
          if (file.sizeLabel.endsWith("h")) assert.equal(file.height, Number(file.sizeLabel.slice(0, -1)));
          if (file.sizeLabel.endsWith("w")) assert.equal(file.width, Number(file.sizeLabel.slice(0, -1)));
        }
      }
    }

    assert.ok(fs.existsSync(path.join(ROOT, manifest.contactSheet)), batch + " contact sheet");
    assert.ok(fs.existsSync(path.join(ROOT, manifest.sourceCellReview)), batch + " source cell review");
    const folderMeta = path.join(ROOT, "game/assets/v05/formal", batch.toLowerCase() + ".meta");
    assert.ok(fs.existsSync(folderMeta), batch + " folder meta");
    assert.equal(JSON.parse(fs.readFileSync(folderMeta, "utf8")).importer, "directory");
  });
}

test("B02 formal game assets, metadata and module mapping (processed copy removed 2026-12-14)", () => {
  assert.ok(PROCESSED_REMOVED.has("B02"));
  assert.equal(readManifest("B02"), null, "B02 processed manifest 已按 2026-12-14 清理移除");

  const entries = Object.entries(B01_B06_RESOURCE_PATHS).filter(([, resourcePath]) => resourcePath.startsWith("v0.5/formal/b02/"));
  assert.equal(entries.length, 10);
  for (const [id, resourcePath] of entries) {
    assert.ok(B01_B06_FALLBACKS[id], id + " fallback");
    assert.match(resourcePath, /^v0\.5\/formal\/b02\/[a-z0-9-]+-720w$/, id + " primary 720w path");
  }

  const gameFiles = listGamePngs("b02");
  assert.equal(gameFiles.length, EXPECTED_COUNTS.B02);
  const uuids = new Set();
  for (const [id, resourcePath] of entries) {
    const base = resourcePath.slice("v0.5/formal/b02/".length).replace(/-720w$/, "");
    for (const suffix of ["32h", "64h", "128h", "720w"]) {
      const relative = "game/assets/v05/formal/b02/" + base + "-" + suffix + ".png";
      const full = path.join(ROOT, relative);
      assert.ok(fs.existsSync(full), id + " " + relative);
      const png = fs.readFileSync(full);
      assert.ok(png.length < 512 * 1024, relative + " under 512KiB");
      const decoded = decodePng(png);
      if (suffix === "720w") assert.equal(decoded.width, 720, relative + " width");
      else assert.equal(decoded.height, Number(suffix.slice(0, -1)), relative + " height");
      const { colors, transparent, opaque } = inspectPixels(decoded);
      assert.ok(colors <= 96, relative + " palette " + colors);
      const meta = JSON.parse(fs.readFileSync(full + ".meta", "utf8"));
      assert.equal(meta.subMetas["6c48a"].userData.minfilter, "nearest", relative + " minfilter");
      assert.equal(meta.subMetas["6c48a"].userData.magfilter, "nearest", relative + " magfilter");
      if (meta.userData.hasAlpha) assert.ok(transparent > 0 && opaque > 0, relative + " alpha range");
      else assert.equal(transparent, 0, relative + " opaque image");
      assert.ok(!uuids.has(meta.uuid), relative + " unique uuid");
      uuids.add(meta.uuid);
    }
  }
  assert.equal(uuids.size, EXPECTED_COUNTS.B02);

  const folderMeta = path.join(ROOT, "game/assets/v05/formal/b02.meta");
  assert.ok(fs.existsSync(folderMeta), "B02 folder meta");
  assert.equal(JSON.parse(fs.readFileSync(folderMeta, "utf8")).importer, "directory");
  assert.ok(
    fs.existsSync(path.join(ROOT, "assets-source/furnace-fire/assets/asset-batch-20261209/B02-batch-sheet.png")),
    "B02 raw batch sheet retained"
  );
});

test("B01/B02/B03/B06 module metadata and global counts", () => {
  const metaPath = path.join(ROOT, "game/assets/scripts/data/asset-bundles-b01-b06.ts.meta");
  assert.ok(fs.existsSync(metaPath));
  assert.equal(JSON.parse(fs.readFileSync(metaPath, "utf8")).importer, "typescript");
  assert.equal(Object.keys(B01_B06_RESOURCE_PATHS).length, 40);
  assert.equal(Object.keys(B01_B06_FALLBACKS).length, 40);
  const processedFiles = PROCESSED_BATCHES.reduce((sum, batch) => sum + readManifest(batch).files.length, 0);
  assert.equal(processedFiles + listGamePngs("B02").length, 120);
});
