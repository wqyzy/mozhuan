import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";
import {
  B17_B18_RESOURCE_PATHS,
  B17_B18_FALLBACKS,
  B17_B18_BALL_IDS,
  B17_B18_PADDLE_IDS,
  B17_B18_FX_IDS,
} from "../game/assets/scripts/data/asset-bundles-b17-b18.ts";
import { V05_RESOURCE_PATHS } from "../game/assets/scripts/data/asset-manifest.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const EXPECTED_IDS = [
  ...B17_B18_BALL_IDS,
  "v05.fx.split",
  "v05.fx.echo-combo",
  "v05.fx.first-shield",
  "v05.fx.ball-trail-aura",
  ...B17_B18_PADDLE_IDS,
  "v05.fx.paddle-perfect",
  "v05.fx.paddle-shield",
  "v05.fx.paddle-wide",
  "v05.fx.paddle-hit-recover",
];
const SIZES = [32, 64, 128];

function decodePng(buffer) {
  assert.deepEqual([...buffer.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10]);
  let offset = 8;
  let width;
  let height;
  let colorType;
  let bitDepth;
  let interlace;
  const idat = [];
  while (offset < buffer.length) {
    const length = buffer.readUInt32BE(offset);
    const type = buffer.toString("ascii", offset + 4, offset + 8);
    const data = buffer.subarray(offset + 8, offset + 8 + length);
    if (type === "IHDR") {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      bitDepth = data[8];
      colorType = data[9];
      interlace = data[12];
    } else if (type === "IDAT") {
      idat.push(data);
    }
    offset += length + 12;
  }
  assert.equal(bitDepth, 8);
  assert.equal(colorType, 6, "expected RGBA");
  assert.equal(interlace, 0, "expected non-interlaced PNG");
  const raw = zlib.inflateSync(Buffer.concat(idat));
  const stride = width * 4;
  const pixels = Buffer.alloc(stride * height);
  const paeth = (a, b, c) => {
    const p = a + b - c;
    const pa = Math.abs(p - a);
    const pb = Math.abs(p - b);
    const pc = Math.abs(p - c);
    return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
  };
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)];
    assert.ok(filter <= 4, "unsupported PNG filter");
    for (let x = 0; x < stride; x++) {
      const index = y * stride + x;
      const left = x >= 4 ? pixels[index - 4] : 0;
      const up = y > 0 ? pixels[index - stride] : 0;
      const upperLeft = y > 0 && x >= 4 ? pixels[index - stride - 4] : 0;
      const predictor = filter === 1 ? left : filter === 2 ? up : filter === 3 ? Math.floor((left + up) / 2) : filter === 4 ? paeth(left, up, upperLeft) : 0;
      pixels[index] = (raw[y * (stride + 1) + 1 + x] + predictor) & 255;
    }
  }
  let transparent = 0;
  let opaque = 0;
  const colors = new Set();
  for (let i = 0; i < pixels.length; i += 4) {
    if (pixels[i + 3] === 0) transparent++;
    else {
      colors.add(pixels[i] + "," + pixels[i + 1] + "," + pixels[i + 2]);
      if (pixels[i + 3] === 255) opaque++;
    }
  }
  return { width, height, pixels, transparent, opaque, colors: colors.size };
}

