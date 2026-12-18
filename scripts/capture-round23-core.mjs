// 2026-12-18 第二十三轮取证：炉心（核心）改为标题战徽同款熔岩火球，受击后裂纹，击破后碎散（完好 / 裂纹 / 打碎 三态）。
// 前置：静态服务指向 game/build/web-mobile（默认 8799），Chrome 已开 CDP（默认 9254）。
import fs from "node:fs/promises";
import path from "node:path";

const ROOT = process.cwd();
const OUT = path.join(ROOT, "docs/validation/evidence/2026-12-18-round23-core");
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
const ORDER_ID = "scene-lantern-street-1-light-hook";

async function setupSave() {
  await evaluate(`(() => {
    const api = ${API};
    const save = api.getSaveData();
    save.introSeen = true;
    save.pendingSettlement = null;
    save.coins = 500;
    save.fragments = 0;
    save.unlockedToolIds = ["gold-chisel","bronze-mirror","bellows","charcoal-tongs","split-hammer","fire-hood","long-lamp","core-pick"];
    save.unlockedSetIds = [];
    save.bonds = [];
    save.selectedSkin = "default";
    save.paddleLook = "default";
    save.settings.reducedEffects = false;
    save.itemEffectsEnabled = false;
    save.inventory = {};
    save.equipment = { ballItemId: null, paddleItemId: null };
    save.tutorialHintsSeen = ["drag","core","card","heavy","eye","rebound","drop"];
    save.sceneProgress.currentSceneId = "lantern-street";
    save.sceneProgress.unlockedSceneIds = ["lantern-street","ancient-temple","farmstead","embroidery-workshop","ferry-crossing"];
    save.sceneProgress.completedOrderIds = [];
    save.sceneProgress.completed = false;
    save.sceneProgress.orders = {};
    save.sceneProgress.orderRarities = { ${JSON.stringify(ORDER_ID)}: "normal" };
    save.chestClaims = {};
    save.codex = {};
    save.seenArtifactIds = [];
    api.loadSaveDataForAutomation(save);
    return true;
  })()`);
  await waitFor(API + ".getScreen() === 'Home'");
  await delay(300);
}
async function startFirstOrder() {
  await evaluate(`${API}.openSceneOrders("lantern-street"); true`);
  await waitFor(API + ".getScreen() === 'SceneOrders'");
  await delay(220);
  await evaluate(`${API}.selectOrder(${JSON.stringify(ORDER_ID)}); true`);
  await waitFor(API + ".getScreen() === 'OrderIntro'");
  await delay(220);
  await evaluate(`${API}.confirmOrder(); true`);
  await waitFor(API + ".getScreen() === 'ToolSelect'");
  await delay(220);
  await evaluate(`${API}.confirmTool(); true`);
  await waitFor(API + ".getScreen() === 'Round'");
  await delay(500);
}
async function state() {
  return evaluate(`(() => {
    const s = ${API}.getState();
    const comp = cc.director.getScene()?.children?.[0]?.components?.find((c) => c.saveData);
    const view = comp?.grayboxView;
    return s ? { state: s.state, coreHp: s.coreHp, coreMaxHp: s.coreMaxHp, coreHits: s.coreHits, coreDefeated: s.coreDefeated, bricksRemaining: s.bricksRemaining, coreShatterMs: view?.coreShatterMs ?? null, coreFlashMs: view?.coreFlashMs ?? null } : null;
  })()`);
}
async function hitCore(times) {
  return evaluate(`(() => {
    const comp = cc.director.getScene()?.children?.[0]?.components?.find((c) => c.saveData);
    const sim = comp?.simulation;
    if (!sim || !sim.bossCore) return null;
    for (let i = 0; i < ${times}; i++) {
      if (!sim.bossCore.alive || sim.bossCore.hp <= 0) break;
      sim.damageBrick(sim.bossCore);
    }
    comp.processEvents();
    ${API}.simulate(0.02, true, true, true);
    return sim.bossCore ? { hp: sim.bossCore.hp, alive: sim.bossCore.alive } : null;
  })()`);
}

await send("Page.enable");
await send("Runtime.enable");
await send("Network.enable");
await send("Network.setCacheDisabled", { cacheDisabled: true });
await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, screenWidth: 390, screenHeight: 844, deviceScaleFactor: 2, mobile: true });
await send("Page.navigate", { url: PREVIEW_URL });
await waitFor("typeof " + API + " !== 'undefined'");
await waitFor(API + ".getScreen() === 'Intro'");
await delay(400);
consoleErrors.length = 0;
exceptions.length = 0;

await setupSave();
await startFirstOrder();
await evaluate(`${API}.simulate(0.2, true, true, true); true`);
note("intact", await state());
await shot("01-core-intact.png");

await hitCore(1);
await delay(80);
note("cracked-first-hit", await state());
await shot("02-core-cracked-first-hit.png");

const midHits = await evaluate(`(() => { const s = ${API}.getState(); return Math.max(1, Math.floor(s.coreMaxHp / 2)); })()`);
await hitCore(midHits - 1);
await delay(80);
note("cracked-half", await state());
await shot("03-core-cracked-half.png");

const remaining = await evaluate(`(() => { const s = ${API}.getState(); return Math.max(0, s.coreHp); })()`);
await hitCore(remaining);
await delay(40);
note("shattered-fresh", await state());
await shot("04-core-shattered-fresh.png");

await evaluate(`${API}.simulate(0.35, true, true, true); true`);
await delay(40);
note("shattered-fading", await state());
await shot("05-core-shattered-fading.png");

const result = { generatedAt: new Date().toISOString(), viewport: { cssWidth: 390, cssHeight: 844, deviceScaleFactor: 2 }, shots, records, consoleErrors, exceptions };
await fs.writeFile(path.join(OUT, "probe.json"), JSON.stringify(result, null, 2) + "\n");
console.log(JSON.stringify({ shots: Object.keys(shots).length, records, consoleErrors: consoleErrors.length, exceptions: exceptions.length }, null, 2));
if (consoleErrors.length || exceptions.length) process.exitCode = 1;
ws.close();
