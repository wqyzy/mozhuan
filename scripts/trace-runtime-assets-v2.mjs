// 运行时素材取证 v2（2026-12-15）—— 在真实运行的 Web 构建里逐屏、逐单、逐状态采样素材。
//
// 与 v1 的差别：
//   1) 不只遍历 asset: 节点，还遍历场景树里所有 active 精灵当前挂的贴图（visibleKeys），
//      以及本步内 Sprite.spriteFrame setter 捕获过的贴图（frameKeys，含动画帧/瞬时精灵）。
//   2) 覆盖 25 个订单的订单说明页 + 战斗全程多次采样；5 个场景订单页；宝箱领取；图鉴全解锁；
//      暂停、改炉三选一、Boss 阶段提示、新手提示、轻提示、成功/失败结算、玩法说明等。
//   3) 每个关键检查点保存实跑截图（shots/*.jpg）。
//
// 前置：独立静态服务器（默认 http://127.0.0.1:8766/index.html）+ 独立无头 Chrome（CDP 9333）。
// 运行：node scripts/trace-runtime-assets-v2.mjs
import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";

const ROOT = process.env.TRACE_ROOT ?? "D:/ccproject/douyin-minigame-competition-mvp";
const CDP_PORT = process.env.CDP_PORT ?? "9333";
const PAGE_URL = process.env.TRACE_URL ?? "http://127.0.0.1:8766/index.html";
const OUT = path.join(ROOT, "docs/validation/evidence/2026-12-15-runtime-asset-trace");
const SHOTS = path.join(OUT, "shots");
await fs.mkdir(SHOTS, { recursive: true });

// ---------- 测试数据：5 场景 25 单 ----------
const SCENES = [
  { id: "lantern-street", name: "灯市街", orders: [
    ["light-hook", "灯钩"], ["light-rack", "灯架"], ["shade-holder", "灯罩托"], ["carry-lantern-ring", "提灯环"], ["carousel-lamp-rack", "走马灯架"]] },
  { id: "ancient-temple", name: "古寺", orders: [
    ["bell-clapper", "钟舌"], ["qing-striker", "磬槌"], ["incense-burner", "香炉"], ["buddhist-lamp-stand", "佛前灯台"], ["small-bronze-bell", "小铜钟"]] },
  { id: "farmstead", name: "农庄", orders: [
    ["hoe", "锄头"], ["sickle", "镰刀"], ["rake", "耙齿"], ["sluice-hook", "水闸钩"], ["plowshare", "犁铧"]] },
  { id: "embroidery-workshop", name: "绣坊", orders: [
    ["thread-scissors", "线剪"], ["flower-scissors", "花剪"], ["hand-mirror", "手镜"], ["hairpin-ring", "簪环"], ["double-happiness-mirror", "合欢镜"]] },
  { id: "ferry-crossing", name: "渡口", orders: [
    ["tea-lift", "茶吊"], ["kettle-hook", "壶钩"], ["cable-ring", "缆环"], ["anchor-chain", "锚链"], ["anchor-hook", "锚钩"]] },
];
const ALL_ORDERS = [];
SCENES.forEach((scene) => scene.orders.forEach(([itemId, name], i) => {
  ALL_ORDERS.push({ id: `scene-${scene.id}-${i + 1}-${itemId}`, name, sceneId: scene.id, sceneName: scene.name, index: i + 1, itemId, boss: scene.id === "ancient-temple" && itemId === "small-bronze-bell" });
}));
const SCENE_IDS = SCENES.map((s) => s.id);
const TOOL_IDS = ["fengxiang", "cuojinzhan", "guanmo", "fenguangchui"];
const MAX_ORDERS = Number(process.env.TRACE_MAX_ORDERS || 25);
const MAX_BATTLE_T = Number(process.env.TRACE_MAX_BATTLE_T || 150);

