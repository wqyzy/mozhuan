import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";

const ROOT = process.cwd();
const OUT = path.join(ROOT, "docs/validation/evidence/2026-12-15-scene-chests-continue");
const PAGES = path.join(OUT, "pages");
await fs.mkdir(PAGES, { recursive: true });
const CDP_PORT = process.env.CDP_PORT ?? "9222";
const PREVIEW_URL = process.env.PREVIEW_URL ?? "http://127.0.0.1:8765/index.html";
const version = await fetch(`http://127.0.0.1:${CDP_PORT}/json/version`).then((response) => response.json());
const target = (await fetch(`http://127.0.0.1:${CDP_PORT}/json/list`).then((response) => response.json())).find((item) => item.type === "page");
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
async function waitFor(expression, timeoutMs = 20000) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    if (await evaluate(expression)) return;
    await delay(100);
  }
  throw new Error("timeout " + expression);
}
const hasLabel = (label) => `(() => { let found = false; const walk = (node) => { if (!node) return; if (node.getComponent?.("cc.Label")?.string === ${JSON.stringify(label)}) found = true; for (const child of node.children ?? []) walk(child); }; walk(cc.director.getScene()); return found; })()`;

async function probe() {
  return evaluate(`(() => {
    const api = globalThis.__furnaceFireAutomation__;
    const labels = [];
    const buttons = [];
    const chests = [];
    const chestAssets = [];
    const walk = (node) => {
      if (!node) return;
      const label = node.getComponent?.("cc.Label");
      if (label?.string) labels.push(label.string);
      if (node.name === "PixelButton") {
        const labelNode = node.getChildByName("ButtonLabel");
        const buttonLabel = labelNode?.getComponent("cc.Label");
        const transform = node.getComponent("cc.UITransform");
        buttons.push({ label: buttonLabel?.string ?? "", x: node.position.x, y: node.position.y, width: transform?.contentSize.width, height: transform?.contentSize.height, active: node.activeInHierarchy });
      }
      if (node.name?.startsWith("SceneChestButton:")) {
        const transform = node.getComponent("cc.UITransform");
        const walkChild = (child) => { if (!child) return null; if (child.name?.startsWith("asset:v05.ui.chest.")) return child; for (const next of child.children ?? []) { const match = walkChild(next); if (match) return match; } return null; };
        const spriteNode = walkChild(node);
        const sprite = spriteNode?.getComponent("cc.Sprite");
        const parts = node.name.split(":");
        chests.push({ tier: parts[1], state: parts[2], x: node.position.x, y: node.position.y, width: transform?.contentSize.width, height: transform?.contentSize.height, spriteName: spriteNode?.name ?? null, hasSpriteFrame: Boolean(sprite?.spriteFrame), alpha: sprite?.color?.a ?? null });
      }
      if (node.name?.startsWith("asset:v05.ui.chest.")) {
        const sprite = node.getComponent("cc.Sprite");
        chestAssets.push({ name: node.name, hasSpriteFrame: Boolean(sprite?.spriteFrame) });
      }
      for (const child of node.children ?? []) walk(child);
    };
    walk(cc.director.getScene());
    const canvas = document.querySelector("canvas");
    const rect = canvas.getBoundingClientRect();
    const save = api?.getSaveData?.();
    return {
      screen: api?.getScreen?.(),
      labels,
      buttons,
      chests,
      chestAssets: [...new Map(chestAssets.map((item) => [item.name, item])).values()],
      currentSceneId: save?.sceneProgress?.currentSceneId ?? null,
      chestClaims: save?.chestClaims ?? {},
      orders: save?.sceneProgress?.orders ?? {},
      canvasRect: { x: rect.x, y: rect.y, width: rect.width, height: rect.height },
    };
  })()`);
}

async function shot(name) {
  const result = await send("Page.captureScreenshot", { format: "png", fromSurface: true, captureBeyondViewport: false });
  const file = path.join(PAGES, name);
  await fs.writeFile(file, Buffer.from(result.data, "base64"));
  return path.relative(ROOT, file);
}

function screenPoint(state, designX, designY) {
  const rect = state.canvasRect;
  const scale = rect.width / 720;
  return { x: rect.x + (360 + designX) * scale, y: rect.y + (rect.height - 1280 * scale) / 2 + (640 - designY) * scale };
}

async function touchAt(state, designX, designY) {
  const point = screenPoint(state, designX, designY);
  await send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: point.x, y: point.y, id: 1, radiusX: 2, radiusY: 2, force: 1 }] });
  await delay(80);
  await send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await delay(450);
}

async function tapButton(label) {
  const state = await probe();
  const button = state.buttons.find((item) => item.label === label);
  if (!button) throw new Error("Button not found: " + label + " in " + state.buttons.map((item) => item.label).join(","));
  await touchAt(state, button.x, button.y);
}

