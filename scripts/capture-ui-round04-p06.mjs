import fs from "node:fs/promises";
import path from "node:path";
const ROOT = process.cwd();
const mode = process.argv[2] ?? "before";
const variant = process.argv[3] ?? "fresh";
if (!["before", "after"].includes(mode)) throw new Error("bad mode");
if (!["fresh", "equipped"].includes(variant)) throw new Error("bad variant");
const OUT = path.join(ROOT, "docs/validation/evidence/2026-12-13-ui-page-round-04/pages");
await fs.mkdir(OUT, { recursive: true });
const version = await fetch("http://127.0.0.1:9222/json/version").then((r) => r.json());
const target = (await fetch("http://127.0.0.1:9222/json/list").then((r) => r.json())).find((t) => t.type === "page");
if (!target) throw new Error("no page");
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((r, j) => { ws.addEventListener("open", r, { once: true }); ws.addEventListener("error", j, { once: true }); });
let id = 0;
const pending = new Map();
const consoleErrors = [];
const exceptions = [];
ws.addEventListener("message", (event) => {
  const m = JSON.parse(event.data);
  if (m.id) { const p = pending.get(m.id); if (!p) return; pending.delete(m.id); m.error ? p.reject(new Error(JSON.stringify(m.error))) : p.resolve(m.result); return; }
  if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error") consoleErrors.push(m.params.args.map((a) => a.value ?? a.description ?? "").join(" "));
  if (m.method === "Runtime.exceptionThrown") exceptions.push(m.params.exceptionDetails);
});
function send(method, params = {}) { const n = ++id; return new Promise((resolve, reject) => { pending.set(n, { resolve, reject }); ws.send(JSON.stringify({ id: n, method, params })); }); }
async function evaluate(expression) { const r = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails)); return r.result.value; }
const delay = (ms) => new Promise((r) => setTimeout(r, ms));
async function waitFor(expression) { const start = Date.now(); while (Date.now() - start < 20000) { if (await evaluate(expression)) return; await delay(100); } throw new Error("timeout " + expression); }
await send("Page.enable"); await send("Runtime.enable"); await send("Network.enable"); await send("Network.setCacheDisabled", { cacheDisabled: true });
await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
await send("Page.navigate", { url: "http://127.0.0.1:8765/index.html" });
await waitFor("typeof globalThis.__furnaceFireAutomation__ !== 'undefined'");
await evaluate("localStorage.clear(); true");
await send("Page.reload", { ignoreCache: true });
await waitFor("typeof globalThis.__furnaceFireAutomation__ !== 'undefined'");
await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, screenWidth: 390, screenHeight: 844, deviceScaleFactor: 2, mobile: true });
await delay(1600);
consoleErrors.length = 0;
exceptions.length = 0;
await evaluate("globalThis.__furnaceFireAutomation__.skipIntro(); true");
await delay(350);
if (variant === "equipped") {
  const loaded = await evaluate(`(() => {
    const api = globalThis.__furnaceFireAutomation__;
    const save = api.getSaveData();
    save.fragments = 40;
    api.loadSaveDataForAutomation(save);
    api.skipIntro();
    return true;
  })()`);
  if (!loaded) throw new Error("equipped save load failed");
  await delay(350);
}
await evaluate("globalThis.__furnaceFireAutomation__.openSceneInventory('lantern-street'); true");
await delay(800);
if (variant === "equipped") {
  const steps = await evaluate(`(() => {
    const api = globalThis.__furnaceFireAutomation__;
    const results = {
      exchangeBall: api.exchangeChestItem('ball-clean-stone'),
    };
    results.equipBall = api.equipChestItem('ball-clean-stone');
    results.exchangePaddle = api.exchangeChestItem('paddle-old-wood');
    results.equipPaddle = api.equipChestItem('paddle-old-wood');
    const save = api.getSaveData();
    results.fragmentsAfter = save.fragments;
    results.screen = api.getScreen();
    return results;
  })()`);
  if (!steps.exchangeBall || !steps.equipBall || !steps.exchangePaddle || !steps.equipPaddle) throw new Error("equipped setup failed: " + JSON.stringify(steps));
  await delay(500);
}
const state = await evaluate("(() => { const a = globalThis.__furnaceFireAutomation__; const s = a.getSaveData(); return { screen: a.getScreen(), fragments: s.fragments, ball: s.equipment.ballItemId, paddle: s.equipment.paddleItemId, itemEffectsEnabled: s.itemEffectsEnabled, inventory: Object.keys(s.inventory).filter((k) => (s.inventory[k].count ?? 0) > 0) }; })()");
const shot = await send("Page.captureScreenshot", { format: "png", fromSurface: true, captureBeyondViewport: false });
const suffix = variant === "fresh" ? mode : mode + "-" + variant;
const file = path.join(OUT, `p06-${suffix}.png`);
await fs.writeFile(file, Buffer.from(shot.data, "base64"));
await fs.writeFile(path.join(OUT, `p06-${suffix}-evidence.json`), JSON.stringify({ runtimeContext: { projectPath: path.join(ROOT, "game/build/web-mobile"), projectType: "web-mobile", browser: version.Browser, viewport: { width: 390, height: 844, deviceScaleFactor: 2 } }, mode, variant, state, image: path.relative(ROOT, file), consoleErrors, exceptions }, null, 2));
console.log(JSON.stringify({ ok: exceptions.length === 0, mode, variant, state, consoleErrors: consoleErrors.length, exceptions: exceptions.length, out: path.relative(ROOT, file) }, null, 2));
ws.close();