// ---------- CDP ----------
const versionInfo = await fetch(`http://127.0.0.1:${CDP_PORT}/json/version`).then((r) => r.json());
const targets = await fetch(`http://127.0.0.1:${CDP_PORT}/json/list`).then((r) => r.json());
const target = targets.find((t) => t.type === "page");
if (!target) throw new Error("no page target");
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve, reject) => {
  ws.addEventListener("open", resolve, { once: true });
  ws.addEventListener("error", () => reject(new Error("CDP websocket error")), { once: true });
});
let seq = 0;
const pending = new Map();
const consoleErrors = [];
const exceptions = [];
ws.addEventListener("message", (event) => {
  const m = JSON.parse(event.data);
  if (m.id && pending.has(m.id)) {
    const { resolve, reject } = pending.get(m.id);
    pending.delete(m.id);
    m.error ? reject(new Error("CDP " + JSON.stringify(m.error))) : resolve(m.result);
    return;
  }
  if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error") {
    consoleErrors.push(m.params.args.map((a) => a.value ?? a.description ?? "").join(" "));
  }
  if (m.method === "Runtime.exceptionThrown") exceptions.push(m.params.exceptionDetails?.text ?? "exception");
});
function send(method, params = {}) {
  const id = ++seq;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
}
const delay = (ms) => new Promise((r) => setTimeout(r, ms));
async function evaluate(expression) {
  const res = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
  if (res?.exceptionDetails) throw new Error("eval: " + (res.exceptionDetails.exception?.description ?? res.exceptionDetails.text).slice(0, 300));
  return res?.result?.value;
}
async function api(code) {
  const expression = `(() => { const a = globalThis.__furnaceFireAutomation__; if (!a) return '__NO_API__'; ${code} })()`;
  for (let i = 0; i < 50; i++) {
    try {
      const r = await evaluate(expression);
      if (r !== "__NO_API__") return r;
    } catch (e) {
      if (i === 49) throw e;
    }
    await delay(100);
  }
  return "__NO_API__";
}
async function waitScreen(expect, ms = 8000) {
  const set = Array.isArray(expect) ? expect : [expect];
  const t0 = Date.now();
  let last = null;
  while (Date.now() - t0 < ms) {
    try {
      last = await api("return a.getScreen();");
      if (set.includes(last)) return last;
    } catch {}
    await delay(100);
  }
  return last;
}
let shotCount = 0;
async function shot(name, format = "jpeg") {
  const params = format === "jpeg" ? { format: "jpeg", quality: 72, fromSurface: true, captureBeyondViewport: false } : { format: "png", fromSurface: true, captureBeyondViewport: false };
  const result = await send("Page.captureScreenshot", params);
  const file = path.join(SHOTS, name + (format === "jpeg" ? ".jpg" : ".png"));
  await fs.writeFile(file, Buffer.from(result.data, "base64"));
  shotCount++;
  return "shots/" + path.basename(file);
}

// ---------- 启动 & 注入 ----------
await send("Page.enable");
await send("Runtime.enable");
await send("Network.enable");
await send("Network.setCacheDisabled", { cacheDisabled: true });
await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, screenWidth: 390, screenHeight: 844, deviceScaleFactor: 2, mobile: true });
await send("Page.navigate", { url: PAGE_URL });
{
  const t0 = Date.now();
  while (Date.now() - t0 < 45000) {
    try { if (await evaluate("typeof globalThis.__furnaceFireAutomation__ !== 'undefined' && !!globalThis.cc")) break; } catch {}
    await delay(200);
  }
}
await evaluate("try { localStorage.clear(); } catch(e) {} true");
await send("Page.reload", { ignoreCache: true });
{
  const t0 = Date.now();
  while (Date.now() - t0 < 45000) {
    try { if (await evaluate("typeof globalThis.__furnaceFireAutomation__ !== 'undefined' && !!globalThis.cc")) break; } catch {}
    await delay(200);
  }
}
await delay(800);

const INSTRUMENT = String.raw`(() => {
  const cc = globalThis.cc;
  // UUID -> "bundle:path"（语义路径）
  const map = {};
  for (const bn of ['v05', 'main', 'resources', 'p0']) {
    const b = cc.assetManager.getBundle(bn);
    if (!b) continue;
    const cfg = b._config || b.config;
    const paths = cfg && cfg.paths;
    let entries = [];
    if (paths && paths._map) entries = Object.entries(paths._map);
    else if (paths && typeof paths.forEach === 'function') paths.forEach((v, k) => entries.push([k, v]));
    for (const [p, infos] of entries) {
      for (const info of (infos || [])) {
        if (!info || !info.uuid) continue;
        const key = bn + ':' + String(p).replace(/\/texture$/, '');
        if (!map[info.uuid]) map[info.uuid] = key;
        const base = info.uuid.split('@')[0];
        if (!map[base]) map[base] = key;
      }
    }
  }
  globalThis.__uuidPath = map;
  const proto = cc.Sprite.prototype;
  const desc = Object.getOwnPropertyDescriptor(proto, 'spriteFrame');
  globalThis.__frameLog = [];
  if (desc && desc.set && !globalThis.__frameHooked) {
    const origSet = desc.set, origGet = desc.get;
    Object.defineProperty(proto, 'spriteFrame', {
      configurable: true, enumerable: desc.enumerable,
      get: function () { return origGet.call(this); },
      set: function (frame) {
        try {
          if (frame) {
            const t = frame._texture;
            const u = (t && t._uuid) || frame._uuid;
            if (u) globalThis.__frameLog.push(u);
          }
        } catch (e) {}
        return origSet.call(this, frame);
      },
    });
    globalThis.__frameHooked = true;
  }
  globalThis.__keyOf = function (u) {
    if (!u) return null;
    const map = globalThis.__uuidPath || {};
    const k = map[u] || map[String(u).split('@')[0]];
    return k || null;
  };
  globalThis.__beginStep = function () { globalThis.__frameLog.length = 0; return true; };
  globalThis.__traceNow = function () {
    const cc = globalThis.cc;
    const scene = cc.director.getScene();
    const visible = {};
    const assetNodes = [];
    function walk(node) {
      if (!node) return;
      const nm = node.name || '';
      if (nm.indexOf('asset:') === 0) {
        const id = nm.slice(6);
        const sp = node.getComponent(cc.Sprite);
        let vis = !!node.active;
        let p = node.parent;
        while (vis && p) { vis = !!p.active; p = p.parent; }
        let u = null;
        try { const f = sp && sp.spriteFrame; u = f && f._texture && f._texture._uuid; } catch (e) {}
        assetNodes.push([id, vis ? 1 : 0, u || '']);
      }
      const sp = node.getComponent(cc.Sprite);
      if (sp && sp.enabledInHierarchy && sp.spriteFrame) {
        let vis = !!node.active;
        if (vis) {
          let p = node.parent;
          while (p) { if (!p.active) { vis = false; break; } p = p.parent; }
        }
        if (vis) {
          try {
            const f = sp.spriteFrame;
            const u = (f._texture && f._texture._uuid) || f._uuid;
            const k = globalThis.__keyOf(u);
            if (k) visible[k] = (visible[k] || 0) + 1;
          } catch (e) {}
        }
      }
      const ch = node.children;
      if (ch) for (let i = 0; i < ch.length; i++) walk(ch[i]);
    }
    if (scene) walk(scene);
    const frames = {};
    const log = globalThis.__frameLog || [];
    const uc = {};
    for (let i = 0; i < log.length; i++) uc[log[i]] = (uc[log[i]] || 0) + 1;
    for (const u of Object.keys(uc)) {
      const k = globalThis.__keyOf(u);
      if (k) frames[k] = uc[u];
    }
    const a = globalThis.__furnaceFireAutomation__;
    let simState = null;
    try { simState = a && a.getState ? (a.getState() || {}).state || null : null; } catch (e) {}
    const activeAssetIds = [];
    const allAssetIds = [];
    for (const [id, vis] of assetNodes) { allAssetIds.push(id); if (vis) activeAssetIds.push(id); }
    return { screen: a && a.getScreen ? a.getScreen() : null, simState, visible: Object.keys(visible).sort(), frames: Object.keys(frames).sort(), activeAssetIds: [...new Set(activeAssetIds)].sort(), assetIds: [...new Set(allAssetIds)].sort(), assetNodes };
  };
  return { hooked: !!globalThis.__frameHooked, mapSize: Object.keys(map).length };
})()`;
const instrumentInfo = await evaluate(INSTRUMENT);
console.log("instrument:", JSON.stringify(instrumentInfo));
await api("a.setPaused(true); return true;");

