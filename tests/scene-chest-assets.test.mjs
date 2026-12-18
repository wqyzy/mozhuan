import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";
import { V05_RESOURCE_PATHS } from "../game/assets/scripts/data/asset-manifest.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SOURCE_DIR = path.join(ROOT, "assets-source/furnace-fire/ui/scene-chests-20261215");
const GAME_DIR = path.join(ROOT, "game/assets/v05/formal/chests-b19");
const TIERS = ["bronze", "silver", "gold"];
const STATES = ["closed", "open"];

function decodeRgbaPng(file) {
  const buffer = fs.readFileSync(file);
  assert.deepEqual([...buffer.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10], "PNG signature: " + file);
  let offset = 8;
  let width = 0;
  let height = 0;
  let bitDepth = 0;
  let colorType = 0;
  let interlace = 0;
  const chunks = [];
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
    } else if (type === "IDAT") chunks.push(data);
    offset += 12 + length;
  }
  assert.equal(bitDepth, 8, "8-bit PNG: " + file);
  assert.equal(colorType, 6, "RGBA PNG: " + file);
  assert.equal(interlace, 0, "non-interlaced PNG: " + file);
  const stride = width * 4;
  const inflated = zlib.inflateSync(Buffer.concat(chunks));
  assert.equal(inflated.length, height * (stride + 1));
  const pixels = Buffer.alloc(width * height * 4);
  const paeth = (a, b, c) => {
    const p = a + b - c;
    const pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
    return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
  };
  for (let y = 0; y < height; y += 1) {
    const filter = inflated[y * (stride + 1)];
    const row = y * (stride + 1) + 1;
    for (let x = 0; x < stride; x += 1) {
      const raw = inflated[row + x];
      const left = x >= 4 ? pixels[y * stride + x - 4] : 0;
      const up = y > 0 ? pixels[(y - 1) * stride + x] : 0;
      const upLeft = x >= 4 && y > 0 ? pixels[(y - 1) * stride + x - 4] : 0;
      let value = raw;
      if (filter === 1) value = (raw + left) & 255;
      else if (filter === 2) value = (raw + up) & 255;
      else if (filter === 3) value = (raw + Math.floor((left + up) / 2)) & 255;
      else if (filter === 4) value = (raw + paeth(left, up, upLeft)) & 255;
      else assert.equal(filter, 0);
      pixels[y * stride + x] = value;
    }
  }
  return { width, height, pixels };
}

function pixelAt(image, x, y) {
  const offset = (y * image.width + x) * 4;
  return [...image.pixels.subarray(offset, offset + 4)];
}

test("six chest assets are registered, RGBA, transparent and 4x nearest-neighbor pixel art", () => {
  const seenHashes = new Set();
  for (const tier of TIERS) {
    for (const state of STATES) {
      const id = `v05.ui.chest.${tier}.${state}`;
      const name = `scene-chest-${tier}-${state}`;
      assert.equal(V05_RESOURCE_PATHS[id], `v0.5/formal/chests-b19/${name}`, id);
      const gameFile = path.join(GAME_DIR, name + ".png");
      const sourceFile = path.join(SOURCE_DIR, name + ".png");
      assert.ok(fs.existsSync(gameFile), gameFile);
      assert.ok(fs.existsSync(sourceFile), sourceFile);
      assert.deepEqual(fs.readFileSync(gameFile), fs.readFileSync(sourceFile), "source and game copy match");
      const image = decodeRgbaPng(gameFile);
      assert.deepEqual([image.width, image.height], [288, 240], name);
      for (const [x, y] of [[0, 0], [287, 0], [0, 239], [287, 239]]) {
        assert.equal(pixelAt(image, x, y)[3], 0, `${name} corner ${x},${y} transparent`);
      }
      let opaque = 0;
      let translucent = 0;
      for (let by = 0; by < 60; by += 1) {
        for (let bx = 0; bx < 72; bx += 1) {
          const expected = pixelAt(image, bx * 4, by * 4);
          for (let dy = 0; dy < 4; dy += 1) {
            for (let dx = 0; dx < 4; dx += 1) {
              assert.deepEqual(pixelAt(image, bx * 4 + dx, by * 4 + dy), expected, `${name} 4x pixel block at ${bx},${by}`);
            }
          }
        }
      }
      for (let i = 3; i < image.pixels.length; i += 4) {
        if (image.pixels[i] === 255) opaque += 1;
        else if (image.pixels[i] > 0) translucent += 1;
      }
      assert.ok(opaque / (image.width * image.height) > 0.25, name + " has a substantial opaque chest silhouette");
      assert.ok(translucent > 0, name + " keeps a soft ground shadow");
      const hash = fs.readFileSync(gameFile).toString("base64");
      assert.ok(!seenHashes.has(hash), name + " must not duplicate another state or tier");
      seenHashes.add(hash);
      const meta = JSON.parse(fs.readFileSync(gameFile + ".meta", "utf8"));
      assert.equal(meta.userData.type, "texture", name + " loads as texture");
      assert.equal(meta.userData.hasAlpha, true, name + " keeps alpha");
      assert.equal(meta.subMetas["6c48a"].uuid, meta.uuid + "@6c48a", name + " texture UUID");
      assert.equal(meta.userData.redirect, meta.uuid + "@6c48a", name + " texture redirect");
      assert.equal(meta.subMetas["6c48a"].userData.minfilter, "nearest");
      assert.equal(meta.subMetas["6c48a"].userData.magfilter, "nearest");
    }
  }
  assert.equal(seenHashes.size, 6);
});

