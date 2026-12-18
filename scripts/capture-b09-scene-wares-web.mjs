import fs from "node:fs/promises";
import path from "node:path";
import { completeSceneOrder, createInitialSaveData, serialize } from "../game/assets/scripts/core/save.ts";
import { getSceneOrders } from "../game/assets/scripts/data/scenes.ts";

const ROOT = process.cwd();
const OUT = path.join(ROOT, "docs/validation/evidence/2026-12-10-b09-scene-wares/web");
const BASE_URL = process.env.CAPTURE_BASE_URL || "http://127.0.0.1:8768/index.html";
const CDP_PORT = process.env.CDP_PORT || "9336";
await fs.mkdir(OUT, { recursive: true });
const targets = await fetch("http://127.0.0.1:" + CDP_PORT + "/json/list").then((response) => response.json());
const target = targets.find((item) => item.type === "page");
if (!target) throw new Error("No Chrome page target found.");
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve, reject) => { ws.addEventListener("open", resolve, { once: true }); ws.addEventListener("error", reject, { once: true }); });
let nextId = 1;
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
  const id = nextId++;
  return new Promise((resolve, reject) => { pending.set(id, { resolve, reject }); ws.send(JSON.stringify({ id, method, params })); });
}
async function evaluate(expression) {
  const result = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
  if (result.exceptionDetails) throw new Error(result.exceptionDetails.text + " " + JSON.stringify(result.exceptionDetails.exception));
  return result.result.value;
}
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
async function waitFor(expression, timeoutMs = 20000) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    if (await evaluate(expression)) return;
    await delay(100);
  }
  throw new Error("Timed out waiting for: " + expression);
}
async function screenshot(name) {
  const result = await send("Page.captureScreenshot", { format: "png", fromSurface: true, captureBeyondViewport: false });
  const file = path.join(OUT, name);
  await fs.writeFile(file, Buffer.from(result.data, "base64"));
  return file;
}
function completeOrder(save, order, score, roundId) {
  return completeSceneOrder(save, { roundId, orderId: order.id, rarity: order.rarity ?? "normal", score, price: 10, elapsedMs: 60000, appliedAt: "2026-12-10T00:00:00.000Z" });
}
await send("Page.enable");
await send("Runtime.enable");
await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
await send("Page.navigate", { url: BASE_URL });
await waitFor("typeof globalThis.__furnaceFireAutomation__ !== 'undefined'");
await evaluate("localStorage.clear(); true");
await send("Page.reload", { ignoreCache: true });
await waitFor("typeof globalThis.__furnaceFireAutomation__ !== 'undefined'");
await delay(1500);
let save = createInitialSaveData();
save.introSeen = true;
for (const sceneId of ["lantern-street", "ancient-temple", "farmstead"]) {
  getSceneOrders(sceneId).forEach((order, index) => { save = completeOrder(save, order, 100, "b09-" + sceneId + "-" + index); });
}
await evaluate("globalThis.__furnaceFireAutomation__.loadSaveDataForAutomation(" + JSON.stringify(save) + ")");
await delay(500);
const actions = [];
await evaluate("globalThis.__furnaceFireAutomation__.openSceneOrders('embroidery-workshop')");
await delay(500);
actions.push({ name: "embroidery-orders", image: path.relative(ROOT, await screenshot("30-b09-embroidery-orders.png")) });
const embroideryOrder = getSceneOrders("embroidery-workshop")[0];
await evaluate("globalThis.__furnaceFireAutomation__.selectSceneOrder(" + JSON.stringify(embroideryOrder.id) + ")");
await delay(500);
actions.push({ name: "embroidery-order-intro", image: path.relative(ROOT, await screenshot("31-b09-embroidery-order-intro.png")) });
getSceneOrders("embroidery-workshop").forEach((order, index) => { save = completeOrder(save, order, 100, "b09-embroidery-" + index); });
await evaluate("globalThis.__furnaceFireAutomation__.loadSaveDataForAutomation(" + JSON.stringify(save) + ")");
await delay(500);
await evaluate("globalThis.__furnaceFireAutomation__.openSceneOrders('ferry-crossing')");
await delay(500);
actions.push({ name: "ferry-orders", image: path.relative(ROOT, await screenshot("32-b09-ferry-orders.png")) });
const ferryOrders = getSceneOrders("ferry-crossing");
save = completeOrder(save, ferryOrders[0], 100, "b09-ferry-unlock");
await evaluate("globalThis.__furnaceFireAutomation__.loadSaveDataForAutomation(" + JSON.stringify(save) + ")");
await delay(500);
await evaluate("globalThis.__furnaceFireAutomation__.openSceneOrders('ferry-crossing')");
await delay(500);
const ferryOrder = ferryOrders[1];
await evaluate("globalThis.__furnaceFireAutomation__.selectSceneOrder(" + JSON.stringify(ferryOrder.id) + ")");
await delay(500);
actions.push({ name: "ferry-order-intro", image: path.relative(ROOT, await screenshot("33-b09-ferry-order-intro.png")) });
const evidence = { actions, consoleErrors, exceptions, save: JSON.parse(serialize(save)) };
await fs.writeFile(path.join(OUT, "b09-scene-wares-evidence.json"), JSON.stringify(evidence, null, 2));
console.log(JSON.stringify({ ok: exceptions.length === 0, actions: actions.length, consoleErrors: consoleErrors.length, exceptions: exceptions.length }, null, 2));
ws.close();