// ---------- 页面内小工具 ----------
const GAME_OBJ = "cc.director.getScene().children[0].components.find(c => c.saveData && c.grayboxView)";
async function tapLabel(label) {
  const ok = await evaluate(`(() => {
    const walk = (node) => {
      if (!node) return null;
      const buttonLabel = node.getChildByName && node.getChildByName('ButtonLabel') && node.getChildByName('ButtonLabel').getComponent('cc.Label');
      if (node.name === 'PixelButton' && buttonLabel && buttonLabel.string === ${JSON.stringify(label)}) return node;
      for (const child of node.children || []) { const m = walk(child); if (m) return m; }
      return null;
    };
    const node = walk(cc.director.getScene());
    if (!node) return false;
    node.emit('touch-start', { pointerId: 77 });
    node.emit('touch-end', { pointerId: 77 });
    return true;
  })()`);
  if (!ok) throw new Error("button not found: " + label);
  await delay(350);
}
function baseSave() {
  const ordersProgress = {};
  for (const o of ALL_ORDERS) ordersProgress[o.id] = { bestScore: 160, bestTimeMs: 30000, clears: 1 };
  return {
    introSeen: true,
    coins: 999,
    unlockedToolIds: ["official-mold", ...TOOL_IDS],
    sceneProgress: { unlockedSceneIds: SCENE_IDS, currentSceneId: "lantern-street", completedOrderIds: ALL_ORDERS.map((o) => o.id), orders: ordersProgress, completed: true },
  };
}
async function loadSave(overrides = {}) {
  const save = { ...baseSave(), ...overrides };
  // 深层合并 sceneProgress
  if (overrides.sceneProgress) save.sceneProgress = { ...baseSave().sceneProgress, ...overrides.sceneProgress };
  const r = await api(`a.loadSaveDataForAutomation(${JSON.stringify(save)}); return true;`);
  await delay(300);
  return r;
}
async function resetAll() {
  await api("a.resetSave(); return true;");
  await delay(500);
  await waitScreen(["Intro", "Home"], 6000);
  await delay(200);
}