async function tapChest(tier) {
  const state = await probe();
  const chest = state.chests.find((item) => item.tier === tier);
  if (!chest) throw new Error("Chest not found: " + tier);
  await touchAt(state, chest.x, chest.y);
}

async function tapChestPlate(tier) {
  const state = await probe();
  const chest = state.chests.find((item) => item.tier === tier);
  if (!chest) throw new Error("Chest tag not found: " + tier);
  await touchAt(state, chest.x, chest.y - chest.height / 2 - 26);
}

async function tapOrderRow(index) {
  const rect = { x: 21, y: 144 + index * 64, width: 318, height: 60 };
  const state = await probe();
  await touchAt(state, (rect.x + rect.width / 2) * 2 - 360, 640 - (rect.y + rect.height / 2) * 2);
}

const ORDER_IDS = [
  "scene-lantern-street-1-light-hook",
  "scene-lantern-street-2-light-rack",
  "scene-lantern-street-3-shade-holder",
  "scene-lantern-street-4-carry-lantern-ring",
  "scene-lantern-street-5-carousel-lamp-rack",
];
const THRESHOLDS = [375, 450, 500];

async function loadOrdersState({ completed, totalPerOrder }) {
  await evaluate(`(() => {
    const api = globalThis.__furnaceFireAutomation__;
    const save = api.getSaveData();
    const orderIds = ${JSON.stringify(ORDER_IDS)};
    save.introSeen = true;
    save.pendingSettlement = null;
    save.coins = 88;
    save.sceneProgress.currentSceneId = "lantern-street";
    save.sceneProgress.unlockedSceneIds = ["lantern-street", "ancient-temple"];
    save.sceneProgress.completedOrderIds = orderIds.slice(0, ${completed});
    save.sceneProgress.completed = false;
    save.sceneProgress.orders = {};
    for (let i = 0; i < orderIds.length; i += 1) {
      if (i < ${completed}) save.sceneProgress.orders[orderIds[i]] = { bestScore: ${totalPerOrder}, bestTimeMs: 10000 + i * 1000, clears: 1, firstClearAt: "2026-12-15T04:00:00.000Z" };
    }
    save.chestClaims = {};
    api.loadSaveDataForAutomation(save);
    return true;
  })()`);
  await waitFor("globalThis.__furnaceFireAutomation__.getScreen() === 'Home'");
  await delay(450);
  await evaluate("globalThis.__furnaceFireAutomation__.openSceneOrders('lantern-street'); true");
  await waitFor("globalThis.__furnaceFireAutomation__.getScreen() === 'SceneOrders'");
  await delay(600);
}

async function getSave() {
  return evaluate("globalThis.__furnaceFireAutomation__.getSaveData()");
}

async function resetForRound() {
  await evaluate(`(() => {
    const api = globalThis.__furnaceFireAutomation__;
    const save = api.getSaveData();
    save.introSeen = true;
    save.pendingSettlement = null;
    save.coins = 0;
    save.sceneProgress.currentSceneId = "lantern-street";
    save.sceneProgress.unlockedSceneIds = ["lantern-street"];
    save.sceneProgress.completedOrderIds = [];
    save.sceneProgress.orders = {};
    save.sceneProgress.completed = false;
    save.chestClaims = {};
    api.loadSaveDataForAutomation(save);
    return true;
  })()`);
  await waitFor("globalThis.__furnaceFireAutomation__.getScreen() === 'Home'");
  await delay(450);
}

await send("Page.enable");
await send("Runtime.enable");
await send("Network.enable");
await send("Network.setCacheDisabled", { cacheDisabled: true });
await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, screenWidth: 390, screenHeight: 844, deviceScaleFactor: 2, mobile: true });
await send("Page.navigate", { url: PREVIEW_URL });
await waitFor("typeof globalThis.__furnaceFireAutomation__ !== 'undefined'");
await evaluate("localStorage.clear(); true");
await send("Page.reload", { ignoreCache: true });
await waitFor("typeof globalThis.__furnaceFireAutomation__ !== 'undefined'");
await waitFor(hasLabel("点击继续"), 40000);
await delay(500);
consoleErrors.length = 0;
exceptions.length = 0;
const actions = [];

// 1. All three chests locked and closed.
await loadOrdersState({ completed: 0, totalPerOrder: 0 });
let state = await probe();
let image = await shot("01-orders-all-locked.png");
actions.push({ name: "orders-all-locked-closed", pass: state.screen === "SceneOrders" && state.chests.length === 3 && state.chests.every((chest) => chest.state === "closed" && chest.hasSpriteFrame && chest.alpha === 153) && state.labels.includes("已打开 0/3") && state.labels.includes("375 分解锁") && state.labels.includes("450 分解锁") && state.labels.includes("500 分解锁"), state, image });