function gamePathOf(resourcePath, size) {
  const base = resourcePath.replace(/-128$/, "");
  return path.join(ROOT, "game/assets", base.replace(/^v0\.5\//, "v05/") + "-" + size + ".png");
}

test("B17/B18 expose 20 stable ids across balls, paddles and effects", () => {
  assert.deepEqual(Object.keys(B17_B18_RESOURCE_PATHS).sort(), [...EXPECTED_IDS].sort());
  assert.equal(B17_B18_BALL_IDS.length, 6);
  assert.equal(B17_B18_PADDLE_IDS.length, 6);
  assert.equal(B17_B18_FX_IDS.length, 8);
  assert.equal(new Set(EXPECTED_IDS).size, 20);
});

test("B17/B18 保留 6 球 + 6 挡板 128px 图标，8 个旧特效已清理", () => {
  const batches = { b17: 0, b18: 0 };
  for (const [id, resourcePath] of Object.entries(B17_B18_RESOURCE_PATHS)) {
    assert.match(resourcePath, /^v0\.5\/formal\/b1[78]\/.+-128$/);
    if (B17_B18_FX_IDS.includes(id)) {
      assert.equal(V05_RESOURCE_PATHS[id], undefined, id + " fx cleaned");
      continue;
    }
    const diskPath = resourcePath.replace(/^v0\.5/, "v05");
    assert.ok(fs.existsSync(path.join(ROOT, "game/assets", diskPath + ".png")), id);
    assert.equal(V05_RESOURCE_PATHS[id], resourcePath, id);
    assert.equal(typeof B17_B18_FALLBACKS[id], "string", id + " fallback");
    const batch = resourcePath.match(/\/formal\/(b1[78])\//)[1];
    batches[batch]++;
  }
  assert.deepEqual(batches, { b17: 6, b18: 6 });
  assert.deepEqual(Object.keys(B17_B18_FALLBACKS).sort(), [...EXPECTED_IDS].sort());
});

test("12 retained formal 128px PNGs have correct dimensions, alpha and <=96 colors", () => {
  let count = 0;
  for (const [id, resourcePath] of Object.entries(B17_B18_RESOURCE_PATHS)) {
    if (B17_B18_FX_IDS.includes(id)) continue;
    for (const size of [128]) {
      const file = gamePathOf(resourcePath, size);
      assert.ok(fs.existsSync(file), file);
      const png = decodePng(fs.readFileSync(file));
      assert.equal(png.width, size, path.basename(file));
      assert.equal(png.height, size, path.basename(file));
      assert.ok(png.transparent > 0, path.basename(file) + " transparent background");
      assert.ok(png.opaque > 0, path.basename(file) + " visible object");
      assert.ok(png.colors <= 96, path.basename(file) + " palette");
      count++;
    }
  }
  assert.equal(count, 12);
});

test("12 retained texture metas are unique, alpha-enabled and nearest filtered (32/64 cleaned)", () => {
  const uuids = new Set();
  for (const [id, resourcePath] of Object.entries(B17_B18_RESOURCE_PATHS)) {
    if (B17_B18_FX_IDS.includes(id)) continue;
    for (const size of [128]) {
      const file = gamePathOf(resourcePath, size);
      const meta = JSON.parse(fs.readFileSync(file + ".meta", "utf8"));
      assert.equal(meta.importer, "image", path.basename(file) + " importer");
      assert.equal(meta.userData.hasAlpha, true, path.basename(file) + " hasAlpha");
      assert.equal(meta.subMetas["6c48a"].userData.minfilter, "nearest", path.basename(file) + " minfilter");
      assert.equal(meta.subMetas["6c48a"].userData.magfilter, "nearest", path.basename(file) + " magfilter");
      assert.equal(meta.subMetas["6c48a"].userData.mipfilter, "none", path.basename(file) + " mipfilter");
      assert.ok(!uuids.has(meta.uuid), "duplicate uuid " + meta.uuid);
      uuids.add(meta.uuid);
    }
  }
  assert.equal(uuids.size, 12);

  for (const batch of ["b17", "b18"]) {
    const folderMeta = path.join(ROOT, "game/assets/v05/formal/" + batch + "/" + batch + ".meta");
    assert.ok(fs.existsSync(folderMeta), batch + " folder meta");
    assert.equal(JSON.parse(fs.readFileSync(folderMeta, "utf8")).importer, "directory");
  }
  const tsMeta = JSON.parse(fs.readFileSync(path.join(ROOT, "game/assets/scripts/data/asset-bundles-b17-b18.ts.meta"), "utf8"));
  assert.equal(tsMeta.importer, "typescript");
  assert.match(tsMeta.uuid, /^[0-9a-f-]{36}$/);
});

test("2026-12-14 cleanup state: B17 processed removed with raw sheet kept, B18 raw and processed sources removed", () => {
  const batchDir = path.join(ROOT, "assets-source/furnace-fire/assets/asset-batch-20261209");
  assert.ok(!fs.existsSync(path.join(batchDir, "processed/b17/manifest.json")), "B17 processed 已按 2026-12-14 清理移除");
  assert.ok(!fs.existsSync(path.join(batchDir, "processed/b17/contact-sheet.png")), "B17 contact sheet 已移除");
  assert.ok(fs.existsSync(path.join(batchDir, "B17-batch-sheet.png")), "B17 raw batch sheet retained");
  assert.ok(!fs.existsSync(path.join(batchDir, "B18-batch-sheet.png")), "B18 raw batch sheet 已按 2026-12-14 清理移除");
});
