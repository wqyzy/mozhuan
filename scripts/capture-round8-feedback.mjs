// 2026-12-17 第八轮反馈取证：套装条件说明、订单刷新铜钱费用与不足提示。
// 前置：静态服务指向 game/build/web-mobile（默认 8799），Chrome 已开 CDP（默认 9254）。
import fs from "node:fs/promises";
import path from "node:path";

const ROOT = process.cwd();
const OUT = path.join(ROOT, "docs/validation/evidence/2026-12-17-round8-feedback");
await fs.mkdir(OUT, { recursive: true });
const CDP_PORT = process.env.CDP_PORT ?? "9254";
const PREVIEW_URL = process.env.PREVIEW_URL ?? "http://127.0.0.1:8799/index.html";
const target = (await fetch(`http://127.0.0.1:${CDP_PORT}/json/list`).then((r) => r.json())).find((item) => item.type === "page");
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
async function waitFor(expression, timeoutMs = 30000) {
  const startedAt = Date.now();
  while (Date.now() - startedAt < timeoutMs) {
    if (await evaluate(expression)) return;
    await delay(120);
  }
  throw new Error("timeout " + expression);
}
const shots = [];
async function shot(name) {
  const result = await send("Page.captureScreenshot", { format: "png", fromSurface: true, captureBeyondViewport: false });
  await fs.writeFile(path.join(OUT, name), Buffer.from(result.data, "base64"));
  shots.push(name);
}
const API = "globalThis.__furnaceFireAutomation__";
const VIEW = `cc.director.getScene()?.children?.[0]?.components?.find((c) => c.saveData)?.grayboxView`;
const SCENE_IDS = ["lantern-street", "ancient-temple", "farmstead", "embroidery-workshop", "ferry-crossing"];
const LANTERN_ORDERS = [
  "scene-lantern-street-1-light-hook",
  "scene-lantern-street-2-light-rack",
  "scene-lantern-street-3-shade-holder",
  "scene-lantern-street-4-carry-lantern-ring",
  "scene-lantern-street-5-carousel-lamp-rack",
];
const OTHER_SCENE_FIRST_ORDERS = [
  "scene-ancient-temple-1-bell-clapper",
  "scene-farmstead-1-hoe",
  "scene-embroidery-workshop-1-thread-scissors",
  "scene-ferry-crossing-1-tea-lift",
];
const CODEX = {
  "manual-light-hook": { clears: 1, fails: 0, highestRarity: "normal", rarities: { normal: { clears: 1, fails: 0 } } },
  "light-rack": { clears: 1, fails: 0, highestRarity: "normal", rarities: { normal: { clears: 1, fails: 0 } } },
  "shade-holder": { clears: 1, fails: 0, highestRarity: "normal", rarities: { normal: { clears: 1, fails: 0 } } },
  "plowshare": { clears: 1, fails: 0, highestRarity: "epic", rarities: { rare: { clears: 1, fails: 0 }, epic: { clears: 1, fails: 0 } } },
  "small-bronze-bell": { clears: 2, fails: 0, highestRarity: "epic", rarities: { epic: { clears: 2, fails: 0 } } },
};
async function setupSave(overrides = {}) {
  await evaluate(`(() => {
    const api = ${API};
    const save = api.getSaveData();
    save.introSeen = true;
    save.pendingSettlement = null;
    save.coins = ${JSON.stringify(overrides.coins ?? 0)};
    save.fragments = 0;
    save.unlockedToolIds = ["gold-chisel","bronze-mirror","bellows","charcoal-tongs","split-hammer","fire-hood","long-lamp","core-pick"];
    save.unlockedSetIds = [];
    save.bonds = [];
    save.selectedSkin = "default";
    save.paddleLook = "default";
    save.settings.reducedEffects = false;
    save.itemEffectsEnabled = true;
    save.inventory = {};
    save.equipment = { ballItemId: null, paddleItemId: null };
    save.sceneProgress.currentSceneId = "lantern-street";
    save.sceneProgress.unlockedSceneIds = ${JSON.stringify(SCENE_IDS)};
    save.sceneProgress.completedOrderIds = [];
    save.sceneProgress.completed = false;
    save.sceneProgress.orders = ${JSON.stringify(overrides.orders ?? {})};
    save.sceneProgress.orderRarities = {};
    save.chestClaims = {};
    save.codex = ${JSON.stringify(overrides.codex ?? CODEX)};
    save.seenArtifactIds = Object.keys(save.codex);
    api.loadSaveDataForAutomation(save);
    return true;
  })()`);
  await waitFor(API + ".getScreen() === 'Home'");
  await delay(350);
}
async function tapButton(label) {
  const box = await evaluate(`(() => {
    const view = ${VIEW};
    const button = Array.from(view?.buttons?.values?.() ?? []).find((b) => b.node?.activeInHierarchy && b.label?.string === ${JSON.stringify(label)});
    if (!button) return null;
    const r = document.querySelector("canvas").getBoundingClientRect();
    const scale = r.width / 720;
    return { x: r.x + (button.node.position.x + 360) * scale, y: r.y + (r.height - 1280 * scale) / 2 + (640 - button.node.position.y) * scale };
  })()`);
  if (!box) throw new Error("button not found: " + label);
  await send("Input.dispatchMouseEvent", { type: "mousePressed", x: box.x, y: box.y, button: "left", clickCount: 1 });
  await delay(80);
  await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: box.x, y: box.y, button: "left", clickCount: 1 });
  await delay(420);
}
async function visibleTexts(tokens) {
  const filter = tokens && tokens.length > 0 ? `${JSON.stringify(tokens)}.some((k) => t.includes(k))` : "true";
  return evaluate(`(() => {
    const texts = [];
    const walk = (node) => { const l = node.getComponent?.("cc.Label"); if (l?.string && node.activeInHierarchy) texts.push(l.string); (node.children ?? []).forEach(walk); };
    walk(cc.director.getScene());
    return texts.filter((t) => ${filter});
  })()`);
}
async function buttonStates(labels) {
  return evaluate(`(() => Array.from(${VIEW}?.buttons?.values?.() ?? [])
    .filter((b) => ${JSON.stringify(labels)}.includes(b.label?.string))
    .map((b) => ({ label: b.label.string, disabled: Boolean(b.disabled) })))()`);
}

