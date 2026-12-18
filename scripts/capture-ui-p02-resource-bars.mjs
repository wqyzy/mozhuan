import fs from "node:fs/promises";
import path from "node:path";

const ROOT = process.cwd();
const OUT = path.join(ROOT, "docs/validation/evidence/2026-12-14-p02-resource-bars");
await fs.mkdir(OUT, { recursive: true });

const version = await fetch("http://127.0.0.1:9222/json/version").then((response) => response.json());
const target = (await fetch("http://127.0.0.1:9222/json/list").then((response) => response.json())).find((entry) => entry.type === "page");
if (!target) throw new Error("No Chrome page found");
const socket = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve, reject) => {
  socket.addEventListener("open", resolve, { once: true });
  socket.addEventListener("error", reject, { once: true });
});

let requestId = 0;
const pending = new Map();
const consoleErrors = [];
const exceptions = [];
socket.addEventListener("message", (event) => {
  const message = JSON.parse(event.data);
  if (message.id) {
    const entry = pending.get(message.id);
    if (!entry) return;
    pending.delete(message.id);
    message.error ? entry.reject(new Error(JSON.stringify(message.error))) : entry.resolve(message.result);
    return;
  }
  if (message.method === "Runtime.consoleAPICalled" && message.params.type === "error") {
    consoleErrors.push(message.params.args.map((argument) => argument.value ?? argument.description ?? "").join(" "));
  }
  if (message.method === "Runtime.exceptionThrown") exceptions.push(message.params.exceptionDetails);
});

function send(method, params = {}) {
  const id = ++requestId;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    socket.send(JSON.stringify({ id, method, params }));
  });
}

async function evaluate(expression) {
  const result = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
  if (result.exceptionDetails) throw new Error(JSON.stringify(result.exceptionDetails));
  return result.result.value;
}

const delay = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));
async function waitFor(expression) {
  const started = Date.now();
  while (Date.now() - started < 20000) {
    if (await evaluate(expression)) return;
    await delay(100);
  }
  throw new Error("Timeout: " + expression);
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
await waitFor("globalThis.__furnaceFireAutomation__.getScreen() === 'Home'");
await delay(1800);
consoleErrors.length = 0;
exceptions.length = 0;

const states = [];
for (const [coins, fragments] of [[0, 0], [12, 999], [123, 888]]) {
  await evaluate(`(() => {
    const automation = globalThis.__furnaceFireAutomation__;
    const save = automation.getSaveData();
    save.coins = ${coins};
    save.fragments = ${fragments};
    automation.loadSaveDataForAutomation(save);
    automation.openSceneHub();
    return true;
  })()`);
  await waitFor(`(() => {
    let count = 0;
    const walk = (node) => {
      if (!node) return;
      if (node.name === "P02ResourceBar:coins" || node.name === "P02ResourceBar:fragments") count += 1;
      for (const child of node.children ?? []) walk(child);
    };
    walk(cc.director.getScene());
    return globalThis.__furnaceFireAutomation__.getScreen() === "SceneHub" && count === 2;
  })()`);
  await delay(250);

  const metrics = await evaluate(`(() => {
    const findNode = (name) => {
      let found = null;
      const walk = (node) => {
        if (!node && !found) return;
        if (node.name === name) { found = node; return; }
        for (const child of node.children ?? []) walk(child);
      };
      walk(cc.director.getScene());
      return found;
    };
    const readLabel = (node) => {
      const label = node?.getComponent(cc.Label);
      const transform = node?.getComponent("cc.UITransform");
      return label ? {
        string: label.string,
        fontSize: label.fontSize,
        width: transform?.contentSize.width,
        height: transform?.contentSize.height,
        x: node.position.x,
        y: node.position.y,
      } : null;
    };
    const bars = ["coins", "fragments"].map((id) => {
      const node = findNode("P02ResourceBar:" + id);
      const transform = node?.getComponent("cc.UITransform");
      const icon = findNode("ResourceIcon:" + id);
      const iconTransform = icon?.getComponent("cc.UITransform");
      return {
        id,
        x: node?.position.x,
        y: node?.position.y,
        width: transform?.contentSize.width,
        height: transform?.contentSize.height,
        icon: icon ? {
          width: iconTransform?.contentSize.width,
          height: iconTransform?.contentSize.height,
          scaleX: icon.scale.x,
          scaleY: icon.scale.y,
          x: icon.position.x,
          y: icon.position.y,
        } : null,
        label: readLabel(findNode("ResourceLabel:" + id)),
        value: readLabel(findNode("ResourceValue:" + id)),
      };
    });
    const canvas = document.querySelector("canvas");
    const rect = canvas.getBoundingClientRect();
    return {
      screen: globalThis.__furnaceFireAutomation__.getScreen(),
      bars,
      canvasRect: { x: rect.x, y: rect.y, width: rect.width, height: rect.height },
      visible: { width: cc.view.getVisibleSize().width, height: cc.view.getVisibleSize().height },
    };
  })()`);

  const suffix = `${coins}-${fragments}`;
  const fullShot = await send("Page.captureScreenshot", { format: "png", fromSurface: true, captureBeyondViewport: false });
  await fs.writeFile(path.join(OUT, `p02-${suffix}.png`), Buffer.from(fullShot.data, "base64"));

  const canvasRect = metrics.canvasRect;
  const scale = canvasRect.width / 720;
  const offsetY = (canvasRect.height - 1280 * scale) / 2;
  const clip = {
    x: canvasRect.x + 380 * scale,
    y: canvasRect.y + offsetY + 50 * scale,
    width: 320 * scale,
    height: 80 * scale,
    scale: 2,
  };
  const cropShot = await send("Page.captureScreenshot", { format: "png", fromSurface: true, captureBeyondViewport: false, clip });
  await fs.writeFile(path.join(OUT, `resource-bars-${suffix}.png`), Buffer.from(cropShot.data, "base64"));

  const [coinsBar, fragmentsBar] = metrics.bars;
  const pass = metrics.screen === "SceneHub"
    && coinsBar?.width === 136 && coinsBar?.height === 48
    && fragmentsBar?.width === 136 && fragmentsBar?.height === 48
    && coinsBar.label?.fontSize === 18 && fragmentsBar.label?.fontSize === 18
    && coinsBar.value?.fontSize === 24 && fragmentsBar.value?.fontSize === 24
    && coinsBar.icon?.width === 32 && coinsBar.icon?.height === 32
    && fragmentsBar.icon?.width === 32 && fragmentsBar.icon?.height === 32
    && Math.abs(coinsBar.icon.scaleY * 112 / 128 * 32 - 28) < 1e-6
    && Math.abs(fragmentsBar.icon.scaleY * 88 / 128 * 32 - 28) < 1e-6;
  states.push({ coins, fragments, pass, clip, metrics });
}

const evidence = {
  runtimeContext: {
    projectPath: path.join(ROOT, "game/build/web-mobile"),
    projectType: "web-mobile",
    browser: version.Browser,
    viewport: { width: 390, height: 844, deviceScaleFactor: 2 },
  },
  states,
  consoleErrors,
  exceptions,
};
await fs.writeFile(path.join(OUT, "resource-bars-evidence.json"), JSON.stringify(evidence, null, 2));
const ok = states.every((state) => state.pass) && consoleErrors.length === 0 && exceptions.length === 0;
console.log(JSON.stringify({ ok, states: states.map(({ coins, fragments, pass, metrics }) => ({ coins, fragments, pass, bars: metrics.bars })), consoleErrors: consoleErrors.length, exceptions: exceptions.length }, null, 2));
socket.close();
if (!ok) process.exitCode = 1;
