import fs from "node:fs/promises";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
import crypto from "node:crypto";

const ROOT = process.cwd();
const OUT = path.join(ROOT, "docs/design/previews/2026-12-09-visual-direction");
const HTML = path.join(OUT, "index.html");
const CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const PORT = 9333;
const USER_DATA = path.join(ROOT, "_temp/visual-direction-chrome");
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

await fs.mkdir(OUT, { recursive: true });
await fs.mkdir(USER_DATA, { recursive: true });

const chrome = spawn(CHROME, [
  "--headless=new",
  "--disable-gpu",
  "--no-first-run",
  "--no-default-browser-check",
  `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${USER_DATA}`,
  "about:blank"
], { stdio: "ignore" });

async function waitForDebugger() {
  const started = Date.now();
  while (Date.now() - started < 20000) {
    try {
      const response = await fetch(`http://127.0.0.1:${PORT}/json/version`);
      if (response.ok) return await response.json();
    } catch {}
    await delay(150);
  }
  throw new Error("Chrome debugger did not become ready.");
}

let ws;
try {
  await waitForDebugger();
  const targets = await fetch(`http://127.0.0.1:${PORT}/json/list`).then((r) => r.json());
  const target = targets.find((item) => item.type === "page");
  if (!target) throw new Error("No Chrome page target found.");

  ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener("open", resolve, { once: true });
    ws.addEventListener("error", reject, { once: true });
  });

  let nextId = 1;
  const pending = new Map();
  ws.addEventListener("message", (event) => {
    const message = JSON.parse(event.data);
    if (!message.id) return;
    const entry = pending.get(message.id);
    if (!entry) return;
    pending.delete(message.id);
    if (message.error) entry.reject(new Error(JSON.stringify(message.error)));
    else entry.resolve(message.result);
  });

  function send(method, params = {}) {
    const id = nextId++;
    return new Promise((resolve, reject) => {
      pending.set(id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params }));
    });
  }

  async function evaluate(expression) {
    const result = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.text + " " + JSON.stringify(result.exceptionDetails.exception));
    return result.result.value;
  }

  async function waitForReady() {
    const started = Date.now();
    while (Date.now() - started < 15000) {
      if (await evaluate("document.readyState === 'complete' && Array.from(document.images).every(img => img.complete) && document.fonts.status === 'loaded'")) return;
      await delay(100);
    }
    throw new Error("Timed out waiting for sample assets and fonts.");
  }

  await send("Page.enable");
  await send("Runtime.enable");
  await send("Emulation.setDeviceMetricsOverride", { width: 720, height: 1280, deviceScaleFactor: 2, mobile: false });

  const combos = [];
  for (const d of ["A", "B", "E"]) {
    for (const p of ["home", "orders", "battle", "settlement"]) combos.push([d, p]);
  }

  const manifest = {
    schemaVersion: 1,
    createdAt: new Date().toISOString(),
    source: path.relative(ROOT, HTML).replaceAll("\\", "/"),
    designSize: [720, 1280],
    exportSize: [1440, 2560],
    files: []
  };

  for (const [d, p] of combos) {
    const url = new URL(pathToFileURL(HTML));
    url.searchParams.set("d", d);
    url.searchParams.set("p", p);
    await send("Page.navigate", { url: url.href });
    await waitForReady();
    await delay(180);
    const shot = await send("Page.captureScreenshot", { format: "png", fromSurface: true, captureBeyondViewport: false });
    const file = path.join(OUT, `${d}-${p}-1440x2560.png`);
    const buffer = Buffer.from(shot.data, "base64");
    await fs.writeFile(file, buffer);
    const sha256 = crypto.createHash("sha256").update(buffer).digest("hex");
    manifest.files.push({ direction: d, page: p, file: path.basename(file), bytes: buffer.length, sha256 });
    console.log(`rendered ${d}-${p}`);
  }

  await fs.writeFile(path.join(OUT, "render-manifest.json"), JSON.stringify(manifest, null, 2));
  console.log(JSON.stringify({ ok: true, count: manifest.files.length, output: path.relative(ROOT, OUT) }, null, 2));
} finally {
  if (ws) ws.close();
  chrome.kill();
}
