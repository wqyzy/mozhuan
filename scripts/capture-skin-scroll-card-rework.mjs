// 2026-12-17 本轮三类前端/战斗修改取证：
// 精品出炉卡、铺子炉具下拉滚动、图鉴套装奖励点击不跳页、宝箱皮肤列表与战斗球皮/拖尾/挡板皮肤、加宽只加宽。
// 前置：静态服务指向 game/build/web-mobile（默认 8797），Chrome 已开 CDP（默认 9252）。
import fs from "node:fs/promises";
import path from "node:path";

const ROOT = process.cwd();
const OUT = path.join(ROOT, "docs/validation/evidence/2026-12-17-skin-scroll-card-rework");
await fs.mkdir(OUT, { recursive: true });
const CDP_PORT = process.env.CDP_PORT ?? "9252";
const PREVIEW_URL = process.env.PREVIEW_URL ?? "http://127.0.0.1:8797/index.html";
const target = (await fetch(`http://127.0.0.1:${CDP_PORT}/json/list`).then((r) => r.json())).find((item) => item.type === "page");
if (!target) throw new Error("No Chrome page target");
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve, reject) => { ws.addEventListener("open", resolve, { once: true }); ws.addEventListener("error", reject, { once: true }); });
let id = 0;
const pending = new Map();
const consoleErrors = [];
const exceptions = [];
ws.addEventListener("message", (event) => {
  const message = JSON.parse(event.data);
  if (message.id) {
    const entry = pending.get(message.id);
    if (!entry) return;
    pending.delete(message.id);
    if (message.error) entry.reject(new Error(JSON.stringify(message.error)));
    else entry.resolve(message.result);
    return;
  }
  if (message.method === "Runtime.consoleAPICalled" && message.params.type === "error") consoleErrors.push(message.params.args.map((arg) => arg.value ?? arg.description ?? "").join(" "));
  if (message.method === "Runtime.exceptionThrown") exceptions.push(message.params.exceptionDetails);
});
function send(method, params = {}) {
  const requestId = ++id;
  return new Promise((resolve, reject) => { pending.set(requestId, { resolve, reject }); ws.send(JSON.stringify({ id: requestId, method, params })); });
}
async function evaluate(expression) {
  const result = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
  if (result.exceptionDetails) throw new Error(JSON.stringify(result.exceptionDetails));
  return result.result.value;
}
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
async function waitFor(expression, timeoutMs = 30000) {
  const startedAt = Date.now();
  while (Date.now() - startedAt < timeoutMs) {
    if (await evaluate(expression)) return;
    await delay(120);
  }
  throw new Error("timeout " + expression);
}
const shots = {};
async function shot(name) {
  const result = await send("Page.captureScreenshot", { format: "png", fromSurface: true, captureBeyondViewport: false });
  const file = path.join(OUT, name);
  await fs.writeFile(file, Buffer.from(result.data, "base64"));
  shots[name.replace(/\.png$/, "")] = path.relative(ROOT, file);
  return shots[name];
}
const records = [];
function note(name, value) { records.push({ name, value }); }

