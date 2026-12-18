// 2026-12-18 第十七轮取证：首页「炉火不熄」火焰战徽标题（上移）+ 剧情框下移留白 + 边缘柔化。
// 前置：静态服务指向 game/build/web-mobile（默认 8799），Chrome 已开 CDP（默认 9254）。
import fs from "node:fs/promises";
import path from "node:path";

const ROOT = process.cwd();
const OUT = path.join(ROOT, "docs/validation/evidence/2026-12-18-round17-title");
await fs.mkdir(OUT, { recursive: true });
const CDP_PORT = process.env.CDP_PORT ?? "9254";
const PREVIEW_URL = process.env.PREVIEW_URL ?? "http://127.0.0.1:8799/index.html";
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
const note = (name, value) => records.push({ name, value });
const records = [];
const API = "globalThis.__furnaceFireAutomation__";

async function screenLabels() {
  return evaluate(`(() => {
    const out = [];
    const walk = (node) => {
      const l = node.getComponent?.("cc.Label");
      if (l?.string && node.activeInHierarchy) out.push({ text: l.string, y: Math.round(node.worldPosition?.y ?? 0), fontSize: l.fontSize });
      (node.children ?? []).forEach(walk);
    };
    walk(cc.director.getScene());
    return out;
  })()`);
}
async function flameTitleCount() {
  return evaluate(`(() => {
    let count = 0;
    const walk = (node) => { if (node.name === "FlameTitle" && node.activeInHierarchy) count++; (node.children ?? []).forEach(walk); };
    walk(cc.director.getScene());
    return count;
  })()`);
}

await send("Page.enable");
await send("Runtime.enable");
await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, screenWidth: 390, screenHeight: 844, deviceScaleFactor: 2, mobile: true });
await send("Page.navigate", { url: PREVIEW_URL });
await waitFor("typeof " + API + " !== 'undefined'");
await waitFor(API + ".getScreen() === 'Intro'");
await delay(400);
consoleErrors.length = 0;
exceptions.length = 0;

// 1. 老玩家直达首页（Home）：完整一页效果
await evaluate(`(() => {
  const api = ${API};
  const save = api.getSaveData();
  save.introSeen = true;
  save.pendingSettlement = null;
  save.coins = 123;
  save.fragments = 45;
  save.sceneProgress.currentSceneId = "lantern-street";
  save.sceneProgress.unlockedSceneIds = ["lantern-street","ancient-temple","farmstead","embroidery-workshop","ferry-crossing"];
  api.loadSaveDataForAutomation(save);
  return true;
})()`);
await waitFor(API + ".getScreen() === 'Home'");
await delay(900);
const homeLabels = await screenLabels();
note("home", {
  labels: homeLabels.filter((l) => ["你是陶阿烬，半间炉的年轻炼器师。", "从今天起，接手半间炉。", "开始营业", "玩法说明"].includes(l.text)),
  flameTitleCount: await flameTitleCount(),
});
await shot("01-home-fullpage.png");

// 2. 新玩家首幕（Intro 第一幕）同样使用新标题与下移后的剧情框
await evaluate(`${API}.resetSave(); true`);
await waitFor(API + ".getScreen() === 'Intro'");
await delay(700);
const introLabels = await screenLabels();
note("introScene0", {
  labels: introLabels.filter((l) => l.text.includes("接手半间炉") || l.text.includes("陶阿烬") || l.text.includes("点击继续")),
  flameTitleCount: await flameTitleCount(),
});
await shot("02-intro-scene1.png");

const result = { generatedAt: new Date().toISOString(), viewport: { cssWidth: 390, cssHeight: 844, deviceScaleFactor: 2 }, shots, records, consoleErrors, exceptions };
await fs.writeFile(path.join(OUT, "probe.json"), JSON.stringify(result, null, 2) + "\n");
console.log(JSON.stringify({ shots: Object.keys(shots).length, records, consoleErrors: consoleErrors.length, exceptions: exceptions.length }, null, 2));
if (consoleErrors.length || exceptions.length) process.exitCode = 1;
ws.close();
