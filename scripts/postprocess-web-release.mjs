// 2026-12-19 Web 正式版页面后处理：
// 1) 游戏本体输出到 play.html（中文标题、favicon、古风加载提示；监听 "[FurnaceFire] first screen ready" 立即淡出，
//    首屏关键资源用 preload 与引擎启动并行下载；60 秒后慢网提示）。
// 2) index.html 生成“手机外框壳”：桌面浏览器中把 390×844 竖屏游戏画面居中显示（不铺满整个网页），
//    下方提供 缩小 / 缩放比例 / 放大 / 重置 按钮（50%~150%），手机等窄屏自动全屏竖屏。
// 幂等：若 index.html 已是外框壳则仅检查 play.html 存在并直接返回。
import fs from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const buildDir = path.resolve(root, "game/build/web-mobile");
const htmlPath = path.join(buildDir, "index.html");
const playPath = path.join(buildDir, "play.html");

// 与 AssetCatalog.FIRST_SCREEN_ASSET_IDS 对应的首屏关键资源（按源资源路径），
// 生成 <link rel="preload"> 让浏览器在 Cocos 引擎初始化期间就并行下载，缩短首次进入等待。
const CRITICAL_PRELOAD_RESOURCES = [
  "backgrounds/d03-shop-720x1280",
  "formal/backgrounds/art-006-battle-720x1280",
  "formal/backgrounds/art-005-shop-720x1280",
  "formal/title/fire-emblem-title-1280x720",
  "fonts/LXGWWenKaiSC-Subset-Regular-cocos",
  "fonts/NotoSerifSC-Subset-Bold-cocos",
  "ui/user-full/homepage-v3/panel-dialog-normal",
  "ui/user-full/homepage-v3/button-primary-normal",
  "ui/user-full/homepage-v3/button-primary-pressed",
  "ui/user-full/homepage-v3/button-primary-disabled",
];

async function buildCriticalPreloadTags() {
  const sourceRoot = path.resolve(root, "game/assets/v05");
  const extensions = [".png", ".jpg", ".jpeg", ".webp", ".ttf", ".otf"];
  const tags = [];
  for (const rel of CRITICAL_PRELOAD_RESOURCES) {
    const abs = path.join(sourceRoot, ...rel.split("/"));
    const dir = path.dirname(abs);
    const stem = path.basename(abs);
    let entries = [];
    try {
      entries = await fs.readdir(dir);
    } catch {
      continue;
    }
    const file = extensions.map((ext) => stem + ext).find((name) => entries.includes(name));
    if (!file) continue;
    let meta;
    try {
      meta = JSON.parse(await fs.readFile(path.join(dir, file + ".meta"), "utf8"));
    } catch {
      continue;
    }
    const uuid = meta?.uuid;
    if (!uuid) continue;
    const ext = path.extname(file);
    const nativeBase = `assets/v05/native/${uuid.slice(0, 2)}/${uuid}`;
    let nativeRel = null;
    try {
      const stat = await fs.stat(path.join(buildDir, nativeBase));
      if (stat.isDirectory()) {
        const children = await fs.readdir(path.join(buildDir, nativeBase));
        const child = children.find((name) => !name.startsWith("."));
        if (child) nativeRel = `${nativeBase}/${child}`;
      } else {
        nativeRel = nativeBase + ext;
      }
    } catch {
      try {
        await fs.access(path.join(buildDir, nativeBase + ext));
        nativeRel = nativeBase + ext;
      } catch {
        // Missing preload target is skipped; the runtime loader still reports real failures.
      }
    }
    if (!nativeRel) continue;
    const isFont = ext === ".ttf" || ext === ".otf";
    tags.push(isFont
      ? `  <link rel="preload" as="font" type="font/${ext === ".ttf" ? "ttf" : "otf"}" href="${nativeRel}" crossorigin>`
      : `  <link rel="preload" as="image" href="${nativeRel}">`);
  }
  return tags.join("\n");
}

