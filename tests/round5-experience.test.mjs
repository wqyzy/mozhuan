import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ORDERS, RARITY_CONFIG } from "../game/assets/scripts/core/model.ts";
import { PADDLE_CATCH_MARGIN, PADDLE_HEIGHT, PADDLE_Y, RoundSimulation } from "../game/assets/scripts/core/simulation.ts";
import { SCENES, SCENE_ORDERS, buildSceneOrderVariant, getSceneOrderRerollCost } from "../game/assets/scripts/data/scenes.ts";
import {
  createInitialSaveData,
  deserialize,
  getSceneOrderRarity,
  rerollSceneOrderRarity,
  serialize,
} from "../game/assets/scripts/core/save.ts";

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

function startRound(order, seed = "round5") {
  const simulation = new RoundSimulation({ order, layoutId: order.patternId, seed });
  simulation.handleCommand({ type: "START_ROUND", orderId: order.id, layoutId: order.patternId });
  simulation.drainEvents();
  return simulation;
}
function launch(simulation) {
  simulation.handleCommand({ type: "LAUNCH_BALL" });
  simulation.drainEvents();
}
function activeBall(simulation) {
  return simulation.balls.find((ball) => ball.active);
}

test("order rarity scales ball speed, acceleration, unbreakable bricks and reward while breakable bricks stay", () => {
  const base = SCENE_ORDERS[0];
  const variants = Object.fromEntries(["normal", "fine", "rare", "epic", "mythic"].map((rarity) => [rarity, buildSceneOrderVariant(base, rarity)]));
  for (const rarity of ["normal", "fine", "rare", "epic", "mythic"]) {
    assert.equal(variants[rarity].rarity, rarity);
    assert.equal(variants[rarity].id, base.id, "variant keeps the scene order identity");
  }
  // 2026-12-18 修正：可击碎砖块数量各品级一致；无法打碎的铁块（回弹砖）/核心/奖励随品级递增，神话为 1.0 基准。
  for (const rarity of ["normal", "fine", "rare", "epic", "mythic"]) {
    assert.equal(variants[rarity].brickCount, base.brickCount, rarity + " breakable brick count unchanged");
  }
  assert.ok(variants.normal.bumperCount < variants.fine.bumperCount);
  assert.ok(variants.fine.bumperCount < variants.rare.bumperCount);
  assert.ok(variants.rare.bumperCount < variants.epic.bumperCount);
  assert.ok(variants.epic.bumperCount < variants.mythic.bumperCount);
  assert.equal(variants.mythic.bumperCount, base.bumperCount);
  assert.equal(variants.mythic.coreMaxHp, base.coreMaxHp);
  assert.ok(variants.normal.coreMaxHp < variants.mythic.coreMaxHp);
  assert.ok(variants.normal.basePrice < variants.mythic.basePrice);
  // 2026-12-17 用户要求：基础球速 500 保持不变，但加速幅度与最高球速下调（0.012 / 620），避免越打越快。
  assert.equal(RARITY_CONFIG.mythic.ballSpeed, 500);
  assert.equal(RARITY_CONFIG.mythic.speedAccelStep, 0.012);
  assert.equal(RARITY_CONFIG.mythic.maxBallSpeed, 620);
  assert.ok(RARITY_CONFIG.normal.ballSpeed < RARITY_CONFIG.fine.ballSpeed);
  assert.ok(RARITY_CONFIG.fine.ballSpeed < RARITY_CONFIG.rare.ballSpeed);
  assert.ok(RARITY_CONFIG.rare.ballSpeed < RARITY_CONFIG.epic.ballSpeed);
  assert.ok(RARITY_CONFIG.epic.ballSpeed < RARITY_CONFIG.mythic.ballSpeed);
  assert.ok(RARITY_CONFIG.normal.speedAccelStep < RARITY_CONFIG.mythic.speedAccelStep);
  assert.ok(RARITY_CONFIG.normal.maxBallSpeed < RARITY_CONFIG.mythic.maxBallSpeed);

  for (const rarity of ["normal", "mythic"]) {
    const simulation = startRound(variants[rarity], "speed-" + rarity);
    launch(simulation);
    const ball = activeBall(simulation);
    assert.equal(Math.round(Math.hypot(ball.vx, ball.vy)), RARITY_CONFIG[rarity].ballSpeed, rarity + " launch speed");
    simulation.speedMultiplier = 1;
    simulation.clearedBreakable = 10;
    const expected = Math.min(
      RARITY_CONFIG[rarity].maxBallSpeed,
      RARITY_CONFIG[rarity].ballSpeed * (1 + RARITY_CONFIG[rarity].speedAccelStep),
    );
    assert.ok(Math.abs(simulation.currentBaseSpeed() - expected) < 1e-9, rarity + " acceleration step");
    ball.vx = 9999;
    ball.vy = 0;
    simulation.capBallSpeed(ball);
    assert.ok(Math.round(Math.hypot(ball.vx, ball.vy)) === RARITY_CONFIG[rarity].maxBallSpeed, rarity + " speed cap");
  }
  const normalSim = startRound(variants.normal, "brick-normal");
  assert.equal(normalSim.snapshot.bricksRemaining, variants.normal.brickCount);
  const mythicSim = startRound(variants.mythic, "brick-mythic");
  assert.equal(mythicSim.snapshot.bricksRemaining, variants.mythic.brickCount);
  assert.ok(normalSim.snapshot.bumpers < mythicSim.snapshot.bumpers);
});

