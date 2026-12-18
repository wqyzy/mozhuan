import fs from "node:fs/promises";
import path from "node:path";
import { SCENES, SCENE_ORDERS } from "../game/assets/scripts/data/scenes.ts";

const ROOT = process.cwd();
const OUT = path.join(ROOT, process.env.EVIDENCE_DIR ?? "docs/validation/evidence/2026-12-15-combat-rework");
const PAGES = path.join(OUT, "pages");
await fs.mkdir(PAGES, { recursive: true });
const cdpPort = process.env.CDP_PORT ?? "9333";
const baseUrl = process.env.WEB_URL ?? "http://127.0.0.1:8766/index.html";
const version = await fetch(`http://127.0.0.1:${cdpPort}/json/version`).then((response) => response.json());
const target = (await fetch(`http://127.0.0.1:${cdpPort}/json/list`).then((response) => response.json())).find((item) => item.type === "page");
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
async function waitFor(expression, timeoutMs = 20000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (await evaluate(expression)) return;
    await delay(100);
  }
  throw new Error("timeout " + expression);
}
const initializedExpression = "(() => { const scene = cc.director.getScene(); const game = scene?.children?.[0]?.components?.find((component) => component.saveData); return Boolean(game?.initialized); })()";
async function reloadPage() {
  await send("Page.reload", { ignoreCache: true });
  // Wait for the old execution context to disappear, then for the full async asset load. Automation is exposed before initialized.
  await waitFor("typeof globalThis.__furnaceFireAutomation__ === 'undefined'", 10000);
  await waitFor("typeof globalThis.__furnaceFireAutomation__ !== 'undefined'");
  await waitFor(initializedExpression, 30000);
  await delay(250);
  await evaluate("globalThis.__furnaceFireAutomation__.setPaused(true); true");
}

async function shot(name) {
  const result = await send("Page.captureScreenshot", { format: "png", fromSurface: true, captureBeyondViewport: false });
  const file = path.join(PAGES, name);
  await fs.writeFile(file, Buffer.from(result.data, "base64"));
  return file;
}
async function probe() {
  return evaluate(`(() => {
    const api = globalThis.__furnaceFireAutomation__;
    const game = cc.director.getScene().children[0].components.find((component) => component.saveData);
    const view = game?.grayboxView;
    const labels = [];
    const walk = (node) => {
      if (!node) return;
      const label = node.getComponent?.("cc.Label");
      if (label?.string) labels.push(label.string);
      for (const child of node.children ?? []) walk(child);
    };
    walk(cc.director.getScene());
    const hudLabels = (view?.hudLabels ?? []).map((label) => ({
      text: label.string,
      fontSize: label.fontSize,
      x: label.node.position.x,
      y: label.node.position.y,
      active: label.node.activeInHierarchy,
      color: label.color?.toHEX ? "#" + label.color.toHEX() : null,
    }));
    const ui = view?.uiRoot;
    const strip = ui?.getChildByName?.("CombatHud");
    const stripTransform = strip?.getComponent?.("cc.UITransform");
    const render = api?.getRenderState?.();
    const bricks = render?.bricks ?? [];
    const brickTop = bricks.length ? Math.max(...bricks.map((brick) => brick.y + brick.height / 2)) : null;
    const stripBottom = strip ? strip.position.y - (stripTransform?.height ?? 0) / 2 : null;
    const hintNode = view?.hudHintLabel?.node;
    return {
      screen: api?.getScreen?.(),
      state: api?.getState?.() ?? null,
      hudLabels,
      labels: [...new Set(labels)],
      strip: strip ? { y: strip.position.y, width: stripTransform?.width ?? null, height: stripTransform?.height ?? null, bottom: stripBottom } : null,
      hint: hintNode ? { x: hintNode.position.x, y: hintNode.position.y, active: hintNode.activeInHierarchy, text: view.hudHintLabel.string } : null,
      brickTop,
      stripGap: stripBottom != null && brickTop != null ? stripBottom - brickTop : null,
    };
  })()`);
}
function assertHud(snapshot, label) {
  if (!snapshot.hudLabels || snapshot.hudLabels.length !== 7) throw new Error(label + ": expected 7 HUD labels, got " + JSON.stringify(snapshot.hudLabels));
  const texts = snapshot.hudLabels.map((entry) => entry.text);
  if (texts[0] !== "余时" || !/^\d{2}:\d{2}$/.test(texts[1])) throw new Error(label + ": time HUD invalid " + JSON.stringify(texts));
  if (texts[2] !== "余命" || !/[●○]/.test(texts[3])) throw new Error(label + ": lives HUD invalid " + JSON.stringify(texts));
  if (!texts[4].includes("任一")) throw new Error(label + ": win-route caption missing " + texts[4]);
  if (!texts[5].startsWith("清砖 ") || !texts[6].startsWith("击核 ")) throw new Error(label + ": goal HUD invalid " + JSON.stringify(texts));
  if (snapshot.stripGap == null || snapshot.stripGap <= 0) throw new Error(label + ": HUD overlaps bricks " + JSON.stringify({ strip: snapshot.strip, brickTop: snapshot.brickTop }));
  if (!snapshot.hint?.active || snapshot.hint.y >= snapshot.brickTop) throw new Error(label + ": hint is not below bricks " + JSON.stringify(snapshot.hint));
}
async function loadUnlocked() {
  await evaluate(`(() => {
    const api = globalThis.__furnaceFireAutomation__;
    const save = api.getSaveData();
    save.introSeen = true;
    save.coins = 999;
    save.sceneProgress.unlockedSceneIds = ${JSON.stringify(SCENES.map((scene) => scene.id))};
    save.sceneProgress.completedOrderIds = ${JSON.stringify(SCENE_ORDERS.map((order) => order.id))};
    save.sceneProgress.currentSceneId = ${JSON.stringify(SCENES[0].id)};
    save.equipment = { ballItemId: null, paddleItemId: null };
    save.settings.reducedEffects = true;
    save.tutorialHintsSeen = ["drag", "core", "card", "heavy", "eye", "rebound", "drop"];
    api.loadSaveDataForAutomation(save);
    return true;
  })()`);
  await delay(250);
}
async function startLevel(order, seconds) {
  await reloadPage();
  await loadUnlocked();
  await evaluate(`(() => { const api = globalThis.__furnaceFireAutomation__; api.startOrder(${JSON.stringify(order.id)}); return true; })()`);
  await waitFor("globalThis.__furnaceFireAutomation__.getScreen() === 'Round'");
  await delay(120);
  await evaluate(`globalThis.__furnaceFireAutomation__.simulate(${seconds}, true, true, false); true`);
  await evaluate(`(() => { const api = globalThis.__furnaceFireAutomation__; const state = api.getState(); if (state?.state === "Choice") api.chooseCard(state.offeredCardIds[0]); return true; })()`);
  await evaluate(`(() => { const api = globalThis.__furnaceFireAutomation__; const game = cc.director.getScene().children[0].components.find((component) => component.saveData); game.grayboxView.showRound(api.getState(), api.getRenderState(), game.roundNumber); game.grayboxView.updateHud(api.getState()); return true; })()`);
  await delay(200);
}