let html = await fs.readFile(htmlPath, "utf8");
const isShell = html.includes('id="phone-shell"');
if (isShell) {
  await fs.access(playPath);
}

// ---------- 游戏页后处理（写入 play.html） ----------
if (!isShell) {
html = html.replace(/\n?<style id="web-loading-style">[\s\S]*?<\/style>\n?/, "\n");
html = html.replace(/\n?  <div id="web-loading"[\s\S]*?<\/div>\n  <\/div>\n?/, "\n");
html = html.replace(/\n?<script>\s*\(function \(\) \{\s*var el = document\.getElementById\('web-loading'\);[\s\S]*?<\/script>\n?/, "\n");

html = html.replace(/<html[^>]*>/, '<html lang="zh-CN">');
html = html.replace(/<title>[\s\S]*?<\/title>/, "<title>炉火不熄 | TRAE × 抖音小游戏创作小赛</title>");
if (!html.includes('name="description"')) {
  html = html.replace("</title>", '</title>\n  <meta name="description" content="炉火不熄：国风像素打砖块小游戏——接古风订单、开炉打砖块、收集 25 件器物图鉴；电脑用鼠标、手机用触屏都能直接玩。">');
}
if (!html.includes('rel="icon"')) {
  html = html.replace("</title>", "</title>\n  <link rel=\"icon\" href=\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='12' fill='%23171210'/%3E%3Cpath d='M32 8c6 10 14 14 14 26a14 14 0 0 1-28 0c0-7 4-10 7-16 1 6 3 8 5 10 0-8-1-14 2-20z' fill='%23ffb347'/%3E%3C/svg%3E\">");
}

const loadingCss = `
  <style id="web-loading-style">
    html, body { background: #121416; }
    #web-loading { position: fixed; inset: 0; z-index: 9999; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 14px; padding: 0 24px; background: radial-gradient(circle at 50% 42%, #2a1d14 0%, #15110e 62%, #0c0b0a 100%); color: #f3e4c2; font: 500 16px/1.6 "Microsoft YaHei", "PingFang SC", "Noto Sans SC", sans-serif; letter-spacing: 2px; text-align: center; transition: opacity 0.18s ease; pointer-events: none; }
    #web-loading.is-hidden { opacity: 0; }
    #web-loading .web-loading-title { font-size: 28px; font-weight: 700; letter-spacing: 8px; color: #ffd98a; text-shadow: 0 2px 0 #3b2413; }
    #web-loading .web-loading-dot { width: 8px; height: 8px; border-radius: 50%; background: #ffcc66; box-shadow: 0 0 12px #ff9a2e; animation: web-loading-pulse 1.1s ease-in-out infinite; }
    @keyframes web-loading-pulse { 0%, 100% { opacity: .25; transform: scale(.85); } 50% { opacity: 1; transform: scale(1.15); } }
  </style>
`;
const criticalPreloadTags = await buildCriticalPreloadTags();
html = html.replace("</head>", (criticalPreloadTags ? criticalPreloadTags + "\n" : "") + loadingCss + "</head>");

const loadingMarkup = `  <div id="web-loading" aria-hidden="true">
    <div class="web-loading-title">炉火不熄</div>
    <div class="web-loading-dot"></div>
    <div id="web-loading-tip">正在生火，首次加载需要下载资源，请稍候…</div>
  </div>
`;
html = html.replace("<body>", "<body>\n" + loadingMarkup);

const loadingScript = `<script>
  (function () {
    var el = document.getElementById('web-loading');
    if (!el) return;
    var started = Date.now();
    var finished = false;
    var hide = function () {
      if (finished) return;
      finished = true;
      el.classList.add('is-hidden');
      setTimeout(function () { el.style.display = 'none'; }, 220);
    };
    var rawLog = console.log;
    console.log = function () {
      try {
        var text = Array.prototype.join.call(arguments, ' ');
        if (text.indexOf('first screen ready') >= 0 || text.indexOf('P0 assets ready') >= 0) hide();
      } catch (e) {}
      return rawLog.apply(console, arguments);
    };
    var tipTimer = setInterval(function () {
      if (Date.now() - started > 60000) {
        clearInterval(tipTimer);
        var tip = document.getElementById('web-loading-tip');
        if (tip) tip.textContent = '正在加载资源，网络较慢时可能需要几分钟，请耐心等待或稍后刷新重试…';
      }
    }, 400);
  })();
</script>
`;
html = html.replace("</body>", loadingScript + "</body>");

await fs.writeFile(playPath, html, "utf8");
  if (!html.includes("P0 assets ready") || !html.includes("first screen ready") || !html.includes('rel="preload"') || !html.includes("System.import('./index.js')")) {
    throw new Error("Game page postprocess did not apply cleanly (play.html).");
  }
}

// ---------- 手机外框壳（写入 index.html） ----------
const favicon = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='12' fill='%23171210'/%3E%3Cpath d='M32 8c6 10 14 14 14 26a14 14 0 0 1-28 0c0-7 4-10 7-16 1 6 3 8 5 10 0-8-1-14 2-20z' fill='%23ffb347'/%3E%3C/svg%3E";
const shell = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
  <title>炉火不熄 | TRAE × 抖音小游戏创作小赛</title>
  <meta name="description" content="炉火不熄：国风像素打砖块小游戏——接古风订单、开炉打砖块、收集 25 件器物图鉴；电脑用鼠标、手机用触屏都能直接玩。">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="炉火不熄">
  <meta property="og:title" content="炉火不熄 | TRAE × 抖音小游戏创作小赛">
  <meta property="og:description" content="国风像素打砖块小游戏：接古风订单、开炉打砖块、收集 25 件器物图鉴。电脑打开网页即玩，手机抖音小游戏同款。">
  <link rel="icon" href="${favicon}">
  <style id="phone-shell-style">
    html, body { width: 100%; height: 100%; margin: 0; padding: 0; overflow: hidden; background: #121416; color: #f3e4c2; font-family: "Microsoft YaHei", "PingFang SC", "Noto Sans SC", sans-serif; }
    body { position: relative; }
    #stage { position: fixed; inset: 0; display: flex; overflow: auto; background: radial-gradient(circle at 50% 42%, #2a1d14 0%, #15110e 62%, #0c0b0a 100%); }
    #stage-inner { margin: auto; flex: 0 0 auto; display: flex; flex-direction: row; align-items: center; justify-content: center; gap: 16px; padding: 10px 14px; box-sizing: border-box; }
    #phone-slot { position: relative; flex: none; width: calc(390px * var(--frame-scale, 0.9)); height: calc(844px * var(--frame-scale, 0.9)); }
    #phone-frame { position: absolute; left: 0; top: 0; width: 390px; height: 844px; transform: scale(var(--frame-scale, 0.9)); transform-origin: top left; border-radius: 22px; overflow: hidden; background: #0c0b0a; box-shadow: 0 18px 60px rgba(0, 0, 0, .65), 0 0 0 1px rgba(255, 217, 138, .28); }
    #phone-frame iframe { display: block; width: 390px; height: 844px; border: 0; background: #0c0b0a; }
    /* 缩放工具条固定在手机外框右侧独立一列（随滚动保持可见），不再覆盖放大的游戏画面 */
    #toolbar { position: sticky; top: 50vh; transform: translateY(-50%); align-self: flex-start; flex: none; z-index: 10; display: flex; flex-direction: column; align-items: stretch; gap: 7px; padding: 10px 8px; border-radius: 14px; background: rgba(24, 18, 13, .9); border: 1px solid rgba(255, 217, 138, .25); color: #f1e1bf; font-size: 13px; line-height: 1; user-select: none; -webkit-user-select: none; white-space: nowrap; }
    #toolbar button { appearance: none; -webkit-appearance: none; border: 1px solid rgba(255, 217, 138, .35); background: rgba(44, 31, 20, .92); color: #ffd98a; border-radius: 8px; width: 52px; height: 32px; padding: 0 6px; font: inherit; cursor: pointer; box-sizing: border-box; }
    #toolbar button:hover { background: rgba(76, 52, 30, .95); }
    #toolbar #zoom-label { width: 52px; padding: 2px 0; text-align: center; letter-spacing: .5px; cursor: default; box-sizing: border-box; }
    body.mobile #toolbar { display: none; }
    body.mobile #stage-inner { padding: 0; gap: 0; }
  </style>
</head>
<body id="phone-shell">
  <div id="stage">
    <div id="stage-inner">
      <div id="phone-slot">
        <div id="phone-frame">
          <iframe id="game-frame" src="./play.html" title="炉火不熄 · 超级打砖块" scrolling="no"></iframe>
        </div>
      </div>
      <div id="toolbar" role="group" aria-label="画面大小调整">
        <button id="zoom-in" type="button" title="放大画面">＋</button>
        <span id="zoom-label" title="双击恢复自适应大小">100%</span>
        <button id="zoom-out" type="button" title="缩小画面">－</button>
        <button id="zoom-reset" type="button" title="恢复自适应大小">重置</button>
      </div>
    </div>
  </div>
  <script>
    (function () {
      var BASE_W = 390;
      var BASE_H = 844;
      var MIN_FACTOR = 0.5;
      var MAX_FACTOR = 1.5;
      var STEP = 0.1;
      var rootStyle = document.documentElement.style;
      var label = document.getElementById('zoom-label');
      var sizeFactor = 1;
      var narrowQuery = window.matchMedia ? window.matchMedia('(max-width: 600px)') : null;
      function isNarrow() { return narrowQuery ? narrowQuery.matches : window.innerWidth <= 600; }
      function computeFit() {
        var narrow = isNarrow();
        var availW = Math.max(200, window.innerWidth - (narrow ? 0 : 24));
        var availH = Math.max(200, window.innerHeight - (narrow ? 0 : 84));
        return Math.min(availW / BASE_W, availH / BASE_H, 1.25);
      }
      function apply() {
        var scale = computeFit() * sizeFactor;
        rootStyle.setProperty('--frame-scale', scale.toFixed(4));
        label.textContent = Math.round(sizeFactor * 100) + '%';
        document.body.classList.toggle('mobile', isNarrow());
      }
      function setFactor(next) {
        sizeFactor = Math.min(MAX_FACTOR, Math.max(MIN_FACTOR, Math.round(next * 100) / 100));
        apply();
      }
      document.getElementById('zoom-out').addEventListener('click', function () { setFactor(sizeFactor - STEP); });
      document.getElementById('zoom-in').addEventListener('click', function () { setFactor(sizeFactor + STEP); });
      document.getElementById('zoom-reset').addEventListener('click', function () { setFactor(1); });
      label.addEventListener('dblclick', function () { setFactor(1); });
      window.addEventListener('resize', apply);
      if (narrowQuery && narrowQuery.addEventListener) narrowQuery.addEventListener('change', apply);
      apply();
    })();
  </script>
</body>
</html>
`;
await fs.writeFile(htmlPath, shell, "utf8");

const playText = await fs.readFile(playPath, "utf8");
if (!playText.includes("P0 assets ready") || !playText.includes("first screen ready") || !playText.includes('rel="preload"') || !playText.includes("System.import('./index.js')")) {
  throw new Error("Game page postprocess did not apply cleanly (play.html).");
}
if (!shell.includes('id="phone-shell"') || !shell.includes('src="./play.html"')) {
  throw new Error("Phone shell generation failed.");
}
console.log(JSON.stringify({ ok: true, htmlPath, playPath, mode: isShell ? "shell-refreshed" : "phone-shell" }, null, 2));