const API = "globalThis.__furnaceFireAutomation__";
const ORDER_ID = "scene-lantern-street-1-light-hook";
const ITEM_RARITIES = {
  "ball-clean-stone": "normal", "paddle-old-wood": "normal",
  "ball-warm-copper": "fine", "paddle-ember-pattern": "fine",
  "ball-liquid-gold": "rare", "paddle-hear-fire": "rare",
  "paddle-iron": "epic", "ball-starfire": "epic", "ball-echo": "epic",
  "paddle-heart": "mythic", "ball-undying": "mythic",
};
const ALL_ITEMS = Object.keys(ITEM_RARITIES);
async function setupSave(overrides = {}) {
  await evaluate(`(() => {
    const api = ${API};
    const save = api.getSaveData();
    save.introSeen = true;
    save.pendingSettlement = null;
    save.coins = 1822;
    save.fragments = ${overrides.fragments ?? 0};
    save.unlockedToolIds = ["gold-chisel","bronze-mirror","bellows","charcoal-tongs","split-hammer","fire-hood","long-lamp","core-pick"];
    save.unlockedSetIds = ${JSON.stringify(overrides.unlockedSetIds ?? ["shangyuan-lamps", "liujin", "buxi"])};
    save.selectedSkin = ${JSON.stringify(overrides.selectedSkin ?? "default")};
    save.itemEffectsEnabled = true;
    save.inventory = {};
    ${overrides.inventory ? `for (const [itemId, rarity] of Object.entries(${JSON.stringify(ITEM_RARITIES)})) save.inventory[itemId] = { itemId, rarity, count: 1 };` : ""}
    save.equipment = { ballItemId: ${JSON.stringify(overrides.ballItemId ?? null)}, paddleItemId: ${JSON.stringify(overrides.paddleItemId ?? null)} };
    save.sceneProgress.currentSceneId = "lantern-street";
    save.sceneProgress.unlockedSceneIds = ["lantern-street","ancient-temple","farmstead","embroidery-workshop","ferry-crossing"];
    save.sceneProgress.completedOrderIds = [];
    save.sceneProgress.completed = false;
    save.sceneProgress.orders = {};
    save.chestClaims = {};
    save.codex = {};
    ${overrides.codex ? `for (const artifactId of ["manual-light-hook","light-rack","shade-holder"]) save.codex[artifactId] = { clears: 1, fails: 0, rarities: { normal: { clears: 1, fails: 0 } }, highestRarity: "normal" };` : ""}
    api.loadSaveDataForAutomation(save);
    return true;
  })()`);
  await waitFor(API + ".getScreen() === 'Home'");
  await delay(400);
}
async function startRound() {
  await evaluate(API + `.startOrder(${JSON.stringify(ORDER_ID)}, null); true`);
  await waitFor(API + ".getScreen() === 'Round'");
  await delay(350);
}
async function finishSynthetic({ combo, elapsedMs, fireRatio, result }) {
  return evaluate(`(() => {
    const api = ${API};
    api.simulate(2.7, false, false, true);
    const comp = cc.director.getScene()?.children?.[0]?.components?.find((c) => c.saveData);
    const sim = comp?.simulation;
    if (!sim) return null;
    sim.noProgressMs = 0;
    sim.maxCombo = ${combo};
    sim.combo = ${combo};
    sim.elapsedMs = ${elapsedMs};
    sim.fireLeft = Math.max(1, Math.round(sim.maxFire * ${fireRatio}));
    if (${JSON.stringify(result)} === "clear") {
      sim.clearedBreakable = sim.totalBreakable;
      sim.clearedEyes = sim.totalEyes;
      sim.bossCoreDestroyed = true;
      if (sim.bossCore) sim.bossCore.hp = 0;
    }
    sim.finishRound(${JSON.stringify(result)});
    comp.processEvents();
    return sim.qualityResult ? { score: sim.qualityResult.score, grade: sim.qualityResult.grade, price: sim.qualityResult.price } : api.getState();
  })()`);
}
async function clickCanvasCenter() {
  const point = await evaluate(`(() => {
    const r = document.querySelector("canvas").getBoundingClientRect();
    return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
  })()`);
  await send("Input.dispatchMouseEvent", { type: "mousePressed", x: point.x, y: point.y, button: "left", clickCount: 1 });
  await delay(90);
  await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: point.x, y: point.y, button: "left", clickCount: 1 });
  await delay(450);
}
async function worldPoint(worldX, worldY) {
  return evaluate(`(() => {
    const r = document.querySelector("canvas").getBoundingClientRect();
    const scale = r.width / 720;
    return { x: r.x + (${worldX} + 360) * scale, y: r.y + (r.height - 1280 * scale) / 2 + (640 - ${worldY}) * scale };
  })()`);
}
async function tapButton(label) {
  const box = await evaluate(`(() => {
    const view = cc.director.getScene()?.children?.[0]?.components?.find((c) => c.saveData)?.grayboxView;
    const button = Array.from(view?.buttons?.values?.() ?? []).find((b) => b.node?.activeInHierarchy && b.label?.string === ${JSON.stringify(label)});
    if (!button) return null;
    const r = document.querySelector("canvas").getBoundingClientRect();
    const scale = r.width / 720;
    return { x: r.x + (button.node.position.x + 360) * scale, y: r.y + (r.height - 1280 * scale) / 2 + (640 - button.node.position.y) * scale };
  })()`);
  if (!box) throw new Error("button not found: " + label);
  await send("Input.dispatchMouseEvent", { type: "mousePressed", x: box.x, y: box.y, button: "left", clickCount: 1 });
  await delay(90);
  await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: box.x, y: box.y, button: "left", clickCount: 1 });
  await delay(450);
}
async function dragVertical(worldX, fromWorldY, toWorldY, steps = 12) {
  const from = await worldPoint(worldX, fromWorldY);
  const to = await worldPoint(worldX, toWorldY);
  // 无头 Chrome 下 Cocos 把按键鼠标事件转发为触摸事件；从行按钮上起手也能冒泡到滚动视口。
  await send("Input.dispatchMouseEvent", { type: "mousePressed", x: from.x, y: from.y, button: "left", clickCount: 1, buttons: 1 });
  for (let i = 1; i <= steps; i++) {
    const ratio = i / steps;
    await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: from.x + (to.x - from.x) * ratio, y: from.y + (to.y - from.y) * ratio, button: "left", buttons: 1 });
    await delay(18);
  }
  await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: to.x, y: to.y, button: "left", clickCount: 1, buttons: 0 });
  await delay(500);
}
async function viewTexts() {
  return evaluate(`(() => {
    const texts = [];
    const walk = (node) => { const l = node.getComponent?.("cc.Label"); if (l?.string && node.activeInHierarchy) texts.push(l.string); (node.children ?? []).forEach(walk); };
    walk(cc.director.getScene());
    return texts;
  })()`);
}
const finaleState = () => evaluate(`(() => {
  const view = cc.director.getScene()?.children?.[0]?.components?.find((c) => c.saveData)?.grayboxView;
  const f = view?.finaleOverlay;
  return f ? { active: true, elapsed: f.elapsed, cardScale: f.card.scaleX, cardY: f.card.position.y } : { active: false };
})()`);
const scrollProbe = () => evaluate(`(() => {
  const view = cc.director.getScene()?.children?.[0]?.components?.find((c) => c.saveData)?.grayboxView;
  const s = view?.toolScroll;
  return s ? { offset: Math.round(s.offset * 100) / 100, maxOffset: s.maxOffset, dragging: s.dragging, velocity: Math.round(s.velocity) } : null;
})()`);
const paddleProbe = () => evaluate(`(() => {
  const view = cc.director.getScene()?.children?.[0]?.components?.find((c) => c.saveData)?.grayboxView;
  const state = ${API}.getRenderState();
  const node = view?.paddleSprite?.node;
  const size = node?.getComponent?.("cc.UITransform")?.contentSize;
  const color = view?.paddleSprite?.color;
  return state ? {
    paddleX: Math.round(state.paddleX), paddleWidth: state.paddleWidth,
    spriteWidth: size ? Math.round(size.width * 100) / 100 : null,
    spriteHeight: size ? Math.round(size.height * 100) / 100 : null,
    barVisibleWidth: size ? Math.round(size.width * 200 / 256 * 100) / 100 : null,
    barVisibleHeight: size ? Math.round(size.height * 30 / 128 * 100) / 100 : null,
    tint: color ? [color.r, color.g, color.b] : null,
    a03FrameIndex: view?.assets ? view.assets.getAnimationFrames("A03").indexOf(view.paddleSprite?.spriteFrame ?? null) : -1,
    a02FrameIndex: view?.assets ? view.assets.getAnimationFrames("A02").indexOf(view.paddleSprite?.spriteFrame ?? null) : -1,
  } : null;
})()`);
const ballProbe = () => evaluate(`(() => {
  const view = cc.director.getScene()?.children?.[0]?.components?.find((c) => c.saveData)?.grayboxView;
  const state = ${API}.getRenderState();
  const skins = [];
  for (const sprite of view?.ballSprites?.values?.() ?? []) {
    const size = sprite?.node?.getComponent?.("cc.UITransform")?.contentSize;
    skins.push({ name: sprite?.spriteFrame?.name ?? null, w: size?.width ?? null, h: size?.height ?? null, x: Math.round(sprite?.node?.position?.x ?? 0), y: Math.round(sprite?.node?.position?.y ?? 0) });
  }
  const trails = view?.trails ? Array.from(view.trails.values()).map((points) => points.length) : [];
  return { ballItemId: ${API}.getState()?.ballItemId ?? null, currentBallItemId: view?.currentBallItemId ?? null, balls: state?.balls?.length ?? 0, skins, trails };
})()`);
const codexProbe = () => evaluate(`(() => {
  const view = cc.director.getScene()?.children?.[0]?.components?.find((c) => c.saveData)?.grayboxView;
  return view ? { tab: view.codexTab, selectedId: view.codexSelectedId, selectedSkin: view.codexSelectedSkin } : null;
})()`);

