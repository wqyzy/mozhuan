// 2026-12-18 第十五轮（宝箱保底与重玩碎片）取证：
// 宝箱页概率/保底说明文案 + 重玩史诗订单 90 分以上结算页显示「重玩高分奖励 · 碎片 +2」。
// 前置：静态服务指向 game/build/web-mobile（默认 8799），Chrome 已开 CDP（默认 9254）。
import fs from "node:fs/promises";
import path from "node:path";

const ROOT = process.cwd();
const OUT = path.join(ROOT, "docs/validation/evidence/2026-12-18-round15-gacha");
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
  shots[name.replace(/\.png$/, "")] = path.relative(ROOT, file).replace(/\\/g, "/");
}
const records = [];
function note(name, value) { records.push({ name, value }); }
const API = "globalThis.__furnaceFireAutomation__";
const COMP = `cc.director.getScene()?.children?.[0]?.components?.find((c) => c.saveData)`;
const VIEW = `${COMP}?.grayboxView`;
const ORDER_ID = "scene-lantern-street-1-light-hook";

async function setupSave(overrides = {}) {
  await evaluate(`(() => {
    const api = ${API};
    const save = api.getSaveData();
    save.introSeen = true;
    save.pendingSettlement = null;
    save.coins = 500;
    save.fragments = ${overrides.fragments ?? 0};
    save.unlockedToolIds = ["gold-chisel","bronze-mirror","bellows","charcoal-tongs","split-hammer","fire-hood","long-lamp","core-pick"];
    save.unlockedSetIds = [];
    save.bonds = [];
    save.selectedSkin = "default";
    save.paddleLook = "default";
    save.settings.reducedEffects = false;
    save.itemEffectsEnabled = false;
    save.inventory = {};
    save.equipment = { ballItemId: null, paddleItemId: null };
    save.sceneProgress.currentSceneId = "lantern-street";
    save.sceneProgress.unlockedSceneIds = ["lantern-street","ancient-temple","farmstead","embroidery-workshop","ferry-crossing"];
    save.sceneProgress.completedOrderIds = ${JSON.stringify(overrides.completedOrderIds ?? [])};
    save.sceneProgress.completed = false;
    save.sceneProgress.orders = ${JSON.stringify(overrides.orders ?? {})};
    save.sceneProgress.orderRarities = ${JSON.stringify(overrides.orderRarities ?? {})};
    save.chestClaims = {};
    save.codex = {};
    save.seenArtifactIds = [];
    api.loadSaveDataForAutomation(save);
    return true;
  })()`);
  await waitFor(API + ".getScreen() === 'Home'");
  await delay(350);
}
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
    sim.maxCombo = 200;
    sim.combo = 200;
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

// 1. 宝箱页：新的概率与保底说明
await setupSave();
await evaluate(`${API}.openSceneOrders("lantern-street"); true`);
await waitFor(API + ".getScreen() === 'SceneOrders'");
await delay(300);
await evaluate(`${API}.openSceneInventory("lantern-street"); true`);
await waitFor(API + ".getScreen() === 'SceneInventory'");
await delay(500);
note("inventoryTexts", (await viewTexts()).filter((t) => t.includes("概率") || t.includes("保底")));
await shot("01-inventory-odds-and-pity.png");

// 2. 重玩史诗订单拿到 100 分：结算显示重玩高分奖励碎片 +2
await setupSave({
  fragments: 5,
  completedOrderIds: [ORDER_ID],
  orders: { [ORDER_ID]: { bestScore: 100, bestTimeMs: 50000, clears: 1 } },
  orderRarities: { [ORDER_ID]: "epic" },
});
await evaluate(`${API}.openSceneOrders("lantern-street"); true`);
await waitFor(API + ".getScreen() === 'SceneOrders'");
await delay(250);
await evaluate(`${API}.selectOrder(${JSON.stringify(ORDER_ID)}); true`);
await waitFor(API + ".getScreen() === 'OrderIntro'");
await delay(250);
await evaluate(`${API}.confirmOrder(); true`);
await waitFor(API + ".getScreen() === 'ToolSelect'");
await delay(250);
await evaluate(`${API}.confirmTool(); true`);
await waitFor(API + ".getScreen() === 'Round'");
await delay(300);
await finishSynthetic();
await waitFor(API + ".getScreen() === 'Settlement'");
await delay(900);
// 点击收起出炉卡片
await send("Input.dispatchMouseEvent", { type: "mousePressed", x: 195, y: 420, button: "left", clickCount: 1 });
await delay(80);
await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: 195, y: 420, button: "left", clickCount: 1 });
await delay(500);
const settlementTexts = await viewTexts();
const fragmentsAfter = await evaluate(`${API}.getSaveData()?.fragments ?? null`);
note("replaySettlement", {
  fragmentsAfter,
  rewardLines: settlementTexts.filter((t) => t.includes("碎片") || t.includes("重玩")),
  scoreLine: settlementTexts.filter((t) => t.includes("分") && (t.includes("100") || t.includes("重玩"))).slice(0, 6),
});
await shot("02-replay-epic-settlement-fragments.png");

const result = {
  generatedAt: new Date().toISOString(),
  viewport: { cssWidth: 390, cssHeight: 844, deviceScaleFactor: 2 },
  shots,
  records,
  consoleErrors,
  exceptions,
};
await fs.writeFile(path.join(OUT, "probe.json"), JSON.stringify(result, null, 2) + "\n");
console.log(JSON.stringify({ shots: Object.keys(shots).length, records, consoleErrors: consoleErrors.length, exceptions: exceptions.length }, null, 2));
if (consoleErrors.length || exceptions.length) process.exitCode = 1;
ws.close();
