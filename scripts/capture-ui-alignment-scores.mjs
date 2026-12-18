// 三处界面修复取证：首页快捷入口、古寺订单得分、改炉卡片固定列。
// 先启动指向 game/build/web-mobile 的 http.server 8765 与 Chrome 9222，再运行 node scripts/capture-ui-alignment-scores.mjs。
import fs from "node:fs/promises";
import path from "node:path";

const ROOT = process.cwd();
const OUT = path.join(ROOT, "docs/validation/evidence/2026-12-15-ui-alignment-scores");
const PAGES = path.join(OUT, "pages");
await fs.mkdir(PAGES, { recursive: true });
const CDP_PORT = process.env.CDP_PORT ?? "9222";
const PREVIEW_URL = process.env.PREVIEW_URL ?? "http://127.0.0.1:8765/index.html";
const target = (await fetch(`http://127.0.0.1:${CDP_PORT}/json/list`).then((response) => response.json())).find((item) => item.type === "page");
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
    await delay(100);
  }
  throw new Error("timeout " + expression);
}
const hasLabel = (label) => `(() => { let found = false; const walk = (node) => { if (!node) return; if (node.getComponent?.("cc.Label")?.string === ${JSON.stringify(label)}) found = true; for (const child of node.children ?? []) walk(child); }; walk(cc.director.getScene()); return found; })()`;
const results = [];
function check(name, actual, expected) {
  const pass = JSON.stringify(actual) === JSON.stringify(expected);
  results.push({ name, pass, actual, expected });
  if (!pass) throw new Error("check failed: " + name + " actual=" + JSON.stringify(actual) + " expected=" + JSON.stringify(expected));
}
const uniqueRounded = (values, digits = 3) => [...new Set(values.map((value) => Number(Number(value).toFixed(digits))))];
async function shot(name) {
  const result = await send("Page.captureScreenshot", { format: "png", fromSurface: true, captureBeyondViewport: false });
  const file = path.join(PAGES, name);
  await fs.writeFile(file, Buffer.from(result.data, "base64"));
  return path.relative(ROOT, file);
}

const PROBE = `(() => {
  const api = globalThis.__furnaceFireAutomation__;
  const scene = cc.director.getScene();
  const game = scene?.children?.[0]?.components?.find((component) => component.saveData);
  const view = game?.grayboxView;
  const activeButtons = Array.from(view?.buttons?.values?.() ?? []).filter((button) => button.node?.activeInHierarchy);
  const nodeSize = (node) => {
    const transform = node?.getComponent?.("cc.UITransform");
    return { width: transform?.contentSize?.width ?? null, height: transform?.contentSize?.height ?? null };
  };
  const relativePosition = (ancestor, node) => {
    let x = node.position.x;
    let y = node.position.y;
    let cursor = node.parent;
    while (cursor && cursor !== ancestor) { x += cursor.position.x; y += cursor.position.y; cursor = cursor.parent; }
    return { x, y };
  };
  const readIcon = (button) => {
    if (!button.icon) return null;
    const position = relativePosition(button.node, button.icon.node);
    return { name: button.icon.node.name, x: position.x, y: position.y, ...nodeSize(button.icon.node), hasFrame: Boolean(button.icon.spriteFrame) };
  };
  const readLabel = (button) => {
    const node = button.label.node;
    const position = relativePosition(button.node, node);
    const size = nodeSize(node);
    return {
      text: button.label.string, x: position.x, y: position.y, width: size.width, height: size.height,
      fontSize: button.label.fontSize, lineHeight: button.label.lineHeight,
      leftAligned: button.label.horizontalAlign === cc.Label.HorizontalAlign.LEFT,
      rightAligned: button.label.horizontalAlign === cc.Label.HorizontalAlign.RIGHT,
      leftBoundary: position.x - size.width / 2, rightBoundary: position.x + size.width / 2,
      color: [button.label.color.r, button.label.color.g, button.label.color.b],
    };
  };
  const shortcuts = activeButtons.filter((button) => button.style === "compact" && ["炉具铺", "场景宝箱", "图鉴", "设置"].includes(button.label.string)).map((button) => ({
    label: button.label.string, x: button.node.position.x, y: button.node.position.y, width: button.width, height: button.height,
    icon: readIcon(button), text: readLabel(button),
  })).sort((a, b) => b.y - a.y || a.x - b.x);
  const choiceCards = activeButtons.filter((button) => button.icon?.node?.name?.startsWith("asset:v05.card.")).map((button) => ({
    y: button.node.position.y, width: button.width, height: button.height, icon: readIcon(button), text: readLabel(button),
  })).sort((a, b) => b.y - a.y);
  const tickets = [];
  for (const button of activeButtons) {
    if (button.style !== "button" || Math.abs(button.width - 636) > 1 || Math.abs(button.height - 120) > 1) continue;
    const labels = [];
    const walkLabels = (node, offsetX, offsetY, depth) => {
      if (depth > 4) return;
      const label = node.getComponent?.("cc.Label");
      if (label?.string) {
        const size = nodeSize(node);
        labels.push({
          text: label.string, x: offsetX, y: offsetY, width: size.width, height: size.height,
          fontSize: label.fontSize, lineHeight: label.lineHeight,
          leftAligned: label.horizontalAlign === cc.Label.HorizontalAlign.LEFT,
          rightAligned: label.horizontalAlign === cc.Label.HorizontalAlign.RIGHT,
          leftBoundary: offsetX - size.width / 2, rightBoundary: offsetX + size.width / 2,
          color: [label.color.r, label.color.g, label.color.b],
        });
      }
      for (const child of node.children ?? []) walkLabels(child, offsetX + child.position.x, offsetY + child.position.y, depth + 1);
    };
    for (const child of button.node.children ?? []) walkLabels(child, child.position.x, child.position.y, 0);
    tickets.push({ y: button.node.position.y, labels });
  }
  tickets.sort((a, b) => b.y - a.y);
  const allTexts = [];
  const gatherTexts = (node) => { if (!node) return; const label = node.getComponent?.("cc.Label"); if (label?.string) allTexts.push(label.string); for (const child of node.children ?? []) gatherTexts(child); };
  gatherTexts(view?.uiRoot);
  return { screen: api?.getScreen?.(), shortcuts, choiceCards, tickets, allTexts };
})()`;
const probe = () => evaluate(PROBE);

