# -*- coding: utf-8 -*-
"""
把 2026-12-19 素材判断数据渲染成单文件、带缩略图的交互式 HTML，供用户分类勾选并导出反馈。

用法：
  python scripts/asset-inventory/08-render-unused-assets-review.py
输入：
  docs/validation/evidence/2026-12-19-unused-asset-audit/asset-review-data.json
  game/assets/<rel> 下的素材图片
输出：
  docs/design/2026-12-19-素材使用与清理判断清单.html
"""
import base64
import hashlib
import html
import io
import json
import os
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
DATA_PATH = ROOT / "docs/validation/evidence/2026-12-19-unused-asset-audit/asset-review-data.json"
OUT_HTML = ROOT / "docs/design/2026-12-19-素材使用与清理判断清单.html"
TMP_THUMBS = Path(os.environ.get("TEMP", "C:/Users/yzywq/AppData/Local/Temp")) / "asset-audit" / "review-thumbs"
TMP_THUMBS.mkdir(parents=True, exist_ok=True)

doc = json.loads(DATA_PATH.read_text(encoding="utf-8"))
items = doc["items"]
meta = doc["meta"]


def esc(s):
    return html.escape(str(s if s is not None else ""), quote=True)


def fmt_bytes(n):
    if n >= 1024 * 1024:
        return "%.2f MB" % (n / 1024 / 1024)
    if n >= 1024:
        return "%.1f KB" % (n / 1024)
    return "%d B" % n


def thumb_data_uri(disk: Path, max_side=220, quality=72):
    if not disk.exists():
        return ""
    key = hashlib.md5(("%s|%s|%s|%s" % (str(disk), disk.stat().st_mtime, max_side, quality)).encode("utf-8")).hexdigest()
    cache = TMP_THUMBS / (key + ".webp")
    if not cache.exists():
        im = Image.open(disk)
        if im.mode in ("P", "LA", "RGBA", "PA"):
            im = im.convert("RGBA")
        else:
            im = im.convert("RGB")
        w, h = im.size
        if max(w, h) > max_side:
            im.thumbnail((max_side, max_side), Image.LANCZOS)
        buf = io.BytesIO()
        im.save(buf, "WEBP", quality=quality, method=4, alpha_quality=82)
        cache.write_bytes(buf.getvalue())
    raw = cache.read_bytes()
    return "data:image/webp;base64," + base64.b64encode(raw).decode("ascii")


for it in items:
    disk = ROOT / "game/assets" / it["rel"]
    it["img"] = thumb_data_uri(disk)
    if disk.exists():
        try:
            with Image.open(disk) as im:
                it["w"], it["h"] = im.size
        except Exception:
            it["w"], it["h"] = 0, 0
    it["disk"] = "game/assets/" + it["rel"]

