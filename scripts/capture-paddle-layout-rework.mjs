// 2026-12-16 挡板重做与界面排版修复取证：
// 铺子 8 件炉具、选炉具 3×3 格子与得失说明、图鉴套装奖励、战斗挡板（默认/皮肤/护盾/白热火焰）、失败结算。
// 前置：静态服务指向 game/build/web-mobile（默认 8795），Chrome 已开 CDP（默认 9250）。
import fs from "node:fs/promises";
import path from "node:path";

const ROOT = process.cwd();
const OUT = path.join(ROOT, "docs/validation/evidence/2026-12-16-paddle-layout-rework");
await fs.mkdir(OUT, { recursive: true });
const CDP_PORT = process.env.CDP_PORT ?? "9250";
const PREVIEW_URL = process.env.PREVIEW_URL ?? "http://127.0.0.1:8795/index.html";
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
async function setupSave(overrides = {}) {
  await evaluate(`(() => {
    const api = ${API};
    const save = api.getSaveData();
    save.introSeen = true;
    save.pendingSettlement = null;
    save.coins = 1822;
    save.unlockedToolIds = ["gold-chisel","bronze-mirror","bellows","charcoal-tongs","split-hammer","fire-hood","long-lamp","core-pick"];
    save.unlockedSetIds = ["shangyuan-lamps","liujin","buxi"];
    save.selectedSkin = ${JSON.stringify(overrides.selectedSkin ?? "default")};
    save.equipment = { ballItemId: null, paddleItemId: null, itemEffectsEnabled: true };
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
async function triggerOverdrive() {
  return evaluate(`(() => {
    const api = ${API};
    const comp = cc.director.getScene()?.children?.[0]?.components?.find((c) => c.saveData);
    const sim = comp?.simulation;
    if (!sim) return false;
    sim.heat = 100;
    sim.addHeat(0);
    api.simulate(0.08, true, false, true);
    return Boolean(api.getState()?.overdriveActive);
  })()`);
}
async function paddleProbe() {
  return evaluate(`(() => {
    const view = cc.director.getScene()?.children?.[0]?.components?.find((c) => c.saveData)?.grayboxView;
    const state = ${API}.getRenderState();
    const sprite = view?.paddleSprite;
    const node = sprite?.node;
    const size = node?.getComponent?.("cc.UITransform")?.contentSize;
    return state ? { paddleX: state.paddleX, paddleWidth: state.paddleWidth, spriteWidth: size?.width, spriteHeight: size?.height, angle: node?.angle ?? 0, barVisibleWidth: size ? size.width * 200 / 256 : null, barVisibleHeight: size ? size.height * 30 / 128 : null } : null;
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

await setupSave();

// 1. 铺子 8 件炉具
await evaluate(API + ".enterShop(); true");
await waitFor(API + ".getScreen() === 'Shop'");
await delay(700);
await shot("01-shop-8-tools.png");

// 2. 选炉具 3×3 格与得失说明
await evaluate(API + '.openSceneOrders("lantern-street"); true');
await waitFor(API + ".getScreen() === 'SceneOrders'");
await evaluate(API + '.selectSceneOrder("scene-lantern-street-1-light-hook"); true');
await waitFor(API + ".getScreen() === 'OrderIntro'");
await evaluate(API + ".confirmOrder(); true");
await waitFor(API + ".getScreen() === 'ToolSelect'");
await delay(600);
await shot("02-tool-select-default.png");
const toolSelectLabels = await evaluate(`(() => {
  const texts = [];
  const walk = (node) => { const l = node.getComponent?.("cc.Label"); if (l?.string && node.activeInHierarchy) texts.push(l.string); (node.children ?? []).forEach(walk); };
  walk(cc.director.getScene());
  return texts;
})()`);
note("toolSelectLabels", toolSelectLabels);
await evaluate(API + '.selectTool("split-hammer"); true');
await delay(450);
await shot("03-tool-select-split-hammer.png");
await evaluate(API + '.selectTool("core-pick"); true');
await delay(450);
await shot("04-tool-select-core-pick.png");

// 3. 图鉴套装奖励
await evaluate(API + ".showCodex(); true");
await waitFor(API + ".getScreen() === 'Codex'");
await delay(600);
await shot("05-codex-wares.png");
await tapButton("套装奖励");
await delay(600);
await shot("06-codex-sets.png");

// 4. 战斗：默认挡板 + 护盾 + 白热火焰
await evaluate(API + '.startOrder("scene-lantern-street-1-light-hook", "bellows"); true');
await waitFor(API + ".getScreen() === 'Round'");
await delay(1000);
await shot("07-battle-default-paddle.png");
note("paddleDefault", await paddleProbe());
await evaluate(API + '.applyDrop("shield"); true');
await delay(500);
await shot("08-battle-shield-status.png");
note("paddleShield", await paddleProbe());
const overdriveDefault = await triggerOverdrive();
note("overdriveDefault", overdriveDefault);
await delay(450);
await shot("09-battle-default-overdrive.png");
note("paddleOverdrive", await paddleProbe());

// 5. 皮肤挡板（余火纹 / 流金 / 不熄炉心）
for (const [skinId, slug, file] of [["undying-heart", "heart", "10-battle-skin-heart.png"], ["liquid-gold", "gold", "11-battle-skin-gold.png"], ["ember-pattern", "ember", "12-battle-skin-ember.png"]]) {
  await evaluate(`(() => { ${API}.selectSkin(${JSON.stringify(skinId)}); return true; })()`);
  await delay(250);
  await evaluate(API + '.startOrder("scene-lantern-street-1-light-hook", null); true');
  await waitFor(API + ".getScreen() === 'Round'");
  await delay(950);
  await shot(file);
  if (slug === "heart") {
    note("paddleSkinHeart", await paddleProbe());
    note("overdriveSkinHeart", await triggerOverdrive());
    await delay(450);
    await shot("13-battle-skin-heart-overdrive.png");
  }
}

// 6. 失败结算页排版
await setupSave();
await evaluate(API + '.startOrder("scene-lantern-street-1-light-hook", null); true');
await waitFor(API + ".getScreen() === 'Round'");
let settled = false;
for (let i = 0; i < 80 && !settled; i++) {
  settled = (await screen()) === "Settlement";
  if (settled) break;
  await evaluate(API + ".simulate(2.0, false, true, true); true");
  await delay(40);
}
note("failSettlementReached", settled);
if (settled) {
  await delay(500);
  await shot("14-settlement-fail.png");
  note("settlementTexts", await evaluate(`(() => {
    const texts = [];
    const walk = (node) => { const l = node.getComponent?.("cc.Label"); if (l?.string && node.activeInHierarchy) texts.push(l.string); (node.children ?? []).forEach(walk); };
    walk(cc.director.getScene());
    return texts;
  })()`));
}

const final = { generatedAt: new Date().toISOString(), viewport: { cssWidth: 390, cssHeight: 844, devicePixelRatio: 2 }, shots, records, consoleErrors, exceptions };
await fs.writeFile(path.join(OUT, "runtime-evidence.json"), JSON.stringify(final, null, 2) + "\n");
console.log(JSON.stringify({ shots: Object.keys(shots).length, records, consoleErrors: consoleErrors.length, exceptions: exceptions.length }, null, 2));
if (consoleErrors.length || exceptions.length) process.exitCode = 1;
ws.close();
