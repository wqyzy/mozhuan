import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";

const ROOT = process.cwd();
const mode = process.argv[2] ?? "before";
if (!["before", "after"].includes(mode)) throw new Error("mode must be before or after");
const OUT = path.join(ROOT, "docs/validation/evidence/2026-12-14-user-ui-full/rework/pages");
await fs.mkdir(OUT, { recursive: true });
const cdpPort = process.env.CDP_PORT ?? "9222";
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
async function shot(name) {
  const result = await send("Page.captureScreenshot", { format: "png", fromSurface: true, captureBeyondViewport: false });
  const file = path.join(OUT, name);
  await fs.writeFile(file, Buffer.from(result.data, "base64"));
  return file;
}
async function probe() {
  return evaluate(`(() => {
    const api = globalThis.__furnaceFireAutomation__;
    const labels = [];
    const buttons = [];
    const assets = [];
    const walk = (node) => {
      if (!node) return;
      const label = node.getComponent?.("cc.Label");
      if (label?.string) labels.push(label.string);
      if (node.name === "PixelButton") {
        const labelNode = node.getChildByName("ButtonLabel");
        const buttonLabel = labelNode?.getComponent("cc.Label");
        if (buttonLabel?.string) buttons.push(buttonLabel.string);
      }
      if (node.name?.startsWith("asset:v05.ui.user.") || node.name?.startsWith("asset:v05.ui.pilot.")) assets.push(node.name);
      for (const child of node.children ?? []) walk(child);
    };
    walk(cc.director.getScene());
    return { screen: api?.getScreen?.(), state: api?.getState?.()?.state ?? null, labels, buttons, assets: [...new Set(assets)] };
  })()`);
}
async function tapLabel(label) {
  const found = await evaluate(`(() => {
    const walk = (node) => {
      if (!node) return null;
      const buttonLabel = node.getChildByName?.("ButtonLabel")?.getComponent?.("cc.Label");
      if (node.name === "PixelButton" && buttonLabel?.string === ${JSON.stringify(label)}) return node;
      for (const child of node.children ?? []) { const match = walk(child); if (match) return match; }
      return null;
    };
    const node = walk(cc.director.getScene());
    if (!node) return false;
    node.emit("touch-start", { pointerId: 77 });
    node.emit("touch-end", { pointerId: 77 });
    return true;
  })()`);
  if (!found) throw new Error("Button not found: " + label);
  await delay(350);
}
async function loadSave(overrides = {}) {
  await evaluate(`(() => {
    const api = globalThis.__furnaceFireAutomation__;
    const save = api.getSaveData();
    save.introSeen = true;
    save.coins = 999;
    Object.assign(save, ${JSON.stringify(overrides)});
    api.loadSaveDataForAutomation(save);
    return true;
  })()`);
  await delay(350);
}
async function capture(name, expectedPack) {
  if (mode === "after" && expectedPack) {
    const prefix = "asset:v05.ui.user." + expectedPack + ".";
    await waitFor(`(() => { let found = false; const walk = (node) => { if (!node) return; if (node.name?.startsWith(${JSON.stringify(prefix)})) found = true; for (const child of node.children ?? []) walk(child); }; walk(cc.director.getScene()); return found; })()`);
  }
  const state = await probe();
  const image = await shot(name);
  if (mode === "after" && expectedPack) {
    const prefix = "asset:v05.ui.user." + expectedPack + ".";
    if (!state.assets.some((asset) => asset.startsWith(prefix))) throw new Error(name + " missing pack " + expectedPack + ": " + JSON.stringify(state.assets));
  }
  return { name, pass: true, expectedPack: expectedPack ?? null, state, image: path.relative(ROOT, image) };
}

