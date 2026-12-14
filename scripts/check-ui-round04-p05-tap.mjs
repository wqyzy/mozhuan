import fs from "node:fs/promises";
import path from "node:path";

const ROOT = process.cwd();
const OUT = path.join(ROOT, "docs/validation/evidence/2026-12-13-ui-page-round-04/pages");
await fs.mkdir(OUT, { recursive: true });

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
function send(method, params = {}) { const n = ++id; return new Promise((resolve, reject) => { pending.set(n, { resolve, reject }); ws.send(JSON.stringify({ id: n, method, params })); }); }
async function evaluate(expression) { const result = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true }); if (result.exceptionDetails) throw new Error(JSON.stringify(result.exceptionDetails)); return result.result.value; }
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
async function waitFor(expression) { const start = Date.now(); while (Date.now() - start < 20000) { if (await evaluate(expression)) return; await delay(100); } throw new Error("timeout " + expression); }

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
await delay(700);

// 第一张委托票中心的 CSS 坐标：视口 390x844，设计 720x1280 按宽度缩放。
const scale = 390 / 720;
const point = { x: 195, y: 303 };
const screenBefore = await evaluate("globalThis.__furnaceFireAutomation__.getScreen()");
const canvasRect = await evaluate("(() => { const c = document.querySelector('canvas'); if (!c) return null; const r = c.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; })()");
if (canvasRect) { const s = canvasRect.width / 720; point.x = canvasRect.x + canvasRect.width / 2; point.y = canvasRect.y + (canvasRect.height - 1280 * s) / 2 + 348 * s; }
await send("Input.dispatchMouseEvent", { type: "mousePressed", x: point.x, y: point.y, button: "left", clickCount: 1 });
await delay(120);
await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: point.x, y: point.y, button: "left", clickCount: 1 });
await delay(700);
const screenAfter = await evaluate("globalThis.__furnaceFireAutomation__.getScreen()");
const result = { screenBefore, screenAfter, tapped: point, canvasRect, scale, expectedOrderIntro: screenAfter === "OrderIntro" };
await fs.writeFile(path.join(OUT, "p05-tap-check.json"), JSON.stringify(result, null, 2));
console.log(JSON.stringify(result, null, 2));
ws.close();
