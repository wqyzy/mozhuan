// 2026-12-16 四处界面改动实跑取证：删侧边栏入口 / 玩法说明搬家 / 标题回主页。
// 先启动指向 game/build/web-mobile 的静态服务与 Chrome CDP，再运行本脚本。
import fs from "node:fs/promises";
import path from "node:path";

const ROOT = process.cwd();
const OUT = path.join(ROOT, process.env.EVIDENCE_DIR ?? "docs/validation/evidence/2026-12-16-homepage-nav-rework");
await fs.mkdir(path.join(OUT, "pages"), { recursive: true });
const CDP_PORT = process.env.CDP_PORT ?? "9341";
const PREVIEW_URL = process.env.PREVIEW_URL ?? "http://127.0.0.1:8801/index.html";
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
async function waitFor(expression, timeoutMs = 30000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (await evaluate(expression)) return;
    await delay(100);
  }
  throw new Error("timeout " + expression);
}
async function shot(name) {
  const result = await send("Page.captureScreenshot", { format: "png", fromSurface: true, captureBeyondViewport: false });
  const file = path.join(OUT, "pages", name);
  await fs.writeFile(file, Buffer.from(result.data, "base64"));
  return path.relative(ROOT, file);
}
const results = [];
function check(name, actual, expected) {
  const pass = JSON.stringify(actual) === JSON.stringify(expected);
  results.push({ name, pass, actual, expected });
  if (!pass) throw new Error("check failed: " + name + " actual=" + JSON.stringify(actual));
}

const PROBE = `(() => {
  const api = globalThis.__furnaceFireAutomation__;
  const scene = cc.director.getScene();
  const game = scene?.children?.[0]?.components?.find((c) => c.saveData);
  const view = game?.grayboxView;
  const buttons = Array.from(view?.buttons?.values?.() ?? []).filter((b) => b.node?.activeInHierarchy).map((b) => ({ label: b.label?.string, x: b.node.position.x, y: b.node.position.y, width: b.width, height: b.height }));
  const allTexts = [];
  let titleHit = null;
  const walk = (node) => {
    if (!node) return;
    const label = node.getComponent?.("cc.Label");
    if (label?.string) allTexts.push(label.string);
    if (node.name === "TitleHomeButton") {
      const ut = node.getComponent("cc.UITransform");
      titleHit = { x: node.position.x, y: node.position.y, width: ut?.contentSize?.width, height: ut?.contentSize?.height };
    }
    for (const child of node.children ?? []) walk(child);
  };
  walk(scene);
  return { screen: api?.getScreen?.(), buttons, allTexts, titleHit };
})()`;
const probe = () => evaluate(PROBE);

await send("Page.enable");
await send("Runtime.enable");
await send("Network.enable");
await send("Network.setCacheDisabled", { cacheDisabled: true });
await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, screenWidth: 390, screenHeight: 844, deviceScaleFactor: 2, mobile: true });
await send("Page.navigate", { url: PREVIEW_URL });
await waitFor("typeof globalThis.__furnaceFireAutomation__ !== 'undefined'");
await evaluate("localStorage.clear(); true");
await send("Page.reload", { ignoreCache: true });
await waitFor("globalThis.__furnaceFireAutomation__?.getScreen?.() === 'Intro'");
consoleErrors.length = 0;
exceptions.length = 0;

async function loadHomeSave() {
  await evaluate(`(() => {
    const api = globalThis.__furnaceFireAutomation__;
    const save = api.getSaveData();
    save.introSeen = true;
    save.pendingSettlement = null;
    save.coins = 1822;
    save.fragments = 66;
    save.sceneProgress.unlockedSceneIds = ["lantern-street", "ancient-temple", "farmstead", "embroidery-workshop", "ferry-crossing"];
    api.loadSaveDataForAutomation(save);
    return true;
  })()`);
  await waitFor("globalThis.__furnaceFireAutomation__?.getScreen?.() === 'Home'");
  await delay(500);
}
const canvasRect = await evaluate("(() => { const c = document.querySelector('canvas'); const r = c.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; })()");
const scale = canvasRect.width / 720;
const w2s = (x, y) => ({ x: canvasRect.x + (x + 360) * scale, y: canvasRect.y + (canvasRect.height - 1280 * scale) / 2 + (640 - y) * scale });
async function tapWorld(x, y) {
  const point = w2s(x, y);
  await send("Input.dispatchMouseEvent", { type: "mousePressed", x: point.x, y: point.y, button: "left", clickCount: 1 });
  await delay(90);
  await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: point.x, y: point.y, button: "left", clickCount: 1 });
  await delay(450);
}

