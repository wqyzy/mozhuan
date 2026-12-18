// 2026-12-18 第十九轮取证：宝箱装备页可显示范围向下延伸，露出下一行提示可滑动。
// 前置：静态服务指向 game/build/web-mobile（默认 8799），Chrome 已开 CDP（默认 9254）。
import fs from "node:fs/promises";
import path from "node:path";

const ROOT = process.cwd();
const OUT = path.join(ROOT, "docs/validation/evidence/2026-12-18-round19-inventory-viewport");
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
const COMP = `cc.director.getScene()?.children?.[0]?.components?.find((c) => c.saveData)`;

async function setupInventory() {
  await evaluate(`(() => {
    const api = ${API};
    const save = api.getSaveData();
    save.introSeen = true;
    save.pendingSettlement = null;
    save.coins = 500;
    save.fragments = 19;
    save.unlockedToolIds = ["gold-chisel","bronze-mirror","bellows","charcoal-tongs","split-hammer","fire-hood","long-lamp","core-pick"];
    save.unlockedSetIds = [];
    save.bonds = [];
    save.selectedSkin = "default";
    save.paddleLook = "default";
    save.settings.reducedEffects = false;
    save.itemEffectsEnabled = true;
    save.inventory = {
      "ball-clean-stone": { itemId: "ball-clean-stone", rarity: "normal", count: 1 },
      "paddle-old-wood": { itemId: "paddle-old-wood", rarity: "normal", count: 1 },
      "ball-warm-copper": { itemId: "ball-warm-copper", rarity: "fine", count: 1 },
      "paddle-ember-pattern": { itemId: "paddle-ember-pattern", rarity: "fine", count: 1 },
      "ball-liquid-gold": { itemId: "ball-liquid-gold", rarity: "rare", count: 1 },
      "paddle-hear-fire": { itemId: "paddle-hear-fire", rarity: "rare", count: 1 },
      "ball-starfire": { itemId: "ball-starfire", rarity: "epic", count: 1 },
      "paddle-iron": { itemId: "paddle-iron", rarity: "epic", count: 0 },
      "ball-echo": { itemId: "ball-echo", rarity: "epic", count: 2 },
      "paddle-prism": { itemId: "paddle-prism", rarity: "epic", count: 0 },
      "paddle-heart": { itemId: "paddle-heart", rarity: "mythic", count: 1 },
    };
    save.equipment = { ballItemId: "ball-echo", paddleItemId: null };
    save.tutorialHintsSeen = ["drag","core","card","heavy","eye","rebound","drop"];
    save.sceneProgress.currentSceneId = "ferry-crossing";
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
  await delay(300);
  await evaluate(`${API}.openSceneInventory("ferry-crossing"); true`);
  await waitFor(API + ".getScreen() === 'SceneInventory'");
  await delay(450);
}
async function scrollProbe() {
  return evaluate(`(() => {
    const comp = ${COMP};
    const scroll = comp?.grayboxView?.cardScroll;
    if (!scroll) return null;
    return {
      viewportHeight: scroll.viewportHeight,
      contentHeight: scroll.contentHeight,
      maxOffset: scroll.maxOffset,
      offset: scroll.offset,
      viewportHalf: scroll.viewportHalf,
    };
  })()`);
}
async function dragUp(fromY, toY, steps = 14) {
  await send("Input.dispatchMouseEvent", { type: "mousePressed", x: 195, y: fromY, button: "left", clickCount: 1, buttons: 1 });
  for (let i = 1; i <= steps; i++) {
    const y = fromY + ((toY - fromY) * i) / steps;
    await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: 195, y, button: "left", buttons: 1 });
    await delay(18);
  }
  await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: 195, y: toY, button: "left", clickCount: 1, buttons: 0 });
  await delay(450);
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

// 1. 高屏（390×844）：初始画面应露出第 6 行并露出第 7 行顶部；可继续下滑到底。
await setupInventory();
const tallBefore = await scrollProbe();
await shot("01-inventory-tall-initial.png");
await dragUp(610, 410);
const tallAfter = await scrollProbe();
await shot("02-inventory-tall-scrolled.png");
note("tallScreen", { before: tallBefore, after: tallAfter });

// 2. 普通 9:16 屏（360×640 @2x）：验证同样能露出下一行一截。
await send("Emulation.setDeviceMetricsOverride", { width: 360, height: 640, screenWidth: 360, screenHeight: 640, deviceScaleFactor: 2, mobile: true });
await send("Page.navigate", { url: PREVIEW_URL });
await waitFor("typeof " + API + " !== 'undefined'");
await waitFor(API + ".getScreen() === 'Intro'");
await delay(400);
await setupInventory();
const shortBefore = await scrollProbe();
await shot("03-inventory-9x16-initial.png");
note("shortScreen", { before: shortBefore });

const result = { generatedAt: new Date().toISOString(), shots, records, consoleErrors, exceptions };
await fs.writeFile(path.join(OUT, "probe.json"), JSON.stringify(result, null, 2) + "\n");
console.log(JSON.stringify({ shots: Object.keys(shots).length, records, consoleErrors: consoleErrors.length, exceptions: exceptions.length }, null, 2));
if (consoleErrors.length || exceptions.length) process.exitCode = 1;
ws.close();
