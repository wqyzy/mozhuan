import test from "node:test";
import assert from "node:assert/strict";
import { ORDERS, V05_ORDERS } from "../game/assets/scripts/core/model.ts";
import {
  BALL_RADIUS,
  PADDLE_HEIGHT,
  PADDLE_Y,
  PLAYFIELD_DROP_Y,
  RoundSimulation,
  SMART_AIM_BRICK_THRESHOLD,
  SMART_AIM_MAX_STEP_RAD,
  V05_GRID_LAYOUT,
  WORLD_TOP,
} from "../game/assets/scripts/core/simulation.ts";
import { BATTLE_HUD_LAYOUT, BATTLE_STATUS_LAYOUT } from "../game/assets/scripts/data/combat-hud-layout.ts";

const V05_ORDER = V05_ORDERS.find((candidate) => candidate.id === "light-hook-normal");

function startRound(order = V05_ORDER, seed = "smart-aim-seed") {
  const simulation = new RoundSimulation({ order, seed });
  simulation.handleCommand({ type: "START_ROUND", orderId: order.id });
  if (simulation.state === "LayoutSelect") simulation.handleCommand({ type: "START_ROUND", orderId: order.id, layoutId: "wall" });
  simulation.drainEvents();
  return simulation;
}

function launch(simulation) {
  simulation.handleCommand({ type: "LAUNCH_BALL" });
  simulation.drainEvents();
}

function placeTargets(simulation, positions) {
  for (const brick of simulation.bricks) brick.alive = false;
  return positions.map((position, index) => {
    const brick = simulation.bricks[index];
    brick.alive = true;
    brick.type = "normal";
    brick.hp = 1;
    brick.maxHp = 1;
    brick.width = V05_GRID_LAYOUT.width;
    brick.height = V05_GRID_LAYOUT.height;
    brick.x = position.x;
    brick.y = position.y;
    return brick;
  });
}

function setBallVelocity(ball, angleRad, speed) {
  ball.vx = Math.sin(angleRad) * speed;
  ball.vy = Math.cos(angleRad) * speed;
}

function ballAngle(ball) {
  return Math.atan2(ball.vx, ball.vy);
}

test("playfield drops 30px as a whole and keeps brick-ball-paddle relative spacing", () => {
  assert.equal(PLAYFIELD_DROP_Y, 30);
  assert.equal(V05_GRID_LAYOUT.startY, 390);
  assert.equal(V05_GRID_LAYOUT.topY, 401);
  assert.equal(V05_GRID_LAYOUT.bottomY, -149);
  assert.equal(V05_GRID_LAYOUT.coreY, 90);
  assert.equal(PADDLE_Y, -520);
  assert.equal(WORLD_TOP, 414);
  assert.equal(BATTLE_HUD_LAYOUT.hintY, -430);
  // 顶部指标栏与砖阵顶边留出 40px 空隙（改前 10px）。
  assert.equal(BATTLE_STATUS_LAYOUT.bottomY - V05_GRID_LAYOUT.topY, 40);
  // 砖阵顶边到球场上沿、砖阵底边到挡板顶边的间距与下移前完全一致。
  assert.equal(WORLD_TOP - V05_GRID_LAYOUT.topY, 13);
  const brickBottomToPaddleTop = V05_GRID_LAYOUT.bottomY - (PADDLE_Y + PADDLE_HEIGHT / 2);
  assert.equal(brickBottomToPaddleTop, 360.5);
  // 操作提示相对挡板、新手指引相对挡板的位置同步下移 30px。
  assert.equal(BATTLE_HUD_LAYOUT.hintY - PADDLE_Y, 90);
  const simulation = startRound();
  launch(simulation);
  const ball = simulation.balls.find((candidate) => candidate.active);
  assert.equal(ball.y, PADDLE_Y + BALL_RADIUS + 4, "ball spawns at the shifted paddle");
  const render = simulation.getRenderState();
  assert.equal(render.paddleY, -520);
  assert.equal(render.core.y, 90);
});

test("smart aim does nothing while more than five target bricks remain", () => {
  assert.equal(SMART_AIM_BRICK_THRESHOLD, 5);
  const simulation = startRound();
  launch(simulation);
  const ball = simulation.balls.find((candidate) => candidate.active);
  const positions = [{ x: 0, y: 200 }];
  for (let i = 0; i < 5; i++) positions.push({ x: -280 + i * 140, y: 360 });
  placeTargets(simulation, positions);
  ball.x = 0;
  ball.y = PADDLE_Y + 20;
  const before = (20 * Math.PI) / 180;
  setBallVelocity(ball, before, 500);
  simulation.applySmartAim(ball);
  assert.ok(Math.abs(ballAngle(ball) - before) < 1e-9, "six bricks must not trigger smart aim");
  assert.ok(Math.abs(Math.hypot(ball.vx, ball.vy) - 500) < 1e-9);
});

