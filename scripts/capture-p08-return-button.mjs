import fs from "node:fs/promises";
import path from "node:path";

const ROOT = process.cwd();
const OUT = path.join(ROOT, "docs/validation/evidence/2026-12-15-p08-return-button");
await fs.mkdir(OUT, { recursive: true });

const version = await fetch("http://127.0.0.1:9222/json/version").then((r) => r.json());
const target = (await fetch("http://127.0.0.1:9222/json/list").then((r) => r.json())).find((t) => t.type === "page");
if (!target) throw new Error("no page");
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
    message.error ? entry.reject(new Error(JSON.stringify(message.error))) : entry.resolve(message.result);
    return;
  }
  if (message.method === "Runtime.consoleAPICalled" && message.params.type === "error") consoleErrors.push(message.params.args.map((a) => a.value ?? a.description ?? "").join(" "));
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
async function waitFor(expression) {
  const start = Date.now();
  while (Date.now() - start < 20000) {
    if (await evaluate(expression)) return;
    await delay(100);
  }
  throw new Error("timeout " + expression);
}

await send("Page.enable");
await send("Runtime.enable");
await send("Network.enable");
await send("Network.setCacheDisabled", { cacheDisabled: true });
await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
await send("Page.navigate", { url: "http://127.0.0.1:8765/index.html" });
await waitFor("typeof globalThis.__furnaceFireAutomation__ !== \"undefined\"");
await evaluate("localStorage.clear(); true");
await send("Page.reload", { ignoreCache: true });
await waitFor("typeof globalThis.__furnaceFireAutomation__ !== \"undefined\"");
await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, screenWidth: 390, screenHeight: 844, deviceScaleFactor: 2, mobile: true });
await delay(1600);
consoleErrors.length = 0;
exceptions.length = 0;
await evaluate("globalThis.__furnaceFireAutomation__.skipIntro(); true");
await delay(350);

const canvasRect = await evaluate("(() => { const c = document.querySelector(\"canvas\"); if (!c) return null; const r = c.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; })()");
if (!canvasRect) throw new Error("no canvas");
const scale = canvasRect.width / 720;
const w2s = (worldX, worldY) => ({ x: canvasRect.x + (worldX + 360) * scale, y: canvasRect.y + (canvasRect.height - 1280 * scale) / 2 + (640 - worldY) * scale });
async function tapWorld(worldX, worldY) {
  const p = w2s(worldX, worldY);
  await send("Input.dispatchMouseEvent", { type: "mousePressed", x: p.x, y: p.y, button: "left", clickCount: 1 });
  await delay(90);
  await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: p.x, y: p.y, button: "left", clickCount: 1 });
  await delay(480);
}
async function shot(file, clip) {
  const params = { format: "png", fromSurface: true, captureBeyondViewport: false };
  if (clip) params.clip = clip;
  const s = await send("Page.captureScreenshot", params);
  await fs.writeFile(file, Buffer.from(s.data, "base64"));
}
async function probeButtons() {
  return evaluate(`(() => {
    const buttons = [];
    const walk = (node) => {
      if (node.name === "PixelButton") {
        const labelNode = node.getChildByName("ButtonLabel");
        const label = labelNode?.getComponent("cc.Label")?.string ?? "";
        const transform = node.getComponent("cc.UITransform");
        const iconCount = node.children.filter((child) => child.name.startsWith("asset:") && (child.getComponent("cc.UITransform")?.contentSize.width ?? 999) <= 64 && (child.getComponent("cc.UITransform")?.contentSize.height ?? 999) <= 64).length;
        buttons.push({ label, x: node.position.x, y: node.position.y, width: transform?.contentSize.width ?? null, height: transform?.contentSize.height ?? null, iconCount, active: node.activeInHierarchy });
      }
      for (const child of node.children ?? []) walk(child);
    }
    walk(cc.director.getScene());
    return buttons;
  })()`);
}
async function enterToolSelect(toolIds) {
  await evaluate("(() => { const a = globalThis.__furnaceFireAutomation__; const save = a.getSaveData(); save.unlockedToolIds = " + JSON.stringify(toolIds) + "; a.loadSaveDataForAutomation(save); a.skipIntro(); return true; })()");
  await delay(350);
  await evaluate("globalThis.__furnaceFireAutomation__.openSceneOrders(\"lantern-street\"); true");
  await delay(500);
  await evaluate("globalThis.__furnaceFireAutomation__.selectSceneOrder(\"scene-lantern-street-1-light-hook\"); true");
  await delay(500);
  await evaluate("globalThis.__furnaceFireAutomation__.confirmOrder(); true");
  await delay(700);
  return evaluate("globalThis.__furnaceFireAutomation__.getScreen()");
}