test("paddle collision catches balls in a small margin outside the visible bar", () => {
  assert.equal(PADDLE_CATCH_MARGIN, 10);
  const simulation = startRound(ORDERS[0], "catch-margin");
  launch(simulation);
  for (const brick of simulation.bricks) brick.alive = false;
  const ball = activeBall(simulation);
  const visibleHalf = simulation.getRenderState().paddleWidth / 2;
  assert.equal(simulation.getRenderState().paddleWidth, 140, "visible paddle width stays 140");
  // 球心在可见杆体右侧 16px：旧判定（半宽 70 + 球半径 9 = 79）会漏球，新宽容区（80 + 9 = 89）能接住。
  ball.x = visibleHalf + PADDLE_CATCH_MARGIN + 6;
  ball.y = PADDLE_Y + 15;
  ball.prevX = ball.x;
  ball.prevY = PADDLE_Y + 15;
  ball.vx = 0;
  ball.vy = -520;
  simulation.stepFixed();
  assert.ok(simulation.drainEvents().some((event) => event.type === "PADDLE_HIT"), "margin catch must bounce");
  // 超过宽容区 + 球半径后仍然会漏球，不会变成过宽粘板。
  const outside = startRound(ORDERS[0], "catch-outside");
  launch(outside);
  for (const brick of outside.bricks) brick.alive = false;
  const miss = activeBall(outside);
  miss.x = visibleHalf + PADDLE_CATCH_MARGIN + 11;
  miss.y = PADDLE_Y + 15;
  miss.prevX = miss.x;
  miss.prevY = PADDLE_Y + 15;
  miss.vx = 0;
  miss.vy = -520;
  outside.stepFixed();
  assert.equal(outside.drainEvents().some((event) => event.type === "PADDLE_HIT"), false, "outside margin still misses");
});

