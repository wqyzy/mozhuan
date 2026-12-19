// 2026-12-19 测试解锁样本图鉴与宝箱实跑取证：
// 前置：静态服务指向 game/build/web-mobile（PREVIEW_URL 默认 8791），Chrome 已开 CDP（CDP_PORT 默认 9337）。
import fs from "node:fs/promises";
import path from "node:path";

const ROOT = process.cwd();
const OUT = path.join(ROOT, "docs/validation/evidence/2026-12-19-test-samples");
await fs.mkdir(OUT, { recursive: true });
const CDP_PORT = process.env.CDP_PORT ?? "9337";
const PREVIEW_URL = process.env.PREVIEW_URL ?? "http://127.0.0.1:8791/index.html";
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
    return { x: r.x + (${worldX} + 360) * scale, y: r.y + (r.height - 1280 * scale) / 2 + (640 - ${worldY}) * scale };
  })()`);
}
async function clickAt(point) {
  await send("Input.dispatchMouseEvent", { type: "mousePressed", x: point.x, y: point.y, button: "left", buttons: 1, clickCount: 1 });
  await delay(70);
  await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: point.x, y: point.y, button: "left", buttons: 0, clickCount: 1 });
  await delay(560);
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
const saveProbe = () => evaluate(`(() => {
  const save = ${API}.getSaveData();
  const comp = ${COMP};
  const codex = save.codex ?? {};
  const byRarity = {};
  let variantCount = 0;
  for (const progress of Object.values(codex)) {
    byRarity[progress.highestRarity ?? "none"] = (byRarity[progress.highestRarity ?? "none"] ?? 0) + 1;
    variantCount += Object.keys(progress.rarities ?? {}).length;
  }
  const chests = {};
  for (const sceneId of ["lantern-street", "ancient-temple", "farmstead", "embroidery-workshop", "ferry-crossing"]) {
    const view = comp.sceneOrdersView(sceneId);
    chests[sceneId] = { totalScore: view.totalScore, chests: view.chests };
  }
  return {
    seenArtifactIds: save.seenArtifactIds.length,
    unseenSample: save.seenArtifactIds.includes("hoe") || save.seenArtifactIds.includes("tea-lift"),
    codexEntries: Object.keys(codex).length,
    codexByTopRarity: byRarity,
    collectedVariants: variantCount,
    chestClaimKeys: Object.keys(save.chestClaims).sort(),
    chests,
    coins: save.coins,
    fragments: save.fragments,
  };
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

// 1) 构造“旧账号”基础存档：完整场景/订单已完成且宝箱全未领；先进入场景大厅再走真实按钮流程。
await evaluate(`(() => {
  const api = ${API};
  const save = api.getSaveData();
  save.introSeen = true;
  save.pendingSettlement = null;
  save.coins = 12;
  save.fragments = 0;
  save.settings.reducedEffects = false;
  save.sceneProgress.currentSceneId = "lantern-street";
  save.sceneProgress.unlockedSceneIds = ["lantern-street"];
  api.loadSaveDataForAutomation(save);
  return true;
})()`);
await waitFor(API + ".getScreen() === 'Home'");
await delay(240);
await evaluate(`${API}.openSceneHub(); true`);
await waitFor(API + ".getScreen() === 'SceneHub'");
await delay(320);
// 真实点击设置按钮
await clickAt((await buttonPoint("设置")).css);
await waitFor(API + ".getScreen() === 'Settings'");
await delay(420);
await shot("01-settings-test-button.png");
// 真实点击“测试：解锁全部内容”
await clickAt((await buttonPoint("测试：解锁全部内容")).css);
await waitFor(API + ".getScreen() === 'SceneHub'");
await delay(420);
const saveAfterUnlock = await saveProbe();

// 2) 图鉴页：网格 + 各品级详情 + 未发现详情 + 套装页
await evaluate(`${VIEW}.command({ type: "SHOW_CODEX" }); true`);
await waitFor(API + ".getScreen() === 'Codex'");
await delay(520);
const codexProbe = await evaluate(`(() => {
  const view = ${VIEW};
  const entries = (view.codexEntries ?? []).map((e) => ({ id: e.id, name: e.name, seen: e.seen, collected: e.collected, highestRarity: e.highestRarity ?? null, rarityKeys: Object.keys(e.rarities ?? {}), clears: e.clears, fails: e.fails }));
  const sets = (view.codexSets ?? []).map((s) => ({ id: s.id, name: s.name ?? null, unlocked: s.unlocked, current: s.current, target: s.target }));
  const labels = [];
  const walk = (node) => {
    if (!node?.activeInHierarchy) return;
    const label = node.getComponent?.("cc.Label");
    if (label?.string) labels.push(label.string);
    (node.children ?? []).forEach(walk);
  };
  walk(cc.director.getScene());
  return { total: entries.length, seen: entries.filter((e) => e.seen).length, unseen: entries.filter((e) => !e.seen).map((e) => e.id), entries, sets, summaryLabels: labels.filter((t) => t.includes("已收集品级") || t.includes("未发现") || t.includes("套装奖励")) };
})()`);
await shot("02-codex-grid.png");
const detailShots = [
  ["normal", "manual-light-hook", "03-codex-detail-normal.png"],
  ["fine", "light-rack", "04-codex-detail-fine.png"],
  ["rare", "shade-holder", "05-codex-detail-rare.png"],
  ["epic", "carry-lantern-ring", "06-codex-detail-epic.png"],
  ["mythic", "plowshare", "07-codex-detail-mythic.png"],
  ["unseen", "hoe", "08-codex-detail-unseen.png"],
];
const details = [];
for (const [rarity, artifactId, file] of detailShots) {
  await evaluate(`(() => { const view = ${VIEW}; view.codexSelectedId = ${JSON.stringify(artifactId)}; view.renderCodex(); return true; })()`);
  await delay(280);
  const info = await evaluate(`(() => {
    const view = ${VIEW};
    const entry = (view.codexEntries ?? []).find((e) => e.id === ${JSON.stringify(artifactId)});
    const labels = [];
    const walk = (node) => {
      if (!node?.activeInHierarchy) return;
      const label = node.getComponent?.("cc.Label");
      if (label?.string) labels.push(label.string);
      (node.children ?? []).forEach(walk);
    };
    walk(cc.director.getScene());
    return { entry: entry ? { id: entry.id, name: entry.name, seen: entry.seen, collected: entry.collected, highestRarity: entry.highestRarity ?? null, rarityKeys: Object.keys(entry.rarities ?? {}), clears: entry.clears } : null, statusLabels: labels.filter((t) => t.includes("最高稀有度") || t.includes("尚未发现") || t.includes("已收集") || t.includes("已发现")) };
  })()`);
  details.push({ rarity, artifactId, file, ...info });
  await shot(file);
}
await evaluate(`(() => { const view = ${VIEW}; view.codexTab = "sets"; view.renderCodex(); return true; })()`);
await delay(360);
await shot("09-codex-sets.png");

// 3) 场景订单页：5 个场景宝箱状态
const scenes = ["lantern-street", "ancient-temple", "farmstead", "embroidery-workshop", "ferry-crossing"];
const chestScreens = [];
for (let i = 0; i < scenes.length; i++) {
  const sceneId = scenes[i];
  await evaluate(`${API}.openSceneOrders(${JSON.stringify(sceneId)}); true`);
  await waitFor(API + ".getScreen() === 'SceneOrders'");
  await delay(420);
  const probe = await evaluate(`(() => { const v = ${COMP}.sceneOrdersView(${JSON.stringify(sceneId)}); return { sceneId: ${JSON.stringify(sceneId)}, totalScore: v.totalScore, completedCount: v.completedCount, orders: v.orders.length, chests: v.chests }; })()`);
  const file = "10-chests-" + String(i + 1) + "-" + sceneId + ".png";
  await shot(file);
  chestScreens.push({ file, ...probe });
}

const result = {
  generatedAt: new Date().toISOString(),
  viewport: { cssWidth: 390, cssHeight: 844, deviceScaleFactor: 2 },
  shots,
  saveAfterUnlock,
  codexProbe,
  details,
  chestScreens,
  consoleErrors,
  exceptions,
};
await fs.writeFile(path.join(OUT, "probe.json"), JSON.stringify(result, null, 2) + "\n");
console.log(JSON.stringify({
  shots: Object.keys(shots).length,
  saveAfterUnlock: { seen: saveAfterUnlock.seenArtifactIds, codexEntries: saveAfterUnlock.codexEntries, byRarity: saveAfterUnlock.codexByTopRarity, variants: saveAfterUnlock.collectedVariants, claims: saveAfterUnlock.chestClaimKeys.length, chests: Object.fromEntries(Object.entries(saveAfterUnlock.chests).map(([k, v]) => [k, v.chests.map((c) => (c.claimed ? "open" : c.unlocked ? "closed" : "locked")).join("/")])) },
  codex: { total: codexProbe.total, seen: codexProbe.seen, unseen: codexProbe.unseen, sets: codexProbe.sets.map((s) => s.id + ":" + s.unlocked), summaryLabels: codexProbe.summaryLabels },
  details: details.map((d) => ({ rarity: d.rarity, id: d.artifactId, seen: d.entry?.seen, top: d.entry?.highestRarity, status: d.statusLabels })),
  consoleErrors: consoleErrors.length,
  exceptions: exceptions.length,
}, null, 2));
if (consoleErrors.length || exceptions.length) process.exitCode = 1;
ws.close();
