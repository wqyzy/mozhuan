import test from "node:test";
import assert from "node:assert/strict";
import { V05_RESOURCE_PATHS } from "../game/assets/scripts/data/asset-manifest.ts";
import { B01_B06_RESOURCE_PATHS, B01_SCENE_CARD_PATHS } from "../game/assets/scripts/data/asset-bundles-b01-b06.ts";
import { B11_B16_RESOURCE_PATHS } from "../game/assets/scripts/data/asset-bundles-b11-b16.ts";
import { B17_B18_RESOURCE_PATHS } from "../game/assets/scripts/data/asset-bundles-b17-b18.ts";

const REVERTED_MAIN_BACKGROUNDS = new Set(["v05.bg.storefront"]);

test("main page backgrounds stay on the previous art while scene cards use B01", () => {
  assert.equal(V05_RESOURCE_PATHS["v05.bg.storefront"], "v0.5/backgrounds/d03-shop-720x1280");
  assert.equal(V05_RESOURCE_PATHS["v05.bg.shopInterior"], "v0.5/formal/backgrounds/art-006-battle-720x1280");
  assert.equal(V05_RESOURCE_PATHS["v05.bg.shop"], "v0.5/formal/backgrounds/art-005-shop-720x1280");
  assert.equal(V05_RESOURCE_PATHS["v05.bg.town"], "v0.5/formal/backgrounds/art-005-shop-720x1280");
  for (const [id, expected] of Object.entries(B01_SCENE_CARD_PATHS)) assert.equal(V05_RESOURCE_PATHS[id], expected, id);
});

test("remaining asset bundle paths are not overwritten by legacy assignments", () => {
  for (const [id, expected] of Object.entries(B01_B06_RESOURCE_PATHS)) {
    if (REVERTED_MAIN_BACKGROUNDS.has(id)) continue;
    assert.equal(V05_RESOURCE_PATHS[id], expected, id);
  }
  for (const [id, expected] of Object.entries(B11_B16_RESOURCE_PATHS)) assert.equal(V05_RESOURCE_PATHS[id], expected, id);
  for (const [id, expected] of Object.entries(B17_B18_RESOURCE_PATHS)) assert.equal(V05_RESOURCE_PATHS[id], expected, id);
});
