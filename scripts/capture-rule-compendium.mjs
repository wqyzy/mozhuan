// 2026-12-16 规则图鉴更新取证：从最新 Web 包实跑抓取全部关键页面。
import fs from "node:fs/promises";
import path from "node:path";

const ROOT = process.cwd();
const OUT = path.join(ROOT, "docs/validation/evidence/2026-12-16-rule-compendium");
await fs.mkdir(OUT, { recursive: true });
const CDP_PORT = process.env.CDP_PORT ?? "9333";
const PREVIEW_URL = process.env.PREVIEW_URL ?? "http://127.0.0.1:8795/index.html";
const target = (await fetch(`http://127.0.0.1:${CDP_PORT}/json/list`).then((r) => r.json())).find((i) => i.type === "page");
if (!target) throw new Error("No Chrome page target");
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((res, rej) => { ws.addEventListener("open", res, { once: true }); ws.addEventListener("error", rej, { once: true }); });
let id = 0;
const pending = new Map();
const consoleErrors = [];
const exceptions = [];
ws.addEventListener("message", (event) => {
  const m = JSON.parse(event.data);
  if (m.id) {
    const e = pending.get(m.id); if (!e) return; pending.delete(m.id);
    if (m.error) e.reject(new Error(JSON.stringify(m.error))); else e.resolve(m.result);
    return;
  }
  if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error") consoleErrors.push(m.params.args.map((a) => a.value ?? a.description ?? "").join(" "));
  if (m.method === "Runtime.exceptionThrown") exceptions.push(m.params.exceptionDetails);
});
function send(method, params = {}) {
  const rid = ++id;
  return new Promise((res, rej) => { pending.set(rid, { resolve: res, reject: rej }); ws.send(JSON.stringify({ id: rid, method, params })); });
}
async function evaluate(expression) {
  const r = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails));
  return r.result.value;
}
const delay = (ms) => new Promise((r) => setTimeout(r, ms));
async function waitFor(expr, timeoutMs = 25000) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeoutMs) {
    try { if (await evaluate(expr)) return; } catch {}
    await delay(150);
  }
  throw new Error("timeout " + expr);
}
async function shot(name) {
  const r = await send("Page.captureScreenshot", { format: "png", fromSurface: true, captureBeyondViewport: false });
  await fs.writeFile(path.join(OUT, name), Buffer.from(r.data, "base64"));
  return name;
}
const shots = [];
async function loadSave(overrides = {}) {
  await evaluate(`(() => {
    const api = globalThis.__furnaceFireAutomation__;
    const save = api.getSaveData();
    save.introSeen = true;
    save.pendingSettlement = null;
    Object.assign(save, ${JSON.stringify(overrides)});
    api.loadSaveDataForAutomation(save);
    return true;
  })()`);
  await delay(400);
}
async function saveAndReload(overrides = {}) {
  await evaluate(`(() => {
    const api = globalThis.__furnaceFireAutomation__;
    const save = api.getSaveData();
    save.introSeen = true;
    save.pendingSettlement = null;
    Object.assign(save, ${JSON.stringify(overrides)});
    api.loadSaveDataForAutomation(save);
    return true;
  })()`);
  await waitFor("globalThis.__furnaceFireAutomation__?.getScreen?.() === 'Home'");
  await delay(500);
}
const BASE = { coins: 1822, fragments: 66, unlockedToolIds: ["split-hammer", "gold-chisel", "official-mold", "bellows"] };
const ALL_SCENES = ["lantern-street", "ancient-temple", "farmstead", "embroidery-workshop", "ferry-crossing"];
const state = () => evaluate("(() => { const a = globalThis.__furnaceFireAutomation__; return { screen: a.getScreen(), state: a.getState(), save: a.getSaveData() }; })()");

await send("Page.enable");
await send("Runtime.enable");
await send("Network.enable");
await send("Network.setCacheDisabled", { cacheDisabled: true });
await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, screenWidth: 390, screenHeight: 844, deviceScaleFactor: 2, mobile: true });
await send("Page.navigate", { url: PREVIEW_URL });
await waitFor("typeof globalThis.__furnaceFireAutomation__ !== 'undefined'");
await evaluate("localStorage.clear(); true");
await send("Page.reload", { ignoreCache: true });
await waitFor("(() => { const g = cc.director.getScene()?.children?.[0]?.components?.find((c) => c.saveData); return Boolean(g && g.initialized && globalThis.__furnaceFireAutomation__); })()", 60000);
consoleErrors.length = 0;
exceptions.length = 0;

