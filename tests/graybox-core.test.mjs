import test from "node:test";
import assert from "node:assert/strict";
import {
  ORDERS,
  TOOLS,
  CARDS,
  calculateGrade,
  calculateQuality,
  getOrderById,
  getToolById,
  V05_ORDERS,
} from "../game/assets/scripts/core/model.ts";
import { resolveCodexAssetId, resolveOrderAssetId, V05_RESOURCE_PATHS } from "../game/assets/scripts/data/asset-manifest.ts";
import { circleRectOverlap, pointInRect } from "../game/assets/scripts/core/geometry.ts";
import { createSeededRandom } from "../game/assets/scripts/core/random.ts";

test("grade thresholds match v0.4 contract", () => {
  assert.equal(calculateGrade(49), "coarse");
  assert.equal(calculateGrade(50), "good");
  assert.equal(calculateGrade(69), "good");
  assert.equal(calculateGrade(70), "fine");
  assert.equal(calculateGrade(84), "fine");
  assert.equal(calculateGrade(85), "divine");
});

test("successful clear with no bonuses is at least good", () => {
  const result = calculateQuality({ completion: 1, fireLeftRatio: 0, maxCombo: 0, eyeClearRatio: 0, result: "clear" }, 6);
  assert.equal(result.grade, "good");
  assert.equal(result.price, 8);
});

test("failure produces coarse grade and half price", () => {
  const result = calculateQuality({ completion: 0.2, fireLeftRatio: 0, maxCombo: 3, eyeClearRatio: 0, result: "fail" }, 10);
  assert.equal(result.grade, "coarse");
  assert.equal(result.price, 5);
  assert.ok(result.reasons.some((reason) => reason.includes("×0.5")));
});

test("orders, tools and cards have unique ids", () => {
  for (const list of [ORDERS, TOOLS, CARDS]) {
    assert.equal(new Set(list.map((item) => item.id)).size, list.length);
  }
  assert.ok(getOrderById("manual-light-hook"));
  assert.ok(getOrderById("variant-light-hook"));
  assert.ok(getToolById("split-hammer"));
});

test("seeded random is deterministic", () => {
  const a = createSeededRandom("2026-12-01");
  const b = createSeededRandom("2026-12-01");
  for (let i = 0; i < 20; i++) assert.equal(a(), b());
});

test("v0.5 order and codex asset ids resolve through rarity suffixes", () => {
  for (const order of V05_ORDERS) {
    assert.match(resolveOrderAssetId(order.id), /^v05\.ware\./);
  }
  assert.equal(resolveOrderAssetId("light-hook-mythic"), "v05.ware.denggou");
  assert.equal(resolveOrderAssetId("manual-light-hook"), "v05.ware.denggou");
  assert.equal(resolveCodexAssetId("denggou"), "v05.codex.ware.denggou");
  assert.equal(resolveCodexAssetId("tongzhong"), "v05.codex.ware.xiaotongzhong");
});

test("v0.5 scene backgrounds keep storefront, shop interior and battle roles distinct", () => {
  assert.equal(V05_RESOURCE_PATHS["v05.bg.storefront"], "v0.5/backgrounds/d03-shop-720x1280");
  assert.equal(V05_RESOURCE_PATHS["v05.bg.shopInterior"], "v0.5/formal/backgrounds/art-006-battle-720x1280");
  assert.equal(V05_RESOURCE_PATHS["v05.bg.battle"], "v0.5/backgrounds/d02-720x1280");
});

test("geometry helpers detect circle-rect overlap", () => {
  const rect = { x: 0, y: 0, width: 10, height: 10 };
  assert.equal(circleRectOverlap(5, 5, 1, rect), true);
  assert.equal(circleRectOverlap(12, 5, 1, rect), false);
  assert.equal(pointInRect(5, 5, rect), true);
  assert.equal(pointInRect(11, 5, rect), false);
});
