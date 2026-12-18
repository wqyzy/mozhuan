import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { RARITY_CONFIG, V05_ORDERS, buildSceneOrderVariant, calculateQuality, SCENE_ORDERS } from "../game/assets/scripts/core/model.ts";
import { FIXED_DT, RoundSimulation } from "../game/assets/scripts/core/simulation.ts";
import { CHEST_THRESHOLDS } from "../game/assets/scripts/data/chests.ts";
import { V05_RESOURCE_PATHS } from "../game/assets/scripts/data/asset-manifest.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (relative) => fs.readFileSync(path.join(ROOT, relative), "utf8").replace(/\r\n/g, "\n");
const viewSource = read("game/assets/scripts/presentation/GrayboxView.ts");
const gameSource = read("game/assets/scripts/runtime/GrayboxGame.ts");
const textSource = read("game/assets/scripts/data/text.ts");

function methodSource(name) {
  const candidates = ["  " + name + "(", "  private " + name + "("]
    .map((signature) => viewSource.indexOf(signature))
    .filter((index) => index >= 0);
  assert.ok(candidates.length > 0, "missing GrayboxView method " + name);
  const start = Math.min(...candidates);
  const end = viewSource.indexOf("\n  }", start);
  assert.notEqual(end, -1, "missing method end for " + name);
  return viewSource.slice(start, end + 4);
}

function startRound(order, seed, toolId) {
  const simulation = new RoundSimulation({ order, seed, toolId });
  simulation.handleCommand({ type: "START_ROUND", orderId: order.id, toolId });
  simulation.handleCommand({ type: "LAUNCH_BALL" });
  simulation.drainEvents();
  return simulation;
}

test("rarity tiers scale only unbreakable rebound bricks: breakable bricks stay, normal is 1/4 and steps increase evenly", () => {
  // 2026-12-18 用户修正：减少的是无法打碎的铁块（回弹砖），普通为神话基准 1/4，普通→神话均匀增加；可击碎砖块数量不变。
  assert.deepEqual(
    ["normal", "fine", "rare", "epic", "mythic"].map((rarity) => RARITY_CONFIG[rarity].sceneBumperRatio),
    [0.25, 0.4375, 0.625, 0.8125, 1],
  );
  for (const order of [SCENE_ORDERS[0], SCENE_ORDERS[12], SCENE_ORDERS[24]]) {
    const variants = ["normal", "fine", "rare", "epic", "mythic"].map((rarity) => buildSceneOrderVariant(order, rarity));
    for (const variant of variants) assert.equal(variant.brickCount, order.brickCount, `${order.id}: breakable brick count stays the same across rarities`);
    const bumpers = variants.map((variant) => variant.bumperCount);
    assert.equal(bumpers[4], order.bumperCount, "mythic keeps the current unbreakable brick count as the baseline");
    assert.equal(bumpers[0], Math.max(4, Math.round(order.bumperCount * 0.25)), "normal unbreakable bricks are a quarter of the baseline");
    const steps = bumpers.slice(1).map((count, index) => count - bumpers[index]);
    for (const step of steps) assert.ok(step > 0, `${order.id}: unbreakable brick counts strictly increase`);
    assert.ok(Math.max(...steps) - Math.min(...steps) <= 1, `${order.id}: steps are even, got ${steps.join("/")}`);
  }
  const base = SCENE_ORDERS[0];
  const normalVariant = buildSceneOrderVariant(base, "normal");
  const normalSim = startRound(normalVariant, "brick-normal-ratio");
  const mythicSim = startRound(buildSceneOrderVariant(base, "mythic"), "brick-mythic-ratio");
  assert.equal(normalSim.snapshot.bricksRemaining, base.brickCount);
  assert.equal(mythicSim.snapshot.bricksRemaining, base.brickCount);
  assert.equal(normalSim.snapshot.bumpers, normalVariant.bumperCount);
  assert.ok(normalSim.snapshot.bumpers < mythicSim.snapshot.bumpers);
});

