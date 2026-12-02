import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(scriptDir, "..");
const buildDir = path.join(root, "game", "build", "bytedance-mini-game");
const limits = { main: 4 * 1024 * 1024, total: 20 * 1024 * 1024 };

function walk(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? walk(full) : [full];
  });
}

if (!fs.existsSync(buildDir)) {
  console.log(JSON.stringify({ ok: false, error: "build directory not found", buildDir }, null, 2));
  process.exit(1);
}

const gameJsonPath = path.join(buildDir, "game.json");
const gameJson = fs.existsSync(gameJsonPath) ? JSON.parse(fs.readFileSync(gameJsonPath, "utf8")) : {};
const subPackageEntries = Array.isArray(gameJson.subpackages) ? gameJson.subpackages : gameJson.subPackages;
const subPackageRoots = Array.isArray(subPackageEntries)
  ? subPackageEntries.map((entry) => String(entry.root ?? "").replace(/\/+$/, "")).filter(Boolean)
  : [];
const files = walk(buildDir);
let mainBytes = 0;
let totalBytes = 0;
const subPackages = new Map(subPackageRoots.map((name) => [name, 0]));

for (const file of files) {
  const size = fs.statSync(file).size;
  totalBytes += size;
  const relative = path.relative(buildDir, file).replaceAll(path.sep, "/");
  const owner = subPackageRoots.find((name) => relative === name || relative.startsWith(name + "/"));
  if (owner) subPackages.set(owner, (subPackages.get(owner) ?? 0) + size);
  else mainBytes += size;
}

const result = {
  ok: mainBytes <= limits.main && totalBytes <= limits.total,
  buildDir,
  mainBytes,
  totalBytes,
  limits,
  subPackages: Array.from(subPackages, ([name, bytes]) => ({ name, bytes })),
};
console.log(JSON.stringify(result, null, 2));
process.exitCode = result.ok ? 0 : 1;
