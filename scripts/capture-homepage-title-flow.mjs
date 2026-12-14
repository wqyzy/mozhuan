import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";

const ROOT = process.cwd();
const OUT = path.join(ROOT, "docs/validation/evidence/2026-12-14-homepage-title");
const PAGES = path.join(OUT, "pages");
await fs.mkdir(PAGES, { recursive: true });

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
    message.error ? entry.reject(new Error(JSON.stringify(message.error))) : entry.resolve(message.result);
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
const HOME_READY = `(() => {
  let ready = false;
  const walk = (node) => {
    if (!node) return;
    if (node.getComponent?.("cc.Label")?.string === "开始营业") ready = true;
    for (const child of node.children ?? []) walk(child);
  };
  walk(cc.director.getScene());
  return ready;
})()`;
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
  const file = path.join(PAGES, name);
  await fs.writeFile(file, Buffer.from(result.data, "base64"));
  return file;
}

async function probe() {
  return evaluate(`(() => {
    const api = globalThis.__furnaceFireAutomation__;
    const labels = [];
    const buttons = [];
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
      for (const child of node.children ?? []) walk(child);
    };
    walk(cc.director.getScene());
    const canvas = document.querySelector("canvas");
    const rect = canvas.getBoundingClientRect();
    return {
      screen: api?.getScreen?.(),
      state: api?.getState?.()?.state ?? null,
      save: api?.getSaveData?.() ? { introSeen: api.getSaveData().introSeen, coins: api.getSaveData().coins, pendingSettlement: api.getSaveData().pendingSettlement } : null,
      labels,
      buttons,
      canvasRect: { x: rect.x, y: rect.y, width: rect.width, height: rect.height },
      visible: { width: cc.view.getVisibleSize().width, height: cc.view.getVisibleSize().height },
    };
  })()`);
}

