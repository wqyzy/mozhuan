// P02 场景大厅三项优化实跑取证：箭头翻页、卡片/图鉴点击与精简后入口。
// 用法：先启动 http.server 8765 指向 game/build/web-mobile，并让 Chrome 9222 可调试；再 node scripts/capture-p02-homepage-polish.mjs
import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";

const ROOT = process.cwd();
const OUT = path.join(ROOT, "docs/validation/evidence/2026-12-15-p02-scene-hub-shortcuts");
await fs.mkdir(OUT, { recursive: true });
const cdpPort = process.env.CDP_PORT ?? "9222";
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
    if (message.error) entry.reject(new Error(JSON.stringify(message.error))); else entry.resolve(message.result);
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
async function waitFor(expression, timeoutMs = 30000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (await evaluate(expression)) return;
    await delay(100);
  }
  throw new Error("timeout " + expression);
}
const results = [];
function check(name, actual, expected) {
  const pass = JSON.stringify(actual) === JSON.stringify(expected);
  results.push({ name, pass, actual, expected });
  if (!pass) throw new Error("check failed: " + name + " actual=" + JSON.stringify(actual) + " expected=" + JSON.stringify(expected));
}
async function shot(name) {
  const result = await send("Page.captureScreenshot", { format: "png", fromSurface: true, captureBeyondViewport: false });
  const file = path.join(OUT, name);
  await fs.writeFile(file, Buffer.from(result.data, "base64"));
  return path.relative(ROOT, file);
}
const snapshotExpr = `(() => {
  const scene = cc.director.getScene();
  const game = scene.children[0].components.find((component) => component.saveData);
  const view = game.grayboxView;
  const buttons = Array.from(view.buttons.values()).map((button) => ({
    label: button.label.string, x: button.node.position.x, y: button.node.position.y, width: button.width, height: button.height, style: button.style,
  }));
  const arrows = view.sceneArrowViews.map((arrow) => ({
    direction: arrow.direction, enabled: arrow.enabled, pressed: arrow.pressed, x: arrow.node.position.x, y: arrow.node.position.y,
    width: arrow.node.getComponent("cc.UITransform")?.contentSize.width ?? null, height: arrow.node.getComponent("cc.UITransform")?.contentSize.height ?? null,
    asset: arrow.sprite.node.name, hasFrame: Boolean(arrow.sprite.spriteFrame), alpha: arrow.sprite.color.a,
  }));
  const focused = view.sceneCardViews[view.sceneFocusIndex];
  return {
    screen: globalThis.__furnaceFireAutomation__.getScreen(), focus: view.sceneFocusIndex, cardCount: view.sceneCardViews.length,
    focusedName: focused?.name ?? null, focusedId: focused?.id ?? null,
    names: view.sceneCardViews.map((card) => card.name || "(locked)"), buttons, arrows,
    visible: { width: cc.view.getVisibleSize().width, height: cc.view.getVisibleSize().height },
  };
})()`;
const snapshot = () => evaluate(snapshotExpr);
async function tap(x, y) {
  await send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
  await delay(70);
  await send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await delay(700);
}
const HOME_SAVE = `(() => {
  const api = globalThis.__furnaceFireAutomation__;
  const save = api.getSaveData();
  save.introSeen = true;
  save.coins = 999;
  save.fragments = 0;
  save.sceneProgress.unlockedSceneIds = ["lantern-street", "ancient-temple", "farmstead", "embroidery-workshop", "ferry-crossing"];
  save.sceneProgress.currentSceneId = "lantern-street";
  api.loadSaveDataForAutomation(save);
  return true;
})()`;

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
await waitFor("(() => { const g=cc.director.getScene()?.children[0]?.components.find(c=>c.saveData); return Boolean(g?.initialized); })()", 40000);
consoleErrors.length = 0;
exceptions.length = 0;
await evaluate(HOME_SAVE);
await waitFor("globalThis.__furnaceFireAutomation__.getScreen() === 'Home'");
await delay(400);
await evaluate("globalThis.__furnaceFireAutomation__.openSceneHub(); true");
await waitFor("globalThis.__furnaceFireAutomation__.getScreen() === 'SceneHub'");
await delay(800);

