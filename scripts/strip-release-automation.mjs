import fs from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const bundlePath = path.resolve(root, "game/build/bytedance-mini-game/assets/main/index.js");
let text = await fs.readFile(bundlePath, "utf8");

text = text.replace("this.exposeAutomation(),", "");
text = text.replace("this.automationExposed&&this.removeAutomation()", "void 0");

function removePrototypeMethod(source, name) {
  const pattern = new RegExp("([,;])([A-Za-z_$][\\w$]*)\\." + name + "=function\\(\\)\\{");
  const match = pattern.exec(source);
  if (!match) return source;
  const open = source.indexOf("{", match.index + match[0].length - 1);
  if (open < 0) throw new Error("Could not find the body of " + name + ".");
  let depth = 0;
  let state = "code";
  for (let i = open; i < source.length; i++) {
    const ch = source[i];
    const next = source[i + 1];
    if (state === "line-comment") {
      if (ch === "\n") state = "code";
      continue;
    }
    if (state === "block-comment") {
      if (ch === "*" && next === "/") { state = "code"; i++; }
      continue;
    }
    if (state === "single" || state === "double" || state === "template") {
      if (ch === "\\") { i++; continue; }
      if ((state === "single" && ch === "'") || (state === "double" && ch === '"') || (state === "template" && ch === "`")) state = "code";
      continue;
    }
    if (ch === "/" && next === "/") { state = "line-comment"; i++; continue; }
    if (ch === "/" && next === "*") { state = "block-comment"; i++; continue; }
    if (ch === "'") { state = "single"; continue; }
    if (ch === '"') { state = "double"; continue; }
    if (ch === "`") { state = "template"; continue; }
    if (ch === "{") depth++;
    else if (ch === "}") {
      depth--;
      if (depth === 0) return source.slice(0, match.index) + source.slice(i + 1);
    }
  }
  throw new Error("Could not find the end of " + name + ".");
}

text = removePrototypeMethod(text, "removeAutomation");
text = removePrototypeMethod(text, "exposeAutomation");

if (text.includes("__furnaceFireAutomation__") || text.includes("__FURNACE_FIRE_AUTOMATION__")) {
  throw new Error("Release automation markers remain after stripping.");
}

await fs.writeFile(bundlePath, text, "utf8");
console.log(JSON.stringify({ ok: true, bundlePath, automation: "stripped" }, null, 2));
