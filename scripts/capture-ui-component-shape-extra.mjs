import fs from "node:fs/promises";
import path from "node:path";

const ROOT = process.cwd();
const mode = process.argv[2] ?? "before";
if (!["before", "after"].includes(mode)) throw new Error("mode must be before or after");
const OUT = path.join(ROOT, "docs/validation/evidence/2026-12-14-ui-component-shape/pages");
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

async function canvasRect() {
  return evaluate("(() => { const rect = document.querySelector('canvas').getBoundingClientRect(); return { x: rect.x, y: rect.y, width: rect.width, height: rect.height }; })()");
}

async function point(designX, designY) {
  const rect = await canvasRect();
  const scale = rect.width / 720;
  return {
    x: rect.x + designX * scale,
    y: rect.y + (rect.height - 1280 * scale) / 2 + designY * scale,
  };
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

const primary = await point(360, 954);
await send("Input.dispatchMouseEvent", { type: "mousePressed", x: primary.x, y: primary.y, button: "left", clickCount: 1 });
await delay(180);
const pressedState = await evaluate("globalThis.__furnaceFireAutomation__.getScreen()");
const pressedImage = await shot(`p02-${mode}-primary-pressed.png`);
await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: primary.x, y: primary.y, button: "left", clickCount: 1 });
await waitFor("globalThis.__furnaceFireAutomation__.getScreen() === 'SceneOrders'");
const primaryClickPass = await evaluate("globalThis.__furnaceFireAutomation__.getScreen() === 'SceneOrders'");
await evaluate("globalThis.__furnaceFireAutomation__.openSceneHub(); true");
await delay(500);

const settings = await point(603, 1162);
await send("Input.dispatchMouseEvent", { type: "mousePressed", x: settings.x, y: settings.y, button: "left", clickCount: 1 });
await delay(120);
await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: settings.x, y: settings.y, button: "left", clickCount: 1 });
await waitFor("globalThis.__furnaceFireAutomation__.getScreen() === 'Settings'");
await delay(600);
const settingsState = await evaluate("globalThis.__furnaceFireAutomation__.getScreen()");
const settingsImage = await shot(`p04-${mode}-settings.png`);

const evidence = {
  runtimeContext: {
    projectPath: path.join(ROOT, "game/build/web-mobile"),
    projectType: "web-mobile",
    browser: version.Browser,
    viewport: { width: 390, height: 844, deviceScaleFactor: 2 },
  },
  mode,
  actions: [
    { name: "primary-pressed", state: pressedState, image: path.relative(ROOT, pressedImage) },
    { name: "primary-click", state: primaryClickPass ? "SceneOrders" : "unexpected", pass: primaryClickPass },
    { name: "settings", state: settingsState, image: path.relative(ROOT, settingsImage) },
  ],
  consoleErrors,
  exceptions,
};
await fs.writeFile(path.join(OUT, `extra-${mode}-evidence.json`), JSON.stringify(evidence, null, 2));
console.log(JSON.stringify({ ok: exceptions.length === 0, mode, actions: evidence.actions, consoleErrors: consoleErrors.length, exceptions: exceptions.length }, null, 2));
ws.close();