async function tapButton(label) {
  const metrics = await probe();
  const button = metrics.buttons.find((item) => item.label === label);
  if (!button) throw new Error("Button not found: " + label);
  const rect = metrics.canvasRect;
  const scale = rect.width / 720;
  const x = rect.x + (360 + button.x) * scale;
  const y = rect.y + (rect.height - 1280 * scale) / 2 + (640 - button.y) * scale;
  await send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", clickCount: 1 });
  await delay(120);
  await send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", clickCount: 1 });
  await delay(500);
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
await waitFor("globalThis.__furnaceFireAutomation__.getScreen() === 'Home' && " + HOME_READY);
await delay(900);
consoleErrors.length = 0;
exceptions.length = 0;

const actions = [];
const newHome = await probe();
const newHomeImage = await shot("01-new-save-home.png");
actions.push({ name: "new-save-home", pass: newHome.screen === "Home" && newHome.buttons.length === 1 && newHome.buttons[0].label === "开始营业" && !newHome.labels.includes("跳过过场"), state: newHome, image: path.relative(ROOT, newHomeImage) });

await tapButton("开始营业");
await waitFor("globalThis.__furnaceFireAutomation__.getScreen() === 'SceneHub' && (() => { let ready = false; const walk = (node) => { if (!node) return; if (node.getComponent?.('cc.Label')?.string === '查看场景订单') ready = true; for (const child of node.children ?? []) walk(child); }; walk(cc.director.getScene()); return ready; })()");
const hub = await probe();
const hubImage = await shot("02-scene-hub.png");
actions.push({ name: "start-business", pass: hub.screen === "SceneHub", state: hub, image: path.relative(ROOT, hubImage) });

await evaluate(`(() => {
  const api = globalThis.__furnaceFireAutomation__;
  const save = api.getSaveData();
  save.introSeen = true;
  save.coins = 123;
  api.loadSaveDataForAutomation(save);
  return true;
})()`);
await waitFor("globalThis.__furnaceFireAutomation__.getScreen() === 'Home' && " + HOME_READY);
await delay(900);
const oldHome = await probe();
const oldHomeImage = await shot("03-old-save-home.png");
actions.push({ name: "old-save-home", pass: oldHome.screen === "Home" && oldHome.save?.introSeen === true && oldHome.save?.coins === 123 && oldHome.buttons.length === 1 && oldHome.buttons[0].label === "开始营业", state: oldHome, image: path.relative(ROOT, oldHomeImage) });

await evaluate(`(() => {
  const api = globalThis.__furnaceFireAutomation__;
  api.startOrder("scene-lantern-street-1-light-hook");
  api.simulate(140, true, true, false);
  return api.getScreen();
})()`);
await waitFor("globalThis.__furnaceFireAutomation__.getScreen() === 'Settlement' && (() => { let ready = false; const walk = (node) => { if (!node) return; if (node.getComponent?.('cc.Label')?.string === '返回首页') ready = true; for (const child of node.children ?? []) walk(child); }; walk(cc.director.getScene()); return ready; })()");
await delay(500);
const settlement = await probe();
const settlementImage = await shot("04-settlement.png");
actions.push({ name: "settlement-before-return", pass: settlement.screen === "Settlement", state: settlement, image: path.relative(ROOT, settlementImage) });

await tapButton("返回首页");
await waitFor("globalThis.__furnaceFireAutomation__.getScreen() === 'Home' && " + HOME_READY);
await delay(900);
const returnedHome = await probe();
const returnedHomeImage = await shot("05-return-home.png");
actions.push({ name: "settlement-return-home", pass: returnedHome.screen === "Home" && returnedHome.buttons.length === 1 && returnedHome.buttons[0].label === "开始营业", state: returnedHome, image: path.relative(ROOT, returnedHomeImage) });

await evaluate(`(() => {
  const api = globalThis.__furnaceFireAutomation__;
  api.startOrder("scene-lantern-street-1-light-hook");
  api.simulate(140, false, true, false);
  return api.getScreen();
})()`);
await waitFor("globalThis.__furnaceFireAutomation__.getScreen() === 'Settlement' && (() => { let ready = false; const walk = (node) => { if (!node) return; if (node.getComponent?.('cc.Label')?.string === '返回首页') ready = true; for (const child of node.children ?? []) walk(child); }; walk(cc.director.getScene()); return ready; })()");
await delay(500);
const failedSettlement = await probe();
const failedSettlementImage = await shot("06-failed-settlement.png");
actions.push({ name: "failed-settlement-before-return", pass: failedSettlement.screen === "Settlement" && failedSettlement.labels.includes("这一炉没成") && failedSettlement.buttons.some((button) => button.label === "返回首页"), state: failedSettlement, image: path.relative(ROOT, failedSettlementImage) });

await tapButton("返回首页");
await waitFor("globalThis.__furnaceFireAutomation__.getScreen() === 'Home' && " + HOME_READY);
await delay(900);
const failedReturnHome = await probe();
const failedReturnHomeImage = await shot("07-failed-return-home.png");
actions.push({ name: "failed-settlement-return-home", pass: failedReturnHome.screen === "Home" && failedReturnHome.buttons.length === 1 && failedReturnHome.buttons[0].label === "开始营业", state: failedReturnHome, image: path.relative(ROOT, failedReturnHomeImage) });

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
  actions,
  consoleErrors,
  exceptions,
};
await fs.writeFile(path.join(OUT, "runtime-evidence.json"), JSON.stringify(evidence, null, 2));
const ok = actions.every((action) => action.pass) && consoleErrors.length === 0 && exceptions.length === 0;
console.log(JSON.stringify({ ok, actions: actions.map(({ name, pass, state, image }) => ({ name, pass, screen: state.screen, buttons: state.buttons.map((button) => button.label), image })), consoleErrors: consoleErrors.length, exceptions: exceptions.length, out: path.relative(ROOT, OUT) }, null, 2));
ws.close();
if (!ok) process.exitCode = 1;
