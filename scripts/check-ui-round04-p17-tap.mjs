import fs from "node:fs/promises";
import path from "node:path";

const ROOT = process.cwd();
const OUT = path.join(ROOT, "docs/validation/evidence/2026-12-13-ui-page-round-04/pages");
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
async function openCodex() {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    await evaluate("globalThis.__furnaceFireAutomation__.showCodex(); true");
    await delay(350);
    if (await evaluate("globalThis.__furnaceFireAutomation__.getScreen() === 'Codex'")) return;
  }
  throw new Error("codex did not open after 5 attempts");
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
const readState = () => evaluate("(() => { const a = globalThis.__furnaceFireAutomation__; return { screen: a.getScreen() }; })()");
const readCodex = () => evaluate(`(() => {
  let root = null;
  const find = (n) => { if (n.name === 'UIRoot') root = n; n.children.forEach(find); };
  find(cc.director.getScene());
  const labels = [];
  const walk = (n) => { const l = n.getComponent(cc.Label); if (l?.string) labels.push(l.string); n.children.forEach(walk); };
  walk(root);
  return {
    cards: root.children.filter((n) => n.name === 'PixelCardButton').length,
    hasSetsTitle: labels.some((text) => text.includes('上元灯器')),
    hasUnknownDetail: labels.includes('尚未发现 · 暂无收集记录'),
    hasBack: root.children.some((n) => n.name === 'RoundIconButton:back'),
  };
})()`);

await send("Page.enable");
await send("Runtime.enable");
await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
await send("Page.navigate", { url: "http://127.0.0.1:8765/index.html" });
await waitFor("typeof globalThis.__furnaceFireAutomation__ !== 'undefined'");
await evaluate("localStorage.clear(); true");
await send("Page.reload", { ignoreCache: true });
await waitFor("typeof globalThis.__furnaceFireAutomation__ !== 'undefined'");
await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, screenWidth: 390, screenHeight: 844, deviceScaleFactor: 2, mobile: true });
await delay(1600);
await evaluate("globalThis.__furnaceFireAutomation__.skipIntro(); true");
await waitFor("globalThis.__furnaceFireAutomation__.getScreen() === 'SceneHub'");
await openCodex();
await delay(500);

const steps = [];
steps.push({ step: "open-wares", state: await readState(), codex: await readCodex() });
await tapDesign(440, 264);
steps.push({ step: "tap-sets-tab", state: await readState(), codex: await readCodex() });
await tapDesign(280, 264);
steps.push({ step: "tap-wares-tab", state: await readState(), codex: await readCodex() });
await tapDesign(120, 356);
steps.push({ step: "tap-first-cell", state: await readState(), codex: await readCodex() });
await tapDesign(50, 108);
const afterHubBack = await readState();
steps.push({ step: "back-to-hub", state: afterHubBack });
await evaluate("globalThis.__furnaceFireAutomation__.enterShop(); true");
await waitFor("globalThis.__furnaceFireAutomation__.getScreen() === 'Shop'");
await openCodex();
await delay(400);
await tapDesign(50, 108);
const afterShopBack = await readState();
steps.push({ step: "back-to-shop", state: afterShopBack });

const ok = steps[0].codex.cards === 25
  && steps[1].codex.hasSetsTitle
  && steps[2].codex.cards === 25
  && steps[3].codex.hasUnknownDetail
  && afterHubBack.screen === "SceneHub"
  && afterShopBack.screen === "Shop"
  && exceptions.length === 0;
const result = { ok, steps, consoleErrors, exceptions };
await fs.writeFile(path.join(OUT, "p17-tap-check.json"), JSON.stringify(result, null, 2));
console.log(JSON.stringify({ ok, steps, consoleErrors: consoleErrors.length, exceptions: exceptions.length }, null, 2));
ws.close();
if (!ok) process.exitCode = 1;