await send("Page.enable");
await send("Runtime.enable");
await send("Network.enable");
await send("Network.setCacheDisabled", { cacheDisabled: true });
await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, screenWidth: 390, screenHeight: 844, deviceScaleFactor: 2, mobile: true });
await send("Page.navigate", { url: baseUrl });
await waitFor("typeof globalThis.__furnaceFireAutomation__ !== 'undefined'");
await evaluate("localStorage.clear(); true");
await send("Page.reload", { ignoreCache: true });
await waitFor("typeof globalThis.__furnaceFireAutomation__ === 'undefined'", 10000);
await waitFor("typeof globalThis.__furnaceFireAutomation__ !== 'undefined'");
await waitFor(initializedExpression, 30000);
await delay(250);
await evaluate("globalThis.__furnaceFireAutomation__.setPaused(true); true");
await loadUnlocked();
await waitFor("globalThis.__furnaceFireAutomation__.getScreen() === 'Home'");
await delay(300);
consoleErrors.length = 0;
exceptions.length = 0;
const captures = [];
const levels = [
  [SCENE_ORDERS[0], 3.6, "p10-level01-double-lantern.png"],
  [SCENE_ORDERS[5], 4.5, "p10-level06-hourglass.png"],
  [SCENE_ORDERS[9], 4.5, "p10-level10-boss-twin-towers.png"],
  [SCENE_ORDERS[16], 4.5, "p10-level17-gatehouse.png"],
  [SCENE_ORDERS[24], 4.5, "p10-level25-final-furnace.png"],
];
for (const [order, seconds, name] of levels) {
  await startLevel(order, seconds);
  const before = await probe();
  assertHud(before, name);
  const file = await shot(name);
  captures.push({ name, file: path.relative(ROOT, file), probe: before });
  console.log(name, before.state?.brickPatternName, before.hudLabels.map((entry) => entry.text).join(" | "));
}