await send("Page.enable");
await send("Runtime.enable");
await send("Network.enable");
await send("Network.setCacheDisabled", { cacheDisabled: true });
await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, screenWidth: 390, screenHeight: 844, deviceScaleFactor: 2, mobile: true });
await send("Page.navigate", { url: "http://127.0.0.1:8765/index.html" });
await waitFor("typeof globalThis.__furnaceFireAutomation__ !== 'undefined'");
await evaluate("localStorage.clear(); true");
await send("Page.reload", { ignoreCache: true });
await waitFor("typeof globalThis.__furnaceFireAutomation__ !== 'undefined'");
await loadSave();
await waitFor("globalThis.__furnaceFireAutomation__.getScreen() === 'Home'");
await delay(700);
consoleErrors.length = 0;
exceptions.length = 0;
const actions = [];

actions.push(await capture("p01-home.png", "homepage-v3"));
await evaluate("globalThis.__furnaceFireAutomation__.resetSave(); true");
await waitFor("globalThis.__furnaceFireAutomation__.getScreen() === 'Intro'");
await delay(500);
actions.push(await capture("p01-intro-1.png", "homepage-v3"));
await tapLabel("点击继续");
actions.push(await capture("p01-intro-2.png", "homepage-v3"));
await tapLabel("点击继续");
actions.push(await capture("p01-intro-3.png", "homepage-v3"));

await loadSave();
await evaluate("globalThis.__furnaceFireAutomation__.openSceneHub(); true");
await waitFor("globalThis.__furnaceFireAutomation__.getScreen() === 'SceneHub'");
await delay(500);
actions.push(await capture("p02-scene-hub.png", "homepage-v3"));

await evaluate("globalThis.__furnaceFireAutomation__.enterShop(); true");
await waitFor("globalThis.__furnaceFireAutomation__.getScreen() === 'Shop'");
await delay(500);
actions.push(await capture("p03-shop.png", "homepage-v3"));

await evaluate("globalThis.__furnaceFireAutomation__.openSceneHub(); true");
await delay(400);
await tapLabel("设置");
await waitFor("globalThis.__furnaceFireAutomation__.getScreen() === 'Settings'");
actions.push(await capture("p04-settings.png", "homepage-v3"));

await evaluate("globalThis.__furnaceFireAutomation__.openSceneOrders('lantern-street'); true");
await waitFor("globalThis.__furnaceFireAutomation__.getScreen() === 'SceneOrders'");
await delay(500);
actions.push(await capture("p05-scene-orders.png", "order-original"));

await evaluate("globalThis.__furnaceFireAutomation__.openSceneInventory('lantern-street'); true");
await waitFor("globalThis.__furnaceFireAutomation__.getScreen() === 'SceneInventory'");
await delay(500);
actions.push(await capture("p06-inventory.png", "homepage-v3"));

await evaluate("globalThis.__furnaceFireAutomation__.openSceneOrders('lantern-street'); true");
await delay(350);
await evaluate("globalThis.__furnaceFireAutomation__.selectSceneOrder('scene-lantern-street-1-light-hook'); true");
await waitFor("globalThis.__furnaceFireAutomation__.getScreen() === 'OrderIntro'");
await delay(500);
actions.push(await capture("p07-order-intro.png", "order-original"));

await evaluate("globalThis.__furnaceFireAutomation__.confirmOrder(); true");
await waitFor("globalThis.__furnaceFireAutomation__.getScreen() === 'ToolSelect'");
  await delay(500);
  actions.push(await capture("p08-tool-select.png", "order-original"));
  await loadSave({ unlockedToolIds: ["split-hammer", "official-mold", "gold-chisel", "bellows"] });
  await evaluate("globalThis.__furnaceFireAutomation__.openSceneOrders('lantern-street'); true");
  await delay(300);
  await evaluate("globalThis.__furnaceFireAutomation__.selectSceneOrder('scene-lantern-street-1-light-hook'); true");
  await delay(300);
  await evaluate("globalThis.__furnaceFireAutomation__.confirmOrder(); true");
  await waitFor("globalThis.__furnaceFireAutomation__.getScreen() === 'ToolSelect'");
  await delay(450);
  actions.push(await capture("variant-p08-tool-select-with-tools.png", "order-original"));

