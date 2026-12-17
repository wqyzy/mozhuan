// 2026-12-17 套装奖励进度与解锁口径统一取证：
// 图鉴「套装奖励」行的进度/还差必须与真实解锁规则同源，不再出现“显示未达标却能装备”。
// 前置：静态服务指向 game/build/web-mobile（默认 8799），Chrome 已开 CDP（默认 9254）。
import fs from "node:fs/promises";
import path from "node:path";

const ROOT = process.cwd();
const OUT = path.join(ROOT, "docs/validation/evidence/2026-12-17-codex-set-progress");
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
async function shot(name) {
  const result = await send("Page.captureScreenshot", { format: "png", fromSurface: true, captureBeyondViewport: false });
  await fs.writeFile(path.join(OUT, name), Buffer.from(result.data, "base64"));
}
const API = "globalThis.__furnaceFireAutomation__";
const VIEW = `cc.director.getScene()?.children?.[0]?.components?.find((c) => c.saveData)?.grayboxView`;
const CODEX = {
  "manual-light-hook": { clears: 1, fails: 0, highestRarity: "normal", rarities: { normal: { clears: 1, fails: 0 } } },
  "light-rack": { clears: 1, fails: 0, highestRarity: "normal", rarities: { normal: { clears: 1, fails: 0 } } },
  "shade-holder": { clears: 1, fails: 0, highestRarity: "normal", rarities: { normal: { clears: 1, fails: 0 } } },
  "plowshare": { clears: 1, fails: 0, highestRarity: "epic", rarities: { rare: { clears: 1, fails: 0 }, epic: { clears: 1, fails: 0 } } },
  "small-bronze-bell": { clears: 2, fails: 0, highestRarity: "epic", rarities: { epic: { clears: 2, fails: 0 } } },
};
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
async function setupCodexSave(orders) {
  await evaluate(`(() => {
    const api = ${API};
    const save = api.getSaveData();
    save.introSeen = true;
    save.pendingSettlement = null;
    save.coins = 500;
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
    save.sceneProgress.unlockedSceneIds = ["lantern-street","ancient-temple","farmstead","embroidery-workshop","ferry-crossing"];
    save.sceneProgress.completedOrderIds = [];
    save.sceneProgress.completed = false;
    save.sceneProgress.orders = ${JSON.stringify(orders)};
    save.sceneProgress.orderRarities = {};
    save.chestClaims = {};
    save.codex = ${JSON.stringify(CODEX)};
    save.seenArtifactIds = Object.keys(save.codex);
    api.loadSaveDataForAutomation(save);
    return true;
  })()`);
  await waitFor(API + ".getScreen() === 'Home'");
  await delay(350);
  await evaluate(API + ".showCodex(); true");
  await waitFor(API + ".getScreen() === 'Codex'");
  await evaluate(`(() => { const view = ${VIEW}; view.codexTab = "sets"; view.renderCodex(); return true; })()`);
  await delay(500);
}
async function probe() {
  return evaluate(`(() => {
    const view = ${VIEW};
    const texts = [];
    const walk = (node) => { const l = node.getComponent?.("cc.Label"); if (l?.string && node.activeInHierarchy) texts.push(l.string); (node.children ?? []).forEach(walk); };
    walk(cc.director.getScene());
    const chips = Array.from(view?.buttons?.values?.() ?? [])
      .filter((b) => ["默认", "余火纹", "流金", "不熄炉心"].includes(b.label?.string))
      .map((b) => ({ label: b.label.string, disabled: Boolean(b.disabled) }));
    const save = ${API}.getSaveData();
    return { texts: texts.filter((t) => /上元灯器|流金器坯|不熄炉心|条件已完成|还差：|未解锁|已装备|预览|当前挡板外观|未达良品|尚未出神品/.test(t)), chips, unlockedSetIds: save.unlockedSetIds, paddleLook: save.paddleLook };
  })()`);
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

// 1. 像用户存档：按真实解锁规则已满足（灯市街全 ≥55、五场景各有 ≥90），
//    但器物稀有度收集仍很低（旧规则口径会显示 1/4 与 2/5）。
const unlockedOrders = {};
for (const [index, orderId] of LANTERN_ORDERS.entries()) unlockedOrders[orderId] = { bestScore: index === 0 ? 90 : 60, bestTimeMs: 0, clears: 1 };
for (const orderId of OTHER_SCENE_FIRST_ORDERS) unlockedOrders[orderId] = { bestScore: 90, bestTimeMs: 0, clears: 1 };
await setupCodexSave(unlockedOrders);
await shot("01-sets-unlocked-progress.png");
const unlockedProbe = await probe();

// 2. 逐步推进：仅灯市街前 2 单达到良品，其余场景没有神品 → 套装未解锁，皮肤按钮禁用。
const partialOrders = {
  [LANTERN_ORDERS[0]]: { bestScore: 55, bestTimeMs: 0, clears: 1 },
  [LANTERN_ORDERS[1]]: { bestScore: 55, bestTimeMs: 0, clears: 1 },
};
await setupCodexSave(partialOrders);
await shot("02-sets-locked-progress.png");
const lockedProbe = await probe();
const lockedChoose = await evaluate(`(() => {
  const api = ${API};
  const before = api.getSaveData().paddleLook;
  const view = ${VIEW};
  const beforeLook = view?.codexPaddleLook ?? null;
  return { before, beforeLook };
})()`);

// 3. 灯市街全部 ≥55 但五场景还没有神品：流金器坯解锁、不熄炉心仍未解锁。
const liujinOrders = {};
for (const orderId of LANTERN_ORDERS) liujinOrders[orderId] = { bestScore: 55, bestTimeMs: 0, clears: 1 };
await setupCodexSave(liujinOrders);
await shot("03-sets-liujin-only.png");
const liujinProbe = await probe();

const result = {
  unlockedProbe,
  lockedProbe,
  lockedChoose,
  liujinProbe,
  consoleErrors,
  exceptions,
};
await fs.writeFile(path.join(OUT, "probe.json"), JSON.stringify(result, null, 2));
console.log(JSON.stringify(result, null, 2));
ws.close();