// 2. Score 400: bronze is ready, silver and gold remain locked.
await loadOrdersState({ completed: 4, totalPerOrder: 100 });
state = await probe();
image = await shot("02-orders-bronze-ready.png");
actions.push({ name: "orders-bronze-ready", pass: state.chests.length === 3 && state.chests[0].state === "closed" && state.chests[0].hasSpriteFrame && state.chests[0].alpha === 255 && state.chests[0].spriteName === "asset:v05.ui.chest.bronze.closed" && state.chests[1].state === "closed" && state.chests[1].alpha === 153 && state.chests[2].state === "closed" && state.chests[2].alpha === 153 && state.labels.includes("点击打开") && state.labels.includes("450 分解锁") && state.labels.includes("500 分解锁"), state, image });

// 3. Real touch on the bronze chest "点击打开" caption also opens it and saves the claim.
await tapChestPlate("bronze");
await waitFor("globalThis.__furnaceFireAutomation__.getScreen() === 'SceneOrders'");
await delay(450);
state = await probe();
image = await shot("03-orders-bronze-open.png");
const bronzeSave = await getSave();
actions.push({ name: "orders-bronze-opens-on-touch", pass: state.chests[0].state === "open" && state.chests[0].spriteName === "asset:v05.ui.chest.bronze.open" && state.chests[0].alpha === 255 && state.labels.includes("已打开 1/3") && state.labels.includes("已打开") && Boolean(bronzeSave.chestClaims["lantern-street:375"]) && !bronzeSave.chestClaims["lantern-street:450"] && !bronzeSave.chestClaims["lantern-street:500"], state, image });

// 4. Score 500: all three tiers can be shown closed, then opened by touch one by one.
await loadOrdersState({ completed: 5, totalPerOrder: 100 });
state = await probe();
image = await shot("04-orders-all-unlocked-closed.png");
actions.push({ name: "orders-three-tiers-unlocked", pass: state.chests.map((chest) => chest.spriteName).join(",") === "asset:v05.ui.chest.bronze.closed,asset:v05.ui.chest.silver.closed,asset:v05.ui.chest.gold.closed" && state.chests.every((chest) => chest.hasSpriteFrame && chest.alpha === 255), state, image });

for (const tier of ["bronze", "silver", "gold"]) {
  const chest = state.chests.find((item) => item.tier === tier);
  if (chest.state === "closed") {
    await tapChest(tier);
    await delay(450);
    state = await probe();
  }
}
image = await shot("05-orders-all-open.png");
const allOpenSave = await getSave();
actions.push({ name: "orders-all-three-open", pass: state.chests.map((chest) => chest.spriteName).join(",") === "asset:v05.ui.chest.bronze.open,asset:v05.ui.chest.silver.open,asset:v05.ui.chest.gold.open" && state.chests.every((chest) => chest.hasSpriteFrame && chest.alpha === 255) && state.labels.includes("已打开 3/3") && THRESHOLDS.every((threshold) => Boolean(allOpenSave.chestClaims["lantern-street:" + threshold])) && state.chestAssets.every((asset) => asset.hasSpriteFrame) && state.chestAssets.length === 3, state, image });

// 5. Successful settlement: exactly Continue / Return home. Continue returns to this scene order list.
await resetForRound();
await evaluate(`(() => {
  const api = globalThis.__furnaceFireAutomation__;
  api.startOrder("scene-lantern-street-1-light-hook");
  api.simulate(140, true, true, false);
  return true;
})()`);
await waitFor("globalThis.__furnaceFireAutomation__.getScreen() === 'Settlement' && " + hasLabel("继续"));
await delay(600);
state = await probe();
image = await shot("06-settlement-success.png");
const successButtonLabels = state.buttons.filter((button) => button.active).map((button) => button.label);
actions.push({ name: "success-settlement-buttons", pass: state.screen === "Settlement" && successButtonLabels.join(",") === "分享成绩,继续,返回首页" && state.labels.includes("器物出炉"), state, image });

await tapButton("继续");
await waitFor("globalThis.__furnaceFireAutomation__.getScreen() === 'SceneOrders'");
await delay(650);
state = await probe();
image = await shot("07-orders-after-continue.png");
const afterContinueLabels = state.labels;
actions.push({ name: "continue-opens-this-scene-orders", pass: state.screen === "SceneOrders" && state.chests.length === 3 && state.labels.includes("灯市街 · 订单") && state.labels.includes("已交货") && state.labels.includes("当前可接"), state, image });