test("time bonus drop extends the clock without touching ball speed", () => {
  const order = SCENE_ORDERS[0];
  const simulation = startRound(order, "time-drop-speed");
  const ball = simulation.balls.find((candidate) => candidate.active);
  const speedBefore = Math.hypot(ball.vx, ball.vy);
  const remainingBefore = simulation.snapshot.timeRemainingMs;
  simulation.applyDrop("time");
  assert.equal(simulation.snapshot.timeRemainingMs, remainingBefore + 10000);
  assert.equal(Math.hypot(ball.vx, ball.vy), speedBefore, "time drop must not alter ball velocity");
  simulation.stepFixed();
  assert.ok(Math.abs(Math.hypot(ball.vx, ball.vy) - speedBefore) <= speedBefore * FIXED_DT * 0.08 + 1e-6);
});

test("speed-up card applies once and ramps existing and new balls gradually", () => {
  const order = V05_ORDERS.find((candidate) => candidate.rarity === "mythic");
  const simulation = startRound(order, "card-speed-once");
  simulation.openChoice();
  assert.equal(simulation.state, "Choice");
  simulation.handleCommand({ type: "CHOOSE_CARD", cardId: "add-coal" });
  simulation.drainEvents();
  // 清空砖块，只观察卡牌提速后的球速平滑跟进（避免击砖进度或掉落干扰）。
  for (const brick of simulation.bricks) brick.alive = false;
  const activeBalls = () => simulation.balls.filter((candidate) => candidate.active);
  assert.equal(activeBalls().length, 2);
  for (const ball of activeBalls()) {
    const speed = Math.hypot(ball.vx, ball.vy);
    assert.ok(speed <= 500 * 1.05 + 1e-6, "no instant double 5% boost on spawn, got " + speed);
  }
  for (let frame = 0; frame < 80; frame++) {
    const before = new Map(activeBalls().map((ball) => [ball.id, Math.hypot(ball.vx, ball.vy)]));
    simulation.stepFixed();
    for (const ball of activeBalls()) {
      const previous = before.get(ball.id);
      if (previous === undefined) continue;
      const current = Math.hypot(ball.vx, ball.vy);
      assert.ok(current <= previous * (1 + FIXED_DT * 0.08) + 1e-6, "frame speed jump must stay under 8%/s");
      assert.ok(current <= 500 * 1.05 + 1e-6, "target speed never exceeds base * 1.05");
    }
  }
  for (const ball of activeBalls()) {
    const speed = Math.hypot(ball.vx, ball.vy);
    assert.ok(Math.abs(speed - 500 * 1.05) < 1.5, "both balls settle on the single 1.05 target, got " + speed);
  }
});

test("overdrive enters and leaves smoothly, and no ball ever gains speed in a single frame", () => {
  const order = V05_ORDERS.find((candidate) => candidate.rarity === "mythic");
  const simulation = startRound(order, "speed-stability");
  simulation.random = () => 0.5;
  for (let frame = 0; frame < 60 * 45; frame++) {
    if (simulation.state === "Choice") {
      const cardId = simulation.snapshot.offeredCardIds[0];
      if (cardId) simulation.handleCommand({ type: "CHOOSE_CARD", cardId });
    }
    if (simulation.state === "Playing" || simulation.state === "Boss") {
      const balls = simulation.getRenderState().balls;
      let lowest = null;
      for (const ball of balls) if (!lowest || ball.y < lowest.y) lowest = ball;
      if (lowest) simulation.handleCommand({ type: "SET_PADDLE_X", x: lowest.x });
    }
    const before = new Map(simulation.balls.filter((ball) => ball.active).map((ball) => [ball.id, Math.hypot(ball.vx, ball.vy)]));
    simulation.stepFixed();
    for (const ball of simulation.balls) {
      if (!ball.active) continue;
      const previous = before.get(ball.id);
      if (previous === undefined || previous < 1) continue;
      const current = Math.hypot(ball.vx, ball.vy);
      // 只允许 8%/s 的渐进提速与上限截断：任意一帧都不应出现超过 1% 的球速阶跃。
      assert.ok(current <= previous * (1 + FIXED_DT * 0.08) + 1e-4, `frame ${frame} ball ${ball.id} jumped ${previous} -> ${current}`);
      assert.ok(current >= previous * 0.995, `frame ${frame} ball ${ball.id} unexpectedly dropped ${previous} -> ${current}`);
    }
    if (simulation.state === "GradeSettlement" || simulation.state === "FailSettlement") break;
  }
});

