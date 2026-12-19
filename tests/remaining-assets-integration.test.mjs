import test from "node:test";
import assert from "node:assert/strict";
import { V05_RESOURCE_PATHS } from "../game/assets/scripts/data/asset-manifest.ts";
import { B01_B06_RESOURCE_PATHS, B01_SCENE_CARD_PATHS } from "../game/assets/scripts/data/asset-bundles-b01-b06.ts";
import { B11_B16_RESOURCE_PATHS } from "../game/assets/scripts/data/asset-bundles-b11-b16.ts";
import { B17_B18_RESOURCE_PATHS, B17_B18_FX_IDS } from "../game/assets/scripts/data/asset-bundles-b17-b18.ts";

const KEPT_B11_B16 = new Set(["v05.card.tiantan", "v05.card.huanshui", "v05.card.fenglu", "v05.card.qingbangshou"]);

test("main backgrounds retained; cleaned scene cards and B01/B02/B03/B06 assets are unregistered", () => {
  assert.equal(V05_RESOURCE_PATHS["v05.bg.storefront"], "v0.5/backgrounds/d03-shop-720x1280");
  assert.equal(V05_RESOURCE_PATHS["v05.bg.shopInterior"], "v0.5/formal/backgrounds/art-006-battle-720x1280");
  assert.equal(V05_RESOURCE_PATHS["v05.bg.shop"], "v0.5/formal/backgrounds/art-005-shop-720x1280");
  assert.equal(V05_RESOURCE_PATHS["v05.bg.town"], "v0.5/formal/backgrounds/art-005-shop-720x1280");
  for (const id of Object.keys(B01_SCENE_CARD_PATHS)) assert.equal(V05_RESOURCE_PATHS[id], undefined, id + " cleaned");
  for (const id of Object.keys(B01_B06_RESOURCE_PATHS)) {
    if (id === "v05.bg.storefront") { assert.equal(V05_RESOURCE_PATHS[id], "v0.5/backgrounds/d03-shop-720x1280", id); continue; }
    if (["v05.bg.scene.lantern-street.night", "v05.bg.scene.ancient-temple", "v05.bg.scene.farmstead", "v05.bg.scene.embroidery-workshop", "v05.bg.scene.ferry-crossing"].includes(id)) { assert.equal(V05_RESOURCE_PATHS[id], B01_B06_RESOURCE_PATHS[id], id + " kept scene bg"); continue; }
    assert.equal(V05_RESOURCE_PATHS[id], undefined, id + " cleaned");
  }
});

test("remaining bundle paths: retained B11 cards and B17/B18 balls+paddles; cleaned effects unregistered", () => {
  for (const id of Object.keys(B11_B16_RESOURCE_PATHS)) {
    if (KEPT_B11_B16.has(id)) assert.equal(V05_RESOURCE_PATHS[id], B11_B16_RESOURCE_PATHS[id], id);
    else assert.equal(V05_RESOURCE_PATHS[id], undefined, id + " cleaned");
  }
  const fx = new Set(B17_B18_FX_IDS);
  for (const [id, expected] of Object.entries(B17_B18_RESOURCE_PATHS)) {
    if (fx.has(id)) assert.equal(V05_RESOURCE_PATHS[id], undefined, id + " fx cleaned");
    else assert.equal(V05_RESOURCE_PATHS[id], expected, id);
  }
});