// ---------- 记录器 ----------
const checkpoints = [];
const battles = [];
const shotsTaken = [];
async function record({ id, title, category, note = "", emoji = "", shotName = null, extra = null, act = null }) {
  await evaluate("__beginStep()");
  let actionResult = null;
  let actionError = null;
  if (act) {
    try { actionResult = await act(); }
    catch (e) { actionError = String(e && e.message ? e.message : e).slice(0, 240); console.log(`  [act error ${id}] ${actionError}`); }
  }
  await delay(180);
  const s = await evaluate("__traceNow()");
  let shotRel = null;
  if (shotName) { shotRel = await shot(shotName); shotsTaken.push({ file: shotRel, checkpoint: id, title }); }
  const rec = {
    id, title, category, note,
    screen: s.screen, simState: s.simState,
    visible: s.visible, frames: s.frames,
    activeAssetIds: s.activeAssetIds, assetIds: s.assetIds,
    shot: shotRel, actionResult, actionError, extra,
  };
  checkpoints.push(rec);
  console.log(`[${id}] ${title} -> screen=${s.screen} state=${s.simState ?? "-"} visible=${s.visible.length} frames=${s.frames.length} assetIds=${s.assetIds.length}`);
  return rec;
}
function mergeTrace(union, s) {
  for (const k of s.visible || []) union.visible.add(k);
  for (const k of s.frames || []) union.frames.add(k);
  for (const id of s.activeAssetIds || []) union.assetIds.add("active:" + id);
}

// =====================================================================
// A. 17 个界面 + 额外界面
// =====================================================================
// P01 开场剧情（三幕）+ 启动首页
await resetAll();
await record({ id: "P01-intro-1", title: "P01 开场剧情 · 第一幕", category: "P01 开场剧情", shotName: "P01-intro-1", act: async () => { await waitScreen("Intro", 5000); } });
await record({ id: "P01-intro-2", title: "P01 开场剧情 · 第二幕", category: "P01 开场剧情", shotName: "P01-intro-2", act: async () => { await tapLabel("点击继续"); } });
await record({ id: "P01-intro-3", title: "P01 开场剧情 · 第三幕", category: "P01 开场剧情", shotName: "P01-intro-3", act: async () => { await tapLabel("点击继续"); } });
await record({ id: "P01-home", title: "首页（开始界面 Home）", category: "P01 开场剧情", shotName: "P01-home", act: async () => { await tapLabel("开始营业"); await waitScreen(["Home", "SceneHub"], 5000); } });

// 所有后续界面都用完整存档
await loadSave();
await record({ id: "P02-hub", title: "P02 场景大厅（首页 · 灯市街）", category: "P02 场景大厅", shotName: "P02-hub", act: async () => { await api("a.openSceneHub(); return true;"); await waitScreen("SceneHub", 5000); await delay(400); } });
await record({ id: "P02-hub-focus-2", title: "P02 场景大厅 · 翻到古寺", category: "P02 场景大厅", note: "focusScene(1) 翻页一次", act: async () => { await evaluate(`(() => { const g = ${GAME_OBJ}; g.grayboxView.focusScene(1); return true; })()`); await delay(350); } });
await record({ id: "P02-hub-focus-last", title: "P02 场景大厅 · 翻到渡口", category: "P02 场景大厅", act: async () => { await evaluate(`(() => { const g = ${GAME_OBJ}; for (let i = 0; i < 4; i++) g.grayboxView.focusScene(1); return true; })()`); await delay(350); } });

// P03 铺子
await loadSave();
await record({ id: "P03-shop", title: "P03 铺子（炉具置办）", category: "P03 铺子", shotName: "P03-shop", act: async () => { await api("a.enterShop(); return true;"); await waitScreen("Shop", 5000); await delay(400); } });
// P15 轻提示（铺子内解锁炉具后的提示条）
await record({ id: "P15-notice", title: "P15 轻提示 · 铺子「分光锤 · 已置办」", category: "P15 轻提示", shotName: "P15-notice", act: async () => { await evaluate(`(() => { const g = ${GAME_OBJ}; g.grayboxView.showNotice('分光锤 · 已置办'); return true; })()`); await delay(200); } });

// P04 设置：场景大厅 → 点「设置」
await loadSave();
await api("a.openSceneHub(); return true;");
await waitScreen("SceneHub", 5000);
await delay(400);
await record({ id: "P04-settings", title: "P04 设置", category: "P04 设置", shotName: "P04-settings", act: async () => { await tapLabel("设置"); await waitScreen("Settings", 5000); await delay(300); } });

// P05 5 个场景订单页
for (const scene of SCENES) {
  await loadSave();
  await record({ id: `P05-orders-${scene.id}`, title: `P05 场景订单 · ${scene.name}`, category: "P05 场景订单", shotName: `P05-orders-${scene.id}`, act: async () => { await api(`a.openSceneOrders(${JSON.stringify(scene.id)}); return true;`); await waitScreen("SceneOrders", 5000); await delay(400); } });
}