await send("Page.enable");
await send("Runtime.enable");
await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, screenWidth: 390, screenHeight: 844, deviceScaleFactor: 2, mobile: true });
await send("Page.navigate", { url: PREVIEW_URL });
await waitFor("typeof " + API + " !== 'undefined'", 60000);
await waitFor(API + ".getScreen() === 'Intro'", 60000);
await delay(300);
consoleErrors.length = 0;
exceptions.length = 0;

// 1. 精品出炉卡（神品 92 分 / 良品 63 分）
await setupSave();
await startRound();
const clearState = await finishSynthetic({ combo: 329, elapsedMs: 90000, fireRatio: 1, result: "clear" });
note("divineSnapshot", clearState ? { score: clearState.score, grade: clearState.grade, price: clearState.price } : null);
await waitFor(API + ".getScreen() === 'Settlement'");
await delay(1000);
note("finaleDivineState", await finaleState());
await shot("01-finale-card-divine.png");
await delay(3200);
note("finaleStillFloating", await finaleState());
await clickCanvasCenter();
note("finaleAfterTap", await finaleState());

await setupSave();
await startRound();
const goodState = await finishSynthetic({ combo: 90, elapsedMs: 130000, fireRatio: 2 / 3, result: "clear" });
note("goodSnapshot", goodState ? { score: goodState.score, grade: goodState.grade, price: goodState.price } : null);
await waitFor(API + ".getScreen() === 'Settlement'");
await delay(1000);
await shot("02-finale-card-good.png");

