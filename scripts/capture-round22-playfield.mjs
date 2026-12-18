// 2026-12-18 第二十二轮取证：砖阵/球/挡板整体下移 30px（给顶部炉热+连击指标栏让位），以及最后 5 块砖微量智能偏转实跑。
// 前置：静态服务指向 game/build/web-mobile（默认 8799），Chrome 已开 CDP（默认 9254）。
import fs from "node:fs/promises";
import path from "node:path";

const ROOT = process.cwd();
const OUT = path.join(ROOT, "docs/validation/evidence/2026-12-18-round22-playfield");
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
  return evaluate(`(() => { const s = ${API}.getState(); const r = ${API}.getRenderState(); const top = r.bricks.filter((b) => b.alive && b.type !== "core").reduce((m, b) => Math.max(m, b.y + b.height / 2), -999); return s ? { state: s.state, heat: s.heat, combo: s.combo, bricksRemaining: s.bricksRemaining, paddleY: r.paddleY, coreY: r.core?.y ?? null, highestBrickTop: top, balls: s.balls, overdriveActive: s.overdriveActive } : null; })()`);
}
async function simulate(seconds) {
  return evaluate(`(() => { ${API}.simulate(${seconds}, true, true, true); return true; })()`);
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
await simulate(0.2);
note("initial", await state());
await shot("01-battle-initial.png");

await simulate(4);
await delay(120);
note("after4s", await state());
await shot("02-battle-progress.png");

// 人为把场上可破坏砖压到只剩 5 块（保留核心与回弹砖），再自动打 20 秒，确认微量偏转下实战继续推进、无报错。
await evaluate(`(() => {
  const comp = cc.director.getScene()?.children?.[0]?.components?.find((c) => c.saveData);
  const sim = comp?.simulation;
  if (!sim) return false;
  const targets = sim.bricks.filter((b) => b.alive && (b.type === "normal" || b.type === "heavy" || b.type === "eye" || b.type === "shield"));
  const keep = targets.slice(0, 5);
  const keepSet = new Set(keep);
  let removed = 0;
  for (const b of targets) {
    if (keepSet.has(b)) { b.type = "normal"; b.hp = 1; b.maxHp = 1; continue; }
    b.alive = false;
    removed++;
  }
  sim.clearedBreakable = Math.max(0, sim.totalBreakable - 5);
  sim.noProgressMs = 0;
  ${API}.simulate(0.05, true, true, true);
  return removed;
})()`);
const last5Before = await state();
note("last5-before", last5Before);
await shot("03-battle-last5-before.png");
await simulate(20);
await delay(120);
const last5After = await state();
note("last5-after20s", last5After);
await shot("04-battle-last5-after20s.png");

const result = { generatedAt: new Date().toISOString(), viewport: { cssWidth: 390, cssHeight: 844, deviceScaleFactor: 2 }, shots, records, consoleErrors, exceptions };
await fs.writeFile(path.join(OUT, "probe.json"), JSON.stringify(result, null, 2) + "\n");
console.log(JSON.stringify({ shots: Object.keys(shots).length, records, consoleErrors: consoleErrors.length, exceptions: exceptions.length }, null, 2));
if (consoleErrors.length || exceptions.length) process.exitCode = 1;
ws.close();
