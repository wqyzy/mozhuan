import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { V05_RESOURCE_PATHS } from "../game/assets/scripts/data/asset-manifest.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SLUGS = [
  "badge-normal",
  "badge-fine",
  "badge-rare",
  "badge-epic",
  "badge-mythic",
  "stars-standard",
  "stars-premium",
  "star-standard-filled",
  "star-standard-empty",
  "star-premium-filled",
  "star-premium-empty",
  "status-locked",
  "status-complete",
  "nameplate",
];

function resourceId(slug) {
  if (slug.startsWith("badge-")) return "v05.ui.badge." + slug.slice("badge-".length);
  if (slug.startsWith("stars-")) return "v05.ui.badge." + slug;
  if (slug.startsWith("star-standard-")) return "v05.ui.badge.star.standard." + slug.slice("star-standard-".length);
  if (slug.startsWith("star-premium-")) return "v05.ui.badge.star.premium." + slug.slice("star-premium-".length);
  if (slug.startsWith("status-")) return "v05.ui.badge.status." + slug.slice("status-".length);
  return "v05.ui.badge." + slug;
}

test("B05 resource manifest registers every badge, star and status asset", () => {
  for (const slug of SLUGS) {
    const id = resourceId(slug);
    assert.equal(V05_RESOURCE_PATHS[id], "v0.5/formal/badges-b05/" + slug + "-128", id);
  }
});

test("B05 PNG and Cocos metadata are paired at 32, 64 and 128 pixels", () => {
  for (const slug of SLUGS) {
    for (const size of [32, 64, 128]) {
      const relative = "game/assets/v05/formal/badges-b05/" + slug + "-" + size + ".png";
      const pngPath = path.join(ROOT, relative);
      const metaPath = pngPath + ".meta";
      assert.ok(fs.existsSync(pngPath), relative);
      assert.ok(fs.existsSync(metaPath), metaPath);
      const png = fs.readFileSync(pngPath);
      assert.deepEqual([...png.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10], relative + " signature");
      assert.equal(png.readUInt32BE(16), size, relative + " width");
      const meta = JSON.parse(fs.readFileSync(metaPath, "utf8"));
      assert.equal(meta.subMetas["6c48a"].userData.minfilter, "nearest", relative + " min filter");
      assert.equal(meta.subMetas["6c48a"].userData.magfilter, "nearest", relative + " mag filter");
      assert.equal(meta.userData.hasAlpha, true, relative + " alpha");
    }
  }
});