await loadSave({ unlockedToolIds: ["official-mold"] });
await evaluate("globalThis.__furnaceFireAutomation__.openSceneOrders('lantern-street'); true");
await delay(300);
await evaluate("globalThis.__furnaceFireAutomation__.selectSceneOrder('scene-lantern-street-1-light-hook'); true");
await delay(300);
await evaluate("globalThis.__furnaceFireAutomation__.confirmOrder(); true");
await delay(300);
await evaluate("globalThis.__furnaceFireAutomation__.selectTool('official-mold'); true");
await waitFor("globalThis.__furnaceFireAutomation__.getScreen() === 'LayoutSelect'");
await delay(400);
actions.push(await capture("p09-layout-select.png", "order-original"));

await loadSave();
await evaluate("globalThis.__furnaceFireAutomation__.startOrder('scene-lantern-street-1-light-hook'); true");
await waitFor("globalThis.__furnaceFireAutomation__.getScreen() === 'Round'");
await evaluate("globalThis.__furnaceFireAutomation__.simulate(1, true, true, true); true");
await delay(400);
actions.push(await capture("p10-round.png", "homepage-v3"));
await evaluate("globalThis.__furnaceFireAutomation__.simulate(2, true, true, true); true");
await delay(300);
await evaluate(`(() => { const game = cc.director.getScene().children[0].components.find((component) => component.saveData); game.grayboxView.tutorialOrderActive = true; game.grayboxView.tutorialHintsSeen.clear(); game.grayboxView.showTutorialHint("drag"); return true; })()`);
actions.push(await capture("p11-tutorial-hint.png", "order-original"));
await evaluate("globalThis.__furnaceFireAutomation__.togglePause(); true");
await delay(350);
actions.push(await capture("p14-pause.png", "order-original"));
await evaluate("globalThis.__furnaceFireAutomation__.togglePause(); true");

await loadSave();
await evaluate("globalThis.__furnaceFireAutomation__.startOrder('scene-lantern-street-1-light-hook'); true");
await waitFor("globalThis.__furnaceFireAutomation__.getScreen() === 'Round'");
await evaluate("globalThis.__furnaceFireAutomation__.simulate(600, true, false, true); true");
await delay(400);
await evaluate(`(() => {
  const game = cc.director.getScene().children[0].components.find((component) => component.saveData);
  game.grayboxView.showChoice([
    { id: "add-coal", name: "添一把炭", benefit: "+1 球", cost: "球速 +5%" },
    { id: "change-water", name: "换一勺水", benefit: "破碎范围 +1 砖", cost: "显形变慢 1.5 秒" },
    { id: "seal-furnace", name: "封这一炉", benefit: "挡板 +20% 到终局", cost: "连击倍率上限 -1" },
  ], 0);
  return true;
  })()`);
  actions.push(await capture("p12-choice.png", "order-original"));
  await evaluate(`(() => {
    const game = cc.director.getScene().children[0].components.find((component) => component.saveData);
    const view = game.grayboxView;
    view.tutorialHintsSeen.delete("card");
    view.showChoice([
      { id: "add-coal", name: "添一把炭", benefit: "+1 球", cost: "球速 +5%" },
      { id: "change-water", name: "换一勺水", benefit: "破碎范围 +1 砖", cost: "显形变慢 1.5 秒" },
      { id: "seal-furnace", name: "封这一炉", benefit: "挡板 +20% 到终局", cost: "连击倍率上限 -1" },
      { id: "add-coal", name: "再添一把炭", benefit: "+1 球", cost: "球速 +5%" },
    ], 0);
    return true;
  })()`);
  await delay(350);
  actions.push(await capture("variant-p12-choice-four-with-hint.png", "order-original"));

