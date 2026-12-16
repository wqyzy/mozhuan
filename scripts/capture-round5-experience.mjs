// 2026-12-17 第五轮体验修改取证：
// 订单品级刷新、低品级球速/砖块缩放、挡板接球宽容区、挡板拖动 1.2x 灵敏度、图鉴稀有/史诗/神话光晕流光。
// 前置：静态服务指向 game/build/web-mobile（默认 8799），Chrome 已开 CDP（默认 9254）。
import fs from "node:fs/promises";
import path from "node:path";

const ROOT = process.cwd();
const OUT = path.join(ROOT, "docs/validation/evidence/2026-12-17-round5-experience");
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
  shots[name.replace(/\.png$/, "")] = path.relative(ROOT, file);
}
const records = [];
function note(name, value) { records.push({ name, value }); }
const API = "globalThis.__furnaceFireAutomation__";
const FIRST_ORDER = "scene-lantern-street-1-light-hook";

async function setupSave(overrides = {}) {
  await evaluate(`(() => {
    const api = ${API};
    const save = api.getSaveData();
    save.introSeen = true;
    save.pendingSettlement = null;
    save.coins = 500;
    save.fragments = 0;
    save.unlockedToolIds = ["gold-chisel","bronze-mirror","bellows","charcoal-tongs","split-hammer","fire-hood","long-lamp","core-pick"];
    save.unlockedSetIds = [];
    save.bonds = [];
    save.selectedSkin = "default";
    save.settings.reducedEffects = false;
    save.itemEffectsEnabled = true;
    save.inventory = {};
    save.equipment = { ballItemId: null, paddleItemId: null };
    save.sceneProgress.currentSceneId = "lantern-street";
    save.sceneProgress.unlockedSceneIds = ["lantern-street","ancient-temple","farmstead","embroidery-workshop","ferry-crossing"];
    save.sceneProgress.completedOrderIds = [];
    save.sceneProgress.completed = false;
    save.sceneProgress.orders = {};
    save.sceneProgress.orderRarities = ${JSON.stringify(overrides.orderRarities ?? {})};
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
    const view = cc.director.getScene()?.children?.[0]?.components?.find((c) => c.saveData)?.grayboxView;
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

// 1. 订单品级刷新：同一张订单连续换品，验证每次品级必变且五种品级都能刷出
await setupSave();
await evaluate(API + '.openSceneOrders("lantern-street"); true');
await waitFor(API + ".getScreen() === 'SceneOrders'");
await delay(500);
await shot("01-scene-orders.png");
await evaluate(API + '.selectSceneOrder("' + FIRST_ORDER + '"); true');
await waitFor(API + ".getScreen() === 'OrderIntro'");
await delay(500);
const orderProbe = () => evaluate(`(() => {
  const comp = cc.director.getScene()?.children?.[0]?.components?.find((c) => c.saveData);
  const order = comp?.currentOrder;
  const saved = ${API}.getSaveData();
  return order ? {
    rarity: order.rarity,
    brickCount: order.brickCount,
    coreMaxHp: order.coreMaxHp,
    basePrice: order.basePrice,
    stored: saved.sceneProgress.orderRarities[order.id] ?? null,
  } : null;
})()`);
note("orderIntroInitial", await orderProbe());
note("orderIntroTexts", (await viewTexts()).filter((text) => text.includes("订单") || text.includes("炉钱") || text.includes("刷新")));
await shot("02-order-intro-reroll.png");
const sequence = [await orderProbe()];
let mythicShot = false;
for (let attempt = 0; attempt < 48; attempt++) {
  await tapButton("刷新品级");
  const probe = await orderProbe();
  sequence.push(probe);
  if (probe.rarity === "mythic" && !mythicShot) {
    mythicShot = true;
    await shot("03-order-intro-mythic-variant.png");
  }
  if (new Set(sequence.map((entry) => entry.rarity)).size === 5) break;
}
const distinct = [...new Set(sequence.map((entry) => entry.rarity))];
note("orderRerollSequence", sequence);
note("orderRerollSummary", {
  taps: sequence.length - 1,
  distinct,
  alwaysChanged: sequence.every((entry, index) => index === 0 || entry.rarity !== sequence[index - 1].rarity),
  brickByRarity: Object.fromEntries(sequence.map((entry) => [entry.rarity, entry.brickCount])),
  priceByRarity: Object.fromEntries(sequence.map((entry) => [entry.rarity, entry.basePrice])),
});

// 2. 不同品级实跑：球速、砖块数、核心目标
const battleProbe = () => evaluate(`(() => {
  const comp = cc.director.getScene()?.children?.[0]?.components?.find((c) => c.saveData);
  const sim = comp?.simulation;
  if (!sim) return null;
  sim.drainEvents();
  sim.handleCommand({ type: "LAUNCH_BALL" });
  comp.processEvents();
  let ball = sim.balls.find((item) => item.active);
  if (!ball) { sim.stepFixed(); ball = sim.balls.find((item) => item.active); }
  const snap = sim.snapshot;
  return {
    rarity: snap.rarity,
    orderBrickCount: comp.currentOrder?.brickCount ?? null,
    bricksTotal: snap.bricksTotal,
    coreMaxHp: snap.coreMaxHp,
    ballSpeed: ball ? Math.round(Math.hypot(ball.vx, ball.vy)) : null,
  };
})()`);
const rarityBattle = [];
for (const rarity of ["normal", "mythic"]) {
  await setupSave({ orderRarities: { [FIRST_ORDER]: rarity } });
  await evaluate(API + '.openSceneOrders("lantern-street"); true');
  await waitFor(API + ".getScreen() === 'SceneOrders'");
  await delay(350);
  await evaluate(API + '.selectSceneOrder("' + FIRST_ORDER + '"); true');
  await waitFor(API + ".getScreen() === 'OrderIntro'");
  await delay(300);
  await evaluate(API + ".confirmOrder(); true");
  await waitFor(API + ".getScreen() === 'ToolSelect'");
  await delay(250);
  await evaluate(API + ".confirmTool(); true");
  await waitFor(API + ".getScreen() === 'Round'");
  await delay(300);
  rarityBattle.push(await battleProbe());
}
note("rarityBattleProbe", rarityBattle);

// 3. 挡板接球宽容区实跑：球心在可见杆体右侧 16px 仍能接住（旧判定会漏）
await setupSave();
await evaluate(API + '.startOrder("' + FIRST_ORDER + '", null); true');
await waitFor(API + ".getScreen() === 'Round'");
await delay(300);
await evaluate(API + ".simulate(2.7, false, false, true); true");
await delay(150);
note("paddleMarginProbe", await evaluate(`(() => {
  const comp = cc.director.getScene()?.children?.[0]?.components?.find((c) => c.saveData);
  const sim = comp?.simulation;
  if (!sim) return null;
  for (const brick of sim.bricks) brick.alive = false;
  let ball = sim.balls.find((item) => item.active);
  if (!ball) { sim.handleCommand({ type: "LAUNCH_BALL" }); comp.processEvents(); ball = sim.balls.find((item) => item.active); }
  const state = sim.getRenderState();
  const visualHalf = state.paddleWidth / 2;
  const tryCatch = (offset) => {
    ball.active = true;
    ball.x = state.paddleX + visualHalf + offset;
    ball.y = -440;
    ball.prevX = ball.x;
    ball.prevY = -440;
    ball.vx = 0;
    ball.vy = -520;
    sim.drainEvents();
    sim.stepFixed();
    return sim.drainEvents().some((event) => event.type === "PADDLE_HIT");
  };
  return { visualWidth: state.paddleWidth, catchAtPlus16: tryCatch(16), catchAtPlus30: tryCatch(30) };
})()`));
await shot("04-battle-margin-probe.png");

// 4. 图鉴稀有度光效：普通/精良无特效；稀有蓝、史诗紫、神话金（格子 + 详情 + 品级槽）
const codex = {
  "manual-light-hook": { clears: 1, fails: 0, rarities: { rare: { clears: 1, fails: 0 } }, highestRarity: "rare" },
  "light-rack": { clears: 1, fails: 0, rarities: { epic: { clears: 1, fails: 0 } }, highestRarity: "epic" },
  "shade-holder": { clears: 1, fails: 0, rarities: { mythic: { clears: 1, fails: 0 } }, highestRarity: "mythic" },
  "carry-lantern-ring": { clears: 2, fails: 0, rarities: { normal: { clears: 1, fails: 0 }, fine: { clears: 1, fails: 0 } }, highestRarity: "fine" },
};
await setupSave({ codex });
await evaluate(API + ".showCodex(); true");
await waitFor(API + ".getScreen() === 'Codex'");
await delay(700);
const glowProbe = () => evaluate(`(() => {
  const view = cc.director.getScene()?.children?.[0]?.components?.find((c) => c.saveData)?.grayboxView;
  return {
    selectedId: view?.codexSelectedId ?? null,
    effects: (view?.codexGlowEffects ?? []).map((effect) => ({ rarity: effect.rarity, kind: effect.kind })),
  };
})()`);
note("codexGridGlows", await glowProbe());
await shot("05-codex-grid-glows.png");
const codexShots = [
  ["manual-light-hook", "06-codex-rare-blue.png"],
  ["light-rack", "07-codex-epic-purple.png"],
  ["shade-holder", "08-codex-mythic-gold.png"],
  ["carry-lantern-ring", "09-codex-normal-fine-plain.png"],
];
const codexRecords = [];
for (const [artifactId, file] of codexShots) {
  await evaluate(`(() => {
    const view = cc.director.getScene()?.children?.[0]?.components?.find((c) => c.saveData)?.grayboxView;
    view.codexSelectedId = ${JSON.stringify(artifactId)};
    view.renderCodex();
    return true;
  })()`);
  await delay(550);
  codexRecords.push({ artifactId, ...(await glowProbe()) });
  await shot(file);
}
note("codexDetailGlows", codexRecords);

const final = { generatedAt: new Date().toISOString(), viewport: { cssWidth: 390, cssHeight: 844, devicePixelRatio: 2 }, shots, records, consoleErrors, exceptions };
await fs.writeFile(path.join(OUT, "runtime-evidence.json"), JSON.stringify(final, null, 2) + "\n");
console.log(JSON.stringify({ shots: Object.keys(shots).length, records, consoleErrors: consoleErrors.length, exceptions: exceptions.length }, null, 2));
if (consoleErrors.length || exceptions.length) process.exitCode = 1;
ws.close();