test("score formula spreads typical runs 60-80 and strong runs 90-100", () => {
  const typical = calculateQuality({ completion: 1, fireLeftRatio: 2 / 3, maxCombo: 100, eyeClearRatio: 0.8, result: "clear", elapsedMs: 150000, softLimitMs: 160000, hardLimitMs: 245000 }, 10);
  assert.ok(typical.score >= 60 && typical.score <= 80, "typical score " + typical.score);
  const strong = calculateQuality({ completion: 1, fireLeftRatio: 1, maxCombo: 170, eyeClearRatio: 1, result: "clear", elapsedMs: 115000, softLimitMs: 160000, hardLimitMs: 245000 }, 10);
  assert.ok(strong.score >= 90, "strong score " + strong.score);
  assert.ok(strong.score - typical.score >= 20, "spread between typical and strong runs");
  const perfect = calculateQuality({ completion: 1, fireLeftRatio: 1, maxCombo: 200, eyeClearRatio: 1, result: "clear", elapsedMs: 100000, softLimitMs: 160000, hardLimitMs: 245000 }, 10);
  assert.equal(perfect.score, 100);
  for (const result of [typical, strong, perfect]) {
    assert.equal(result.breakdown.reduce((sum, item) => sum + item.earned, 0), result.score, "breakdown sums to score");
  }
});

