// 2026-12-17 第四轮修改取证：
// 改炉四选一字号一致、白热保留球皮、球皮/挡板按稀有度升级特效、宝箱装备挡板新图标、
// 套装奖励未解锁灰显禁用、新增加时掉落、古寺场景图上移、开宝箱中央奖励弹窗。
// 前置：静态服务指向 game/build/web-mobile（默认 8798），Chrome 已开 CDP（默认 9253）。
import fs from "node:fs/promises";
import path from "node:path";

const ROOT = process.cwd();
const OUT = path.join(ROOT, "docs/validation/evidence/2026-12-17-round4-fixes");
await fs.mkdir(OUT, { recursive: true });
const CDP_PORT = process.env.CDP_PORT ?? "9253";
const PREVIEW_URL = process.env.PREVIEW_URL ?? "http://127.0.0.1:8798/index.html";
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
  return shots[name];
}
const records = [];
function note(name, value) { records.push({ name, value }); }
const API = "globalThis.__furnaceFireAutomation__";
const ITEM_RARITIES = {
  "ball-clean-stone": "normal", "paddle-old-wood": "normal",
  "ball-warm-copper": "fine", "paddle-ember-pattern": "fine",
  "ball-liquid-gold": "rare", "paddle-hear-fire": "rare",
  "paddle-iron": "epic", "ball-starfire": "epic", "ball-echo": "epic",
  "paddle-heart": "mythic", "ball-undying": "mythic",
};
const LANTERN_ORDERS = ["scene-lantern-street-1-light-hook", "scene-lantern-street-2-light-rack", "scene-lantern-street-3-shade-holder", "scene-lantern-street-4-carry-lantern-ring", "scene-lantern-street-5-carousel-lamp-rack"];

async function setupSave(overrides = {}) {
  await evaluate(`(() => {
    const api = ${API};
    const save = api.getSaveData();
    save.introSeen = true;
    save.pendingSettlement = null;
    save.coins = 1822;
    save.fragments = ${overrides.fragments ?? 0};
    save.unlockedToolIds = ["gold-chisel","bronze-mirror","bellows","charcoal-tongs","split-hammer","fire-hood","long-lamp","core-pick"];
    save.unlockedSetIds = ${JSON.stringify(overrides.unlockedSetIds ?? ["shangyuan-lamps", "liujin", "buxi"])};
    save.bonds = ${JSON.stringify(overrides.bonds ?? [])};
    save.selectedSkin = ${JSON.stringify(overrides.selectedSkin ?? "default")};
    save.settings.reducedEffects = false;
    save.itemEffectsEnabled = true;
    save.inventory = {};
    ${overrides.inventory ? `for (const [itemId, rarity] of Object.entries(${JSON.stringify(ITEM_RARITIES)})) save.inventory[itemId] = { itemId, rarity, count: 1 };` : ""}
    save.equipment = { ballItemId: ${JSON.stringify(overrides.ballItemId ?? null)}, paddleItemId: ${JSON.stringify(overrides.paddleItemId ?? null)} };
    save.sceneProgress.currentSceneId = ${JSON.stringify(overrides.currentSceneId ?? "lantern-street")};
    save.sceneProgress.unlockedSceneIds = ["lantern-street","ancient-temple","farmstead","embroidery-workshop","ferry-crossing"];
    save.sceneProgress.completedOrderIds = [];
    save.sceneProgress.completed = false;
    save.sceneProgress.orders = {};
    ${overrides.sceneCompleted ? `for (const orderId of ${JSON.stringify(LANTERN_ORDERS)}) save.sceneProgress.orders[orderId] = { orderId, completed: true, clears: 1, fails: 0, bestScore: 100, bestTimeMs: 60000 };` : ""}
    save.chestClaims = {};
    save.codex = {};
    ${overrides.codex ? `for (const artifactId of ["manual-light-hook","light-rack","shade-holder"]) save.codex[artifactId] = { clears: 1, fails: 0, rarities: { normal: { clears: 1, fails: 0 } }, highestRarity: "normal" };` : ""}
    api.loadSaveDataForAutomation(save);
    return true;
  })()`);
  await waitFor(API + ".getScreen() === 'Home'");
  await delay(350);
}
async function startRound() {
  await evaluate(API + `.startOrder("scene-lantern-street-1-light-hook", null); true`);
  await waitFor(API + ".getScreen() === 'Round'");
  await delay(320);
}
async function worldPoint(worldX, worldY) {
  return evaluate(`(() => {
    const r = document.querySelector("canvas").getBoundingClientRect();
    const scale = r.width / 720;
    return { x: r.x + (${worldX} + 360) * scale, y: r.y + (r.height - 1280 * scale) / 2 + (640 - ${worldY}) * scale };
  })()`);
}
async function tapWorld(worldX, worldY) {
  const point = await worldPoint(worldX, worldY);
  await send("Input.dispatchMouseEvent", { type: "mousePressed", x: point.x, y: point.y, button: "left", clickCount: 1 });
  await delay(90);
  await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: point.x, y: point.y, button: "left", clickCount: 1 });
  await delay(450);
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
  await delay(90);
  await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: box.x, y: box.y, button: "left", clickCount: 1 });
  await delay(450);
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

