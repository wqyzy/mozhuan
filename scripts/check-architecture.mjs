import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(scriptDir, "..");
const scriptsRoot = path.join(root, "game", "assets", "scripts");

function walk(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? walk(full) : [full];
  });
}

const errors = [];
const coreFiles = walk(path.join(scriptsRoot, "core")).filter((file) => file.endsWith(".ts"));
const serviceFiles = walk(path.join(scriptsRoot, "services")).filter((file) => file.endsWith(".ts"));
const dataFiles = walk(path.join(scriptsRoot, "data")).filter((file) => file.endsWith(".ts"));

for (const file of coreFiles) {
  const text = fs.readFileSync(file, "utf8");
  if (/from\s+["']cc["']/.test(text) || /\btt\s*\./.test(text) || /\bsys\s*\.\s*localStorage\b/.test(text)) {
    errors.push(path.relative(root, file) + ": core 不得依赖 Cocos、tt 或 sys.localStorage");
  }
}

for (const file of serviceFiles) {
  const text = fs.readFileSync(file, "utf8");
  if (/from\s+["'][^"']*(presentation|runtime)[^"']*["']/.test(text)) {
    errors.push(path.relative(root, file) + ": services 不得依赖 presentation/runtime");
  }
}

for (const file of dataFiles) {
  const text = fs.readFileSync(file, "utf8");
  if (/from\s+["']cc["']/.test(text)) {
    errors.push(path.relative(root, file) + ": data 不得依赖 Cocos");
  }
}

const result = {
  ok: errors.length === 0,
  checked: {
    core: coreFiles.length,
    services: serviceFiles.length,
    data: dataFiles.length,
  },
  errors,
};
console.log(JSON.stringify(result, null, 2));
process.exitCode = errors.length === 0 ? 0 : 1;