// 空态：应只出现 开炉(主) 与 返回(同尺寸次)
const screenEmpty = await enterToolSelect([]);
await shot(path.join(OUT, "p08-return-empty-full.png"));
const emptyButtons = await probeButtons();
const tl = w2s(-310, -240);
const br = w2s(310, -480);
const x0 = Math.max(0, tl.x), y0 = Math.max(0, tl.y);
const x1 = Math.min(390, br.x), y1 = Math.min(844, br.y);
await shot(path.join(OUT, "p08-return-empty-buttons.png"), { x: x0, y: y0, width: x1 - x0, height: y1 - y0, scale: 2 });

// 点 返回 -> 应回到接单页；再点 开炉 -> 应进入战斗
await tapWorld(0, -418);
const afterBack = await evaluate("globalThis.__furnaceFireAutomation__.getScreen()");
await shot(path.join(OUT, "p08-return-after-tap.png"));
const screenEmpty2 = await enterToolSelect([]);
await tapWorld(0, -298);
const afterStart = await evaluate("globalThis.__furnaceFireAutomation__.getScreen()");

// 有炉具（4 件）回归：不应出现返回按钮
const screenFull = await enterToolSelect(["split-hammer", "gold-chisel", "official-mold", "bellows"]);
await shot(path.join(OUT, "p08-tools-full.png"));
const fullButtons = await probeButtons();

const primary = emptyButtons.find((button) => button.label === "开炉");
const back = emptyButtons.find((button) => button.label === "返回");
const sameSize = Boolean(primary && back && primary.width === back.width && primary.height === back.height && primary.width === 540 && primary.height === 96);
const noBackIcon = Boolean(back && back.iconCount === 0);
const onlyExpectedEmptyActions = emptyButtons.length === 2 && Boolean(primary && back);
const fullStateHasNoReturn = !fullButtons.some((button) => button.label === "返回");
const ok = screenEmpty === "ToolSelect" && afterBack === "SceneOrders" && afterStart === "Round" && exceptions.length === 0 && sameSize && noBackIcon && onlyExpectedEmptyActions && fullStateHasNoReturn;
const evidence = {
  runtimeContext: { projectPath: path.join(ROOT, "game/build/web-mobile"), projectType: "web-mobile", browser: version.Browser, viewport: { width: 390, height: 844, deviceScaleFactor: 2 } },
  coordinates: { canvasRect, scale, returnButtonWorld: [0, -418], primaryWorld: [0, -298] },
  screens: { empty: screenEmpty, afterTapReturn: afterBack, emptyBeforeStart: screenEmpty2, afterTapStart: afterStart, full: screenFull },
  buttons: { empty: emptyButtons, full: fullButtons },
  checks: { sameSize, noBackIcon, onlyExpectedEmptyActions, fullStateHasNoReturn },
  consoleErrors,
  exceptions,
  ok,
};
await fs.writeFile(path.join(OUT, "p08-return-button-evidence.json"), JSON.stringify(evidence, null, 2));
console.log(JSON.stringify({ ok, screens: evidence.screens, consoleErrors: consoleErrors.length, exceptions: exceptions.length }, null, 2));
ws.close();
