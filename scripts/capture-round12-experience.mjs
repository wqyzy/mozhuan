// 2026-12-17 round12：新皮肤、挡板下移与高屏铺满、宝箱装备页滚动、出炉卡片点击拦截。
// 前置：静态服务指向 game/build/web-mobile（默认 8801），Chrome 已开 CDP（默认 9260）。
import fs from "node:fs/promises";
import path from "node:path";

const ROOT = process.cwd();
const OUT = path.join(ROOT, "docs/validation/evidence/2026-12-17-round12-experience");
await fs.mkdir(OUT, { recursive: true });
const CDP_PORT = process.env.CDP_PORT ?? "9260";
const PREVIEW_URL = process.env.PREVIEW_URL ?? "http://127.0.0.1:8801/index.html";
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
const VIEW = `cc.director.getScene()?.children?.[0]?.components?.find((c) => c.saveData)?.grayboxView`;
const COMP = `cc.director.getScene()?.children?.[0]?.components?.find((c) => c.saveData)`;
const ORDER_ID = "scene-lantern-street-1-light-hook";
const ITEM_RARITIES = {
  "ball-clean-stone": "normal", "paddle-old-wood": "normal",
  "ball-warm-copper": "fine", "paddle-ember-pattern": "fine",
  "ball-liquid-gold": "rare", "paddle-hear-fire": "rare",
  "paddle-iron": "epic", "ball-starfire": "epic", "ball-echo": "epic",
  "ball-prism": "epic", "paddle-prism": "epic", "paddle-echo": "epic",
  "paddle-heart": "mythic", "ball-undying": "mythic",
};
async function setupSave(overrides = {}) {
  await evaluate(`(() => {
    const api = ${API};
    const save = api.getSaveData();
    save.introSeen = true;
    save.pendingSettlement = null;
    save.coins = 1822;
    save.fragments = 40;
    save.unlockedToolIds = ["gold-chisel","bronze-mirror","bellows","charcoal-tongs","split-hammer","fire-hood","long-lamp","core-pick"];
    save.unlockedSetIds = ["shangyuan-lamps", "liujin", "buxi"];
    save.selectedSkin = "default";
    save.paddleLook = "default";
    save.settings.reducedEffects = false;
    save.itemEffectsEnabled = true;
    save.inventory = {};
    for (const [itemId, rarity] of Object.entries(${JSON.stringify(ITEM_RARITIES)})) save.inventory[itemId] = { itemId, rarity, count: 1 };
    save.equipment = { ballItemId: ${JSON.stringify(overrides.ballItemId ?? null)}, paddleItemId: ${JSON.stringify(overrides.paddleItemId ?? null)} };
    save.sceneProgress.currentSceneId = "lantern-street";
    save.sceneProgress.unlockedSceneIds = ["lantern-street","ancient-temple","farmstead","embroidery-workshop","ferry-crossing"];
    save.sceneProgress.completedOrderIds = [];
    save.sceneProgress.completed = false;
    save.sceneProgress.orders = {};
    save.sceneProgress.orderRarities = {};
    save.chestClaims = {};
    save.codex = {};
    save.seenArtifactIds = [];
    api.loadSaveDataForAutomation(save);
    return true;
  })()`);
  await waitFor(API + ".getScreen() === 'Home'");
  await delay(350);
}
async function assetProbe() {
  return evaluate(`(() => {
    const assets = ${VIEW}?.assets;
    const ids = ["v05.ball.prism","v05.paddle.prism","v05.paddle.echo","v05.ball.echo"];
    return {
      a03Frames: assets?.getAnimationFrames?.("A03")?.length ?? null,
      sprites: ids.map((id) => [id, Boolean(assets?.getSprite?.(id))]),
      a03FrameNames: (assets?.getAnimationFrames?.("A03") ?? []).map((f) => f?.name ?? null),
    };
  })()`);
}
async function worldPoint(worldX, worldY) {
  return evaluate(`(() => {
    const r = document.querySelector("canvas").getBoundingClientRect();
    const scale = r.width / 720;
    return { x: r.x + (${worldX} + 360) * scale, y: r.y + (r.height - 1280 * scale) / 2 + (640 - ${worldY}) * scale };
  })()`);
}
async function dragVertical(worldX, fromWorldY, toWorldY, steps = 12) {
  const from = await worldPoint(worldX, fromWorldY);
  const to = await worldPoint(worldX, toWorldY);
  await send("Input.dispatchMouseEvent", { type: "mousePressed", x: from.x, y: from.y, button: "left", clickCount: 1, buttons: 1 });
  for (let i = 1; i <= steps; i++) {
    const ratio = i / steps;
    await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: from.x + (to.x - from.x) * ratio, y: from.y + (to.y - from.y) * ratio, button: "left", buttons: 1 });
    await delay(18);
  }
  await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: to.x, y: to.y, button: "left", clickCount: 1, buttons: 0 });
  await delay(500);
}
async function clickWorld(worldX, worldY) {
  const point = await worldPoint(worldX, worldY);
  await send("Input.dispatchMouseEvent", { type: "mousePressed", x: point.x, y: point.y, button: "left", clickCount: 1 });
  await delay(80);
  await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: point.x, y: point.y, button: "left", clickCount: 1 });
  await delay(420);
}
async function startBattle(ballItemId, paddleItemId, paddleLook) {
  await setupSave({ ballItemId, paddleItemId });
  if (paddleLook) await evaluate(`${API}.selectPaddleLook(${JSON.stringify(paddleLook)}); true`);
  await evaluate(`${API}.startOrder(${JSON.stringify(ORDER_ID)}, null); true`);
  await waitFor(API + ".getScreen() === 'Round'");
  await delay(250);
  await evaluate(API + ".simulate(2.7, false, false, true); true");
  await delay(220);
}
const battleProbe = () => evaluate(`(() => {
  const view = ${VIEW};
  const comp = ${COMP};
  const sim = comp?.simulation;
  const state = ${API}.getRenderState();
  const paddleNode = view?.paddleSprite?.node;
  const psize = paddleNode?.getComponent?.("cc.UITransform")?.contentSize;
  const balls = [];
  for (const sprite of view?.ballSprites?.values?.() ?? []) {
    balls.push({ frame: sprite?.spriteFrame?.name ?? null });
  }
  return {
    ballItemId: sim?.snapshot?.ballItemId ?? null,
    paddleLook: sim?.snapshot?.paddleLook ?? null,
    paddleY: state?.paddleY ?? null,
    paddleX: Math.round(state?.paddleX ?? 0),
    paddleFrame: view?.assets ? view.assets.getAnimationFrames("A03").indexOf(view.paddleSprite?.spriteFrame ?? null) : -1,
    paddleSize: psize ? [Math.round(psize.width), Math.round(psize.height)] : null,
    ballSprites: balls,
    trailSegments: Array.from(view?.trails?.values?.() ?? []).reduce((sum, points) => sum + points.length, 0),
  };
})()`);
const cardScrollProbe = () => evaluate(`(() => {
  const view = ${VIEW};
  const s = view?.cardScroll;
  return s ? { offset: Math.round(s.offset * 10) / 10, maxOffset: s.maxOffset, dragging: s.dragging, velocity: Math.round(s.velocity) } : null;
})()`);
const finaleState = () => evaluate(`(() => {
  const view = ${VIEW};
  const f = view?.finaleOverlay;
  return f ? { active: true, elapsed: Math.round(f.elapsed * 100) / 100 } : { active: false };
})()`);
async function viewTexts() {
  return evaluate(`(() => {
    const texts = [];
    const walk = (node) => { const l = node.getComponent?.("cc.Label"); if (l?.string && node.activeInHierarchy) texts.push(l.string); (node.children ?? []).forEach(walk); };
    walk(cc.director.getScene());
    return texts;
  })()`);
}
async function finishSynthetic() {
  return evaluate(`(() => {
    const api = ${API};
    api.simulate(2.7, false, false, true);
    const comp = ${COMP};
    const sim = comp?.simulation;
    if (!sim) return null;
    sim.noProgressMs = 0;
    sim.maxCombo = 120;
    sim.combo = 120;
    sim.elapsedMs = 90000;
    sim.fireLeft = sim.maxFire;
    sim.clearedBreakable = sim.totalBreakable;
    sim.clearedEyes = sim.totalEyes;
    sim.bossCoreDestroyed = true;
    if (sim.bossCore) sim.bossCore.hp = 0;
    sim.finishRound("clear");
    comp.processEvents();
    return true;
  })()`);
}