const ALL_SCENES = ["lantern-street", "ancient-temple", "farmstead", "embroidery-workshop", "ferry-crossing"];
const ANCIENT_IDS = [
  "scene-ancient-temple-1-bell-clapper",
  "scene-ancient-temple-2-qing-striker",
  "scene-ancient-temple-3-incense-burner",
  "scene-ancient-temple-4-buddhist-lamp-stand",
  "scene-ancient-temple-5-small-bronze-bell",
];

async function loadHomeSave() {
  await evaluate(`(() => {
    const api = globalThis.__furnaceFireAutomation__;
    const save = api.getSaveData();
    save.introSeen = true;
    save.pendingSettlement = null;
    save.coins = 999;
    save.fragments = 12;
    save.sceneProgress.currentSceneId = "lantern-street";
    save.sceneProgress.unlockedSceneIds = ${JSON.stringify(ALL_SCENES)};
    save.sceneProgress.completedOrderIds = [];
    save.sceneProgress.completed = false;
    save.sceneProgress.orders = {};
    save.chestClaims = {};
    api.loadSaveDataForAutomation(save);
    return true;
  })()`);
  await waitFor("globalThis.__furnaceFireAutomation__.getScreen() === 'Home'");
  await delay(450);
}
async function openSceneOrders(sceneId) {
  await evaluate(`globalThis.__furnaceFireAutomation__.openSceneOrders(${JSON.stringify(sceneId)}); true`);
  await waitFor("globalThis.__furnaceFireAutomation__.getScreen() === 'SceneOrders'");
  await delay(700);
}
async function loadAncientSave(completedCount, scores, chestClaims) {
  await evaluate(`(() => {
    const api = globalThis.__furnaceFireAutomation__;
    const save = api.getSaveData();
    const ids = ${JSON.stringify(ANCIENT_IDS)};
    const scores = ${JSON.stringify(scores)};
    save.introSeen = true;
    save.pendingSettlement = null;
    save.coins = 88;
    save.fragments = 0;
    save.sceneProgress.currentSceneId = "ancient-temple";
    save.sceneProgress.unlockedSceneIds = ${JSON.stringify(ALL_SCENES)};
    save.sceneProgress.completedOrderIds = ids.slice(0, ${completedCount});
    save.sceneProgress.completed = false;
    save.sceneProgress.orders = {};
    for (let i = 0; i < ${completedCount}; i += 1) {
      save.sceneProgress.orders[ids[i]] = { bestScore: scores[i], bestTimeMs: 52000 + i * 17000, clears: 1, firstClearAt: "2026-12-15T04:00:00.000Z" };
    }
    save.chestClaims = ${JSON.stringify(chestClaims)};
    api.loadSaveDataForAutomation(save);
    return true;
  })()`);
  await waitFor("globalThis.__furnaceFireAutomation__.getScreen() === 'Home'");
  await delay(450);
  await openSceneOrders("ancient-temple");
}