// 1. 古寺场景图上移
await setupSave({ currentSceneId: "ancient-temple" });
await evaluate(API + ".openSceneHub(); true");
await waitFor(API + ".getScreen() === 'SceneHub'");
await delay(700);
await shot("01-ancient-temple-card.png");
note("sceneCardTexts", (await viewTexts()).filter((text) => text.includes("古寺") || text.includes("场景总分")));

// 2. 上元灯器改炉四选一：四张卡字号和图标统一
await setupSave({ bonds: ["shangyuan-lamps"] });
await startRound();
await evaluate(API + ".simulate(2.7, false, false, true); true");
await delay(120);
await evaluate(`(() => {
  const comp = cc.director.getScene()?.children?.[0]?.components?.find((c) => c.saveData);
  const sim = comp?.simulation;
  if (!sim) return false;
  sim.openChoice();
  comp.processEvents();
  return true;
})()`);
await waitFor("(cc.director.getScene()?.children?.[0]?.components?.find((c) => c.saveData)?.grayboxView?.mode ?? '') === 'choice'", 8000);
await delay(1700);
const choiceProbe = await evaluate(`(() => {
  const view = cc.director.getScene()?.children?.[0]?.components?.find((c) => c.saveData)?.grayboxView;
  const root = view?.uiRoot;
  if (!root) return null;
  const cards = [];
  for (const node of root.children) {
    if (node.name !== "PixelButton") continue;
    const labels = [];
    let icon = null;
    for (const child of node.children) {
      const label = child.getComponent?.("cc.Label");
      if (label && child.activeInHierarchy) labels.push({ text: label.string, fontSize: label.fontSize, x: Math.round(child.position.x), y: Math.round(child.position.y), w: Math.round(child.getComponent("cc.UITransform")?.contentSize.width ?? 0), h: Math.round(child.getComponent("cc.UITransform")?.contentSize.height ?? 0) });
      if (child.name.startsWith("asset:v05.card.")) {
        const size = child.getComponent("cc.UITransform")?.contentSize;
        icon = { asset: child.name, size: size ? Math.round(size.width) : null };
      }
    }
    if (icon || labels.length) cards.push({ y: Math.round(node.position.y), active: node.activeInHierarchy, icon, labels });
  }
  cards.sort((a, b) => b.y - a.y);
  return { offeredCardIds: ${API}.getState()?.offeredCardIds ?? [], cards };
})()`);
note("choiceFourCards", choiceProbe);
await shot("02-choice-four-cards.png");

// 3. 开宝箱中央奖励弹窗（新道具 + 重复转化碎片）
await setupSave({ sceneCompleted: true });
await evaluate(API + '.openSceneOrders("lantern-street"); true');
await waitFor(API + ".getScreen() === 'SceneOrders'");
await delay(600);
await evaluate(API + '.claimSceneChest("lantern-street", 375); true');
await delay(650);
const popupProbe = await evaluate(`(() => {
  const view = cc.director.getScene()?.children?.[0]?.components?.find((c) => c.saveData)?.grayboxView;
  const overlay = view?.uiRoot?.getChildByName("ChestRewardOverlay");
  if (!overlay) return { active: false };
  const labels = [];
  const walk = (node) => { const l = node.getComponent?.("cc.Label"); if (l?.string) labels.push(l.string); (node.children ?? []).forEach(walk); };
  walk(overlay);
  const card = overlay.getChildByName("ChestRewardCard");
  const stage = card?.getChildByName("ChestRewardStage");
  const iconNode = stage?.children?.find((child) => child.name.startsWith("asset:"));
  return { active: true, cardY: Math.round(card?.position?.y ?? 0), icon: iconNode?.name ?? null, labels };
})()`);
note("chestPopupNew", popupProbe);
note("chestPopupVisual", await viewTexts().then((texts) => texts.filter((text) => text.includes("宝箱开启") || text.includes("获得新道具") || text.includes("重复道具"))));
await shot("03-chest-reward-popup-new.png");
await tapButton("收下");
await delay(350);
note("chestPopupAfterConfirm", await evaluate(`(() => {
  const view = cc.director.getScene()?.children?.[0]?.components?.find((c) => c.saveData)?.grayboxView;
  return Boolean(view?.uiRoot?.getChildByName("ChestRewardOverlay"));
})()`));