// 01 主页
await saveAndReload({ ...BASE, sceneProgress: { currentSceneId: "lantern-street", unlockedSceneIds: ALL_SCENES, completedOrderIds: [], orders: {}, completed: false } });
shots.push(await shot("01-home.png"));

// 02 玩法说明
console.log("before guide", await evaluate("globalThis.__furnaceFireAutomation__.getScreen()"));
console.log("guide call", await evaluate("(() => { try { globalThis.__furnaceFireAutomation__.showGuide(); return 'ok:' + globalThis.__furnaceFireAutomation__.getScreen(); } catch (e) { return 'ERR:' + e + '|' + (e && e.stack); } })()"));
await waitFor("globalThis.__furnaceFireAutomation__.getScreen() === 'Guide'");
await delay(500);
shots.push(await shot("02-guide.png"));

// 03 场景大厅
await loadSave({ ...BASE, sceneProgress: { currentSceneId: "lantern-street", unlockedSceneIds: ALL_SCENES, completedOrderIds: ["scene-lantern-street-1-light-hook", "scene-lantern-street-2-light-rack"], orders: { "scene-lantern-street-1-light-hook": { bestScore: 96, bestTimeMs: 58200, clears: 2 }, "scene-lantern-street-2-light-rack": { bestScore: 88, bestTimeMs: 71000, clears: 1 } }, completed: false } });
await evaluate("globalThis.__furnaceFireAutomation__.openSceneHub(); true");
await waitFor("globalThis.__furnaceFireAutomation__.getScreen() === 'SceneHub'");
await delay(600);
shots.push(await shot("03-scene-hub.png"));

// 04 场景订单
await evaluate("globalThis.__furnaceFireAutomation__.openSceneOrders('lantern-street'); true");
await waitFor("globalThis.__furnaceFireAutomation__.getScreen() === 'SceneOrders'");
await delay(500);
shots.push(await shot("04-scene-orders.png"));

// 05 订单说明
await evaluate("globalThis.__furnaceFireAutomation__.selectSceneOrder('scene-lantern-street-3-shade-holder'); true");
await waitFor("globalThis.__furnaceFireAutomation__.getScreen() === 'OrderIntro'");
await delay(500);
shots.push(await shot("05-order-intro.png"));

// 06 选炉具（未选）
await evaluate("globalThis.__furnaceFireAutomation__.confirmOrder(); true");
await waitFor("globalThis.__furnaceFireAutomation__.getScreen() === 'ToolSelect'");
await delay(500);
shots.push(await shot("06-tool-select.png"));

// 07 选炉具（已选分光锤）
await evaluate("globalThis.__furnaceFireAutomation__.selectTool('split-hammer'); true");
await delay(400);
shots.push(await shot("07-tool-select-chosen.png"));

// 08 官模选砖阵
await evaluate("globalThis.__furnaceFireAutomation__.selectTool('official-mold'); true");
await waitFor("globalThis.__furnaceFireAutomation__.getScreen() === 'LayoutSelect'");
await delay(400);
shots.push(await shot("08-layout-select.png"));

// 09 战斗
await loadSave({ ...BASE });
await evaluate("globalThis.__furnaceFireAutomation__.startOrder('scene-lantern-street-1-light-hook'); true");
await waitFor("globalThis.__furnaceFireAutomation__.getScreen() === 'Round'");
await evaluate("globalThis.__furnaceFireAutomation__.simulate(9, true, true, true); true");
await delay(300);
shots.push(await shot("09-round.png"));
let s = await state();
console.log("round", JSON.stringify({ score: s.state?.score, combo: s.state?.combo, bricksRemaining: s.state?.bricksRemaining, heat: s.state?.heat }));

// 10 白热超载
let overdriveHit = false;
for (let i = 0; i < 90; i++) {
  await evaluate("globalThis.__furnaceFireAutomation__.simulate(1, true, true, true); true");
  const cur = await evaluate("globalThis.__furnaceFireAutomation__.getState()");
  if (!cur) break;
  if (cur.overdriveActive) { overdriveHit = true; break; }
  if (cur.state === "RoundEnd" || cur.state === "GradeSettlement" || (await evaluate("globalThis.__furnaceFireAutomation__.getScreen()")) === "Settlement") break;
}
console.log("overdrive", overdriveHit);
if (overdriveHit) {
  await evaluate("globalThis.__furnaceFireAutomation__.simulate(3.4, true, true, true); true");
  await delay(150);
  shots.push(await shot("10-overdrive.png"));
}

