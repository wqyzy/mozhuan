// 会议优化方案（WP-01~WP-11）逐屏取证：说明四页签、8 件炉具、选炉具、战斗球尺寸、超载火焰、改炉卡抽奖轮、终结卡片、五项结算、Boss 护盾。
// 前置：静态服务指向 game/build/web-mobile（默认 8793），Chrome 已开 CDP（默认 9240）。
import fs from "node:fs/promises";
import path from "node:path";

const ROOT = process.cwd();
const OUT = path.join(ROOT, "docs/validation/evidence/2026-12-16-meeting-opt");
await fs.mkdir(OUT, { recursive: true });
const CDP_PORT = process.env.CDP_PORT ?? "9240";
const PREVIEW_URL = process.env.PREVIEW_URL ?? "http://127.0.0.1:8793/index.html";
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
  shots[name.replace(/\.png$/, "")] = path.relative(ROOT, file);
  return shots[name];
}
const records = [];
function note(name, value) { records.push({ name, value }); }

const API = "globalThis.__furnaceFireAutomation__";
const screen = () => evaluate(API + ".getScreen()");
async function setupSave() {
  await evaluate(`(() => {
    const api = ${API};
    const save = api.getSaveData();
    save.introSeen = true;
    save.pendingSettlement = null;
    save.coins = 1822;
    save.fragments = 12;
    save.unlockedToolIds = ["gold-chisel","bronze-mirror","bellows","charcoal-tongs","split-hammer","fire-hood","long-lamp","core-pick"];
    save.sceneProgress.currentSceneId = "lantern-street";
    save.sceneProgress.unlockedSceneIds = ["lantern-street","ancient-temple","farmstead","embroidery-workshop","ferry-crossing"];
    save.sceneProgress.completedOrderIds = [];
    save.sceneProgress.completed = false;
    save.sceneProgress.orders = {};
    save.chestClaims = {};
    api.loadSaveDataForAutomation(save);
    return true;
  })()`);
  await waitFor(API + ".getScreen() === 'Home'");
  await delay(500);
}
async function tapButton(label) {
  const box = await evaluate(`(() => {
    const api = ${API};
    const view = cc.director.getScene()?.children?.[0]?.components?.find((c) => c.saveData)?.grayboxView;
    const button = Array.from(view?.buttons?.values?.() ?? []).find((b) => b.node?.activeInHierarchy && b.label?.string === ${JSON.stringify(label)});
    if (!button) return null;
    const r = document.querySelector("canvas").getBoundingClientRect();
    const scale = r.width / 720;
    const x = r.x + (button.node.position.x + 360) * scale;
    const y = r.y + (r.height - 1280 * scale) / 2 + (640 - button.node.position.y) * scale;
    return { x, y };
  })()`);
  if (!box) throw new Error("button not found: " + label);
  await send("Input.dispatchMouseEvent", { type: "mousePressed", x: box.x, y: box.y, button: "left", clickCount: 1 });
  await delay(90);
  await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: box.x, y: box.y, button: "left", clickCount: 1 });
  await delay(450);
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

await setupSave();

// 0. 主页 / 场景大厅 / 订单列表 / 接单说明
await shot("00-home.png");
await evaluate(API + ".openSceneHub(); true");
await waitFor(API + ".getScreen() === 'SceneHub'");
await delay(700);
await shot("00b-scene-hub.png");
await evaluate(API + '.openSceneOrders("lantern-street"); true');
await waitFor(API + ".getScreen() === 'SceneOrders'");
await delay(700);
await shot("00c-scene-orders.png");
await evaluate(API + '.selectSceneOrder("scene-lantern-street-1-light-hook"); true');
await waitFor(API + ".getScreen() === 'OrderIntro'");
await delay(600);
await shot("00d-order-intro.png");
await evaluate(API + ".backToShop(); true");
await waitFor("['Shop','SceneHub','Home'].includes(" + API + ".getScreen())");

// 1. 玩法说明四页签
await evaluate(API + ".showGuide(); true");
await waitFor(API + ".getScreen() === 'Guide'");
await delay(700);
await shot("01-guide-win.png");
for (const [label, file] of [["砖块与落物", "02-guide-bricks.png"], ["连击与得分", "03-guide-score.png"], ["炉具与改炉卡", "04-guide-tools.png"]]) {
  await tapButton(label);
  await delay(600);
  await shot(file);
}
await tapButton("知道了");
await waitFor("['Shop','SceneHub','Home'].includes(" + API + ".getScreen())");
note("guideTabs", 4);

// 2. 铺子 8 件炉具
await evaluate(API + ".enterShop(); true");
await waitFor(API + ".getScreen() === 'Shop'");
await delay(700);
await shot("05-shop-8-tools.png");
const shopRows = await evaluate(`(() => {
  const view = cc.director.getScene()?.children?.[0]?.components?.find((c) => c.saveData)?.grayboxView;
  return Array.from(view?.buttons?.values?.() ?? []).filter((b) => b.node?.activeInHierarchy && b.width === 532).map((b) => ({ y: b.node.position.y }));
})()`);
note("shopToolRows", shopRows.length);