payload = {"meta": meta, "items": items}
data_js = json.dumps(payload, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")

TEMPLATE = r"""<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>2026-12-19 《炉火不熄》素材使用与清理判断清单</title>
<style>
:root{--bg:#131218;--panel:#1e1c26;--panel2:#262330;--line:#383443;--gold:#f2c14e;--cream:#f0e7d6;--dim:#9a9285;--ok:#5ec27a;--warn:#e0913a;--gray:#8f9bb3;--bad:#d95b5b;--blue:#6aa9e0}
*{box-sizing:border-box}
html{scroll-behavior:smooth}
body{margin:0;background:var(--bg);color:var(--cream);font:14px/1.6 -apple-system,"Segoe UI","Microsoft YaHei",sans-serif;padding-bottom:96px}
.wrap{max-width:1400px;margin:0 auto;padding:24px 18px 40px}
h1{font-size:25px;color:var(--gold);margin:0 0 4px;letter-spacing:.5px}
.sub{color:var(--dim);font-size:13px}
.metaline{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0 16px;font:11px/1.5 Consolas,monospace;color:var(--dim)}
.metaline span{background:var(--panel);border:1px solid var(--line);border-radius:6px;padding:3px 9px}
.guide{background:linear-gradient(180deg,#231f18,#1d1a16);border:1px solid #4a3d24;border-left:3px solid var(--gold);border-radius:10px;padding:11px 15px;margin:0 0 14px;font-size:12.5px;color:#d9cfbd}
.guide b{color:var(--gold)}
.guide ol{margin:6px 0 0;padding-left:20px}
.guide li{margin:2px 0}
.kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(195px,1fr));gap:9px;margin:6px 0 14px}
.kpi{text-align:left;background:var(--panel);border:1px solid var(--line);border-radius:10px;padding:9px 11px;color:var(--cream);cursor:pointer;font:inherit;transition:.14s}
.kpi:hover{transform:translateY(-1px);border-color:var(--gold)}
.kpi.on{border-color:var(--gold);background:#272331}
.kpi .n{font-size:22px;font-weight:800;line-height:1.15}
.kpi .t{font-size:12px;font-weight:700;margin-top:1px;line-height:1.35}
.kpi .s{font-size:11px;color:var(--dim);margin-top:2px}
.kpi.k-obs .n{color:var(--ok)}.kpi.k-clean .n{color:var(--bad)}.kpi.k-med .n{color:var(--warn)}.kpi.k-keep .n{color:var(--blue)}.kpi.k-new .n{color:var(--ok)}.kpi.k-not .n{color:var(--gray)}
.tabs{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 8px}
.tab{border:1px solid var(--line);background:var(--panel);color:var(--cream);border-radius:999px;padding:5px 11px;font-size:12px;cursor:pointer;font-family:inherit}
.tab:hover{border-color:var(--gold)}
.tab.on{background:var(--gold);color:#1b1710;border-color:var(--gold);font-weight:700}
.toolbar{position:sticky;top:0;z-index:30;background:rgba(19,18,24,.95);backdrop-filter:blur(8px);border:1px solid var(--line);border-radius:11px;padding:8px 10px;display:flex;flex-wrap:wrap;gap:7px;align-items:center;margin-bottom:10px}
.search{flex:1;min-width:190px;background:#14131a;border:1px solid var(--line);color:var(--cream);border-radius:7px;padding:6px 10px;font:12.5px inherit;outline:none}
.search:focus,.sel:focus{border-color:var(--gold)}
.sel{background:#14131a;border:1px solid var(--line);color:var(--cream);border-radius:7px;padding:5px 8px;font:12px inherit;outline:none;max-width:260px}
.tbtn{border:1px solid var(--line);background:var(--panel);color:var(--cream);border-radius:7px;padding:4px 9px;font-size:11.5px;cursor:pointer;font-family:inherit}
.tbtn:hover{border-color:var(--gold)}
.tbtn.on{background:var(--gold);color:#1b1710;border-color:var(--gold);font-weight:700}
.tbtn.act-clean{border-color:#7a3c34}.tbtn.act-clean:hover{background:#5c2e28;border-color:var(--bad)}
.tbtn.act-keep{border-color:#2f5b45}.tbtn.act-keep:hover{background:#234535;border-color:var(--ok)}
.tbtn.bulk{background:#1a1822}
.count{font-size:12px;color:var(--dim);margin:2px 2px 10px;display:flex;flex-wrap:wrap;gap:12px;align-items:center}
.count b{color:var(--cream)}
.sec-head{margin:4px 0 10px}
.sec-head h2{font-size:18px;color:var(--gold);margin:0 0 3px}
.sec-head p{color:var(--dim);font-size:12.5px;margin:0}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(185px,1fr));gap:9px}
.card{background:var(--panel);border:1px solid var(--line);border-top:3px solid var(--line);border-radius:9px;padding:6px 6px 7px;display:flex;flex-direction:column;gap:4px;position:relative}
.card.k-obs{border-top-color:var(--ok)}
.card.k-clean{border-top-color:var(--bad)}
.card.k-med{border-top-color:var(--warn)}
.card.k-keep{border-top-color:var(--blue)}
.card.k-new{border-top-color:var(--ok)}
.card.k-not{border-top-color:var(--gray)}
.card.clean{border-color:#8c4037;box-shadow:0 0 0 1px rgba(217,91,91,.35) inset}
.card.keep{border-color:#2f6b4d}
.card.unsure{border-color:#4b4860}
.thumb{height:120px;border-radius:6px;background-color:#d9cdb6;background-image:linear-gradient(45deg,#c8baa0 25%,transparent 25%),linear-gradient(-45deg,#c8baa0 25%,transparent 25%),linear-gradient(45deg,transparent 75%,#c8baa0 75%),linear-gradient(-45deg,transparent 75%,#c8baa0 75%);background-size:12px 12px;background-position:0 0,0 6px,6px -6px,-6px 0;display:flex;align-items:center;justify-content:center;overflow:hidden;cursor:zoom-in;position:relative}
.thumb img{max-width:100%;max-height:100%;object-fit:contain;image-rendering:auto;display:block}
.thumb img.pix{image-rendering:pixelated}
.badge{position:absolute;left:4px;top:4px;font-size:10px;line-height:1.4;padding:1px 6px;border-radius:999px;background:rgba(19,18,24,.82);border:1px solid var(--line);color:var(--cream);max-width:calc(100% - 8px);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.b-clean{color:#ff9a90;border-color:#8c4037}.b-keep{color:#8fe4ad;border-color:#2f6b4d}.b-unsure{color:#d8cfc0;border-color:#5b5770}.b-locked{color:#8fe4ad;border-color:#2f6b4d}
.cname{font-size:12px;font-weight:700;line-height:1.35;word-break:break-all;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.cpath{font:10px/1.35 Consolas,monospace;color:var(--dim);word-break:break-all;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.cmeta{font-size:10.5px;color:var(--dim);display:flex;justify-content:space-between;gap:4px}
.reason{font-size:11px;color:#cfc5b4;line-height:1.42;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.reason.expand{-webkit-line-clamp:unset}
.obs-at{font-size:10px;color:#9dc6e6;line-height:1.4;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.dec{display:grid;grid-template-columns:1fr 1fr 1fr;gap:3px;margin-top:3px}
.dbtn{border:1px solid var(--line);background:#17151f;color:var(--dim);border-radius:5px;padding:3px 0;font-size:10.5px;cursor:pointer;font-family:inherit;line-height:1.35}
.dbtn:hover{color:var(--cream);border-color:var(--gold)}
.dbtn.on[data-d="clean"]{background:#5c2e28;color:#ffd9d4;border-color:#b75b4f;font-weight:700}
.dbtn.on[data-d="keep"]{background:#234535;color:#c9f5d5;border-color:#3d8a64;font-weight:700}
.dbtn.on[data-d="unsure"]{background:#3c3a52;color:#efe9ff;border-color:#7a76a0;font-weight:700}
.changed-tag{position:absolute;right:4px;top:4px;font-size:9.5px;padding:0 4px;border-radius:4px;background:#3c2a1d;color:#ffc27a;border:1px solid #7a5a34}
.locked-note{font-size:11px;color:#8a8377;border-top:1px dashed var(--line);padding-top:4px;margin-top:2px}
.empty{padding:36px;text-align:center;color:var(--dim);border:1px dashed var(--line);border-radius:10px}
.foot{position:fixed;left:0;right:0;bottom:0;z-index:40;background:rgba(16,15,21,.96);border-top:1px solid var(--line);backdrop-filter:blur(8px);padding:8px 14px;display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:center;font-size:12px}
.foot .pill{background:var(--panel);border:1px solid var(--line);border-radius:999px;padding:3px 10px}
.foot .pill b{color:var(--cream)}
.btn-gold{background:var(--gold);color:#1b1710;border:1px solid var(--gold);border-radius:8px;padding:6px 14px;font-weight:700;font-size:12.5px;cursor:pointer;font-family:inherit}
.btn-gold:hover{filter:brightness(1.08)}
.btn-line{background:var(--panel);color:var(--cream);border:1px solid var(--line);border-radius:8px;padding:6px 12px;font-size:12.5px;cursor:pointer;font-family:inherit}
.btn-line:hover{border-color:var(--gold)}
.ov{position:fixed;inset:0;background:rgba(6,6,10,.82);backdrop-filter:blur(4px);z-index:100;display:none;align-items:flex-start;justify-content:center;padding:28px 12px;overflow:auto}
.ov.on{display:flex}
.modal{background:#201d29;border:1px solid #4a4458;border-radius:13px;max-width:980px;width:100%;position:relative;box-shadow:0 24px 70px rgba(0,0,0,.6)}
.mclose{position:absolute;right:8px;top:7px;z-index:2;background:#17151f;border:1px solid var(--line);color:var(--cream);border-radius:7px;width:30px;height:30px;cursor:pointer;font-size:16px}
.mbody{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.05fr);gap:0}
.mimg{padding:20px;display:flex;align-items:center;justify-content:center;min-height:300px;background:#d9cdb6;background-image:linear-gradient(45deg,#c8baa0 25%,transparent 25%),linear-gradient(-45deg,#c8baa0 25%,transparent 25%),linear-gradient(45deg,transparent 75%,#c8baa0 75%),linear-gradient(-45deg,transparent 75%,#c8baa0 75%);background-size:16px 16px;background-position:0 0,0 8px,8px -8px,-8px 0;border-radius:13px 0 0 13px}
.mimg img{max-width:100%;max-height:66vh;object-fit:contain;display:block}
.mimg img.pix{image-rendering:pixelated}
.minfo{padding:18px 20px 16px}
.minfo h3{margin:0 34px 6px 0;font-size:17px;color:var(--gold);word-break:break-all}
.kv{display:grid;grid-template-columns:78px 1fr;gap:4px 8px;font-size:12px;margin:8px 0}
.kv .k{color:var(--dim)}
.kv .v{word-break:break-all}
.kv .v.mono{font-family:Consolas,monospace;font-size:11.5px}
.minfo .mreason{background:#191721;border:1px solid var(--line);border-radius:8px;padding:8px 10px;font-size:12px;color:#d6ccba;margin:8px 0}
.minfo .dec{max-width:360px;margin-top:10px}
.minfo .dec .dbtn{padding:6px 0;font-size:12px}
.fbmodal{max-width:900px}
.fbmodal .inner{padding:16px 18px 16px}
.fbmodal h3{margin:0 0 6px;color:var(--gold);font-size:18px}
.fbmodal .hint{color:var(--dim);font-size:12px;margin-bottom:8px}
.fbmodal textarea{width:100%;height:52vh;background:#14131a;color:var(--cream);border:1px solid var(--line);border-radius:9px;padding:10px;font:12px/1.55 Consolas,"Microsoft YaHei",monospace;outline:none;resize:vertical}
.fbrow{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px;align-items:center}
@media (max-width:720px){.mbody{grid-template-columns:1fr}.mimg{border-radius:13px 13px 0 0;min-height:180px}.mimg img{max-height:42vh}}
</style>
</head>
<body>
<div class="wrap">
  <h1 id="pageTitle"></h1>
  <div class="sub" id="pageSub"></div>
  <div class="metaline" id="metaLine"></div>
  <div class="guide" id="guideBox"></div>
  <div class="kpis" id="kpis"></div>
  <div class="tabs" id="tabs"></div>
  <div class="toolbar" id="toolbar">
    <input class="search" id="search" type="search" placeholder="搜索文件名 / 资源 id / 分组 / 理由…">
    <select class="sel" id="groupSel"></select>
    <select class="sel" id="filterSel">
      <option value="all">全部条目</option>
      <option value="changed">仅看与建议不同</option>
      <option value="clean">仅看：同意清理</option>
      <option value="keep">仅看：保留</option>
      <option value="unsure">仅看：待定</option>
    </select>
    <button class="tbtn bulk" id="bulkSuggest" type="button">当前筛选 → 按建议</button>
    <button class="tbtn act-clean" id="bulkClean" type="button">全部同意清理</button>
    <button class="tbtn act-keep" id="bulkKeep" type="button">全部保留</button>
    <button class="tbtn" id="bulkUnsure" type="button">全部待定</button>
  </div>
  <div class="count" id="countLine"></div>
  <div class="sec-head"><h2 id="secTitle"></h2><p id="secDesc"></p></div>
  <div class="grid" id="grid"></div>
  <div id="emptyBox" class="empty" style="display:none">当前筛选下没有条目。</div>
</div>
<div class="foot">
  <span class="pill">同意清理 <b id="footClean">0</b></span>
  <span class="pill">保留 <b id="footKeep">0</b></span>
  <span class="pill">待定 <b id="footUnsure">0</b></span>
  <span class="pill">与建议不同 <b id="footChanged">0</b></span>
  <button class="btn-line" id="resetBtn" type="button">全部恢复建议</button>
  <button class="btn-gold" id="feedbackBtn" type="button">生成 / 导出反馈</button>
</div>

<div class="ov" id="previewOv" role="dialog" aria-modal="true">
  <div class="modal">
    <button class="mclose" id="previewClose" type="button">×</button>
    <div class="mbody">
      <div class="mimg"><img id="pvImg" alt=""></div>
      <div class="minfo" id="pvInfo"></div>
    </div>
  </div>
</div>

<div class="ov" id="fbOv" role="dialog" aria-modal="true">
  <div class="modal fbmodal">
    <button class="mclose" id="fbClose" type="button">×</button>
    <div class="inner">
      <h3>素材清理反馈</h3>
      <div class="hint">下方文本已按当前勾选自动生成；可直接复制粘贴发回，或下载 TXT / JSON 文件发回。未改动项按页面建议预选值统计，与建议不同的项会标注“改选”。</div>
      <textarea id="fbText" spellcheck="false"></textarea>
      <div class="fbrow">
        <button class="btn-gold" id="fbCopy" type="button">复制反馈文本</button>
        <button class="btn-line" id="fbDlTxt" type="button">下载 TXT</button>
        <button class="btn-line" id="fbDlJson" type="button">下载 JSON</button>
        <span id="fbMsg" style="color:var(--dim);font-size:12px"></span>
      </div>
    </div>
  </div>
</div>

<script>
const DATA = __DATA__;
const SECTIONS = DATA.meta.sections;
const SECTION_BY_ID = Object.fromEntries(SECTIONS.map(s => [s.id, s]));
const ITEMS = DATA.items;
const ITEM_BY_REL = Object.fromEntries(ITEMS.map(it => [it.rel, it]));
const SUG_LABEL = { clean: "建议清理", keep: "建议保留", unsure: "待你判断", locked: "在用·无需处理" };
const DEC_LABEL = { clean: "同意清理", keep: "保留", unsure: "待定" };
const KIND_CLASS = { observed: "k-obs", "cleanup-high": "k-clean", "cleanup-medium": "k-med", "keep-state": "k-keep", "keep-new": "k-new", "notloaded-v05": "k-not", "notloaded-p0": "k-not", "notloaded-frames": "k-not" };
const decisions = {};
for (const it of ITEMS) if (it.suggestion !== "locked") decisions[it.rel] = it.suggestion || "unsure";
const state = { section: "cleanup-high", filter: "all", group: "", query: "" };

function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }
function fmtBytes(n) { if (n >= 1048576) return (n / 1048576).toFixed(2) + " MB"; if (n >= 1024) return (n / 1024).toFixed(1) + " KB"; return n + " B"; }
function sectionItems(id) { return ITEMS.filter(it => it.section === id); }
function isDecidable(it) { return it.suggestion !== "locked"; }
function sugLabel(it) { return SUG_LABEL[it.suggestion || "unsure"] || "待定"; }
function decOf(it) { return isDecidable(it) ? decisions[it.rel] : null; }
function isChanged(it) { return isDecidable(it) && decisions[it.rel] !== (it.suggestion || "unsure"); }

function computeCounts() {
  const c = { clean: 0, keep: 0, unsure: 0, changed: 0, decidable: 0 };
  for (const it of ITEMS) {
    if (!isDecidable(it)) continue;
    c.decidable++;
    c[decisions[it.rel]]++;
    if (isChanged(it)) c.changed++;
  }
  return c;
}

function renderHeader() {
  const m = DATA.meta;
  document.getElementById("pageTitle").textContent = "《炉火不熄》素材使用与清理判断清单";
  document.getElementById("pageSub").textContent = "2026-12-19 最新构建实跑对照 · 分类勾选后导出反馈给 AI 执行清理（本轮页面只做判断，不会改文件）";
  const chips = [
    "构建：web-mobile;debug=true（12-19 重建，14s）",
    "实跑：61 检查点 / 29 战斗 / 57 截图 / 0 报错 / 0 异常",
    "浏览器：" + m.trace.browser + " · 390×844@2x（非物理真机）",
    "包内图片：" + m.totals.bundleImages + " 张",
    "启动加载：" + m.totals.loadedFiles + " 张 / " + fmtBytes(m.totals.loadedBytes),
    "直接不加载：" + m.totals.notLoadedFiles + " 张 / " + fmtBytes(m.totals.notLoadedBytes),
    "12-19 实跑在用：154 张（页面最后可对照）"
  ];
  document.getElementById("metaLine").innerHTML = chips.map(t => "<span>" + esc(t) + "</span>").join("");
  document.getElementById("guideBox").innerHTML =
    "<b>怎么用（3 步）：</b><ol>" +
    "<li><b>选分类</b>：顶部卡片或标签切换“在用 / 第一类 / 第二类 / 第三类 / 第四类 / 直接不加载”；</li>" +
    "<li><b>逐项或批量勾选</b>：每张卡片都带图片与建议，默认已按建议预选（第一类预选“同意清理”，第二类与直接不加载预选“待定”，第三/四类预选“保留”）；可点图片放大看，也可用工具栏的“全部同意清理 / 保留 / 待定 / 按建议”批量设置当前筛选；</li>" +
    "<li><b>导出反馈</b>：点右下角“生成 / 导出反馈”，复制文本或下载 TXT / JSON 发回即可。</li></ol>";
}

function renderKpis() {
  const box = document.getElementById("kpis");
  box.innerHTML = SECTIONS.map(s => {
    const list = sectionItems(s.id);
    const bytes = list.reduce((a, b) => a + b.bytes, 0);
    const shortTitle = s.title.replace("加载但未使用 · ", "加载未用 · ");
    return '<button type="button" class="kpi ' + KIND_CLASS[s.id] + (s.id === state.section ? " on" : "") + '" data-sec="' + esc(s.id) + '">' +
      '<div class="n">' + list.length + '</div><div class="t">' + esc(shortTitle) + '</div><div class="s">' + fmtBytes(bytes) + '</div></button>';
  }).join("");
}

function renderTabs() {
  const box = document.getElementById("tabs");
  box.innerHTML = SECTIONS.map(s => {
    const n = sectionItems(s.id).length;
    const label = s.title.split("（")[0].replace("加载但未使用 · ", "");
    return '<button type="button" class="tab' + (s.id === state.section ? " on" : "") + '" data-sec="' + esc(s.id) + '">' + esc(label) + ' <b>' + n + '</b></button>';
  }).join("");
}

function setSection(id) {
  state.section = id;
  state.group = "";
  state.query = "";
  state.filter = "all";
  const search = document.getElementById("search");
  if (search) search.value = "";
  document.getElementById("filterSel").value = "all";
  renderKpis();
  renderTabs();
  renderGroupSelect();
  renderCards();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function renderGroupSelect() {
  const sel = document.getElementById("groupSel");
  const counts = {};
  for (const it of sectionItems(state.section)) counts[it.group] = (counts[it.group] || 0) + 1;
  const groups = Object.entries(counts).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  sel.innerHTML = '<option value="">全部分组（' + sectionItems(state.section).length + '）</option>' +
    groups.map(([g, n]) => '<option value="' + esc(g) + '">' + esc(g) + '（' + n + '）</option>').join("");
  sel.value = state.group;
}

function visibleItems() {
  const q = state.query.trim().toLowerCase();
  return sectionItems(state.section).filter(it => {
    if (state.group && it.group !== state.group) return false;
    if (state.filter === "changed" && !isChanged(it)) return false;
    if ((state.filter === "clean" || state.filter === "keep" || state.filter === "unsure") && decisions[it.rel] !== state.filter) return false;
    if (q) {
      const hay = (it.rel + " " + it.name + " " + it.group + " " + (it.ids || []).join(" ") + " " + it.reason).toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

function cardHtml(it) {
  const dec = decOf(it);
  const changed = isChanged(it);
  const pix = it.w && it.h && Math.max(it.w, it.h) <= 192 ? " pix" : "";
  const changedTag = changed ? '<span class="changed-tag" title="与页面建议不同">改选</span>' : "";
  const badgeCls = it.observed ? "b-locked" : dec === "clean" ? "b-clean" : dec === "keep" ? "b-keep" : "b-unsure";
  const badgeText = it.observed ? "在用 · 无需处理" : (sugLabel(it) + (changed ? " → 已改选" : ""));
  let body = "";
  if (it.observed) {
    const at = (it.observedAt || []).slice(0, 4).join(" · ");
    body = '<div class="obs-at" title="' + esc((it.observedAt || []).join(" · ")) + '">实跑出现：' + esc(at || "—") + '</div>' +
      '<div class="locked-note">12-19 实跑确认在用</div>';
  } else {
    body = '<div class="dec" data-rel="' + esc(it.rel) + '">' +
      ["clean", "keep", "unsure"].map(d => '<button type="button" class="dbtn' + (dec === d ? " on" : "") + '" data-d="' + d + '">' + DEC_LABEL[d] + '</button>').join("") +
      '</div>';
  }
  return '<article class="card ' + KIND_CLASS[it.section] + (dec ? " " + dec : "") + (changed ? " changed" : "") + '" data-rel="' + esc(it.rel) + '">' +
    changedTag +
    '<div class="thumb" data-open="' + esc(it.rel) + '" title="点击放大看：' + esc(it.rel) + '">' +
      (it.img ? '<img loading="lazy" class="' + pix.trim() + '" src="' + it.img + '" alt="' + esc(it.name) + '">' : '<span style="color:#555;font-size:11px">无法预览</span>') +
      '<span class="badge ' + badgeCls + '">' + esc(badgeText) + '</span>' +
    '</div>' +
    '<div class="cname" title="' + esc((it.ids || []).join(" / ") || it.rel) + '">' + esc(it.name) + '</div>' +
    '<div class="cpath" title="' + esc(it.disk) + '">' + esc(it.rel) + '</div>' +
    '<div class="cmeta"><span>' + fmtBytes(it.bytes) + (it.w ? " · " + it.w + "×" + it.h : "") + '</span><span>' + esc(it.group) + '</span></div>' +
    '<div class="reason" title="' + esc(it.reason) + '">' + esc(it.reason) + '</div>' +
    body +
  '</article>';
}

function renderCards() {
  const sec = SECTION_BY_ID[state.section];
  document.getElementById("secTitle").textContent = sec.title + "（" + sectionItems(sec.id).length + " 张）";
  document.getElementById("secDesc").textContent = sec.desc;
  const list = visibleItems();
  const grid = document.getElementById("grid");
  grid.innerHTML = list.map(cardHtml).join("");
  document.getElementById("emptyBox").style.display = list.length ? "none" : "block";
  updateCountLine();
  updateFoot();
}

function updateCountLine() {
  const all = sectionItems(state.section);
  const vis = visibleItems();
  const decidable = all.filter(isDecidable);
  const c = { clean: 0, keep: 0, unsure: 0, changed: 0 };
  for (const it of decidable) { c[decisions[it.rel]]++; if (isChanged(it)) c.changed++; }
  let line = "当前显示 <b>" + vis.length + "</b> / 本类共 <b>" + all.length + "</b> 张";
  if (decidable.length) line += "；本类已选：同意清理 <b>" + c.clean + "</b> · 保留 <b>" + c.keep + "</b> · 待定 <b>" + c.unsure + "</b>（与建议不同 <b>" + c.changed + "</b>）";
  else line += "；本类为在用对照，无需勾选";
  // add section-specific extra hint
  if (state.section === "cleanup-medium") line += "；建议复核后再清理，默认待定";
  if (state.section.startsWith("notloaded")) line += "；清理可减小包体，但需同步改测试/分包配置";
  document.getElementById("countLine").innerHTML = line;
}

function updateFoot() {
  const c = computeCounts();
  document.getElementById("footClean").textContent = c.clean;
  document.getElementById("footKeep").textContent = c.keep;
  document.getElementById("footUnsure").textContent = c.unsure;
  document.getElementById("footChanged").textContent = c.changed;
}

function setDecision(rel, d) {
  const it = ITEM_BY_REL[rel];
  if (!it || !isDecidable(it)) return;
  decisions[rel] = d;
  document.querySelectorAll('.dec[data-rel="' + cssEscape(rel) + '"] .dbtn').forEach(b => b.classList.toggle("on", b.dataset.d === d));
  const card = document.querySelector('.card[data-rel="' + cssEscape(rel) + '"]');
  if (card) {
    card.classList.remove("clean", "keep", "unsure");
    card.classList.add(d);
    card.classList.toggle("changed", isChanged(it));
    const tag = card.querySelector(".changed-tag");
    if (isChanged(it)) { if (!tag) { const s = document.createElement("span"); s.className = "changed-tag"; s.textContent = "改选"; card.insertBefore(s, card.firstChild); } }
    else if (tag) tag.remove();
    const badge = card.querySelector(".badge");
    if (badge) { badge.textContent = sugLabel(it) + (isChanged(it) ? " → 已改选" : ""); }
  }
  updateCountLine();
  updateFoot();
  if (!document.getElementById("previewOv").classList.contains("on")) return;
  const modalDec = document.querySelector('.minfo .dec[data-rel="' + cssEscape(rel) + '"]');
  if (modalDec) modalDec.querySelectorAll(".dbtn").forEach(b => b.classList.toggle("on", b.dataset.d === d));
}

function cssEscape(s) { return window.CSS && CSS.escape ? CSS.escape(s) : String(s).replace(/["\\]/g, "\\$&"); }

function applyBulk(mode) {
  const sec = SECTION_BY_ID[state.section];
  if (sec.id === "observed") { flashMsg("正在使用的素材无需勾选"); return; }
  const list = visibleItems().filter(isDecidable);
  if (!list.length) { flashMsg("当前筛选下没有可勾选项"); return; }
  for (const it of list) decisions[it.rel] = mode === "suggest" ? (it.suggestion || "unsure") : mode;
  renderCards();
  flashMsg("已将当前筛选的 " + list.length + " 项设为：" + (mode === "suggest" ? "按建议" : DEC_LABEL[mode]));
}

let flashTimer = null;
function flashMsg(text) {
  let el = document.getElementById("flashMsg");
  if (!el) { el = document.createElement("span"); el.id = "flashMsg"; el.style.cssText = "color:var(--gold);font-size:12px;margin-left:6px"; document.getElementById("countLine").appendChild(el); }
  el.textContent = text;
  clearTimeout(flashTimer);
  flashTimer = setTimeout(() => { if (el) el.textContent = ""; }, 2600);
}

function openPreview(rel) {
  const it = ITEM_BY_REL[rel];
  if (!it) return;
  const img = document.getElementById("pvImg");
  img.src = it.img || "";
  img.className = it.w && it.h && Math.max(it.w, it.h) <= 192 ? "pix" : "";
  img.alt = it.name;
  const dec = decOf(it);
  const changed = isChanged(it);
  let decHtml = "";
  if (isDecidable(it)) {
    decHtml = '<div class="dec" data-rel="' + esc(it.rel) + '">' +
      ["clean", "keep", "unsure"].map(d => '<button type="button" class="dbtn' + (dec === d ? " on" : "") + '" data-d="' + d + '">' + DEC_LABEL[d] + '</button>').join("") + '</div>';
  } else {
    decHtml = '<div class="locked-note">12-19 实跑确认在用，无需处理</div>';
  }
  const obs = it.observed ? '<div class="kv"><div class="k">实跑出现</div><div class="v">' + esc((it.observedAt || []).join(" · ")) + '</div></div>' : '';
  document.getElementById("pvInfo").innerHTML =
    '<h3>' + esc(it.name) + '</h3>' +
    '<div class="kv">' +
      '<div class="k">文件</div><div class="v mono">' + esc(it.disk) + '</div>' +
      '<div class="k">资源 id</div><div class="v mono">' + esc((it.ids || []).join(" / ") || "（未登记）") + '</div>' +
      '<div class="k">大小/尺寸</div><div class="v">' + fmtBytes(it.bytes) + (it.w ? " · " + it.w + "×" + it.h : "") + '</div>' +
      '<div class="k">分类</div><div class="v">' + esc(SECTION_BY_ID[it.section].title) + '</div>' +
      '<div class="k">分组</div><div class="v">' + esc(it.group) + '</div>' +
      '<div class="k">页面建议</div><div class="v">' + esc(sugLabel(it)) + (changed ? "（你已改选为：" + DEC_LABEL[dec] + "）" : "") + '</div>' +
      obs +
    '</div>' +
    '<div class="mreason">' + esc(it.reason) + '</div>' +
    decHtml;
  document.getElementById("previewOv").classList.add("on");
}

function buildFeedbackText() {
  const now = new Date().toLocaleString("zh-CN", { hour12: false });
  const lines = [];
  lines.push("《炉火不熄》素材清理反馈");
  lines.push("生成时间：" + now);
  lines.push("页面：docs/design/2026-12-19-素材使用与清理判断清单.html");
  lines.push("页面数据：2026-12-19 最新 web-mobile 调试包实跑（非物理真机）");
  lines.push("说明：未改动的项按页面建议预选值统计；带“*改选”的项与页面建议不同。");
  lines.push("");
  lines.push("【总览】");
  for (const s of SECTIONS) {
    const list = sectionItems(s.id);
    if (s.id === "observed") { lines.push("● 正在使用（无需处理）：" + list.length + " 张"); continue; }
    const c = { clean: 0, keep: 0, unsure: 0, changed: 0 };
    for (const it of list) if (isDecidable(it)) { c[decisions[it.rel]]++; if (isChanged(it)) c.changed++; }
    lines.push("● " + s.title + "：共 " + list.length + " 张 → 同意清理 " + c.clean + " · 保留 " + c.keep + " · 待定 " + c.unsure + "（与建议不同 " + c.changed + "）");
  }
  lines.push("");
  lines.push("【逐类选择明细】");
  for (const s of SECTIONS) {
    if (s.id === "observed") continue;
    const list = sectionItems(s.id);
    lines.push("");
    lines.push("■ " + s.title);
    for (const d of ["clean", "keep", "unsure"]) {
      const arr = list.filter(it => decisions[it.rel] === d);
      lines.push("  " + DEC_LABEL[d] + "（" + arr.length + " 张）：");
      if (!arr.length) continue;
      for (const it of arr) lines.push("    - " + it.rel + (isChanged(it) ? " *改选" : ""));
    }
  }
  lines.push("");
  lines.push("【补充说明】（可在此行后补充你的其他想法）");
  lines.push("");
  return lines.join("\n");
}

function buildFeedbackJson() {
  const byRel = {};
  for (const it of ITEMS) {
    if (!isDecidable(it)) continue;
    byRel[it.rel] = { decision: decisions[it.rel], suggestion: it.suggestion || "unsure", changed: isChanged(it), section: it.section, bytes: it.bytes };
  }
  return JSON.stringify({
    title: "《炉火不熄》素材清理反馈",
    generatedAt: new Date().toISOString(),
    source: "docs/design/2026-12-19-素材使用与清理判断清单.html",
    counts: computeCounts(),
    decisions: byRel
  }, null, 2);
}

function openFeedback() {
  document.getElementById("fbText").value = buildFeedbackText();
  document.getElementById("fbMsg").textContent = "";
  document.getElementById("fbOv").classList.add("on");
}

function download(filename, text, mime) {
  const blob = new Blob([text], { type: mime || "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

function copyFeedback() {
  const ta = document.getElementById("fbText");
  ta.focus(); ta.select();
  let ok = false;
  try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
  if (!ok && navigator.clipboard) {
    navigator.clipboard.writeText(ta.value).then(() => { document.getElementById("fbMsg").textContent = "已复制到剪贴板"; }).catch(() => { document.getElementById("fbMsg").textContent = "请手动全选复制（Ctrl+C）"; });
    return;
  }
  document.getElementById("fbMsg").textContent = ok ? "已复制到剪贴板" : "请手动全选复制（Ctrl+C）";
}

// events
document.getElementById("kpis").addEventListener("click", e => { const b = e.target.closest("[data-sec]"); if (b) setSection(b.dataset.sec); });
document.getElementById("tabs").addEventListener("click", e => { const b = e.target.closest("[data-sec]"); if (b) setSection(b.dataset.sec); });
document.getElementById("groupSel").addEventListener("change", e => { state.group = e.target.value; renderCards(); });
document.getElementById("filterSel").addEventListener("change", e => { state.filter = e.target.value; renderCards(); });
let searchTimer = null;
document.getElementById("search").addEventListener("input", e => { clearTimeout(searchTimer); searchTimer = setTimeout(() => { state.query = e.target.value || ""; renderCards(); }, 140); });
document.getElementById("bulkSuggest").addEventListener("click", () => applyBulk("suggest"));
document.getElementById("bulkClean").addEventListener("click", () => applyBulk("clean"));
document.getElementById("bulkKeep").addEventListener("click", () => applyBulk("keep"));
document.getElementById("bulkUnsure").addEventListener("click", () => applyBulk("unsure"));
document.getElementById("grid").addEventListener("click", e => {
  const btn = e.target.closest(".dbtn");
  if (btn) { const dec = btn.closest(".dec"); setDecision(dec.dataset.rel, btn.dataset.d); return; }
  const thumb = e.target.closest("[data-open]");
  if (thumb) openPreview(thumb.dataset.open);
});
document.getElementById("pvInfo").addEventListener("click", e => {
  const btn = e.target.closest(".dbtn");
  if (btn) { const dec = btn.closest(".dec"); setDecision(dec.dataset.rel, btn.dataset.d); openPreview(dec.dataset.rel); }
});
document.getElementById("pvInfo").addEventListener("click", e => {
  // clicking outside decision doesn't matter; placeholder
});
document.getElementById("previewClose").addEventListener("click", () => document.getElementById("previewOv").classList.remove("on"));
document.getElementById("previewOv").addEventListener("click", e => { if (e.target.id === "previewOv") document.getElementById("previewOv").classList.remove("on"); });
document.getElementById("fbClose").addEventListener("click", () => document.getElementById("fbOv").classList.remove("on"));
document.getElementById("fbOv").addEventListener("click", e => { if (e.target.id === "fbOv") document.getElementById("fbOv").classList.remove("on"); });
document.getElementById("feedbackBtn").addEventListener("click", openFeedback);
document.getElementById("resetBtn").addEventListener("click", () => {
  if (!confirm("确定把所有选择恢复成页面建议吗？")) return;
  for (const it of ITEMS) if (isDecidable(it)) decisions[it.rel] = it.suggestion || "unsure";
  renderCards();
  flashMsg("已全部恢复为页面建议");
});
document.getElementById("fbCopy").addEventListener("click", copyFeedback);
document.getElementById("fbDlTxt").addEventListener("click", () => download("素材清理反馈-2026-12-19.txt", document.getElementById("fbText").value));
document.getElementById("fbDlJson").addEventListener("click", () => download("素材清理反馈-2026-12-19.json", buildFeedbackJson(), "application/json;charset=utf-8"));
document.addEventListener("keydown", e => {
  if (e.key === "Escape") { document.getElementById("previewOv").classList.remove("on"); document.getElementById("fbOv").classList.remove("on"); }
});

// init
renderHeader();
renderKpis();
renderTabs();
renderGroupSelect();
renderCards();
</script>
</body>
</html>
"""

html_out = TEMPLATE.replace("__DATA__", data_js)
OUT_HTML.write_text(html_out, encoding="utf-8")
size_mb = OUT_HTML.stat().st_size / 1024 / 1024
print("items=%d html=%.2f MB -> %s" % (len(items), size_mb, OUT_HTML))