// P06 宝箱与装备：默认 + 可领宝箱 + 全部领取并装备
await loadSave();
await record({ id: "P06-inventory-default", title: "P06 宝箱与装备 · 默认", category: "P06 宝箱与装备", shotName: "P06-inventory-default", act: async () => { await api(`a.openSceneInventory('lantern-street'); return true;`); await waitScreen("SceneInventory", 5000); await delay(400); } });
await loadSave({ coins: 999 });
await api(`a.openSceneOrders('lantern-street'); return true;`);
await waitScreen("SceneOrders", 5000);
await delay(250);
{
  const claimed = await evaluate(`(() => { const a = globalThis.__furnaceFireAutomation__; const out = []; for (const th of [375, 450, 500]) out.push(a.claimSceneChest('lantern-street', th)); return out; })()`);
  await delay(250);
  await evaluate(`(() => { const a = globalThis.__furnaceFireAutomation__; const s = a.getSaveData(); const claims = Object.values(s.chestClaims || {}); const first = claims.find(c => c.itemId); if (first) { a.equipChestItem(first.itemId); } return true; })()`).catch(() => null);
  await record({ id: "P06-inventory-claimed", title: "P06 宝箱与装备 · 领取三档宝箱并装备", category: "P06 宝箱与装备", shotName: "P06-inventory-claimed", extra: { claimed }, act: async () => { await api(`a.openSceneInventory('lantern-street'); return true;`); await waitScreen("SceneInventory", 5000); await delay(500); } });
}

// P07 订单说明：25 单逐单进入
for (const order of ALL_ORDERS.slice(0, MAX_ORDERS)) {
  await loadSave();
  const isBoss = order.boss;
  await record({
    id: `P07-order-${order.sceneId}-${order.index}-${order.itemId}`,
    title: `P07 订单说明 · ${order.sceneName} ${order.index}-${order.name}${isBoss ? "（Boss）" : ""}`,
    category: "P07 订单说明",
    shotName: isBoss ? "P07-order-boss" : null,
    act: async () => {
      await api(`a.openSceneOrders(${JSON.stringify(order.sceneId)}); return true;`);
      await waitScreen("SceneOrders", 5000);
      await delay(200);
      await api(`a.selectSceneOrder(${JSON.stringify(order.id)}); return true;`);
      await waitScreen("OrderIntro", 5000);
      await delay(300);
    },
  });
}

// P08 选炉具
await loadSave();
await api("a.openSceneOrders('lantern-street'); return true;");
await waitScreen("SceneOrders", 5000);
await delay(200);
await api("a.selectSceneOrder('scene-lantern-street-1-light-hook'); return true;");
await waitScreen("OrderIntro", 5000);
await delay(200);
await record({ id: "P08-tool-select", title: "P08 选炉具", category: "P08 选炉具", shotName: "P08-tool-select", act: async () => { await api("a.confirmOrder(); return true;"); await waitScreen("ToolSelect", 5000); await delay(350); } });

// P09 选砖阵（官模）
await record({ id: "P09-layout-select", title: "P09 选砖阵（官模）", category: "P09 选砖阵", shotName: "P09-layout-select", act: async () => { await api("a.selectTool('official-mold'); return true;"); await waitScreen("LayoutSelect", 5000); await delay(350); } });

// P17 器物图鉴（全解锁）
await loadSave();
await record({ id: "P17-codex", title: "P17 器物图鉴 · 全部已发现", category: "P17 器物图鉴", shotName: "P17-codex", act: async () => { await api("a.showCodex(); return true;"); await waitScreen("Codex", 5000); await delay(400); } });
// P17 图鉴（新档，未发现）
await resetAll();
await record({ id: "P17-codex-fresh", title: "P17 器物图鉴 · 新档（未发现）", category: "P17 器物图鉴", shotName: "P17-codex-fresh", act: async () => { await api("a.skipIntro(); return true;"); await delay(300); await api("a.showCodex(); return true;"); await waitScreen("Codex", 5000); await delay(400); } });

// 附加界面：玩法说明 / 商店门面 / 每日订单
await loadSave();
await record({ id: "X-guide", title: "附加：玩法说明（Guide）", category: "附加界面", shotName: "X-guide", act: async () => { await api("a.showGuide(); return true;"); await waitScreen("Guide", 5000); await delay(400); } });
await loadSave();
await record({ id: "X-storefront", title: "附加：商店门面（Storefront）", category: "附加界面", shotName: "X-storefront", act: async () => { await api("a.showStorefront(); return true;"); await waitScreen("Storefront", 5000); await delay(400); } });
await loadSave();
await record({ id: "X-daily", title: "附加：每日订单（DailyOrders）", category: "附加界面", shotName: "X-daily", act: async () => { await api("a.openDailyOrders(); return true;"); await waitScreen("DailyOrders", 5000); await delay(400); } });

