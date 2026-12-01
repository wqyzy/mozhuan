import fs from "node:fs/promises";
import path from "node:path";

const root = path.resolve("game/assets/scripts");
const errors = [];

async function walk(dir) {
  for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      await walk(full);
      continue;
    }
    if (!entry.name.endsWith(".ts")) continue;
    const text = await fs.readFile(full, "utf8");
    const lines = text.split(/\r?\n/);
    lines.forEach((line, index) => {
      if (/\.\.\.\s*new\s+Set\b/.test(line)) {
        errors.push(path.relative(process.cwd(), full) + ":" + (index + 1) + ": Set spread is not Cocos-transpile safe; use Array.from(new Set(...)).");
      }
    });
  }
}

await walk(root);
if (errors.length > 0) {
  console.error(JSON.stringify({ ok: false, errors }, null, 2));
  process.exitCode = 1;
} else {
  console.log(JSON.stringify({ ok: true, checked: "Cocos iterable compatibility" }, null, 2));
}