await send("Page.enable");
await send("Runtime.enable");
await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, screenWidth: 390, screenHeight: 844, deviceScaleFactor: 2, mobile: true });
await send("Page.navigate", { url: PREVIEW_URL });
await waitFor("typeof " + API + " !== 'undefined'", 60000);
await waitFor(API + ".getScreen() === 'Intro'", 60000);
await delay(300);
consoleErrors.length = 0;
exceptions.length = 0;

// 1. 宝箱装备页：顶部与拖动滚动后可见新增皮肤。
await setupSave();
await evaluate(API + '.openSceneInventory("lantern-street"); true');
await waitFor(API + ".getScreen() === 'SceneInventory'");
await delay(450);
const assetInfo = await assetProbe();
const scrollBefore = await cardScrollProbe();
await shot("01-inventory-top.png");
await delay(100);
await dragVertical(-240, -392, 40, 14);
const scrollAfter = await cardScrollProbe();
await shot("02-inventory-scrolled-new-skins.png");
note("assetInfo", assetInfo);
note("inventoryScroll", { before: scrollBefore, after: scrollAfter });
note("inventoryEquipmentAfterDrag", await evaluate(`(() => ({ ball: ${API}.getSaveData().equipment.ballItemId, paddle: ${API}.getSaveData().equipment.paddleItemId }))()`));
const inventoryTexts = await viewTexts();

