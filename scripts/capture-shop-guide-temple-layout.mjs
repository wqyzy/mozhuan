// 铺子重排、首页玩法说明入口与古寺取景修复取证。
// 先启动指向 game/build/web-mobile 的静态服务与 Chrome CDP，再运行本脚本。
import fs from "node:fs/promises";
import path from "node:path";

const ROOT = process.cwd();
const OUT = path.join(ROOT, "docs/validation/evidence/2026-12-16-shop-guide-temple-layout");
await fs.mkdir(OUT, { recursive: true });
const CDP_PORT = process.env.CDP_PORT ?? "9240";
const PREVIEW_URL = process.env.PREVIEW_URL ?? "http://127.0.0.1:8793/index.html";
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
async function shot(name) {
  const result = await send("Page.captureScreenshot", { format: "png", fromSurface: true, captureBeyondViewport: false });
  const file = path.join(OUT, name);
  await fs.writeFile(file, Buffer.from(result.data, "base64"));
  return path.relative(ROOT, file);
}
const results = [];
function check(name, actual, expected) {
  const pass = JSON.stringify(actual) === JSON.stringify(expected);
  results.push({ name, pass, actual, expected });
  if (!pass) throw new Error("check failed: " + name + " actual=" + JSON.stringify(actual) + " expected=" + JSON.stringify(expected));
}

const PROBE = `(() => {
  const api = globalThis.__furnaceFireAutomation__;
  const scene = cc.director.getScene();
  const game = scene?.children?.[0]?.components?.find((component) => component.saveData);
  const view = game?.grayboxView;
  const buttons = Array.from(view?.buttons?.values?.() ?? []).filter((button) => button.node?.activeInHierarchy).map((button) => ({
    label: button.label.string, x: button.node.position.x, y: button.node.position.y, width: button.width, height: button.height, style: button.style,
  }));
  const panels = [];
  const cards = [];
  const allTexts = [];
  const walk = (node) => {
    if (!node) return;
    const label = node.getComponent?.("cc.Label");
    if (label?.string) allTexts.push(label.string);
    const ut = node.getComponent?.("cc.UITransform");
    if (node.name === "PixelPanel") panels.push({ x: node.position.x, y: node.position.y, width: ut?.contentSize?.width ?? null, height: ut?.contentSize?.height ?? null });
    if (node.name?.startsWith("SceneCard:")) {
      const sprites = [];
      const gather = (child) => {
        const cut = child.getComponent?.("cc.UITransform");
        const sprite = child.getComponent?.("cc.Sprite");
        if (child.name?.startsWith("asset:v05.bg.scene.")) sprites.push({ name: child.name, x: child.position.x, y: child.position.y, width: cut?.contentSize?.width ?? null, height: cut?.contentSize?.height ?? null, rect: sprite?.spriteFrame?.rect ? { x: sprite.spriteFrame.rect.x, y: sprite.spriteFrame.rect.y, width: sprite.spriteFrame.rect.width, height: sprite.spriteFrame.rect.height } : null });
        for (const nested of child.children ?? []) gather(nested);
      };
      gather(node);
      cards.push({ id: node.name.slice("SceneCard:".length), x: node.position.x, y: node.position.y, sprites });
    }
    for (const child of node.children ?? []) walk(child);
  };
  walk(scene);
  return { screen: api?.getScreen?.(), buttons, panels, cards, allTexts };
})()`;
const probe = () => evaluate(PROBE);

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
await waitFor("globalThis.__furnaceFireAutomation__.getScreen() === 'Intro'", 40000);
consoleErrors.length = 0;
exceptions.length = 0;