await loadHomeSave();
let state = await probe();
const start = state.buttons.find((button) => button.label === "开始营业");
const guide = state.buttons.find((button) => button.label === "玩法说明");
const homeShot = await shot("01-home.png");
check("主页保留开始营业按钮", Boolean(start), true);
check("主页出现玩法说明按钮", Boolean(guide), true);
check("玩法说明位于开始营业下方", Boolean(guide && start && guide.y < start.y), true);
check("玩法说明与开始营业同宽同高", Boolean(guide && start && guide.width === start.width && guide.height === start.height), true);
check("开始营业与玩法说明为金框大按钮", [start.width, start.height, guide.width, guide.height], [420, 96, 420, 96]);

await tapWorld(guide.x, guide.y);
await waitFor("globalThis.__furnaceFireAutomation__?.getScreen?.() === 'Guide'");
const guideShot = await shot("02-guide.png");
state = await probe();
check("主页玩法说明可进入", state.screen, "Guide");
const gotIt = state.buttons.find((button) => button.label === "知道了");
await tapWorld(gotIt.x, gotIt.y);
await waitFor("globalThis.__furnaceFireAutomation__?.getScreen?.() === 'Home'");
check("玩法说明返回主页", (await probe()).screen, "Home");

await evaluate("globalThis.__furnaceFireAutomation__.openSceneHub(); true");
await waitFor("globalThis.__furnaceFireAutomation__?.getScreen?.() === 'SceneHub'");
await delay(700);
state = await probe();
const hubShot = await shot("03-scene-hub.png");
check("场景大厅不再显示玩法说明", state.buttons.some((button) => button.label === "玩法说明"), false);
check("场景大厅保留炉火不熄标题", state.allTexts.includes("炉火不熄"), true);
const viewOrders = state.buttons.find((button) => button.label === "查看场景订单");
check("查看场景订单恢复居中长条", [viewOrders.x, viewOrders.y, viewOrders.width, viewOrders.height], [0, -314, 540, 96]);
check("标题触摸层存在", Boolean(state.titleHit), true);
await tapWorld(state.titleHit.x, state.titleHit.y);
await waitFor("globalThis.__furnaceFireAutomation__?.getScreen?.() === 'Home'");
check("点击标题回到主页", (await probe()).screen, "Home");

await evaluate("globalThis.__furnaceFireAutomation__.openSceneHub(); true");
await waitFor("globalThis.__furnaceFireAutomation__?.getScreen?.() === 'SceneHub'");
await delay(600);
state = await probe();
const settings = state.buttons.find((button) => button.label === "设置");
await tapWorld(settings.x, settings.y);
await waitFor("globalThis.__furnaceFireAutomation__?.getScreen?.() === 'Settings'");
await delay(400);
state = await probe();
const settingsShot = await shot("04-settings.png");
check("设置页不再显示侧边栏入口", state.allTexts.includes("去抖音首页侧边栏"), false);
check("设置页保留返回按钮", state.buttons.some((button) => button.label === "返回"), true);

const final = { generatedAt: new Date().toISOString(), viewport: { cssWidth: 390, cssHeight: 844, devicePixelRatio: 2 }, results, allPass: results.every((item) => item.pass), shots: { home: homeShot, guide: guideShot, hub: hubShot, settings: settingsShot }, consoleErrors, exceptions };
await fs.writeFile(path.join(OUT, "runtime-evidence.json"), JSON.stringify(final, null, 2) + "\n");
console.log(JSON.stringify({ allPass: final.allPass, checks: results.length, consoleErrors: consoleErrors.length, exceptions: exceptions.length, shots: final.shots }, null, 2));
if (consoleErrors.length || exceptions.length || !final.allPass) process.exitCode = 1;
ws.close();
