import test from "node:test";
import assert from "node:assert/strict";
import { RARITY_CONFIG, SCENE_ORDERS, V05_ORDERS } from "../game/assets/scripts/core/model.ts";
import { RoundSimulation, PADDLE_Y, V05_GRID_LAYOUT } from "../game/assets/scripts/core/simulation.ts";
import { BRICK_PATTERNS, getBrickTypeMix } from "../game/assets/scripts/core/brick-layouts.ts";
import { BATTLE_HUD_LAYOUT } from "../game/assets/scripts/data/combat-hud-layout.ts";

function start(order) {
  const simulation = new RoundSimulation({ order, seed: order.seed ?? "combat-rework" });
  simulation.handleCommand({ type: "START_ROUND", orderId: order.id, layoutId: order.patternId });
  simulation.drainEvents();
  return simulation;
}

function launch(simulation) {
  simulation.handleCommand({ type: "LAUNCH_BALL" });
  simulation.drainEvents();
}

function steps(simulation, count) {
  for (let index = 0; index < count; index++) simulation.stepFixed();
}

function clearable(render) {
  return render.bricks.filter((brick) => brick.alive && ["normal", "heavy", "eye", "shield"].includes(brick.type));
}

function activeBall(simulation) {
  return simulation.balls.find((ball) => ball.active);
}

test("campaign ships 25 distinct formations whose density and brick mix rise", () => {
  assert.equal(BRICK_PATTERNS.length, 25);
  assert.equal(new Set(BRICK_PATTERNS.map((pattern) => pattern.id)).size, 25);
  assert.equal(SCENE_ORDERS.length, 25);
  assert.deepEqual(SCENE_ORDERS.map((order) => order.layoutIndex), Array.from({ length: 25 }, (_, index) => index));
  const patternIds = new Set();
  const shapeSignatures = new Set();
  const brickCounts = [];
  const firstHalfHeavy = [];
  const lastHalfHeavy = [];
  SCENE_ORDERS.forEach((order, index) => {
    const simulation = start(order);
    const snapshot = simulation.snapshot;
    const bricks = clearable(simulation.getRenderState());
    const expectedBricks = order.brickCount + (order.goal.type === "boss" ? 12 : 0);
    assert.equal(bricks.length, expectedBricks, order.id);
    assert.equal(snapshot.bricksRemaining, expectedBricks, order.id);
    assert.equal(snapshot.bricksTotal, expectedBricks, order.id);
    assert.ok(snapshot.brickPatternId && snapshot.brickPatternName, order.id);
    patternIds.add(snapshot.brickPatternId);
    shapeSignatures.add(bricks.map((brick) => `${brick.x},${brick.y}`).sort().join("|"));
    brickCounts.push(order.brickCount);
    const coreBricks = bricks.filter((brick) => brick.type !== "shield");
    const heavyRatio = coreBricks.filter((brick) => brick.type === "heavy").length / coreBricks.length;
    if (index < 5) firstHalfHeavy.push(heavyRatio);
    if (index >= 20) lastHalfHeavy.push(heavyRatio);
  });
  assert.equal(patternIds.size, 25, "each campaign level gets its own named pattern");
  assert.equal(shapeSignatures.size, 25, "each campaign level gets a different brick distribution");
  for (let index = 1; index < brickCounts.length; index++) {
    assert.ok(brickCounts[index] >= brickCounts[index - 1], "brick count never decreases by level");
  }
  assert.ok(brickCounts[24] - brickCounts[0] >= 90, "campaign density should visibly rise");
  const mean = (values) => values.reduce((sum, value) => sum + value, 0) / values.length;
  assert.ok(mean(lastHalfHeavy) > mean(firstHalfHeavy) * 1.2, "late levels should contain a higher heavy-brick share");
  assert.ok(getBrickTypeMix(24).heavyChance > getBrickTypeMix(0).heavyChance + 0.2);
  assert.ok(getBrickTypeMix(24).eyeChance > getBrickTypeMix(0).eyeChance + 0.04);
});

test("scene core hit targets scale x1.5 and time limits scale x1.35 for the AND victory rule", () => {
  assert.deepEqual(
    ["normal", "fine", "rare", "epic", "mythic"].map((rarity) => RARITY_CONFIG[rarity].coreMaxHp),
    [10, 13, 15, 18, 21],
  );
  const first = SCENE_ORDERS[0];
  const last = SCENE_ORDERS[24];
  const firstSnap = start(first).snapshot;
  const lastSnap = start(last).snapshot;
  assert.equal(firstSnap.coreHitTarget, 15);
  assert.equal(lastSnap.coreHitTarget, 32);
  assert.equal(first.goal.timeLimitSoft, 160);
  assert.equal(first.goal.timeLimitHard, 245);
  assert.equal(last.goal.timeLimitSoft, 215);
  assert.ok(last.goal.timeLimitHard >= 295);
});

function clearAllBricks(simulation) {
  const targets = simulation.bricks.filter((brick) => brick.alive && ["normal", "heavy", "eye", "shield"].includes(brick.type));
  for (const brick of targets) {
    while (brick.alive) simulation.damageBrick(brick);
    simulation.stepFixed();
    if (simulation.state === "Choice") {
      simulation.handleCommand({ type: "CHOOSE_CARD", cardId: simulation.offeredCardIds[0] });
      simulation.stepFixed();
    }
  }
  simulation.stepFixed();
}

