// 2026-12-19 挡板小三角形火舌与「敬请期待」预告卡清理取证：
// 前置：静态服务指向 game/build/web-mobile（PREVIEW_URL 默认 8799），Chrome 已开 CDP（CDP_PORT 默认 9254）。
import fs from "node:fs/promises";
import path from "node:path";

const ROOT = process.cwd();
const OUT = path.join(ROOT, "docs/validation/evidence/2026-12-19-paddle-teaser-cleanup");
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
const API = "globalThis.__furnaceFireAutomation__";
const COMP = `cc.director.getScene()?.children?.[0]?.components?.find((c) => c.saveData)`;
const VIEW = `${COMP}?.grayboxView`;

async function worldToCss(worldX, worldY) {
  return evaluate(`(() => {
    const r = document.querySelector("canvas").getBoundingClientRect();
    const scale = r.width / 720;
    return {
      x: r.x + (${worldX} + 360) * scale,
      y: r.y + (r.height - 1280 * scale) / 2 + (640 - ${worldY}) * scale,
    };
  })()`);
}
async function clickAt(point) {
  await send("Input.dispatchMouseEvent", { type: "mousePressed", x: point.x, y: point.y, button: "left", buttons: 1, clickCount: 1 });
  await delay(70);
  await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: point.x, y: point.y, button: "left", buttons: 0, clickCount: 1 });
  await delay(560);
}
async function arrowPoint(direction) {
  const position = await evaluate(`(() => { const view = ${VIEW}; const arrow = view.sceneArrowViews.find((a) => a.direction === ${direction}); return { x: arrow.node.position.x, y: arrow.node.position.y }; })()`);
  return worldToCss(position.x, position.y);
}
const hubProbe = () => evaluate(`(() => {
  const view = ${VIEW};
  const texts = [];
  const walk = (node) => {
    if (!node.activeInHierarchy) return;
    const label = node.getComponent?.("cc.Label");
    if (label?.string) texts.push({ text: label.string, font: label.font?.name ?? null, fontSize: label.fontSize, x: Math.round(node.worldPosition.x), y: Math.round(node.worldPosition.y) });
    (node.children ?? []).forEach(walk);
  };
  walk(cc.director.getScene());
  const teaser = view.sceneCards[view.sceneCards.length - 1];
  const teaserChildren = (teaser?.children ?? []).map((n) => n.name);
  return {
    screen: ${COMP}?.screen ?? null,
    focus: view.sceneFocusIndex,
    cardCount: view.sceneCards.length,
    arrowLeft: view.sceneArrowViews.find((a) => a.direction < 0)?.enabled,
    arrowRight: view.sceneArrowViews.find((a) => a.direction > 0)?.enabled,
    primary: view.scenePrimaryLabel?.string ?? null,
    comingSoonTexts: texts.filter((t) => t.text.includes("敬请期待") || t.text.includes("更多场景和玩法")),
    sealTexts: texts.filter((t) => t.text === "炉"),
    teaserChildren,
  };
})()`);
const ORDER_ID = "scene-lantern-street-1-light-hook";
const item = (id, rarity) => ({ [id]: { itemId: id, rarity, count: 1 } });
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

// 1) 场景大厅：从最后一张场景卡点右箭头翻到「敬请期待」预告卡
await setupSave({});
await evaluate(`${API}.openSceneHub(); true`);
await waitFor(API + ".getScreen() === 'SceneHub'");
await delay(560);
const hubSteps = [];
for (let i = 0; i < 5; i++) {
  if (await evaluate(`(() => { const a = ${VIEW}.sceneArrowViews.find((x) => x.direction > 0); return !!(a && a.enabled); })()`)) {
    await clickAt(await arrowPoint(1));
  }
  hubSteps.push((await hubProbe()).focus);
}
await delay(420);
const hubTeaser = await hubProbe();
await shot("01-coming-soon-card.png");

// 2) 战斗：神话 太极乾坤挡板（混沌太极球）
const taiji = { ...item("ball-chaos-taiji", "mythic"), ...item("paddle-taiji-heaven", "mythic") };
await setupSave({ inventory: taiji, equipment: { ballItemId: "ball-chaos-taiji", paddleItemId: "paddle-taiji-heaven" }, paddleLook: "paddle-taiji-heaven" });
await startFirstOrder();
await evaluate(`${API}.simulate(2.4, true, true, true); true`);
const taijiState = await state();
await shot("02-battle-taiji-paddle.png");
await delay(350);
await shot("02b-battle-taiji-paddle-t2.png");

// 3) 战斗：神话 苍龙乾坤挡板（苍龙乾坤球）
const dragon = { ...item("ball-azure-dragon", "mythic"), ...item("paddle-azure-dragon", "mythic") };
await setupSave({ inventory: dragon, equipment: { ballItemId: "ball-azure-dragon", paddleItemId: "paddle-azure-dragon" }, paddleLook: "paddle-azure-dragon" });
await startFirstOrder();
await evaluate(`${API}.simulate(2.4, true, true, true); true`);
const dragonState = await state();
await shot("03-battle-dragon-paddle.png");
await delay(350);
await shot("03b-battle-dragon-paddle-t2.png");

const result = {
  generatedAt: new Date().toISOString(),
  viewport: { cssWidth: 390, cssHeight: 844, deviceScaleFactor: 2 },
  shots,
  hub: { steps: hubSteps, teaser: hubTeaser },
  battles: { taiji: taijiState, dragon: dragonState },
  consoleErrors,
  exceptions,
};
await fs.writeFile(path.join(OUT, "probe.json"), JSON.stringify(result, null, 2) + "\n");
console.log(JSON.stringify({
  shots: Object.keys(shots).length,
  hubSteps,
  hubTeaser,
  battles: { taiji: taijiState, dragon: dragonState },
  consoleErrors: consoleErrors.length,
  exceptions: exceptions.length,
}, null, 2));
if (consoleErrors.length || exceptions.length) process.exitCode = 1;
ws.close();
