import fs from "node:fs/promises";
import path from "node:path";

const ROOT = process.cwd();
const OUT = path.join(ROOT, "docs/validation/evidence/2026-12-14-settings-decor/pages");
await fs.mkdir(OUT, { recursive: true });

const version = await fetch("http://127.0.0.1:9222/json/version").then((response) => response.json());
const target = (await fetch("http://127.0.0.1:9222/json/list").then((response) => response.json())).find((item) => item.type === "page");
if (!target) throw new Error("No Chrome page target");
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve, reject) => {
  ws.addEventListener("open", resolve, { once: true });
  ws.addEventListener("error", reject, { once: true });
});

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
  if (message.method === "Runtime.consoleAPICalled" && message.params.type === "error") {
    consoleErrors.push(message.params.args.map((arg) => arg.value ?? arg.description ?? "").join(" "));
  }
  if (message.method === "Runtime.exceptionThrown") exceptions.push(message.params.exceptionDetails);
});

function send(method, params = {}) {
  const requestId = ++id;
  return new Promise((resolve, reject) => {
    pending.set(requestId, { resolve, reject });
    ws.send(JSON.stringify({ id: requestId, method, params }));
  });
}

async function evaluate(expression) {
  const result = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
  if (result.exceptionDetails) throw new Error(JSON.stringify(result.exceptionDetails));
  return result.result.value;
}

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
async function waitFor(expression) {
  const started = Date.now();
  while (Date.now() - started < 20000) {
    if (await evaluate(expression)) return;
    await delay(100);
  }
  throw new Error("Timed out waiting for " + expression);
}

async function shot(name) {
  const result = await send("Page.captureScreenshot", { format: "png", fromSurface: true, captureBeyondViewport: false });
  const file = path.join(OUT, name);
  await fs.writeFile(file, Buffer.from(result.data, "base64"));
  return file;
}

await send("Page.enable");
await send("Runtime.enable");
await send("Network.enable");
await send("Network.setCacheDisabled", { cacheDisabled: true });
await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
await send("Page.navigate", { url: "http://127.0.0.1:8765/index.html" });
await waitFor("typeof globalThis.__furnaceFireAutomation__ !== 'undefined'");
await evaluate("localStorage.clear(); true");
await send("Page.reload", { ignoreCache: true });
await waitFor("typeof globalThis.__furnaceFireAutomation__ !== 'undefined'");
await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, screenWidth: 390, screenHeight: 844, deviceScaleFactor: 2, mobile: true });
await delay(1600);
consoleErrors.length = 0;
exceptions.length = 0;
await evaluate("globalThis.__furnaceFireAutomation__.skipIntro(); true");
await waitFor("globalThis.__furnaceFireAutomation__.getScreen() === 'SceneHub'");
await delay(500);
const rollbackImage = await shot("p02-rollback.png");

const rect = await evaluate("(() => { const r = document.querySelector('canvas').getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; })()");
const scale = rect.width / 720;
const x = rect.x + 603 * scale;
const y = rect.y + (rect.height - 1280 * scale) / 2 + 1162 * scale;
await send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", clickCount: 1 });
await delay(120);
await send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", clickCount: 1 });
await waitFor("globalThis.__furnaceFireAutomation__.getScreen() === 'Settings'");
await delay(600);
const settingsImage = await shot("p04-after.png");
const metrics = await evaluate(`(() => {
  const names = [];
  const labels = [];
  const walk = (node) => {
    if (!node) return;
    if (node.name) names.push(node.name);
    const label = node.getComponent?.('cc.Label');
    if (label?.string) labels.push(label.string);
    for (const child of node.children ?? []) walk(child);
  };
  walk(cc.director.getScene());
  return {
    screen: globalThis.__furnaceFireAutomation__.getScreen(),
    hasTitleStamp: names.includes('asset:v05.ui.title.stamp'),
    hasNoticeWarning: names.includes('asset:v05.ui.notice.warning'),
    hasSavedLabel: labels.includes('设置已自动保存'),
    hasSettingsIcon: names.includes('asset:v05.ui.icon.settings'),
  };
})()`);

const evidence = {
  runtimeContext: {
    projectPath: path.join(ROOT, "game/build/web-mobile"),
    projectType: "web-mobile",
    browser: version.Browser,
    viewport: { width: 390, height: 844, deviceScaleFactor: 2 },
  },
  actions: [
    { name: "rollback-home", image: path.relative(ROOT, rollbackImage) },
    { name: "settings", image: path.relative(ROOT, settingsImage), metrics },
  ],
  consoleErrors,
  exceptions,
};
await fs.writeFile(path.join(OUT, "evidence.json"), JSON.stringify(evidence, null, 2));
const ok = exceptions.length === 0 && !metrics.hasTitleStamp && !metrics.hasNoticeWarning && metrics.hasSavedLabel && metrics.hasSettingsIcon;
console.log(JSON.stringify({ ok, metrics, consoleErrors: consoleErrors.length, exceptions: exceptions.length }, null, 2));
ws.close();
if (!ok) process.exitCode = 1;
