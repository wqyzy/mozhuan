// 2026-12-18 第二十一轮取证：结算页（P16）得分分项合并为两行并放大字号、顾客评语放大字号。
// 前置：静态服务指向 game/build/web-mobile（默认 8799），Chrome 已开 CDP（默认 9254）。
import fs from "node:fs/promises";
import path from "node:path";

const ROOT = process.cwd();
const OUT = path.join(ROOT, "docs/validation/evidence/2026-12-18-round21-settlement-text");
await fs.mkdir(OUT, { recursive: true });
const CDP_PORT = process.env.CDP_PORT ?? "9254";
const PREVIEW_URL = process.env.PREVIEW_URL ?? "http://127.0.0.1:8799/index.html";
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
async function waitFor(expression, timeoutMs = 60000) {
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
  shots[name.replace(/\.png$/, "")] = path.relative(ROOT, file).replace(/\\/g, "/");
}
const records = [];
const note = (name, value) => records.push({ name, value });
const API = "globalThis.__furnaceFireAutomation__";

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
    save.sceneProgress.currentSceneId = "farmstead";
    save.sceneProgress.unlockedSceneIds = ["lantern-street","ancient-temple","farmstead","embroidery-workshop","ferry-crossing"];
    save.sceneProgress.completedOrderIds = ["scene-farmstead-1-hoe","scene-farmstead-2-sickle","scene-farmstead-3-rake","scene-farmstead-4-sluice-hook"];
    save.sceneProgress.completed = false;
    save.sceneProgress.orders = {};
    save.chestClaims = {};
    api.loadSaveDataForAutomation(save);
    return true;
  })()`);
  await waitFor(API + ".getScreen() === 'Home'");
  await delay(400);
}
async function startRound(orderId) {
  await evaluate(API + `.startOrder(${JSON.stringify(orderId)}, null); true`);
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
    const walk = (node) => {
      const l = node.getComponent?.("cc.Label");
      if (l?.string && node.activeInHierarchy) texts.push({ text: l.string, fontSize: l.fontSize, width: l.node.getComponent("cc.UITransform")?.width ?? null, x: Math.round(l.node.position.x), y: Math.round(l.node.position.y) });
      (node.children ?? []).forEach(walk);
    };
    walk(cc.director.getScene());
    return texts;
  })()`);
}

await send("Page.enable");
await send("Runtime.enable");
await send("Network.enable");
await send("Network.setCacheDisabled", { cacheDisabled: true });
await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, screenWidth: 390, screenHeight: 844, deviceScaleFactor: 2, mobile: true });
await send("Page.navigate", { url: PREVIEW_URL });
await waitFor("typeof " + API + " !== 'undefined'", 60000);
await waitFor(API + ".getScreen() === 'Intro'", 60000);
await delay(300);
consoleErrors.length = 0;
exceptions.length = 0;

// 1. 通关结算：犁铧（20 字最长顾客评语）+ 连击 305 的长说明
await setupSave();
await startRound("scene-farmstead-5-plowshare");
note("clearPlowshare", await finishSynthetic({ combo: 305, elapsedMs: 90000, fireRatio: 1, result: "clear" }));
await waitFor(API + ".getScreen() === 'Settlement'");
await delay(900);
await clickCanvasCenter();
await delay(350);
await shot("01-settlement-clear-plowshare.png");
note("plowshareTexts", await viewTexts());

// 2. 通关结算：耙齿（用户截图同款评语）
await setupSave();
await startRound("scene-farmstead-3-rake");
note("clearRake", await finishSynthetic({ combo: 305, elapsedMs: 130000, fireRatio: 2 / 3, result: "clear" }));
await waitFor(API + ".getScreen() === 'Settlement'");
await delay(900);
await clickCanvasCenter();
await delay(350);
await shot("02-settlement-clear-rake.png");
note("rakeTexts", await viewTexts());

// 3. 失败结算：耙齿
await setupSave();
await startRound("scene-farmstead-3-rake");
note("failRake", await finishSynthetic({ combo: 10, elapsedMs: 30000, fireRatio: 0, result: "fail" }));
await waitFor(API + ".getScreen() === 'Settlement'");
await delay(900);
await shot("03-settlement-fail-rake.png");
note("failTexts", await viewTexts());

const final = { generatedAt: new Date().toISOString(), viewport: { cssWidth: 390, cssHeight: 844, devicePixelRatio: 2 }, shots, records, consoleErrors, exceptions };
await fs.writeFile(path.join(OUT, "probe.json"), JSON.stringify(final, null, 2) + "\n");
const summary = records.map((r) => {
  if (Array.isArray(r.value)) {
    const picked = r.value.filter((t) => /完成度|连击|火眼砖|用时|余火|最高|耙齿|犁铧|炉火|这一炉/.test(t.text));
    return { name: r.name, texts: picked };
  }
  return { name: r.name, value: r.value };
});
console.log(JSON.stringify({ shots: Object.keys(shots).length, consoleErrors: consoleErrors.length, exceptions: exceptions.length, summary }, null, 2));
if (consoleErrors.length || exceptions.length) process.exitCode = 1;
ws.close();