// Pick a different order from the list (second ticket).
await tapOrderRow(1);
await waitFor("globalThis.__furnaceFireAutomation__.getScreen() === 'OrderIntro'");
await delay(500);
state = await probe();
image = await shot("08-order-intro-other.png");
actions.push({ name: "continue-can-select-another-order", pass: state.screen === "OrderIntro" && state.labels.includes("器物：灯架") && state.labels.includes("接单 · 第 2 单"), state, image });

// Return to the same scene order list and pick the just-finished order again.
await evaluate("globalThis.__furnaceFireAutomation__.openSceneOrders('lantern-street'); true");
await waitFor("globalThis.__furnaceFireAutomation__.getScreen() === 'SceneOrders'");
await delay(450);
await tapOrderRow(0);
await waitFor("globalThis.__furnaceFireAutomation__.getScreen() === 'OrderIntro'");
await delay(500);
state = await probe();
image = await shot("09-order-intro-replay.png");
const replayButtons = state.buttons.filter((button) => button.active).map((button) => button.label);
actions.push({ name: "continue-can-replay-finished-order", pass: state.screen === "OrderIntro" && state.labels.includes("器物：灯钩") && state.labels.some((label) => label.includes("已完成订单可重玩刷新纪录")) && replayButtons.join(",") === "应下这单", state, image });

// 6. Successful settlement -> Return home keeps the original homepage behavior.
await evaluate(`(() => {
  const api = globalThis.__furnaceFireAutomation__;
  api.startOrder("scene-lantern-street-1-light-hook");
  api.simulate(140, true, true, false);
  return true;
})()`);
await waitFor("globalThis.__furnaceFireAutomation__.getScreen() === 'Settlement' && " + hasLabel("继续"));
await delay(450);
await tapButton("返回首页");
await waitFor("globalThis.__furnaceFireAutomation__.getScreen() === 'Home' && " + hasLabel("开始营业"));
await delay(750);
state = await probe();
image = await shot("10-home-after-return.png");
actions.push({ name: "return-home-keeps-homepage", pass: state.screen === "Home" && state.buttons.filter((button) => button.active).map((button) => button.label).join(",") === "开始营业", state, image });

// 7. Failed settlement also offers Continue / Return home; Continue returns to the order list.
await resetForRound();
await evaluate(`(() => {
  const api = globalThis.__furnaceFireAutomation__;
  api.startOrder("scene-lantern-street-1-light-hook");
  api.simulate(140, false, true, false);
  return true;
})()`);
await waitFor("globalThis.__furnaceFireAutomation__.getScreen() === 'Settlement' && " + hasLabel("继续"));
await delay(600);
state = await probe();
image = await shot("11-settlement-fail.png");
const failureButtonLabels = state.buttons.filter((button) => button.active).map((button) => button.label);
actions.push({ name: "fail-settlement-buttons", pass: state.screen === "Settlement" && failureButtonLabels.join(",") === "分享成绩,继续,返回首页" && state.labels.includes("这一炉没成"), state, image });
await tapButton("继续");
await waitFor("globalThis.__furnaceFireAutomation__.getScreen() === 'SceneOrders'");
await delay(650);
state = await probe();
image = await shot("12-orders-after-fail-continue.png");
actions.push({ name: "fail-continue-opens-orders", pass: state.screen === "SceneOrders" && state.labels.includes("灯市街 · 订单") && state.labels.includes("当前可接"), state, image });

const buildStat = await fs.stat(path.join(ROOT, "game/build/web-mobile/index.html"));
const evidence = {
  checkedAt: new Date().toISOString(),
  runtimeContext: {
    previewUrl: PREVIEW_URL,
    projectPath: path.join(ROOT, "game/build/web-mobile"),
    browser: version.Browser,
    viewport: { width: 390, height: 844, deviceScaleFactor: 2 },
    indexModifiedAt: buildStat.mtime.toISOString(),
    indexSha256: crypto.createHash("sha256").update(await fs.readFile(path.join(ROOT, "game/build/web-mobile/index.html"))).digest("hex"),
  },
  actions,
  consoleErrors,
  exceptions,
};
await fs.writeFile(path.join(OUT, "runtime-evidence.json"), JSON.stringify(evidence, null, 2));
const ok = actions.every((action) => action.pass) && consoleErrors.length === 0 && exceptions.length === 0;
console.log(JSON.stringify({ ok, passed: actions.filter((action) => action.pass).length, total: actions.length, actions: actions.map(({ name, pass, state, image }) => ({ name, pass, screen: state.screen, buttons: state.buttons.filter((button) => button.active).map((button) => button.label), chests: state.chests.map((chest) => chest.spriteName), image })), consoleErrors, exceptions: exceptions.length, out: path.relative(ROOT, OUT) }, null, 2));
ws.close();
if (!ok) process.exitCode = 1;
