import fs from "node:fs/promises";
import path from "node:path";
import {
  claimSceneChest,
  completeSceneOrder,
  createInitialSaveData,
  serialize,
} from "../game/assets/scripts/core/save.ts";
import { SCENE_ORDERS, getSceneOrders } from "../game/assets/scripts/data/scenes.ts";

const ROOT = process.cwd();
const OUT = process.env.CAPTURE_OUT ? path.resolve(ROOT, process.env.CAPTURE_OUT) : path.join(ROOT, "docs/validation/evidence/2026-12-08-scene-orders/web");
const BASE_URL = process.env.CAPTURE_BASE_URL || "http://127.0.0.1:8765/index.html";
const CDP_PORT = process.env.CDP_PORT || "9222";
await fs.mkdir(OUT, { recursive: true });

const version = await fetch(`http://127.0.0.1:${CDP_PORT}/json/version`).then((response) => response.json());
const targets = await fetch(`http://127.0.0.1:${CDP_PORT}/json/list`).then((response) => response.json());
const target = targets.find((item) => item.type === "page");
if (!target) throw new Error("No Chrome page target found.");
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve, reject) => {
  ws.addEventListener("open", resolve, { once: true });
  ws.addEventListener("error", reject, { once: true });
});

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
  if (message.method === "Runtime.consoleAPICalled" && message.params.type === "error") {
    consoleErrors.push(message.params.args.map((arg) => arg.value ?? arg.description ?? "").join(" "));
  }
  if (message.method === "Runtime.exceptionThrown") exceptions.push(message.params.exceptionDetails);
});

function send(method, params = {}) {
  const id = nextId++;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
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

async function probe() {
  return evaluate(`(() => {
    const api = globalThis.__furnaceFireAutomation__;
    const state = api?.getState?.();
    const save = api?.getSaveData?.();
    return {
      screen: api?.getScreen?.(),
      state: state ? { state: state.state, orderId: state.orderId, progress: state.progress, coreHp: state.coreHp, coreMaxHp: state.coreMaxHp, balls: state.balls, score: state.score, result: state.result } : null,
      save: save ? { coins: save.coins, fragments: save.fragments, currentSceneId: save.sceneProgress.currentSceneId, unlockedSceneIds: save.sceneProgress.unlockedSceneIds, completedOrderIds: save.sceneProgress.completedOrderIds, chestClaims: Object.keys(save.chestClaims), equipment: save.equipment, tutorialHintsSeen: save.tutorialHintsSeen } : null,
      performance: api?.getPerformanceStats?.() ?? null,
    };
  })()`);
}

const evidence = { runtimeContext: { projectPath: path.join(ROOT, "game/build/web-mobile"), projectType: "web-mobile", browser: version.Browser, viewport: { width: 390, height: 844, deviceScaleFactor: 2 } }, actions: [] };
async function record(name, expression, file) {
  const value = expression ? await evaluate(expression) : undefined;
  await delay(500);
  const state = await probe();
  const image = await screenshot(file);
  evidence.actions.push({ name, value, state, image: path.relative(ROOT, image) });
  return state;
}

async function seedSave(save) {
  await evaluate(`globalThis.__furnaceFireAutomation__.loadSaveDataForAutomation(${JSON.stringify(save)})`);
  await delay(500);
}

function completeOrder(save, order, score, roundId, elapsedMs = 60000) {
  return completeSceneOrder(save, { roundId, orderId: order.id, rarity: order.rarity ?? "normal", score, price: 10, elapsedMs, appliedAt: "2026-12-08T00:00:00.000Z" });
}

await send("Page.enable");
await send("Runtime.enable");
await send("Log.enable");
await send("Network.enable");
await send("Network.setCacheDisabled", { cacheDisabled: true });
await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
await send("Page.navigate", { url: BASE_URL });
await waitFor("typeof globalThis.__furnaceFireAutomation__ !== 'undefined'");
await evaluate("localStorage.clear(); true");
await send("Page.reload", { ignoreCache: true });
await waitFor("typeof globalThis.__furnaceFireAutomation__ !== 'undefined'");
await delay(500);

await delay(4000);
await record("intro", null, "01-intro.png");
await record("scene-hub", "globalThis.__furnaceFireAutomation__.skipIntro()", "02-scene-hub.png");
await record("shop", "globalThis.__furnaceFireAutomation__.enterShop()", "02b-shop.png");
await record("current-scene-orders", "globalThis.__furnaceFireAutomation__.openCurrentSceneOrders()", "02c-current-scene-orders.png");
const introSave = createInitialSaveData();
introSave.introSeen = true;
introSave.unlockedToolIds = ["split-hammer", "gold-chisel", "official-mold", "bellows"];
await seedSave(introSave);
await record("scene-orders", "globalThis.__furnaceFireAutomation__.openSceneOrders('lantern-street')", "03-scene-orders.png");
const firstOrder = SCENE_ORDERS[0];
await record("order-intro", `globalThis.__furnaceFireAutomation__.selectSceneOrder(${JSON.stringify(firstOrder.id)})`, "04-order-intro.png");
await record("tool-select", "globalThis.__furnaceFireAutomation__.confirmOrder()", "05-tool-select.png");
await record("round-start", "globalThis.__furnaceFireAutomation__.confirmTool()", "06-round-start.png");
await record("battle-playing", "globalThis.__furnaceFireAutomation__.simulate(5, true, true, true)", "07-battle-playing.png");
await record("paused", "globalThis.__furnaceFireAutomation__.togglePause()", "07b-paused.png");
await record("resumed", "globalThis.__furnaceFireAutomation__.togglePause()", "07c-resumed.png");
let choiceState = await probe();
for (let index = 0; index < 18 && choiceState.state?.state !== "Choice"; index++) {
  await evaluate("globalThis.__furnaceFireAutomation__.simulate(5, true, false, true)");
  await delay(200);
  choiceState = await probe();
}
await record("choice", null, "08-choice.png");
await record("after-choice", "(() => { const api = globalThis.__furnaceFireAutomation__; const state = api.getState(); if (state?.state === 'Choice') api.chooseCard(state.offeredCardIds[0]); return api.simulate(10, true, true, true); })()", "09-after-choice.png");
let settlementState = await probe();
for (let index = 0; index < 18 && settlementState.screen !== "Settlement"; index++) {
  await evaluate("globalThis.__furnaceFireAutomation__.simulate(5, true, true, true)");
  await delay(200);
  settlementState = await probe();
}
await record("settlement", null, "09b-settlement.png");

await seedSave(introSave);
await record("fail-orders", "globalThis.__furnaceFireAutomation__.openSceneOrders('lantern-street')", "09c-fail-orders.png");
await record("fail-order-intro", `globalThis.__furnaceFireAutomation__.selectSceneOrder(${JSON.stringify(firstOrder.id)})`, "09d-fail-order-intro.png");
await record("fail-tool-select", "globalThis.__furnaceFireAutomation__.confirmOrder()", "09e-fail-tool-select.png");
await record("fail-round-start", "globalThis.__furnaceFireAutomation__.confirmTool()", "09f-fail-round-start.png");
let failState = await probe();
for (let index = 0; index < 18 && failState.screen !== "Settlement"; index++) {
  await evaluate("globalThis.__furnaceFireAutomation__.simulate(10, false, true, true)");
  await delay(200);
  failState = await probe();
}
await record("fail-settlement", null, "09g-fail-settlement.png");

let firstSceneComplete = createInitialSaveData();
firstSceneComplete.introSeen = true;
getSceneOrders("lantern-street").forEach((order, index) => {
  firstSceneComplete = completeOrder(firstSceneComplete, order, 100, `capture-lantern-${index}`);
});
await seedSave(firstSceneComplete);
await record("next-scene-unlocked", "globalThis.__furnaceFireAutomation__.openSceneHub()", "10-next-scene-unlocked.png");
await record("scene-orders-complete", "globalThis.__furnaceFireAutomation__.openSceneOrders('lantern-street')", "11-scene-orders-complete.png");
await record("inventory", "globalThis.__furnaceFireAutomation__.openSceneInventory('lantern-street')", "12-inventory.png");
await record("chest-opened", "globalThis.__furnaceFireAutomation__.claimSceneChest('lantern-street', 375)", "13-chest-opened.png");
const claimedItemId = await evaluate("globalThis.__furnaceFireAutomation__.getSaveData().chestClaims['lantern-street:375'].itemId");
await record("equipped", `globalThis.__furnaceFireAutomation__.equipChestItem(${JSON.stringify(claimedItemId)})`, "13b-equipped.png");
await record("codex-25", "globalThis.__furnaceFireAutomation__.showCodex()", "14-codex-25.png");
await send("Input.dispatchMouseEvent", { type: "mousePressed", x: 238, y: 188, button: "left", clickCount: 1 });
await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: 238, y: 188, button: "left", clickCount: 1 });
await record("codex-sets", null, "14b-codex-sets.png");