test("breaking only the core does not win while bricks remain", () => {
  const order = SCENE_ORDERS[0];
  const simulation = start(order);
  launch(simulation);
  const target = simulation.snapshot.coreHitTarget;
  for (let index = 0; index < target; index++) simulation.damageBrick(simulation.bossCore);
  simulation.stepFixed();
  if (simulation.state === "Choice") {
    simulation.handleCommand({ type: "CHOOSE_CARD", cardId: simulation.offeredCardIds[0] });
    simulation.stepFixed();
  }
  assert.notEqual(simulation.snapshot.state, "GradeSettlement");
  assert.equal(simulation.snapshot.result, null);
  assert.equal(simulation.snapshot.coreDefeated, true);
  assert.ok(simulation.snapshot.bricksRemaining > 0);
  clearAllBricks(simulation);
  assert.equal(simulation.snapshot.state, "GradeSettlement");
  assert.equal(simulation.snapshot.result, "clear");
  const ended = simulation.drainEvents().find((event) => event.type === "ROUND_ENDED");
  assert.equal(ended.result.result, "clear");
  assert.equal(ended.result.coreDefeated, true);
});

test("clearing every destructible brick does not win until the core is also broken", () => {
  const order = SCENE_ORDERS[0];
  const simulation = start(order);
  launch(simulation);
  const untouchedCoreHp = simulation.bossCore.hp;
  clearAllBricks(simulation);
  assert.equal(simulation.snapshot.bricksRemaining, 0);
  assert.notEqual(simulation.snapshot.state, "GradeSettlement");
  assert.equal(simulation.snapshot.result, null);
  assert.equal(simulation.snapshot.coreHp, untouchedCoreHp);
  assert.equal(simulation.snapshot.coreHits, 0);
  assert.equal(simulation.snapshot.coreDefeated, false);
  while (simulation.bossCore.alive) simulation.damageBrick(simulation.bossCore);
  simulation.stepFixed();
  assert.equal(simulation.snapshot.state, "GradeSettlement");
  assert.equal(simulation.snapshot.result, "clear");
  assert.equal(simulation.snapshot.coreDefeated, true);
  const ended = simulation.drainEvents().find((event) => event.type === "ROUND_ENDED");
  assert.equal(ended.result.result, "clear");
});

test("boss shields count toward all bricks and the total brick target", () => {
  const order = SCENE_ORDERS.find((candidate) => candidate.goal.type === "boss");
  assert.ok(order);
  const simulation = start(order);
  const snapshot = simulation.snapshot;
  assert.equal(snapshot.shieldsRemaining, 12);
  assert.equal(snapshot.bricksRemaining, order.brickCount + 12);
  assert.equal(snapshot.bricksTotal, order.brickCount + 12);
});

test("snapshot exposes remaining time, remaining lives and both brick goals for the HUD", () => {
  const simulation = start(SCENE_ORDERS[0]);
  launch(simulation);
  const initial = simulation.snapshot;
  steps(simulation, 60);
  const afterSecond = simulation.snapshot;
  assert.equal(initial.timeRemainingMs, initial.timeLimitMs);
  assert.ok(Math.abs(afterSecond.timeRemainingMs - (afterSecond.timeLimitMs - 1000)) <= 2);
  assert.ok(afterSecond.bricksRemaining <= afterSecond.bricksTotal);
  assert.equal(afterSecond.coreHits, 0);
  simulation.loseBall(activeBall(simulation));
  const afterLoss = simulation.snapshot;
  assert.equal(afterLoss.fireLeft, 2);
  assert.equal(afterLoss.coreHitTarget, 15);
  assert.equal(afterLoss.timeRemainingMs, afterSecond.timeRemainingMs);
});

test("compact HUD strip and hint stay outside the brick field", () => {
  assert.ok(BATTLE_HUD_LAYOUT.bottomY > V05_GRID_LAYOUT.topY + 40, "status strip clears the top brick row");
  assert.ok(BATTLE_HUD_LAYOUT.topY <= 600, "status strip stays inside the top safe area below the canvas edge");
  assert.ok(BATTLE_HUD_LAYOUT.width <= 720);
  assert.ok(BATTLE_HUD_LAYOUT.hintY + 12 < V05_GRID_LAYOUT.bottomY, "controls hint sits below the brick field");
  assert.ok(BATTLE_HUD_LAYOUT.hintY - 12 > PADDLE_Y + 24, "controls hint stays above the paddle");
  assert.ok(BATTLE_HUD_LAYOUT.pauseX - BATTLE_HUD_LAYOUT.pauseSize / 2 > BATTLE_HUD_LAYOUT.goalsX + 112, "pause button does not cover goal text");
  assert.ok(BATTLE_HUD_LAYOUT.goalsX + 112 < 267, "goal text stays left of the pause separator");
  assert.ok(BATTLE_HUD_LAYOUT.goalsX - 112 > 22, "goal text stays right of the middle separator");
  assert.ok(BATTLE_HUD_LAYOUT.timeValueFont >= 32 && BATTLE_HUD_LAYOUT.livesValueFont >= 24);
});
