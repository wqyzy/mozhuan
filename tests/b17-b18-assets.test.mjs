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
const REPORT = path.join(ROOT, "_temp/b17-b18-report.json");
const TEST_COUNT = 8;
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

function readJson(relative) {
  return JSON.parse(fs.readFileSync(path.join(ROOT, relative), "utf8"));
}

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

test("B17/B18 expose 20 stable ids across balls, paddles and effects", () => {
  assert.deepEqual(Object.keys(B17_B18_RESOURCE_PATHS).sort(), [...EXPECTED_IDS].sort());
  assert.equal(B17_B18_BALL_IDS.length, 6);
  assert.equal(B17_B18_PADDLE_IDS.length, 6);
  assert.equal(B17_B18_FX_IDS.length, 8);
  assert.equal(new Set(EXPECTED_IDS).size, 20);
});

test("B17/B18 paths use formal 128px assets and every fallback resolves", () => {
  for (const [id, resourcePath] of Object.entries(B17_B18_RESOURCE_PATHS)) {
    assert.match(resourcePath, /^v0\.5\/formal\/b1[78]\/.+-128$/);
    const diskPath = resourcePath.replace(/^v0\.5/, "v05");
    assert.ok(fs.existsSync(path.join(ROOT, "game/assets", diskPath + ".png")), id);
    const fallback = B17_B18_FALLBACKS[id];
    assert.equal(typeof fallback, "string", id + " fallback");
    assert.ok(V05_RESOURCE_PATHS[fallback], id + " unresolved fallback " + fallback);
  }
  assert.deepEqual(Object.keys(B17_B18_FALLBACKS).sort(), [...EXPECTED_IDS].sort());
  for (const batch of ["b17", "b18"]) {
    const manifest = readJson("assets-source/furnace-fire/assets/asset-batch-20261209/processed/" + batch + "/manifest.json");
    for (const record of manifest.files) assert.equal(record.fallback, B17_B18_FALLBACKS[record.id], record.id + " fallback drift");
  }
});

test("all 60 formal PNG variants have correct dimensions, alpha and <=96 colors", () => {
  for (const batch of ["b17", "b18"]) {
    const manifest = readJson("assets-source/furnace-fire/assets/asset-batch-20261209/processed/" + batch + "/manifest.json");
    assert.equal(manifest.files.length, 30);
    for (const record of manifest.files) {
      const png = decodePng(fs.readFileSync(path.join(ROOT, record.game)));
      assert.equal(png.width, record.size, record.game);
      assert.equal(png.height, record.size, record.game);
      assert.ok(png.transparent > 0, record.game + " transparent background");
      assert.ok(png.opaque > 0, record.game + " visible object");
      assert.ok(png.colors <= 96, record.game + " palette");
    }
  }
});

test("processed source PNGs are byte-identical to formal Cocos PNGs", () => {
  for (const batch of ["b17", "b18"]) {
    const manifest = readJson("assets-source/furnace-fire/assets/asset-batch-20261209/processed/" + batch + "/manifest.json");
    for (const record of manifest.files) {
      assert.deepEqual(fs.readFileSync(path.join(ROOT, record.source)), fs.readFileSync(path.join(ROOT, record.game)), record.slug);
    }
  }
});

test("60 texture metas are unique, alpha-enabled and nearest filtered", () => {
  const uuids = new Set();
  for (const batch of ["b17", "b18"]) {
    const manifest = readJson("assets-source/furnace-fire/assets/asset-batch-20261209/processed/" + batch + "/manifest.json");
    for (const record of manifest.files) {
      const meta = readJson(record.meta);
      assert.equal(meta.importer, "image");
      assert.equal(meta.userData.hasAlpha, true);
      assert.equal(meta.subMetas["6c48a"].userData.minfilter, "nearest");
      assert.equal(meta.subMetas["6c48a"].userData.magfilter, "nearest");
      assert.equal(meta.subMetas["6c48a"].userData.mipfilter, "none");
      assert.ok(!uuids.has(meta.uuid), "duplicate uuid " + meta.uuid);
      uuids.add(meta.uuid);
    }
  }
  assert.equal(uuids.size, 60);
});

