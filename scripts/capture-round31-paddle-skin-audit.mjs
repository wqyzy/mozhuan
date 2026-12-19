// 2026-12-19 全部挡板外观逐一实跑检查（20 种）：
// 前置：静态服务指向 game/build/web-mobile（PREVIEW_URL 默认 8790），Chrome 已开 CDP（CDP_PORT 默认 9336）。
import fs from "node:fs/promises";
import path from "node:path";

const ROOT = process.cwd();
const OUT = path.join(ROOT, "docs/validation/evidence/2026-12-19-paddle-skin-audit");
await fs.mkdir(OUT, { recursive: true });
const CDP_PORT = process.env.CDP_PORT ?? "9336";
const PREVIEW_URL = process.env.PREVIEW_URL ?? "http://127.0.0.1:8790/index.html";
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
const API = "globalThis.__furnaceFireAutomation__";
const ORDER_ID = "scene-lantern-street-1-light-hook";
const item = (id, rarity) => ({ [id]: { itemId: id, rarity, count: 1 } });

// PADDLE_LOOK_OPTIONS 的全部 20 种外观；套装外观通过 unlockedSetIds 解锁，宝箱/独立外观通过背包道具解锁。
const LOOKS = [
  { id: "default" },
  { id: "ember-pattern", set: "shangyuan-lamps" },
  { id: "liquid-gold", set: "liujin" },
  { id: "undying-heart", set: "buxi" },
  { id: "paddle-old-wood", rarity: "normal" },
  { id: "paddle-ember-pattern", rarity: "fine" },
  { id: "paddle-hear-fire", rarity: "rare" },
  { id: "paddle-iron", rarity: "epic" },
  { id: "paddle-prism", rarity: "epic" },
  { id: "paddle-echo", rarity: "epic" },
  { id: "paddle-rough-stone", rarity: "normal" },
  { id: "paddle-bronze-beast", rarity: "fine" },
  { id: "paddle-vermilion-cloud", rarity: "rare" },
  { id: "paddle-iron-thunder", rarity: "epic" },
  { id: "paddle-taiji-heaven", rarity: "mythic" },
  { id: "paddle-bamboo-dust", rarity: "normal" },
  { id: "paddle-copper-furnace", rarity: "fine" },
  { id: "paddle-sea-cloud", rarity: "rare" },
  { id: "paddle-qilin-flame", rarity: "epic" },
  { id: "paddle-azure-dragon", rarity: "mythic" },
];

async function setupSave(look) {
  const inventory = look.rarity ? item(look.id, look.rarity) : {};
  const unlockedSets = ["shangyuan-lamps", "liujin", "buxi"];
  await evaluate(`(() => {
    const api = ${API};
    const save = api.getSaveData();
    save.introSeen = true;
    save.pendingSettlement = null;
    save.coins = 500;
    save.fragments = 0;
    save.unlockedToolIds = ["gold-chisel","bronze-mirror","bellows","charcoal-tongs","split-hammer","fire-hood","long-lamp","core-pick"];
    save.unlockedSetIds = ${JSON.stringify(unlockedSets)};
    save.bonds = [];
    save.selectedSkin = "default";
    save.paddleLook = ${JSON.stringify(look.id)};
    save.settings.reducedEffects = false;
    save.itemEffectsEnabled = true;
    save.inventory = ${JSON.stringify(inventory)};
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
  await delay(240);
}
async function startFirstOrder() {
  await evaluate(`${API}.openSceneOrders("lantern-street"); true`);
  await waitFor(API + ".getScreen() === 'SceneOrders'");
  await delay(160);
  await evaluate(`${API}.selectOrder(${JSON.stringify(ORDER_ID)}); true`);
  await waitFor(API + ".getScreen() === 'OrderIntro'");
  await delay(160);
  await evaluate(`${API}.confirmOrder(); true`);
  await waitFor(API + ".getScreen() === 'ToolSelect'");
  await delay(160);
  await evaluate(`${API}.confirmTool(); true`);
  await waitFor(API + ".getScreen() === 'Round'");
  await delay(320);
}
const probe = () => evaluate(`(() => {
  const api = ${API};
  const st = api.getState();
  const comp = cc.director.getScene()?.children?.[0]?.components?.find((c) => c.saveData);
  const view = comp?.grayboxView;
  return {
    state: st?.state ?? null,
    paddleLook: st?.paddleLook ?? null,
    bricksRemaining: st?.bricksRemaining ?? null,
    reducedEffects: view?.reducedEffects ?? null,
    overdriveActive: view?.overdriveActive ?? null,
  };
})()`);

await send("Page.enable");
await send("Runtime.enable");
await send("Network.enable");
await send("Network.setCacheDisabled", { cacheDisabled: true });
await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, screenWidth: 390, screenHeight: 844, deviceScaleFactor: 2, mobile: true });
await send("Page.navigate", { url: PREVIEW_URL + "?v=" + Date.now() });
await waitFor("typeof " + API + " !== 'undefined'", 60000);
await waitFor(API + ".getScreen() === 'Intro'", 60000);
await delay(300);
consoleErrors.length = 0;
exceptions.length = 0;

const records = [];
for (let i = 0; i < LOOKS.length; i++) {
  const look = LOOKS[i];
  const seq = String(i + 1).padStart(2, "0");
  const name = seq + "-" + look.id;
  await setupSave(look);
  await startFirstOrder();
  await evaluate(`${API}.simulate(2.4, true, true, true); true`);
  const p = await probe();
  records.push({ name, lookId: look.id, expectLook: look.id, ...p, pass: p.paddleLook === look.id && p.state === "Playing" });
  await shot(name + ".png");
}

const result = {
  generatedAt: new Date().toISOString(),
  viewport: { cssWidth: 390, cssHeight: 844, deviceScaleFactor: 2 },
  shots,
  records,
  consoleErrors,
  exceptions,
};
await fs.writeFile(path.join(OUT, "probe.json"), JSON.stringify(result, null, 2) + "\n");
console.log(JSON.stringify({ shots: Object.keys(shots).length, records: records.map((r) => ({ name: r.name, paddleLook: r.paddleLook, state: r.state, pass: r.pass })), consoleErrors: consoleErrors.length, exceptions: exceptions.length }, null, 2));
if (consoleErrors.length || exceptions.length || records.some((r) => !r.pass)) process.exitCode = 1;
ws.close();
