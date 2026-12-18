// 2026-12-19 场景大厅「敬请期待」预告卡 + P07 订单详情页重排取证：
// 前置：静态服务指向 game/build/web-mobile（默认 8799），Chrome 已开 CDP（默认 9254）。
import fs from "node:fs/promises";
import path from "node:path";

const ROOT = process.cwd();
const OUT = path.join(ROOT, "docs/validation/evidence/2026-12-19-scene-teaser-p07-rework");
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
async function waitFor(expression, timeoutMs = 60000) {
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
  shots[name.replace(/\.png$/, "")] = path.relative(ROOT, file).replace(/\\/g, "/");
}
const API = "globalThis.__furnaceFireAutomation__";
const COMP = `cc.director.getScene()?.children?.[0]?.components?.find((c) => c.saveData)`;
const VIEW = `${COMP}?.grayboxView`;

async function worldToCss(worldX, worldY) {
  return evaluate(`(() => {
    const r = document.querySelector("canvas").getBoundingClientRect();
    const scale = r.width / 720;
    return {
      x: r.x + (${worldX} + 360) * scale,
      y: r.y + (r.height - 1280 * scale) / 2 + (640 - ${worldY}) * scale,
    };
  })()`);
}
async function clickAt(point) {
  await send("Input.dispatchMouseEvent", { type: "mousePressed", x: point.x, y: point.y, button: "left", buttons: 1, clickCount: 1 });
  await delay(70);
  await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: point.x, y: point.y, button: "left", buttons: 0, clickCount: 1 });
  await delay(520);
}
async function drag(fromX, fromY, toX, toY, steps = 9) {
  await send("Input.dispatchMouseEvent", { type: "mousePressed", x: fromX, y: fromY, button: "left", buttons: 1, clickCount: 1 });
  for (let i = 1; i <= steps; i++) {
    await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: fromX + (toX - fromX) * i / steps, y: fromY + (toY - fromY) * i / steps, button: "left", buttons: 1 });
    await delay(16);
  }
  await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: toX, y: toY, button: "left", buttons: 0, clickCount: 1 });
  await delay(620);
}
async function arrowPoint(direction) {
  const position = await evaluate(`(() => { const view = ${VIEW}; const arrow = view.sceneArrowViews.find((a) => a.direction === ${direction}); return { x: arrow.node.position.x, y: arrow.node.position.y }; })()`);
  return worldToCss(position.x, position.y);
}
async function buttonPoint(labelPrefix) {
  const box = await evaluate(`(() => {
    const view = ${VIEW};
    const button = Array.from(view?.buttons?.values?.() ?? []).find((b) => b.node?.activeInHierarchy && (b.label?.string ?? "").startsWith(${JSON.stringify(labelPrefix)}));
    if (!button) return null;
    return { x: button.node.position.x, y: button.node.position.y, label: button.label.string, width: button.width, height: button.height };
  })()`);
  if (!box) throw new Error("button not found: " + labelPrefix);
  return { ...box, css: await worldToCss(box.x, box.y) };
}
const hubProbe = () => evaluate(`(() => {
  const view = ${VIEW};
  const texts = [];
  const walk = (node) => {
    const label = node.getComponent?.("cc.Label");
    if (label?.string && node.activeInHierarchy) texts.push({ text: label.string, font: label.font?.name ?? null, fontSize: label.fontSize, x: Math.round(node.worldPosition.x), y: Math.round(node.worldPosition.y) });
    (node.children ?? []).forEach(walk);
  };
  walk(cc.director.getScene());
  return {
    focus: view.sceneFocusIndex,
    cards: view.sceneCards.map((n) => n.name),
    arrowLeft: view.sceneArrowViews.find((a) => a.direction < 0)?.enabled,
    arrowRight: view.sceneArrowViews.find((a) => a.direction > 0)?.enabled,
    primary: view.scenePrimaryLabel?.string ?? null,
    comingSoonTexts: texts.filter((t) => t.text.includes("敬请期待") || t.text.includes("更多场景和玩法")),
    sealTexts: texts.filter((t) => t.text === "炉"),
  };
})()`);
const p07Probe = () => evaluate(`(() => {
  const view = ${VIEW};
  const screen = ${COMP}?.screen ?? null;
  const labels = [];
  const boxes = {};
  const walk = (node) => {
    if (!node.activeInHierarchy) return;
    const label = node.getComponent?.("cc.Label");
    if (label?.string) labels.push({ text: label.string, x: Math.round(node.worldPosition.x), y: Math.round(node.worldPosition.y), fontSize: label.fontSize, h: Math.round(node.getComponent("cc.UITransform")?.contentSize?.height ?? 0) });
    if (["OrderIntroWareHalo", "RarityBadge:normal", "RarityBadge:fine", "RarityBadge:rare", "RarityBadge:epic", "RarityBadge:mythic"].includes(node.name)) {
      const size = node.getComponent("cc.UITransform")?.contentSize;
      boxes[node.name] = { x: Math.round(node.worldPosition.x), y: Math.round(node.worldPosition.y), w: Math.round(size?.width ?? 0), h: Math.round(size?.height ?? 0) };
    }
    if (node.name?.startsWith?.("asset:v05.ware.")) {
      const size = node.getComponent("cc.UITransform")?.contentSize;
      boxes.ware = { name: node.name, x: Math.round(node.worldPosition.x), y: Math.round(node.worldPosition.y), w: Math.round(size?.width ?? 0), h: Math.round(size?.height ?? 0) };
    }
    (node.children ?? []).forEach(walk);
  };
  walk(cc.director.getScene());
  const button = Array.from(view?.buttons?.values?.() ?? []).find((b) => b.node?.activeInHierarchy && (b.label?.string ?? "").startsWith("刷新"));
  if (button) boxes.rerollButton = { x: Math.round(button.node.worldPosition.x), y: Math.round(button.node.worldPosition.y), w: button.width, h: button.height, label: button.label.string };
  const requestLabel = labels.find((l) => l.text.includes("先生") || l.text.includes("掌柜"));
  return { screen, labels, boxes, requestLabel, coins: ${API}.getSaveData().coins };
})()`);

