// 2026-12-17 第七轮体验修改取证：
// 玩法说明页页签下移、套装奖励只列套装皮肤并支持装备/卸下、限时道具半圆计时弧、对决球速下调。
// 前置：静态服务指向 game/build/web-mobile（默认 8799），Chrome 已开 CDP（默认 9254）。
import fs from "node:fs/promises";
import path from "node:path";

const ROOT = process.cwd();
const OUT = path.join(ROOT, "docs/validation/evidence/2026-12-17-round7-experience");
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
  shots[name.replace(/\.png$/, "")] = path.relative(ROOT, file).replace(/\\/g, "/");
}
const records = [];
function note(name, value) { records.push({ name, value }); }
const API = "globalThis.__furnaceFireAutomation__";
const FIRST_ORDER = "scene-lantern-street-1-light-hook";
const VIEW = `cc.director.getScene()?.children?.[0]?.components?.find((c) => c.saveData)?.grayboxView`;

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
    save.sceneProgress.orderRarities = {};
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

// 1. 玩法说明页：页签下移后与标题牌、内容框的间距
await setupSave();
await evaluate(API + ".showGuide(); true");
await waitFor(API + ".getScreen() === 'Guide'");
await delay(600);
const guideProbe = () => evaluate(`(() => {
  const view = ${VIEW};
  const ui = view?.uiRoot;
  if (!ui) return null;
  const items = [];
  for (const child of ui.children) {
    const ut = child.getComponent?.("cc.UITransform");
    const label = child.getComponent?.("cc.Label")?.string ?? child.getChildByName("ButtonLabel")?.getComponent?.("cc.Label")?.string ?? "";
    const size = ut?.contentSize;
    if (!size) continue;
    items.push({ name: child.name, label, x: Math.round(child.position.x * 10) / 10, y: Math.round(child.position.y * 10) / 10, w: size.width, h: size.height, top: Math.round((child.position.y + size.height / 2) * 10) / 10, bottom: Math.round((child.position.y - size.height / 2) * 10) / 10 });
  }
  const plaque = items.find((item) => item.name === "PixelPanel" && item.h === 70);
  const body = items.filter((item) => item.name === "PixelPanel" && item.h > 300 && item.h < 700).sort((a, b) => b.h - a.h)[0];
  const tabs = items.filter((item) => ["怎么赢", "砖块与落物", "连击与得分", "炉具与改炉卡"].includes(item.label)).sort((a, b) => b.y - a.y);
  return { plaque, body, tabs, tabGapAbove: plaque && tabs[0] ? Math.round((plaque.bottom - tabs[0].top) * 10) / 10 : null, tabGapBelow: body && tabs.length ? Math.round((tabs[tabs.length - 1].bottom - body.top) * 10) / 10 : null };
})()`);
note("guideLayout", await guideProbe());
await shot("01-guide-tabs-moved-down.png");
await tapButton("炉具与改炉卡");
await delay(400);
await shot("02-guide-tools-tab.png");
note("guideTabAfterTap", await evaluate(VIEW + "?.guideTab ?? null"));

// 2. 套装奖励页：只列套装皮肤，点皮肤预览 + 装备/卸下
const setCodex = {
  "manual-light-hook": { clears: 1, fails: 0, rarities: { rare: { clears: 1, fails: 0 } }, highestRarity: "rare" },
  "light-rack": { clears: 1, fails: 0, rarities: { rare: { clears: 1, fails: 0 } }, highestRarity: "rare" },
  "shade-holder": { clears: 1, fails: 0, rarities: { rare: { clears: 1, fails: 0 } }, highestRarity: "rare" },
  "plowshare": { clears: 1, fails: 0, rarities: { rare: { clears: 1, fails: 0 } }, highestRarity: "rare" },
};
await setupSave({
  unlockedSetIds: ["shangyuan-lamps", "liujin"],
  codex: setCodex,
  inventory: { "paddle-hear-fire": { itemId: "paddle-hear-fire", rarity: "rare", count: 1 }, "paddle-old-wood": { itemId: "paddle-old-wood", rarity: "normal", count: 1 }, "paddle-iron": { itemId: "paddle-iron", rarity: "epic", count: 1 } },
});
await evaluate(API + ".showCodex(); true");
await waitFor(API + ".getScreen() === 'Codex'");
await delay(400);
await evaluate(`(() => { const view = ${VIEW}; view.codexTab = "sets"; view.renderCodex(); return true; })()`);
await delay(500);
const setProbe = () => evaluate(`(() => {
  const view = ${VIEW};
  const chips = ["默认", "余火纹", "流金", "不熄炉心", "旧木", "听火", "玄铁"];
  const shown = Array.from(view?.buttons?.values?.() ?? []).filter((b) => b.node?.activeInHierarchy && chips.includes(b.label?.string)).map((b) => ({ label: b.label.string, y: Math.round(b.node.position.y), disabled: b.disabled }));
  const actions = Array.from(view?.buttons?.values?.() ?? []).filter((b) => b.node?.activeInHierarchy && ["装备", "卸下", "已卸下"].includes(b.label?.string)).map((b) => ({ label: b.label.string, disabled: b.disabled }));
  const save = ${API}.getSaveData();
  return { saveLook: save.paddleLook, selectedLook: view?.codexSelectedLook ?? null, viewLook: view?.codexPaddleLook ?? null, chips: shown, actions, texts: [] };
})()`);
note("setsBefore", await setProbe());
note("setsTexts", (await viewTexts()).filter((text) => text.includes("挡板外观") || text.includes("预览：") || text.includes("已装备：") || text.includes("来源：")));
await shot("03-codex-sets-only-set-skins.png");
// 本场景只解锁了上元灯器（流金器坯要灯市街 5 单全部 ≥55 分），所以演示用「余火纹」。
await tapButton("余火纹");
await delay(400);
note("setsAfterPickEmber", await setProbe());
note("setsAfterPickEmberTexts", (await viewTexts()).filter((text) => text.includes("挡板外观") || text.includes("预览：") || text.includes("已装备：") || text.includes("来源：")));
await shot("04-codex-sets-preview-ember.png");
await tapButton("装备");
await delay(450);
note("setsAfterEquip", await setProbe());
await shot("05-codex-sets-equipped-ember.png");
await tapButton("卸下");
await delay(450);
note("setsAfterUnequip", await setProbe());
await shot("06-codex-sets-unequipped.png");

