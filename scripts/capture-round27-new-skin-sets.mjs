// 2026-12-18 第二十七轮取证：旧皮肤保留 + 新增 10 套皮肤 + 新球光晕拖尾 + 去掉挡板轮廓/半圆线圈。
import fs from "node:fs/promises";
import path from "node:path";

const ROOT = process.cwd();
const OUT = path.join(ROOT, "docs/validation/evidence/2026-12-18-round27-new-skin-sets");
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

async function setupSave({ inventory = {}, equipment = { ballItemId: null, paddleItemId: null }, paddleLook = "default", selectedSkin = "default" } = {}) {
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
  await delay(200);
  await evaluate(`${API}.selectOrder(${JSON.stringify(ORDER_ID)}); true`);
  await waitFor(API + ".getScreen() === 'OrderIntro'");
  await delay(200);
  await evaluate(`${API}.confirmOrder(); true`);
  await waitFor(API + ".getScreen() === 'ToolSelect'");
  await delay(200);
  await evaluate(`${API}.confirmTool(); true`);
  await waitFor(API + ".getScreen() === 'Round'");
  await delay(400);
}
async function state() {
  return evaluate(`(() => { const s = ${API}.getState(); return s ? { state: s.state, bricksRemaining: s.bricksRemaining, ballItemId: s.ballItemId, paddleItemId: s.paddleItemId, paddleLook: s.paddleLook, heat: s.heat, combo: s.combo } : null; })()`);
}
const item = (id, rarity) => ({ [id]: { itemId: id, rarity, count: 1 } });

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

async function captureBattle(name, ballId, ballRarity, paddleId, paddleRarity, seconds = 2.4, lookOverride = null) {
  const inventory = { ...item(ballId, ballRarity), ...item(paddleId, paddleRarity) };
  await setupSave({ inventory, equipment: { ballItemId: ballId, paddleItemId: paddleId }, paddleLook: lookOverride ?? paddleId });
  await startFirstOrder();
  await evaluate(`${API}.simulate(${seconds}, true, true, true); true`);
  note(name, await state());
  await shot(name + ".png");
}

// 1) 旧皮肤仍保留：旧炉心挡板 + 旧不熄余火球
await captureBattle("01-old-skins-preserved", "ball-undying", "mythic", "paddle-heart", "mythic", 2.2, "undying-heart");
// 2) 新皮肤：神话独立 混沌太极球 + 太极乾坤挡板
await captureBattle("02-new-mythic-taiji", "ball-chaos-taiji", "mythic", "paddle-taiji-heaven", "mythic", 2.4);
// 3) 新皮肤：神话套装 苍龙乾坤球 + 苍龙乾坤挡板
await captureBattle("03-new-set-dragon", "ball-azure-dragon", "mythic", "paddle-azure-dragon", "mythic", 2.6);
// 4) 新皮肤：史诗独立 玄铁星火球 + 玄铁天雷挡板（紫电）
await captureBattle("04-new-epic-thunder", "ball-iron-starfire", "epic", "paddle-iron-thunder", "epic", 2.4);
// 5) 新皮肤：稀有套装 沧海流云球 + 沧海流云挡板（海浪）
await captureBattle("05-new-set-sea", "ball-sea-cloud", "rare", "paddle-sea-cloud", "rare", 2.4);
// 6) 新皮肤：普通套装 竹韵凡尘球 + 竹韵凡尘挡板（竹叶）
await captureBattle("06-new-set-bamboo", "ball-bamboo-dust", "normal", "paddle-bamboo-dust", "normal", 2.4);

// 7) 宝箱装备页：确认旧皮肤在前、新皮肤追加在后（滚动到底部）
const allNew = {
  ...item("ball-rough-stone", "normal"), ...item("paddle-rough-stone", "normal"),
  ...item("ball-bronze-jade", "fine"), ...item("paddle-bronze-beast", "fine"),
  ...item("ball-cinnabar-cloud", "rare"), ...item("paddle-vermilion-cloud", "rare"),
  ...item("ball-iron-starfire", "epic"), ...item("paddle-iron-thunder", "epic"),
  ...item("ball-chaos-taiji", "mythic"), ...item("paddle-taiji-heaven", "mythic"),
  ...item("ball-bamboo-dust", "normal"), ...item("paddle-bamboo-dust", "normal"),
  ...item("ball-copper-furnace", "fine"), ...item("paddle-copper-furnace", "fine"),
  ...item("ball-sea-cloud", "rare"), ...item("paddle-sea-cloud", "rare"),
  ...item("ball-qilin-flame", "epic"), ...item("paddle-qilin-flame", "epic"),
  ...item("ball-azure-dragon", "mythic"), ...item("paddle-azure-dragon", "mythic"),
};
await setupSave({ inventory: allNew, equipment: { ballItemId: "ball-azure-dragon", paddleItemId: "paddle-azure-dragon" }, paddleLook: "paddle-azure-dragon" });
await evaluate(`${API}.openSceneInventory("lantern-street"); true`);
await waitFor(API + ".getScreen() === 'SceneInventory'");
await delay(400);
await shot("07-inventory-top-old-skins.png");
// 向上滑动多次滚到底部看新皮肤
for (let i = 0; i < 5; i++) {
  await send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: 195, y: 620 }] });
  for (let s = 1; s <= 8; s++) {
    await send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: 195, y: 620 - s * 45 }] });
    await delay(16);
  }
  await send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await delay(420);
}
await shot("08-inventory-bottom-new-skins.png");

const result = { generatedAt: new Date().toISOString(), viewport: { cssWidth: 390, cssHeight: 844, deviceScaleFactor: 2 }, shots, records, consoleErrors, exceptions };
await fs.writeFile(path.join(OUT, "probe.json"), JSON.stringify(result, null, 2) + "\n");
console.log(JSON.stringify({ shots: Object.keys(shots).length, records, consoleErrors: consoleErrors.length, exceptions: exceptions.length }, null, 2));
if (consoleErrors.length || exceptions.length) process.exitCode = 1;
ws.close();