test("closed and open chests differ across the center and the raised lid while sharing the base silhouette", () => {
  for (const tier of TIERS) {
    const closed = decodeRgbaPng(path.join(GAME_DIR, `scene-chest-${tier}-closed.png`));
    const open = decodeRgbaPng(path.join(GAME_DIR, `scene-chest-${tier}-open.png`));
    let differentTop = 0;
    let differentBottom = 0;
    for (let y = 10; y < 100; y += 4) {
      for (let x = 40; x < 248; x += 4) {
        if (pixelAt(closed, x, y).join(",") !== pixelAt(open, x, y).join(",")) differentTop += 1;
      }
    }
    for (let y = 128; y < 216; y += 4) {
      for (let x = 64; x < 224; x += 4) {
        if (pixelAt(closed, x, y).join(",") !== pixelAt(open, x, y).join(",")) differentBottom += 1;
      }
    }
    assert.ok(differentTop > 500, `${tier} raised lid and glow are visually distinct from the closed lid`);
    assert.ok(differentBottom > 20, `${tier} open chest changes the clasp / treasure area`);
    const closedHeights = [];
    for (let x = 80; x < 220; x += 16) {
      let top = -1;
      for (let y = 0; y < closed.height; y += 1) {
        if (pixelAt(closed, x, y)[3] > 128) { top = y; break; }
      }
      closedHeights.push(top);
    }
    assert.ok(closedHeights.every((value) => value > 20), `${tier} closed chest is drawn in the upper body, not left blank`);
  }
});

test("bronze, silver and gold palettes are clearly different", () => {
  const averages = {};
  for (const tier of TIERS) {
    const image = decodeRgbaPng(path.join(GAME_DIR, `scene-chest-${tier}-closed.png`));
    let red = 0, green = 0, blue = 0, count = 0;
    for (let i = 0; i < image.pixels.length; i += 4) {
      if (image.pixels[i + 3] < 200) continue;
      red += image.pixels[i]; green += image.pixels[i + 1]; blue += image.pixels[i + 2]; count += 1;
    }
    averages[tier] = { red: red / count, green: green / count, blue: blue / count };
  }
  assert.ok(averages.silver.blue > averages.bronze.blue + 25, "silver is visibly cooler/bluer than bronze");
  assert.ok(averages.gold.red > averages.silver.red + 30, "gold is visibly warmer than silver");
  assert.ok(averages.gold.green > averages.bronze.green + 10, "gold is brighter/yellower than bronze");
});

test("source manifest, contact sheet and Cocos folder metadata are present", () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(SOURCE_DIR, "manifest.json"), "utf8"));
  assert.deepEqual(manifest.logicalGrid, [72, 60]);
  assert.equal(manifest.scale, 4);
  assert.equal(manifest.assets.length, 6);
  assert.ok(fs.existsSync(path.join(SOURCE_DIR, "contact-sheet.png")));
  assert.ok(fs.existsSync(path.join(GAME_DIR, "..", "chests-b19.meta")));
});