// Urgent-time and last-life state on a mid-campaign layout.
await startLevel(SCENE_ORDERS[11], 4);
await evaluate(`(() => {
  const api = globalThis.__furnaceFireAutomation__;
  const game = cc.director.getScene().children[0].components.find((component) => component.saveData);
  const simulation = game.simulation;
  simulation.elapsedMs = simulation.order.goal.timeLimitHard * 1000 - 23000;
  simulation.fireLeft = 1;
  game.grayboxView.showRound(simulation.snapshot, api.getRenderState(), game.roundNumber);
  game.grayboxView.updateHud(simulation.snapshot);
  return true;
})()`);
await delay(250);
const urgent = await probe();
assertHud(urgent, "p10-urgent-low-lives.png");
if (urgent.state?.fireLeft !== 1) throw new Error("urgent state did not set last life");
if ((urgent.hudLabels[1].color ?? "").toLowerCase() !== "#c46b4e" || (urgent.hudLabels[3].color ?? "").toLowerCase() !== "#c46b4e") throw new Error("urgent time/lives are not highlighted: " + JSON.stringify(urgent.hudLabels));
const urgentFile = await shot("p10-urgent-low-lives.png");
captures.push({ name: "p10-urgent-low-lives.png", file: path.relative(ROOT, urgentFile), probe: urgent });
console.log("p10-urgent-low-lives.png", urgent.hudLabels.map((entry) => entry.text + ":" + entry.color).join(" | "));

// Updated order rules copy (normal and Boss).
for (const [order, name] of [[SCENE_ORDERS[0], "p07-order-rules.png"], [SCENE_ORDERS[9], "p07-boss-rules.png"]]) {
  await reloadPage();
  await loadUnlocked();
  await evaluate(`globalThis.__furnaceFireAutomation__.openSceneOrders(${JSON.stringify(order.sceneId)}); true`);
  await waitFor("globalThis.__furnaceFireAutomation__.getScreen() === 'SceneOrders'");
  await evaluate(`globalThis.__furnaceFireAutomation__.selectSceneOrder(${JSON.stringify(order.id)}); true`);
  await waitFor("globalThis.__furnaceFireAutomation__.getScreen() === 'OrderIntro'");
  await delay(250);
  const before = await probe();
  const required = order.goal.type === "boss" ? "先破 12 块护盾，再清空砖块" : "清空全部砖块，或击核达标";
  if (!before.labels.some((text) => text.includes(required))) throw new Error(name + ": new rules copy missing " + JSON.stringify(before.labels));
  const file = await shot(name);
  captures.push({ name, file: path.relative(ROOT, file), probe: before });
  console.log(name, before.labels.filter((text) => text.includes("清空") || text.includes("任一") || text.includes("击核")).join(" | "));
}

// Play the opening level with the same automated paddle policy as the simulation probes.
await startLevel(SCENE_ORDERS[0], 2.6);
for (let index = 0; index < 88; index++) {
  const screen = await evaluate("globalThis.__furnaceFireAutomation__.getScreen()");
  if (screen !== "Round") break;
  await evaluate("globalThis.__furnaceFireAutomation__.simulate(2, true, true, false); true");
}
await delay(350);
const settlement = await probe();
if (settlement.screen !== "Settlement" || settlement.state?.result !== "clear") {
  throw new Error("auto play did not reach a clear settlement: " + JSON.stringify({ screen: settlement.screen, result: settlement.state?.result }));
}
console.log("settlement", settlement.screen, settlement.state?.result, settlement.state?.coreHits, settlement.state?.bricksRemaining);
const settlementFile = await shot("p16-win-by-core.png");
captures.push({ name: "p16-win-by-core.png", file: path.relative(ROOT, settlementFile), probe: settlement });

const evidence = {
  collectedAt: new Date().toISOString(),
  viewport: { width: 390, height: 844, deviceScaleFactor: 2 },
  build: { indexHtmlUpdatedAt: (await fs.stat(path.join(ROOT, "game/build/web-mobile/index.html"))).mtime.toISOString() },
  automation: { pausedForDeterministicScreens: true },
  consoleErrors,
  exceptions,
  captures,
};
await fs.writeFile(path.join(OUT, "evidence.json"), JSON.stringify(evidence, null, 2));
console.log("consoleErrors", consoleErrors.length, "exceptions", exceptions.length);
if (consoleErrors.length || exceptions.length) throw new Error("Runtime errors captured");
console.log("captured", captures.length, "screens ->", PAGES);
ws.close();