// 2. 铺子炉具加高 + 下拉滚动
await setupSave();
await evaluate(API + ".enterShop(); true");
await waitFor(API + ".getScreen() === 'Shop'");
await delay(700);
note("shopScrollTop", await scrollProbe());
await shot("03-shop-top.png");
const coinsBefore = await evaluate(API + ".getSaveData().coins");
await dragVertical(0, 0, 290);
note("shopScrollAfterDragUp", await scrollProbe());
await delay(400);
note("shopScrollAfterInertia", await scrollProbe());
await shot("04-shop-scrolled-bottom.png");
const coinsAfterDrag = await evaluate(API + ".getSaveData().coins");
note("shopDragDidNotUnlock", { coinsBefore, coinsAfterDrag });
await tapButton("器物图鉴");
await waitFor(API + ".getScreen() === 'Codex'");
await delay(300);
await evaluate(API + ".enterShop(); true");
await waitFor(API + ".getScreen() === 'Shop'");
await delay(400);

// 3. 图鉴套装奖励：点击已解锁套装卡切换外观后仍停留在套装奖励页
await setupSave({ codex: true });
await evaluate(API + ".showCodex(); true");
await waitFor(API + ".getScreen() === 'Codex'");
await delay(500);
await tapButton("套装奖励");
await delay(500);
note("codexTabAfterSwitch", await codexProbe());
await shot("05-codex-sets.png");
const setPoint = await worldPoint(0, 240);
await send("Input.dispatchMouseEvent", { type: "mousePressed", x: setPoint.x, y: setPoint.y, button: "left", clickCount: 1 });
await delay(90);
await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: setPoint.x, y: setPoint.y, button: "left", clickCount: 1 });
await delay(600);
note("codexAfterSetTap", await codexProbe());
note("codexSetTexts", (await viewTexts()).filter((text) => text.includes("当前外观") || text.includes("奖励：") || text.includes("还差：") || text.includes("条件已完成")));
await shot("06-codex-sets-after-select.png");

