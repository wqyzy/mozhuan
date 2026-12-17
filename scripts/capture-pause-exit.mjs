// 2026-12-18 暂停页新增「退出游戏」取证：
// 前置：静态服务指向 game/build/web-mobile（默认 8799），Chrome 已开 CDP（默认 9254）。
import fs from "node:fs/promises";
import path from "node:path";

const ROOT = process.cwd();
const OUT = path.join(ROOT, "docs/validation/evidence/2026-12-18-pause-exit");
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
const API = "globalThis.__furnaceFireAutomation__";
const COMP = `cc.director.getScene()?.children?.[0]?.components?.find((c) => c.saveData)`;
const VIEW = `${COMP}?.grayboxView`;
const FIRST_ORDER = "scene-lantern-street-1-light-hook";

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
    save.itemEffectsEnabled = true;
    save.inventory = {};
    save.equipment = { ballItemId: null, paddleItemId: null };
    save.sceneProgress.currentSceneId = "lantern-street";
    save.sceneProgress.unlockedSceneIds = ["lantern-street","ancient-temple","farmstead","embroidery-workshop","ferry-crossing"];
    save.sceneProgress.completedOrderIds = [];
    save.sceneProgress.completed = false;
    save.sceneProgress.orders = {};
    save.sceneProgress.orderRarities = {};
    save.chestClaims = {};
    save.codex = {};
    save.seenArtifactIds = [];
    api.loadSaveDataForAutomation(save);
    return true;
  })()`);
  await waitFor(API + ".getScreen() === 'Home'");
  await delay(350);
}
async function buttonBox(label) {
  return evaluate(`(() => {
    const view = ${VIEW};
    const button = Array.from(view?.buttons?.values?.() ?? []).find((b) => b.node?.activeInHierarchy && b.label?.string === ${JSON.stringify(label)});
    if (!button) return null;
    const r = document.querySelector("canvas").getBoundingClientRect();
    const scale = r.width / 720;
    return { x: r.x + (button.node.position.x + 360) * scale, y: r.y + (r.height - 1280 * scale) / 2 + (640 - button.node.position.y) * scale, worldX: button.node.position.x, worldY: button.node.position.y };
  })()`);
}
async function clickAt(point) {
  await send("Input.dispatchMouseEvent", { type: "mousePressed", x: point.x, y: point.y, button: "left", clickCount: 1 });
  await delay(80);
  await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: point.x, y: point.y, button: "left", clickCount: 1 });
  await delay(450);
}
async function tapButton(label) {
  const box = await buttonBox(label);
  if (!box) throw new Error("button not found: " + label);
  await clickAt(box);
}
const pauseProbe = () => evaluate(`(() => {
  const view = ${VIEW};
  const overlay = view?.pauseOverlay;
  if (!overlay) return { active: false };
  const buttons = [];
  for (const b of view.buttons.values()) {
    if (b.node?.activeInHierarchy && b.node.parent === overlay) buttons.push({ label: b.label.string, y: Math.round(b.node.position.y), x: Math.round(b.node.position.x), w: b.width, h: b.height });
  }
  const panel = overlay.children?.find((child) => child.name === "PixelPanel");
  const panelSize = panel?.getComponent?.("cc.UITransform")?.contentSize;
  return { active: true, pausedFlag: view.paused, buttons: buttons.sort((a, b) => b.y - a.y), panel: panelSize ? { w: panelSize.width, h: panelSize.height } : null };
})()`);

await send("Page.enable");
await send("Runtime.enable");
await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, screenWidth: 390, screenHeight: 844, deviceScaleFactor: 2, mobile: true });
await send("Page.navigate", { url: PREVIEW_URL });
await waitFor("typeof " + API + " !== 'undefined'", 60000);
await waitFor(API + ".getScreen() === 'Intro'", 60000);
await delay(300);
consoleErrors.length = 0;
exceptions.length = 0;

// 1. 进入战斗并暂停：暂停浮层应有「继续游戏」和「退出游戏」两个按钮
await setupSave();
await evaluate(`${API}.startOrder(${JSON.stringify(FIRST_ORDER)}, null); true`);
await waitFor(API + ".getScreen() === 'Round'");
await delay(300);
await evaluate(API + ".simulate(1.2, false, false, true); true");
await delay(200);
await evaluate(API + ".togglePause(); true");
await delay(400);
const pausedProbe = await pauseProbe();
const screenWhilePaused = await evaluate(API + ".getScreen()");
const stateWhilePaused = await evaluate(`${API}.getState()?.state ?? null`);
await shot("01-pause-overlay-with-exit.png");

// 2. 点「继续游戏」：浮层消失、回到战斗中
await tapButton("继续游戏");
await delay(300);
const afterResume = { screen: await evaluate(API + ".getScreen()"), overlay: await pauseProbe(), state: await evaluate(`${API}.getState()?.state ?? null`) };
await shot("02-resumed-after-continue.png");

// 3. 再次暂停并点「退出游戏」：放弃本局、回到首页，存档无待结算
await evaluate(API + ".togglePause(); true");
await delay(400);
const exitButton = await buttonBox("退出游戏");
await shot("03-pause-before-exit.png");
if (!exitButton) throw new Error("exit button missing");
await clickAt(exitButton);
await delay(700);
const afterExit = {
  screen: await evaluate(API + ".getScreen()"),
  overlay: await pauseProbe(),
  state: await evaluate(`${API}.getState()?.state ?? null`),
  pendingSettlement: await evaluate(`${API}.getSaveData()?.pendingSettlement ?? null`),
  coins: await evaluate(`${API}.getSaveData()?.coins ?? null`),
  completedOrders: await evaluate(`${API}.getSaveData()?.sceneProgress?.completedOrderIds ?? []`),
  labels: await evaluate(`(() => { const texts = []; const walk = (node) => { const l = node.getComponent?.("cc.Label"); if (l?.string && node.activeInHierarchy) texts.push(l.string); (node.children ?? []).forEach(walk); }; walk(cc.director.getScene()); return texts; })()`),
  buttons: await evaluate(`(() => { const view = ${VIEW}; return Array.from(view?.buttons?.values?.() ?? []).filter((b) => b.node?.activeInHierarchy).map((b) => b.label?.string); })()`),
};
await shot("04-home-after-exit.png");

// 4. 退出后还能重新开炉：回到场景大厅并重新开始同单
await evaluate(`${API}.openSceneHub(); true`);
await waitFor(API + ".getScreen() === 'SceneHub'");
await delay(350);
await evaluate(`${API}.startOrder(${JSON.stringify(FIRST_ORDER)}, null); true`);
await waitFor(API + ".getScreen() === 'Round'");
await delay(300);
const reEnter = { screen: await evaluate(API + ".getScreen()"), state: await evaluate(`${API}.getState()?.state ?? null`) };
await shot("05-restart-round-after-exit.png");

const result = {
  generatedAt: new Date().toISOString(),
  viewport: { cssWidth: 390, cssHeight: 844, deviceScaleFactor: 2 },
  shots,
  pausedProbe,
  screenWhilePaused,
  stateWhilePaused,
  afterResume,
  exitButton,
  afterExit,
  reEnter,
  consoleErrors,
  exceptions,
};
await fs.writeFile(path.join(OUT, "probe.json"), JSON.stringify(result, null, 2) + "\n");
console.log(JSON.stringify({ shots: Object.keys(shots).length, pausedProbe, screenWhilePaused, stateWhilePaused, afterResume, afterExit: { screen: afterExit.screen, overlay: afterExit.overlay, state: afterExit.state, pendingSettlement: afterExit.pendingSettlement, coins: afterExit.coins, completedOrders: afterExit.completedOrders, buttons: afterExit.buttons }, reEnter, consoleErrors: consoleErrors.length, exceptions: exceptions.length }, null, 2));
if (consoleErrors.length || exceptions.length) process.exitCode = 1;
ws.close();