await setupSave({ sceneCompleted: true, inventory: true });
await evaluate(API + '.openSceneInventory("lantern-street"); true');
await waitFor(API + ".getScreen() === 'SceneInventory'");
await delay(500);
await evaluate(API + '.claimSceneChest("lantern-street", 375); true');
await delay(650);
note("chestPopupDuplicateLabels", (await viewTexts()).filter((text) => text.includes("宝箱开启") || text.includes("重复道具") || text.includes("碎片")));
await shot("04-chest-reward-popup-duplicate.png");
await tapButton("收下");

// 4. 图鉴套装奖励：未解锁灰显、不可点击、不可使用
await setupSave({ unlockedSetIds: [], codex: false });
await evaluate(API + ".showCodex(); true");
await waitFor(API + ".getScreen() === 'Codex'");
await delay(450);
await tapButton("套装奖励");
await delay(550);
const codexProbe = () => evaluate(`(() => {
  const view = cc.director.getScene()?.children?.[0]?.components?.find((c) => c.saveData)?.grayboxView;
  const rows = [];
  for (const button of view?.buttons?.values?.() ?? []) {
    if (!button.node?.activeInHierarchy) continue;
    if (button.backgroundId?.includes("ticket.")) {
      const labels = [];
      for (const child of button.node.children) {
        const l = child.getComponent?.("cc.Label");
        if (l?.string) labels.push({ text: l.string, color: l.color ? [l.color.r, l.color.g, l.color.b] : null });
      }
      rows.push({ bg: button.backgroundId, disabled: button.disabled, hasPointer: Boolean(button.node._eventProcessor), labels });
    }
  }
  return { tab: view?.codexTab, selectedSkin: view?.codexSelectedSkin, saveSkin: ${API}.getSaveData().selectedSkin, rows };
})()`);
const lockedBefore = await codexProbe();
note("codexLockedBefore", lockedBefore);
await shot("05-codex-locked-sets.png");
await tapWorld(0, 240);
await delay(450);
const lockedAfterTap = await codexProbe();
const selectLockedResult = await evaluate(API + '.selectSkin("ember-pattern")');
note("codexLockedAfterTap", { tab: lockedAfterTap.tab, selectedSkin: lockedAfterTap.selectedSkin, saveSkin: lockedAfterTap.saveSkin, selectLockedResult });

// 5. 宝箱装备挡板新图标（与套装奖励同源）
await setupSave({ inventory: true });
await evaluate(API + '.openSceneInventory("lantern-street"); true');
await waitFor(API + ".getScreen() === 'SceneInventory'");
await delay(650);
note("inventoryPaddleIcons", await evaluate(`(() => {
  const view = cc.director.getScene()?.children?.[0]?.components?.find((c) => c.saveData)?.grayboxView;
  const out = [];
  const walk = (node) => {
    if (node.name?.startsWith("asset:v05.paddle")) {
      const size = node.getComponent("cc.UITransform")?.contentSize;
      out.push({ asset: node.name.slice(6), w: Math.round(size?.width ?? 0), h: Math.round(size?.height ?? 0) });
    }
    (node.children ?? []).forEach(walk);
  };
  walk(view?.uiRoot);
  return out;
})()`));
await shot("06-inventory-paddle-icons.png");

// 6. 战斗：无皮肤初始球没有拖尾，装备球皮后按稀有度增加拖尾与流光；白热保留皮肤
const ballProbe = () => evaluate(`(() => {
  const view = cc.director.getScene()?.children?.[0]?.components?.find((c) => c.saveData)?.grayboxView;
  const skins = [];
  for (const sprite of view?.ballSprites?.values?.() ?? []) {
    const size = sprite?.node?.getComponent?.("cc.UITransform")?.contentSize;
    skins.push({ frame: sprite?.spriteFrame?.name ?? null, w: size?.width ?? null, h: size?.height ?? null });
  }
  const trails = view?.trails ? Array.from(view.trails.values()).map((points) => points.length) : [];
  const state = ${API}.getState();
  return { screen: ${API}.getScreen(), state: state?.state ?? null, balls: state?.balls ?? null, ballItemId: state?.ballItemId ?? null, hot: Boolean(state?.overdriveActive), trailCount: trails.length, maxTrail: trails.length ? Math.max(...trails) : 0, skins };
})()`);
await setupSave();
await startRound();
await evaluate(API + ".simulate(2.2, true, false, true); true");
await delay(200);
note("battleDefaultBall", await ballProbe());
await shot("07-battle-default-ball.png");