await send("Page.enable");
await send("Runtime.enable");
await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, screenWidth: 390, screenHeight: 844, deviceScaleFactor: 2, mobile: true });
await send("Page.navigate", { url: PREVIEW_URL });
await waitFor("typeof " + API + " !== 'undefined'", 60000);
await waitFor(API + ".getScreen() === 'Intro'", 60000);
await delay(300);
consoleErrors.length = 0;
exceptions.length = 0;

// 1. 套装奖励页：已达标行写清条件 +（已完成）；未达标行保留差件提示与灰显按钮。
const unlockedOrders = {};
for (const [index, orderId] of LANTERN_ORDERS.entries()) unlockedOrders[orderId] = { bestScore: index === 0 ? 90 : 60, bestTimeMs: 0, clears: 1 };
for (const orderId of OTHER_SCENE_FIRST_ORDERS) unlockedOrders[orderId] = { bestScore: 90, bestTimeMs: 0, clears: 1 };
await setupSave({ orders: unlockedOrders });
await evaluate(API + ".showCodex(); true");
await waitFor(API + ".getScreen() === 'Codex'");
await evaluate(`(() => { const view = ${VIEW}; view.codexTab = "sets"; view.renderCodex(); return true; })()`);
await delay(450);
await shot("01-codex-sets-condition-complete.png");
const codexUnlocked = { texts: await visibleTexts(["条件：", "还差：", "每个场景", "灯市街", "上元灯器", "流金器坯", "不熄炉心"]), chips: await buttonStates(["默认", "余火纹", "流金", "不熄炉心"]) };

const partialOrders = {
  [LANTERN_ORDERS[0]]: { bestScore: 55, bestTimeMs: 0, clears: 1 },
  [LANTERN_ORDERS[1]]: { bestScore: 55, bestTimeMs: 0, clears: 1 },
};
await setupSave({ orders: partialOrders });
await evaluate(API + ".showCodex(); true");
await waitFor(API + ".getScreen() === 'Codex'");
await evaluate(`(() => { const view = ${VIEW}; view.codexTab = "sets"; view.renderCodex(); return true; })()`);
await delay(450);
await shot("02-codex-sets-condition-locked.png");
const codexLocked = { texts: await visibleTexts(["条件：", "还差：", "每个场景", "灯市街", "上元灯器", "流金器坯", "不熄炉心"]), chips: await buttonStates(["默认", "余火纹", "流金", "不熄炉心"]) };

