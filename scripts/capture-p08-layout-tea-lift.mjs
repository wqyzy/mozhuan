import fs from "node:fs/promises";
import path from "node:path";
import { completeSceneOrder, createInitialSaveData } from "../game/assets/scripts/core/save.ts";
import { getSceneOrders } from "../game/assets/scripts/data/scenes.ts";

const ROOT = process.cwd();
const OUT = path.join(ROOT, "docs/validation/evidence/2026-12-15-p08-layout-tea-lift");
const BASE_URL = process.env.CAPTURE_BASE_URL || "http://127.0.0.1:8792/index.html";
const CDP_PORT = process.env.CDP_PORT || "9235";
await fs.mkdir(OUT, { recursive: true });

const version = await fetch("http://127.0.0.1:" + CDP_PORT + "/json/version").then((r) => r.json());
const target = (await fetch("http://127.0.0.1:" + CDP_PORT + "/json/list").then((r) => r.json())).find((t) => t.type === "page");
if (!target) throw new Error("no page");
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
    message.error ? entry.reject(new Error(JSON.stringify(message.error))) : entry.resolve(message.result);
    return;
  }
  if (message.method === "Runtime.consoleAPICalled" && message.params.type === "error") consoleErrors.push(message.params.args.map((a) => a.value ?? a.description ?? "").join(" "));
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
async function waitFor(expression) {
  const start = Date.now();
  while (Date.now() - start < 20000) {
    if (await evaluate(expression)) return;
    await delay(100);
  }
  throw new Error("timeout " + expression);
}
async function shot(file) {
  const s = await send("Page.captureScreenshot", { format: "png", fromSurface: true, captureBeyondViewport: false });
  await fs.writeFile(path.join(OUT, file), Buffer.from(s.data, "base64"));
}

const PROBE = `(() => {
  const buttons = [];
  const panels = [];
  const sprites = [];
  const walk = (node, parentName) => {
    const ut = node.getComponent && node.getComponent("cc.UITransform");
    if (node.name === "PixelPanel") {
      panels.push({ x: node.position.x, y: node.position.y, width: ut ? ut.contentSize.width : null, height: ut ? ut.contentSize.height : null, active: node.activeInHierarchy });
    }
    if (node.name === "PixelButton") {
      const labelNode = node.getChildByName("ButtonLabel");
      const label = labelNode && labelNode.getComponent("cc.Label");
      const labelTransform = labelNode && labelNode.getComponent("cc.UITransform");
      const children = (node.children || []).map((child) => {
        const cut = child.getComponent("cc.UITransform");
        const childLabel = child.getComponent("cc.Label");
        return { name: child.name, x: child.position.x, y: child.position.y, width: cut ? cut.contentSize.width : null, height: cut ? cut.contentSize.height : null, active: child.activeInHierarchy, text: childLabel ? childLabel.string : null };
      });
      buttons.push({
        label: label ? label.string : "",
        labelVisible: labelNode ? labelNode.activeInHierarchy : false,
        x: node.position.x, y: node.position.y,
        width: ut ? ut.contentSize.width : null, height: ut ? ut.contentSize.height : null,
        labelX: labelNode ? labelNode.position.x : null, labelY: labelNode ? labelNode.position.y : null,
        labelWidth: labelTransform ? labelTransform.contentSize.width : null,
        fontSize: label ? label.fontSize : null,
        labelAlign: label ? label.horizontalAlign : null,
        children,
      });
    }
    if (node.name && node.name.indexOf("asset:") === 0) {
      const cut = node.getComponent("cc.UITransform");
      sprites.push({ name: node.name, parent: parentName, x: node.position.x, y: node.position.y, worldX: node.worldPosition ? node.worldPosition.x : null, worldY: node.worldPosition ? node.worldPosition.y : null, width: cut ? cut.contentSize.width : null, height: cut ? cut.contentSize.height : null, active: node.activeInHierarchy });
    }
    for (const child of node.children || []) walk(child, node.name);
  };
  walk(cc.director.getScene(), "Scene");
  return { screen: globalThis.__furnaceFireAutomation__.getScreen(), buttons, panels, sprites };
})()`;
async function probe() {
  return evaluate(PROBE);
}

await send("Page.enable");
await send("Runtime.enable");
await send("Network.enable");
await send("Network.setCacheDisabled", { cacheDisabled: true });
await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
await send("Page.navigate", { url: BASE_URL });
await waitFor("typeof globalThis.__furnaceFireAutomation__ !== 'undefined'");
await evaluate("localStorage.clear(); true");
await send("Page.reload", { ignoreCache: true });
await waitFor("typeof globalThis.__furnaceFireAutomation__ !== 'undefined'");
await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, screenWidth: 390, screenHeight: 844, deviceScaleFactor: 2, mobile: true });
await delay(1600);
consoleErrors.length = 0;
exceptions.length = 0;
await evaluate("globalThis.__furnaceFireAutomation__.skipIntro(); true");
await delay(350);

