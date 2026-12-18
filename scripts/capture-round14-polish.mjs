// 2026-12-18 第十四轮调整取证：
// 首页 V3 墨迹大字 + 小字火花；场景页按钮下移；图鉴普通到神话逐级光效与神话金色；订单页「炉具/宝箱」按钮；宝箱概率文案。
// 前置：静态服务指向 game/build/web-mobile（默认 8799），Chrome 已开 CDP（默认 9254）。
import fs from "node:fs/promises";
import path from "node:path";

const ROOT = process.cwd();
const OUT = path.join(ROOT, "docs/validation/evidence/2026-12-18-round14-polish");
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
const VIEW = `cc.director.getScene()?.children?.[0]?.components?.find((c) => c.saveData)?.grayboxView`;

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
    save.itemEffectsEnabled = true;
    save.inventory = ${JSON.stringify(overrides.inventory ?? {})};
    save.equipment = { ballItemId: null, paddleItemId: null };
    save.sceneProgress.currentSceneId = "lantern-street";
    save.sceneProgress.unlockedSceneIds = ["lantern-street","ancient-temple","farmstead","embroidery-workshop","ferry-crossing"];
    save.sceneProgress.completedOrderIds = [];
    save.sceneProgress.completed = false;
    save.sceneProgress.orders = {};
    save.sceneProgress.orderRarities = {};
    save.chestClaims = {};
    save.codex = ${JSON.stringify(overrides.codex ?? {})};
    save.seenArtifactIds = Object.keys(save.codex);
    api.loadSaveDataForAutomation(save);
    return true;
  })()`);
  await waitFor(API + ".getScreen() === 'Home'");
  await delay(450);
}
async function tapButton(label) {
  const box = await evaluate(`(() => {
    const view = ${VIEW};
    const button = Array.from(view?.buttons?.values?.() ?? []).find((b) => b.node?.activeInHierarchy && b.label?.string === ${JSON.stringify(label)});
    if (!button) return null;
    const r = document.querySelector("canvas").getBoundingClientRect();
    const scale = r.width / 720;
    return { x: r.x + (button.node.position.x + 360) * scale, y: r.y + (r.height - 1280 * scale) / 2 + (640 - button.node.position.y) * scale };
  })()`);
  if (!box) throw new Error("button not found: " + label);
  await send("Input.dispatchMouseEvent", { type: "mousePressed", x: box.x, y: box.y, button: "left", clickCount: 1 });
  await delay(80);
  await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: box.x, y: box.y, button: "left", clickCount: 1 });
  await delay(480);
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

// 1. 首页：V3 中轴拱卫标题 + 小字炉火不熄火花
await setupSave();
await delay(350);
const titleProbe = await evaluate(`(() => {
  const view = ${VIEW};
  const sprite = view?.assets?.getSprite?.("v05.ui.title.ink");
  return { inkLoaded: Boolean(sprite), flameTitle: Boolean(view?.introFlameTitle) };
})()`);
note("homeTitle", titleProbe);
await shot("01-home-v3-title.png");

// 2. 场景页：牌匾仍为炉火不熄；按钮下移
await tapButton("开始营业");
await waitFor(API + ".getScreen() === 'SceneHub'");
await delay(500);
const hubProbe = await evaluate(`(() => {
  const view = ${VIEW};
  const wanted = ["炉具", "宝箱", "图鉴", "设置", "查看场景订单"];
  const buttons = [];
  for (const b of view?.buttons?.values?.() ?? []) {
    if (!b.node?.activeInHierarchy) continue;
    const label = b.label?.string ?? "";
    if (wanted.includes(label)) buttons.push({ label, x: Math.round(b.node.position.x), y: Math.round(b.node.position.y), w: b.width, h: b.height, fontSize: b.label?.fontSize ?? null });
  }
  const labels = [];
  const walk = (node) => { const l = node.getComponent?.("cc.Label"); if (l?.string && node.activeInHierarchy) labels.push(l.string); (node.children ?? []).forEach(walk); };
  walk(view?.uiRoot ?? cc.director.getScene());
  return { buttons: buttons.sort((a, b) => a.x - b.x), hubTitle: labels.find((t) => t === "炉火不熄" || t === "铁匠打砖块") ?? null };
})()`);
note("sceneHub", hubProbe);
await shot("02-scene-hub-buttons-lower.png");

// 3. 订单页：炉具 / 宝箱 两按钮 + 新宝箱阈值
await tapButton("查看场景订单");
await waitFor(API + ".getScreen() === 'SceneOrders'");
await delay(500);
const actionProbe = await evaluate(`(() => {
  const view = ${VIEW};
  const buttons = [];
  for (const b of view?.buttons?.values?.() ?? []) {
    if (!b.node?.activeInHierarchy) continue;
    if (["炉具", "宝箱"].includes(b.label?.string)) {
      const labelNode = b.label.node;
      buttons.push({ label: b.label.string, x: Math.round(b.node.position.x), y: Math.round(b.node.position.y), w: b.width, h: b.height, fontSize: b.label.fontSize, labelOffsetX: Math.round(labelNode.position.x), labelWidth: Math.round(b.label.node.getComponent("cc.UITransform")?.contentSize?.width ?? 0) });
    }
  }
  return buttons.sort((a, b) => a.x - b.x);
})()`);
note("sceneOrdersButtons", actionProbe);
note("sceneOrdersTexts", (await viewTexts()).filter((t) => t.includes("分解锁") || t === "炉具" || t === "宝箱"));
await shot("03-scene-orders-renamed-buttons.png");

// 4. 图鉴：五档逐级光效，神话金色更浓
const allRarityCodex = {
  "manual-light-hook": { clears: 1, fails: 0, rarities: { normal: { clears: 1, fails: 0 } }, highestRarity: "normal" },
  "light-rack": { clears: 1, fails: 0, rarities: { fine: { clears: 1, fails: 0 } }, highestRarity: "fine" },
  "shade-holder": { clears: 1, fails: 0, rarities: { rare: { clears: 1, fails: 0 } }, highestRarity: "rare" },
  "carry-lantern-ring": { clears: 1, fails: 0, rarities: { epic: { clears: 1, fails: 0 } }, highestRarity: "epic" },
  "carousel-lamp-rack": { clears: 1, fails: 0, rarities: { mythic: { clears: 1, fails: 0 } }, highestRarity: "mythic" },
  "plowshare": { clears: 1, fails: 0, rarities: { mythic: { clears: 1, fails: 0 } }, highestRarity: "mythic" },
};
await setupSave({ codex: allRarityCodex });
await evaluate(API + ".showCodex(); true");
await waitFor(API + ".getScreen() === 'Codex'");
await delay(700);
const codexProbe = await evaluate(`(() => {
  const view = ${VIEW};
  const glows = [];
  const walk = (node) => {
    if (node.name?.startsWith?.("CodexRarityGlow:")) glows.push(node.name);
    (node.children ?? []).forEach(walk);
  };
  walk(view?.uiRoot ?? cc.director.getScene());
  const hasRays = typeof ${VIEW}?.drawCodexRarityCellBackground === "function";
  return { glowCount: glows.length, kinds: Array.from(new Set(glows.map((g) => g.split(":").slice(1, 3).join(":")))).sort(), hasDraw: hasRays };
})()`);
note("codexGlows", codexProbe);
await shot("04-codex-tiered-mythic-gold.png");

// 5. 宝箱页概率文案
await setupSave({ inventory: {} });
await evaluate(`${API}.openSceneOrders("lantern-street"); true`);
await waitFor(API + ".getScreen() === 'SceneOrders'");
await delay(300);
await evaluate(`${API}.openSceneInventory("lantern-street"); true`);
await waitFor(API + ".getScreen() === 'SceneInventory'");
await delay(500);
note("inventoryTexts", (await viewTexts()).filter((t) => t.includes("概率") || t.includes("保底")));
await shot("05-inventory-chest-odds.png");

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