// 4. 宝箱与装备：每件球/挡板皮肤独立图标
await setupSave({ inventory: true, fragments: 120, ballItemId: "ball-liquid-gold", paddleItemId: "paddle-heart" });
await evaluate(API + '.openSceneInventory("lantern-street"); true');
await waitFor(API + ".getScreen() === 'SceneInventory'");
await delay(700);
await shot("07-inventory-all-skins.png");

// 5. 战斗皮肤：流金球 + 不熄炉心挡板；回响球 + 玄铁挡板
await setupSave({ inventory: true, ballItemId: "ball-liquid-gold", paddleItemId: "paddle-heart" });
await startRound();
await evaluate(API + ".simulate(3.2, true, false, true); true");
await delay(250);
note("battleGoldHeartPaddle", await paddleProbe());
note("battleGoldBall", await ballProbe());
await shot("08-battle-gold-ball-heart-paddle.png");
await evaluate(API + ".simulate(0.35, true, false, true); true");
await delay(120);
note("battleGoldBallTrail", await ballProbe());
await shot("09-battle-gold-ball-trail.png");

await setupSave({ inventory: true, ballItemId: "ball-echo", paddleItemId: "paddle-iron" });
await startRound();
await evaluate(API + ".simulate(3.2, true, false, true); true");
await delay(250);
note("battleEchoIronPaddle", await paddleProbe());
note("battleEchoBall", await ballProbe());
await shot("10-battle-echo-ball-iron-paddle.png");

// 6. 加宽道具只加宽不加高 + 默认挡板新比例
await setupSave({ inventory: true, ballItemId: "ball-clean-stone", paddleItemId: "paddle-heart" });
await startRound();
await evaluate(API + ".simulate(0.6, true, false, true); true");
await delay(200);
const beforeWide = await paddleProbe();
await evaluate(API + '.applyDrop("wide"); true');
await delay(250);
const afterWide = await paddleProbe();
note("paddleBeforeWide", beforeWide);
note("paddleAfterWide", afterWide);
await shot("11-battle-wide-only.png");

const final = { generatedAt: new Date().toISOString(), viewport: { cssWidth: 390, cssHeight: 844, devicePixelRatio: 2 }, shots, records, consoleErrors, exceptions };
await fs.writeFile(path.join(OUT, "runtime-evidence.json"), JSON.stringify(final, null, 2) + "\n");
console.log(JSON.stringify({ shots: Object.keys(shots).length, records, consoleErrors: consoleErrors.length, exceptions: exceptions.length }, null, 2));
if (consoleErrors.length || exceptions.length) process.exitCode = 1;
ws.close();
