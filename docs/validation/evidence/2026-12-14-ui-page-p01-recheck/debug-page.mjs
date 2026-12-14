const targets = await fetch("http://127.0.0.1:9333/json/list").then((r) => r.json());
const target = targets.find((item) => item.type === "page");
if (!target) throw new Error("no page target");
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve, reject) => {
  ws.addEventListener("open", resolve, { once: true });
  ws.addEventListener("error", reject, { once: true });
});
let id = 0;
const pending = new Map();
const consoleErrors = [];
const exceptions = [];
const failedRequests = [];
ws.addEventListener("message", (event) => {
  const message = JSON.parse(event.data);
  if (message.id) {
    const entry = pending.get(message.id);
    if (!entry) return;
    pending.delete(message.id);
    message.error ? entry.reject(new Error(JSON.stringify(message.error))) : entry.resolve(message.result);
    return;
  }
  if (message.method === "Runtime.consoleAPICalled" && message.params.type === "error") {
    consoleErrors.push(message.params.args.map((arg) => arg.value ?? arg.description ?? "").join(" "));
  }
  if (message.method === "Runtime.exceptionThrown") {
    exceptions.push(message.params.exceptionDetails?.exception?.description ?? JSON.stringify(message.params.exceptionDetails));
  }
  if (message.method === "Network.loadingFailed") {
    failedRequests.push(message.params);
  }
});
function send(method, params = {}) {
  const requestId = ++id;
  return new Promise((resolve, reject) => {
    pending.set(requestId, { resolve, reject });
    ws.send(JSON.stringify({ id: requestId, method, params }));
  });
}
async function evaluate(expression) {
  const result = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
  if (result.exceptionDetails) throw new Error(JSON.stringify(result.exceptionDetails));
  return result.result.value;
}
await send("Page.enable");
await send("Runtime.enable");
await send("Network.enable");
await send("Page.navigate", { url: "http://127.0.0.1:8765/index.html" });
await new Promise((resolve) => setTimeout(resolve, 8000));
const state = await evaluate(`(() => ({
  url: location.href,
  readyState: document.readyState,
  title: document.title,
  body: document.body?.innerText?.slice(0, 1000) ?? null,
  automation: typeof globalThis.__furnaceFireAutomation__,
  cc: typeof cc,
  canvases: [...document.querySelectorAll('canvas')].map((canvas) => ({ width: canvas.width, height: canvas.height, rect: canvas.getBoundingClientRect().toJSON() })),
  resources: performance.getEntriesByType('resource').map((entry) => ({ name: entry.name, duration: entry.duration, transferSize: entry.transferSize }))
}))()`);
console.log(JSON.stringify({ state, consoleErrors, exceptions, failedRequests }, null, 2));
ws.close();