await send("Page.enable");
await send("Runtime.enable");
await send("Network.enable");
await send("Network.setCacheDisabled", { cacheDisabled: true });
await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, screenWidth: 390, screenHeight: 844, deviceScaleFactor: 2, mobile: true });
await send("Page.navigate", { url: PREVIEW_URL });
await waitFor("typeof globalThis.__furnaceFireAutomation__ !== 'undefined'");
await evaluate("localStorage.clear(); true");
await send("Page.reload", { ignoreCache: true });
await waitFor("typeof globalThis.__furnaceFireAutomation__ !== 'undefined'");
await waitFor(hasLabel("点击继续"), 40000);
consoleErrors.length = 0;
exceptions.length = 0;

// 1. 首页：四个快捷入口使用固定图标列和文字列。
await loadHomeSave();
await evaluate("globalThis.__furnaceFireAutomation__.openSceneHub(); true");
await waitFor("globalThis.__furnaceFireAutomation__.getScreen() === 'SceneHub'");
await delay(800);
let state = await probe();
const home = { shortcuts: state.shortcuts };
const homeShot = await shot("01-home-shortcuts.png");
check("首页有四个快捷入口，顺序固定", state.shortcuts.map((item) => item.label), ["炉具铺", "场景宝箱", "图鉴", "设置"]);
check("首页四个图标中心在同一列", uniqueRounded(state.shortcuts.map((item) => item.icon.x)), [-54]);
check("首页四个图标垂直居中在同一高度", uniqueRounded(state.shortcuts.map((item) => item.icon.y)), [0]);
check("首页四个图标等大且素材已加载", state.shortcuts.map((item) => [item.icon.width, item.icon.height, item.icon.hasFrame]), [[48, 48, true], [48, 48, true], [48, 48, true], [48, 48, true]]);
check("首页四段文字左边界在同一列", uniqueRounded(state.shortcuts.map((item) => item.text.leftBoundary)), [-30]);
check("首页四段文字垂直居中在同一高度", uniqueRounded(state.shortcuts.map((item) => item.text.y)), [0]);
check("首页四段文字全部左对齐", state.shortcuts.map((item) => item.text.leftAligned), [true, true, true, true]);
check("首页四个文字字号相同", uniqueRounded(state.shortcuts.map((item) => item.text.fontSize)), [24]);

