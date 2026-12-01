import fs from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const bundlePath = path.resolve(root, "game/build/bytedance-mini-game/assets/main/index.js");
let text = await fs.readFile(bundlePath, "utf8");

const call = "this.exposeAutomation(),";
const destroy = "this.automationExposed&&this.removeAutomation()";
text = text.replace(call, "");
text = text.replace(destroy, "void 0");

const startMarker = ",a.removeAutomation=function(){";
const endMarker = ",n}(o))||b);";
const start = text.indexOf(startMarker);
if (start >= 0) {
  const end = text.indexOf(endMarker, start);
  if (end < 0) throw new Error("Could not find the end of the Release automation block.");
  text = text.slice(0, start) + text.slice(end);
}

if (text.includes("__furnaceFireAutomation__") || text.includes("__FURNACE_FIRE_AUTOMATION__")) {
  throw new Error("Release automation markers remain after stripping.");
}

await fs.writeFile(bundlePath, text, "utf8");
console.log(JSON.stringify({ ok: true, bundlePath, automation: "stripped" }, null, 2));