await send("Page.enable");
await send("Runtime.enable");
await send("Network.enable");
await send("Network.setCacheDisabled", { cacheDisabled: true });
await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, screenWidth: 390, screenHeight: 844, deviceScaleFactor: 2, mobile: true });
await send("Page.navigate", { url: PREVIEW_URL + "?v=" + Date.now() });
await waitFor("typeof " + API + " !== 'undefined'", 60000);
await waitFor(API + ".getScreen() === 'Intro'", 60000);
await delay(300);
consoleErrors.length = 0;
exceptions.length = 0;

async function setupSave(overrides) {
  await evaluate(`(() => {
    const api = ${API};
    const save = api.getSaveData();
    save.introSeen = true;
    save.pendingSettlement = null;
    save.coins = 500;
    save.fragments = 32;
    save.unlockedToolIds = ["gold-chisel","bronze-mirror","bellows","charcoal-tongs","split-hammer","fire-hood","long-lamp","core-pick"];
    save.unlockedSetIds = [];
    save.bonds = [];
    save.selectedSkin = "default";
    save.paddleLook = "default";
    save.settings.reducedEffects = false;
    save.itemEffectsEnabled = true;
    save.inventory = {};
    save.equipment = { ballItemId: null, paddleItemId: null };
    save.sceneProgress.currentSceneId = "ferry-crossing";
    save.sceneProgress.unlockedSceneIds = ["lantern-street","ancient-temple","farmstead","embroidery-workshop","ferry-crossing"];
    save.sceneProgress.completedOrderIds = [];
    save.sceneProgress.completed = false;
    save.sceneProgress.orders = {};
    save.sceneProgress.orderRarities = { "scene-ferry-crossing-1-tea-lift": "fine" };
    save.chestClaims = {};
    save.codex = {};
    save.seenArtifactIds = [];
    Object.assign(save.sceneProgress, ${JSON.stringify(overrides ?? {})});
    api.loadSaveDataForAutomation(save);
    return true;
  })()`);
  await waitFor(API + ".getScreen() === 'Home'");
  await delay(320);
}

// 1) 场景大厅：停在最后一张场景卡（渡口），右侧箭头可翻、继续向左拖到「敬请期待」
await setupSave({});
await evaluate(`${API}.openSceneHub(); true`);
await waitFor(API + ".getScreen() === 'SceneHub'");
await delay(620);
const lastCard = await hubProbe();
await shot("01-hub-last-card.png");
await drag(320, 430, 70, 430, 9);
const teaserByDrag = await hubProbe();
await shot("02-hub-coming-soon-after-drag.png");

// 2) 预告卡上继续向左拖：停在预告卡；点卡片/主按钮不触发进入场景
await drag(320, 430, 70, 430, 9);
const teaserAfterExtraDrag = await hubProbe();
await clickAt(await worldToCss(0, 91));
await clickAt(await worldToCss(0, -352));
await delay(300);
const teaserAfterClicks = { screen: await evaluate(API + ".getScreen()"), hub: await hubProbe() };

// 3) 右箭头点击：从最后一张场景卡翻到预告卡；左箭头再点回最后一张场景卡
await drag(70, 430, 320, 430, 9);
const backToLastCard = await hubProbe();
await clickAt(await arrowPoint(1));
const teaserByArrow = await hubProbe();
await shot("03-hub-coming-soon-after-arrow.png");
await clickAt(await arrowPoint(-1));
const backByArrow = await hubProbe();

// 4) P07 茶吊订单（精良）：器物在左月洞底纹上，品级在上、刷新在下
await evaluate(`${API}.openSceneOrders("ferry-crossing"); true`);
await waitFor(API + ".getScreen() === 'SceneOrders'");
await delay(420);
await evaluate(`${API}.selectSceneOrder("scene-ferry-crossing-1-tea-lift"); true`);
await waitFor(API + ".getScreen() === 'OrderIntro'");
await delay(620);
const p07Tea = await p07Probe();
await shot("04-p07-tea-lift-fine.png");