const canvasRect = await evaluate("(() => { const c = document.querySelector('canvas'); if (!c) return null; const r = c.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; })()");
if (!canvasRect) throw new Error("no canvas");
const scale = canvasRect.width / 720;
const w2s = (worldX, worldY) => ({ x: canvasRect.x + (worldX + 360) * scale, y: canvasRect.y + (canvasRect.height - 1280 * scale) / 2 + (640 - worldY) * scale });
async function tapWorld(worldX, worldY) {
  const p = w2s(worldX, worldY);
  await send("Input.dispatchMouseEvent", { type: "mousePressed", x: p.x, y: p.y, button: "left", clickCount: 1 });
  await delay(90);
  await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: p.x, y: p.y, button: "left", clickCount: 1 });
  await delay(520);
}

function buildSave(toolIds) {
  let save = createInitialSaveData();
  save.introSeen = true;
  save.unlockedToolIds = toolIds;
  for (const sceneId of ["lantern-street", "ancient-temple", "farmstead", "embroidery-workshop"]) {
    getSceneOrders(sceneId).forEach((order, index) => {
      save = completeSceneOrder(save, { roundId: "layout-" + sceneId + "-" + index, orderId: order.id, rarity: order.rarity ?? "normal", score: 100, price: 10, elapsedMs: 60000, appliedAt: "2026-12-15T00:00:00.000Z" });
    });
  }
  return save;
}
async function loadSave(save) {
  await evaluate("globalThis.__furnaceFireAutomation__.loadSaveDataForAutomation(" + JSON.stringify(save) + "); true");
  await delay(450);
}
async function enterToolSelect(toolIds) {
  await loadSave(buildSave(toolIds));
  await evaluate("globalThis.__furnaceFireAutomation__.openSceneOrders('ferry-crossing'); true");
  await delay(450);
  await evaluate("globalThis.__furnaceFireAutomation__.selectSceneOrder('scene-ferry-crossing-1-tea-lift'); true");
  await delay(450);
  await evaluate("globalThis.__furnaceFireAutomation__.confirmOrder(); true");
  await delay(650);
  return evaluate("globalThis.__furnaceFireAutomation__.getScreen()");
}

const evidence = { runtime: { projectType: "web-mobile", browser: version.Browser, viewport: { width: 390, height: 844, deviceScaleFactor: 2 }, canvasRect, scale }, screens: {}, probes: {}, checks: {}, consoleErrors, exceptions };

// 1. 渡口订单列表：茶吊（新素材）与壶钩/缆环/锚链/锚钩同系列
await loadSave(buildSave(["split-hammer", "gold-chisel", "official-mold", "bellows"]));
await evaluate("globalThis.__furnaceFireAutomation__.openSceneOrders('ferry-crossing'); true");
await delay(650);
await shot("01-ferry-orders-tea-lift.png");
evidence.screens.ferryOrders = await evaluate("globalThis.__furnaceFireAutomation__.getScreen()");
const ferryProbe = await probe();
evidence.probes.ferryOrders = { sprites: ferryProbe.sprites.filter((s) => s.name.indexOf("tea-lift") >= 0 || s.name.indexOf("b09") >= 0 || s.name.indexOf("kettle") >= 0) };

// 2. 茶吊订单说明页：大图核对新素材
await evaluate("globalThis.__furnaceFireAutomation__.selectSceneOrder('scene-ferry-crossing-1-tea-lift'); true");
await delay(650);
await shot("02-ferry-order-intro-tea-lift.png");
evidence.screens.ferryOrderIntro = await evaluate("globalThis.__furnaceFireAutomation__.getScreen()");
const introProbe = await probe();
evidence.probes.ferryOrderIntro = { sprites: introProbe.sprites.filter((s) => s.name.indexOf("tea-lift") >= 0) };

// 3. P08 默认（不带炉具）：订单框 → 开炉 → 炉具选择大框
const screenP08None = await enterToolSelect(["split-hammer", "gold-chisel", "official-mold", "bellows"]);
await shot("03-p08-tool-select-none.png");
const p08None = await probe();
evidence.screens.p08None = screenP08None;
evidence.probes.p08None = { panels: p08None.panels, buttons: p08None.buttons };

// 4. 真实触摸选“分光锤”：开炉按钮显示“开炉 · 分光锤”
await tapWorld(0, -68);
await shot("04-p08-tool-select-split-hammer.png");
const p08Hammer = await probe();
evidence.probes.p08SplitHammer = { buttons: p08Hammer.buttons };