test("B18 label areas are excluded and B17 lower-row mapping follows visible objects", () => {
  const b17 = readJson("assets-source/furnace-fire/assets/asset-batch-20261209/processed/b17/manifest.json");
  const b18 = readJson("assets-source/furnace-fire/assets/asset-batch-20261209/processed/b18/manifest.json");
  const b17Assets = b17.files.filter((record) => record.size === 128);
  const b18Assets = b18.files.filter((record) => record.size === 128);
  assert.deepEqual(b17Assets.map((record) => record.id), [
    "v05.ball.ember", "v05.ball.bluestone", "v05.ball.gold", "v05.ball.starfire", "v05.ball.echo",
    "v05.fx.split", "v05.fx.echo-combo", "v05.fx.first-shield", "v05.fx.ball-trail-aura", "v05.ball.undying",
  ]);
  assert.deepEqual(b17Assets[5].sourceBox, [70, 928, 429, 1626]);
  assert.deepEqual(b17Assets[9].sourceBox, [2066, 928, 2425, 1626]);
  for (const record of b18Assets) {
    assert.ok(record.sourceBox[1] >= 160, record.id + " crop enters Chinese label area");
    assert.match(record.cleaning, /labels excluded/);
  }
  assert.equal(b18.labelCleanup, "top 160px excluded from every B18 cell");
});

test("folder metadata, TypeScript metadata, contact sheets and manifests exist", () => {
  for (const batch of ["b17", "b18"]) {
    assert.ok(fs.existsSync(path.join(ROOT, "game/assets/v05/formal/" + batch + "/" + batch + ".meta")));
    assert.ok(fs.existsSync(path.join(ROOT, "assets-source/furnace-fire/assets/asset-batch-20261209/processed/" + batch + "/contact-sheet.png")));
    assert.ok(fs.existsSync(path.join(ROOT, "assets-source/furnace-fire/assets/asset-batch-20261209/processed/" + batch + "/manifest.json")));
  }
  const tsMeta = readJson("game/assets/scripts/data/asset-bundles-b17-b18.ts.meta");
  assert.equal(tsMeta.importer, "typescript");
  assert.match(tsMeta.uuid, /^[0-9a-f-]{36}$/);
});

test("JSON report reconciles counts, mapping corrections, gaps and written files", () => {
  const report = readJson("_temp/b17-b18-report.json");
  assert.deepEqual(report.counts, {
    logicalAssets: 20,
    pngVariants: 60,
    gamePngMetaPairs: 60,
    b17Assets: 10,
    b18Assets: 10,
    ballTypes: 6,
    paddleTypes: 6,
    effects: 8,
  });
  assert.equal(report.mappingCorrections.length, 2);
  assert.ok(report.knownGaps.length >= 5);
  assert.deepEqual(report.sizes, [32, 64, 128]);
  const written = report.batches.flatMap((batch) => batch.writtenFiles);
  assert.equal(new Set(written).size, written.length);
  for (const relative of written) assert.ok(fs.existsSync(path.join(ROOT, relative)), relative);
  assert.equal(report.actualWrittenFiles.length, 192);
  assert.equal(new Set(report.actualWrittenFiles).size, 192);
  const allowedScopes = [
    "scripts/process-b17-b18-assets.py",
    "assets-source/furnace-fire/assets/asset-batch-20261209/processed/b17",
    "assets-source/furnace-fire/assets/asset-batch-20261209/processed/b18",
    "game/assets/v05/formal/b17",
    "game/assets/v05/formal/b18",
    "game/assets/scripts/data/asset-bundles-b17-b18.ts",
    "game/assets/scripts/data/asset-bundles-b17-b18.ts.meta",
    "tests/b17-b18-assets.test.mjs",
    "docs/validation/2026-12-10-b17-b18-assets-validation.md",
    "_temp/b17-b18-report.json",
  ];
  for (const relative of report.actualWrittenFiles) {
    assert.ok(fs.existsSync(path.join(ROOT, relative)), relative);
    assert.ok(allowedScopes.some((scope) => relative === scope || relative.startsWith(scope + "/")), "out of scope: " + relative);
  }
});

process.on("exit", (code) => {
  const report = readJson("_temp/b17-b18-report.json");
  report.tests = {
    status: code === 0 ? "pass" : "fail",
    nodeTest: "tests/b17-b18-assets.test.mjs",
    command: "node --test tests/b17-b18-assets.test.mjs",
    exitCode: code,
    passed: code === 0 ? TEST_COUNT : null,
    total: TEST_COUNT,
  };
  fs.writeFileSync(REPORT, JSON.stringify(report, null, 2) + "\n", "utf8");
});