// =====================================================================
// B. 战斗：25 单逐单实跑（真实走模拟引擎，按游戏内时间分步采样）
// =====================================================================
async function runBattle(order, opts = {}) {
  const { toolId = null, layoutId = null, autoPaddle = true, autoChoose = true, dt = 1.0, maxT = 150, shotAt = 2.0, label = null, saveOverrides = {}, toolLabel = "" } = opts;
  await loadSave(saveOverrides);
  // 起始进入 Round
  const started = await api(`a.startOrder(${JSON.stringify(order.id)}, ${JSON.stringify(toolId)}, ${JSON.stringify(layoutId)}); return true;`);
  await waitScreen(["Round", "Settlement"], 6000);
  await delay(150);
  const union = { visible: new Set(), frames: new Set(), assetIds: new Set() };
  const states = [];
  let lastState = null;
  let t = 0;
  let samples = 0;
  let shotRel = null;
  let lastSim = null;
  let choiceSnapshot = null;
  let pausedShot = null;
  let firstPlayableShotDone = false;
  while (t < maxT) {
    const step = Math.min(dt, maxT - t);
    await evaluate("__beginStep()");
    let sim;
    try {
      sim = await api(`const s = a.simulate(${step}, ${autoPaddle}, ${autoChoose}, true); return s ? { state: s.state, coreHp: s.coreHp, offered: s.offeredCardIds || null, t: s.timeSec ?? null } : null;`);
    } catch (e) {
      console.log("  simulate error", order.id, e.message.slice(0, 120));
      break;
    }
    const s = await evaluate("__traceNow()");
    t += step;
    samples++;
    lastSim = sim;
    if (sim && sim.state !== lastState) { states.push({ t: +t.toFixed(2), state: sim.state }); lastState = sim.state; }
    mergeTrace(union, s);
    // 截图：进入可玩状态后第一张
    if (!firstPlayableShotDone && t >= shotAt && s.screen === "Round") {
      firstPlayableShotDone = true;
      shotRel = await shot(`battle-${order.id}${toolId ? "-" + toolId : ""}${label ? "-" + label : ""}`);
      shotsTaken.push({ file: shotRel, checkpoint: `BATTLE:${order.id}${toolId ? "-" + toolId : ""}${label ? "-" + label : ""}`, title: `实跑战斗 · ${order.sceneName} ${order.index}-${order.name}${toolLabel}` });
    }
    // BossIntro 状态单独截图
    if (!shotRel && s.simState === "BossIntro") {
      shotRel = await shot(`battle-${order.id}-boss-intro`);
    }
    if (s.screen !== "Round") break;
  }
  const rec = {
    orderId: order.id, orderName: order.name, sceneId: order.sceneId, sceneName: order.sceneName, orderIndex: order.index, boss: order.boss,
    toolId, toolLabel, layoutId, autoPaddle, autoChoose,
    started, samples, gameSeconds: +t.toFixed(2),
    states, lastSim,
    visible: [...union.visible].sort(),
    frames: [...union.frames].sort(),
    activeAssetIds: [...[...union.assetIds]].filter((x) => x.startsWith("active:")).map((x) => x.slice(7)).sort(),
    shot: shotRel,
    choice: choiceSnapshot,
  };
  battles.push(rec);
  console.log(`[BATTLE] ${order.sceneName} ${order.index}-${order.name}${toolLabel}: ${rec.gameSeconds}s states=${states.map((s) => s.state).join(">")} visible=${rec.visible.length} frames=${rec.frames.length} samples=${samples}`);
  return rec;
}

// B1. 25 单标准战斗（自动挡板、自动选卡）
for (const order of ALL_ORDERS.slice(0, MAX_ORDERS)) {
  const isBoss = order.boss;
  await runBattle(order, { dt: isBoss ? 0.5 : 1.0, maxT: Math.min(isBoss ? 180 : 150, MAX_BATTLE_T), shotAt: isBoss ? 4.0 : 2.0 });
}

// B2. 改炉三选一（autoChoose=false，停在 Choice 取快照）
{
  const choiceOrder = ALL_ORDERS[0];
  await loadSave();
  await api(`a.startOrder(${JSON.stringify(choiceOrder.id)}); return true;`);
  await waitScreen(["Round", "Settlement"], 6000);
  await delay(150);
  let hit = null;
  let t = 0;
  const union = { visible: new Set(), frames: new Set(), assetIds: new Set() };
  while (t < 120) {
    await evaluate("__beginStep()");
    const sim = await api("const s = a.simulate(1.0, true, false, true); return s ? { state: s.state } : null;");
    const s = await evaluate("__traceNow()");
    t += 1;
    mergeTrace(union, s);
    if (sim && sim.state === "Choice") {
      const shotRel = await shot("P12-choice");
      shotsTaken.push({ file: shotRel, checkpoint: "P12-choice", title: "P12 改炉三选一" });
      hit = { t: +t.toFixed(2), screen: s.screen, simState: s.simState, visible: s.visible, frames: s.frames, activeAssetIds: s.activeAssetIds, assetIds: s.assetIds, shot: shotRel };
      break;
    }
    if (s.screen !== "Round") break;
  }
  const rec = {
    id: "P12-choice", title: "P12 改炉三选一（Choice 浮层）", category: "P12 改炉三选一",
    note: "simulate(autoChoose=false) 走到 Choice 状态后取快照",
    screen: hit ? hit.screen : "Round", simState: hit ? hit.simState : null,
    visible: hit ? hit.visible : [], frames: hit ? hit.frames : [], activeAssetIds: hit ? hit.activeAssetIds : [], assetIds: hit ? hit.assetIds : [],
    shot: hit ? hit.shot : null, actionResult: hit ? { t: hit.t } : null, extra: { reached: !!hit, unionVisible: [...union.visible].sort(), unionFrames: [...union.frames].sort() },
  };
  checkpoints.push(rec);
  console.log(`[P12-choice] reached=${!!hit} t=${hit ? hit.t : "-"} visible=${rec.visible.length}`);
}