test("smart aim deflects at most 3 degrees per paddle return toward the nearest remaining brick", () => {
  const simulation = startRound();
  launch(simulation);
  const ball = simulation.balls.find((candidate) => candidate.active);
  // 五个目标都在球的左侧，其中正上方 (0,200) 与 20° 当前方向夹角最小（-20°）。
  placeTargets(simulation, [{ x: 0, y: 200 }, { x: -300, y: 300 }, { x: -300, y: 100 }, { x: -250, y: 250 }, { x: -200, y: 150 }]);
  ball.x = 0;
  ball.y = PADDLE_Y + 20;
  const before = (20 * Math.PI) / 180;
  setBallVelocity(ball, before, 500);
  simulation.applySmartAim(ball);
  const after = ballAngle(ball);
  const step = after - before;
  assert.ok(step < 0, "angle moves toward the brick straight above the ball");
  assert.ok(Math.abs(step) <= SMART_AIM_MAX_STEP_RAD + 1e-9, "single deflection stays within 3 degrees");
  assert.ok(Math.abs(Math.abs(step) - SMART_AIM_MAX_STEP_RAD) < 1e-6, "20 degree error saturates at the 3 degree cap");
  assert.ok(Math.abs(Math.hypot(ball.vx, ball.vy) - 500) < 1e-9, "ball speed is preserved");

  // 连续多次接球后逐步收敛到目标方向，但每次都不超过 3°。
  let angle = after;
  for (let i = 0; i < 10; i++) {
    setBallVelocity(ball, angle, 500);
    simulation.applySmartAim(ball);
    const next = ballAngle(ball);
    assert.ok(Math.abs(next - angle) <= SMART_AIM_MAX_STEP_RAD + 1e-9);
    assert.ok(next <= angle + 1e-9);
    angle = next;
  }
  assert.ok(Math.abs(angle) < (2 * Math.PI) / 180, "repeated small nudges converge toward the target");
});

test("smart aim picks the brick closest to the current ball direction", () => {
  const simulation = startRound();
  launch(simulation);
  const ball = simulation.balls.find((candidate) => candidate.active);
  // 球在 (0, PADDLE_Y+20)，朝 20° 方向；A 在 10° 方向，B 在 40° 方向，应选更接近的 A（向下偏）。
  ball.x = 0;
  ball.y = PADDLE_Y + 20;
  const dyA = 200 - ball.y;
  const dyB = 100 - ball.y;
  placeTargets(simulation, [
    { x: Math.tan((10 * Math.PI) / 180) * dyA, y: 200 },
    { x: Math.tan((40 * Math.PI) / 180) * dyB, y: 100 },
    { x: -300, y: 300 }, { x: -300, y: 100 }, { x: -250, y: 250 },
  ]);
  const before = (20 * Math.PI) / 180;
  setBallVelocity(ball, before, 500);
  simulation.applySmartAim(ball);
  assert.ok(ballAngle(ball) < before, "deflects toward the 10 degree brick, not the 40 degree one");
  assert.ok(Math.abs(ballAngle(ball) - (before - SMART_AIM_MAX_STEP_RAD)) < 1e-6);
});

test("smart aim stays tiny even when the ball leaves the paddle nearly vertical", () => {
  const simulation = startRound();
  launch(simulation);
  const ball = simulation.balls.find((candidate) => candidate.active);
  placeTargets(simulation, [{ x: 0, y: 200 }, { x: -300, y: 300 }, { x: -300, y: 100 }, { x: -250, y: 250 }, { x: -200, y: 150 }]);
  ball.x = 0;
  ball.y = PADDLE_Y + 20;
  const speed = 500;
  const shallow = (8.05 * Math.PI) / 180; // 接近挡板水平速度下限的陡直出球
  setBallVelocity(ball, shallow, speed);
  simulation.applySmartAim(ball);
  const after = ballAngle(ball);
  assert.ok(after < shallow, "still nudges toward the brick above");
  assert.ok(shallow - after <= SMART_AIM_MAX_STEP_RAD + 1e-9, "nudge never exceeds 3 degrees");
  assert.ok(Math.abs(Math.hypot(ball.vx, ball.vy) - speed) < 1e-9, "speed preserved");
});

test("paddle collision applies smart aim only when five or fewer bricks remain", () => {
  const positions = [{ x: 0, y: 200 }, { x: -300, y: 300 }, { x: 300, y: 300 }, { x: -300, y: 100 }, { x: 300, y: 100 }];
  const runHit = (bricks) => {
    const simulation = startRound();
    launch(simulation);
    placeTargets(simulation, bricks);
    const ball = simulation.balls.find((candidate) => candidate.active);
    ball.x = 50; // 偏离挡板中心，正常出射角约 42.86°
    ball.y = PADDLE_Y + 15;
    ball.prevX = 50;
    ball.prevY = PADDLE_Y + 15;
    ball.vx = 0;
    ball.vy = -620;
    simulation.stepFixed();
    return { angle: ballAngle(ball), hit: simulation.drainEvents().some((event) => event.type === "PADDLE_HIT"), speed: Math.hypot(ball.vx, ball.vy) };
  };
  const six = runHit([...positions, { x: 0, y: 360 }]);
  assert.equal(six.hit, true);
  const expectedRaw = (50 / 70) * (Math.PI / 3); // offset 50 / (140/2) = 0.714 → 0.714 * 60°
  assert.ok(Math.abs(six.angle - expectedRaw) < 1e-6, "six bricks: paddle angle untouched");
  const five = runHit(positions);
  assert.equal(five.hit, true);
  assert.ok(Math.abs(five.angle - (expectedRaw - SMART_AIM_MAX_STEP_RAD)) < 1e-6, "five bricks: paddle exit angle nudged toward target");
  assert.ok(Math.abs(five.speed - six.speed) < 1e-6, "speed unchanged by smart aim");
});

test("legacy non-v05 orders still run normally with the shifted playfield", () => {
  const simulation = startRound(ORDERS[0], "legacy-shift-seed");
  launch(simulation);
  const snapshot = simulation.snapshot;
  assert.equal(snapshot.state, "Playing");
  assert.equal(simulation.balls[0].y > PADDLE_Y, true);
});