// 2b. 套装没集齐但已拥有炉心挡板：套装皮肤必须仍然禁用（用户 2026-12-17 第二轮反馈）
await setupSave({
  unlockedSetIds: [],
  paddleLook: "undying-heart",
  codex: {
    "manual-light-hook": { clears: 1, fails: 0, rarities: { normal: { clears: 1, fails: 0 } }, highestRarity: "normal" },
    "light-rack": { clears: 1, fails: 0, rarities: { normal: { clears: 1, fails: 0 } }, highestRarity: "normal" },
    "shade-holder": { clears: 1, fails: 0, rarities: { normal: { clears: 1, fails: 0 } }, highestRarity: "normal" },
    "carry-lantern-ring": { clears: 1, fails: 0, rarities: { normal: { clears: 1, fails: 0 } }, highestRarity: "normal" },
  },
  inventory: { "paddle-heart": { itemId: "paddle-heart", rarity: "mythic", count: 1 } },
});
await evaluate(API + ".showCodex(); true");
await waitFor(API + ".getScreen() === 'Codex'");
await delay(400);
await evaluate(`(() => { const view = ${VIEW}; view.codexTab = "sets"; view.renderCodex(); return true; })()`);
await delay(500);
note("lockedSetSkin", await setProbe());
note("lockedSetSkinTexts", (await viewTexts()).filter((text) => text.includes("挡板外观") || text.includes("预览：") || text.includes("已装备：")));
await tapButton("不熄炉心");
await delay(400);
note("lockedSetSkinAfterTap", await setProbe());
await shot("07-codex-sets-locked-skin-blocked.png");

// 3. 宝箱装备页显示当前挡板外观
await setupSave({ unlockedSetIds: ["shangyuan-lamps"], paddleLook: "ember-pattern" });
await evaluate(API + ".openSceneInventory('lantern-street'); true");
await waitFor(API + ".getScreen() === 'SceneInventory'");
await delay(500);
note("chestLookTexts", (await viewTexts()).filter((text) => text.startsWith("外观 ·") || text.startsWith("挡板 ·")));
await shot("08-chest-equipment-look-line.png");

// 4. 战斗：缓时 + 宽板 + 护盾 三条半圆计时弧
await setupSave();
await evaluate(API + ".startOrder('" + FIRST_ORDER + "', null); true");
await waitFor(API + ".getScreen() === 'Round'");
await delay(400);
await evaluate(API + ".simulate(1.2, false, true, true); true");
await evaluate(API + ".applyDrop('slow'); true");
await evaluate(API + ".applyDrop('wide'); true");
await evaluate(API + ".applyDrop('shield'); true");
await delay(220);
const buffProbe = () => evaluate(`(() => {
  const comp = cc.director.getScene()?.children?.[0]?.components?.find((c) => c.saveData);
  const snap = comp?.simulation?.snapshot;
  return snap ? { activeBuffs: snap.activeBuffs, ballSpeed: Math.round(Math.hypot(comp.simulation.balls.find((b) => b.active)?.vx ?? 0, comp.simulation.balls.find((b) => b.active)?.vy ?? 0)) } : null;
})()`);
note("battleBuffsFresh", await buffProbe());
await shot("09-battle-buff-arcs-full.png");
await evaluate(API + ".simulate(4, false, true, true); true");
await delay(200);
note("battleBuffsHalf", await buffProbe());
await shot("10-battle-buff-arcs-shortening.png");