let bossReady = createInitialSaveData();
bossReady.introSeen = true;
getSceneOrders("lantern-street").forEach((order, index) => {
  bossReady = completeOrder(bossReady, order, 100, `capture-boss-lantern-${index}`);
});
getSceneOrders("ancient-temple").slice(0, 4).forEach((order, index) => {
  bossReady = completeOrder(bossReady, order, 95, `capture-boss-temple-${index}`);
});
await seedSave(bossReady);
await record("boss-orders", "globalThis.__furnaceFireAutomation__.openSceneOrders('ancient-temple')", "15-boss-orders.png");
const bossOrder = getSceneOrders("ancient-temple")[4];
await record("boss-order-intro", `globalThis.__furnaceFireAutomation__.selectSceneOrder(${JSON.stringify(bossOrder.id)})`, "16-boss-order-intro.png");
await record("boss-tool-select", "globalThis.__furnaceFireAutomation__.confirmOrder()", "17-boss-tool-select.png");
await record("boss-round-start", "globalThis.__furnaceFireAutomation__.confirmTool()", "18-boss-round-start.png");
let bossState = await probe();
for (let index = 0; index < 120 && !["BossIntro", "Boss"].includes(bossState.state?.state); index++) {
  await evaluate("globalThis.__furnaceFireAutomation__.simulate(1, true, true, true)");
  await delay(120);
  bossState = await probe();
}
await record("boss-peak", null, "19-boss-peak.png");

evidence.consoleErrors = consoleErrors;
evidence.exceptions = exceptions;
evidence.final = await probe();
await fs.writeFile(path.join(OUT, "evidence.json"), JSON.stringify(evidence, null, 2));
console.log(JSON.stringify({ ok: exceptions.length === 0, actions: evidence.actions.length, consoleErrors: consoleErrors.length, exceptions: exceptions.length, output: path.relative(ROOT, OUT) }, null, 2));
ws.close();