// 11 改炉三选一
await loadSave({ ...BASE });
await evaluate("globalThis.__furnaceFireAutomation__.startOrder('scene-lantern-street-1-light-hook'); true");
await waitFor("globalThis.__furnaceFireAutomation__.getScreen() === 'Round'");
let choiceHit = false;
for (let i = 0; i < 240; i++) {
  await evaluate("globalThis.__furnaceFireAutomation__.simulate(0.5, true, false, false); true");
  const cur = await evaluate("globalThis.__furnaceFireAutomation__.getState()");
  if (!cur) break;
  if (cur.state === "Choice") { choiceHit = true; break; }
  if ((await evaluate("globalThis.__furnaceFireAutomation__.getScreen()")) === "Settlement") break;
}
console.log("choice3", choiceHit);
if (choiceHit) { await delay(300); shots.push(await shot("11-choice-3.png")); }

// 12 改炉四选一（上元灯器羁绊）
await loadSave({ ...BASE, bonds: ["shangyuan-lamps"], unlockedSetIds: ["shangyuan-lamps"], selectedSkin: "ember-pattern" });
await evaluate("globalThis.__furnaceFireAutomation__.startOrder('scene-lantern-street-1-light-hook'); true");
await waitFor("globalThis.__furnaceFireAutomation__.getScreen() === 'Round'");
choiceHit = false;
for (let i = 0; i < 240; i++) {
  await evaluate("globalThis.__furnaceFireAutomation__.simulate(0.5, true, false, false); true");
  const cur = await evaluate("globalThis.__furnaceFireAutomation__.getState()");
  if (!cur) break;
  if (cur.state === "Choice") { choiceHit = true; break; }
  if ((await evaluate("globalThis.__furnaceFireAutomation__.getScreen()")) === "Settlement") break;
}
console.log("choice4", choiceHit);
if (choiceHit) { await delay(300); shots.push(await shot("12-choice-4.png")); }

// 13 Boss 护盾阶段
const templeDone = ["scene-ancient-temple-1-bell-clapper", "scene-ancient-temple-2-qing-striker", "scene-ancient-temple-3-incense-burner", "scene-ancient-temple-4-buddhist-lamp-stand"];
await loadSave({ ...BASE, sceneProgress: { currentSceneId: "ancient-temple", unlockedSceneIds: ALL_SCENES, completedOrderIds: templeDone, orders: {}, completed: false } });
await evaluate("globalThis.__furnaceFireAutomation__.startOrder('scene-ancient-temple-5-small-bronze-bell'); true");
await waitFor("globalThis.__furnaceFireAutomation__.getScreen() === 'Round'");
await evaluate("globalThis.__furnaceFireAutomation__.simulate(7, true, true, true); true");
await delay(300);
shots.push(await shot("13-boss-shield.png"));
s = await state();
console.log("boss", JSON.stringify({ shields: s.state?.shieldsRemaining, coreHp: s.state?.coreHp, coreMaxHp: s.state?.coreMaxHp, state: s.state?.state }));

// 14 结算成功
await loadSave({ ...BASE, sceneProgress: { currentSceneId: "lantern-street", unlockedSceneIds: ALL_SCENES, completedOrderIds: [], orders: {}, completed: false } });
await evaluate("globalThis.__furnaceFireAutomation__.startOrder('scene-lantern-street-1-light-hook'); true");
await waitFor("globalThis.__furnaceFireAutomation__.getScreen() === 'Round'");
await evaluate("globalThis.__furnaceFireAutomation__.simulate(220, true, true, false); true");
await waitFor("globalThis.__furnaceFireAutomation__.getScreen() === 'Settlement'");
await delay(600);
shots.push(await shot("14-settlement-success.png"));
s = await state();
console.log("clear", JSON.stringify({ grade: s.state?.grade, score: s.state?.score, price: s.state?.price, result: s.state?.result }));

// 15 结算失败
await loadSave({ ...BASE, sceneProgress: { currentSceneId: "lantern-street", unlockedSceneIds: ALL_SCENES, completedOrderIds: [], orders: {}, completed: false } });
await evaluate("globalThis.__furnaceFireAutomation__.startOrder('scene-lantern-street-1-light-hook'); true");
await waitFor("globalThis.__furnaceFireAutomation__.getScreen() === 'Round'");
await evaluate("globalThis.__furnaceFireAutomation__.simulate(220, false, true, false); true");
await waitFor("globalThis.__furnaceFireAutomation__.getScreen() === 'Settlement'");
await delay(600);
shots.push(await shot("15-settlement-fail.png"));
s = await state();
console.log("fail", JSON.stringify({ grade: s.state?.grade, score: s.state?.score, price: s.state?.price, result: s.state?.result, fireLeft: s.state?.fireLeft }));