const canvasRect = await evaluate("(() => { const c = document.querySelector('canvas'); if (!c) return null; const r = c.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; })()");
if (!canvasRect) throw new Error("no canvas");
const scale = canvasRect.width / 720;
const w2s = (worldX, worldY) => ({ x: canvasRect.x + (worldX + 360) * scale, y: canvasRect.y + (canvasRect.height - 1280 * scale) / 2 + (640 - worldY) * scale });
async function tapWorld(worldX, worldY) {
  const point = w2s(worldX, worldY);
  await send("Input.dispatchMouseEvent", { type: "mousePressed", x: point.x, y: point.y, button: "left", clickCount: 1 });
  await delay(90);
  await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: point.x, y: point.y, button: "left", clickCount: 1 });
  await delay(450);
}
async function loadHomeSave(sceneId = "ancient-temple") {
  await evaluate(`(() => {
    const api = globalThis.__furnaceFireAutomation__;
    const save = api.getSaveData();
    save.introSeen = true;
    save.pendingSettlement = null;
    save.coins = 1822;
    save.fragments = 12;
    save.sceneProgress.currentSceneId = ${JSON.stringify(sceneId)};
    save.sceneProgress.unlockedSceneIds = ["lantern-street", "ancient-temple", "farmstead", "embroidery-workshop", "ferry-crossing"];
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

await loadHomeSave();
await evaluate("globalThis.__furnaceFireAutomation__.openSceneHub(); true");
await waitFor("globalThis.__furnaceFireAutomation__.getScreen() === 'SceneHub'");
await delay(700);
let state = await probe();
const home = state;
const homeShot = await shot("01-home-guide-entry.png");
const guideButton = state.buttons.find((button) => button.label === "玩法说明");
const primaryButton = state.buttons.find((button) => button.label === "查看场景订单");
check("首页显示玩法说明入口", Boolean(guideButton), true);
check("玩法说明与主按钮同高并排", [guideButton.x, guideButton.y, guideButton.width, guideButton.height], [192, -314, 176, 96]);
check("主按钮保留足够宽度", [primaryButton.x, primaryButton.width], [-96, 368]);
check("两个按钮之间保留间距", guideButton.x - guideButton.width / 2 - (primaryButton.x + primaryButton.width / 2), 16);
await tapWorld(guideButton.x, guideButton.y);
await waitFor("globalThis.__furnaceFireAutomation__.getScreen() === 'Guide'");
state = await probe();
const guide = state;
const guideShot = await shot("02-gameplay-guide.png");
check("真实点击进入玩法说明", state.screen, "Guide");
check("玩法说明保留核心规则", state.allTexts.includes("单指左右拖动老火钳；点击战斗区提前发球。核心半血时出现改炉卡，必须自己点一张。"), true);
const backButton = state.buttons.find((button) => button.label === "知道了");
check("玩法说明有返回按钮", Boolean(backButton), true);
await tapWorld(backButton.x, backButton.y);
await waitFor("globalThis.__furnaceFireAutomation__.getScreen() === 'SceneHub'");
check("真实点击知道了返回首页", (await probe()).screen, "SceneHub");

await evaluate("globalThis.__furnaceFireAutomation__.enterShop(); true");
await waitFor("globalThis.__furnaceFireAutomation__.getScreen() === 'Shop'");
await delay(650);
state = await probe();
const shop = state;
const shopShot = await shot("03-shop-reordered.png");
check("铺子页已删除声音与震动", state.allTexts.includes("声音与震动"), false);
const codex = state.buttons.find((button) => button.label === "器物图鉴");
const next = state.buttons.find((button) => button.label === "继续接单");
check("图鉴在铺子底部", [codex.x, codex.y, codex.width, codex.height], [0, -350, 460, 96]);
check("继续接单位于图鉴下方", [next.x, next.y, next.width, next.height], [0, -450, 460, 96]);
const toolPanel = state.panels.find((panel) => panel.width === 620 && panel.height === 560);
check("炉具框上移", [toolPanel.x, toolPanel.y], [0, 20]);
const toolRows = state.buttons.filter((button) => button.width === 532 && button.height === 104).map((button) => button.y).sort((a, b) => b - a);
check("四行炉具完整收在框内", toolRows, [150, 50, -50, -150]);
check("炉具行与框保留间距", toolRows.every((y) => y + 52 <= toolPanel.y + 280 && y - 52 >= toolPanel.y - 280), true);

await loadHomeSave("ancient-temple");
await evaluate("globalThis.__furnaceFireAutomation__.openSceneHub(); true");
await waitFor("globalThis.__furnaceFireAutomation__.getScreen() === 'SceneHub'");
await delay(700);
state = await probe();
const ancientCard = state.cards.find((card) => card.id === "ancient-temple");
const ancientSprite = ancientCard?.sprites?.[0];
const ancientShot = await shot("04-ancient-temple-card.png");
check("古寺使用单独上移取景", ancientSprite?.rect?.y, 152);
check("古寺图框尺寸不变", [ancientSprite.width, ancientSprite.height], [520, 480]);

await loadHomeSave("lantern-street");
await evaluate("globalThis.__furnaceFireAutomation__.openSceneHub(); true");
await waitFor("globalThis.__furnaceFireAutomation__.getScreen() === 'SceneHub'");
await delay(700);
state = await probe();
const lanternCard = state.cards.find((card) => card.id === "lantern-street");
const lanternSprite = lanternCard?.sprites?.[0];
const lanternShot = await shot("05-lantern-street-unchanged.png");
check("其他场景取景不变", lanternSprite?.rect?.y, 180);

const final = { generatedAt: new Date().toISOString(), viewport: { cssWidth: 390, cssHeight: 844, devicePixelRatio: 2 }, results, allPass: results.every((item) => item.pass), home, guide, shop, ancientCard, lanternCard, shots: { home: homeShot, guide: guideShot, shop: shopShot, ancient: ancientShot, lantern: lanternShot }, consoleErrors, exceptions };
await fs.writeFile(path.join(OUT, "runtime-evidence.json"), JSON.stringify(final, null, 2) + "\n");
console.log(JSON.stringify({ allPass: final.allPass, checks: results.length, consoleErrors: consoleErrors.length, exceptions: exceptions.length, shots: final.shots }, null, 2));
if (consoleErrors.length || exceptions.length) process.exitCode = 1;
ws.close();
