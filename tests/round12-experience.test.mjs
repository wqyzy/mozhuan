import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { V05_ORDERS } from "../game/assets/scripts/core/content.ts";
import { FIXED_DT, PADDLE_Y, RoundSimulation } from "../game/assets/scripts/core/simulation.ts";
import { CHEST_ITEMS } from "../game/assets/scripts/data/chests.ts";
import { BATTLE_HUD_LAYOUT } from "../game/assets/scripts/data/combat-hud-layout.ts";
import { V05_ANIMATION_FRAMES, V05_RESOURCE_PATHS, V05_SHEET_RECTS } from "../game/assets/scripts/data/asset-manifest.ts";
import { createInitialSaveData, equipChestItem, isPaddleLookUnlocked, sanitizeSaveData, setPaddleLook } from "../game/assets/scripts/core/save.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const viewSource = fs.readFileSync(path.join(ROOT, "game/assets/scripts/presentation/GrayboxView.ts"), "utf8").replace(/\r\n/g, "\n");

function methodSource(name) {
  const candidates = ["  " + name + "(", "  private " + name + "("]
    .map((signature) => viewSource.indexOf(signature))
    .filter((index) => index >= 0);
  assert.ok(candidates.length > 0, "missing method " + name);
  const start = Math.min(...candidates);
  const end = viewSource.indexOf("\n  }", start);
  assert.notEqual(end, -1, "missing method end " + name);
  return viewSource.slice(start, end + 4);
}

function startRound(order, seed = "round12", equipmentItemIds) {
  const simulation = new RoundSimulation({ order, seed, equipmentItemIds });
  simulation.handleCommand({ type: "START_ROUND", orderId: order.id, equipmentItemIds });
  simulation.handleCommand({ type: "LAUNCH_BALL" });
  simulation.drainEvents();
  return simulation;
}

test("slow expiry eases ball speed back instead of snapping to full speed", () => {
  const simulation = startRound(V05_ORDERS[0], "slow-release");
  for (const brick of simulation.bricks) brick.alive = false;
  const ball = simulation.balls.find((candidate) => candidate.active);
  ball.x = 0;
  ball.y = -350;
  ball.prevX = 0;
  ball.prevY = -350;
  ball.vx = 0;
  ball.vy = 400;
  simulation.applyDrop("slow");
  simulation.stepFixed();
  const slowStep = ball.y - (-350);
  assert.ok(Math.abs(slowStep - 400 * 0.7 * FIXED_DT) < 1e-6, "slow is 0.7x while active");

  // 缓时只剩最后一帧：结束后一帧不能让有效速度立刻回到 1.0。
  simulation.slowTimer = FIXED_DT;
  simulation.stepFixed();
  let previousY = ball.y;
  simulation.stepFixed();
  let previousStep = ball.y - previousY;
  assert.ok(previousStep < 400 * 0.8 * FIXED_DT, "first frames after slow expiry stay below 80% speed");
  let maxRatioJump = 0;
  // 2026-12-18：缓时结束恢复放慢到约 1.5 秒（0.3/0.2），循环给足 110 帧让球速回到全速。
  for (let i = 0; i < 110; i++) {
    previousY = ball.y;
    simulation.stepFixed();
    const step = ball.y - previousY;
    maxRatioJump = Math.max(maxRatioJump, Math.abs(step - previousStep));
    previousStep = step;
  }
  assert.ok(maxRatioJump < 400 * FIXED_DT * 0.02, "no single frame speeds up by more than 2%");
  assert.ok(previousStep > 400 * FIXED_DT * 0.98, "speed eventually recovers to full");
});

test("brick progress speed-up is spread across frames and capped", () => {
  const simulation = startRound(V05_ORDERS.find((order) => order.rarity === "mythic"), "progress-ramp");
  for (const brick of simulation.bricks) if (brick.type !== "core") brick.alive = false;
  const ball = simulation.balls.find((candidate) => candidate.active);
  ball.x = 0;
  ball.y = -300;
  ball.prevX = 0;
  ball.prevY = -300;
  ball.vx = 300;
  ball.vy = 400;
  simulation.clearedBreakable = 9;
  const brick = simulation.bricks.find((candidate) => candidate !== simulation.bossCore);
  brick.alive = true;
  brick.type = "normal";
  brick.hp = 1;
  brick.maxHp = 1;
  brick.x = 0;
  brick.y = 400;
  const speedBefore = Math.hypot(ball.vx, ball.vy);
  simulation.damageBrick(brick);
  const speedAfterBreak = Math.hypot(ball.vx, ball.vy);
  assert.ok(Math.abs(speedAfterBreak - speedBefore) < 1e-9, "breaking a brick does not instantly scale current ball speed");
  simulation.stepFixed();
  const speedAfterStep = Math.hypot(ball.vx, ball.vy);
  assert.ok(speedAfterStep > speedBefore, "progress speed-up still applies over time");
  assert.ok(speedAfterStep <= speedBefore * (1 + FIXED_DT * 0.08 + 1e-6), "speed-up per frame is bounded");
});

