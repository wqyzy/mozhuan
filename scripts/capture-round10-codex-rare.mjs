// 2026-12-17 第十轮取证：图鉴稀有/史诗/神话小订单整块渐变背景与流动光效。
// 前置：静态服务指向 game/build/web-mobile（默认 8799），Chrome 已开 CDP（默认 9254）。
import fs from "node:fs/promises";
import path from "node:path";

const ROOT = process.cwd();
const OUT = path.join(ROOT, "docs/validation/evidence/2026-12-17-round10-codex-rare");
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
const ARTIFACTS = [
  "manual-light-hook", "light-rack", "shade-holder", "carry-lantern-ring", "carousel-lamp-rack",
  "bell-clapper", "qing-striker", "incense-burner", "buddhist-lamp-stand", "small-bronze-bell",
  "hoe", "sickle", "rake", "sluice-hook", "plowshare",
  "thread-scissors", "flower-scissors", "hand-mirror", "hairpin-ring", "double-happiness-mirror",
  "tea-lift", "kettle-hook", "cable-ring", "anchor-chain", "anchor-hook",
];
const RARITIES = [
  "mythic", "epic", "rare", "normal", "rare",
  "epic", "fine", "rare", "normal", "mythic",
  "rare", "fine", "rare", "epic", "normal",
  "epic", "fine", "rare", "normal", "mythic",
  "rare", "fine", "epic", "normal", "normal",
];
const CODEX = Object.fromEntries(ARTIFACTS.map((artifactId, index) => {
  const rarity = RARITIES[index];
  return [artifactId, { clears: 1, fails: 0, highestRarity: rarity, rarities: { [rarity]: { clears: 1, fails: 0 } } }];
}));

await send("Page.enable");
await send("Runtime.enable");
await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, screenWidth: 390, screenHeight: 844, deviceScaleFactor: 2, mobile: true });
await send("Page.navigate", { url: PREVIEW_URL });
await waitFor("typeof " + API + " !== 'undefined'", 60000);
await waitFor(API + ".getScreen() === 'Intro'", 60000);
await delay(300);
consoleErrors.length = 0;
exceptions.length = 0;

await evaluate(`(() => {
  const api = ${API};
  const save = api.getSaveData();
  save.introSeen = true;
  save.pendingSettlement = null;
  save.coins = 100;
  save.unlockedSetIds = ["shangyuan-lamps"];
  save.sceneProgress.unlockedSceneIds = ["lantern-street","ancient-temple","farmstead","embroidery-workshop","ferry-crossing"];
  save.sceneProgress.orders = {};
  save.sceneProgress.orderRarities = {};
  save.codex = ${JSON.stringify(CODEX)};
  save.seenArtifactIds = Object.keys(save.codex);
  api.loadSaveDataForAutomation(save);
  return true;
})()`);
await waitFor(API + ".getScreen() === 'Home'");
await delay(300);
await evaluate(API + ".showCodex(); true");
await waitFor(API + ".getScreen() === 'Codex'");
await delay(900);
await shot("01-codex-rare-grid.png");
const probeA = await evaluate(`(() => {
  const view = ${VIEW};
  return {
    screen: ${API}.getScreen(),
    effects: view?.codexGlowEffects?.length ?? null,
    kinds: (view?.codexGlowEffects ?? []).reduce((acc, effect) => { acc[effect.kind] = (acc[effect.kind] ?? 0) + 1; return acc; }, {}),
  };
})()`);
await delay(1300);
await shot("02-codex-rare-grid-second-frame.png");

// 选中一张普通卡片，确认选中态与稀有卡片渐变并存；再选中一张史诗卡片看选中金条。
await evaluate(`(() => { const view = ${VIEW}; view.codexSelectedId = "carry-lantern-ring"; view.renderCodex(); return true; })()`);
await delay(500);
await shot("03-codex-selected-normal-with-rare-grid.png");
await evaluate(`(() => { const view = ${VIEW}; view.codexSelectedId = "bell-clapper"; view.renderCodex(); return true; })()`);
await delay(500);
await shot("04-codex-selected-epic.png");

const result = { probeA, consoleErrors, exceptions, shots };
await fs.writeFile(path.join(OUT, "probe.json"), JSON.stringify(result, null, 2));
console.log(JSON.stringify(result, null, 2));
ws.close();
