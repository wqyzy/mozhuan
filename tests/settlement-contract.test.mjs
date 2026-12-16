import test from "node:test";
import assert from "node:assert/strict";
import {
  CARDS,
  CONTENT_VERSION,
  FAILURE_MULTIPLIER,
  GRADE_MULTIPLIER,
  ORDERS,
  TOOLS,
  calculateQuality,
} from "../game/assets/scripts/core/model.ts";
import { CARDS as CONTENT_CARDS, ORDERS as CONTENT_ORDERS, TOOLS as CONTENT_TOOLS } from "../game/assets/scripts/data/content.ts";
import { GameStateMachine, canTransition } from "../game/assets/scripts/core/state-machine.ts";
import { circleRectContact, sweepCircleRect } from "../game/assets/scripts/core/geometry.ts";

const perfect = { completion: 1, fireLeftRatio: 1, maxCombo: 60, eyeClearRatio: 1, result: "clear" };

test("content rows are versioned and model re-exports the same arrays", () => {
  assert.equal(CONTENT_VERSION, "game-design-v0.4");
  assert.equal(ORDERS, CONTENT_ORDERS);
  assert.equal(TOOLS, CONTENT_TOOLS);
  assert.equal(CARDS, CONTENT_CARDS);
  for (const rows of [ORDERS, TOOLS, CARDS]) {
    assert.ok(rows.length > 0);
    for (const row of rows) assert.ok(Number.isInteger(row.version) && row.version > 0);
    assert.equal(new Set(rows.map((row) => row.id)).size, rows.length);
  }
});

test("card pool has six versioned cards including the reworked ask-help", () => {
  assert.equal(CARDS.length, 6);
  assert.deepEqual(CARDS.find((card) => card.id === "ask-help"), {
    version: 3,
    id: "ask-help",
    name: "球数 +1 · 连击窗口 +1 秒",
    benefit: "立刻多 1 颗球；连击窗口 +1 秒",
    cost: "球速 +5%；挡板宽度 -10%",
  });
  assert.deepEqual(CARDS.map((card) => card.id), ["add-coal", "change-water", "seal-furnace", "ask-help", "heat-boost", "extra-fire"]);
});

test("high metrics still lock failed delivery to coarse before half pricing", () => {
  const result = calculateQuality({ ...perfect, result: "fail" }, 30);
  assert.equal(result.score, 54, "failed delivery earns no time points and keeps only the non-time metrics");
  assert.equal(result.grade, "coarse");
  assert.equal(result.price, 15);
  assert.equal(FAILURE_MULTIPLIER, 0.5);
  assert.ok(result.reasons.some((reason) => reason.includes("锁定粗品")));
});

test("NaN and invalid numeric inputs degrade to finite coarse settlement", () => {
  for (const key of ["completion", "fireLeftRatio", "maxCombo", "eyeClearRatio"]) {
    const result = calculateQuality({ ...perfect, [key]: Number.NaN }, 30);
    assert.equal(result.grade, "coarse", key);
    assert.ok(Number.isFinite(result.price) && result.price >= 0, key);
  }
  for (const basePrice of [Number.NaN, Number.POSITIVE_INFINITY, -1]) {
    const result = calculateQuality(perfect, basePrice);
    assert.equal(result.grade, "coarse");
    assert.equal(result.price, 0);
  }
  const overflow = calculateQuality(perfect, Number.MAX_VALUE);
  assert.ok(Number.isFinite(overflow.price) && overflow.price >= 0);
});

test("quality ratios clamp and grade multipliers remain deterministic", () => {
  const low = calculateQuality({ completion: -5, fireLeftRatio: -1, maxCombo: -10, eyeClearRatio: -2, result: "clear" }, 10);
  assert.equal(low.completion, 0);
  assert.equal(low.fireLeftRatio, 0);
  assert.equal(low.maxCombo, 0);
  assert.equal(low.eyeClearRatio, 0);
  assert.equal(low.grade, "coarse");
  assert.equal(low.price, 10);
  const high = calculateQuality({ completion: 9, fireLeftRatio: 9, maxCombo: 999, eyeClearRatio: 9, result: "clear" }, 10);
  assert.equal(high.score, 100);
  assert.equal(high.grade, "divine");
  assert.equal(high.price, 10 * GRADE_MULTIPLIER.divine);
});

test("v0.4 state graph includes layout, boss and failure settlement and rejects illegal edges", () => {
  assert.equal(canTransition("ToolSelect", "LayoutSelect"), true);
  assert.equal(canTransition("LayoutSelect", "RoundStart"), true);
  assert.equal(canTransition("Playing", "BossIntro"), true);
  assert.equal(canTransition("BossIntro", "Boss"), true);
  assert.equal(canTransition("Boss", "RoundEnd"), true);
  assert.equal(canTransition("Playing", "Failed"), true);
  assert.equal(canTransition("Failed", "FailSettlement"), true);
  assert.equal(canTransition("FailSettlement", "Shop"), true);
  assert.equal(canTransition("Playing", "Shop"), false);
  assert.equal(canTransition("Choice", "Boss"), false);
  assert.equal(canTransition("RoundEnd", "Playing"), false);
  const machine = new GameStateMachine("Shop");
  machine.transition("OrderSelect");
  assert.throws(() => machine.transition("Boss"), /Illegal game-state transition/);
  assert.equal(machine.state, "OrderSelect");
});

test("swept collision reports contact normal and separates current overlap", () => {
  const rect = { x: -20, y: 20, width: 40, height: 20 };
  const hit = sweepCircleRect({ x: 0, y: 0 }, { x: 0, y: 50 }, 5, rect);
  assert.ok(hit);
  assert.equal(hit.ny, -1);
  assert.ok(hit.time >= 0 && hit.time <= 1);
  const overlap = circleRectContact(0, 25, 10, rect);
  assert.ok(overlap);
  assert.ok(overlap.penetration > 0);
  assert.equal(Math.abs(overlap.nx) + Math.abs(overlap.ny), 1);
});