const ballTiers = [["ball-clean-stone", 1], ["ball-warm-copper", 2], ["ball-liquid-gold", 3], ["ball-starfire", 4], ["ball-echo", 4], ["ball-undying", 5]];
const ballTierRecords = [];
for (const [ballItemId, tier] of ballTiers) {
  await setupSave({ inventory: true, ballItemId });
  await startRound();
  await evaluate(API + ".simulate(2.2, true, false, true); true");
  await delay(120);
  const probe = await ballProbe();
  ballTierRecords.push({ ballItemId, tier, maxTrail: probe.maxTrail, frame: probe.skins[0]?.frame ?? null, size: probe.skins[0]?.w ?? null });
}
note("ballSkinTiers", ballTierRecords);

await setupSave({ inventory: true, ballItemId: "ball-undying", paddleItemId: "paddle-heart" });
await startRound();
await evaluate(API + ".simulate(2.8, true, false, true); true");
await delay(180);
await evaluate(`(() => {
  const comp = cc.director.getScene()?.children?.[0]?.components?.find((c) => c.saveData);
  const sim = comp?.simulation;
  if (!sim) return false;
  sim.startOverdrive();
  comp.processEvents();
  return true;
})()`);
await evaluate(API + ".simulate(0.4, true, false, true); true");
await delay(200);
note("battleHotUndyingSkin", await ballProbe());
await shot("08-battle-hot-undying-skin.png");

// 7. 挡板皮肤逐级特效：旧木朴素，余火纹/听火/玄铁/炉心逐步升级
const paddleProbe = () => evaluate(`(() => {
  const view = cc.director.getScene()?.children?.[0]?.components?.find((c) => c.saveData)?.grayboxView;
  const state = ${API}.getRenderState();
  const node = view?.paddleSprite?.node;
  const size = node?.getComponent?.("cc.UITransform")?.contentSize;
  const stateSkin = ${API}.getState();
  return state ? {
    paddleWidth: state.paddleWidth,
    spriteWidth: size ? Math.round(size.width * 100) / 100 : null,
    spriteHeight: size ? Math.round(size.height * 100) / 100 : null,
    a03FrameIndex: view?.assets ? view.assets.getAnimationFrames("A03").indexOf(view.paddleSprite?.spriteFrame ?? null) : -1,
    a02FrameIndex: view?.assets ? view.assets.getAnimationFrames("A02").indexOf(view.paddleSprite?.spriteFrame ?? null) : -1,
    tier: view?.paddleSkinTier ? view.paddleSkinTier(stateSkin?.skinId, stateSkin?.paddleItemId) : null,
  } : null;
})()`);
const paddleTiers = [[null, 0], ["paddle-old-wood", 1], ["paddle-ember-pattern", 2], ["paddle-hear-fire", 3], ["paddle-iron", 4], ["paddle-heart", 5]];
const paddleRecords = [];
for (const [paddleItemId, tier] of paddleTiers) {
  await setupSave({ inventory: true, paddleItemId });
  await startRound();
  await evaluate(API + ".simulate(0.8, true, false, true); true");
  await delay(150);
  paddleRecords.push({ paddleItemId, expectedTier: tier, ...(await paddleProbe()) });
  if (paddleItemId === "paddle-old-wood" || paddleItemId === "paddle-hear-fire" || paddleItemId === "paddle-iron" || paddleItemId === "paddle-heart") {
    await shot("09-battle-paddle-" + (paddleItemId ?? "default") + ".png");
  }
}
note("paddleSkinTiers", paddleRecords);

// 8. 加时掉落：HUD 时间上限与剩余时间同步 +10 秒
await setupSave();
await startRound();
await evaluate(API + ".simulate(1.0, true, false, true); true");
await delay(120);
const timeBefore = await evaluate(API + ".getState()");
await evaluate(API + '.applyDrop("time"); true');
await delay(180);
const timeAfter = await evaluate(API + ".getState()");
note("timeDrop", {
  beforeLimitMs: timeBefore?.timeLimitMs ?? null,
  afterLimitMs: timeAfter?.timeLimitMs ?? null,
  beforeRemainingMs: timeBefore?.timeRemainingMs ?? null,
  afterRemainingMs: timeAfter?.timeRemainingMs ?? null,
  deltaLimitMs: (timeAfter?.timeLimitMs ?? 0) - (timeBefore?.timeLimitMs ?? 0),
  deltaRemainingMs: (timeAfter?.timeRemainingMs ?? 0) - (timeBefore?.timeRemainingMs ?? 0),
});
await shot("10-battle-time-drop.png");

const final = { generatedAt: new Date().toISOString(), viewport: { cssWidth: 390, cssHeight: 844, devicePixelRatio: 2 }, shots, records, consoleErrors, exceptions };
await fs.writeFile(path.join(OUT, "runtime-evidence.json"), JSON.stringify(final, null, 2) + "\n");
console.log(JSON.stringify({ shots: Object.keys(shots).length, records, consoleErrors: consoleErrors.length, exceptions: exceptions.length }, null, 2));
if (consoleErrors.length || exceptions.length) process.exitCode = 1;
ws.close();
