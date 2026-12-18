// Capture the opening slides from the sandbox build with this session's own browser (port 9333) and server (port 8766).
// Usage: node capture-p01.mjs <output-folder>
import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";

const OUT = process.argv[2];
if (!OUT) throw new Error("usage: node capture-p01.mjs <output-folder>");
await fs.mkdir(OUT, { recursive: true });
const PORT = 9333;
const URL = "http://127.0.0.1:8766/index.html";
const version = await fetch(`http://127.0.0.1:${PORT}/json/version`).then(r => r.json());
const target = (await fetch(`http://127.0.0.1:${PORT}/json/list`).then(r => r.json())).find(t => t.type === "page");
if (!target) throw new Error("No page target");
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve, reject) => { ws.addEventListener("open", resolve, { once: true }); ws.addEventListener("error", reject, { once: true }); });
let id = 0; const pending = new Map(); const consoleErrors = []; const exceptions = [];
ws.addEventListener("message", event => {
  const m = JSON.parse(event.data);
  if (m.id) { const p = pending.get(m.id); if (!p) return; pending.delete(m.id); m.error ? p.reject(new Error(JSON.stringify(m.error))) : p.resolve(m.result); return; }
  if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error") consoleErrors.push(m.params.args.map(a => a.value ?? a.description ?? "").join(" "));
  if (m.method === "Runtime.exceptionThrown") exceptions.push(m.params.exceptionDetails?.exception?.description ?? JSON.stringify(m.params.exceptionDetails).slice(0, 400));
});
function send(method, params = {}) { const n = ++id; return new Promise((resolve, reject) => { pending.set(n, { resolve, reject }); ws.send(JSON.stringify({ id: n, method, params })); }); }
async function evaluate(expression) { const r = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails)); return r.result.value; }
const delay = ms => new Promise(r => setTimeout(r, ms));
async function waitFor(expression, timeout = 30000) { const start = Date.now(); while (Date.now() - start < timeout) { if (await evaluate(expression)) return; await delay(100); } throw new Error("timeout " + expression); }
async function press(text) {
  return evaluate(`(() => { const root=cc.director.getScene().children[0].children[1].children[3]; const label=n=>n.components.find(c=>c.constructor.name==='Label')?.string??n.getChildByName('ButtonLabel')?.components.find(c=>c.constructor.name==='Label')?.string; const b=root.children.find(n=>n.name==='PixelButton'&&label(n)===${JSON.stringify(text)}); if(!b) throw new Error('button not found: ' + ${JSON.stringify(text)}); b.emit('touch-start',{pointerId:42}); b.emit('touch-end',{pointerId:42}); return true; })()`);
}
async function probe() {
  return evaluate(`(() => { const a=globalThis.__furnaceFireAutomation__; const root=cc.director.getScene().children[0].children[1].children[3]; const label=n=>n.components.find(c=>c.constructor.name==='Label')?.string; const flame=root.children.find(n=>n.name==='FlameTitle'); return { screen:a?.getScreen?.(), introText:root.children.map(label).filter(Boolean), flameTitle: flame ? { children: flame.children.length, labels: flame.children.filter(n=>n.components.some(c=>c.constructor.name==='Label')).length } : null, titleNode: (()=>{ const t=flame?.children.find(n=>n.components.some(c=>c.constructor.name==='Label')); if(!t) return null; const ui=t.getComponent('cc.UITransform'); return { x:t.position.x, y:t.position.y, w:ui?.contentSize.width, h:ui?.contentSize.height }; })() }; })()`);
}
const shots = [];
async function shot(name) {
  const state = await probe();
  const r = await send("Page.captureScreenshot", { format: "png", fromSurface: true, captureBeyondViewport: false });
  const file = path.join(OUT, name + ".png");
  const bytes = Buffer.from(r.data, "base64");
  await fs.writeFile(file, bytes);
  shots.push({ name, state, file: path.basename(file), sha256: crypto.createHash("sha256").update(bytes).digest("hex") });
}

await send("Page.enable"); await send("Runtime.enable"); await send("Network.enable"); await send("Network.setCacheDisabled", { cacheDisabled: true });
await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
await send("Page.navigate", { url: URL });
await waitFor("typeof globalThis.__furnaceFireAutomation__ !== 'undefined'");
await evaluate("localStorage.clear(); true");
await send("Page.reload", { ignoreCache: true });
await waitFor("typeof globalThis.__furnaceFireAutomation__ !== 'undefined'");
await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, screenWidth: 390, screenHeight: 844, deviceScaleFactor: 2, mobile: true });
await delay(600);
await waitFor("globalThis.__furnaceFireAutomation__.getScreen() === 'Intro'", 40000);
await delay(900);
consoleErrors.length = 0; exceptions.length = 0;
const viewport = await evaluate("({innerWidth,innerHeight,devicePixelRatio})");
await shot("p01-slide-1-a");
await delay(600); await shot("p01-slide-1-b");
if (process.argv[3] === "quick") {
  const quick = { browser: version.Browser, viewport, url: URL, capturedAt: new Date().toISOString(), shots, consoleErrors, exceptions };
  await fs.writeFile(path.join(OUT, "capture-evidence.json"), JSON.stringify(quick, null, 2));
  console.log(JSON.stringify({ ok: exceptions.length === 0, shots: shots.map(s => s.name), flame: shots[0].state.flameTitle, consoleErrors: consoleErrors.length, exceptions }, null, 1));
  ws.close();
  process.exit(0);
}
await delay(600); await shot("p01-slide-1-c");
await press("点击继续"); await delay(250); await shot("p01-slide-2-early");
await delay(1100); await shot("p01-slide-2");
await press("点击继续"); await delay(250); await shot("p01-slide-3-early");
await delay(1100); await shot("p01-slide-3");
await evaluate("globalThis.__furnaceFireAutomation__.skipIntro(); true"); await delay(1400); await shot("p02-home");
await evaluate("globalThis.__furnaceFireAutomation__.enterShop(); true"); await delay(1400); await shot("p03-shop");

const evidence = { browser: version.Browser, viewport, url: URL, capturedAt: new Date().toISOString(), shots, consoleErrors, exceptions };
await fs.writeFile(path.join(OUT, "capture-evidence.json"), JSON.stringify(evidence, null, 2));
console.log(JSON.stringify({ ok: exceptions.length === 0, viewport, shots: shots.map(s => ({ name: s.name, screen: s.state.screen, intro: s.state.introText, flame: s.state.flameTitle, title: s.state.titleNode })), consoleErrors: consoleErrors.length, exceptions }, null, 1));
ws.close();
