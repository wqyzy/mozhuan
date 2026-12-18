// 2026-12-18 第十八轮取证：
// 1) 低/高品级首单：可击碎砖块数量一致，仅无法打碎的铁块（回弹砖）随品级减少/增加。
// 2) 神话挡板皮肤（不熄炉心 / 炉心挡板）熔岩火焰风实跑画面；装备与外观同步；默认皮肤回归。
// 前置：静态服务指向 game/build/web-mobile（默认 8799），Chrome 已开 CDP（默认 9254）。
import fs from "node:fs/promises";
import path from "node:path";

const ROOT = process.cwd();
const OUT = path.join(ROOT, "docs/validation/evidence/2026-12-18-round18-paddle");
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

async function setupSave(overrides = {}) {
  await evaluate(`(() => {
    const api = ${API};
    const save = api.getSaveData();
    save.introSeen = true;
    save.pendingSettlement = null;
    save.coins = 500;
    save.fragments = 0;
    save.unlockedToolIds = ["gold-chisel","bronze-mirror","bellows","charcoal-tongs","split-hammer","fire-hood","long-lamp","core-pick"];
    save.unlockedSetIds = ${JSON.stringify(overrides.unlockedSetIds ?? [])};
    save.bonds = [];
    save.selectedSkin = "default";
    save.paddleLook = "default";
    save.settings.reducedEffects = false;
    save.itemEffectsEnabled = false;
    save.inventory = ${JSON.stringify(overrides.inventory ?? {})};
    save.equipment = { ballItemId: null, paddleItemId: null };
    save.tutorialHintsSeen = ["drag","core","card","heavy","eye","rebound","drop"];
    save.sceneProgress.currentSceneId = "lantern-street";
    save.sceneProgress.unlockedSceneIds = ["lantern-street","ancient-temple","farmstead","embroidery-workshop","ferry-crossing"];
    save.sceneProgress.completedOrderIds = [];
    save.sceneProgress.completed = false;
    save.sceneProgress.orders = {};
    save.sceneProgress.orderRarities = ${JSON.stringify(overrides.orderRarities ?? {})};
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

await send("Page.enable");
await send("Runtime.enable");
await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, screenWidth: 390, screenHeight: 844, deviceScaleFactor: 2, mobile: true });
await send("Page.navigate", { url: PREVIEW_URL });
await waitFor("typeof " + API + " !== 'undefined'");
await waitFor(API + ".getScreen() === 'Intro'");
await delay(400);
consoleErrors.length = 0;
exceptions.length = 0;

// 1. 普通订单（默认皮肤）：可击碎砖块仍为 260，无法打碎的铁块降到 5
await setupSave({ orderRarities: { [ORDER_ID]: "normal" } });
await startFirstOrder();
const normalState = await evaluate(`(() => { const s = ${API}.getState(); return { rarity: s.rarity, bricksRemaining: s.bricksRemaining, bumpers: s.bumpers, paddleLook: s.paddleLook, paddleItemId: s.paddleItemId }; })()`);
await shot("01-normal-default-paddle.png");

// 2. 神话订单（同一张订单）：可击碎砖块仍为 260，无法打碎的铁块为 18；先记录默认皮肤状态
await setupSave({ orderRarities: { [ORDER_ID]: "mythic" } });
await startFirstOrder();
const mythicState = await evaluate(`(() => { const s = ${API}.getState(); return { rarity: s.rarity, bricksRemaining: s.bricksRemaining, bumpers: s.bumpers, paddleLook: s.paddleLook, paddleItemId: s.paddleItemId }; })()`);
note("orderBrickAudit", { normal: normalState, mythic: mythicState });

// 3. 装备神话挡板「炉心挡板」：验证外观/装备/selectedSkin 同步，截图宝箱装备页与战斗熔岩挡板
await setupSave({
  orderRarities: { [ORDER_ID]: "mythic" },
  inventory: { "paddle-heart": { itemId: "paddle-heart", rarity: "mythic", count: 1 } },
});
await evaluate(`${API}.openSceneInventory("lantern-street"); true`);
await waitFor(API + ".getScreen() === 'SceneInventory'");
await delay(350);
await evaluate(`${API}.equipChestItem("paddle-heart"); true`);
await delay(500);
const savedAfterEquip = await evaluate(`${API}.getSaveData()`);
note("afterEquipMythicPaddle", {
  paddleLook: savedAfterEquip.paddleLook,
  selectedSkin: savedAfterEquip.selectedSkin,
  paddleItemId: savedAfterEquip.equipment.paddleItemId,
});
await shot("02-inventory-mythic-paddle.png");
await startFirstOrder();
const mythicPaddleState = await evaluate(`(() => { const s = ${API}.getState(); return { rarity: s.rarity, bricksRemaining: s.bricksRemaining, bumpers: s.bumpers, paddleLook: s.paddleLook, paddleItemId: s.paddleItemId }; })()`);
note("mythicPaddleBattleState", mythicPaddleState);
await delay(700);
await shot("03-mythic-lava-paddle-battle.png");

// 4. 移动中的熔岩挡板（拖出残焰）
const moved = await evaluate(`(() => { const api = ${API}; api.simulate(0.35, true, true, true); return true; })()`);
await delay(120);
await shot("04-mythic-lava-paddle-moving.png");

// 5. 图鉴页（默认器物页）确认神话图标/皮肤数据正常加载
await evaluate(`${API}.showCodex(); true`);
await waitFor(API + ".getScreen() === 'Codex'");
await delay(450);

const result = { generatedAt: new Date().toISOString(), viewport: { cssWidth: 390, cssHeight: 844, deviceScaleFactor: 2 }, shots, records, consoleErrors, exceptions };
await fs.writeFile(path.join(OUT, "probe.json"), JSON.stringify(result, null, 2) + "\n");
console.log(JSON.stringify({ shots: Object.keys(shots).length, records, consoleErrors: consoleErrors.length, exceptions: exceptions.length }, null, 2));
if (consoleErrors.length || exceptions.length) process.exitCode = 1;
ws.close();