// B2b. 暂停浮层（P14）：战斗开始后 togglePause 取快照，再恢复
{
  const order = ALL_ORDERS[0];
  await loadSave();
  await api(`a.startOrder(${JSON.stringify(order.id)}); return true;`);
  await waitScreen(["Round", "Settlement"], 6000);
  await delay(150);
  await api("a.simulate(1.2, true, true, true); return true;");
  await evaluate("__beginStep()");
  await api("a.togglePause(); return true;");
  await delay(250);
  const s = await evaluate("__traceNow()");
  const shotRel = await shot("P14-pause");
  shotsTaken.push({ file: shotRel, checkpoint: "P14-pause", title: "P14 暂停浮层" });
  checkpoints.push({ id: "P14-pause", title: "P14 暂停浮层（战斗中）", category: "P14 暂停", note: "togglePause() 后取快照，再恢复",
    screen: s.screen, simState: s.simState, visible: s.visible, frames: s.frames, activeAssetIds: s.activeAssetIds, assetIds: s.assetIds, shot: shotRel });
  console.log(`[P14-pause] visible=${s.visible.length} frames=${s.frames.length}`);
  await api("a.togglePause(); return true;");
}

// B3. Boss 阶段提示（P13）：Boss 单逐 0.5 秒采样，抓到 BossIntro 状态时快照
{
  const bossOrder = ALL_ORDERS.find((o) => o.boss);
  await loadSave();
  await api(`a.startOrder(${JSON.stringify(bossOrder.id)}); return true;`);
  await waitScreen(["Round", "Settlement"], 6000);
  await delay(150);
  let hit = null;
  let t = 0;
  const union = { visible: new Set(), frames: new Set(), assetIds: new Set() };
  while (t < 180) {
    await evaluate("__beginStep()");
    const sim = await api("const s = a.simulate(0.5, true, true, true); return s ? { state: s.state } : null;");
    const s = await evaluate("__traceNow()");
    t += 0.5;
    mergeTrace(union, s);
    if (s.simState === "BossIntro" || (sim && sim.state === "BossIntro")) {
      const shotRel = await shot("P13-boss-intro");
      shotsTaken.push({ file: shotRel, checkpoint: "P13-boss-intro", title: "P13 Boss 阶段提示" });
      hit = { t: +t.toFixed(2), screen: s.screen, simState: "BossIntro", visible: s.visible, frames: s.frames, activeAssetIds: s.activeAssetIds, assetIds: s.assetIds, shot: shotRel };
      break;
    }
    if (s.screen !== "Round") break;
  }
  checkpoints.push({
    id: "P13-boss-intro", title: "P13 Boss 阶段提示（BossIntro 状态）", category: "P13 Boss阶段提示",
    note: "古寺 5-小铜钟实跑中进入 BossIntro 状态后取快照",
    screen: hit ? hit.screen : "Round", simState: hit ? hit.simState : null,
    visible: hit ? hit.visible : [], frames: hit ? hit.frames : [], activeAssetIds: hit ? hit.activeAssetIds : [], assetIds: hit ? hit.assetIds : [],
    shot: hit ? hit.shot : null, actionResult: hit ? { t: hit.t } : null, extra: { reached: !!hit, unionVisible: [...union.visible].sort(), unionFrames: [...union.frames].sort() },
  });
  console.log(`[P13-boss-intro] reached=${!!hit} t=${hit ? hit.t : "-"}`);
}

// B4. 新手提示条（P11）：战斗内触发 7 条提示
{
  await loadSave();
  await api(`a.startOrder(${JSON.stringify(ALL_ORDERS[0].id)}); return true;`);
  await waitScreen(["Round", "Settlement"], 6000);
  await delay(150);
  await api("a.simulate(1.2, true, true, true); return true;");
  const hints = ["drag", "core", "card", "heavy", "eye", "rebound", "drop"];
  for (const hint of hints) {
    await evaluate("__beginStep()");
    await evaluate(`(() => { const g = ${GAME_OBJ}; const v = g.grayboxView; v.tutorialOrderActive = true; v.tutorialHintsSeen.clear(); v.showTutorialHint(${JSON.stringify(hint)}); return true; })()`);
    await delay(200);
    const s = await evaluate("__traceNow()");
    const shotRel = hint === "drag" ? await shot("P11-tutorial-hint") : null;
    if (shotRel) shotsTaken.push({ file: shotRel, checkpoint: "P11-tutorial-" + hint, title: "P11 新手提示条 · " + hint });
    checkpoints.push({ id: `P11-tutorial-${hint}`, title: `P11 新手提示条 · ${hint}`, category: "P11 新手提示条", note: "战斗内调用 showTutorialHint(" + hint + ")",
      screen: s.screen, simState: s.simState, visible: s.visible, frames: s.frames, activeAssetIds: s.activeAssetIds, assetIds: s.assetIds, shot: shotRel });
    console.log(`[P11-tutorial-${hint}] visible=${s.visible.length} frames=${s.frames.length}`);
  }
}