// 2. 五彩流光球 + 五彩流光挡板战斗。
await startBattle("ball-prism", "paddle-prism", "paddle-prism");
const prismBattle = await battleProbe();
await shot("03-battle-prism-skin.png");
note("prismBattle", prismBattle);

// 3. 粉色回响球 + 回响（粉）挡板战斗。
await startBattle("ball-echo", "paddle-echo", "paddle-echo");
const echoBattle = await battleProbe();
await shot("04-battle-echo-pink-skin.png");
note("echoBattle", echoBattle);

// 4. 高屏战斗布局：挡板下移、砖阵不动、底部空白消失。
await startBattle("ball-prism", "paddle-prism", "paddle-prism");
await evaluate(API + ".simulate(1.2, false, false, true); true");
await delay(250);
await shot("05-battle-layout-tall-screen.png");
const layoutProbe = await battleProbe();
const canvasProbe = await evaluate(`(() => { const r = document.querySelector("canvas").getBoundingClientRect(); return { w: r.width, h: r.height }; })()`);
note("layoutBattle", { battle: layoutProbe, canvas: canvasProbe });

// 5. 出炉卡片点击任意处继续：点击位置正好在「返回首页」按钮上，第一次只收起卡片，不触发下层按钮。
await setupSave();
await evaluate(`${API}.startOrder(${JSON.stringify(ORDER_ID)}, null); true`);
await waitFor(API + ".getScreen() === 'Round'");
await delay(250);
await finishSynthetic();
await waitFor(API + ".getScreen() === 'Settlement'");
await delay(900);
const finaleBefore = await finaleState();
const returnButton = await evaluate(`(() => {
  const view = ${VIEW};
  const b = Array.from(view?.buttons?.values?.() ?? []).find((item) => item.node?.activeInHierarchy && item.label?.string === "返回首页");
  if (!b) return null;
  const r = document.querySelector("canvas").getBoundingClientRect();
  const scale = r.width / 720;
  return { x: r.x + (b.node.position.x + 360) * scale, y: r.y + (r.height - 1280 * scale) / 2 + (640 - b.node.position.y) * scale, world: [b.node.position.x, b.node.position.y] };
})()`);
async function clickCss(point) {
  await send("Input.dispatchMouseEvent", { type: "mousePressed", x: point.x, y: point.y, button: "left", clickCount: 1 });
  await delay(80);
  await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: point.x, y: point.y, button: "left", clickCount: 1 });
  await delay(420);
}
await shot("06-finale-overlay.png");
await clickCss(returnButton);
const finaleAfterFirstClick = await finaleState();
const screenAfterFirstClick = await evaluate(API + ".getScreen()");
await shot("07-after-finale-first-tap.png");
await clickCss(returnButton);
await delay(300);
const screenAfterSecondClick = await evaluate(API + ".getScreen()");
note("finaleClickThrough", { before: finaleBefore, returnButton, afterFirstClick: finaleAfterFirstClick, screenAfterFirstClick, screenAfterSecondClick });

const result = {
  generatedAt: new Date().toISOString(),
  viewport: { cssWidth: 390, cssHeight: 844, deviceScaleFactor: 2 },
  shots,
  records,
  inventoryTexts: inventoryTexts.filter((t) => t.includes("余火球") || t.includes("挡板") || t.includes("五彩") || t.includes("回响")),
  consoleErrors,
  exceptions,
};
await fs.writeFile(path.join(OUT, "probe.json"), JSON.stringify(result, null, 2) + "\n");
console.log(JSON.stringify({ shots: Object.keys(shots).length, records, consoleErrors: consoleErrors.length, exceptions: exceptions.length }, null, 2));
if (consoleErrors.length || exceptions.length) process.exitCode = 1;
ws.close();