// 3. 选炉具（8 件）
await evaluate(API + '.openSceneOrders("lantern-street"); true');
await waitFor(API + ".getScreen() === 'SceneOrders'");
await evaluate(API + '.selectSceneOrder("scene-lantern-street-1-light-hook"); true');
await waitFor(API + ".getScreen() === 'OrderIntro'");
await evaluate(API + ".confirmOrder(); true");
await waitFor(API + ".getScreen() === 'ToolSelect'");
await delay(700);
await shot("06-tool-select-8.png");

// 4. 战斗：球尺寸与 HUD
await evaluate(API + '.startOrder("scene-lantern-street-1-light-hook", "bellows"); true');
await waitFor(API + ".getScreen() === 'Round'");
await delay(900);
await shot("07-round-ball-size.png");
note("ballRadius", await evaluate("cc.director.getScene()?.children?.[0]?.components?.find((c) => c.saveData)?.simulation?.snapshot?.balls ?? null"));

// 5. 白热超载火焰
let overdrive = false;
for (let i = 0; i < 40 && !overdrive; i++) {
  overdrive = await evaluate(`(() => { const api = ${API}; const s = api.getState(); return Boolean(s?.overdriveActive); })()`);
  if (overdrive) break;
  await evaluate(API + ".simulate(1.5, true, true, true); true");
  await delay(120);
}
note("overdriveReached", overdrive);
if (overdrive) { await delay(200); await shot("08-overdrive-flame.png"); }

// 6. 改炉卡抽奖轮
await setupSave();
await evaluate(API + '.startOrder("scene-lantern-street-1-light-hook", null); true');
await waitFor(API + ".getScreen() === 'Round'");
let roulette = false;
for (let i = 0; i < 60 && !roulette; i++) {
  roulette = await evaluate(`(() => {
    const view = cc.director.getScene()?.children?.[0]?.components?.find((c) => c.saveData)?.grayboxView;
    return view?.mode === "choice";
  })()`);
  if (roulette) break;
  await evaluate(API + ".simulate(1.2, true, false, true); true");
  await delay(60);
}
note("rouletteReached", roulette);
if (roulette) {
  // simulate() advances the view clock too, so the 1.2s spin finishes in one frame under automation.
  // Capture the settled card row instead; the spin itself needs a real-device pass.
  await delay(300);
  await shot("09-choice-cards.png");
  await evaluate(`(() => { const api = ${API}; const s = api.getState(); const cardId = s?.offeredCardIds?.[0]; if (cardId) api.chooseCard(cardId); return true; })()`);
  await delay(300);
}

// 7. 终结卡片 + 五项结算
let settled = false;
for (let i = 0; i < 400 && !settled; i++) {
  settled = (await screen()) === "Settlement";
  if (settled) break;
  await evaluate(API + ".simulate(2.0, true, true, true); true");
  await delay(60);
}
note("settlementReached", settled);
if (settled) {
  await delay(200);
  await shot("10-finale-card.png");
  await delay(3200);
  await shot("11-settlement-five-rows.png");
  note("settlementTexts", await evaluate(`(() => {
    const texts = [];
    const walk = (node) => { const l = node.getComponent?.("cc.Label"); if (l?.string) texts.push(l.string); (node.children ?? []).forEach(walk); };
    walk(cc.director.getScene());
    return texts;
  })()`));
}

// 8. Boss 关护盾
await evaluate(`(() => {
  const api = ${API};
  const save = api.getSaveData();
  save.introSeen = true;
  save.pendingSettlement = null;
  save.coins = 1822;
  save.unlockedToolIds = ["gold-chisel","bronze-mirror","bellows","charcoal-tongs","split-hammer","fire-hood","long-lamp","core-pick"];
  save.sceneProgress.currentSceneId = "ancient-temple";
  save.sceneProgress.unlockedSceneIds = ["lantern-street","ancient-temple","farmstead","embroidery-workshop","ferry-crossing"];
  save.sceneProgress.completedOrderIds = ["scene-ancient-temple-1-bell-clapper","scene-ancient-temple-2-qing-striker","scene-ancient-temple-3-incense-burner","scene-ancient-temple-4-buddhist-lamp-stand"];
  save.sceneProgress.completed = false;
  save.sceneProgress.orders = {};
  save.chestClaims = {};
  api.loadSaveDataForAutomation(save);
  return true;
})()`);
await waitFor(API + ".getScreen() === 'Home'");
await delay(400);
await evaluate(API + '.startOrder("scene-ancient-temple-5-small-bronze-bell", null); true');
await waitFor(API + ".getScreen() === 'Round'");
await delay(1200);
await shot("12-boss-shield.png");

const final = {
  generatedAt: new Date().toISOString(),
  viewport: { cssWidth: 390, cssHeight: 844, devicePixelRatio: 2 },
  shots,
  records,
  consoleErrors,
  exceptions,
};
await fs.writeFile(path.join(OUT, "runtime-evidence.json"), JSON.stringify(final, null, 2) + "\n");
console.log(JSON.stringify({ shots: Object.keys(shots).length, records, consoleErrors: consoleErrors.length, exceptions: exceptions.length }, null, 2));
if (consoleErrors.length || exceptions.length) process.exitCode = 1;
ws.close();
