import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";

const ROOT = process.cwd();
const mode = process.argv[2] ?? "before";
const variant = process.argv[3] ?? "fresh";
if (!["before", "after"].includes(mode)) throw new Error("mode must be before or after");
if (!["fresh", "seen"].includes(variant)) throw new Error("variant must be fresh or seen");
const OUT = path.join(ROOT, "docs/validation/evidence/2026-12-13-ui-page-round-04/pages");
await fs.mkdir(OUT, { recursive: true });

const version = await fetch("http://127.0.0.1:9222/json/version").then((r) => r.json());
const target = (await fetch("http://127.0.0.1:9222/json/list").then((r) => r.json())).find((t) => t.type === "page");
if (!target) throw new Error("No page target");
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
async function openCodex() {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    await evaluate("globalThis.__furnaceFireAutomation__.showCodex(); true");
    await delay(350);
    if (await evaluate("globalThis.__furnaceFireAutomation__.getScreen() === 'Codex'")) return;
  }
  throw new Error("codex did not open after 5 attempts");
}
async function shot(name) {
  const result = await send("Page.captureScreenshot", { format: "png", fromSurface: true, captureBeyondViewport: false });
  const file = path.join(OUT, name);
  await fs.writeFile(file, Buffer.from(result.data, "base64"));
  return file;
}
async function tapDesign(designX, designY) {
  const rect = await evaluate("(() => { const c = document.querySelector('canvas'); const r = c.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; })()");
  const scale = rect.width / 720;
  const x = rect.x + designX * scale;
  const y = rect.y + (rect.height - 1280 * scale) / 2 + designY * scale;
  await send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", clickCount: 1 });
  await delay(120);
  await send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", clickCount: 1 });
  await delay(600);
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
await delay(350);
if (variant === "seen") {
  await evaluate(`(() => {
    const api = globalThis.__furnaceFireAutomation__;
    const save = api.getSaveData();
    save.seenArtifactIds = ["manual-light-hook"];
    api.loadSaveDataForAutomation(save);
    return true;
  })()`);
  await delay(350);
}
await openCodex();
await delay(800);

const waresState = await evaluate("(() => { const a = globalThis.__furnaceFireAutomation__; const s = a.getSaveData(); return { screen: a.getScreen(), seenArtifactIds: s.seenArtifactIds, codexKeys: Object.keys(s.codex) }; })()");
const suffix = variant === "fresh" ? "" : "-seen";
const waresFile = await shot(`p17-${mode}-wares${suffix}.png`);
await tapDesign(440, 264);
const setsState = await evaluate("(() => { const a = globalThis.__furnaceFireAutomation__; return { screen: a.getScreen() }; })()");
if (setsState.screen !== "Codex") throw new Error("sets tab click left Codex: " + JSON.stringify(setsState));
const setsFile = await shot(`p17-${mode}-sets${suffix}.png`);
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
  variant,
  actions: [
    { name: "wares", state: waresState, image: path.relative(ROOT, waresFile) },
    { name: "sets", state: setsState, image: path.relative(ROOT, setsFile) },
  ],
  consoleErrors,
  exceptions,
};
await fs.writeFile(path.join(OUT, `p17-${mode}${suffix}-evidence.json`), JSON.stringify(evidence, null, 2));
console.log(JSON.stringify({ ok: exceptions.length === 0, mode, variant, actions: evidence.actions, consoleErrors: consoleErrors.length, exceptions: exceptions.length }, null, 2));
ws.close();
