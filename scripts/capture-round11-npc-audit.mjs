// 2026-12-17 第十一轮取证：订单 NPC 头像与委托文案一致性（灯架/提灯环/绣坊/茶棚）。
// 前置：静态服务指向 game/build/web-mobile（默认 8799），Chrome 已开 CDP（默认 9254）。
import fs from "node:fs/promises";
import path from "node:path";

const ROOT = process.cwd();
const OUT = path.join(ROOT, "docs/validation/evidence/2026-12-17-round11-npc-audit");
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
async function shot(name) {
  const result = await send("Page.captureScreenshot", { format: "png", fromSurface: true, captureBeyondViewport: false });
  await fs.writeFile(path.join(OUT, name), Buffer.from(result.data, "base64"));
}
const API = "globalThis.__furnaceFireAutomation__";
const COMP = `cc.director.getScene()?.children?.[0]?.components?.find((c) => c.saveData)`;
const ALL_SCENES = ["lantern-street", "ancient-temple", "farmstead", "embroidery-workshop", "ferry-crossing"];
const ALL_ORDERS = [
  "scene-lantern-street-1-light-hook", "scene-lantern-street-2-light-rack", "scene-lantern-street-3-shade-holder", "scene-lantern-street-4-carry-lantern-ring", "scene-lantern-street-5-carousel-lamp-rack",
  "scene-ancient-temple-1-bell-clapper", "scene-ancient-temple-2-qing-striker", "scene-ancient-temple-3-incense-burner", "scene-ancient-temple-4-buddhist-lamp-stand", "scene-ancient-temple-5-small-bronze-bell",
  "scene-farmstead-1-hoe", "scene-farmstead-2-sickle", "scene-farmstead-3-rake", "scene-farmstead-4-sluice-hook", "scene-farmstead-5-plowshare",
  "scene-embroidery-workshop-1-thread-scissors", "scene-embroidery-workshop-2-flower-scissors", "scene-embroidery-workshop-3-hand-mirror", "scene-embroidery-workshop-4-hairpin-ring", "scene-embroidery-workshop-5-double-happiness-mirror",
  "scene-ferry-crossing-1-tea-lift", "scene-ferry-crossing-2-kettle-hook", "scene-ferry-crossing-3-cable-ring", "scene-ferry-crossing-4-anchor-chain", "scene-ferry-crossing-5-anchor-hook",
];
const SHOTS = [
  ["lantern-street", "scene-lantern-street-2-light-rack", "01-light-rack-alu.png"],
  ["lantern-street", "scene-lantern-street-4-carry-lantern-ring", "02-carry-lantern-ring-lao-kan.png"],
  ["embroidery-workshop", "scene-embroidery-workshop-1-thread-scissors", "03-thread-scissors-zhishi.png"],
  ["embroidery-workshop", "scene-embroidery-workshop-3-hand-mirror", "04-hand-mirror-su-er.png"],
  ["ferry-crossing", "scene-ferry-crossing-1-tea-lift", "05-tea-lift-liu-xianzi.png"],
  ["ferry-crossing", "scene-ferry-crossing-2-kettle-hook", "06-kettle-hook-liu-xianzi.png"],
];

await send("Page.enable");
await send("Runtime.enable");
await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, screenWidth: 390, screenHeight: 844, deviceScaleFactor: 2, mobile: true });
await send("Page.navigate", { url: PREVIEW_URL });
await waitFor("typeof " + API + " !== 'undefined'", 60000);
await waitFor(API + ".getScreen() === 'Intro'", 60000);
await delay(300);
consoleErrors.length = 0;
exceptions.length = 0;

const probes = [];
for (const [sceneId, orderId, file] of SHOTS) {
  await evaluate(`(() => {
    const api = ${API};
    const save = api.getSaveData();
    save.introSeen = true;
    save.pendingSettlement = null;
    save.sceneProgress.unlockedSceneIds = ${JSON.stringify(ALL_SCENES)};
    save.sceneProgress.completedOrderIds = ${JSON.stringify(ALL_ORDERS)};
    save.sceneProgress.currentSceneId = ${JSON.stringify(sceneId)};
    save.sceneProgress.orders = {};
    save.sceneProgress.orderRarities = {};
    api.loadSaveDataForAutomation(save);
    return true;
  })()`);
  await waitFor(API + ".getScreen() === 'Home'");
  await delay(200);
  await evaluate(`${API}.openSceneOrders(${JSON.stringify(sceneId)}); true`);
  await waitFor(API + ".getScreen() === 'SceneOrders'");
  await evaluate(`${API}.selectSceneOrder(${JSON.stringify(orderId)}); true`);
  await waitFor(API + ".getScreen() === 'OrderIntro'");
  await delay(350);
  await shot(file);
  probes.push(await evaluate(`(() => {
    const comp = ${COMP};
    const order = comp?.currentOrder;
    return {
      id: order?.id ?? null,
      customerId: order?.customerId ?? null,
      requestText: order?.requestText ?? null,
      deliveryText: order?.deliveryText ?? null,
      customerAsset: order?.customerId ?? null,
    };
  })()`));
}

const result = { probes, consoleErrors, exceptions };
await fs.writeFile(path.join(OUT, "probe.json"), JSON.stringify(result, null, 2));
console.log(JSON.stringify(result, null, 2));
ws.close();