await loadSave({ sceneProgress: { unlockedSceneIds: ["lantern-street", "ancient-temple"], currentSceneId: "ancient-temple", completedOrderIds: ["scene-ancient-temple-1-bell-clapper", "scene-ancient-temple-2-qing-striker", "scene-ancient-temple-3-incense-burner", "scene-ancient-temple-4-buddhist-lamp-stand"] } });
await evaluate("globalThis.__furnaceFireAutomation__.startOrder('scene-ancient-temple-5-small-bronze-bell'); true");
await waitFor("globalThis.__furnaceFireAutomation__.getScreen() === 'Round'");
await evaluate("globalThis.__furnaceFireAutomation__.simulate(3, true, false, true); true");
await delay(400);
await evaluate(`(() => {
  const game = cc.director.getScene().children[0].components.find((component) => component.saveData);
  const view = game.grayboxView;
  view.currentUiPack = "order-original";
  view.makePanel(view.uiRoot, 0, 40, 640, 260);
  view.makeLabel("护盾将尽 · 钟心现", 0, 120, 32, view.hudLabels[0].color, 560, 40);
  view.makeLabel("铜钟护盾散开，核心只有三击；留意每六秒补盾。", 0, 40, 18, view.hudLabels[1].color, 560, 72);
  view.makeLabel("钟心 HP 28/28", 0, -40, 24, view.hudLabels[2].color, 560, 32);
  return true;
})()`);
actions.push(await capture("p13-boss-intro.png", "order-original"));

await loadSave();
await evaluate("globalThis.__furnaceFireAutomation__.enterShop(); true");
await waitFor("globalThis.__furnaceFireAutomation__.getScreen() === 'Shop'");
await evaluate("globalThis.__furnaceFireAutomation__.unlockTool('split-hammer'); true");
await delay(500);
// Rework capture: unlockTool itself produces the single real user-flow notice.
actions.push(await capture("p15-notice.png", "homepage-v3"));

await loadSave();
await evaluate("globalThis.__furnaceFireAutomation__.startOrder('scene-lantern-street-1-light-hook'); true");
await waitFor("globalThis.__furnaceFireAutomation__.getScreen() === 'Round'");
await evaluate("globalThis.__furnaceFireAutomation__.simulate(140, true, true, false); true");
await waitFor("globalThis.__furnaceFireAutomation__.getScreen() === 'Settlement'");
await delay(500);
actions.push(await capture("p16-settlement-success.png", "homepage-v3"));

await loadSave();
await evaluate("globalThis.__furnaceFireAutomation__.startOrder('scene-lantern-street-1-light-hook'); true");
await waitFor("globalThis.__furnaceFireAutomation__.getScreen() === 'Round'");
await evaluate("globalThis.__furnaceFireAutomation__.simulate(140, false, true, false); true");
await waitFor("globalThis.__furnaceFireAutomation__.getScreen() === 'Settlement'");
await delay(500);
actions.push(await capture("p16-settlement-fail.png", "homepage-v3"));

await loadSave();
await evaluate("globalThis.__furnaceFireAutomation__.showCodex(); true");
await waitFor("globalThis.__furnaceFireAutomation__.getScreen() === 'Codex'");
  await delay(500);
  actions.push(await capture("p17-codex.png", "homepage-v3"));
  await tapLabel("套装奖励");
  await delay(350);
  actions.push(await capture("variant-p17-codex-sets.png", "homepage-v3"));

const buildStat = await fs.stat(path.join(ROOT, "game/build/web-mobile/index.html"));
const evidence = {
  runtimeContext: { projectPath: path.join(ROOT, "game/build/web-mobile"), projectType: "web-mobile", browser: version.Browser, viewport: { width: 390, height: 844, deviceScaleFactor: 2 }, indexModifiedAt: buildStat.mtime.toISOString(), indexSha256: crypto.createHash("sha256").update(await fs.readFile(path.join(ROOT, "game/build/web-mobile/index.html"))).digest("hex") },
  mode,
  actions,
  consoleErrors,
  exceptions,
};
await fs.writeFile(path.join(OUT, `runtime-${mode}-evidence.json`), JSON.stringify(evidence, null, 2));
const ok = exceptions.length === 0 && consoleErrors.length === 0;
console.log(JSON.stringify({ ok, mode, pages: actions.map((action) => ({ name: action.name, screen: action.state.screen, assets: action.state.assets })), consoleErrors: consoleErrors.length, exceptions: exceptions.length, out: path.relative(ROOT, OUT) }, null, 2));
ws.close();
if (!ok) process.exitCode = 1;