// 5. 球速：基础球速、逐 10 砖提速、白热倍率
await setupSave();
await evaluate(API + ".startOrder('" + FIRST_ORDER + "', null); true");
await waitFor(API + ".getScreen() === 'Round'");
await delay(400);
const speedProbe = () => evaluate(`(() => {
  const comp = cc.director.getScene()?.children?.[0]?.components?.find((c) => c.saveData);
  const sim = comp?.simulation;
  const ball = sim?.balls?.find((b) => b.active);
  return sim ? { baseSpeed: Math.round(sim.currentBaseSpeed()), maxSpeed: Math.round(sim.currentMaxSpeed()), ballSpeed: ball ? Math.round(Math.hypot(ball.vx, ball.vy)) : null, cleared: sim.clearedBreakable } : null;
})()`);
note("speedLaunch", await speedProbe());
await evaluate(`(() => { const comp = cc.director.getScene()?.children?.[0]?.components?.find((c) => c.saveData); comp.simulation.clearedBreakable = 10; return true; })()`);
note("speedAfterTenBricks", await speedProbe());
await evaluate(`(() => { const comp = cc.director.getScene()?.children?.[0]?.components?.find((c) => c.saveData); comp.simulation.clearedBreakable = 100; return true; })()`);
note("speedAfterHundredBricks", await speedProbe());
note("speedOverdriveMultiplier", await evaluate(`(() => { const comp = cc.director.getScene()?.children?.[0]?.components?.find((c) => c.saveData); return comp.simulation.overdriveActive; })()`));
await evaluate(API + ".simulate(2.5, true, true, true); true");
await delay(200);
await shot("11-battle-speed-check.png");


// 6. 两页皮肤共通（用户第三轮反馈）：套装页选了流金，宝箱装备页的听火挡板要回到「装备」
const chestProbe = () => evaluate(`(() => {
  const view = ${VIEW};
  const save = ${API}.getSaveData();
  const texts = [];
  const walk = (node) => { const l = node.getComponent?.("cc.Label"); if (l?.string && node.activeInHierarchy) texts.push(l.string); (node.children ?? []).forEach(walk); };
  walk(cc.director.getScene());
  const cardButton = (cardName) => {
    const found = Array.from(view?.buttons?.values?.() ?? []).find((b) => b.node?.activeInHierarchy && b.node?.parent?.name === cardName && ["装备", "卸下"].includes(b.label?.string));
    return found ? { label: found.label.string, disabled: found.disabled } : null;
  };
  return {
    saveLook: save.paddleLook,
    paddleItemId: save.equipment.paddleItemId,
    header: texts.filter((text) => text.startsWith("挡板 ·") || text.startsWith("外观 ·")),
    hearFire: cardButton("InventoryCard:paddle-hear-fire"),
    oldWood: cardButton("InventoryCard:paddle-old-wood"),
  };
})()`);
async function tapCardButton(cardName, label) {
  const box = await evaluate(`(() => {
    const view = ${VIEW};
    const found = Array.from(view?.buttons?.values?.() ?? []).find((b) => b.node?.activeInHierarchy && b.node?.parent?.name === ${JSON.stringify(cardName)} && b.label?.string === ${JSON.stringify(label)});
    if (!found) return null;
    // 卡片按钮是卡片节点的子节点：用「卡片位置 + 按钮本地位置」换算成设计坐标（worldPosition 会被世界缩放影响）。
    const p = { x: (found.node.parent?.position?.x ?? 0) + found.node.position.x, y: (found.node.parent?.position?.y ?? 0) + found.node.position.y };
    const r = document.querySelector("canvas").getBoundingClientRect();
    const scale = r.width / 720;
    return { x: r.x + (p.x + 360) * scale, y: r.y + (r.height - 1280 * scale) / 2 + (640 - p.y) * scale };
  })()`);
  if (!box) throw new Error("card button not found: " + cardName + " / " + label);
  await send("Input.dispatchMouseEvent", { type: "mousePressed", x: box.x, y: box.y, button: "left", clickCount: 1 });
  await delay(80);
  await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: box.x, y: box.y, button: "left", clickCount: 1 });
  await delay(450);
}
await setupSave({
  unlockedSetIds: ["shangyuan-lamps"],
  // 套装页已经把外观换成余火纹，宝箱装备页的听火挡板必须回到「装备」（用户第三轮反馈的场景）。
  paddleLook: "ember-pattern",
  inventory: {
    "paddle-hear-fire": { itemId: "paddle-hear-fire", rarity: "rare", count: 1 },
    "paddle-old-wood": { itemId: "paddle-old-wood", rarity: "normal", count: 1 },
    "paddle-iron": { itemId: "paddle-iron", rarity: "epic", count: 1 },
  },
});
await evaluate(API + ".openSceneInventory('lantern-street'); true");
await waitFor(API + ".getScreen() === 'SceneInventory'");
await delay(500);
note("crossPageBefore", await chestProbe());
await shot("12-chest-after-set-skin.png");
await tapCardButton("InventoryCard:paddle-hear-fire", "装备");
await delay(400);
note("crossPageAfterEquipHearFire", await chestProbe());
await shot("13-chest-after-equip-hear-fire.png");

note("consoleErrors", consoleErrors);
note("exceptions", exceptions.length);
await fs.writeFile(path.join(OUT, "probe.json"), JSON.stringify({ shots, records }, null, 2), "utf8");
console.log(JSON.stringify({ shots, records, consoleErrors, exceptions: exceptions.length }, null, 2));
ws.close();