test("chest thresholds are 250 / 350 / 450 across data, view model and copy", () => {
  assert.deepEqual([...CHEST_THRESHOLDS], [250, 350, 450]);
  assert.match(gameSource, /chests: CHEST_THRESHOLDS\.map\(\(threshold\) => \(\{/);
  assert.doesNotMatch(gameSource, /\[375, 450, 500\]/);
  assert.match(textSource, /阈值 250 \/ 350 \/ 450/);
});

test("game title is 炉火不熄 fire emblem with baked 超级打砖块 subtitle, moved up with story panel moved down", () => {
  assert.equal(V05_RESOURCE_PATHS["v05.ui.title.ink"], "v0.5/formal/title/fire-emblem-title-1280x720");
  assert.ok(fs.existsSync(path.join(ROOT, "game/assets/v05/formal/title/fire-emblem-title-1280x720.png")));
  assert.ok(fs.existsSync(path.join(ROOT, "game/assets/v05/formal/title/fire-emblem-title-1280x720.png.meta")));
  const intro = methodSource("renderIntroScene");
  assert.match(intro, /this\.makeAssetSprite\("v05\.ui\.title\.ink", this\.uiRoot, 0, 445, 660, 372\)/);
  assert.doesNotMatch(intro, /FlameTitle/);
  assert.match(intro, /this\.makeStoryPanel\(0, 35, P01_INTRO_LAYOUT\.panelWidth, 220, "v05\.ui\.pilot\.home\.panel\.dialog"\)/);
  assert.match(intro, /MVP_TEXT\["sys\.scene\.tutorial\.role"\], 0, 70, 24/);
  assert.match(intro, /"从今天起，接手半间炉。", 0, 5, 24/);
  // 2026-12-18 用户确认：首页大标题为「炉火不熄」火焰战徽，后续页面左上角牌匾仍保持「炉火不熄」。
  assert.match(methodSource("showSceneHub"), /this\.makeLabel\("炉火不熄", title\.x, title\.y, 40/);
  assert.doesNotMatch(methodSource("showSceneHub"), /this\.makeLabel\("铁匠打砖块"/);
  assert.match(textSource, /"sys\.shop\.title": "炉火不熄 · 铺子"/);
});

test("scene hub bottom dock has four single-row buttons moved down and replay uses 24px text", () => {
  assert.match(viewSource, /primary: \{ x: 45, y: 472, width: 270, height: 48 \}/);
  assert.match(viewSource, /shortcuts: \{ x: 21, y: 546, width: 75, height: 48, stepX: 81, count: 4 \}/);
  const hub = methodSource("showSceneHub");
  assert.match(hub, /\}, true, 24, false, undefined, undefined, "button", "lg"\);/);
  const labels = ["炉具", "宝箱", "图鉴", "设置"].map((label) => hub.indexOf('label: "' + label + '"'));
  assert.ok(labels.every((index) => index >= 0), "all four dock labels exist");
  assert.deepEqual([...labels].sort((a, b) => a - b), labels);
  assert.match(hub, /shortcut\.x \+ index \* shortcut\.stepX/);
});

test("codex palette defines macaron pencils for all five rarities including normal and fine", () => {
  const start = viewSource.indexOf("const CODEX_RARITY_GRADIENT");
  assert.ok(start >= 0);
  const block = viewSource.slice(start, viewSource.indexOf("};", start) + 2);
  for (const rarity of ["normal", "fine", "rare", "epic", "mythic"]) {
    assert.match(block, new RegExp(rarity + ": \\{ deep: new Color\\("), rarity + " palette");
  }
  // 2026-12-18 用户补充：神话的金色要更浓更亮，和普通订单图鉴区分开。
  assert.match(block, /mythic: \{ deep: new Color\(202, 146, 58\), mid: new Color\(236, 182, 76\), bright: new Color\(252, 216, 120\)/);
  const normalBase = block.match(/normal: \{ deep: new Color\((\d+), (\d+), (\d+)\)/);
  const mythicBase = block.match(/mythic: \{ deep: new Color\((\d+), (\d+), (\d+)\)/);
  assert.ok(normalBase && mythicBase);
  const saturation = (match) => Math.max(Number(match[1]), Number(match[2]), Number(match[3])) - Math.min(Number(match[1]), Number(match[2]), Number(match[3]));
  assert.ok(saturation(mythicBase) > saturation(normalBase) * 2, "mythic gold must be clearly more saturated than normal");
  for (const [name, hexLike] of [["old saturated blue", "new Color(16, 40, 124)"], ["old saturated purple", "new Color(54, 18, 112)"], ["old saturated orange", "new Color(112, 44, 6)"]]) {
    assert.equal(block.includes(hexLike), false, name + " must be replaced by muted macaron colors");
  }
  assert.doesNotMatch(viewSource, /rarity !== "rare" && rarity !== "epic" && rarity !== "mythic"/);
  // 效果从普通到神话逐级增强：普通 0 道扫光/0 星屑，神话 3 道扫光/12 星屑/金环/四角星。
  assert.match(viewSource, /normal: \{ beams: 0, sparkles: 0, breathe: 0, halo: 0, rim: 0\.24/);
  assert.match(viewSource, /mythic: \{ beams: 3, sparkles: 12, breathe: 0\.16, halo: 0\.5, rim: 0\.58, hatch: 0\.06, ring: 0\.55, corners: 4/);
});

test("order page footer buttons are renamed to 炉具 and 宝箱 with centred icon-text layout", () => {
  const orders = methodSource("showSceneOrders");
  assert.match(orders, /this\.makeButton\("炉具", left\.x, left\.y, left\.width, left\.height, \(\) => this\.command\(\{ type: "ENTER_SHOP" \}\), false, 24, false, "v05\.ui\.icon\.furnace", undefined, "button", "md", true\);/);
  assert.match(orders, /this\.makeButton\("宝箱", right\.x, right\.y, right\.width, right\.height, \(\) => this\.command\(\{ type: "OPEN_SCENE_INVENTORY", sceneId: view\.sceneId \}\), false, 24, false, "v05\.ui\.icon\.chest", undefined, "button", "md", true\);/);
  assert.doesNotMatch(orders, /"炉具铺"|"宝箱装备"/);
  assert.doesNotMatch(viewSource, /宝箱装备 · /, "codex appearance source labels also use 宝箱");
});
