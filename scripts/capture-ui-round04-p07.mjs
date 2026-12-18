import fs from "node:fs/promises";
import path from "node:path";

const ROOT = process.cwd();
const mode = process.argv[2] ?? "before";
const variant = process.argv[3] ?? "normal";
if (!["before", "after"].includes(mode)) throw new Error("bad mode");
if (!["normal", "boss"].includes(variant)) throw new Error("bad variant");
const OUT = path.join(ROOT, "docs/validation/evidence/2026-12-13-ui-page-round-04/pages");
await fs.mkdir(OUT, { recursive: true });

const version = await fetch("http://127.0.0.1:9222/json/version").then((r) => r.json());
const target = (await fetch("http://127.0.0.1:9222/json/list").then((r) => r.json())).find((t) => t.type === "page");
if (!target) throw new Error("no page");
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
  return new Promise((resolve, reject) => { pending.set(requestId, { resolve, reject }); ws.send(JSON.stringify({ id: requestId, method, params })); });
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
await delay(350);

if (variant === "boss") {
  const loaded = await evaluate(`(() => {
    const api = globalThis.__furnaceFireAutomation__;
    const save = api.getSaveData();
    save.sceneProgress.unlockedSceneIds = ["lantern-street", "ancient-temple"];
    save.sceneProgress.currentSceneId = "ancient-temple";
    save.sceneProgress.completedOrderIds = [
      "scene-ancient-temple-1-bell-clapper",
      "scene-ancient-temple-2-qing-striker",
      "scene-ancient-temple-3-incense-burner",
      "scene-ancient-temple-4-buddhist-lamp-stand",
    ];
    api.loadSaveDataForAutomation(save);
    api.skipIntro();
    return true;
  })()`);
  if (!loaded) throw new Error("boss save load failed");
  await delay(350);
}

const selection = await evaluate(`(() => {
  const api = globalThis.__furnaceFireAutomation__;
  const sceneId = ${JSON.stringify(variant === "boss" ? "ancient-temple" : "lantern-street")};
  const orderId = ${JSON.stringify(variant === "boss" ? "scene-ancient-temple-5-small-bronze-bell" : "scene-lantern-street-1-light-hook")};
  api.openSceneOrders(sceneId);
  return api.selectSceneOrder(orderId);
})()`);
if (!selection) throw new Error("order selection failed");
await delay(800);

const state = await evaluate("(() => { const a = globalThis.__furnaceFireAutomation__; const s = a.getSaveData(); return { screen: a.getScreen(), state: a.getState(), completed: s.sceneProgress.completedOrderIds, unlockedScenes: s.sceneProgress.unlockedSceneIds }; })()");
const shot = await send("Page.captureScreenshot", { format: "png", fromSurface: true, captureBeyondViewport: false });
const suffix = variant === "normal" ? mode : mode + "-" + variant;
const file = path.join(OUT, `p07-${suffix}.png`);
await fs.writeFile(file, Buffer.from(shot.data, "base64"));
await fs.writeFile(path.join(OUT, `p07-${suffix}-evidence.json`), JSON.stringify({
  runtimeContext: { projectPath: path.join(ROOT, "game/build/web-mobile"), projectType: "web-mobile", browser: version.Browser, viewport: { width: 390, height: 844, deviceScaleFactor: 2 } },
  mode,
  variant,
  state,
  image: path.relative(ROOT, file),
  consoleErrors,
  exceptions,
}, null, 2));
console.log(JSON.stringify({ ok: exceptions.length === 0, mode, variant, state, consoleErrors: consoleErrors.length, exceptions: exceptions.length, out: path.relative(ROOT, file) }, null, 2));
ws.close();
