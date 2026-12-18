import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ORDERS } from "../game/assets/scripts/core/model.ts";
import {
  COMBO_MAX_TIER,
  COMBO_TIER_THRESHOLDS,
  HEAT_MAX,
  HEAT_NEAR_READY_PERCENT,
  OVERDRIVE_DURATION_MS,
  RoundSimulation,
  V05_GRID_LAYOUT,
  getComboStatus,
  getHeatStatus,
} from "../game/assets/scripts/core/simulation.ts";
import { BATTLE_HUD_LAYOUT, BATTLE_STATUS_LAYOUT } from "../game/assets/scripts/data/combat-hud-layout.ts";
import { MVP_TEXT, formatText } from "../game/assets/scripts/data/text.ts";

function startRound(order = ORDERS[0], toolId, seed = "status-seed") {
  const simulation = new RoundSimulation({ order, toolId, seed });
  simulation.handleCommand({ type: "START_ROUND", orderId: order.id, toolId });
  if (simulation.state === "LayoutSelect") {
    simulation.handleCommand({ type: "START_ROUND", orderId: order.id, toolId, layoutId: "wall" });
  }
  simulation.drainEvents();
  return simulation;
}

test("combo status reports count, multiplier tier, hits to next tier and cap state", () => {
  assert.deepEqual(COMBO_TIER_THRESHOLDS, [5, 10, 15, 20]);
  assert.equal(COMBO_MAX_TIER, 5);
  assert.deepEqual(getComboStatus(0, 5), {
    combo: 0, tier: 1, multiplier: 1, cap: 5, nextThreshold: 5, hitsToNext: 5, atCap: false, progress: 0,
  });
  assert.deepEqual(getComboStatus(4, 5), {
    combo: 4, tier: 1, multiplier: 1, cap: 5, nextThreshold: 5, hitsToNext: 1, atCap: false, progress: 0.8,
  });
  assert.equal(getComboStatus(5, 5).multiplier, 2);
  const mid = getComboStatus(12, 5);
  assert.equal(mid.tier, 3);
  assert.equal(mid.multiplier, 3);
  assert.equal(mid.nextThreshold, 15);
  assert.equal(mid.hitsToNext, 3);
  assert.equal(mid.progress, 0.4);
  assert.equal(getComboStatus(19, 5).hitsToNext, 1);
  const top = getComboStatus(20, 5);
  assert.equal(top.multiplier, 5);
  assert.equal(top.atCap, true);
  assert.equal(top.nextThreshold, null);
  assert.equal(top.hitsToNext, 0);
  assert.equal(top.progress, 1);
  assert.equal(getComboStatus(99, 5).multiplier, 5);
});

test("combo status respects a lowered multiplier cap from tools and cards", () => {
  const cappedAtFour = getComboStatus(12, 4);
  assert.equal(cappedAtFour.multiplier, 3);
  assert.equal(cappedAtFour.atCap, false);
  assert.equal(cappedAtFour.hitsToNext, 3);
  assert.equal(cappedAtFour.nextThreshold, 15);
  const reachedFour = getComboStatus(15, 4);
  assert.equal(reachedFour.multiplier, 4);
  assert.equal(reachedFour.atCap, true);
  assert.equal(reachedFour.hitsToNext, 0);
  assert.equal(reachedFour.progress, 1);
  const capOne = getComboStatus(0, 1);
  assert.equal(capOne.multiplier, 1);
  assert.equal(capOne.atCap, true);
  assert.equal(capOne.progress, 1);
});

test("heat status reports percent, points missing to white-hot, warning and overdrive countdown", () => {
  assert.equal(HEAT_MAX, 100);
  assert.equal(HEAT_NEAR_READY_PERCENT, 80);
  assert.deepEqual(getHeatStatus(0, false, 0, OVERDRIVE_DURATION_MS), {
    heat: 0, percent: 0, needed: 100, nearReady: false, overdrive: false,
    remainingMs: 0, durationMs: 8000, remainingSeconds: 0, progress: 0,
  });
  const mid = getHeatStatus(64.4, false, 0, 8000);
  assert.equal(mid.percent, 64);
  assert.equal(mid.needed, 36);
  assert.equal(mid.nearReady, false);
  assert.equal(mid.progress, 0.644);
  const near = getHeatStatus(96, false, 0, 8000);
  assert.equal(near.percent, 96);
  assert.equal(near.needed, 4);
  assert.equal(near.nearReady, true);
  const almost = getHeatStatus(99.6, false, 0, 8000);
  assert.equal(almost.percent, 99, "non-overdrive heat never displays 100%");
  assert.equal(almost.needed, 1);
  const active = getHeatStatus(0, true, 4000, 8000);
  assert.equal(active.overdrive, true);
  assert.equal(active.remainingSeconds, 4);
  assert.equal(active.progress, 0.5);
  assert.equal(active.needed, 0);
});

test("snapshot exposes combo cap and overdrive duration/multiplier for the HUD", () => {
  const plain = startRound(ORDERS[0]);
  assert.equal(plain.snapshot.combo, 0);
  assert.equal(plain.snapshot.comboCap, 5);
  assert.equal(plain.snapshot.overdriveDurationMs, 8000);
  assert.equal(plain.snapshot.overdriveScoreMultiplier, 2);
  assert.equal(plain.snapshot.heat, 0);

  const bellows = startRound(ORDERS[0], "bellows");
  assert.equal(bellows.snapshot.comboCap, 4);
  const tongs = startRound(ORDERS[0], "charcoal-tongs");
  assert.equal(tongs.snapshot.overdriveDurationMs, 10000);
  const hood = startRound(ORDERS[0], "fire-hood");
  assert.equal(hood.snapshot.overdriveDurationMs, 6000);
  assert.equal(hood.snapshot.overdriveScoreMultiplier, 1.5);
});

