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

test("grade thresholds match the 2026-12-16 contract", () => {
  assert.equal(calculateGrade(54), "coarse");
  assert.equal(calculateGrade(55), "good");
  assert.equal(calculateGrade(74), "good");
  assert.equal(calculateGrade(75), "fine");
  assert.equal(calculateGrade(89), "fine");
  assert.equal(calculateGrade(90), "divine");
});

test("successful clear with only completion points lands in coarse", () => {
  const result = calculateQuality({ completion: 1, fireLeftRatio: 0, maxCombo: 0, eyeClearRatio: 0, result: "clear", elapsedMs: 999999, softLimitMs: 1000, hardLimitMs: 2000 }, 6);
  assert.equal(result.score, 20);
  assert.equal(result.grade, "coarse");
  assert.equal(result.price, 6);
});

test("100 points requires untouched fire, 200 max combo and a 70% soft-limit clear; scores spread 60-100", () => {
  const perfect = { completion: 1, fireLeftRatio: 1, maxCombo: 400, eyeClearRatio: 1, result: "clear", elapsedMs: 64000, softLimitMs: 160000, hardLimitMs: 245000 };
  const top = calculateQuality(perfect, 10);
  assert.equal(top.score, 100);
  assert.equal(top.grade, "divine");
  // 2026-12-18：用时满分线为软时限 70%（160 秒软时限对应 112 秒满分）；120 秒通关用时只能拿部分分。
  const slower = calculateQuality({ ...perfect, elapsedMs: 120000 }, 10);
  assert.ok(slower.score < 100, "slower than the speed line must lose points");
  assert.equal(slower.breakdown.find((item) => item.key === "time").earned, 23);
  // 连击封顶 200 且走 1.5 次幂曲线：150 连击只能拿约 16 分，200 连击才满 25 分。
  const combo150 = calculateQuality({ ...perfect, maxCombo: 150 }, 10);
  assert.ok(combo150.score < 100, "150 combo must not max the combo item");
  assert.equal(combo150.breakdown.find((item) => item.key === "combo").earned, 16);
  const combo200 = calculateQuality({ ...perfect, maxCombo: 200 }, 10);
  assert.equal(combo200.score, 100, "200 combo reaches full combo points");
  // 掉一条余火：余火项按 2/3 计，不能满分。
  const lostOne = calculateQuality({ ...perfect, fireLeftRatio: 2 / 3 }, 10);
  assert.ok(lostOne.score < 100, "losing one fire must lose points");
  assert.equal(lostOne.breakdown.find((item) => item.key === "fireLeft").earned, 17);
  // 玩家实测常见普通通关（掉 1 火、约 100 连击、用时接近软时限、火眼 80%）：仍落在 60~80 区间。
  const typical = calculateQuality({ completion: 1, fireLeftRatio: 2 / 3, maxCombo: 100, eyeClearRatio: 0.8, result: "clear", elapsedMs: 150000, softLimitMs: 160000, hardLimitMs: 245000 }, 10);
  assert.ok(typical.score >= 60 && typical.score <= 80, "typical run should sit in 60-80, got " + typical.score);
  // 发挥出色（不丢火、170 连击、115 秒较快通关）：能上 90，与普通局拉开分差。
  const strong = calculateQuality({ completion: 1, fireLeftRatio: 1, maxCombo: 170, eyeClearRatio: 1, result: "clear", elapsedMs: 115000, softLimitMs: 160000, hardLimitMs: 245000 }, 10);
  assert.ok(strong.score >= 90, "strong run should reach 90+, got " + strong.score);
  assert.ok(strong.score - typical.score >= 20, "strong and typical runs should be clearly separated");
  // 上一轮截图同款 329 连击 + 90 秒通关：新规则下达到满分 100。
  const previousRun = calculateQuality({ completion: 1, fireLeftRatio: 1, maxCombo: 329, eyeClearRatio: 1, result: "clear", elapsedMs: 90000, softLimitMs: 160000, hardLimitMs: 245000 }, 10);
  assert.equal(previousRun.score, 100);
  assert.equal(previousRun.breakdown.reduce((sum, item) => sum + item.earned, 0), previousRun.score, "integer breakdown items sum to total score");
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
