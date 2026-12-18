import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";

const ROOT = process.cwd();
const mode = process.argv[2] ?? "before";
if (!["before", "after"].includes(mode)) throw new Error("mode must be before or after");
const OUT = path.join(ROOT, "docs/validation/evidence/2026-12-13-ui-page-round-04/pages");
await fs.mkdir(OUT, { recursive: true });
const version = await fetch("http://127.0.0.1:9222/json/version").then(r => r.json());
const target = (await fetch("http://127.0.0.1:9222/json/list").then(r => r.json())).find(t => t.type === "page");
if (!target) throw new Error("No page target");
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve, reject) => { ws.addEventListener("open", resolve, {once:true}); ws.addEventListener("error", reject, {once:true}); });
let id = 0; const pending = new Map(); const consoleErrors = []; const exceptions = [];
ws.addEventListener("message", event => {
  const m = JSON.parse(event.data);
  if (m.id) { const p = pending.get(m.id); if (!p) return; pending.delete(m.id); m.error ? p.reject(new Error(JSON.stringify(m.error))) : p.resolve(m.result); return; }
  if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error") consoleErrors.push(m.params.args.map(a => a.value ?? a.description ?? "").join(" "));
  if (m.method === "Runtime.exceptionThrown") exceptions.push(m.params.exceptionDetails);
});
function send(method, params = {}) { const n = ++id; return new Promise((resolve,reject) => { pending.set(n,{resolve,reject}); ws.send(JSON.stringify({id:n,method,params})); }); }
async function evaluate(expression) { const r = await send("Runtime.evaluate", {expression,returnByValue:true,awaitPromise:true}); if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails)); return r.result.value; }
const delay = ms => new Promise(r => setTimeout(r, ms));
async function waitFor(expression, timeout=20000) { const start=Date.now(); while(Date.now()-start<timeout) { if(await evaluate(expression)) return; await delay(100); } throw new Error("timeout "+expression); }
async function advanceIntro() { await evaluate("(() => { const root=cc.director.getScene().children[0].children[1].children[3]; const label=n=>n.components.find(c=>c.constructor.name==='Label')?.string??n.getChildByName('ButtonLabel')?.components.find(c=>c.constructor.name==='Label')?.string; const b=root.children.find(n=>n.name==='PixelButton'&&label(n)==='点击继续'); if(!b) throw new Error('continue button not found'); b.emit('touch-start',{pointerId:42}); b.emit('touch-end',{pointerId:42}); return true; })()"); }
async function shot(name) { const r=await send("Page.captureScreenshot",{format:"png",fromSurface:true,captureBeyondViewport:false}); const file=path.join(OUT,name); await fs.writeFile(file,Buffer.from(r.data,"base64")); return file; }
async function probe() { return evaluate(`(() => { const a=globalThis.__furnaceFireAutomation__; const s=a?.getState?.(); const root=cc.director.getScene().children[0].children[1].children[3]; const label=n=>n.components.find(c=>c.constructor.name==='Label')?.string??n.getChildByName('ButtonLabel')?.components.find(c=>c.constructor.name==='Label')?.string; return {screen:a?.getScreen?.(),state:s?{state:s.state,coreHp:s.coreHp,coreMaxHp:s.coreMaxHp}:null,save:a?.getSaveData?.()?{coins:a.getSaveData().coins,fragments:a.getSaveData().fragments,introSeen:a.getSaveData().introSeen,tutorialHintsSeen:a.getSaveData().tutorialHintsSeen}:null,introLabels:root.children.map(label).filter(Boolean)}; })()`); }
await send("Page.enable"); await send("Runtime.enable"); await send("Network.enable"); await send("Network.setCacheDisabled",{cacheDisabled:true});
await send("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:2,mobile:true});
await send("Page.navigate",{url:"http://127.0.0.1:8765/index.html"});
await waitFor("typeof globalThis.__furnaceFireAutomation__ !== 'undefined'");
await evaluate("localStorage.clear(); true"); await send("Page.reload",{ignoreCache:true}); await waitFor("typeof globalThis.__furnaceFireAutomation__ !== 'undefined'");
await send("Emulation.setDeviceMetricsOverride",{width:390,height:844,screenWidth:390,screenHeight:844,deviceScaleFactor:2,mobile:true}); await delay(1600);
const viewport = await evaluate("({innerWidth,innerHeight,devicePixelRatio,canvas:[...document.querySelectorAll('canvas')].map(c=>c.getBoundingClientRect().toJSON())})");
console.log(JSON.stringify({viewport}));
consoleErrors.length = 0; exceptions.length = 0;
const actions=[];
async function record(name) { const state=await probe(); const image=await shot(`p01-${mode}-${name}.png`); actions.push({name,state,image:path.relative(ROOT,image)}); }
await record("1");
await advanceIntro(); await delay(700); await record("2");
await advanceIntro(); await delay(700); await record("3");
const buildStat=await fs.stat(path.join(ROOT,"game/build/web-mobile/index.html"));
const evidence={runtimeContext:{projectPath:path.join(ROOT,"game/build/web-mobile"),projectType:"web-mobile",browser:version.Browser,viewport:{width:390,height:844,deviceScaleFactor:2},indexModifiedAt:buildStat.mtime.toISOString(),indexSha256:crypto.createHash("sha256").update(await fs.readFile(path.join(ROOT,"game/build/web-mobile/index.html"))).digest("hex")},mode,actions,consoleErrors,exceptions};
await fs.writeFile(path.join(OUT,`p01-${mode}-evidence.json`),JSON.stringify(evidence,null,2));
console.log(JSON.stringify({ok:exceptions.length===0,mode,actions:actions.map(a=>a.name),consoleErrors:consoleErrors.length,exceptions:exceptions.length,out:path.relative(ROOT,OUT)},null,2));
ws.close();