// 5. 改选“错金錾”：开炉按钮显示“开炉 · 错金錾”
await tapWorld(0, -196);
await shot("05-p08-tool-select-gold-chisel.png");
const p08Chisel = await probe();
evidence.probes.p08GoldChisel = { buttons: p08Chisel.buttons };

// 6. 点“不带炉具”清空选择：开炉按钮回到“开炉”
await tapWorld(0, 60);
const p08Cleared = await probe();
evidence.probes.p08Cleared = { buttons: p08Cleared.buttons };
const primaryLabel = (p) => (p.buttons.find((b) => b.labelVisible && b.label.indexOf("开炉") === 0) || {}).label ?? null;

// 7. 不选炉具直接点开炉 → 进入战斗
await tapWorld(0, 276);
const afterStartNone = await evaluate("globalThis.__furnaceFireAutomation__.getScreen()");
await delay(300);
evidence.screens.afterStartNone = afterStartNone;

// 8. 选“分光锤”后点开炉 → 进入战斗
await enterToolSelect(["split-hammer", "gold-chisel", "official-mold", "bellows"]);
await tapWorld(0, -68);
await tapWorld(0, 276);
const afterStartHammer = await evaluate("globalThis.__furnaceFireAutomation__.getScreen()");
await delay(300);
evidence.screens.afterStartHammer = afterStartHammer;

// 9. 空态回归（没有任何炉具）：开炉 + 返回同尺寸
const screenEmpty = await enterToolSelect([]);
await shot("06-p08-tool-select-empty.png");
const p08Empty = await probe();
evidence.screens.p08Empty = screenEmpty;
evidence.probes.p08Empty = { panels: p08Empty.panels, buttons: p08Empty.buttons };

// 10. P12 改炉卡三选一 / 四选一：真实打到“核心半血出改炉卡”，核对素材列与文字列固定对齐
async function captureRealChoice(withBond, file) {
  let save;
  if (withBond) {
    // 通关灯市三单后“上元灯器”羁绊生效 → 四选一（第 4 张请帮手）。
    save = buildSave(["split-hammer"]);
  } else {
    // 三选一：不写图鉴通关记录，避免自动解锁“上元灯器”羁绊。
    save = createInitialSaveData();
    save.introSeen = true;
    save.unlockedToolIds = ["split-hammer"];
    save.sceneProgress = { ...save.sceneProgress, currentSceneId: "lantern-street", unlockedSceneIds: ["lantern-street", "ancient-temple", "farmstead", "embroidery-workshop", "ferry-crossing"], completedOrderIds: [], orders: {} };
  }
  await loadSave(save);
  const loadedBonds = await evaluate("(globalThis.__furnaceFireAutomation__.getSaveData().bonds || []).slice()");
  await evaluate("globalThis.__furnaceFireAutomation__.startOrder('scene-lantern-street-1-light-hook'); true");
  await waitFor("globalThis.__furnaceFireAutomation__.getScreen() === 'Round'");
  await delay(350);
  const sim = await evaluate("(() => { const api = globalThis.__furnaceFireAutomation__; const snap = api.simulate(600, true, false, false); return { state: snap ? snap.state : null, offeredCardIds: snap ? snap.offeredCardIds : null }; })()");
  await delay(600);
  await shot(file);
  const p = await probe();
  const cardButtons = p.buttons.filter((b) => b.labelVisible && b.label.indexOf("\n") >= 0);
  const cards = cardButtons.map((b) => {
    const icon = b.children.find((c) => c.name.indexOf("asset:") === 0 && c.width === 48 && c.height === 48);
    const background = b.children.find((c) => c.name.indexOf("ticket") >= 0);
    return {
      label: b.label.replace(/\n/g, " / "),
      card: { x: b.x, y: b.y, width: b.width, height: b.height },
      background: background ? background.name : null,
      icon: icon ? { name: icon.name, x: icon.x, y: icon.y, width: icon.width, height: icon.height, leftEdge: icon.x - icon.width / 2, rightEdge: icon.x + icon.width / 2 } : null,
      text: { x: b.labelX, y: b.labelY, width: b.labelWidth, leftEdge: b.labelX - b.labelWidth / 2, fontSize: b.fontSize, align: b.labelAlign },
    };
  });
  return { sim, cards, loadedBonds };
}
const choice3Run = await captureRealChoice(false, "07-p12-choice-three-cards.png");
const choice4Run = await captureRealChoice(true, "08-p12-choice-four-cards.png");
const choice3 = choice3Run.cards;
const choice4 = choice4Run.cards;
evidence.probes.choice3 = { sim: choice3Run.sim, bonds: choice3Run.loadedBonds, cards: choice3 };
evidence.probes.choice4 = { sim: choice4Run.sim, bonds: choice4Run.loadedBonds, cards: choice4 };

