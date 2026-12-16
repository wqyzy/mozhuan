// 把 2026-12-15 运行时取证（runtime-asset-trace-v2.json）与当前游戏真实资源逐项对账。
// 输出：_temp/asset-trace-v2/usage-analysis.json（供报告渲染脚本使用）
//      MVP/docs/validation/2026-12-15-runtime-asset-usage-report.json（数据副本）
import fs from "node:fs/promises";
import fss from "node:fs";
import path from "node:path";

const MAIN = process.env.MAIN_ROOT ?? "D:/ccproject/douyin-minigame-competition";
const MVP = process.env.FURNACE_MVP ?? "D:/ccproject/douyin-minigame-competition-mvp";
const BUILD = process.env.TRACE_BUILD ?? path.join(MAIN, "_temp/asset-trace-v2/web-mobile-snapshot");
const TRACE = path.join(MVP, "docs/validation/evidence/2026-12-15-runtime-asset-trace/runtime-asset-trace-v2.json");
const OUT_ANALYSIS = path.join(MAIN, "_temp/asset-trace-v2/usage-analysis.json");
const OUT_MAIN = path.join(MAIN, "docs/validation/2026-12-15-runtime-asset-usage-report.json");
const OUT_MVP = path.join(MVP, "docs/validation/2026-12-15-runtime-asset-usage-report.json");

const trace = JSON.parse(await fs.readFile(TRACE, "utf-8"));
const registered = JSON.parse(await fs.readFile(path.join(MAIN, "scripts/asset-inventory/registered-paths.json"), "utf-8"));

// ---------- 1. 归并实跑看到/画过的贴图 key ----------
const usage = new Map(); // key -> { visible: loc[], drawn: loc[] }
function addUse(key, type, loc) {
  if (!key || !key.includes(":")) return;
  if (!usage.has(key)) usage.set(key, { visible: [], drawn: [] });
  const u = usage.get(key);
  const arr = u[type];
  if (!arr.some((x) => x.id === loc.id)) arr.push(loc);
}
const screenList = [];
for (const c of trace.checkpoints) {
  const loc = { id: c.id, label: c.title, group: c.category, shot: c.shot || null };
  for (const k of c.visible || []) addUse(k, "visible", loc);
  for (const k of c.frames || []) addUse(k, "drawn", loc);
  for (const k of (c.extra && c.extra.unionVisible) || []) addUse(k, "visible", loc);
  for (const k of (c.extra && c.extra.unionFrames) || []) addUse(k, "drawn", loc);
  screenList.push({ id: c.id, title: c.title, category: c.category, screen: c.screen, simState: c.simState, shot: c.shot, visible: (c.visible || []).length, frames: (c.frames || []).length });
}
const battleList = [];
for (const b of trace.battles) {
  const label = `战斗 · ${b.sceneName} ${b.orderIndex}-${b.orderName}${b.toolLabel ? b.toolLabel : ""}${b.autoPaddle === false ? "（失败路线）" : ""}`;
  const loc = { id: `battle:${b.orderId}${b.toolId ? ":" + b.toolId : ""}`, label, group: "战斗实跑", shot: b.shot || null };
  for (const k of b.visible || []) addUse(k, "visible", loc);
  for (const k of b.frames || []) addUse(k, "drawn", loc);
  battleList.push({ id: loc.id, label, orderId: b.orderId, gameSeconds: b.gameSeconds, samples: b.samples, states: b.states, lastState: b.lastSim && b.lastSim.state, shot: b.shot, visible: (b.visible || []).length, frames: (b.frames || []).length, toolId: b.toolId || null, autoPaddle: b.autoPaddle });
}

// ---------- 2. 运行包（构建产物）里的图片 ----------
const bundleImages = new Map(); // key -> { key, bundle, path, ext }
for (const bn of ["v05", "p0"]) {
  const cfg = JSON.parse(await fs.readFile(path.join(BUILD, "assets", bn, "config.json"), "utf-8"));
  for (const [uuid, v] of Object.entries(cfg.paths || {})) {
    if (!Array.isArray(v)) continue;
    const [p, type] = v;
    if (type !== "cc.ImageAsset") continue;
    bundleImages.set(`${bn}:${p}`, { key: `${bn}:${p}`, bundle: bn, path: p });
  }
}

