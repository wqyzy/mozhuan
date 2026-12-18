// 2026-12-18 第十三轮体验修改取证：
// 标题墨迹大字、场景页单行四按钮与重玩字号、图鉴全品级彩铅马卡龙配色、宝箱阈值 250/350/450。
// 前置：静态服务指向 game/build/web-mobile（默认 8799），Chrome 已开 CDP（默认 9254）。
import fs from "node:fs/promises";
import path from "node:path";

const ROOT = process.cwd();
const OUT = path.join(ROOT, "docs/validation/evidence/2026-12-18-round13-experience");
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
    save.inventory = {};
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

// 1. 首页标题：墨迹大字「铁匠打砖块」+ 下方小字「炉火不熄」火花背景
await setupSave();
await delay(350);
const titleProbe = await evaluate(`(() => {
  const view = ${VIEW};
  const sprite = view?.assets?.getSprite?.("v05.ui.title.ink");
  const flame = view?.introFlameTitle;
  const labels = [];
  const walk = (node) => { const l = node.getComponent?.("cc.Label"); if (l?.string && node.activeInHierarchy) labels.push(l.string); (node.children ?? []).forEach(walk); };
  walk(view?.uiRoot ?? cc.director.getScene());
  return {
    inkSpriteLoaded: Boolean(sprite),
    inkSize: sprite?.originalSize ? [sprite.originalSize.width, sprite.originalSize.height] : null,
    flameTitle: Boolean(flame),
    flameScale: flame ? Math.round(flame.node.scaleX * 100) / 100 : null,
    texts: labels,
  };
})()`);
note("titleScreen", titleProbe);
await shot("01-home-ink-title.png");

// 2. 场景页：底部单行四按钮（炉具/宝箱/图鉴/设置），重玩场景字号 24
await tapButton("开始营业");
await waitFor(API + ".getScreen() === 'SceneHub'");
await delay(500);
const hubProbe = await evaluate(`(() => {
  const view = ${VIEW};
  const wanted = ["炉具", "宝箱", "图鉴", "设置", "查看场景订单", "重玩场景"];
  const buttons = [];
  for (const b of view?.buttons?.values?.() ?? []) {
    if (!b.node?.activeInHierarchy) continue;
    const label = b.label?.string ?? "";
    if (!wanted.includes(label)) continue;
    buttons.push({ label, x: Math.round(b.node.position.x), y: Math.round(b.node.position.y), w: b.width, h: b.height, fontSize: b.label?.fontSize ?? null });
  }
  return { buttons: buttons.sort((a, b) => a.x - b.x), texts: [] };
})()`);
note("sceneHubButtons", hubProbe);
await shot("02-scene-hub-single-row.png");

// 3. 场景订单页：宝箱阈值 250/350/450
await tapButton("查看场景订单");
await waitFor(API + ".getScreen() === 'SceneOrders'");
await delay(500);
const ordersTexts = await viewTexts();
note("sceneOrdersTexts", ordersTexts.filter((text) => text.includes("分解锁") || text.includes("宝箱") || text.includes("场景总分")));
await shot("03-scene-orders-chests.png");

// 4. 图鉴：普通到神话全部有彩铅马卡龙配色底
const allRarityCodex = {
  "manual-light-hook": { clears: 1, fails: 0, rarities: { normal: { clears: 1, fails: 0 } }, highestRarity: "normal" },
  "light-rack": { clears: 1, fails: 0, rarities: { fine: { clears: 1, fails: 0 } }, highestRarity: "fine" },
  "shade-holder": { clears: 1, fails: 0, rarities: { rare: { clears: 1, fails: 0 } }, highestRarity: "rare" },
  "carry-lantern-ring": { clears: 1, fails: 0, rarities: { epic: { clears: 1, fails: 0 } }, highestRarity: "epic" },
  "carousel-lamp-rack": { clears: 1, fails: 0, rarities: { mythic: { clears: 1, fails: 0 } }, highestRarity: "mythic" },
  "plowshare": { clears: 1, fails: 0, rarities: { fine: { clears: 1, fails: 0 } }, highestRarity: "fine" },
};
await setupSave({ codex: allRarityCodex });
await evaluate(API + ".showCodex(); true");
await waitFor(API + ".getScreen() === 'Codex'");
await delay(650);
const codexProbe = await evaluate(`(() => {
  const view = ${VIEW};
  const glows = [];
  const walk = (node) => {
    if (node.name?.startsWith?.("CodexRarityGlow:")) glows.push(node.name + ":" + node.activeInHierarchy);
    (node.children ?? []).forEach(walk);
  };
  walk(view?.uiRoot ?? cc.director.getScene());
  return { glowCount: glows.length, glowKinds: Array.from(new Set(glows.map((g) => g.split(":").slice(0, 3).join(":")))) };
})()`);
note("codexGlow", codexProbe);
await shot("04-codex-macaron-all-rarity.png");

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