// 2. 灯市街订单说明页：刷新需 2 炉钱，点击扣钱并重置品级；铜钱不足时提示且不扣钱。
await setupSave({ coins: 5, orders: {}, codex: {} });
await evaluate(API + `.openSceneOrders("lantern-street"); true`);
await waitFor(API + ".getScreen() === 'SceneOrders'");
await evaluate(API + `.selectSceneOrder(${JSON.stringify(LANTERN_ORDERS[0])}); true`);
await waitFor(API + ".getScreen() === 'OrderIntro'");
await delay(350);
await shot("03-order-intro-reroll-cost-2.png");
const scene1Before = { texts: await visibleTexts(["刷新", "炉钱"]), save: await evaluate(`(() => { const s = ${API}.getSaveData(); return { coins: s.coins, rarity: s.sceneProgress.orderRarities[${JSON.stringify(LANTERN_ORDERS[0])}] ?? null }; })()`) };
await tapButton("刷新 · 2 炉钱");
const scene1After = { texts: await visibleTexts(["刷新", "炉钱", "不足"]), save: await evaluate(`(() => { const s = ${API}.getSaveData(); return { coins: s.coins, rarity: s.sceneProgress.orderRarities[${JSON.stringify(LANTERN_ORDERS[0])}] ?? null }; })()`) };
await tapButton("刷新 · 2 炉钱");
await delay(200);
await shot("04-order-intro-after-two-rerolls.png");
await tapButton("刷新 · 2 炉钱");
await delay(250);
await shot("05-order-intro-not-enough-coins.png");
const scene1Broke = { texts: await visibleTexts(["刷新", "炉钱", "不足"]), save: await evaluate(`(() => { const s = ${API}.getSaveData(); return { coins: s.coins, rarity: s.sceneProgress.orderRarities[${JSON.stringify(LANTERN_ORDERS[0])}] ?? null }; })()`) };

// 3. 渡口（第五场景）订单说明页：刷新需 10 炉钱。
await setupSave({ coins: 20, orders: {}, codex: {} });
await evaluate(API + `.openSceneOrders("ferry-crossing"); true`);
await waitFor(API + ".getScreen() === 'SceneOrders'");
await delay(300);
await shot("06-ferry-orders-initial-rarities.png");
const ferryListTexts = await visibleTexts(["神话", "史诗", "稀有", "精良", "普通"]);
await evaluate(API + `.selectSceneOrder("scene-ferry-crossing-1-tea-lift"); true`);
await waitFor(API + ".getScreen() === 'OrderIntro'");
await delay(350);
await shot("07-order-intro-reroll-cost-10.png");
const scene5Before = { texts: await visibleTexts(["刷新", "炉钱"]), save: await evaluate(`(() => { const s = ${API}.getSaveData(); return { coins: s.coins, rarity: s.sceneProgress.orderRarities["scene-ferry-crossing-1-tea-lift"] ?? null }; })()`) };
await tapButton("刷新 · 10 炉钱");
const scene5After = { texts: await visibleTexts(["刷新", "炉钱", "不足"]), save: await evaluate(`(() => { const s = ${API}.getSaveData(); return { coins: s.coins, rarity: s.sceneProgress.orderRarities["scene-ferry-crossing-1-tea-lift"] ?? null }; })()`) };

const result = {
  codexUnlocked,
  codexLocked,
  scene1: { before: scene1Before, afterFirstRefresh: scene1After, afterBrokeTap: scene1Broke },
  scene5: { before: scene5Before, afterRefresh: scene5After, orderListTexts: ferryListTexts },
  consoleErrors,
  exceptions,
  shots,
};
await fs.writeFile(path.join(OUT, "probe.json"), JSON.stringify(result, null, 2));
console.log(JSON.stringify(result, null, 2));
ws.close();
