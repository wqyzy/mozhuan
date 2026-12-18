import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { V05_RESOURCE_PATHS } from "../game/assets/scripts/data/asset-manifest.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SCENES = ["lantern-street", "ancient-temple", "farmstead", "embroidery-workshop", "ferry-crossing"];

test("scene cards use dedicated B01 landscape thumbnails instead of stretched portraits", () => {
  for (const scene of SCENES) {
    assert.equal(V05_RESOURCE_PATHS["v05.scene." + scene], "v0.5/formal/b01/scene-card-" + scene + "-880x280");
    const pngPath = path.join(ROOT, "game/assets/v05/formal/b01/scene-card-" + scene + "-880x280.png");
    const png = fs.readFileSync(pngPath);
    assert.equal(png.readUInt32BE(16), 880);
    assert.equal(png.readUInt32BE(20), 280);
    const meta = JSON.parse(fs.readFileSync(pngPath + ".meta", "utf8"));
    assert.equal(meta.subMetas["6c48a"].userData.minfilter, "nearest");
    assert.equal(meta.subMetas["6c48a"].userData.magfilter, "nearest");
  }
});
