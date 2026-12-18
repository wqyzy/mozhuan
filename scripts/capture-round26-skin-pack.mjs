// 2026-12-18 第二十六轮取证：新皮肤包（余火球/挡板/砖块/核心）接入后的战斗实跑。
import fs from "node:fs/promises";
import path from "node:path";

const ROOT = process.cwd();
const OUT = path.join(ROOT, "docs/validation/evidence/2026-12-18-round26-skin-pack");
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

async function setupSave({ inventory = {}, equipment = { ballItemId: null, paddleItemId: null }, paddleLook = "default", selectedSkin = "default", unlockedSetIds = [], bonds = [] } = {}) {
  await evaluate(`(() => {
    const api = ${API};
    const save = api.getSaveData();
    save.introSeen = true;
    save.pendingSettlement = null;
    save.coins = 500;
    save.fragments = 0;
    save.unlockedToolIds = ["gold-chisel","bronze-mirror","bellows","charcoal-tongs","split-hammer","fire-hood","long-lamp","core-pick"];
    save.unlockedSetIds = ${JSON.stringify(unlockedSetIds)};
    save.bonds = ${JSON.stringify(bonds)};
    save.selectedSkin = ${JSON.stringify(selectedSkin)};
    save.paddleLook = ${JSON.stringify(paddleLook)};
    save.settings.reducedEffects = false;
    save.itemEffectsEnabled = true;
    save.inventory = ${JSON.stringify(inventory)};
    save.equipment = ${JSON.stringify(equipment)};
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
  return evaluate(`(() => { const s = ${API}.getState(); return s ? { state: s.state, coreHp: s.coreHp, coreMaxHp: s.coreMaxHp, coreHits: s.coreHits, bricksRemaining: s.bricksRemaining, ballItemId: s.ballItemId, paddleItemId: s.paddleItemId, paddleLook: s.paddleLook, skinId: s.skinId, heat: s.heat, combo: s.combo } : null; })()`);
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
async function viewTexts() {
  return evaluate(`(() => {
    const texts = [];
    const walk = (node) => { const l = node.getComponent?.("cc.Label"); if (l?.string && node.activeInHierarchy) texts.push(l.string); (node.children ?? []).forEach(walk); };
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
await waitFor("typeof " + API + " !== 'undefined'");
await waitFor(API + ".getScreen() === 'Intro'");
await delay(400);
consoleErrors.length = 0;
exceptions.length = 0;

// 1) 默认外观：新砖块 + 新核心（完好）+ 默认挡板/球
await setupSave();
await startFirstOrder();
await evaluate(`${API}.simulate(0.25, true, true, true); true`);
note("defaultBattle", await state());
await shot("01-battle-default-new-bricks-core.png");

// 2) 神话球 + 神话挡板（混沌太极球 + 太极乾坤挡板）
const mythicInventory = {
  "ball-undying": { itemId: "ball-undying", rarity: "mythic", count: 1 },
  "paddle-heart": { itemId: "paddle-heart", rarity: "mythic", count: 1 },
};
await setupSave({ inventory: mythicInventory, equipment: { ballItemId: "ball-undying", paddleItemId: "paddle-heart" }, paddleLook: "paddle-heart" });
await startFirstOrder();
await evaluate(`${API}.simulate(2.2, true, true, true); true`);
note("mythicBattle", await state());
await shot("02-battle-mythic-ball-paddle.png");

// 3) 核心裂纹（受击 1 次）与半血
await hitCore(1);
await delay(80);
note("coreCracked1", await state());
await shot("03-core-cracked-1.png");
const mid = await evaluate(`(() => { const s = ${API}.getState(); return Math.max(1, Math.floor(s.coreMaxHp / 2) - 1); })()`);
await hitCore(mid);
await delay(80);
note("coreCrackedHalf", await state());
await shot("04-core-cracked-half.png");

// 4) 击碎核心
const remaining = await evaluate(`(() => { const s = ${API}.getState(); return Math.max(0, s.coreHp); })()`);
await hitCore(remaining);
await delay(40);
note("coreShattered", await state());
await shot("05-core-shattered.png");

// 5) 套装皮肤（竹韵凡尘）+ 未装备宝箱球：球随套装切换为竹韵凡尘球
await setupSave({ paddleLook: "ember-pattern", selectedSkin: "ember-pattern", unlockedSetIds: ["shangyuan-lamps"], bonds: ["shangyuan-lamps"] });
await startFirstOrder();
await evaluate(`${API}.simulate(2.0, true, true, true); true`);
note("setSkinBattle", await state());
await shot("06-battle-set-skin-bamboo.png");

// 6) 宝箱装备页（图鉴/背包）查看新图标与名称
await setupSave({ inventory: { ...mythicInventory, "ball-prism": { itemId: "ball-prism", rarity: "epic", count: 1 }, "paddle-prism": { itemId: "paddle-prism", rarity: "epic", count: 1 } }, equipment: { ballItemId: "ball-undying", paddleItemId: "paddle-heart" }, paddleLook: "paddle-heart" });
await evaluate(`${API}.openSceneInventory("lantern-street"); true`).catch(() => null);
await delay(500);
note("inventoryScreen", await evaluate(API + ".getScreen()"));
note("inventoryTexts", await viewTexts());
await shot("07-scene-inventory.png");

const result = { generatedAt: new Date().toISOString(), viewport: { cssWidth: 390, cssHeight: 844, deviceScaleFactor: 2 }, shots, records, consoleErrors, exceptions };
await fs.writeFile(path.join(OUT, "probe.json"), JSON.stringify(result, null, 2) + "\n");
console.log(JSON.stringify({ shots: Object.keys(shots).length, records: records.filter((r) => r.name !== "inventoryTexts"), consoleErrors: consoleErrors.length, exceptions: exceptions.length }, null, 2));
if (consoleErrors.length || exceptions.length) process.exitCode = 1;
ws.close();
