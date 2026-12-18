import fs from "node:fs/promises";
import path from "node:path";

const ROOT = process.cwd();
const OUT = path.join(ROOT, "docs/validation/evidence/2026-12-14-first-run-intro");
const PAGES = path.join(OUT, "pages");
await fs.mkdir(PAGES, { recursive: true });

const version = await fetch("http://127.0.0.1:9222/json/version").then((response) => response.json());
const target = (await fetch("http://127.0.0.1:9222/json/list").then((response) => response.json())).find((entry) => entry.type === "page");
if (!target) throw new Error("No Chrome page target");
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
async function waitFor(expression, timeoutMs = 20000) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    if (await evaluate(expression)) return;
    await delay(100);
  }
  throw new Error("Timeout: " + expression);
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
      save: api?.getSaveData?.() ? { introSeen: api.getSaveData().introSeen, coins: api.getSaveData().coins } : null,
      labels,
      buttons,
      canvasRect: { x: rect.x, y: rect.y, width: rect.width, height: rect.height },
    };
  })()`);
}

async function shot(name) {
  const result = await send("Page.captureScreenshot", { format: "png", fromSurface: true, captureBeyondViewport: false });
  const file = path.join(PAGES, name);
  await fs.writeFile(file, Buffer.from(result.data, "base64"));
  return path.relative(ROOT, file);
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
  await delay(450);
}

const hasLabel = (label) => `(() => { let found = false; const walk = (node) => { if (!node) return; if (node.getComponent?.('cc.Label')?.string === ${JSON.stringify(label)}) found = true; for (const child of node.children ?? []) walk(child); }; walk(cc.director.getScene()); return found; })()`;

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
await waitFor("globalThis.__furnaceFireAutomation__.getScreen() === 'Intro' && " + hasLabel("从今天起，接手半间炉。"));
await delay(700);
consoleErrors.length = 0;
exceptions.length = 0;

const actions = [];
const scene0 = await probe();
const scene0Image = await shot("01-intro-scene-0.png");
actions.push({ name: "new-save-intro-scene-0", pass: scene0.screen === "Intro" && scene0.save?.introSeen === false && scene0.buttons.map((button) => button.label).join(",") === "点击继续" && !scene0.labels.includes("跳过过场"), state: scene0, image: scene0Image });

await tapButton("点击继续");
await waitFor(hasLabel("天生奇宝 · 余火球"));
await delay(700);
const scene1 = await probe();
const scene1Image = await shot("02-intro-scene-1.png");
actions.push({ name: "intro-scene-1", pass: scene1.screen === "Intro" && scene1.buttons.map((button) => button.label).join(",") === "点击继续" && !scene1.labels.includes("跳过过场"), state: scene1, image: scene1Image });

await tapButton("点击继续");
await waitFor(hasLabel("第一处委托 · 灯市街"));
await delay(700);
const scene2 = await probe();
const scene2Image = await shot("03-intro-scene-2.png");
actions.push({ name: "intro-scene-2", pass: scene2.screen === "Intro" && scene2.buttons.map((button) => button.label).join(",") === "开始营业" && !scene2.labels.includes("跳过过场"), state: scene2, image: scene2Image });

await tapButton("开始营业");
await waitFor("globalThis.__furnaceFireAutomation__.getScreen() === 'SceneHub' && " + hasLabel("查看场景订单"));
await delay(500);
const hub = await probe();
const hubImage = await shot("04-after-intro-scene-hub.png");
actions.push({ name: "intro-complete-enters-hub", pass: hub.screen === "SceneHub" && hub.save?.introSeen === true, state: hub, image: hubImage });

await evaluate(`(() => {
  const api = globalThis.__furnaceFireAutomation__;
  const save = api.getSaveData();
  save.introSeen = true;
  save.coins = 123;
  api.loadSaveDataForAutomation(save);
  return true;
})()`);
await waitFor("globalThis.__furnaceFireAutomation__.getScreen() === 'Home' && " + hasLabel("开始营业"));
await delay(700);
const returningHome = await probe();
const returningHomeImage = await shot("05-returning-player-home.png");
actions.push({ name: "returning-player-home", pass: returningHome.screen === "Home" && returningHome.save?.introSeen === true && returningHome.buttons.map((button) => button.label).join(",") === "开始营业", state: returningHome, image: returningHomeImage });

await evaluate("globalThis.__furnaceFireAutomation__.resetSave(); true");
await waitFor("globalThis.__furnaceFireAutomation__.getScreen() === 'Intro' && " + hasLabel("从今天起，接手半间炉。"));
await delay(700);
const resetIntro = await probe();
const resetIntroImage = await shot("06-reset-save-intro.png");
actions.push({ name: "reset-save-requires-intro", pass: resetIntro.screen === "Intro" && resetIntro.save?.introSeen === false && !resetIntro.labels.includes("跳过过场"), state: resetIntro, image: resetIntroImage });

const evidence = {
  runtimeContext: {
    projectPath: path.join(ROOT, "game/build/web-mobile"),
    projectType: "web-mobile",
    browser: version.Browser,
    viewport: { width: 390, height: 844, deviceScaleFactor: 2 },
  },
  actions,
  consoleErrors,
  exceptions,
};
await fs.writeFile(path.join(OUT, "runtime-evidence.json"), JSON.stringify(evidence, null, 2));
const ok = actions.every((action) => action.pass) && consoleErrors.length === 0 && exceptions.length === 0;
console.log(JSON.stringify({ ok, actions: actions.map(({ name, pass, state, image }) => ({ name, pass, screen: state.screen, introSeen: state.save?.introSeen, buttons: state.buttons.map((button) => button.label), image })), consoleErrors: consoleErrors.length, exceptions: exceptions.length }, null, 2));
socket.close();
if (!ok) process.exitCode = 1;
