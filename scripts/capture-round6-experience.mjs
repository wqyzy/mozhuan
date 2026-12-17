// 2026-12-17 第六轮体验修改取证：
// 图鉴海浪流光、挡板外观玩家自选、订单说明页去规则重排、手机触控挡板微倾斜。
// 前置：静态服务指向 game/build/web-mobile（默认 8799），Chrome 已开 CDP（默认 9254）。
import fs from "node:fs/promises";
import path from "node:path";

const ROOT = process.cwd();
const OUT = path.join(ROOT, "docs/validation/evidence/2026-12-17-round6-experience");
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
const shots = {};
async function shot(name) {
  const result = await send("Page.captureScreenshot", { format: "png", fromSurface: true, captureBeyondViewport: false });
  const file = path.join(OUT, name);
  await fs.writeFile(file, Buffer.from(result.data, "base64"));
  shots[name.replace(/\.png$/, "")] = path.relative(ROOT, file);
}
const records = [];
function note(name, value) { records.push({ name, value }); }
const API = "globalThis.__furnaceFireAutomation__";
const FIRST_ORDER = "scene-lantern-street-1-light-hook";

async function setupSave(overrides = {}) {
  await evaluate(`(() => {
    const api = ${API};
    const save = api.getSaveData();
    save.introSeen = true;
    save.pendingSettlement = null;
    save.coins = 500;
    save.fragments = 0;
    save.unlockedToolIds = ["gold-chisel","bronze-mirror","bellows","charcoal-tongs","split-hammer","fire-hood","long-lamp","core-pick"];
    save.unlockedSetIds = ${JSON.stringify(overrides.unlockedSetIds ?? [])};
    save.bonds = [];
    save.selectedSkin = ${JSON.stringify(overrides.selectedSkin ?? "default")};
    save.paddleLook = ${JSON.stringify(overrides.paddleLook ?? "default")};
    save.settings.reducedEffects = false;
    save.itemEffectsEnabled = true;
    save.inventory = ${JSON.stringify(overrides.inventory ?? {})};
    save.equipment = ${JSON.stringify(overrides.equipment ?? { ballItemId: null, paddleItemId: null })};
    save.sceneProgress.currentSceneId = "lantern-street";
    save.sceneProgress.unlockedSceneIds = ["lantern-street","ancient-temple","farmstead","embroidery-workshop","ferry-crossing"];
    save.sceneProgress.completedOrderIds = [];
    save.sceneProgress.completed = false;
    save.sceneProgress.orders = {};
    save.sceneProgress.orderRarities = ${JSON.stringify(overrides.orderRarities ?? {})};
    save.chestClaims = {};
    save.codex = ${JSON.stringify(overrides.codex ?? {})};
    save.seenArtifactIds = Object.keys(save.codex);
    api.loadSaveDataForAutomation(save);
    return true;
  })()`);
  await waitFor(API + ".getScreen() === 'Home'");
  await delay(350);
}
async function tapButton(label) {
  const box = await evaluate(`(() => {
    const view = cc.director.getScene()?.children?.[0]?.components?.find((c) => c.saveData)?.grayboxView;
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
async function viewTexts() {
  return evaluate(`(() => {
    const texts = [];
    const walk = (node) => { const l = node.getComponent?.("cc.Label"); if (l?.string && node.activeInHierarchy) texts.push(l.string); (node.children ?? []).forEach(walk); };
    walk(cc.director.getScene());
    return texts;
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

// 1. 订单说明页：删除交货规则后重排，刷新按钮收进委托框内
await setupSave();
await evaluate(API + '.openSceneOrders("lantern-street"); true');
await waitFor(API + ".getScreen() === 'SceneOrders'");
await delay(400);
await evaluate(API + '.selectSceneOrder("' + FIRST_ORDER + '"); true');
await waitFor(API + ".getScreen() === 'OrderIntro'");
await delay(500);
const introTexts = await viewTexts();
const introProbe = await evaluate(`(() => {
  const view = cc.director.getScene()?.children?.[0]?.components?.find((c) => c.saveData)?.grayboxView;
  const button = Array.from(view?.buttons?.values?.() ?? []).find((b) => b.label?.string === "刷新品级");
  const node = button?.node;
  const transform = node?.getComponent?.("cc.UITransform");
  const pos = node?.position;
  const size = transform?.contentSize;
  return pos && size ? { x: pos.x, y: pos.y, width: size.width, height: size.height, left: pos.x - size.width / 2, right: pos.x + size.width / 2, top: pos.y + size.height / 2, bottom: pos.y - size.height / 2 } : null;
})()`);
note("orderIntroTexts", introTexts);
note("orderIntroRulesRemoved", introTexts.every((text) => !text.includes("交货规则")));
note("orderIntroRerollButton", introProbe);
await shot("01-order-intro-reflowed.png");

// 2. 图鉴海浪流光：普通/精良无特效；稀有蓝、史诗紫、神话金
const codex = {
  "manual-light-hook": { clears: 1, fails: 0, rarities: { rare: { clears: 1, fails: 0 } }, highestRarity: "rare" },
  "light-rack": { clears: 1, fails: 0, rarities: { epic: { clears: 1, fails: 0 } }, highestRarity: "epic" },
  "shade-holder": { clears: 1, fails: 0, rarities: { mythic: { clears: 1, fails: 0 } }, highestRarity: "mythic" },
  "carry-lantern-ring": { clears: 2, fails: 0, rarities: { normal: { clears: 1, fails: 0 }, fine: { clears: 1, fails: 0 } }, highestRarity: "fine" },
};
await setupSave({ codex, unlockedSetIds: ["shangyuan-lamps", "liujin"], inventory: { "paddle-hear-fire": { itemId: "paddle-hear-fire", rarity: "rare", count: 1 }, "paddle-old-wood": { itemId: "paddle-old-wood", rarity: "normal", count: 1 } } });
await evaluate(API + ".showCodex(); true");
await waitFor(API + ".getScreen() === 'Codex'");
await delay(700);
const glowProbe = () => evaluate(`(() => {
  const view = cc.director.getScene()?.children?.[0]?.components?.find((c) => c.saveData)?.grayboxView;
  return {
    selectedId: view?.codexSelectedId ?? null,
    effects: (view?.codexGlowEffects ?? []).map((effect) => ({ rarity: effect.rarity, kind: effect.kind })),
  };
})()`);
note("codexGridGlows", await glowProbe());
await shot("02-codex-grid-waves.png");
for (const [artifactId, file] of [
  ["manual-light-hook", "03-codex-rare-blue-wave.png"],
  ["light-rack", "04-codex-epic-purple-wave.png"],
  ["shade-holder", "05-codex-mythic-gold-wave.png"],
  ["carry-lantern-ring", "06-codex-normal-fine-plain.png"],
]) {
  await evaluate(`(() => {
    const view = cc.director.getScene()?.children?.[0]?.components?.find((c) => c.saveData)?.grayboxView;
    view.codexSelectedId = ${JSON.stringify(artifactId)};
    view.renderCodex();
    return true;
  })()`);
  await delay(550);
  await shot(file);
}

// 3. 图鉴套装页外观区：玩家自选挡板外观（套装皮肤与宝箱挡板并列）
await evaluate(`(() => {
  const view = cc.director.getScene()?.children?.[0]?.components?.find((c) => c.saveData)?.grayboxView;
  view.codexTab = "sets";
  view.renderCodex();
  return true;
})()`);
await delay(500);
const lookProbe = () => evaluate(`(() => {
  const comp = cc.director.getScene()?.children?.[0]?.components?.find((c) => c.saveData);
  const view = comp?.grayboxView;
  const ready = (view?.buttons ? Array.from(view.buttons.values()) : []).filter((b) => b.node?.activeInHierarchy && ["默认","余火纹","流金","不熄炉心","旧木","听火","玄铁"].includes(b.label?.string)).map((b) => ({ label: b.label.string, x: b.node.position.x, y: b.node.position.y, width: b.width, height: b.height, disabled: b.disabled }));
  const save = ${API}.getSaveData();
  return { saveLook: save.paddleLook, unlockedSetIds: save.unlockedSetIds, inventoryKeys: Object.keys(save.inventory), viewAvailable: view?.codexAvailablePaddleLooks ?? null, viewLook: view?.codexPaddleLook ?? null, tab: view?.codexTab ?? null, options: ready };
})()`);
note("paddleLookBefore", await lookProbe());
await shot("07-codex-set-appearance-options.png");
await tapButton("听火");
await delay(300);
note("paddleLookAfterChooseHearFire", await lookProbe());
await shot("08-codex-appearance-hear-fire.png");
await tapButton("余火纹");
await delay(300);
note("paddleLookAfterChooseEmberPattern", await lookProbe());
await shot("09-codex-appearance-ember-pattern.png");
const lockedResult = await evaluate(API + '.selectPaddleLook("paddle-iron")');
note("paddleLookLockedRejected", lockedResult === false);

// 4. 战斗：外观选择生效 + 手机触控拖动的微倾斜（默认外观也生效）
await setupSave({ paddleLook: "paddle-hear-fire", inventory: { "paddle-hear-fire": { itemId: "paddle-hear-fire", rarity: "rare", count: 1 } }, unlockedSetIds: ["shangyuan-lamps"] });
await evaluate(API + '.startOrder("' + FIRST_ORDER + '", null); true');
await waitFor(API + ".getScreen() === 'Round'");
await delay(350);
await evaluate(API + ".simulate(2.8, false, true, true); true");
await delay(180);
note("battleLookProbe", await evaluate(`(() => {
  const comp = cc.director.getScene()?.children?.[0]?.components?.find((c) => c.saveData);
  const view = comp?.grayboxView;
  const snap = comp?.simulation?.snapshot;
  return snap ? { paddleLook: snap.paddleLook, skinId: snap.skinId, paddleItemId: snap.paddleItemId, resolved: view?.resolvePaddleLook(snap.paddleLook, snap.skinId, snap.paddleItemId) } : null;
})()`));
await shot("10-battle-paddle-hear-fire.png");

await setupSave({ paddleLook: "default" });
await evaluate(API + '.startOrder("' + FIRST_ORDER + '", null); true');
await waitFor(API + ".getScreen() === 'Round'");
await delay(350);
await evaluate(API + ".simulate(2.8, false, true, true); true");
await delay(180);
const tiltProbe = () => evaluate(`(() => {
  const comp = cc.director.getScene()?.children?.[0]?.components?.find((c) => c.saveData);
  const view = comp?.grayboxView;
  const snap = comp?.simulation?.snapshot;
  return { paddleX: Math.round((comp?.simulation?.getRenderState()?.paddleX ?? 0) * 10) / 10, tilt: Math.round((view?.paddleTiltAngle ?? 0) * 100) / 100, spriteAngle: Math.round((view?.paddleSprite?.node?.angle ?? 0) * 100) / 100, resolved: view?.resolvePaddleLook(snap?.paddleLook, snap?.skinId, snap?.paddleItemId) };
})()`);
const tiltSamples = [];
// 无头 Chrome 下 Cocos 把按键鼠标事件转发为触摸事件，这里用真实的按下-拖动-松开模拟手机触控滑动挡板。
const canvasBox = await evaluate(`(() => { const r = document.querySelector("canvas").getBoundingClientRect(); const scale = r.width / 720; return { x: r.x, y: r.y, width: r.width, height: r.height, scale }; })()`);
const worldPoint = (worldX, worldY) => ({ x: canvasBox.x + (worldX + 360) * canvasBox.scale, y: canvasBox.y + (canvasBox.height - 1280 * canvasBox.scale) / 2 + (640 - worldY) * canvasBox.scale });
const from = worldPoint(-40, -300);
await send("Input.dispatchMouseEvent", { type: "mousePressed", x: from.x, y: from.y, button: "left", clickCount: 1, buttons: 1 });
await delay(60);
for (let step = 0; step < 6; step++) {
  const point = worldPoint(-40 + (step + 1) * 22, -300);
  await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: point.x, y: point.y, button: "left", buttons: 1 });
  await delay(45);
  tiltSamples.push(await tiltProbe());
}
await shot("11-battle-default-paddle-tilt.png");
await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: worldPoint(-40 + 6 * 22, -300).x, y: from.y, button: "left", clickCount: 1, buttons: 0 });
await delay(500);
const tiltAfterRelease = await tiltProbe();
note("paddleTiltSamples", tiltSamples);
note("paddleTiltAfterRelease", tiltAfterRelease);

const final = { generatedAt: new Date().toISOString(), viewport: { cssWidth: 390, cssHeight: 844, devicePixelRatio: 2 }, shots, records, consoleErrors, exceptions };
await fs.writeFile(path.join(OUT, "runtime-evidence.json"), JSON.stringify(final, null, 2) + "\n");
console.log(JSON.stringify({ shots: Object.keys(shots).length, records, consoleErrors: consoleErrors.length, exceptions: exceptions.length }, null, 2));
if (consoleErrors.length || exceptions.length) process.exitCode = 1;
ws.close();