test("power +1 splash only reaches bricks within two grid cells", () => {
  const simulation = startRound(V05_ORDERS.find((order) => order.rarity === "mythic"), "splash-range");
  simulation.waterSplash = true;
  const bricks = simulation.bricks.filter((candidate) => candidate.type !== "core");
  const [target, near, far] = bricks;
  for (const brick of simulation.bricks) brick.alive = false;
  target.alive = true; target.type = "normal"; target.hp = 1; target.maxHp = 1;
  near.alive = true; near.type = "normal"; near.hp = 1; near.maxHp = 1;
  far.alive = true; far.type = "normal"; far.hp = 1; far.maxHp = 1;
  target.x = 0; target.y = 0;
  near.x = 68; near.y = 0; // exactly two columns away (33+1)*2
  far.x = 102; far.y = 0; // three columns away
  simulation.damageBrick(target);
  assert.equal(near.alive, false, "brick within two cells is shattered");
  assert.equal(far.alive, true, "brick farther than two cells is untouched");
});

test("finale overlay intercepts taps so the settlement buttons underneath are not clicked", () => {
  const start = methodSource("startFinaleOverlay");
  const button = methodSource("makeButton");
  assert.match(start, /overlay\.on\(Input\.EventType\.TOUCH_START, \(\) => \{[\s\S]*?this\.finishFinaleOverlay\(\);/);
  assert.match(start, /overlay\.on\(Input\.EventType\.TOUCH_END, \(\) => \{\}, this\);/);
  assert.match(button, /if \(this\.finaleOverlay\) return;/);
});

test("battle paddle and hint move down while bricks stay put, and the battle backdrop fills tall screens", () => {
  assert.ok(PADDLE_Y < -455, "paddle moved lower than the old -455 position");
  assert.ok(BATTLE_HUD_LAYOUT.hintY < -300, "controls hint moves down with the paddle");
  const draw = methodSource("drawBackground");
  assert.match(draw, /visibleHalfHeight/);
  assert.match(draw, /g\.fillRect\(-360, 640, 720, halfHeight - 640\);/);
  assert.match(draw, /g\.fillRect\(-360, -halfHeight, 720, halfHeight - 640\);/);
});

test("new prism ball, prism paddle and pink echo paddle are selectable and wired to assets", () => {
  const ids = CHEST_ITEMS.map((item) => item.id);
  for (const id of ["ball-prism", "paddle-prism", "paddle-echo"]) assert.ok(ids.includes(id), id);
  assert.equal(CHEST_ITEMS.find((item) => item.id === "ball-prism").slot, "ball");
  assert.equal(CHEST_ITEMS.find((item) => item.id === "paddle-prism").slot, "paddle");
  assert.equal(CHEST_ITEMS.find((item) => item.id === "paddle-echo").slot, "paddle");

  let save = sanitizeSaveData({
    ...createInitialSaveData(),
    inventory: {
      "ball-prism": { itemId: "ball-prism", rarity: "epic", count: 1 },
      "paddle-prism": { itemId: "paddle-prism", rarity: "epic", count: 1 },
      "paddle-echo": { itemId: "paddle-echo", rarity: "epic", count: 1 },
    },
  });
  assert.equal(isPaddleLookUnlocked(save, "paddle-prism"), true);
  assert.equal(isPaddleLookUnlocked(save, "paddle-echo"), true);
  save = equipChestItem(save, "ball-prism");
  assert.equal(save.equipment.ballItemId, "ball-prism");
  save = equipChestItem(save, "paddle-prism");
  assert.equal(save.paddleLook, "paddle-prism");
  save = equipChestItem(save, "paddle-echo");
  assert.equal(save.paddleLook, "paddle-echo");
  assert.equal(setPaddleLook(save, "paddle-prism").paddleLook, "paddle-prism");

  assert.equal(V05_RESOURCE_PATHS["v05.ball.prism"], "v0.5/formal/b17/ball-prism-128");
  assert.equal(V05_RESOURCE_PATHS["v05.paddle.prism"], "v0.5/formal/b18/paddle-prism-128");
  assert.equal(V05_RESOURCE_PATHS["v05.paddle.echo"], "v0.5/formal/b18/paddle-echo-128");
  for (const file of [
    "game/assets/v05/formal/b17/ball-prism-128.png",
    "game/assets/v05/formal/b18/paddle-prism-128.png",
    "game/assets/v05/formal/b18/paddle-echo-128.png",
    "game/assets/v05/core/A03/frames/frame_06_五彩流光.png",
    "game/assets/v05/core/A03/frames/frame_07_回响.png",
  ]) {
    assert.ok(fs.existsSync(path.join(ROOT, file)), file);
  }
  assert.equal(V05_ANIMATION_FRAMES.A03.length, 8);
  assert.equal(V05_SHEET_RECTS.A03.length, 8);
  assert.match(viewSource, /"paddle-prism": 6,\s*"paddle-echo": 7,/);
  assert.match(viewSource, /private drawPrismBallSheen\(/);
  assert.match(viewSource, /private drawPrismPaddleSheen\(/);
  assert.match(viewSource, /private drawEchoPaddleGlow\(/);
  // 新增皮肤后宝箱装备页卡片超过一屏，两列卡片共用拖动滚动。
  const inventory = methodSource("showSceneInventory");
  assert.match(inventory, /InventoryCardViewport/);
  assert.match(viewSource, /private onCardScrollMove\(/);
});