// ---------- 3. 登记表（V05_RESOURCE_PATHS / P0_RESOURCE_PATHS） ----------
const manifest = new Map(); // key -> [ids]
for (const e of registered.entries || []) {
  let p = String(e.path).replace(/^v0\.5\//, "");
  const key = "v05:" + p;
  if (!manifest.has(key)) manifest.set(key, []);
  manifest.get(key).push(e.id);
}
// 注：P0_RESOURCE_PATHS 虽然仍导出在 asset-manifest.ts 里，但 AssetCatalog 没有用它对 p0 做加载；
// 游戏只 loadBundle("v05")。因此 p0 下的旧图不算「登记会加载」，只算「仅打包」。

// ---------- 4. 磁盘图片 ----------
const IMG_EXT = [".png", ".jpg", ".jpeg", ".webp"];
function resolveDisk(bundle, p) {
  const base = path.join(MVP, "game/assets", bundle, p);
  for (const ext of IMG_EXT) if (fss.existsSync(base + ext)) return base + ext;
  return null;
}
function imageDims(file) {
  try {
    const buf = fss.readFileSync(file);
    if (buf.length > 24 && buf[0] === 0x89 && buf[1] === 0x50) return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) };
    if (buf[0] === 0xff && buf[1] === 0xd8) {
      let i = 2;
      while (i < buf.length - 9) {
        if (buf[i] !== 0xff) { i++; continue; }
        const m = buf[i + 1];
        const len = buf.readUInt16BE(i + 2);
        if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return { w: buf.readUInt16BE(i + 7), h: buf.readUInt16BE(i + 5) };
        i += 2 + len;
      }
    }
  } catch {}
  return { w: null, h: null };
}
function walkImages(dir, out = []) {
  if (!fss.existsSync(dir)) return out;
  for (const name of fss.readdirSync(dir)) {
    const full = path.join(dir, name);
    const st = fss.statSync(full);
    if (st.isDirectory()) walkImages(full, out);
    else if (IMG_EXT.includes(path.extname(name).toLowerCase())) out.push(full);
  }
  return out;
}

// ---------- 5. 旧清单（按界面分类素材清单 226 项）映射 ----------
// 原 2026-12-14 清单 HTML 已于 2026-12-15 按用户确认删除，这里读它的归属映射快照。
const legacyMap = JSON.parse(await fs.readFile(path.join(MAIN, "scripts/asset-inventory/inventory-by-screen-map.json"), "utf-8"));
const invByRel = new Map(); // "v05/formal/.../x.png" -> item
for (const it of legacyMap.items) {
  for (const p of it.sizes || []) invByRel.set(p, it);
  if (it.preview) invByRel.set(it.preview, it);
}

// ---------- 6. 组装文件表 ----------
const files = [];
const seenKeys = new Set();
for (const [key, meta] of bundleImages) {
  const disk = resolveDisk(meta.bundle, meta.path);
  const rel = disk ? path.relative(path.join(MVP, "game/assets"), disk).replace(/\\/g, "/") : `${meta.bundle}/${meta.path}`;
  const u = usage.get(key);
  const ids = manifest.get(key) || [];
  let status;
  if (u && (u.visible.length || u.drawn.length)) status = "observed";
  else if (ids.length) status = "unseen-registered";
  else status = "unseen-bundled";
  const inv = invByRel.get(rel) || null;
  const st = disk ? fss.statSync(disk) : null;
  const dim = disk ? imageDims(disk) : { w: null, h: null };
  files.push({
    key, bundle: meta.bundle, path: meta.path, rel, disk: disk ? disk.replace(/\\/g, "/") : null,
    ext: disk ? path.extname(disk).toLowerCase() : null, bytes: st ? st.size : 0, w: dim.w, h: dim.h,
    status, inBundle: true, inManifest: ids.length > 0, manifestIds: ids,
    visibleIn: u ? u.visible : [], drawnIn: u ? u.drawn : [],
    inventory: inv ? { id: inv.id, name: inv.name, batch: inv.batch, batchTitle: inv.batchTitle, type: inv.type, status: inv.status, note: inv.note, pages: inv.pages } : null,
  });
  seenKeys.add(key);
}
// 磁盘上有、但没进运行包的图片
const notBundled = [];
for (const bn of ["v05", "p0"]) {
  for (const abs of walkImages(path.join(MVP, "game/assets", bn))) {
    const relFromAssets = path.relative(path.join(MVP, "game/assets"), abs).replace(/\\/g, "/");
    const relInBundle = relFromAssets.slice(bn.length + 1).replace(/\.[^.]+$/, "");
    const key = `${bn}:${relInBundle}`;
    if (bundleImages.has(key)) continue;
    const st = fss.statSync(abs);
    const dim = imageDims(abs);
    const inv = invByRel.get(relFromAssets) || null;
    notBundled.push({
      key: "disk:" + key, bundle: bn, path: relInBundle, rel: relFromAssets, disk: abs.replace(/\\/g, "/"),
      ext: path.extname(abs).toLowerCase(), bytes: st.size, w: dim.w, h: dim.h,
      status: "not-bundled", inBundle: false, inManifest: manifest.has(key), manifestIds: manifest.get(key) || [],
      visibleIn: [], drawnIn: [],
      inventory: inv ? { id: inv.id, name: inv.name, batch: inv.batch, batchTitle: inv.batchTitle, type: inv.type, status: inv.status, note: inv.note, pages: inv.pages } : null,
    });
  }
}
const allFiles = [...files, ...notBundled];

