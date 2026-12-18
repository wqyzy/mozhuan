import fs from "node:fs/promises";
import path from "node:path";

const ROOT = process.cwd();
const mode = process.argv[2] ?? "before";
if (!["before", "after"].includes(mode)) throw new Error("bad mode");
const OUT = path.join(ROOT, "docs/validation/evidence/2026-12-14-ui-page-p02-dock-buttons/pages");
await fs.mkdir(OUT, { recursive: true });

const version = await fetch("http://127.0.0.1:9222/json/version").then((r) => r.json());
const target = (await fetch("http://127.0.0.1:9222/json/list").then((r) => r.json())).find((t) => t.type === "page");
if (!target) throw new Error("no page");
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
async function waitFor(expression) {
  const start = Date.now();
  while (Date.now() - start < 20000) {
    if (await evaluate(expression)) return;
    await delay(100);
  }
  throw new Error("timeout " + expression);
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
await delay(500);

const metrics = await evaluate(`(() => {
  const labels = ["炉具铺", "图鉴", "纪录", "设置"];
  const scene = cc.director.getScene();
  const buttons = [];
  const walk = (node) => {
    if (!node) return;
    if (node.name === "PixelButton") {
      const labelNode = node.getChildByName("ButtonLabel");
      const label = labelNode?.getComponent(cc.Label);
      if (label && labels.includes(label.string)) {
        const transform = node.getComponent("cc.UITransform");
        const labelTransform = labelNode.getComponent("cc.UITransform");
        const iconNode = [...node.children, ...node.children.map((child) => child.children ?? []).flat()].find((child) => child.name.startsWith("asset:") && (child.getComponent("cc.UITransform")?.contentSize.width ?? 999) <= 64);
        const iconTransform = iconNode?.getComponent("cc.UITransform");
        buttons.push({
          label: label.string,
          fontSize: label.fontSize,
          x: node.position.x,
          y: node.position.y,
          width: transform?.contentSize.width,
          height: transform?.contentSize.height,
          labelWidth: labelTransform?.contentSize.width,
          labelHeight: labelTransform?.contentSize.height,
          iconWidth: iconTransform?.contentSize.width,
          iconHeight: iconTransform?.contentSize.height,
          iconX: iconNode?.position.x,
          labelX: labelNode.position.x,
        });
      }
    }
    for (const child of node.children ?? []) walk(child);
  };
  walk(scene);
  buttons.sort((a, b) => labels.indexOf(a.label) - labels.indexOf(b.label));
  const canvas = document.querySelector("canvas");
  const rect = canvas.getBoundingClientRect();
  return {
    screen: globalThis.__furnaceFireAutomation__.getScreen(),
    buttons,
    canvasRect: { x: rect.x, y: rect.y, width: rect.width, height: rect.height },
    visible: { width: cc.view.getVisibleSize().width, height: cc.view.getVisibleSize().height },
  };
})()`);

const shot = await send("Page.captureScreenshot", { format: "png", fromSurface: true, captureBeyondViewport: false });
const image = path.join(OUT, `p02-${mode}.png`);
await fs.writeFile(image, Buffer.from(shot.data, "base64"));

const canvasRect = metrics.canvasRect;
const scale = canvasRect.width / 720;
async function tapDesign(designX, designY) {
  const x = canvasRect.x + designX * scale;
  const y = canvasRect.y + (canvasRect.height - 1280 * scale) / 2 + designY * scale;
  await send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", clickCount: 1 });
  await delay(120);
  await send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", clickCount: 1 });
  await delay(500);
}

const expectedScreens = { "炉具铺": "Shop", "图鉴": "Codex", "纪录": "Codex", "设置": "Settings" };
const taps = [];
for (const button of metrics.buttons) {
  await tapDesign(360 + button.x, 640 - button.y);
  const screen = await evaluate("globalThis.__furnaceFireAutomation__.getScreen()");
  taps.push({ label: button.label, expected: expectedScreens[button.label], actual: screen, pass: screen === expectedScreens[button.label] });
  await evaluate("globalThis.__furnaceFireAutomation__.openSceneHub(); true");
  await delay(350);
}

const evidence = {
  runtimeContext: {
    projectPath: path.join(ROOT, "game/build/web-mobile"),
    projectType: "web-mobile",
    browser: version.Browser,
    viewport: { width: 390, height: 844, deviceScaleFactor: 2 },
  },
  mode,
  metrics,
  taps,
  image: path.relative(ROOT, image),
  consoleErrors,
  exceptions,
};
await fs.writeFile(path.join(OUT, `p02-${mode}-evidence.json`), JSON.stringify(evidence, null, 2));
const ok = exceptions.length === 0 && taps.every((tap) => tap.pass);
console.log(JSON.stringify({ ok, mode, buttons: metrics.buttons, taps, consoleErrors: consoleErrors.length, exceptions: exceptions.length, out: path.relative(ROOT, image) }, null, 2));
ws.close();