test("paddle touch drag uses 1.2x sensitivity and clamps to the screen edge", () => {
  assert.match(viewSource, /const PADDLE_TOUCH_SENSITIVITY = 1\.2;/);
  const touch = methodSource("onTouchMove");
  assert.match(touch, /MOVE_PADDLE_BY", deltaX: deltaX \* PADDLE_TOUCH_SENSITIVITY/);
  const simulation = startRound(ORDERS[0], "sensitivity");
  simulation.handleCommand({ type: "MOVE_PADDLE_BY", deltaX: 30 });
  assert.equal(Math.round(simulation.getRenderState().paddleX), 30);
  simulation.handleCommand({ type: "MOVE_PADDLE_BY", deltaX: 9999 });
  assert.equal(Math.round(simulation.getRenderState().paddleX), 360 - 70, "paddle clamps when its edge reaches the wall");
});

test("scene order rarity can be rerolled to every rarity and persists", () => {
  const first = SCENE_ORDERS[0];
  const second = SCENE_ORDERS[1];
  // 2026-12-17：初始订单不再默认出现高阶，神话只能刷新获得；刷新按场景扣铜钱（2/4/6/8/10）。
  assert.ok(!SCENE_ORDERS.some((order) => order.rarity === "mythic"), "initial scene orders never start mythic");
  assert.deepEqual(SCENES.map((scene) => getSceneOrderRerollCost(scene.id)), [2, 4, 6, 8, 10]);
  const initial = { ...createInitialSaveData(), coins: 100 };
  assert.equal(getSceneOrderRarity(initial, first.id), first.rarity);
  assert.throws(() => rerollSceneOrderRarity(initial, second.id), /locked/i, "locked orders cannot reroll");
  const broke = { ...initial, coins: 1 };
  assert.throws(() => rerollSceneOrderRarity(broke, first.id, 0.5), /coins/i, "reroll requires enough coins");
  assert.equal(broke.coins, 1, "failed reroll does not spend coins");
  // 换品必定换成不同品级，并扣掉当前场景的刷新费用。
  const next = rerollSceneOrderRarity(initial, first.id, 0.999);
  assert.notEqual(getSceneOrderRarity(next, first.id), getSceneOrderRarity(initial, first.id));
  assert.equal(next.coins, 100 - getSceneOrderRerollCost(first.sceneId));
  const restored = deserialize(serialize(next));
  assert.equal(getSceneOrderRarity(restored, first.id), getSceneOrderRarity(next, first.id));
  // 连续刷新能覆盖全部五种品级（每个权重都为正，且排除当前品级）。
  let rolling = initial;
  const seen = new Set([getSceneOrderRarity(rolling, first.id)]);
  for (let index = 0; index < 40; index++) {
    rolling = rerollSceneOrderRarity(rolling, first.id, ((index * 37) % 100) / 100);
    seen.add(getSceneOrderRarity(rolling, first.id));
  }
  assert.deepEqual([...seen].sort(), ["epic", "fine", "mythic", "normal", "rare"]);
  // 脏数据会被清洗掉。
  const dirty = deserialize(JSON.stringify({ ...serialize(initial), sceneProgress: { ...initial.sceneProgress, orderRarities: { unknown: "rare", [first.id]: "epic", [second.id]: "bogus" } } }));
  assert.equal(getSceneOrderRarity(dirty, first.id), "epic");
  assert.equal(Object.keys(dirty.sceneProgress.orderRarities).length, 1);
});

test("codex gives all five rarities macaron coloured-pencil backgrounds, including normal and fine", () => {
  const glow = methodSource("addCodexRarityGlow");
  assert.match(glow, /if \(!CODEX_RARITY_GRADIENT\[rarity\]\) return false;/);
  assert.doesNotMatch(glow, /rarity !== "rare"/, "normal and fine must also receive the coloured background");
  const draw = methodSource("drawCodexRarityGlow");
  assert.match(draw, /RARITY_STYLE\[effect\.rarity\]/);
  assert.match(draw, /effect\.kind === "cell"/);
  assert.match(draw, /effect\.kind === "slot"/);
  // 2026-12-18：普通只铺底色无流光；精良以上按 CODEX_RARITY_FX 档位逐级增加扫光/星屑/光环/金边。
  assert.match(draw, /const fx = CODEX_RARITY_FX\[effect\.rarity\];/);
  assert.match(draw, /this\.drawCodexRarityCellBackground\(g, effect\.rarity, this\.visualTime, effect\.seed, Boolean\(effect\.selected\)\);/);
  assert.doesNotMatch(draw, /this\.drawFlowingWaves\(g, 104, 108/);
  assert.match(draw, /if \(fx\.slotWaves <= 0\) return;/);
  assert.match(draw, /this\.drawFlowingWaves\(g, 46, 46, RARITY_STYLE\[effect\.rarity\], this\.visualTime, effect\.seed, fx\.slotWaves, fx\.slotAlpha\);/);
  assert.match(draw, /if \(fx\.detailWaves <= 0\) return;/);
  assert.match(draw, /this\.drawFlowingWaves\(g, 604, 320, RARITY_STYLE\[effect\.rarity\], this\.visualTime, effect\.seed, fx\.detailWaves, fx\.detailAlpha\);/);
  assert.doesNotMatch(draw, /g\.circle|g\.stroke|roundRect/);
  const cell = methodSource("drawCodexRarityCellBackground");
  assert.match(cell, /rarity: DailyOrderView\["rarity"\]/);
  assert.match(cell, /const palette = CODEX_RARITY_GRADIENT\[rarity\];/);
  assert.match(cell, /const fx = CODEX_RARITY_FX\[rarity\];/);
  assert.match(cell, /const size = 104;/);
  assert.match(cell, /mixColor\(palette\.deep, palette\.mid/);
  assert.match(cell, /mixColor\(palette\.mid, palette\.bright/);
  assert.match(cell, /for \(let beam = 0; beam < fx\.beams; beam\+\+\)/);
  assert.match(cell, /for \(let i = 0; i < fx\.sparkles; i\+\+\)/);
  assert.match(cell, /if \(fx\.ring > 0\)/);
  assert.match(cell, /if \(fx\.corners > 0\)/);
  assert.match(cell, /g\.roundRect\(-half \+ 1\.5, -half \+ 1\.5, size - 3, size - 3, radius - 1\);/);
  assert.match(cell, /if \(selected\) \{/);
  const codexGlow = methodSource("renderCodex");
  assert.match(codexGlow, /const cellHasGlow = Boolean\(entry\.seen && cellRarity\);/);
  assert.doesNotMatch(codexGlow, /name\.enableOutline = true;/, "pale paper backgrounds use dark pencil ink text, not white outline text");
  assert.match(codexGlow, /CODEX_RARITY_GRADIENT\[cellRarity\]\.ink/);
  assert.match(codexGlow, /this\.addCodexRarityGlow\(node, 0, 0, cellRarity, "cell", index \* 1\.7, selected\);/);
  const band = methodSource("drawFlowingWaveBand");
  assert.match(band, /Math\.sin/);
  assert.match(band, /Math\.pow\(Math\.sin\(Math\.PI \* u\), 0\.7\)/);
  assert.match(band, /g\.close\(\);\s*g\.fill\(\);/);
  const waves = methodSource("drawFlowingWaves");
  assert.match(waves, /const breath = 0\.72 \+ 0\.28 \* \(0\.5 \+ 0\.5 \* Math\.sin\(t \* 1\.8 \+ seed\)\)/);
  assert.match(waves, /mixColor\(sources\[i % 3\], style\.light/);
  assert.doesNotMatch(waves, /circle\(/);
  const codex = methodSource("renderCodex");
  assert.match(codex, /const cellRarity = this\.highestClearedRarity\(entry\.rarities\);/);
  assert.match(codex, /this\.addCodexRarityGlow\(node, 0, 0, cellRarity, "cell"/);
  assert.match(codex, /this\.addCodexRarityGlow\(this\.uiRoot, 0, detail\.y, selectedTopRarity, "detail"/);
  assert.match(codex, /this\.addCodexRarityGlow\(slot, 0, 0, itemRarity, "slot"/);
  const tick = methodSource("tick");
  assert.match(tick, /this\.drawCodexGlowEffects\(\)/);
  const clear = methodSource("clearUI");
  assert.match(clear, /this\.codexGlowEffects = \[\];/);
  // 2026-12-18：五档色板——普通暖米、精良薄荷、稀有雾蓝、史诗薰衣草、神话改用更浓的金色。
  assert.match(viewSource, /normal: \{ deep: new Color\(210, 192, 176\)[\s\S]*?fine: \{ deep: new Color\(176, 204, 190\)[\s\S]*?rare: \{ deep: new Color\(170, 190, 218\)[\s\S]*?epic: \{ deep: new Color\(190, 172, 210\)[\s\S]*?mythic: \{ deep: new Color\(202, 146, 58\)/);
  assert.doesNotMatch(viewSource, /new Color\(16, 40, 124\)|new Color\(54, 18, 112\)|new Color\(112, 44, 6\)/, "old high-saturation codex gradients are gone");
  // 档位强度：普通没有任何流动光效，神话光效最多最强。
  assert.match(viewSource, /normal: \{ beams: 0, sparkles: 0, breathe: 0, halo: 0, rim: 0\.24/);
  assert.match(viewSource, /mythic: \{ beams: 3, sparkles: 12, breathe: 0\.16, halo: 0\.5, rim: 0\.58, hatch: 0\.06, ring: 0\.55, corners: 4/);
});