// 16 器物图鉴（带进度）
const codex = {
  "manual-light-hook": { clears: 3, fails: 0, highestRarity: "rare", rarities: { normal: { clears: 1, fails: 0 }, fine: { clears: 1, fails: 0 }, rare: { clears: 1, fails: 0 } } },
  "light-rack": { clears: 2, fails: 1, highestRarity: "fine", rarities: { normal: { clears: 1, fails: 1 }, fine: { clears: 1, fails: 0 } } },
  "shade-holder": { clears: 1, fails: 0, highestRarity: "normal", rarities: { normal: { clears: 1, fails: 0 } } },
};
await loadSave({ ...BASE, codex, bonds: ["shangyuan-lamps"], unlockedSetIds: ["shangyuan-lamps"], selectedSkin: "ember-pattern", seenArtifactIds: ["manual-light-hook", "light-rack", "shade-holder"] });
await evaluate("globalThis.__furnaceFireAutomation__.showCodex(); true");
await waitFor("globalThis.__furnaceFireAutomation__.getScreen() === 'Codex'");
await delay(600);
shots.push(await shot("16-codex.png"));

// 17 场景宝箱与装备
await loadSave({ ...BASE, inventory: { "ball-clean-stone": { itemId: "ball-clean-stone", rarity: "normal", count: 1 }, "paddle-old-wood": { itemId: "paddle-old-wood", rarity: "normal", count: 1 }, "ball-starfire": { itemId: "ball-starfire", rarity: "epic", count: 1 }, "paddle-hear-fire": { itemId: "paddle-hear-fire", rarity: "rare", count: 1 } }, equipment: { ballItemId: "ball-starfire", paddleItemId: "paddle-hear-fire" }, itemEffectsEnabled: true, fragments: 66, chestClaims: { "lantern-street:375": { sceneId: "lantern-street", threshold: 375, itemId: "ball-starfire", rarity: "epic", claimedAt: "2026-12-16T08:00:00.000Z" } }, sceneProgress: { currentSceneId: "lantern-street", unlockedSceneIds: ALL_SCENES, completedOrderIds: ["scene-lantern-street-1-light-hook", "scene-lantern-street-2-light-rack", "scene-lantern-street-3-shade-holder", "scene-lantern-street-4-carry-lantern-ring", "scene-lantern-street-5-carousel-lamp-rack"], orders: {}, completed: true } });
await evaluate("globalThis.__furnaceFireAutomation__.openSceneInventory('lantern-street'); true");
await waitFor("globalThis.__furnaceFireAutomation__.getScreen() === 'SceneInventory'");
await delay(600);
shots.push(await shot("17-scene-inventory.png"));

// 18 铺子
await loadSave({ ...BASE, coins: 1822, fragments: 66 });
await evaluate("globalThis.__furnaceFireAutomation__.enterShop(); true");
await waitFor("globalThis.__furnaceFireAutomation__.getScreen() === 'Shop'");
await delay(600);
shots.push(await shot("18-shop.png"));

// 19 古寺订单页（Boss 单在列表里的样子）
await loadSave({ ...BASE, sceneProgress: { currentSceneId: "ancient-temple", unlockedSceneIds: ALL_SCENES, completedOrderIds: templeDone, orders: { "scene-ancient-temple-1-bell-clapper": { bestScore: 92, bestTimeMs: 65000, clears: 1 }, "scene-ancient-temple-2-qing-striker": { bestScore: 85, bestTimeMs: 70000, clears: 1 }, "scene-ancient-temple-3-incense-burner": { bestScore: 80, bestTimeMs: 74000, clears: 1 }, "scene-ancient-temple-4-buddhist-lamp-stand": { bestScore: 78, bestTimeMs: 80000, clears: 1 } }, completed: false } });
await evaluate("globalThis.__furnaceFireAutomation__.openSceneOrders('ancient-temple'); true");
await waitFor("globalThis.__furnaceFireAutomation__.getScreen() === 'SceneOrders'");
await delay(500);
shots.push(await shot("19-temple-orders.png"));

const indexStat = await fs.stat(path.join(ROOT, "game/build/web-mobile/index.html"));
const evidence = { generatedAt: new Date().toISOString(), buildIndexModifiedAt: indexStat.mtime.toISOString(), viewport: { cssWidth: 390, cssHeight: 844, deviceScaleFactor: 2 }, shots, consoleErrors, exceptions };
await fs.writeFile(path.join(OUT, "runtime-evidence.json"), JSON.stringify(evidence, null, 2) + "\n");
console.log(JSON.stringify({ shots, consoleErrors: consoleErrors.length, exceptions: exceptions.length }, null, 2));
ws.close();
if (consoleErrors.length || exceptions.length) process.exitCode = 1;
