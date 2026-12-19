// 2026-12-19：Web 正式包页面后处理（中文标题 + favicon + 启动加载提示 + 古风深色底），幂等可重复运行。
// 加载提示会一直显示到游戏输出 "[FurnaceFire] P0 assets ready"（再等 2.3 秒覆盖引擎启动画面）才淡出，
// 不再按固定秒数提前隐藏；慢网络下保持“正在生火”提示，60 秒后提示检查网络并刷新。
import fs from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const htmlPath = path.resolve(root, "game/build/web-mobile/index.html");
let html = await fs.readFile(htmlPath, "utf8");

// 清掉旧的注入块，保证重复运行结果一致。
html = html.replace(/\n?<style id="web-loading-style">[\s\S]*?<\/style>\n?/, "\n");
html = html.replace(/\n?  <div id="web-loading"[\s\S]*?<\/div>\n  <\/div>\n?/, "\n");
html = html.replace(/\n?<script>\s*\(function \(\) \{\s*var el = document\.getElementById\('web-loading'\);[\s\S]*?<\/script>\n?/, "\n");

html = html.replace(/<html[^>]*>/, '<html lang="zh-CN">');
html = html.replace(/<title>[\s\S]*?<\/title>/, "<title>炉火不熄 · 超级打砖块</title>");
if (!html.includes('name="description"')) {
  html = html.replace("</title>", '</title>\n  <meta name="description" content="炉火不熄 · 超级打砖块：古风像素打砖小游戏，电脑用鼠标、手机用触屏都能直接玩。">');
}
if (!html.includes('rel="icon"')) {
  html = html.replace("</title>", "</title>\n  <link rel=\"icon\" href=\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='12' fill='%23171210'/%3E%3Cpath d='M32 8c6 10 14 14 14 26a14 14 0 0 1-28 0c0-7 4-10 7-16 1 6 3 8 5 10 0-8-1-14 2-20z' fill='%23ffb347'/%3E%3C/svg%3E\">");
}

const loadingCss = `
  <style id="web-loading-style">
    html, body { background: #121416; }
    #web-loading { position: fixed; inset: 0; z-index: 9999; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 14px; padding: 0 24px; background: radial-gradient(circle at 50% 42%, #2a1d14 0%, #15110e 62%, #0c0b0a 100%); color: #f3e4c2; font: 500 16px/1.6 "Microsoft YaHei", "PingFang SC", "Noto Sans SC", sans-serif; letter-spacing: 2px; text-align: center; transition: opacity 0.45s ease; pointer-events: none; }
    #web-loading.is-hidden { opacity: 0; }
    #web-loading .web-loading-title { font-size: 28px; font-weight: 700; letter-spacing: 8px; color: #ffd98a; text-shadow: 0 2px 0 #3b2413; }
    #web-loading .web-loading-dot { width: 8px; height: 8px; border-radius: 50%; background: #ffcc66; box-shadow: 0 0 12px #ff9a2e; animation: web-loading-pulse 1.1s ease-in-out infinite; }
    @keyframes web-loading-pulse { 0%, 100% { opacity: .25; transform: scale(.85); } 50% { opacity: 1; transform: scale(1.15); } }
  </style>
`;
html = html.replace("</head>", loadingCss + "</head>");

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
    var timer;
    var hide = function () {
      if (finished) return;
      finished = true;
      if (timer) clearInterval(timer);
      el.classList.add('is-hidden');
      setTimeout(function () { el.style.display = 'none'; }, 520);
    };
    var readyAt = 0;
    var rawLog = console.log;
    console.log = function () {
      try {
        var text = Array.prototype.join.call(arguments, ' ');
        if (!readyAt && text.indexOf('P0 assets ready') >= 0) {
          readyAt = Date.now();
          setTimeout(hide, 2300);
        }
      } catch (e) {}
      return rawLog.apply(console, arguments);
    };
    var lastCount = -1;
    var stableSince = Date.now();
    timer = setInterval(function () {
      var elapsed = Date.now() - started;
      var count = 0;
      try { count = performance.getEntriesByType('resource').length; } catch (e) {}
      if (count !== lastCount) { lastCount = count; stableSince = Date.now(); }
      if (elapsed > 6000 && count >= 200 && Date.now() - stableSince > 2500) { hide(); return; }
      if (elapsed > 60000) {
        var tip = document.getElementById('web-loading-tip');
        if (tip) tip.textContent = '正在加载资源，网络较慢时可能需要几分钟，请耐心等待或稍后刷新重试…';
      }
    }, 400);
  })();
</script>
`;
html = html.replace("</body>", loadingScript + "</body>");

await fs.writeFile(htmlPath, html, "utf8");
if (!html.includes("<title>炉火不熄 · 超级打砖块</title>") || !html.includes('id="web-loading"') || !html.includes("P0 assets ready")) {
  throw new Error("Web release postprocess did not apply cleanly.");
}
console.log(JSON.stringify({ ok: true, htmlPath }, null, 2));
