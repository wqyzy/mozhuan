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
await evaluate(`(() => { const api = globalThis.__furnaceFireAutomation__; const save = api.getSaveData(); save.fragments = 40; api.loadSaveDataForAutomation(save); return true; })()`);
await delay(300);
await evaluate("globalThis.__furnaceFireAutomation__.openSceneInventory('lantern-street'); true");
await delay(700);

const canvasRect = await evaluate("(() => { const c = document.querySelector('canvas'); if (!c) return null; const r = c.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; })()");
if (!canvasRect) throw new Error("no canvas");
const s = canvasRect.width / 720;
async function tapDesign(designX, designY) {
  const x = canvasRect.x + designX * s;
  const y = canvasRect.y + (canvasRect.height - 1280 * s) / 2 + designY * s;
  await send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", clickCount: 1 });
  await delay(120);
  await send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", clickCount: 1 });
  await delay(600);
}
const readState = () => evaluate("(() => { const a = globalThis.__furnaceFireAutomation__; const s = a.getSaveData(); return { screen: a.getScreen(), fragments: s.fragments, ball: s.equipment.ballItemId, effects: s.itemEffectsEnabled, owned: Object.keys(s.inventory).filter((k) => (s.inventory[k].count ?? 0) > 0) }; })()");

const steps = [];
const before = await readState();
steps.push({ step: "before", state: before });
// 第一张余火球卡（青石余火，兑换 15）：卡片中心 x=360-168=192，按钮偏移 +72；行 0 中心 y=640-42=598，按钮中心偏移 +26
await tapDesign(192 + 72, 598 + 26);
const afterExchange = await readState();
steps.push({ step: "tap-exchange-15", state: afterExchange });
// 同卡“装备”按钮：按钮偏移 -72
await tapDesign(192 - 72, 598 + 26);
const afterEquip = await readState();
steps.push({ step: "tap-equip", state: afterEquip });
// 道具效果开关：设计坐标 x=360+248=608，y=640-296=344
await tapDesign(608, 344);
const afterSwitch = await readState();
steps.push({ step: "tap-switch", state: afterSwitch });
// 左上返回钮：x=360-278=82，y=640-532=108
await tapDesign(82, 108);
const afterBack = await readState();
steps.push({ step: "tap-back", state: afterBack });

const ok = afterExchange.fragments === 25 && afterExchange.owned.includes("ball-clean-stone")
  && afterEquip.ball === "ball-clean-stone"
  && afterSwitch.effects === false
  && afterBack.screen === "SceneOrders";
const result = { ok, canvasRect, scale: s, steps };
await fs.writeFile(path.join(OUT, "p06-tap-check.json"), JSON.stringify(result, null, 2));
console.log(JSON.stringify({ ok, summary: { afterExchange, afterEquip, afterSwitch, afterBack } }, null, 2));
ws.close();
