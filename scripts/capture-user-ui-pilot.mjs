import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";

const ROOT = process.cwd();
const mode = process.argv[2] ?? "before";
if (!["before", "after"].includes(mode)) throw new Error("mode must be before or after");
const OUT = path.join(ROOT, "docs/validation/evidence/2026-12-14-user-ui-pilot/pages");
await fs.mkdir(OUT, { recursive: true });

const cdpPort = process.env.CDP_PORT ?? "9222";
const version = await fetch(`http://127.0.0.1:${cdpPort}/json/version`).then((response) => response.json());
const target = (await fetch(`http://127.0.0.1:${cdpPort}/json/list`).then((response) => response.json())).find((item) => item.type === "page");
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
async function waitFor(expression, timeoutMs = 20000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (await evaluate(expression)) return;
    await delay(100);
  }
  throw new Error("timeout " + expression);
}

async function shot(name) {
  const result = await send("Page.captureScreenshot", { format: "png", fromSurface: true, captureBeyondViewport: false });
  const file = path.join(OUT, name);
  await fs.writeFile(file, Buffer.from(result.data, "base64"));
  return file;
}

async function probe() {
  return evaluate(`(() => {
    const api = globalThis.__furnaceFireAutomation__;
    const labels = [];
    const buttons = [];
    const assets = [];
    const walk = (node) => {
      if (!node) return;
      const label = node.getComponent?.("cc.Label");
      if (label?.string) labels.push(label.string);
      if (node.name === "PixelButton") {
        const labelNode = node.getChildByName("ButtonLabel");
        const buttonLabel = labelNode?.getComponent("cc.Label");
        const transform = node.getComponent("cc.UITransform");
        if (buttonLabel?.string) buttons.push({ label: buttonLabel.string, x: node.position.x, y: node.position.y, width: transform?.contentSize.width, height: transform?.contentSize.height });
      }
      if (node.name?.startsWith("asset:v05.ui.pilot.")) assets.push(node.name);
      for (const child of node.children ?? []) walk(child);
    };
    walk(cc.director.getScene());
    const canvas = document.querySelector("canvas");
    const rect = canvas.getBoundingClientRect();
    return {
      screen: api?.getScreen?.(),
      state: api?.getState?.()?.state ?? null,
      labels,
      buttons,
      assets,
      canvasRect: { x: rect.x, y: rect.y, width: rect.width, height: rect.height },
      visible: { width: cc.view.getVisibleSize().width, height: cc.view.getVisibleSize().height },
    };
  })()`);
}

async function pointer(type, x, y) {
  await send("Input.dispatchMouseEvent", { type, x, y, button: "left", clickCount: 1 });
}

async function tapHomeButton(button) {
  const rect = (await probe()).canvasRect;
  const scale = rect.width / 720;
  const x = rect.x + (360 + button.x) * scale;
  const y = rect.y + (rect.height - 1280 * scale) / 2 + (640 - button.y) * scale;
  await pointer("mousePressed", x, y);
  await delay(140);
  return { x, y };
}

async function tapP07Primary() {
  const rect = (await probe()).canvasRect;
  const scale = rect.width / 720;
  const x = rect.x + 360 * scale;
  const y = rect.y + (rect.height - 1280 * scale) / 2 + 1104 * scale;
  await pointer("mousePressed", x, y);
  await delay(140);
  return { x, y };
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
await evaluate(`(() => {
  const api = globalThis.__furnaceFireAutomation__;
  const save = api.getSaveData();
  save.introSeen = true;
  api.loadSaveDataForAutomation(save);
  return true;
})()`);
await waitFor("globalThis.__furnaceFireAutomation__.getScreen() === 'Home'");
await waitFor(`(() => { let ready = false; const walk = (node) => { if (!node) return; if (node.getComponent?.("cc.Label")?.string === "开始营业") ready = true; for (const child of node.children ?? []) walk(child); }; walk(cc.director.getScene()); return ready; })()`);
await delay(1000);
consoleErrors.length = 0;
exceptions.length = 0;

const actions = [];
const home = await probe();
const homeImage = await shot(`p01-${mode}.png`);
const homeButton = home.buttons.find((button) => button.label === "开始营业");
if (!homeButton) throw new Error("P01 start button not found");
if (mode === "after" && (!home.assets.includes("asset:v05.ui.pilot.home.panel.dialog") || !home.assets.includes("asset:v05.ui.pilot.home.button.primary"))) {
  throw new Error("P01 pilot assets not found: " + JSON.stringify(home.assets));
}
const homePressedPoint = await tapHomeButton(homeButton);
const homePressedImage = await shot(`p01-${mode}-pressed.png`);
await pointer("mouseReleased", homePressedPoint.x, homePressedPoint.y);
await waitFor("globalThis.__furnaceFireAutomation__.getScreen() === 'SceneHub'");
await delay(500);
actions.push({ name: "p01-start", pass: true, pageState: home, state: await probe(), image: path.relative(ROOT, homeImage), pressedImage: path.relative(ROOT, homePressedImage) });

await evaluate("globalThis.__furnaceFireAutomation__.openSceneOrders('lantern-street'); true");
await delay(400);
await evaluate("globalThis.__furnaceFireAutomation__.selectSceneOrder('scene-lantern-street-1-light-hook'); true");
await waitFor("globalThis.__furnaceFireAutomation__.getScreen() === 'OrderIntro'");
await delay(800);
const order = await probe();
const orderImage = await shot(`p07-${mode}.png`);
if (mode === "after" && (!order.assets.includes("asset:v05.ui.pilot.order.panel.dialog") || !order.assets.includes("asset:v05.ui.pilot.order.button.primary"))) {
  throw new Error("P07 pilot assets not found: " + JSON.stringify(order.assets));
}
const orderPressedPoint = await tapP07Primary();
const orderPressedImage = await shot(`p07-${mode}-pressed.png`);
await pointer("mouseReleased", orderPressedPoint.x, orderPressedPoint.y);
await waitFor("globalThis.__furnaceFireAutomation__.getScreen() === 'ToolSelect'");
await delay(500);
actions.push({ name: "p07-confirm", pass: true, pageState: order, state: await probe(), image: path.relative(ROOT, orderImage), pressedImage: path.relative(ROOT, orderPressedImage) });

const buildStat = await fs.stat(path.join(ROOT, "game/build/web-mobile/index.html"));
const evidence = {
  runtimeContext: {
    projectPath: path.join(ROOT, "game/build/web-mobile"),
    projectType: "web-mobile",
    browser: version.Browser,
    viewport: { width: 390, height: 844, deviceScaleFactor: 2 },
    indexModifiedAt: buildStat.mtime.toISOString(),
    indexSha256: crypto.createHash("sha256").update(await fs.readFile(path.join(ROOT, "game/build/web-mobile/index.html"))).digest("hex"),
  },
  mode,
  actions,
  consoleErrors,
  exceptions,
};
await fs.writeFile(path.join(OUT, `runtime-${mode}-evidence.json`), JSON.stringify(evidence, null, 2));
const ok = exceptions.length === 0 && consoleErrors.length === 0;
console.log(JSON.stringify({ ok, mode, pages: actions.map((action) => ({ name: action.name, screen: action.state.screen, assets: action.state.assets, image: action.image })), consoleErrors: consoleErrors.length, exceptions: exceptions.length, out: path.relative(ROOT, OUT) }, null, 2));
ws.close();
if (!ok) process.exitCode = 1;
