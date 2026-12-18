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
ws.addEventListener("message", (event) => {
  const message = JSON.parse(event.data);
  if (!message.id) return;
  const entry = pending.get(message.id);
  if (!entry) return;
  pending.delete(message.id);
  message.error ? entry.reject(new Error(JSON.stringify(message.error))) : entry.resolve(message.result);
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
await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
await send("Page.navigate", { url: "http://127.0.0.1:8765/index.html" });
await waitFor("typeof globalThis.__furnaceFireAutomation__ !== 'undefined'");
await evaluate("localStorage.clear(); true");
await send("Page.reload", { ignoreCache: true });
await waitFor("typeof globalThis.__furnaceFireAutomation__ !== 'undefined'");
await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, screenWidth: 390, screenHeight: 844, deviceScaleFactor: 2, mobile: true });
await delay(1600);
await evaluate("globalThis.__furnaceFireAutomation__.skipIntro(); true");
await delay(300);
await evaluate("globalThis.__furnaceFireAutomation__.openSceneOrders('lantern-street'); true");
await delay(500);
await evaluate("globalThis.__furnaceFireAutomation__.selectSceneOrder('scene-lantern-street-1-light-hook'); true");
await delay(700);

const canvasRect = await evaluate("(() => { const c = document.querySelector('canvas'); if (!c) return null; const r = c.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; })()");
if (!canvasRect) throw new Error("no canvas");
const scale = canvasRect.width / 720;
async function tapDesign(designX, designY) {
  const x = canvasRect.x + designX * scale;
  const y = canvasRect.y + (canvasRect.height - 1280 * scale) / 2 + designY * scale;
  await send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", clickCount: 1 });
  await delay(120);
  await send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", clickCount: 1 });
  await delay(600);
}
const readState = () => evaluate("(() => { const a = globalThis.__furnaceFireAutomation__; return { screen: a.getScreen(), state: a.getState() }; })()");

const steps = [];
steps.push({ step: "before", state: await readState() });
// 返回钮 96×96 设计像素，中心 (90,108)；点靠左位置验证扩大后的热区。
await tapDesign(50, 108);
const afterBack = await readState();
steps.push({ step: "tap-back-hit-area", state: afterBack });
await evaluate("globalThis.__furnaceFireAutomation__.selectSceneOrder('scene-lantern-street-1-light-hook'); true");
await delay(500);
// 主按钮中心 (360,1104)。
await tapDesign(360, 1104);
const afterConfirm = await readState();
steps.push({ step: "tap-confirm", state: afterConfirm });

const ok = afterBack.screen === "SceneOrders" && afterConfirm.screen === "ToolSelect";
const result = { ok, canvasRect, scale, steps };
await fs.writeFile(path.join(OUT, "p07-tap-check.json"), JSON.stringify(result, null, 2));
console.log(JSON.stringify({ ok, summary: { afterBack, afterConfirm } }, null, 2));
ws.close();
