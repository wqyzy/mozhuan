// 2026-12-19 正式版（无测试解锁入口）设置页实跑验证：
// 前置：静态服务指向 game/build/web-mobile（PREVIEW_URL 默认 8793），Chrome 已开 CDP（CDP_PORT 默认 9339）。
import fs from "node:fs/promises";
import path from "node:path";

const ROOT = process.cwd();
const OUT = path.join(ROOT, "docs/validation/evidence/2026-12-19-release-no-test");
await fs.mkdir(OUT, { recursive: true });
const CDP_PORT = process.env.CDP_PORT ?? "9339";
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
    return { x: r.x + (${worldX} + 360) * scale, y: r.y + (r.height - 1280 * scale) / 2 + (640 - ${worldY}) * scale };
  })()`);
}
async function clickAt(point) {
  await send("Input.dispatchMouseEvent", { type: "mousePressed", x: point.x, y: point.y, button: "left", buttons: 1, clickCount: 1 });
  await delay(70);
  await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: point.x, y: point.y, button: "left", buttons: 0, clickCount: 1 });
  await delay(560);
}
async function buttonPoint(labelPrefix) {
  const box = await evaluate(`(() => {
    const view = ${VIEW};
    const button = Array.from(view?.buttons?.values?.() ?? []).find((b) => b.node?.activeInHierarchy && (b.label?.string ?? "").startsWith(${JSON.stringify(labelPrefix)}));
    if (!button) return null;
    return { x: button.node.position.x, y: button.node.position.y, label: button.label.string, width: button.width, height: button.height };
  })()`);
  if (!box) throw new Error("button not found: " + labelPrefix);
  return { ...box, css: await worldToCss(box.x, box.y) };
}
const screenProbe = () => evaluate(`(() => {
  const view = ${VIEW};
  const buttons = Array.from(view?.buttons?.values?.() ?? []).filter((b) => b.node?.activeInHierarchy).map((b) => ({ label: (b.label?.string ?? "").trim(), x: Math.round(b.node.position.x), y: Math.round(b.node.position.y), w: b.width, h: b.height })).filter((b) => b.label.length > 0);
  const labels = [];
  const walk = (node) => {
    if (!node?.activeInHierarchy) return;
    const label = node.getComponent?.("cc.Label");
    if (label?.string) labels.push(label.string);
    (node.children ?? []).forEach(walk);
  };
  walk(cc.director.getScene());
  return { screen: ${COMP}?.screen ?? null, buttons, labels };
})()`);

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

await evaluate(`(() => {
  const api = ${API};
  const save = api.getSaveData();
  save.introSeen = true;
  save.pendingSettlement = null;
  save.coins = 120;
  save.settings.reducedEffects = false;
  api.loadSaveDataForAutomation(save);
  return true;
})()`);
await waitFor(API + ".getScreen() === 'Home'");
await delay(260);
await evaluate(`${API}.openSceneHub(); true`);
await waitFor(API + ".getScreen() === 'SceneHub'");
await delay(320);
await clickAt((await buttonPoint("设置")).css);
await waitFor(API + ".getScreen() === 'Settings'");
await delay(460);
const settingsProbe = await screenProbe();
await shot("01-settings-release.png");
const hasTestButton = settingsProbe.buttons.some((b) => b.label.includes("测试") || b.label.includes("解锁全部内容")) || settingsProbe.labels.some((t) => t.includes("测试：解锁全部内容"));
await clickAt((await buttonPoint("返回")).css);
await waitFor(API + ".getScreen() === 'SceneHub'");
await delay(420);
const afterBack = await screenProbe();
await shot("02-scenehub-after-back.png");
const result = {
  generatedAt: new Date().toISOString(),
  viewport: { cssWidth: 390, cssHeight: 844, deviceScaleFactor: 2 },
  shots,
  settingsProbe,
  hasTestButton,
  settingsButtons: settingsProbe.buttons.map((b) => b.label + "@" + b.y),
  afterBackScreen: afterBack.screen,
  consoleErrors,
  exceptions,
  pass: !hasTestButton && afterBack.screen === "SceneHub" && consoleErrors.length === 0 && exceptions.length === 0,
};
await fs.writeFile(path.join(OUT, "probe.json"), JSON.stringify(result, null, 2) + "\n");
console.log(JSON.stringify({ shots: Object.keys(shots).length, settingsButtons: result.settingsButtons, hasTestButton: result.hasTestButton, afterBackScreen: result.afterBackScreen, consoleErrors: consoleErrors.length, exceptions: exceptions.length, pass: result.pass }, null, 2));
if (!result.pass) process.exitCode = 1;
ws.close();