// 校验
const primaryNone = p08None.buttons.find((b) => b.labelVisible && b.label === "开炉");
const boxPanel = p08None.panels.find((p) => p.width === 636 && p.height === 740);
const rows = p08None.buttons.filter((b) => b.width === 596 && b.height === 120).sort((a, b) => b.y - a.y);
const rowIcons = p08Hammer.buttons.filter((b) => b.width === 596 && b.height === 120).flatMap((b) => b.children.filter((c) => c.name.indexOf("asset:") === 0 && c.width === 48 && c.height === 48));
const rowLabels = p08Hammer.buttons.filter((b) => b.width === 596 && b.height === 120).flatMap((b) => b.children.filter((c) => c.name === "ButtonLabel"));
evidence.checks = {
  p08PrimaryUnderSummary: Boolean(primaryNone && primaryNone.width === 636 && primaryNone.height === 96 && primaryNone.x === 0 && primaryNone.y === 276),
  p08ToolBoxBelowPrimary: Boolean(boxPanel && boxPanel.x === 0 && boxPanel.y === -162),
  p08FiveRowsInsideBox: rows.length === 5,
  p08NoneRowLabel: rows.some((b) => b.label === "不带炉具"),
  p08PrimaryDefaultLabel: primaryLabel(p08None) === "开炉",
  p08PrimaryShowsSplitHammer: primaryLabel(p08Hammer) === "开炉 · 分光锤",
  p08PrimaryShowsGoldChisel: primaryLabel(p08Chisel) === "开炉 · 错金錾",
  p08PrimaryClearedBackToDefault: primaryLabel(p08Cleared) === "开炉",
  p08RowIconsAligned: new Set(rowIcons.map((c) => c.x)).size === 1,
  p08RowLabelsAligned: new Set(rowLabels.map((c) => c.x)).size === 1,
  p08StartsWithoutTool: afterStartNone === "Round",
  p08StartsWithTool: afterStartHammer === "Round",
  p08DefaultMarksNoneRow: (() => { const r = p08None.buttons.find((b) => b.label === "不带炉具"); return Boolean(r && r.children.some((c) => c.text === "已选")); })(),
  p08HammerMarksHammerRow: (() => { const marked = p08Hammer.buttons.filter((b) => b.width === 596 && b.children.some((c) => c.text === "已选")); return marked.length === 1 && marked[0].y === -68 && marked[0].children.some((c) => c.text === "分光锤"); })(),
  p08ChiselMarksChiselRow: (() => { const marked = p08Chisel.buttons.filter((b) => b.width === 596 && b.children.some((c) => c.text === "已选")); return marked.length === 1 && marked[0].y === -196 && marked[0].children.some((c) => c.text === "错金錾"); })(),
  p08ClearedMarksNoneRow: (() => { const marked = p08Cleared.buttons.filter((b) => b.width === 596 && b.children.some((c) => c.text === "已选")); return marked.length === 1 && marked[0].label === "不带炉具"; })(),
  p08EmptyKeepsTwoEqualButtons: p08Empty.buttons.filter((b) => b.labelVisible).length === 2 && (() => { const p = p08Empty.buttons.find((b) => b.label === "开炉"); const r = p08Empty.buttons.find((b) => b.label === "返回"); return Boolean(p && r && p.width === r.width && p.height === r.height && p.width === 540 && p.height === 96); })(),
  choice3HasThreeCards: choice3.length === 3 && choice3Run.sim.state === "Choice",
  choice4HasFourCards: choice4.length === 4 && choice4Run.sim.state === "Choice",
  choice3IconsAligned: choice3.length === 3 && choice3.every((c) => c.icon && c.icon.leftEdge === choice3[0].icon.leftEdge && c.icon.x === choice3[0].icon.x),
  choice3TextsAligned: choice3.length === 3 && choice3.every((c) => c.text.leftEdge === choice3[0].text.leftEdge),
  choice4IconsAligned: choice4.length === 4 && choice4.every((c) => c.icon && c.icon.leftEdge === choice4[0].icon.leftEdge && c.icon.x === choice4[0].icon.x),
  choice4TextsAligned: choice4.length === 4 && choice4.every((c) => c.text.leftEdge === choice4[0].text.leftEdge),
};
evidence.ok = Object.values(evidence.checks).every(Boolean) && consoleErrors.length === 0 && exceptions.length === 0;
await fs.writeFile(path.join(OUT, "p08-layout-tea-lift-evidence.json"), JSON.stringify(evidence, null, 2));
console.log(JSON.stringify({ ok: evidence.ok, checks: evidence.checks, screens: evidence.screens, consoleErrors: consoleErrors.length, exceptions: exceptions.length }, null, 2));
ws.close();