// 2. 古寺订单：五单已完成，总分 492/500，三单满分、两单差 4 分。
await loadHomeSave();
await loadAncientSave(5, [100, 96, 100, 96, 100], {});
// 用真实领奖入口打开青铜、白银两档宝箱，再重绘订单页，复现用户截图里的“已打开 2/3”。
await evaluate("(() => { const api = globalThis.__furnaceFireAutomation__; api.claimSceneChest('ancient-temple', 375); api.claimSceneChest('ancient-temple', 450); return true; })()");
await delay(3200);
await openSceneOrders("ancient-temple");
state = await probe();
const ordersFull = { tickets: state.tickets, allTexts: state.allTexts };
const ordersFullShot = await shot("02-ancient-temple-orders-492.png");
const fullTickets = state.tickets;
check("古寺订单页展示五张票券", fullTickets.length, 5);
check("总分与宝箱进度正确显示", ["场景总分 492/500", "已打开 2/3"].every((label) => state.allTexts.includes(label)), true);
const fullScoreLabels = fullTickets.map((ticket) => ticket.labels.find((item) => item.fontSize === 20 && item.leftAligned));
check("每张票券都有得分说明", fullScoreLabels.every(Boolean), true);
check("三单满分、两单还差 4 分", fullScoreLabels.map((item) => item.text), ["100/100 分 · 满分", "96/100 分 · 还差 4 分", "100/100 分 · 满分", "96/100 分 · 还差 4 分", "100/100 分 · 满分"]);
const fullLeftLabels = fullTickets.flatMap((ticket) => ticket.labels.filter((item) => item.leftAligned));
check("五张票券的标题、玩法、得分共用同一条左边界", uniqueRounded(fullLeftLabels.map((item) => item.leftBoundary)), [-170]);
check("五张票券三行文字纵向位置一致", uniqueRounded(fullLeftLabels.map((item) => item.y), 1), [32, 0, -33]);
const fullLabelColor = fullScoreLabels[0].color;
const partialLabelColor = fullScoreLabels[1].color;
check("满分与未满分用不同颜色区分", JSON.stringify(fullLabelColor) !== JSON.stringify(partialLabelColor), true);
const fullScoreColors = fullScoreLabels.filter((item) => item.text.includes("满分")).map((item) => item.color.join(","));
const partialScoreColors = fullScoreLabels.filter((item) => item.text.includes("还差")).map((item) => item.color.join(","));
check("五单中的三单满分使用同一种强调色", new Set(fullScoreColors).size, 1);
check("五单中的两单未满分使用同一种提醒色", new Set(partialScoreColors).size, 1);
const fullColorGroups = new Map();
for (const item of fullScoreLabels) { const key = item.color.join(","); if (!fullColorGroups.has(key)) fullColorGroups.set(key, []); fullColorGroups.get(key).push(item.text); }
check("得分颜色只区分满分与未满分两类", fullColorGroups.size, 2);
const rowBounds = fullTickets.flatMap((ticket) => ticket.labels).every((item) => Math.abs(item.y) + item.height / 2 <= 60.01);
check("订单文字与图标都在票券边界以内", rowBounds, true);
const leftRightBoundary = Math.max(...fullLeftLabels.map((item) => item.rightBoundary));
const rightColumnBoundary = Math.min(...fullTickets.flatMap((ticket) => ticket.labels.filter((item) => item.rightAligned).map((item) => item.leftBoundary)));
check("左侧得分与右侧状态价格保留间距", rightColumnBoundary - leftRightBoundary >= 20, true);

// 3. 古寺订单混合状态：满分、未满、当前可接、未解锁都能辨别。
await evaluate("globalThis.__furnaceFireAutomation__.openSceneHub(); true");
await waitFor("globalThis.__furnaceFireAutomation__.getScreen() === 'SceneHub'");
await loadAncientSave(2, [100, 92, 0, 0, 0], {});
state = await probe();
const ordersMixed = { tickets: state.tickets, allTexts: state.allTexts };
const ordersMixedShot = await shot("03-ancient-temple-orders-mixed.png");
const mixedScoreLabels = state.tickets.map((ticket) => ticket.labels.find((item) => item.fontSize === 20 && item.leftAligned));
check("待接单与未解锁也显示满分上限说明", mixedScoreLabels.map((item) => item.text), ["100/100 分 · 满分", "92/100 分 · 还差 8 分", "尚未得分 · 满分 100 分", "满分 100 分 · 未解锁", "满分 100 分 · 未解锁"]);
const mixedLeftLabels = state.tickets.flatMap((ticket) => ticket.labels.filter((item) => item.leftAligned));
check("混合状态所有票券仍共用同一文字列", uniqueRounded(mixedLeftLabels.map((item) => item.leftBoundary)), [-170]);

