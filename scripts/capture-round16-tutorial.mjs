// 2026-12-18 第十六轮取证：
// 1) 低等级订单砖块数量：普通=神话基准 1/4，普通到神话均匀递增（读取 sceneOrdersView 的 brickCount）。
// 2) 新手打击提示：首单进入战斗后无浅色底框、大号描边提示文字 + 两侧箭头清晰可见。
// 前置：静态服务指向 game/build/web-mobile（默认 8799），Chrome 已开 CDP（默认 9254）。
import fs from "node:fs/promises";
import path from "node:path";

const ROOT = process.cwd();
const OUT = path.join(ROOT, "docs/validation/evidence/2026-12-18-round16-tutorial");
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
    save.tutorialHintsSeen = ${JSON.stringify(overrides.tutorialHintsSeen ?? [])};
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
await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, screenWidth: 390, screenHeight: 844, deviceScaleFactor: 2, mobile: true });
await send("Page.navigate", { url: PREVIEW_URL });
await waitFor("typeof " + API + " !== 'undefined'", 60000);
await waitFor(API + ".getScreen() === 'Intro'", 60000);
await delay(300);
consoleErrors.length = 0;
exceptions.length = 0;

// 1. 各品级首单砖块数量（普通 / 精良 / 稀有 / 史诗 / 神话）
const rarityBricks = {};
for (const rarity of ["normal", "fine", "rare", "epic", "mythic"]) {
  await setupSave({ orderRarities: { [ORDER_ID]: rarity } });
  await evaluate(`${API}.openSceneOrders("lantern-street"); true`);
  await waitFor(API + ".getScreen() === 'SceneOrders'");
  await delay(200);
  rarityBricks[rarity] = await evaluate(`(() => {
    const comp = ${COMP};
    const view = comp?.sceneOrdersView?.("lantern-street");
    const order = view?.orders?.find((o) => o.id === ${JSON.stringify(ORDER_ID)});
    return order ? { rarity: order.rarity, brickCount: order.brickCount } : null;
  })()`);
}
note("firstOrderBricksByRarity", rarityBricks);
note("firstOrderRatios", (() => {
  const base = rarityBricks.mythic?.brickCount ?? 0;
  return base > 0 ? Object.fromEntries(Object.entries(rarityBricks).map(([k, v]) => [k, Number((v.brickCount / base).toFixed(4))])) : null;
})());

// 2. 新玩家（未看过任何指引）进入首单：验证新手提示
await setupSave({ orderRarities: { [ORDER_ID]: "normal" } });
await evaluate(`${API}.openSceneOrders("lantern-street"); true`);
await waitFor(API + ".getScreen() === 'SceneOrders'");
await delay(250);
await shot("01-scene-orders-normal-first-order.png");
await evaluate(`${API}.selectOrder(${JSON.stringify(ORDER_ID)}); true`);
await waitFor(API + ".getScreen() === 'OrderIntro'");
await delay(250);
await evaluate(`${API}.confirmOrder(); true`);
await waitFor(API + ".getScreen() === 'ToolSelect'");
await delay(250);
await evaluate(`${API}.confirmTool(); true`);
await waitFor(API + ".getScreen() === 'Round'");
await delay(650);
const textsAtStart = (await viewTexts()).filter((t) => t.includes("拖动") || t.includes("挡板") || t.includes("余火"));
const hintInfo = await evaluate(`(() => {
  const scene = cc.director.getScene();
  let hintLabel = null; let arrowsActive = null;
  const walk = (node) => {
    const l = node.getComponent?.("cc.Label");
    if (l?.string && l.string.includes("拖动") && node.activeInHierarchy) {
      hintLabel = { string: l.string, fontSize: l.fontSize, isBold: l.isBold, outlineWidth: l.outlineWidth, outlineColor: l.outlineColor ? [l.outlineColor.r, l.outlineColor.g, l.outlineColor.b] : null, color: l.color ? [l.color.r, l.color.g, l.color.b] : null, worldY: node.worldPosition?.y ?? null };
    }
    if (node.name === "TutorialHintArrows") arrowsActive = node.activeInHierarchy;
    (node.children ?? []).forEach(walk);
  };
  walk(scene);
  const state = ${API}.getState();
  const render = ${API}.getRenderState();
  return {
    hintLabel,
    arrowsActive,
    snapshotKeys: state ? Object.keys(state).slice(0, 40) : [],
    totalBreakable: state?.totalBreakable ?? null,
    totalEyes: state?.totalEyes ?? null,
    brickTypes: render?.bricks ? render.bricks.reduce((acc, b) => { acc[b.type] = (acc[b.type] ?? 0) + 1; return acc; }, {}) : null,
  };
})()`);
note("tutorialHint", { textsAtStart, ...hintInfo });
await shot("02-scene-round-tutorial-hint.png");

// 3. 等待提示自动消失后，确认不残留且不挡操作
await delay(4600);
const hintGone = await evaluate(`(() => {
  let visible = false;
  const walk = (node) => {
    const l = node.getComponent?.("cc.Label");
    if (l?.string && l.string.includes("左右拖动挡板") && node.activeInHierarchy) visible = true;
    (node.children ?? []).forEach(walk);
  };
  walk(cc.director.getScene());
  return visible;
})()`);
note("tutorialHintGoneAfterTimeout", !hintGone);
await shot("03-scene-round-after-hint.png");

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
