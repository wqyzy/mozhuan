// 2026-12-16 出炉卡片常驻、结算删两行与品质分新公式取证：
// 神品卡（92 分）、4 秒后仍在悬浮、点击收起后的结算页、良品卡、失败结算页。
// 前置：静态服务指向 game/build/web-mobile（默认 8796），Chrome 已开 CDP（默认 9251）。
import fs from "node:fs/promises";
import path from "node:path";

const ROOT = process.cwd();
const OUT = path.join(ROOT, "docs/validation/evidence/2026-12-16-finale-score-rework");
await fs.mkdir(OUT, { recursive: true });
const CDP_PORT = process.env.CDP_PORT ?? "9251";
const PREVIEW_URL = process.env.PREVIEW_URL ?? "http://127.0.0.1:8796/index.html";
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
const screen = () => evaluate(API + ".getScreen()");
const ORDER_ID = "scene-lantern-street-1-light-hook";
async function setupSave() {
  await evaluate(`(() => {
    const api = ${API};
    const save = api.getSaveData();
    save.introSeen = true;
    save.pendingSettlement = null;
    save.coins = 1822;
    save.unlockedToolIds = ["gold-chisel","bronze-mirror","bellows","charcoal-tongs","split-hammer","fire-hood","long-lamp","core-pick"];
    save.unlockedSetIds = ["shangyuan-lamps","liujin","buxi"];
    save.selectedSkin = "default";
    save.equipment = { ballItemId: null, paddleItemId: null, itemEffectsEnabled: true };
    save.sceneProgress.currentSceneId = "lantern-street";
    save.sceneProgress.unlockedSceneIds = ["lantern-street","ancient-temple","farmstead","embroidery-workshop","ferry-crossing"];
    save.sceneProgress.completedOrderIds = [];
    save.sceneProgress.completed = false;
    save.sceneProgress.orders = {};
    save.chestClaims = {};
    api.loadSaveDataForAutomation(save);
    return true;
  })()`);
  await waitFor(API + ".getScreen() === 'Home'");
  await delay(400);
}
async function startRound() {
  await evaluate(API + `.startOrder(${JSON.stringify(ORDER_ID)}, null); true`);
  await waitFor(API + ".getScreen() === 'Round'");
  await delay(500);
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
    return api.getState();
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

await send("Page.enable");
await send("Runtime.enable");
await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, screenWidth: 390, screenHeight: 844, deviceScaleFactor: 2, mobile: true });
await send("Page.navigate", { url: PREVIEW_URL });
await waitFor("typeof " + API + " !== 'undefined'", 60000);
await waitFor(API + ".getScreen() === 'Intro'", 60000);
await delay(300);
consoleErrors.length = 0;
exceptions.length = 0;

// 1. 神品喜报卡（92 分：完成度 20 + 余火 25 + 连击 21 + 火眼 5 + 用时 21）
await setupSave();
await startRound();
const clearState = await finishSynthetic({ combo: 329, elapsedMs: 90000, fireRatio: 1, result: "clear" });
note("clearSnapshot", clearState ? { score: clearState.score, grade: clearState.grade, price: clearState.price, result: clearState.result } : null);
await waitFor(API + ".getScreen() === 'Settlement'");
await delay(1000);
const before = await finaleState();
note("finaleAfterEntrance", before);
await shot("01-finale-card-divine.png");
await delay(4200);
const persisted = await finaleState();
note("finaleStillVisibleAfter5200ms", persisted);
await shot("02-finale-card-still-floating.png");
await clickCanvasCenter();
await delay(350);
const afterDismiss = await finaleState();
note("finaleAfterClick", afterDismiss);
await shot("03-settlement-divine-92.png");
note("divineSettlementTexts", await viewTexts());

// 2. 良品喜报卡（63 分）
await setupSave();
await startRound();
const goodState = await finishSynthetic({ combo: 90, elapsedMs: 130000, fireRatio: 2 / 3, result: "clear" });
note("goodSnapshot", goodState ? { score: goodState.score, grade: goodState.grade, price: goodState.price, result: goodState.result } : null);
await waitFor(API + ".getScreen() === 'Settlement'");
await delay(1000);
await shot("04-finale-card-good.png");
await clickCanvasCenter();
await delay(350);
await shot("05-settlement-good-63.png");
note("goodSettlementTexts", await viewTexts());

// 3. 失败结算页（确认两行已删、顾客条居中）
await setupSave();
await startRound();
const failState = await finishSynthetic({ combo: 10, elapsedMs: 30000, fireRatio: 0, result: "fail" });
note("failSnapshot", failState ? { score: failState.score, grade: failState.grade, price: failState.price, result: failState.result } : null);
await waitFor(API + ".getScreen() === 'Settlement'");
await delay(900);
note("failFinaleState", await finaleState());
await shot("06-settlement-fail.png");
note("failSettlementTexts", await viewTexts());

const final = { generatedAt: new Date().toISOString(), viewport: { cssWidth: 390, cssHeight: 844, devicePixelRatio: 2 }, shots, records, consoleErrors, exceptions };
await fs.writeFile(path.join(OUT, "runtime-evidence.json"), JSON.stringify(final, null, 2) + "\n");
console.log(JSON.stringify({ shots: Object.keys(shots).length, records, consoleErrors: consoleErrors.length, exceptions: exceptions.length }, null, 2));
if (consoleErrors.length || exceptions.length) process.exitCode = 1;
ws.close();