// B5. 武器/工具战斗中表现：四件炉具各打一小段
for (const toolId of TOOL_IDS) {
  const order = ALL_ORDERS[0];
  await loadSave();
  await api(`a.startOrder(${JSON.stringify(order.id)}, ${JSON.stringify(toolId)}); return true;`);
  await waitScreen(["Round", "Settlement"], 6000);
  await delay(120);
  const union = { visible: new Set(), frames: new Set(), assetIds: new Set() };
  let t = 0;
  let shotRel = null;
  while (t < 12) {
    await evaluate("__beginStep()");
    await api("a.simulate(1.0, true, true, true); return true;");
    const s = await evaluate("__traceNow()");
    t += 1;
    mergeTrace(union, s);
    if (!shotRel && s.screen === "Round" && t >= 2) { shotRel = await shot(`battle-tool-${toolId}`); shotsTaken.push({ file: shotRel, checkpoint: `TOOL:${toolId}`, title: `炉具实跑 · ${toolId}` }); }
    if (s.screen !== "Round") break;
  }
  battles.push({ orderId: order.id, orderName: order.name, sceneId: order.sceneId, sceneName: order.sceneName, orderIndex: 1, boss: false, toolId, toolLabel: ` · 炉具 ${toolId}`, autoPaddle: true, autoChoose: true, samples: t, gameSeconds: t, states: [], lastSim: null, visible: [...union.visible].sort(), frames: [...union.frames].sort(), activeAssetIds: [], shot: shotRel, choice: null });
  console.log(`[TOOL] ${toolId}: ${t}s visible=${union.visible.size} frames=${union.frames.size}`);
}

// B6. 失败结算（autoPaddle=false）
{
  const order = ALL_ORDERS[0];
  await loadSave();
  await api(`a.startOrder(${JSON.stringify(order.id)}); return true;`);
  await waitScreen(["Round", "Settlement"], 6000);
  await delay(150);
  let t = 0;
  let screen = "Round";
  while (t < 180 && screen === "Round") {
    await api("a.simulate(1.0, false, true, true); return true;");
    const sc = await api("return a.getScreen();");
    screen = sc;
    t += 1;
  }
  await delay(300);
  await record({ id: "P16-settlement-fail", title: "P16 结算 · 失败", category: "P16 结算", shotName: "P16-settlement-fail", act: async () => { await waitScreen("Settlement", 4000); await delay(300); } });
  console.log(`[P16-fail] t=${t} screen=${screen}`);
}

// B7. 成功结算（autoPaddle=true 打到结束）
{
  const order = ALL_ORDERS[0];
  await loadSave();
  await api(`a.startOrder(${JSON.stringify(order.id)}); return true;`);
  await waitScreen(["Round", "Settlement"], 6000);
  await delay(150);
  let t = 0;
  let screen = "Round";
  while (t < 180 && screen === "Round") {
    await api("a.simulate(1.0, true, true, true); return true;");
    screen = await api("return a.getScreen();");
    t += 1;
  }
  await delay(300);
  await record({ id: "P16-settlement-success", title: "P16 结算 · 成功", category: "P16 结算", shotName: "P16-settlement-success", act: async () => { await waitScreen("Settlement", 4000); await delay(300); } });
  console.log(`[P16-success] t=${t} screen=${screen}`);
}

// ---------- 汇总 ----------
const buildStat = await fs.stat(path.join(ROOT, "game/build/web-mobile/index.html"));
const report = {
  meta: {
    generatedAt: new Date().toISOString(),
    method: "真实 Web 构建运行采样：① 场景树中所有 active 精灵当前贴图（visible）；② Sprite.spriteFrame setter 本步捕获的贴图（frames，含动画帧/瞬时精灵）；③ asset: 命名节点（active/加载）",
    pageUrl: PAGE_URL,
    browser: versionInfo.Browser,
    viewport: { width: 390, height: 844, deviceScaleFactor: 2 },
    build: {
      indexModifiedAt: buildStat.mtime.toISOString(),
      indexSha256: crypto.createHash("sha256").update(await fs.readFile(path.join(ROOT, "game/build/web-mobile/index.html"))).digest("hex"),
      v05ConfigSha256: crypto.createHash("sha256").update(await fs.readFile(path.join(ROOT, "game/build/web-mobile/assets/v05/config.json"))).digest("hex"),
    },
    instrument: instrumentInfo,
    note: "本脚本用独立静态服务器与独立无头 Chrome，按游戏内时间分步推进真实模拟引擎；每步前清空贴图捕获日志。",
  },
  checkpoints,
  battles,
  shots: shotsTaken,
  consoleErrors,
  exceptions,
};
await fs.writeFile(path.join(OUT, "runtime-asset-trace-v2.json"), JSON.stringify(report) + "\n", "utf-8");
console.log(`\nDONE checkpoints=${checkpoints.length} battles=${battles.length} shots=${shotsTaken.length} errors=${consoleErrors.length} exceptions=${exceptions.length}`);
console.log("OUT:", path.join(OUT, "runtime-asset-trace-v2.json"));
ws.close();
process.exit(0);