// ---------- 6.5 来源分组（同一份原图 / 同一批生成来源）----------
const sourceGroupsMeta = JSON.parse(await fs.readFile(path.join(MAIN, "scripts/asset-inventory/source-groups.json"), "utf-8"));
const sourceMetaById = new Map(sourceGroupsMeta.groups.map((g) => [g.id, g]));
function sourceGroupFor(f) {
  const inv = f.inventory, b = inv && inv.batch, rel = f.rel;
  if (b && /^B\d\d$/.test(b)) return "batch-" + b;
  if (/^v05\/formal\/chests-b19\//.test(rel)) return "chests-b19";
  if (/^v05\/formal\/icons-b04\/icon-arrow-(left|right)-128\.png$/.test(rel)) return "p02-arrows";
  if (/^v05\/formal\/b12-combat\/brick-v3-/.test(rel)) return "bricks-v3";
  if (/^v05\/ui\/user-full\//.test(rel)) return "ui-user-full";
  if (/^v05\/ui\/user-pilot\//.test(rel)) return "ui-user-pilot";
  if (/^v05\/ui\/v3\//.test(rel)) return "ui-v3";
  if (/^v05\/ui\//.test(rel)) return "v05-ui";
  if (/^v05\/core\//.test(rel)) return "v05-core-" + rel.split("/")[2];
  if (/^v05\/backgrounds\//.test(rel)) return "v05-bg";
  if (/^v05\/content\//.test(rel)) return "v05-content";
  if (/^p0\//.test(rel)) return "p0";
  if (/^v05\/formal\//.test(rel) && !/crop-test/.test(rel)) return "mvp-formal";
  return "other";
}
for (const f of allFiles) {
  const gid = sourceGroupFor(f);
  if (!sourceMetaById.has(gid)) throw new Error("source group not defined: " + gid + " for " + f.rel);
  f.sourceGroup = gid;
}
const sourceGroups = sourceGroupsMeta.groups.map((g) => {
  const items = allFiles.filter((f) => f.sourceGroup === g.id);
  const observedItems = items.filter((f) => f.status === "observed");
  return {
    id: g.id, category: g.category, title: g.title, short: g.short,
    total: items.length,
    observed: observedItems.length,
    visible: observedItems.filter((f) => f.visibleIn.length > 0).length,
    drawnOnly: observedItems.filter((f) => f.visibleIn.length === 0).length,
    unseenRegistered: items.filter((f) => f.status === "unseen-registered").length,
    unseenBundled: items.filter((f) => f.status === "unseen-bundled").length,
  };
});

// 实跑看到了 key、但不在运行包图片表（说明映射/构建不一致，需注意）
const observedKeys = [...usage.keys()];
const orphanObserved = observedKeys.filter((k) => !bundleImages.has(k));

const count = (pred) => allFiles.filter(pred).length;
const summary = {
  totalDiskImages: allFiles.length,
  bundleImages: files.length,
  notBundled: notBundled.length,
  observed: count((f) => f.status === "observed"),
  observedVisible: count((f) => f.status === "observed" && f.visibleIn.length > 0),
  observedDrawnOnly: count((f) => f.status === "observed" && f.visibleIn.length === 0),
  unseenRegistered: count((f) => f.status === "unseen-registered"),
  unseenBundled: count((f) => f.status === "unseen-bundled"),
  manifestImages: files.filter((f) => f.inManifest).length,
  manifestMissingFromBuild: [...manifest.keys()].filter((k) => !bundleImages.has(k)).length,
  observedKeys: observedKeys.length,
  orphanObserved: orphanObserved.length,
  checkpoints: trace.checkpoints.length,
  battles: trace.battles.length,
  shots: trace.shots.length,
  consoleErrors: (trace.consoleErrors || []).length,
  exceptions: (trace.exceptions || []).length,
};

const report = {
  meta: {
    generatedAt: new Date().toISOString(),
    traceMeta: trace.meta,
    traceFile: "docs/validation/evidence/2026-12-15-runtime-asset-trace/runtime-asset-trace-v2.json",
    registeredSnapshot: { generatedAt: registered.generatedAt, idCount: registered.idCount, pathCount: registered.pathCount },
    note: "status: observed=本次实跑中出现在屏幕上或被绘制；unseen-registered=登记在资源表（启动时整包加载）但本次实跑未见；unseen-bundled=在运行包内但未登记、默认不加载；not-bundled=磁盘上有但构建产物里没有",
  },
  summary,
  observedKeys,
  orphanObserved: orphanObserved.map((k) => ({ key: k, visibleIn: usage.get(k).visible, drawnIn: usage.get(k).drawn })),
  manifestMissingFromBuild: [...manifest.keys()].filter((k) => !bundleImages.has(k)),
  screens: screenList,
  battles: battleList,
  sourceGroups,
  files: allFiles,
};

await fs.mkdir(path.dirname(OUT_ANALYSIS), { recursive: true });
await fs.writeFile(OUT_ANALYSIS, JSON.stringify(report), "utf-8");
await fs.mkdir(path.dirname(OUT_MVP), { recursive: true });
await fs.writeFile(OUT_MVP, JSON.stringify(report, null, 1), "utf-8");
await fs.mkdir(path.dirname(OUT_MAIN), { recursive: true });
await fs.writeFile(OUT_MAIN, JSON.stringify(report, null, 1), "utf-8");
console.log(JSON.stringify(summary, null, 2));
console.log("orphanObserved:", orphanObserved.slice(0, 20));
console.log("OUT:", OUT_ANALYSIS);