test("snapshot combo and heat values drive the status bar after real hits", () => {
  const simulation = startRound(ORDERS[0]);
  simulation.handleCommand({ type: "LAUNCH_BALL" });
  simulation.drainEvents();
  for (const ball of simulation.balls) {
    if (!ball.active) continue;
    ball.x = 0; ball.y = 0; ball.prevX = 0; ball.prevY = 0; ball.vx = 0; ball.vy = 0;
  }
  const brick = simulation.bricks.find((candidate) => candidate.alive && candidate.type === "normal");
  brick.hp = 1;
  brick.type = "normal";
  simulation.damageBrick(brick);
  const afterFirst = simulation.snapshot;
  assert.equal(afterFirst.combo, 1);
  assert.equal(afterFirst.heat, 4);
  const heat = getHeatStatus(afterFirst.heat, afterFirst.overdriveActive, afterFirst.overdriveRemainingMs, afterFirst.overdriveDurationMs);
  assert.equal(heat.percent, 4);
  assert.equal(heat.needed, 96);
  const combo = getComboStatus(afterFirst.combo, afterFirst.comboCap);
  assert.equal(combo.multiplier, 1);
  assert.equal(combo.hitsToNext, 4);

  simulation.heat = 96;
  const kindling = simulation.bricks.find((candidate) => candidate.alive && candidate.type !== "rule");
  kindling.hp = 1;
  simulation.damageBrick(kindling);
  const overdrive = simulation.snapshot;
  assert.equal(overdrive.overdriveActive, true);
  assert.equal(overdrive.overdriveRemainingMs, 8000);
  const activeHeat = getHeatStatus(overdrive.heat, overdrive.overdriveActive, overdrive.overdriveRemainingMs, overdrive.overdriveDurationMs);
  assert.equal(activeHeat.overdrive, true);
  assert.equal(activeHeat.progress, 1);
  assert.equal(activeHeat.remainingSeconds, 8);
});

test("status bar layout sits between the main HUD strip and the brick field", () => {
  assert.equal(BATTLE_STATUS_LAYOUT.topY, BATTLE_STATUS_LAYOUT.centerY + BATTLE_STATUS_LAYOUT.height / 2);
  assert.equal(BATTLE_STATUS_LAYOUT.bottomY, BATTLE_STATUS_LAYOUT.centerY - BATTLE_STATUS_LAYOUT.height / 2);
  assert.ok(BATTLE_STATUS_LAYOUT.topY < BATTLE_HUD_LAYOUT.bottomY, "status bar stays below the main HUD strip");
  assert.ok(BATTLE_STATUS_LAYOUT.bottomY > V05_GRID_LAYOUT.topY + 8, "status bar clears the top brick row");
  assert.ok(BATTLE_STATUS_LAYOUT.width <= 720);
  assert.ok(BATTLE_STATUS_LAYOUT.paddingX * 2 < BATTLE_STATUS_LAYOUT.width / 2);
  assert.ok(BATTLE_STATUS_LAYOUT.textY - BATTLE_STATUS_LAYOUT.barY > BATTLE_STATUS_LAYOUT.barHeight);
});

test("HUD heat and combo texts explain white-hot threshold and combo tier", () => {
  assert.equal(formatText(MVP_TEXT["sys.hud.heat"], { heat: 64 }), "炉热 64%");
  assert.equal(formatText(MVP_TEXT["sys.hud.heatNeed"], { need: 36 }), "还差 36 分进白热");
  assert.equal(formatText(MVP_TEXT["sys.hud.overdrive"], { seconds: "6.2" }), "白热超载 6.2 秒");
  assert.equal(formatText(MVP_TEXT["sys.hud.overdriveBonus"], { mult: 2 }), "得分 ×2 · 穿透");
  assert.equal(formatText(MVP_TEXT["sys.hud.combo"], { combo: 12, mult: 3 }), "连击 12 · ×3 档");
  assert.equal(formatText(MVP_TEXT["sys.hud.comboNext"], { need: 3, next: 4 }), "再 3 击升 ×4 档");
  assert.equal(formatText(MVP_TEXT["sys.hud.comboCap"], { cap: 5 }), "已到上限 ×5 档");
});

test("combat view wires heat and combo status labels and bars into the HUD", () => {
  const source = readFileSync(new URL("../game/assets/scripts/presentation/GrayboxView.ts", import.meta.url), "utf8");
  assert.match(source, /getHeatStatus\(/);
  assert.match(source, /getComboStatus\(/);
  assert.match(source, /statusBarsGraphics/);
  assert.match(source, /BATTLE_STATUS_LAYOUT/);
  for (const key of ["sys.hud.heatNeed", "sys.hud.overdriveBonus", "sys.hud.combo", "sys.hud.comboNext", "sys.hud.comboCap"]) {
    assert.ok(source.includes(key), "GrayboxView must use " + key);
  }
  assert.match(source, /this\.hudLabels\[7\]/);
  assert.match(source, /this\.hudLabels\[10\]/);
});
