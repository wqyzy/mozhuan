/**
 * 从游戏代码里导出「已登记的运行资源路径」快照。
 *
 *   node --experimental-strip-types scripts/asset-inventory/dump-manifest.mjs
 *
 * 做法：把 game/assets/scripts/data 下的 5 个 .ts 数据文件复制到 _temp，
 * 给相对 import 补上 .ts 后缀，再用 Node 的类型擦除直接 import，
 * 读出 V05_RESOURCE_PATHS（391 个资源 id、375 条唯一路径），
 * 写成 registered-paths.json 给 01-items.mjs 判定「是否进游戏」。
 *
 * 何时需要重跑：改过 asset-manifest.ts / asset-bundles-*.ts / ui-ninepatch-manifest.ts 之后。
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "../..");
const MVP = process.env.FURNACE_MVP ?? "D:/ccproject/douyin-minigame-competition-mvp";
const SRC = path.join(MVP, "game/assets/scripts/data");
const OUT = path.join(HERE, "registered-paths.json");

const FILES = ["asset-manifest.ts", "asset-bundles-b01-b06.ts", "asset-bundles-b11-b16.ts", "asset-bundles-b17-b18.ts", "ui-ninepatch-manifest.ts", "ui-user-pilot-manifest.ts", "ui-user-full-manifest.ts"];
const WORK = path.join(ROOT, "_temp/manifest-probe");
fs.mkdirSync(WORK, { recursive: true });

for (const f of FILES) {
  if (!fs.existsSync(path.join(SRC, f))) throw new Error("缺少数据文件：" + path.join(SRC, f));
  let text = fs.readFileSync(path.join(SRC, f), "utf8");
  text = text.replace(/from\s+"(\.\/[^"]+)"/g, 'from "$1.ts"');
  fs.writeFileSync(path.join(WORK, f), text, "utf8");
}

const mod = await import(pathToFileURL(path.join(WORK, "asset-manifest.ts")).href);
const paths = mod.V05_RESOURCE_PATHS;
if (!paths) throw new Error("asset-manifest.ts 没有导出 V05_RESOURCE_PATHS");

const list = [...new Set(Object.values(paths))].sort();
const payload = {
  generatedAt: new Date().toISOString().slice(0, 10),
  source: "douyin-minigame-competition-mvp/game/assets/scripts/data/asset-manifest.ts → V05_RESOURCE_PATHS",
  idCount: Object.keys(paths).length,
  pathCount: list.length,
  paths: list,
  entries: Object.entries(paths).map(([id, path]) => ({ id, path })),
  p0Paths: mod.P0_RESOURCE_PATHS ? [...new Set(Object.values(mod.P0_RESOURCE_PATHS))] : [],
};
fs.writeFileSync(OUT, JSON.stringify(payload, null, 1), "utf8");
console.log(`registered ids=${payload.idCount} paths=${payload.pathCount} p0=${payload.p0Paths.length} -> ${path.relative(ROOT, OUT)}`);