const initial = await snapshot();
const initialShot = await shot("p02-home-5-scenes.png");
check("P02 显示 5 个已解锁场景", initial.cardCount, 5);
check("P02 初始焦点在第一处场景", initial.focus, 0);
check("P02 首张卡时左箭头禁用、右箭头可用", initial.arrows.map((arrow) => [arrow.direction, arrow.enabled]), [[-1, false], [1, true]]);
check("P02 两个箭头都加载新素材", initial.arrows.every((arrow) => arrow.hasFrame && arrow.asset.includes("icon.arrow")), true);
const initialLabels = initial.buttons.map((button) => button.label).filter(Boolean).sort();
check("P02 底部有四个不同快捷入口与主按钮", initialLabels, ["图鉴", "场景宝箱", "炉具铺", "设置", "查看场景订单"].sort());
check("P02 图鉴只保留一个入口", initialLabels.filter((label) => label === "图鉴").length, 1);
check("P02 重玩纪录与纪录重复入口已移除", ["重玩纪录", "纪录"].filter((label) => initialLabels.includes(label)), []);

function findButton(state, label) {
  const button = state.buttons.find((item) => item.label === label);
  if (!button) throw new Error("missing button: " + label + " in " + JSON.stringify(state.buttons.map((item) => item.label)));
  return button;
}
async function tapButton(button) {
  await tap(195 + button.x * 0.5416667, 422 - button.y * 0.5416667);
}
async function backToHub() {
  await evaluate("globalThis.__furnaceFireAutomation__.openSceneHub(); true");
  await waitFor("globalThis.__furnaceFireAutomation__.getScreen() === 'SceneHub'");
  await delay(500);
}

// 1) 左箭头在首张时禁用；2) 右箭头点击翻到第 2 张；3) 再右到第 3 张；4) 左回到第 2 张。
await tap(44.4, 324.5);
check("P02 首张时点左箭头保持不动", (await snapshot()).focus, 0);
await tap(345.6, 324.5);
const afterRight = await snapshot();
check("P02 点击右箭头翻到下一张场景", [afterRight.focus, afterRight.focusedName], [1, "古寺"]);
const afterRightShot = await shot("p02-after-right-tap.png");
await tap(345.6, 324.5);
check("P02 再次点击右箭头继续翻到第三张", (await snapshot()).focus, 2);
await tap(44.4, 324.5);
const afterLeft = await snapshot();
check("P02 点击左箭头回到上一张", [afterLeft.focus, afterLeft.focusedName], [1, "古寺"]);
const afterLeftShot = await shot("p02-after-left-tap.png");

// 5) 卡片自身点击仍能进入当前场景的订单页。
await tap(195, 372);
await waitFor("globalThis.__furnaceFireAutomation__.getScreen() === 'SceneOrders'");
const orders = await snapshot();
check("P02 点击卡片仍可进入当前场景订单", orders.screen, "SceneOrders");
const ordersShot = await shot("p05-remaining-entries.png");

// 6) 从首页依次点击四个快捷入口，必须分别进入对应页面。
await backToHub();
const shortcutSpecs = [
  { label: "炉具铺", screen: "Shop", shot: "p03-shop-from-shortcut.png" },
  { label: "场景宝箱", screen: "SceneInventory", shot: "p06-chest-from-shortcut.png" },
  { label: "图鉴", screen: "Codex", shot: "p17-codex-from-shortcut.png" },
  { label: "设置", screen: "Settings", shot: "p04-settings-from-shortcut.png" },
];
const shortcutStates = {};
const shortcutShots = {};
for (let index = 0; index < shortcutSpecs.length; index++) {
  const spec = shortcutSpecs[index];
  const hub = await snapshot();
  const button = findButton(hub, spec.label);
  await tapButton(button);
  await waitFor(`globalThis.__furnaceFireAutomation__.getScreen() === ${JSON.stringify(spec.screen)}`);
  await delay(300);
  const state = await snapshot();
  check(`P02 快捷入口「${spec.label}」可打开 ${spec.screen}`, state.screen, spec.screen);
  shortcutStates[spec.label] = state;
  shortcutShots[spec.label] = await shot(spec.shot);
  if (index < shortcutSpecs.length - 1) await backToHub();
}

const final = {
  generatedAt: new Date().toISOString(),
  viewport: { cssWidth: 390, cssHeight: 844, devicePixelRatio: 2 },
  results, allPass: results.every((item) => item.pass),
  initial, afterRight, afterLeft, orders, shortcutStates,
  shots: { initial: initialShot, afterRight: afterRightShot, afterLeft: afterLeftShot, orders: ordersShot, ...shortcutShots },
  consoleErrors, exceptions,
};
await fs.writeFile(path.join(OUT, "runtime-evidence.json"), JSON.stringify(final, null, 2) + "\n");
console.log(JSON.stringify({ allPass: final.allPass, checks: results.length, consoleErrors: consoleErrors.length, exceptions: exceptions.length, shots: final.shots }, null, 2));
if (consoleErrors.length || exceptions.length) process.exitCode = 1;

ws.close();