// 5) 点刷新按钮：品级换新且排版保持不重叠
const rerollButton = await buttonPoint("刷新");
await clickAt(rerollButton.css);
await delay(620);
const p07AfterReroll = await p07Probe();
await shot("05-p07-after-refresh.png");

// 6) P07 另一张订单（灯市街·灯钩）交叉验证长委托语
await evaluate(`${API}.openSceneOrders("lantern-street"); true`);
await waitFor(API + ".getScreen() === 'SceneOrders'");
await delay(420);
await evaluate(`${API}.selectSceneOrder("scene-lantern-street-1-light-hook"); true`);
await waitFor(API + ".getScreen() === 'OrderIntro'");
await delay(620);
const p07LightHook = await p07Probe();
await shot("06-p07-light-hook.png");

// 7) 新手进度（仅灯市街解锁）：锁定占位卡之后仍可翻到「敬请期待」
await setupSave({ currentSceneId: "lantern-street", unlockedSceneIds: ["lantern-street"], orderRarities: {} });
await evaluate(`${API}.openSceneHub(); true`);
await waitFor(API + ".getScreen() === 'SceneHub'");
await delay(560);
await drag(320, 430, 70, 430, 9);
const lockedCardProbe = await hubProbe();
await drag(320, 430, 70, 430, 9);
const lockedTeaserProbe = await hubProbe();
await shot("07-hub-locked-and-coming-soon.png");

const overlap = (a, b) => a.x - a.w / 2 < b.x + b.w / 2 && a.x + a.w / 2 > b.x - b.w / 2 && a.y - a.h / 2 < b.y + b.h / 2 && a.y + a.h / 2 > b.y - b.h / 2;
function p07OverlapSummary(probe) {
  const { ware, rerollButton } = probe.boxes;
  const requestLabel = probe.requestLabel;
  const badge = Object.entries(probe.boxes).find(([key]) => key.startsWith("RarityBadge:"))?.[1] ?? null;
  const halo = probe.boxes.OrderIntroWareHalo ?? null;
  return {
    wareVsButton: rerollButton ? overlap(ware, rerollButton) : null,
    badgeVsButton: rerollButton && badge ? overlap(badge, rerollButton) : null,
    requestVsHalo: requestLabel && halo ? (requestLabel.y - requestLabel.h / 2) < (halo.y + halo.h / 2) : null,
  };
}

const result = {
  generatedAt: new Date().toISOString(),
  viewport: { cssWidth: 390, cssHeight: 844, deviceScaleFactor: 2 },
  shots,
  hub: { lastCard, teaserByDrag, teaserAfterExtraDrag, teaserAfterClicks, backToLastCard, teaserByArrow, backByArrow, lockedCardProbe, lockedTeaserProbe },
  p07: { teaLift: p07Tea, afterReroll: p07AfterReroll, lightHook: p07LightHook, overlaps: { teaLift: p07OverlapSummary(p07Tea), afterReroll: p07OverlapSummary(p07AfterReroll), lightHook: p07OverlapSummary(p07LightHook) } },
  consoleErrors,
  exceptions,
};
await fs.writeFile(path.join(OUT, "probe.json"), JSON.stringify(result, null, 2) + "\n");
console.log(JSON.stringify({
  shots: Object.keys(shots).length,
  lastCard: { focus: lastCard.focus, arrowRight: lastCard.arrowRight, primary: lastCard.primary },
  teaserByDrag: { focus: teaserByDrag.focus, arrowLeft: teaserByDrag.arrowLeft, arrowRight: teaserByDrag.arrowRight, primary: teaserByDrag.primary, texts: teaserByDrag.comingSoonTexts, seal: teaserByDrag.sealTexts },
  teaserAfterExtraDrag: { focus: teaserAfterExtraDrag.focus },
  teaserAfterClicks: { screen: teaserAfterClicks.screen, focus: teaserAfterClicks.hub.focus },
  backToLastCard: { focus: backToLastCard.focus, primary: backToLastCard.primary },
  teaserByArrow: { focus: teaserByArrow.focus },
  backByArrow: { focus: backByArrow.focus },
  p07Tea: { screen: p07Tea.screen, boxes: p07Tea.boxes, requestLabel: p07Tea.requestLabel, coins: p07Tea.coins },
  p07AfterReroll: { boxes: p07AfterReroll.boxes, coins: p07AfterReroll.coins },
  p07LightHook: { boxes: p07LightHook.boxes, requestLabel: p07LightHook.requestLabel },
  overlaps: result.p07.overlaps,
  locked: { cards: lockedTeaserProbe.cards, focus: lockedTeaserProbe.focus },
  consoleErrors: consoleErrors.length,
  exceptions: exceptions.length,
}, null, 2));
if (consoleErrors.length || exceptions.length) process.exitCode = 1;
ws.close();
