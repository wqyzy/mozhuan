// 2026-12-17 第九轮取证：新皮肤素材接入游戏后的实跑验证（宝箱装备页、套装预览、战斗圆球与挡板）。
// 前置：静态服务指向 game/build/web-mobile（默认 8799），Chrome 已开 CDP（默认 9254）。
import fs from "node:fs/promises";
import path from "node:path";

const ROOT = process.cwd();
const OUT = path.join(ROOT, "docs/validation/evidence/2026-12-17-round9-skin-integration");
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
const COMP = `cc.director.getScene()?.children?.[0]?.components?.find((c) => c.saveData)`;
const SCENE_IDS = ["lantern-street", "ancient-temple", "farmstead", "embroidery-workshop", "ferry-crossing"];
const FIRST_ORDER = "scene-lantern-street-1-light-hook";
const BALL_ITEMS = [
  ["ball-clean-stone", "normal"],
  ["ball-warm-copper", "fine"],
  ["ball-liquid-gold", "rare"],
  ["ball-starfire", "epic"],
  ["ball-echo", "epic"],
  ["ball-undying", "mythic"],
];
const PADDLE_ITEMS = [
  ["paddle-old-wood", "normal"],
  ["paddle-ember-pattern", "fine"],
  ["paddle-hear-fire", "rare"],
  ["paddle-iron", "epic"],
  ["paddle-heart", "mythic"],
];
const ALL_INVENTORY = Object.fromEntries([
  ...BALL_ITEMS.map(([itemId, rarity]) => [itemId, { itemId, rarity, count: 1 }]),
  ...PADDLE_ITEMS.map(([itemId, rarity]) => [itemId, { itemId, rarity, count: 1 }]),
]);
const CODEX = {
  "manual-light-hook": { clears: 1, fails: 0, highestRarity: "normal", rarities: { normal: { clears: 1, fails: 0 } } },
  "light-rack": { clears: 1, fails: 0, highestRarity: "normal", rarities: { normal: { clears: 1, fails: 0 } } },
  "shade-holder": { clears: 1, fails: 0, highestRarity: "normal", rarities: { normal: { clears: 1, fails: 0 } } },
};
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
    save.selectedSkin = "default";
    save.paddleLook = "default";
    save.settings.reducedEffects = false;
    save.itemEffectsEnabled = true;
    save.inventory = ${JSON.stringify(overrides.inventory ?? ALL_INVENTORY)};
    save.equipment = { ballItemId: null, paddleItemId: null };
    save.sceneProgress.currentSceneId = "lantern-street";
    save.sceneProgress.unlockedSceneIds = ${JSON.stringify(SCENE_IDS)};
    save.sceneProgress.completedOrderIds = [];
    save.sceneProgress.completed = false;
    save.sceneProgress.orders = {};
    save.sceneProgress.orderRarities = {};
    save.chestClaims = {};
    save.codex = ${JSON.stringify(overrides.codex ?? {})};
    save.seenArtifactIds = Object.keys(save.codex);
    api.loadSaveDataForAutomation(save);
    return true;
  })()`);
  await waitFor(API + ".getScreen() === 'Home'");
  await delay(300);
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
async function assetProbe() {
  return evaluate(`(() => {
    const view = ${VIEW};
    const assets = view?.assets;
    return {
      a03Frames: assets?.getAnimationFrames?.("A03")?.length ?? null,
      setEmber: Boolean(assets?.getSprite?.("v05.paddle.skin.ember-rune")),
      chestEmber: Boolean(assets?.getSprite?.("v05.paddle.chest-ember")),
      balls: ["v05.ball.bluestone","v05.ball.ember","v05.ball.gold","v05.ball.starfire","v05.ball.echo","v05.ball.undying"].map((id) => [id, Boolean(assets?.getSprite?.(id))]),
    };
  })()`);
}
async function battleState() {
  return evaluate(`(() => {
    const comp = ${COMP};
    const view = comp?.grayboxView;
    const sim = comp?.simulation;
    return {
      screen: ${API}.getScreen(),
      ballItem: view?.currentBallItemId ?? null,
      paddleLook: sim?.snapshot?.paddleLook ?? null,
      ballSprites: view?.ballSprites?.size ?? 0,
      trails: Array.from(view?.trails?.values?.() ?? []).reduce((sum, points) => sum + points.length, 0),
      paddleSprite: Boolean(view?.paddleSprite),
      snapshotBalls: sim?.snapshot?.balls?.length ?? null,
    };
  })()`);
}
async function enterBattle(ballItemId, paddleLook, setup = {}) {
  await setupSave(setup);
  if (paddleLook === "paddle-ember-pattern") await evaluate(`${API}.equipChestItem("paddle-ember-pattern"); true`);
  else if (paddleLook) await evaluate(`${API}.selectPaddleLook(${JSON.stringify(paddleLook)}); true`);
  await evaluate(`${API}.equipChestItem(${JSON.stringify(ballItemId)}); true`);
  await evaluate(`${API}.startOrder(${JSON.stringify(FIRST_ORDER)}, null); true`);
  await waitFor(API + ".getScreen() === 'Round'");
  await delay(250);
  await evaluate(API + ".simulate(2.2, false, false, true); true");
  await delay(180);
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

await setupSave({ codex: CODEX });
const assetInfo = await assetProbe();

// 1. 宝箱装备页：6 个圆球图标 + 套装/宝箱两套余火纹挡板图标各自独立。
await evaluate(API + '.openSceneInventory("lantern-street"); true');
await waitFor(API + ".getScreen() === 'SceneInventory'");
await delay(450);
await shot("01-inventory-new-skin-icons.png");
const inventoryTexts = await visibleTexts(["余火球", "挡板", "余火纹", "外观"]);

// 2. 套装奖励页：余火纹预览换成新的朱红漆身灯格款。
await evaluate(API + ".showCodex(); true");
await waitFor(API + ".getScreen() === 'Codex'");
await evaluate(`(() => { const view = ${VIEW}; view.codexTab = "sets"; view.codexSelectedLook = "ember-pattern"; view.codexPaddleLook = "ember-pattern"; view.codexSelectedLook = "ember-pattern"; view.renderCodex(); return true; })()`);
await delay(450);
await shot("02-codex-set-ember-preview.png");
const codexTexts = await visibleTexts(["当前挡板外观", "预览", "来源", "条件："]);

// 3. 战斗：套装余火纹 + 回响圆球（独立产品验证套装皮肤与新球皮）。
await enterBattle("ball-echo", "ember-pattern", { codex: CODEX, unlockedSetIds: ["shangyuan-lamps"] });
await shot("03-battle-set-ember-echo.png");
const battleEcho = await battleState();

// 4. 战斗：宝箱余火纹挡板 + 不熄圆球（验证宝箱独立外观与神话拖尾）。
await enterBattle("ball-undying", "paddle-ember-pattern", { codex: CODEX });
await shot("04-battle-chest-ember-undying.png");
const battleUndying = await battleState();

// 5. 其余圆球皮肤实跑截图。
await enterBattle("ball-starfire", "paddle-ember-pattern", { codex: CODEX });
await shot("05-battle-ball-starfire.png");
const battleStarfire = await battleState();
await enterBattle("ball-liquid-gold", "paddle-ember-pattern", { codex: CODEX });
await shot("06-battle-ball-liquid-gold.png");
await enterBattle("ball-warm-copper", "paddle-ember-pattern", { codex: CODEX });
await shot("07-battle-ball-warm-copper.png");
await enterBattle("ball-clean-stone", "paddle-ember-pattern", { codex: CODEX });
await shot("08-battle-ball-clean-stone.png");

const result = {
  assetInfo,
  inventoryTexts,
  codexTexts,
  battleEcho,
  battleUndying,
  battleStarfire,
  consoleErrors,
  exceptions,
  shots,
};
await fs.writeFile(path.join(OUT, "probe.json"), JSON.stringify(result, null, 2));
console.log(JSON.stringify(result, null, 2));
ws.close();