// 4. 改炉三选一：图标列与文字列固定，三张卡标题和说明行都不漂移。
await loadHomeSave();
await evaluate("globalThis.__furnaceFireAutomation__.startOrder('scene-lantern-street-1-light-hook'); true");
await waitFor("globalThis.__furnaceFireAutomation__.getScreen() === 'Round'");
await evaluate("globalThis.__furnaceFireAutomation__.setPaused(true); true");
await delay(300);
const showCards = `(cards) => { const game = cc.director.getScene().children[0].components.find((component) => component.saveData); game.grayboxView.showChoice(cards, 0); return true; }`;
await evaluate(`(${showCards})([
  { id: "add-coal", name: "添一把炭", benefit: "+1 球", cost: "球速 +5%" },
  { id: "change-water", name: "换一勺水", benefit: "破碎范围 +1 砖", cost: "显形变慢 1.5 秒" },
  { id: "seal-furnace", name: "封这一炉", benefit: "挡板 +20% 到终局", cost: "连击倍率上限 -1" },
])`);
await delay(650);
state = await probe();
const choiceThree = { cards: state.choiceCards };
const choiceThreeShot = await shot("04-choice-three-cards.png");
check("改炉三选一显示三张卡", state.choiceCards.length, 3);
check("三张卡图标中心固定在同一个 x", uniqueRounded(state.choiceCards.map((card) => card.icon.x)), [-222]);
check("三张卡图标垂直居中在同一高度", uniqueRounded(state.choiceCards.map((card) => card.icon.y)), [0]);
check("三张卡图标等大且素材已加载", state.choiceCards.map((card) => [card.icon.width, card.icon.height, card.icon.hasFrame]), [[48, 48, true], [48, 48, true], [48, 48, true]]);
check("三张卡文字左边界固定在同一个 x", uniqueRounded(state.choiceCards.map((card) => card.text.leftBoundary)), [-176]);
check("三张卡文字框等宽且垂直居中", state.choiceCards.map((card) => [card.text.width, card.text.y, card.text.leftAligned]), [[466, 0, true], [466, 0, true], [466, 0, true]]);
check("三张卡标题与说明都保持 24 号字且不移动", uniqueRounded(state.choiceCards.map((card) => card.text.fontSize)), [24]);
check("三张卡仍是原来的名称与效果文案", state.choiceCards.map((card) => card.text.text), ["添一把炭\n+1 球｜球速 +5%", "换一勺水\n破碎范围 +1 砖｜显形变慢 1.5 秒", "封这一炉\n挡板 +20% 到终局｜连击倍率上限 -1"]);

// 5. 改炉四选一：第四张长文案只缩自身字号，两列位置仍不动。
await evaluate(`(${showCards})([
  { id: "add-coal", name: "添一把炭", benefit: "+1 球", cost: "球速 +5%" },
  { id: "change-water", name: "换一勺水", benefit: "破碎范围 +1 砖", cost: "显形变慢 1.5 秒" },
  { id: "seal-furnace", name: "封这一炉", benefit: "挡板 +20% 到终局", cost: "连击倍率上限 -1" },
  { id: "ask-help", name: "请帮手", benefit: "+1 球；连击窗口 +1 秒", cost: "球速 +5%；挡板宽度 -10%" },
])`);
await delay(650);
state = await probe();
const choiceFour = { cards: state.choiceCards };
const choiceFourShot = await shot("05-choice-four-cards.png");
check("改炉四选一显示四张卡", state.choiceCards.length, 4);
check("四张卡图标中心仍在同一列", uniqueRounded(state.choiceCards.map((card) => card.icon.x)), [-222]);
check("四张卡文字左边界仍在同一列", uniqueRounded(state.choiceCards.map((card) => card.text.leftBoundary)), [-176]);
check("四张卡文字框仍等宽", uniqueRounded(state.choiceCards.map((card) => card.text.width)), [466]);
check("前三张 24 号字，第四张只缩自身字号", state.choiceCards.map((card) => card.text.fontSize), [24, 24, 24, 19]);

const final = {
  generatedAt: new Date().toISOString(),
  viewport: { cssWidth: 390, cssHeight: 844, devicePixelRatio: 2 },
  results, allPass: results.every((item) => item.pass),
  home, ordersFull, ordersMixed, choiceThree, choiceFour,
  shots: { home: homeShot, ordersFull: ordersFullShot, ordersMixed: ordersMixedShot, choiceThree: choiceThreeShot, choiceFour: choiceFourShot },
  consoleErrors, exceptions,
};
await fs.writeFile(path.join(OUT, "runtime-evidence.json"), JSON.stringify(final, null, 2) + "\n");
console.log(JSON.stringify({ allPass: final.allPass, checks: results.length, consoleErrors: consoleErrors.length, exceptions: exceptions.length, shots: final.shots }, null, 2));
if (consoleErrors.length || exceptions.length) process.exitCode = 1;
ws.close();
