// 验证抖音必接侧边栏入口：仅在宿主支持时出现在设置页，触摸后调用平台侧边栏端口。
// 前提：http.server 8765 指向 game/build/web-mobile，Chrome 9222 可调试。
import fs from "node:fs/promises";
import path from "node:path";

const ROOT = process.cwd();
const OUT = path.join(ROOT, "docs/validation/evidence/2026-12-16-publish-alignment-fixes");
await fs.mkdir(path.join(OUT, "logs"), { recursive: true });
const target = (await fetch("http://127.0.0.1:9222/json/list").then((response) => response.json())).find((item) => item.type === "page");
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
    if (message.error) entry.reject(new Error(JSON.stringify(message.error))); else entry.resolve(message.result);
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
    await delay(100);
  }
  throw new Error("timeout " + expression);
}
const hasLabel = (label) => `(() => { let found = false; const walk = (node) => { if (!node) return; if (node.getComponent?.("cc.Label")?.string === ${JSON.stringify(label)}) found = true; for (const child of node.children ?? []) walk(child); }; walk(cc.director.getScene()); return found; })()`;
const results = [];
function check(name, actual, expected) {
  const pass = JSON.stringify(actual) === JSON.stringify(expected);
  results.push({ name, pass, actual, expected });
  if (!pass) throw new Error("check failed: " + name + " actual=" + JSON.stringify(actual) + " expected=" + JSON.stringify(expected));
}

await send("Page.enable");
await send("Runtime.enable");
await send("Network.enable");
await send("Network.setCacheDisabled", { cacheDisabled: true });
await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, screenWidth: 390, screenHeight: 844, deviceScaleFactor: 2, mobile: true });
await send("Page.navigate", { url: "http://127.0.0.1:8765/index.html" });
await waitFor("typeof globalThis.__furnaceFireAutomation__ !== 'undefined'");
await evaluate("localStorage.clear(); true");
await send("Page.reload", { ignoreCache: true });
await waitFor("typeof globalThis.__furnaceFireAutomation__ !== 'undefined'");
await waitFor(hasLabel("点击继续"), 40000);
consoleErrors.length = 0;
exceptions.length = 0;
await evaluate(`(() => { const api = globalThis.__furnaceFireAutomation__; const save = api.getSaveData(); save.introSeen = true; save.pendingSettlement = null; api.loadSaveDataForAutomation(save); return true; })()`);
await waitFor("globalThis.__furnaceFireAutomation__.getScreen() === 'Home'");
await delay(400);

const setup = `(() => {
  const game = cc.director.getScene().children[0].components.find((component) => component.saveData);
  const view = game.grayboxView;
  window.__sidebarNavigated = 0;
  game.platform.sidebar = { isAvailable: async () => true, isFromSidebar: () => false, navigate: () => { window.__sidebarNavigated += 1; return true; } };
  game.initialized = true; game.screen = "Settings";
  view.showSettings({ sound: true, haptics: true }, () => {}, true, false);
  const hiddenCount = Array.from(view.buttons.values()).filter((button) => button.label.string === "去抖音首页侧边栏").length;
  view.showSettings({ sound: true, haptics: true }, () => {}, true, true);
  const buttons = Array.from(view.buttons.values()).map((button) => ({ label: button.label.string, x: button.node.position.x, y: button.node.position.y, width: button.width, height: button.height, style: button.style, hasIcon: Boolean(button.icon) }));
  game.sidebarAvailable = true;
  return { hiddenCount, buttons };
})()`;
const state = await evaluate(setup);
check("宿主不支持时设置页不显示侧边栏入口", state.hiddenCount, 0);
const sidebarButton = state.buttons.find((button) => button.label === "去抖音首页侧边栏");
check("宿主支持时设置页显示侧边栏入口", Boolean(sidebarButton), true);
const feedback = state.buttons.find((button) => button.label.startsWith("反馈："));
const back = state.buttons.find((button) => button.label === "返回");
check("侧边栏入口为 540×64 紧凑按钮", [sidebarButton.x, sidebarButton.y, sidebarButton.width, sidebarButton.height, sidebarButton.style, sidebarButton.hasIcon], [0, -304, 540, 64, "compact", false]);
check("侧边栏入口与反馈按钮保持 24px 间距", Number(((feedback.y - feedback.height / 2) - (sidebarButton.y + sidebarButton.height / 2)).toFixed(2)), 24);
check("侧边栏入口与返回按钮保持 16px 间距", Number(((sidebarButton.y - sidebarButton.height / 2) - (back.y + back.height / 2)).toFixed(2)), 16);
const screenshot = await send("Page.captureScreenshot", { format: "png", fromSurface: true, captureBeyondViewport: false });
const shotFile = path.join(OUT, "sidebar-entry.png");
await fs.writeFile(shotFile, Buffer.from(screenshot.data, "base64"));
await delay(200);
// 真实触摸设置页中的侧边栏入口（390×844 视口，设计坐标 720×1280 以屏幕中心换算）。
const tapX = 195 + sidebarButton.x * (390 / 720);
const tapY = 422 - sidebarButton.y * (390 / 720);
for (const type of ["touchStart", "touchEnd"]) {
  await send("Input.dispatchTouchEvent", type === "touchStart" ? { type, touchPoints: [{ x: tapX, y: tapY, id: 1, radiusX: 2, radiusY: 2, force: 1 }] } : { type, touchPoints: [] });
  await delay(80);
}
await delay(400);
const navigated = await evaluate("window.__sidebarNavigated");
check("点击设置页侧边栏入口会调用平台侧边栏端口", navigated, 1);
const evidence = { generatedAt: new Date().toISOString(), viewport: { cssWidth: 390, cssHeight: 844, devicePixelRatio: 2 }, results, allPass: results.every((item) => item.pass), state, tap: { x: Number(tapX.toFixed(2)), y: Number(tapY.toFixed(2)), navigated }, screenshot: path.relative(ROOT, shotFile), consoleErrors, exceptions };
await fs.writeFile(path.join(OUT, "sidebar-entry-evidence.json"), JSON.stringify(evidence, null, 2) + "\n");
console.log(JSON.stringify({ allPass: evidence.allPass, checks: results.length, navigated, screenshot: evidence.screenshot, consoleErrors: consoleErrors.length, exceptions: exceptions.length }, null, 2));
if (!evidence.allPass || consoleErrors.length || exceptions.length) process.exitCode = 1;
ws.close();