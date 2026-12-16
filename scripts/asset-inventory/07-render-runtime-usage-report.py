# -*- coding: utf-8 -*-
"""
把 usage-analysis.json 渲染成单文件、带缩略图的运行时素材使用清单 HTML。
用法：py -3 scripts/asset-inventory/07-render-runtime-usage-report.py
输出：
  docs/design/2026-12-15-运行时素材使用清单.html
  docs/validation/2026-12-15-runtime-asset-usage-report.md
功能：
  1) 每张卡片明确标注实跑结论（游戏实跑在用 / 未见·已登记 / 未见·仅打包 / 未进包），
     弹窗内附实跑画面截图与出现位置；
  2) 按来源分组（同一份原图 / 同一生成批次）展示：原图、提示词、切割处理结果，
     并在顶部提供“来源分类”筛选。
"""
import base64, hashlib, io, json, os, sys, time
from pathlib import Path
from PIL import Image

MAIN = Path(os.environ.get("MAIN_ROOT", "D:/ccproject/douyin-minigame-competition"))
MVP = Path(os.environ.get("FURNACE_MVP", "D:/ccproject/douyin-minigame-competition-mvp"))
BACKUP = Path(os.environ.get("BACKUP_ROOT", "D:/ccproject/douyin-minigame-competition-backups/2026-12-13-233003"))
ANALYSIS = MAIN / "_temp/asset-trace-v2/usage-analysis.json"
THUMB_DIR = MAIN / "_temp/asset-trace-v2/thumbs_v2"
SHOT_DIR = MVP / "docs/validation/evidence/2026-12-15-runtime-asset-trace/shots"
OUT_HTML = MAIN / "docs/design/2026-12-15-运行时素材使用清单.html"
OUT_MD = MAIN / "docs/validation/2026-12-15-runtime-asset-usage-report.md"
THUMB_DIR.mkdir(parents=True, exist_ok=True)

doc = json.loads(ANALYSIS.read_text(encoding="utf-8"))
S = doc["summary"]
files = doc["files"]
meta = doc["meta"]
GROUPS_META = json.loads((MAIN / "scripts/asset-inventory/source-groups.json").read_text(encoding="utf-8"))["groups"]
META_BY_ID = {g["id"]: g for g in GROUPS_META}
SUMMARY_BY_ID = {g["id"]: g for g in doc.get("sourceGroups", [])}
ROOTS = {"MAIN": MAIN, "MVP": MVP, "BACKUP": BACKUP}


def esc(s):
    return (str(s if s is not None else "")
            .replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace('"', "&quot;"))


def data_uri(raw: bytes, mime: str) -> str:
    return "data:%s;base64,%s" % (mime, base64.b64encode(raw).decode("ascii"))


thumb_cache = {}


def thumb_uri(disk: str, max_side: int = 144, quality: int = 78) -> str:
    if not disk or not os.path.exists(disk):
        return ""
    key = (disk, os.path.getmtime(disk), max_side, quality)
    if key in thumb_cache:
        return thumb_cache[key]
    cache_file = THUMB_DIR / (hashlib.md5((disk + "|" + str(os.path.getmtime(disk)) + "|" + str(max_side) + "|" + str(quality)).encode("utf-8")).hexdigest() + ".webp")
    if not cache_file.exists():
        im = Image.open(disk)
        if im.mode in ("P", "LA", "RGBA", "PA"):
            im = im.convert("RGBA")
        else:
            im = im.convert("RGB")
        if max(im.size) > max_side:
            im.thumbnail((max_side, max_side), Image.LANCZOS)
        buf = io.BytesIO()
        im.save(buf, "WEBP", quality=quality, method=4, alpha_quality=85)
        cache_file.write_bytes(buf.getvalue())
    uri = data_uri(cache_file.read_bytes(), "image/webp")
    thumb_cache[key] = uri
    return uri


img_cache = {}


def img_uri(path: Path, max_w: int = 820, quality: int = 70) -> str:
    """原图/接触表/源图缩略图（按宽度缩放，WebP 内嵌）。"""
    if not path or not path.exists():
        return ""
    key = (str(path), os.path.getmtime(path), max_w, quality)
    if key in img_cache:
        return img_cache[key]
    cache_file = THUMB_DIR / (hashlib.md5(("SRC|" + str(path) + "|" + str(os.path.getmtime(path)) + "|" + str(max_w) + "|" + str(quality)).encode("utf-8")).hexdigest() + "_src.webp")
    if not cache_file.exists():
        im = Image.open(path)
        if im.mode in ("P", "LA", "RGBA", "PA"):
            im = im.convert("RGBA")
        else:
            im = im.convert("RGB")
        if im.width > max_w:
            h = max(1, int(round(im.height * max_w / im.width)))
            im = im.resize((max_w, h), Image.LANCZOS)
        buf = io.BytesIO()
        im.save(buf, "WEBP", quality=quality, method=4, alpha_quality=88)
        cache_file.write_bytes(buf.getvalue())
    uri = data_uri(cache_file.read_bytes(), "image/webp")
    img_cache[key] = uri
    return uri


def shot_uri(shot: str, max_w: int, quality: int = 66) -> str:
    if not shot:
        return ""
    p = SHOT_DIR / shot.split("/")[-1]
    if not p.exists():
        return ""
    cache = THUMB_DIR / (hashlib.md5((shot + "|" + str(os.path.getmtime(p)) + "|" + str(max_w) + "|" + str(quality)).encode()).hexdigest() + "_s.jpg")
    if not cache.exists():
        im = Image.open(p).convert("RGB")
        if im.width > max_w:
            h = max(1, int(round(im.height * max_w / im.width)))
            im = im.resize((max_w, h), Image.LANCZOS)
        buf = io.BytesIO()
        im.save(buf, "JPEG", quality=quality, optimize=True)
        cache.write_bytes(buf.getvalue())
    return data_uri(cache.read_bytes(), "image/jpeg")


STATUS_ORDER = {"observed": 0, "unseen-registered": 1, "unseen-bundled": 2, "not-bundled": 3}
STATUS_LABEL = {
    "observed": "游戏实跑在用",
    "unseen-registered": "实跑未见 · 已登记",
    "unseen-bundled": "实跑未见 · 仅打包",
    "not-bundled": "未进运行包",
}
STATUS_SHORT = {
    "observed": "游戏实跑在用",
    "unseen-registered": "未见·已登记",
    "unseen-bundled": "未见·仅打包",
    "not-bundled": "未进包",
}
STATUS_CLASS = {"observed": "st-obs", "unseen-registered": "st-ureg", "unseen-bundled": "st-ubun", "not-bundled": "st-nb"}

# 卡片显示名覆盖：把“老火钳动画雪碧图”这类不易识别但与画面直接对应的素材写清楚
DISPLAY_NAME_OVERRIDE = {
    "v05/core/A02/sprite-sheet.png": "战斗挡板 · 老火钳动画雪碧图（A02）",
    "v05/core/A03/sprite-sheet.png": "战斗挡板皮肤雪碧图（A03）",
}
# 画面关键词（供搜索“砖块 / 弹珠 / 挡板 / 炉核”能搜到对应素材，哪怕它们实跑未用）
ROLE_KEYWORDS = [
    ("v05/core/A02/", "挡板 弹板 paddle 老火钳 战斗挡板"),
    ("v05/core/A03/", "挡板 弹板 paddle 皮肤 战斗挡板"),
    ("v05/core/A09/", "炉核 炼器核心 core"),
    ("v05/formal/b12-combat/brick-", "砖块 砖 brick 料砖 夹灰器坯 火眼 回弹 护盾 官模"),
    ("v05/formal/b12-combat/core-", "炉核 炼器核心 core"),
    ("v05/formal/b12-combat/paddle-", "挡板 paddle"),
    ("v05/formal/b12-combat/ball-", "弹珠 余火球 ball"),
    ("v05/formal/b17/", "弹珠 余火球 ball"),
    ("v05/formal/b18/fx-paddle-", "挡板特效 paddle fx"),
    ("v05/formal/b18/paddle-", "挡板 paddle"),
    ("v05/formal/b18/", "挡板 paddle"),
]


def fmt_kb(n):
    if n >= 1024 * 1024:
        return "%.2f MB" % (n / 1024 / 1024)
    return "%.1f KB" % (n / 1024) if n >= 1024 else "%d B" % n


def base_name(f):
    rel = f.get("rel") or ""
    if rel in DISPLAY_NAME_OVERRIDE:
        return DISPLAY_NAME_OVERRIDE[rel]
    inv = f.get("inventory")
    if inv and inv.get("name"):
        if rel.startswith("v05/core/") and rel.endswith("/sprite-sheet.png"):
            return inv["name"] + " · 动画雪碧图"
        if rel.startswith("v05/core/") and "/frames/" in rel:
            return inv["name"] + " · 单帧"
        return inv["name"]
    return f["path"].split("/")[-1]


def role_keywords(f):
    rel = f.get("rel") or ""
    out = []
    for prefix, kws in ROLE_KEYWORDS:
        if rel.startswith(prefix):
            out.append(kws)
    return " ".join(out)


def sub_name(f):
    inv = f.get("inventory")
    base = os.path.basename(f["path"])
    if inv and inv.get("name") and inv["name"] != base:
        return (f["bundle"] + " / " + os.path.dirname(f["path"])) if os.path.dirname(f["path"]) else f["bundle"]
    d = os.path.dirname(f["path"])
    return (f["bundle"] + " / " + d) if d else f["bundle"]


# ---- 分组 ----
observed = [f for f in files if f["status"] == "observed"]
unseen_reg = [f for f in files if f["status"] == "unseen-registered"]
unseen_bun = [f for f in files if f["status"] == "unseen-bundled"]
not_bundled = [f for f in files if f["status"] == "not-bundled"]

GROUP_ORDER = ["P01 开场剧情", "P02 场景大厅", "P03 铺子", "P04 设置", "P05 场景订单", "P06 宝箱与装备", "P07 订单说明", "P08 选炉具", "P09 选砖阵", "P10 战斗", "P11 新手提示条", "P12 改炉三选一", "P13 Boss阶段提示", "P14 暂停", "P15 轻提示", "P16 结算", "P17 器物图鉴", "战斗实跑", "附加界面"]


def first_group(f):
    locs = f["visibleIn"] + f["drawnIn"]
    if not locs:
        return ""
    gs = [l["group"] for l in locs]
    for g in GROUP_ORDER:
        if g in gs:
            return g
    return gs[0]


def sort_key(f):
    g = first_group(f)
    gi = GROUP_ORDER.index(g) if g in GROUP_ORDER else 99
    return (STATUS_ORDER[f["status"]], gi, f["path"].lower())


def src_short(f):
    m = META_BY_ID.get(f.get("sourceGroup"), {})
    return m.get("short") or m.get("title") or ""


def card_html(f, show_thumb=True):
    name = base_name(f)
    st = f["status"]
    locs = f["visibleIn"] + f["drawnIn"]
    groups = []
    for l in locs:
        if l["group"] not in groups:
            groups.append(l["group"])
    occ = "".join('<span class="og">%s</span>' % esc(g) for g in groups[:2])
    more = '<span class="og more">+%d</span>' % (len(groups) - 2) if len(groups) > 2 else ""
    sub = ""
    if st == "observed":
        sub = '<span class="stsub">%s</span>' % ("屏显" if f["visibleIn"] else "仅绘制帧")
    uri = thumb_uri(f.get("disk"))
    img = '<img loading="lazy" decoding="async" src="%s" alt="%s">' % (uri, esc(name)) if uri else '<span class="noimg">无图</span>'
    inv = f.get("inventory") or {}
    search = " ".join(filter(None, [name, f["path"], inv.get("id"), " ".join(f.get("manifestIds") or []),
                                     " ".join(groups), STATUS_LABEL[st], STATUS_SHORT[st], src_short(f),
                                     inv.get("note"), role_keywords(f)])).lower()
    pill = '<span class="stpill %s">%s</span>%s' % (STATUS_CLASS[st], STATUS_SHORT[st], sub)
    return (
        '<article class="card %s" data-status="%s" data-src="%s" data-key="%s" data-search="%s" tabindex="0" role="button">'
        '<div class="thumb">%s%s</div>'
        '<div class="nm">%s</div>'
        '<div class="pth" title="%s">%s</div>'
        '<div class="foot"><span class="srcchip">%s</span><span class="occ">%s%s</span></div>'
        '</article>'
    ) % (STATUS_CLASS[st], st, esc(f.get("sourceGroup", "other")), esc(f["key"]), esc(search), img, pill,
         esc(name), esc(f["path"]), esc(sub_name(f)), esc(src_short(f)), occ, more)


def section_html(sid, title, desc, items, empty_msg="无"):
    grid = "".join(card_html(f) for f in items) if items else '<div class="empty">%s</div>' % empty_msg
    return (
        '<section class="sec" id="%s">'
        '<div class="sec-h"><h2>%s</h2><span class="cnt" data-total="%d">%d 张</span></div>'
        '<p class="sec-d">%s</p>'
        '<div class="grid">%s</div>'
        '</section>'
    ) % (sid, esc(title), len(items), len(items), esc(desc), grid)


files_sorted = sorted(observed, key=sort_key) + sorted(unseen_reg, key=sort_key) + sorted(unseen_bun, key=sort_key) + sorted(not_bundled, key=sort_key)

# ---- 来源分组数据 ----
group_files = {gid: [] for gid in META_BY_ID}
for f in files:
    gid = f.get("sourceGroup", "other")
    group_files.setdefault(gid, []).append(f)

group_js = {}
for g in GROUPS_META:
    gid = g["id"]
    s = SUMMARY_BY_ID.get(gid, {})
    sheets = []
    for sh in g.get("sheets", []):
        p = ROOTS.get(sh.get("root", "MAIN"), MAIN) / sh["path"]
        sheets.append({"label": sh.get("label", ""), "note": sh.get("note", ""), "uri": img_uri(p, 820, 70)})
    items = sorted(group_files.get(gid, []), key=sort_key)
    group_js[gid] = {
        "id": gid, "category": g.get("category", ""), "title": g.get("title", gid), "short": g.get("short", ""),
        "method": g.get("method", ""), "script": g.get("script", ""), "note": g.get("note", ""),
        "promptKind": g.get("promptKind", "none"), "promptTitle": g.get("promptTitle", ""), "promptText": g.get("promptText", ""),
        "sheets": sheets,
        "total": s.get("total", len(items)), "observed": s.get("observed", sum(1 for x in items if x["status"] == "observed")),
        "visible": s.get("visible", 0), "drawnOnly": s.get("drawnOnly", 0),
        "unseenRegistered": s.get("unseenRegistered", 0), "unseenBundled": s.get("unseenBundled", 0),
        "keys": [x["key"] for x in items],
    }

# ---- 卡片数据（弹窗用）----
card_data = {}
for f in files:
    locs = []
    seen_ids = set()
    for kind, arr in (("vis", f["visibleIn"]), ("draw", f["drawnIn"])):
        for l in arr:
            k = kind + ":" + l["id"]
            if k in seen_ids:
                continue
            seen_ids.add(k)
            locs.append({"kind": kind, "label": l["label"], "group": l["group"], "shot": l.get("shot")})
    gm = META_BY_ID.get(f.get("sourceGroup"), {})
    card_data[f["key"]] = {
        "name": base_name(f), "sub": sub_name(f), "path": f["path"], "bundle": f["bundle"], "rel": f["rel"],
        "status": f["status"], "statusLabel": STATUS_LABEL[f["status"]], "statusShort": STATUS_SHORT[f["status"]], "cls": STATUS_CLASS[f["status"]],
        "w": f.get("w"), "h": f.get("h"), "bytes": f.get("bytes"), "inManifest": f.get("inManifest"),
        "manifestIds": f.get("manifestIds") or [], "inventory": f.get("inventory"),
        "invNote": (f.get("inventory") or {}).get("note") or "", "role": role_keywords(f),
        "srcId": f.get("sourceGroup", "other"), "srcTitle": gm.get("title", ""), "srcShort": gm.get("short", ""),
        "locs": locs, "big": (thumb_uri(f.get("disk"), 360, 80) if max(f.get("w") or 0, f.get("h") or 0) > 220 else thumb_uri(f.get("disk"))),
    }

# ---- 实跑截图（全部 58 张，弹窗取证与截图墙共用一份内嵌数据）----
shot_map = {}
for c in doc["screens"]:
    if c.get("shot"):
        shot_map.setdefault(c["shot"], c["title"])
for b in doc["battles"]:
    if b.get("shot"):
        shot_map.setdefault(b["shot"], b["label"])
shot_set = sorted(shot_map.keys())
shots_js = {sh: shot_uri(sh, 460, 66) for sh in shot_set}
CURATED = ["shots/P01-home.jpg", "shots/P01-intro-2.jpg", "shots/P02-hub.jpg", "shots/P03-shop.jpg", "shots/P04-settings.jpg",
    "shots/P05-orders-lantern-street.jpg", "shots/P06-inventory-claimed.jpg", "shots/P07-order-lantern-street-1-light-hook.jpg",
    "shots/P07-order-boss.jpg", "shots/P08-tool-select.jpg", "shots/P09-layout-select.jpg",
    "shots/battle-scene-lantern-street-1-light-hook.jpg", "shots/battle-scene-ancient-temple-5-small-bronze-bell.jpg",
    "shots/battle-scene-embroidery-workshop-3-hand-mirror.jpg", "shots/battle-scene-ferry-crossing-5-anchor-hook.jpg",
    "shots/P11-tutorial-hint.jpg", "shots/P12-choice.jpg", "shots/P13-boss-intro.jpg", "shots/P14-pause.jpg", "shots/P15-notice.jpg",
    "shots/P16-settlement-success.jpg", "shots/P16-settlement-fail.jpg", "shots/P17-codex.jpg", "shots/P17-codex-fresh.jpg", "shots/X-guide.jpg"]
curated_ok = [c for c in CURATED if c in shot_map]
if len(curated_ok) < len(CURATED):
    for sh in shot_set:
        if sh not in curated_ok:
            curated_ok.append(sh)
        if len(curated_ok) >= len(CURATED):
            break
curated_js = [[sh, shot_map.get(sh, sh)] for sh in curated_ok]

# ---- 缩略图/截图 ----
status_kpis = [
    ("observed", "游戏实跑在用", S["observed"], "屏显 %d 张 · 仅绘制帧 %d 张（实测标注）" % (S["observedVisible"], S["observedDrawnOnly"])),
    ("unseen-registered", "实跑未见 · 已登记", S["unseenRegistered"], "启动会整包加载，但本次实跑没见到它显示"),
    ("unseen-bundled", "实跑未见 · 仅打包", S["unseenBundled"], "在运行包内但未登记，默认不会被加载"),
    ("not-bundled", "未进运行包", S["notBundled"], "磁盘上有、构建产物里没有，不占包体"),
]
kpi_top = (
    '<div class="kpis">'
    + "".join(
        '<button class="kpi %s" data-kfilter="%s"><div class="n">%d</div><div class="t">%s</div><div class="s">%s</div></button>'
        % (STATUS_CLASS[k], k, n, esc(t), esc(s)) for k, t, n, s in status_kpis)
    + '</div>'
)

# 战斗表
battle_rows = []
for b in doc["battles"]:
    states = " → ".join(s["state"] for s in (b.get("states") or [])) or "-"
    last = b.get("lastState") or "-"
    dur = b.get("gameSeconds") or 0
    shot = b.get("shot")
    shot_tag = '<a href="#" class="shotlink" data-shot="%s" data-title="%s">看截图</a>' % (esc(shot), esc(b["label"])) if shot else "-"
    battle_rows.append(
        "<tr><td>%s</td><td class='num'>%.0fs</td><td>%s</td><td>%s</td><td class='num'>%d / %d</td><td>%s</td></tr>"
        % (esc(b["label"]), dur, esc(states), esc(last), b.get("visible", 0), b.get("frames", 0), shot_tag)
    )

cp_rows = []
for c in doc["screens"]:
    shot = c.get("shot")
    shot_tag = '<a href="#" class="shotlink" data-shot="%s" data-title="%s">看截图</a>' % (esc(shot), esc(c["title"])) if shot else "-"
    cp_rows.append("<tr><td>%s</td><td>%s</td><td class='num'>%d / %d</td><td>%s</td></tr>" % (esc(c["title"]), esc(c.get("screen") or "-"), c.get("visible", 0), c.get("frames", 0), shot_tag))

# ---- 静态模板 ----
CSS = r"""
:root{--bg:#131218;--panel:#1e1c26;--panel2:#262330;--line:#383443;--gold:#f2c14e;--cream:#f0e7d6;--dim:#9a9285;--ok:#5ec27a;--warn:#e0913a;--gray:#8f9bb3;--bad:#d95b5b;--blue:#6aa9e0}
*{box-sizing:border-box}
html{scroll-behavior:smooth}
body{margin:0;background:var(--bg);color:var(--cream);font:14px/1.65 -apple-system,"Segoe UI","Microsoft YaHei",sans-serif}
.wrap{max-width:1280px;margin:0 auto;padding:28px 22px 80px}
h1{font-size:27px;color:var(--gold);margin:0 0 6px;letter-spacing:.5px}
.sub{color:var(--dim);font-size:13px;margin-bottom:10px}
.metaline{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0 20px;font:11px/1.6 Consolas,monospace;color:var(--dim)}
.metaline span{background:var(--panel);border:1px solid var(--line);border-radius:6px;padding:3px 9px}
.kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(215px,1fr));gap:12px;margin:6px 0 18px}
.kpi{text-align:left;background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:14px 16px;color:var(--cream);cursor:pointer;font:inherit;transition:.15s}
.kpi:hover{transform:translateY(-2px);border-color:var(--gold)}
.kpi .n{font-size:32px;font-weight:800;line-height:1.15}
.kpi .t{font-size:14px;font-weight:700;margin-top:2px}
.kpi .s{font-size:11.5px;color:var(--dim);margin-top:4px;line-height:1.5}
.kpi.st-obs .n{color:var(--ok)}.kpi.st-ureg .n{color:var(--warn)}.kpi.st-ubun .n{color:var(--gray)}.kpi.st-nb .n{color:var(--bad)}
.guide{background:linear-gradient(180deg,#231f18,#1d1a16);border:1px solid #4a3d24;border-left:3px solid var(--gold);border-radius:10px;padding:14px 18px;margin:6px 0 20px;font-size:13px;color:#d9cfbd}
.guide b{color:var(--gold)}
.guide ul{margin:6px 0 0;padding-left:18px}
.guide li{margin:3px 0}
.guide code,.mono{font-family:Consolas,monospace}
.baudit{background:linear-gradient(180deg,#1d2226,#181d21);border:1px solid #2f4a52;border-left:3px solid #5ec2d6;border-radius:10px;padding:12px 16px;margin:0 0 18px;font-size:12.5px;color:#cfe3e6}
.baudit>summary{cursor:pointer;color:#8fe0ef;font-weight:700;font-size:14.5px;outline:none}
.baudit .bdesc{color:#a9c4c9;margin:7px 0 10px;line-height:1.65}
.baudit code{font-family:Consolas,monospace;color:#a9c8f0}
.baudit table.audit td{vertical-align:top;font-size:12px;line-height:1.6}
.baudit table.audit td:first-child{white-space:nowrap;color:#f0e7d6}
.baudit table.audit b{color:#8fe0ef}
.auditbtns{display:flex;flex-direction:column;gap:5px;min-width:150px}
.auditbtns .btn{font-size:11.5px;padding:3px 8px;text-align:left}
.toolbar{position:sticky;top:0;z-index:30;background:rgba(19,18,24,.94);backdrop-filter:blur(8px);border:1px solid var(--line);border-radius:12px;padding:10px 12px;display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:8px}
.fbtn{border:1px solid var(--line);background:var(--panel);color:var(--cream);border-radius:999px;padding:5px 12px;font-size:12.5px;cursor:pointer;font-family:inherit}
.fbtn:hover{border-color:var(--gold)}
.fbtn.on{background:var(--gold);color:#1b1710;border-color:var(--gold);font-weight:700}
.tbrow{display:flex;flex-wrap:wrap;gap:8px;align-items:center;width:100%}
.tblab{font-size:12px;color:var(--dim)}
.sel{background:#14131a;border:1px solid var(--line);color:var(--cream);border-radius:8px;padding:6px 10px;font:12.5px inherit;outline:none;max-width:100%}
.sel:focus{border-color:var(--gold)}
.search{flex:1;min-width:190px;background:#14131a;border:1px solid var(--line);color:var(--cream);border-radius:8px;padding:7px 11px;font:13px inherit;outline:none}
.search:focus{border-color:var(--gold)}
.count{font-size:12px;color:var(--dim);margin:2px 2px 12px}
.sec{margin:26px 0 10px}
.sec-h{display:flex;align-items:baseline;gap:10px;border-bottom:1px solid var(--line);padding-bottom:7px;margin-bottom:5px}
.sec-h h2{font-size:19px;color:var(--gold);margin:0}
.cnt{font-size:12px;color:var(--dim)}
.sec-d{color:var(--dim);font-size:12.5px;margin:6px 0 12px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:11px}
.card{background:var(--panel);border:1px solid var(--line);border-radius:11px;padding:8px 8px 9px;cursor:pointer;display:flex;flex-direction:column;transition:.14s;position:relative;outline:none}
.card:hover,.card:focus{border-color:var(--gold);transform:translateY(-2px);box-shadow:0 6px 18px rgba(0,0,0,.35)}
.card[hidden]{display:none}
.card.st-obs{border-top:3px solid var(--ok)}
.card.st-ureg{border-top:3px solid var(--warn)}
.card.st-ubun{border-top:3px solid var(--gray)}
.card.st-nb{border-top:3px solid var(--bad);opacity:.92}
.thumb{height:122px;border-radius:8px;display:flex;align-items:center;justify-content:center;overflow:hidden;background:repeating-conic-gradient(#2a2833 0 25%,#23212b 0 50%) 0 0/16px 16px;margin-bottom:7px;position:relative}
.thumb img{max-width:100%;max-height:100%;object-fit:contain;image-rendering:pixelated;display:block}
.noimg{color:var(--dim);font-size:12px}
.stpill{position:absolute;left:4px;top:4px;font-size:10px;line-height:1.55;font-weight:800;border-radius:5px;padding:1px 6px;letter-spacing:.2px;box-shadow:0 1px 4px rgba(0,0,0,.4)}
.stpill.st-obs{background:#1f6b3a;color:#eafff0}
.stpill.st-ureg{background:#7a4a12;color:#fff1d9}
.stpill.st-ubun{background:#3a4354;color:#e2e9f5}
.stpill.st-nb{background:#7a2b2b;color:#ffe6e6}
.stsub{position:absolute;right:4px;top:4px;font-size:9.5px;line-height:1.55;font-weight:700;border-radius:5px;padding:1px 5px;background:#243247;color:#bcd6f7;box-shadow:0 1px 4px rgba(0,0,0,.4)}
.nm{font-size:12.5px;font-weight:650;line-height:1.4;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;min-height:2.7em}
.pth{font:10.5px/1.45 Consolas,monospace;color:var(--dim);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:2px}
.foot{display:flex;align-items:center;gap:4px;margin-top:6px;flex-wrap:wrap}
.srcchip{font-size:9.5px;color:#f2c14e;background:#2d2818;border:1px solid #4d4123;border-radius:4px;padding:0 4px;line-height:1.6;white-space:nowrap;max-width:100%;overflow:hidden;text-overflow:ellipsis}
.occ{display:flex;gap:3px;flex-wrap:wrap}
.og{font-size:9.5px;color:#cfc5b4;background:#2c2a35;border:1px solid #3d3949;border-radius:4px;padding:0 4px;line-height:1.6;white-space:nowrap;max-width:100%;overflow:hidden;text-overflow:ellipsis}
.og.more{color:var(--gold)}
.empty{color:var(--dim);font-size:13px;padding:14px}
/* source groups */
.gsrc{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:12px 14px;margin:6px 0 18px}
.gsrc>summary{cursor:pointer;color:var(--gold);font-weight:700;font-size:15px;outline:none}
.gsrc .gdesc{color:var(--dim);font-size:12.5px;margin:6px 0 10px}
.ggrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:11px}
.gcard{background:#201d29;border:1px solid var(--line);border-radius:11px;overflow:hidden;cursor:pointer;transition:.14s;display:flex;flex-direction:column}
.gcard:hover{border-color:var(--gold);transform:translateY(-2px);box-shadow:0 6px 18px rgba(0,0,0,.35)}
.gthumb{height:118px;background:repeating-conic-gradient(#2a2833 0 25%,#23212b 0 50%) 0 0/16px 16px;display:flex;align-items:center;justify-content:center;overflow:hidden}
.gthumb img{max-width:100%;max-height:100%;object-fit:contain;image-rendering:pixelated}
.gthumb .ph{color:var(--dim);font-size:11.5px;padding:8px;text-align:center}
.gbody{padding:8px 9px 10px;display:flex;flex-direction:column;gap:4px;flex:1}
.gcat{font-size:10px;color:#f2c14e;background:#2d2818;border:1px solid #4d4123;border-radius:4px;padding:0 5px;line-height:1.6;align-self:flex-start}
.gname{font-size:12.5px;font-weight:700;line-height:1.4}
.gmeta{font-size:11px;color:var(--dim)}
.gmeta b{color:var(--ok)}
.gprompt{font-size:11px;color:#b8af9f;line-height:1.45;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
/* source banner when filtered */
.srcbanner{display:none;background:linear-gradient(180deg,#221f2b,#1b1922);border:1px solid #4a4458;border-left:3px solid var(--gold);border-radius:12px;padding:12px 14px;margin:8px 0 14px}
.srcbanner,.sec{scroll-margin-top:96px}
.srcbanner.on{display:block}
.sb-top{display:flex;gap:14px;align-items:flex-start;flex-wrap:wrap}
.sb-img{width:220px;height:140px;flex:none;background:repeating-conic-gradient(#2a2833 0 25%,#23212b 0 50%) 0 0/14px 14px;border:1px solid var(--line);border-radius:9px;overflow:hidden;display:flex;align-items:center;justify-content:center;cursor:zoom-in}
.sb-img img{max-width:100%;max-height:100%;object-fit:contain;image-rendering:pixelated}
.sb-main{flex:1;min-width:240px}
.sb-main h3{margin:0 0 3px;color:var(--gold);font-size:17px}
.sb-line{font-size:12.5px;color:var(--dim);margin:2px 0}
.sb-line b{color:var(--cream)}
.sb-prompt{font:12px/1.55 Consolas,"Microsoft YaHei",monospace;color:#cfc5b4;background:#15131b;border:1px solid var(--line);border-radius:8px;padding:7px 9px;margin-top:7px;max-height:92px;overflow:auto;white-space:pre-wrap}
.sb-btns{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}
.btn{border:1px solid var(--line);background:var(--panel2);color:var(--cream);border-radius:8px;padding:5px 11px;font-size:12px;cursor:pointer;font-family:inherit}
.btn:hover{border-color:var(--gold);color:var(--gold)}
.btn.gold{background:var(--gold);color:#1b1710;border-color:var(--gold);font-weight:700}
/* tables */
.tblwrap{overflow-x:auto;border:1px solid var(--line);border-radius:10px;background:var(--panel)}
table{border-collapse:collapse;width:100%;font-size:12.5px}
th,td{border-bottom:1px solid var(--line);padding:7px 10px;text-align:left;vertical-align:top}
th{color:var(--gold);font-weight:650;font-size:12px;background:#221f2b;position:sticky;top:0}
tr:last-child td{border-bottom:0}
td.num{white-space:nowrap;font-variant-numeric:tabular-nums}
details.tbl{margin:4px 0 8px}
details.tbl summary{cursor:pointer;color:var(--gold);font-size:13px;padding:6px 0}
.shotlink{color:var(--blue);text-decoration:none}
.shotlink:hover{text-decoration:underline}
.figs{display:grid;grid-template-columns:repeat(auto-fill,minmax(146px,1fr));gap:10px}
.fig{margin:0;background:var(--panel);border:1px solid var(--line);border-radius:9px;overflow:hidden;cursor:zoom-in}
.fig img{display:block;width:100%;height:auto;background:#000}
.fig figcaption{font-size:10.5px;color:var(--dim);padding:5px 7px;line-height:1.4;height:2.9em;overflow:hidden}
.sec-t{font-size:14px;color:var(--gold);margin:16px 0 8px}
/* modal */
.ov{position:fixed;inset:0;background:rgba(6,6,10,.78);backdrop-filter:blur(4px);z-index:100;display:none;align-items:flex-start;justify-content:center;padding:34px 14px;overflow:auto}
.ov.on{display:flex}
.modal{background:#201d29;border:1px solid #4a4458;border-radius:14px;max-width:940px;width:100%;position:relative;box-shadow:0 24px 70px rgba(0,0,0,.6)}
.modal.wide{max-width:1120px}
.mx{position:absolute;right:10px;top:8px;background:#2c2937;border:1px solid var(--line);color:var(--cream);width:32px;height:32px;border-radius:8px;font-size:18px;cursor:pointer;z-index:2}
.mbody{display:grid;grid-template-columns:minmax(0,5fr) minmax(0,6fr);gap:0}
.mimg{background:repeating-conic-gradient(#2a2833 0 25%,#23212b 0 50%) 0 0/18px 18px;border-radius:14px 0 0 14px;display:flex;align-items:center;justify-content:center;padding:22px;min-height:280px}
.mimg img{max-width:100%;max-height:480px;object-fit:contain;image-rendering:pixelated}
.minfo{padding:20px 20px 18px}
.minfo h3{margin:0 30px 6px 0;font-size:19px;color:var(--gold)}
.mpill{display:inline-block;font-size:11.5px;padding:2px 9px;border-radius:999px;font-weight:700;margin-bottom:6px}
.mpill.st-obs{background:#1d3b28;color:#8fe3a8}.mpill.st-ureg{background:#3d2d17;color:#f0b45f}.mpill.st-ubun{background:#262d3b;color:#adb8cc}.mpill.st-nb{background:#3d2222;color:#ef9a9a}
.mconcl{font-size:12.5px;border-radius:8px;padding:7px 10px;margin:4px 0 10px;line-height:1.55}
.mconcl.ok{background:#18301f;border:1px solid #2c5a3a;color:#bfeccd}
.mconcl.no{background:#2a2530;border:1px solid #443b52;color:#cfc5b4}
.kv{display:grid;grid-template-columns:84px 1fr;gap:5px 8px;font-size:12.5px;margin:10px 0 4px}
.kv dt{color:var(--dim)}.kv dd{margin:0;word-break:break-all}
.kv dd.mono{font-size:12px}
.locs{margin-top:12px;border-top:1px dashed var(--line);padding-top:10px}
.locs h4{font-size:12.5px;color:var(--dim);margin:0 0 6px;font-weight:600}
.loc{display:flex;gap:6px;align-items:flex-start;font-size:12px;margin:3px 0;flex-wrap:wrap}
.lbadge{flex:none;font-size:10px;border-radius:4px;padding:0 5px;line-height:1.7;font-weight:700}
.lbadge.vis{background:#1d3b28;color:#9fe0b3}.lbadge.draw{background:#243247;color:#a9c8f0}
.locshot{font-size:11px;color:var(--blue);cursor:pointer;text-decoration:none;border:0;background:none;padding:0;font-family:inherit}
.locshot:hover{text-decoration:underline}
.shotstrip{display:flex;gap:7px;flex-wrap:wrap;margin:4px 0 10px}
.shotstrip .ss{width:74px;height:132px;border-radius:7px;overflow:hidden;border:1px solid var(--line);cursor:zoom-in;background:#000}
.shotstrip .ss img{width:100%;height:100%;object-fit:cover;display:block}
.mchips{display:flex;flex-wrap:wrap;gap:4px}
.mchip{font-size:11px;background:#2c2a35;border:1px solid #3d3949;border-radius:5px;padding:1px 6px}
.mnote{font-size:12px;color:var(--dim);margin-top:8px;line-height:1.6}
.mbtns{display:flex;gap:7px;flex-wrap:wrap;margin-top:8px}
.shotmodal img{display:block;max-width:100%;max-height:78vh;margin:0 auto}
.shotmodal .cap{padding:10px 16px 14px;font-size:13px;color:var(--cream)}
/* group modal */
.gm{padding:20px 22px 22px}
.gm h3{margin:0 34px 4px 0;color:var(--gold);font-size:21px}
.gm .gcat{font-size:11px}
.gm .gstats{font-size:12.5px;color:var(--dim);margin:8px 0 4px}
.gm .gstats b{color:var(--ok)}
.gm h4{font-size:13px;color:var(--gold);margin:16px 0 7px;border-top:1px solid var(--line);padding-top:12px}
.gm .gmethod{font-size:12.5px;color:#d9cfbd;line-height:1.7;background:#1a1822;border:1px solid var(--line);border-radius:9px;padding:9px 11px;margin-top:10px}
.gm .gmethod .mono{color:#a9c8f0}
.gsheets{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:11px}
.gsheet{margin:0;background:#17151e;border:1px solid var(--line);border-radius:9px;overflow:hidden}
.gsheet img{display:block;width:100%;height:auto;max-height:420px;object-fit:contain;background:repeating-conic-gradient(#2a2833 0 25%,#23212b 0 50%) 0 0/14px 14px;cursor:zoom-in;image-rendering:pixelated}
.gsheet figcaption{font-size:11px;color:var(--dim);padding:5px 8px;line-height:1.45}
.gsheet figcaption b{color:var(--cream);font-weight:600}
.gsheet .snote{color:#e0913a;display:block;margin-top:2px}
.gpromptbox{font:12px/1.6 Consolas,"Microsoft YaHei",monospace;color:#d9cfbd;background:#15131b;border:1px solid var(--line);border-radius:9px;padding:10px 12px;max-height:210px;overflow:auto;white-space:pre-wrap;margin:0}
.rgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(112px,1fr));gap:8px}
.rcard{background:#17151e;border:1px solid var(--line);border-radius:8px;padding:5px;cursor:pointer;position:relative;display:flex;flex-direction:column;gap:3px}
.rcard:hover{border-color:var(--gold)}
.rthumb{height:74px;display:flex;align-items:center;justify-content:center;overflow:hidden;background:repeating-conic-gradient(#2a2833 0 25%,#23212b 0 50%) 0 0/12px 12px;border-radius:5px;position:relative}
.rthumb img{max-width:100%;max-height:100%;object-fit:contain;image-rendering:pixelated}
.rthumb .stpill{font-size:9px;padding:0 4px;left:2px;top:2px}
.rname{font-size:10.5px;line-height:1.35;height:2.7em;overflow:hidden;color:var(--cream)}
footer{margin-top:34px;border-top:1px solid var(--line);padding-top:14px;color:var(--dim);font-size:12px;line-height:1.8}
@media(max-width:720px){
 .mbody{grid-template-columns:1fr}.mimg{border-radius:14px 14px 0 0;min-height:200px;padding:14px}
 h1{font-size:22px}.wrap{padding:18px 12px 60px}
 .sb-img{width:100%;height:160px}
 .toolbar{position:static}
}
"""

JS = r"""
(function(){
  var DATA = window.__CARD_DATA__ || {};
  var GDATA = window.__GROUP_DATA__ || {};
  var SHOTS = window.__SHOTS__ || {};
  var CURATED = window.__CURATED__ || [];
  var cards = Array.prototype.slice.call(document.querySelectorAll('.card'));
  var btns = Array.prototype.slice.call(document.querySelectorAll('.fbtn'));
  var kpis = Array.prototype.slice.call(document.querySelectorAll('.kpi[data-kfilter]'));
  var srcSel = document.getElementById('src');
  var search = document.getElementById('q');
  var countEl = document.getElementById('count');
  var srcBanner = document.getElementById('srcBanner');
  var gGrid = document.getElementById('gGrid');
  var gSrcSec = document.getElementById('sec-sources');
  var gallery = document.getElementById('gallery');
  var state = { st: 'all', src: 'all', q: '' };

  function esc(s){ return String(s == null ? '' : s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function fmtKB(n){ if(!n) return '-'; return n >= 1048576 ? (n/1048576).toFixed(2)+' MB' : (n/1024).toFixed(1)+' KB'; }

  // ---- 来源下拉 ----
  (function buildSelect(){
    if(!srcSel) return;
    var cats = [];
    var byCat = {};
    Object.keys(GDATA).forEach(function(gid){
      var g = GDATA[gid];
      if(!byCat[g.category]){ byCat[g.category] = []; cats.push(g.category); }
      byCat[g.category].push(g);
    });
    var html = '<option value="all">全部来源（' + cards.length + ' 张 / ' + Object.keys(GDATA).length + ' 组）</option>';
    cats.forEach(function(cat){
      html += '<optgroup label="' + esc(cat) + '">';
      byCat[cat].forEach(function(g){
        html += '<option value="' + esc(g.id) + '">' + esc(g.short || g.title) + ' · ' + g.total + ' 张（在用 ' + g.observed + '）</option>';
      });
      html += '</optgroup>';
    });
    srcSel.innerHTML = html;
  })();

  // ---- 来源分组总览 ----
  (function buildGroups(){
    if(!gGrid) return;
    var html = '';
    Object.keys(GDATA).forEach(function(gid){
      var g = GDATA[gid];
      var thumb = (g.sheets && g.sheets.length && g.sheets[0].uri)
        ? '<img loading="lazy" decoding="async" src="' + g.sheets[0].uri + '" alt="">'
        : '<span class="ph">' + (g.promptKind === 'none' || g.promptKind === 'user' ? '无单张原图' : '无原图') + '</span>';
      var ptxt = g.promptKind === 'none' ? '无生图提示词（程序绘制）' : (g.promptText || '').replace(/\s+/g, ' ').slice(0, 90);
      html += '<div class="gcard" data-gid="' + esc(gid) + '" tabindex="0" role="button">'
        + '<div class="gthumb">' + thumb + '</div>'
        + '<div class="gbody"><span class="gcat">' + esc(g.category) + '</span>'
        + '<div class="gname">' + esc(g.title) + '</div>'
        + '<div class="gmeta">切割结果 <b>' + g.total + '</b> 张 · 游戏实跑在用 <b>' + g.observed + '</b> 张</div>'
        + '<div class="gprompt">' + esc(ptxt) + '</div></div></div>';
    });
    gGrid.innerHTML = html;
  })();

  // ---- 截图墙（从 __SHOTS__ 构建）----
  (function buildGallery(){
    if(!gallery) return;
    var html = '';
    CURATED.forEach(function(pair){
      var sh = pair[0], title = pair[1];
      if(!SHOTS[sh]) return;
      html += '<figure class="fig" data-shot="' + esc(sh) + '" data-title="' + esc(title) + '"><img loading="lazy" src="' + SHOTS[sh] + '" alt="' + esc(title) + '"><figcaption>' + esc(title) + '</figcaption></figure>';
    });
    gallery.innerHTML = html;
  })();

  // ---- 筛选 ----
  function apply(){
    var q = state.q.trim().toLowerCase();
    var shown = 0;
    cards.forEach(function(c){
      var okS = state.st === 'all' || c.dataset.status === state.st;
      var okSrc = state.src === 'all' || c.dataset.src === state.src;
      var okQ = !q || c.dataset.search.indexOf(q) >= 0;
      var vis = okS && okSrc && okQ;
      if (vis) { c.removeAttribute('hidden'); shown++; } else { c.setAttribute('hidden', ''); }
    });
    document.querySelectorAll('.sec').forEach(function(sec){
      if (sec.id === 'sec-sources' || sec.id === 'sec-evidence') return;
      var all = sec.querySelectorAll('.card');
      var vis = sec.querySelectorAll('.card:not([hidden])');
      var any = vis.length > 0;
      sec.classList.toggle('dim', !any);
      sec.style.display = any ? '' : 'none';
      var cnt = sec.querySelector('.cnt');
      if (cnt) cnt.textContent = (vis.length === all.length) ? (all.length + ' 张') : ('显示 ' + vis.length + ' / ' + all.length + ' 张');
    });
    if (gSrcSec) gSrcSec.style.display = (state.src === 'all' && state.st === 'all' && !q) ? '' : 'none';
    if (srcBanner) {
      if (state.src !== 'all') { srcBanner.classList.add('on'); renderSrcBanner(); }
      else srcBanner.classList.remove('on');
    }
    countEl.textContent = '当前显示 ' + shown + ' / ' + cards.length + ' 张' + (state.src !== 'all' ? ' · 来源：' + (GDATA[state.src] ? GDATA[state.src].title : state.src) : '');
  }
  function renderSrcBanner(){
    var g = GDATA[state.src];
    if(!g) return;
    var sheet = (g.sheets && g.sheets.length) ? g.sheets[0] : null;
    var img = sheet && sheet.uri ? '<img src="' + sheet.uri + '" alt="">' : '<span class="ph" style="color:#9a9285;font-size:12px;padding:8px">本组无单张原图</span>';
    var prompt = g.promptKind === 'none' ? '无生图提示词（程序绘制 / 程序化生成）' : (g.promptText || '').slice(0, 320);
    srcBanner.innerHTML =
      '<div class="sb-top">'
      + '<div class="sb-img" data-gsheet="' + esc(g.id) + '">' + img + '</div>'
      + '<div class="sb-main"><h3>' + esc(g.title) + '</h3>'
      + '<div class="sb-line"><b>切割处理结果 ' + g.total + ' 张</b> · 游戏实跑在用 ' + g.observed + ' 张（屏显 ' + g.visible + ' / 仅绘制 ' + g.drawnOnly + '）· 未见已登记 ' + g.unseenRegistered + ' · 未见仅打包 ' + g.unseenBundled + '</div>'
      + '<div class="sb-line">处理方式：' + esc(g.method || '-') + '</div>'
      + '<div class="sb-line">提示词：' + esc(g.promptTitle || '-') + '</div>'
      + '<div class="sb-prompt">' + esc(prompt) + '</div>'
      + '<div class="sb-btns"><button class="btn gold" data-gopen="' + esc(g.id) + '">查看原图 · 提示词 · 全部切割结果</button>'
      + '<button class="btn" data-gclear="1">清除来源筛选</button></div>'
      + '</div></div>';
  }
  btns.forEach(function(b){
    b.addEventListener('click', function(){
      btns.forEach(function(x){ x.classList.remove('on'); });
      b.classList.add('on');
      state.st = b.dataset.filter;
      apply();
    });
  });
  kpis.forEach(function(b){
    b.addEventListener('click', function(){
      state.st = b.dataset.kfilter;
      btns.forEach(function(x){ x.classList.toggle('on', x.dataset.filter === state.st); });
      apply();
      var first = document.querySelector('.sec:not(#sec-sources):not(#sec-evidence)');
      if (first) first.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });
  if (srcSel) srcSel.addEventListener('change', function(){ state.src = srcSel.value; apply(); if (state.src !== 'all' && srcBanner) srcBanner.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
  if (search) search.addEventListener('input', function(){ state.q = search.value; apply(); });

  // ---- modal ----
  var ov = document.getElementById('ov');
  var modal = document.getElementById('modal');
  function closeM(){ ov.classList.remove('on'); modal.innerHTML = ''; modal.classList.remove('wide'); }
  ov.addEventListener('click', function(e){ if (e.target === ov) closeM(); });
  document.addEventListener('keydown', function(e){ if (e.key === 'Escape') closeM(); });

  function statusConcl(d){
    if (d.status === 'observed') {
      var vis = 0, draw = 0;
      (d.locs || []).forEach(function(l){ if (l.kind === 'vis') vis++; else draw++; });
      return '<div class="mconcl ok"><b>实测结论：游戏在用。</b>本次实跑在 ' + (d.locs || []).length + ' 个取证点被观察到（屏显 ' + vis + ' 处' + (draw ? ' / 绘制 ' + draw + ' 处' : '') + '）；见下方实跑截图与出现位置。</div>';
    }
    if (d.status === 'unseen-registered') return '<div class="mconcl no"><b>实测结论：本次实跑未见。</b>资源表已登记（启动时会整包加载），但 61 个检查点 + 29 场战斗里没有见到它显示或绘制。</div>';
    if (d.status === 'unseen-bundled') return '<div class="mconcl no"><b>实测结论：本次实跑未见。</b>它在运行包里但未登记资源表，默认不会被加载。</div>';
    return '<div class="mconcl no"><b>实测结论：未进运行包。</b>磁盘源目录有、构建产物里没有，不占包体。</div>';
  }

  function openCard(key){
    var d = DATA[key];
    if (!d) return;
    modal.classList.remove('wide');
    var locs = '';
    var seenG = {};
    var shots = [];
    (d.locs || []).forEach(function(l){
      locs += '<div class="loc"><span class="lbadge ' + l.kind + '">' + (l.kind === 'vis' ? '屏显' : '绘制') + '</span><span>' + esc(l.label) + '</span>'
        + (l.shot && SHOTS[l.shot] ? '<button class="locshot" data-shot="' + esc(l.shot) + '" data-title="' + esc(l.label) + '">看截图</button>' : '') + '</div>';
      if (l.shot && SHOTS[l.shot] && shots.indexOf(l.shot) < 0) shots.push(l.shot);
    });
    if (!locs) locs = '<div class="mnote">本次实跑未见到它出现在画面里，也没有任何绘制记录。</div>';
    var shotStrip = '';
    if (shots.length) {
      shotStrip = '<div class="shotstrip">' + shots.slice(0, 6).map(function(sh){
        return '<span class="ss" data-shot="' + esc(sh) + '" data-title="实跑画面"><img src="' + SHOTS[sh] + '" alt=""></span>';
      }).join('') + '</div>';
    }
    var inv = d.inventory ? (
      '<dt>素材名</dt><dd><b>' + esc(d.inventory.name) + '</b> <span class="mnote">（' + esc(d.inventory.id) + ' · 旧批次 ' + esc(d.inventory.batch || '-') + '）</span>'
      + (d.invNote ? '<div class="mnote">旧清单备注：' + esc(d.invNote) + '</div>' : '') + '</dd>'
    ) : '';
    var roleRow = d.role ? '<dt>画面关键词</dt><dd>' + esc(d.role) + '</dd>' : '';
    var ids = (d.manifestIds || []).length ? '<dt>资源表 id</dt><dd class="mchips">' + d.manifestIds.map(function(x){ return '<span class="mchip">' + esc(x) + '</span>'; }).join('') + '</dd>' : '<dt>资源表</dt><dd>未登记（不在 V05_RESOURCE_PATHS）</dd>';
    var dims = (d.w && d.h) ? (d.w + ' × ' + d.h + ' px') : '-';
    var srcBtn = d.srcId && GDATA[d.srcId] ? '<button class="btn" data-gopen="' + esc(d.srcId) + '">查看原图 · 提示词 · 同组切割结果</button>' : '';
    modal.innerHTML =
      '<button class="mx" id="mx" aria-label="关闭">×</button>' +
      '<div class="mbody">' +
        '<div class="mimg">' + (d.big ? '<img src="' + d.big + '" alt="">' : '无预览图') + '</div>' +
        '<div class="minfo">' +
          '<h3>' + esc(d.name) + '</h3>' +
          '<span class="mpill ' + d.cls + '">' + esc(d.statusLabel) + '</span>' +
          statusConcl(d) +
          (shotStrip ? '<div class="mnote" style="margin-top:0">实跑画面截图（点开看大图）：</div>' + shotStrip : '') +
          '<dl class="kv">' +
            '<dt>文件路径</dt><dd class="mono">' + esc(d.rel) + '</dd>' +
            '<dt>尺寸 / 体积</dt><dd>' + dims + ' · ' + fmtKB(d.bytes) + '</dd>' +
            '<dt>来源分组</dt><dd>' + esc(d.srcTitle || '-') + '</dd>' +
            roleRow +
            inv + ids +
          '</dl>' +
          '<div class="mbtns">' + srcBtn + '</div>' +
          '<div class="locs"><h4>出现位置（屏显 = 快照时正挂在可见精灵上；绘制 = 该步骤内被赋给精灵，含动画帧与瞬时元素）</h4>' + locs + '</div>' +
        '</div>' +
      '</div>';
    ov.classList.add('on');
    var mx = document.getElementById('mx');
    if (mx) mx.addEventListener('click', closeM);
  }

  function openShot(src, title){
    modal.classList.remove('wide');
    modal.innerHTML = '<button class="mx" id="mx" aria-label="关闭">×</button><div class="shotmodal"><img src="' + src + '" alt=""><div class="cap">' + esc(title) + '</div></div>';
    ov.classList.add('on');
    var mx = document.getElementById('mx');
    if (mx) mx.addEventListener('click', closeM);
  }

  function openGroup(gid){
    var g = GDATA[gid];
    if (!g) return;
    var sheetsHtml = '';
    if (g.sheets && g.sheets.length) {
      sheetsHtml = '<div class="gsheets">' + g.sheets.map(function(sh){
        return '<figure class="gsheet"><img loading="lazy" src="' + sh.uri + '" data-gimg="' + esc(sh.uri) + '" data-gtitle="' + esc(g.title + ' · ' + sh.label) + '" alt="">'
          + '<figcaption><b>' + esc(sh.label) + '</b>' + (sh.note ? '<span class="snote">' + esc(sh.note) + '</span>' : '') + '</figcaption></figure>';
      }).join('') + '</div>';
    } else {
      sheetsHtml = '<div class="mnote">本组没有单张原图（程序化绘制 / 逐张生成 / 或未保留原图），结果见下方切割处理素材。</div>';
    }
    var promptHtml = '';
    if (g.promptKind === 'none') {
      promptHtml = '<h4>提示词 · ' + esc(g.promptTitle || '无') + '</h4><pre class="gpromptbox">' + esc(g.promptText || '无生图提示词（程序绘制）。') + '</pre>';
    } else {
      promptHtml = '<h4>提示词 / 生成规则 · ' + esc(g.promptTitle || '') + '</h4><pre class="gpromptbox">' + esc(g.promptText || '（无）') + '</pre>';
    }
    var resHtml = g.keys.map(function(key){
      var d = DATA[key];
      if (!d) return '';
      return '<div class="rcard" data-rkey="' + esc(key) + '" title="' + esc(d.name) + '">'
        + '<div class="rthumb"><img loading="lazy" src="' + (d.big || '') + '" alt=""><span class="stpill ' + d.cls + '">' + esc(d.statusShort) + '</span></div>'
        + '<div class="rname">' + esc(d.name) + '</div></div>';
    }).join('');
    modal.classList.add('wide');
    modal.innerHTML =
      '<button class="mx" id="mx" aria-label="关闭">×</button>' +
      '<div class="gm">' +
        '<h3>' + esc(g.title) + '</h3>' +
        '<span class="gcat">' + esc(g.category) + '</span>' +
        '<div class="gstats">切割处理素材 <b>' + g.total + '</b> 张 · 游戏实跑在用 <b>' + g.observed + '</b> 张（屏显 ' + g.visible + ' / 仅绘制 ' + g.drawnOnly + '）· 实跑未见·已登记 ' + g.unseenRegistered + ' 张 · 实跑未见·仅打包 ' + g.unseenBundled + ' 张</div>' +
        '<div class="mbtns"><button class="btn gold" data-gfilter="' + esc(g.id) + '">在下方清单中只看这组（' + g.total + ' 张）</button></div>' +
        '<h4>原图 / 批次样张' + (g.sheets && g.sheets.length > 1 ? '（' + g.sheets.length + ' 张）' : '') + '</h4>' + sheetsHtml +
        '<div class="gmethod"><b>切割 / 处理方式：</b>' + esc(g.method || '-') +
          (g.script ? '<br><b>处理脚本：</b><span class="mono">' + esc(g.script) + '</span>' : '') +
          (g.note ? '<br><b>说明：</b>' + esc(g.note) : '') + '</div>' +
        promptHtml +
        '<h4>切割处理素材结果（' + g.total + ' 张 · 点缩略图看单张详情）</h4>' +
        '<div class="rgrid">' + resHtml + '</div>' +
      '</div>';
    ov.classList.add('on');
    var mx = document.getElementById('mx');
    if (mx) mx.addEventListener('click', closeM);
  }

  function applyGroupFilter(gid){
    if (srcSel) srcSel.value = gid;
    state.src = gid;
    state.st = 'all';
    btns.forEach(function(x){ x.classList.toggle('on', x.dataset.filter === 'all'); });
    apply();
    closeM();
    var target = (state.src !== 'all' && srcBanner) ? srcBanner : document.querySelector('.sec:not(#sec-sources):not(#sec-evidence)');
    if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  cards.forEach(function(c){
    c.addEventListener('click', function(){ openCard(c.dataset.key); });
    c.addEventListener('keydown', function(e){ if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openCard(c.dataset.key); } });
  });

  document.addEventListener('click', function(e){
    var t = e.target;
    if (!t || !t.closest) return;
    var gl = t.closest('[data-gfilter]');
    if (gl) { e.preventDefault(); applyGroupFilter(gl.dataset.gfilter); return; }
    var go = t.closest('[data-gopen]');
    if (go) { e.preventDefault(); openGroup(go.dataset.gopen); return; }
    var gc = t.closest('[data-gclear]');
    if (gc) { e.preventDefault(); if (srcSel) srcSel.value = 'all'; state.src = 'all'; apply(); return; }
    var gimg = t.closest('[data-gimg]');
    if (gimg) { e.preventDefault(); openShot(gimg.dataset.gimg, gimg.dataset.gtitle || ''); return; }
    var gs = t.closest('[data-gsheet]');
    if (gs) { e.preventDefault(); var gg = GDATA[gs.dataset.gsheet]; if (gg && gg.sheets && gg.sheets[0]) openShot(gg.sheets[0].uri, gg.title + ' · ' + gg.sheets[0].label); return; }
    var rk = t.closest('[data-rkey]');
    if (rk) { e.preventDefault(); openCard(rk.dataset.rkey); return; }
    var gcard = t.closest('.gcard');
    if (gcard) { e.preventDefault(); openGroup(gcard.dataset.gid); return; }
    var a = t.closest('.shotlink');
    if (a) { e.preventDefault(); if (SHOTS[a.dataset.shot]) openShot(SHOTS[a.dataset.shot], a.dataset.title || ''); return; }
    var ls = t.closest('.locshot');
    if (ls) { e.preventDefault(); if (SHOTS[ls.dataset.shot]) openShot(SHOTS[ls.dataset.shot], ls.dataset.title || ''); return; }
    var ss = t.closest('.ss');
    if (ss) { e.preventDefault(); if (SHOTS[ss.dataset.shot]) openShot(SHOTS[ss.dataset.shot], ss.dataset.title || ''); return; }
    var f = t.closest('.fig');
    if (f) { e.preventDefault(); if (SHOTS[f.dataset.shot]) openShot(SHOTS[f.dataset.shot], f.dataset.title || ''); return; }
  });
  document.addEventListener('keydown', function(e){
    if (e.key === 'Enter' || e.key === ' ') {
      var gc = e.target && e.target.closest ? e.target.closest('.gcard') : null;
      if (gc) { e.preventDefault(); openGroup(gc.dataset.gid); }
    }
  });
  apply();
})();
"""

trace_meta = doc["meta"].get("traceMeta", {})
build = trace_meta.get("build", {})
instrument = trace_meta.get("instrument", {})
idx_sha = (build.get("indexSha256") or "")[:16]
v05_sha = (build.get("v05ConfigSha256") or "")[:16]
now = time.strftime("%Y-%m-%d %H:%M")

# ---- 战斗画面元素实测对照（源码 + 编译产物 + 实跑取样三方核对）----
BATTLE_AUDIT = [
    ("砖块（料砖 / 夹灰器坯 / 火眼 / 回弹 / 护盾 / 官模）",
     "代码绘制：<code>GrayboxView.drawV05Brick()</code> → <code>drawBrick()</code> 用 <code>Graphics</code> 按色板矩形画（<code>COMBAT_PALETTE</code>）；编译产物里 <code>dynamicSprite</code> / <code>dynamicAnimationSprite</code> 调用 0 次，<code>B12_BRICK_ASSETS</code> 只定义未使用",
     "对应贴图 <code>b12-combat/brick-*</code>（B12，30 张）与 <code>bricks-v3/brick-v3-*</code>（6 张）等共 36 张：<b>实跑均未见</b>（贴图确实没被加载/显示，不是漏测）",
     [("open", "batch-B12", "看 B12 原图 / 提示词"), ("filter", "bricks-v3", "只看砖块 v3 贴图")]),
    ("弹珠 / 余火球",
     "代码绘制：<code>drawBall()</code> → <code>drawPixelBall(this.graphics, …)</code> 用 Graphics 画圆环与拖尾",
     "对应贴图 <code>b17/ball-*</code>（B17）、<code>p0/gameplay/ball_ember.png</code>：<b>实跑均未见</b>",
     [("open", "batch-B17", "看 B17 原图 / 提示词")]),
    ("炼器核心（战斗目标）",
     "代码绘制：<code>drawV05Core()</code> → <code>drawPixelCore(this.graphics, …)</code> 用 Graphics 绘制",
     "对应贴图 <code>b12-combat/core-*</code> 等：<b>实跑均未见</b>（Boss 阶段背景/核心用的 <code>v05.boss.*</code> 贴图另算）",
     [("open", "batch-B12", "看 B12 原图 / 提示词")]),
    ("挡板（战斗底部木板）",
     "贴图：<code>drawPaddle()</code> 用 <b>A02 老火钳动画雪碧图</b>按帧切换（待机 / 左右移动 / 命中回弹 / 护盾 / 白热帧）；换皮肤时用 A03 / <code>v05.skin.*</code>",
     "✅ <code>v05/core/A02/sprite-sheet.png</code> <b>实跑在用</b>（29 场战斗可见）；A02 的 8 张单帧文件在包内但未被单独加载（未见·已登记）",
     [("open", "v05-core-A02", "查看挡板分组（原图 / 提示词 / 结果）"), ("filter", "v05-core-A02", "只看挡板素材")]),
    ("挡板特效（护盾 / 完美反馈）",
     "贴图：<code>b18/fx-paddle-shield-128.png</code>、<code>b18/fx-paddle-perfect-128.png</code>，战斗中按事件切换",
     "✅ 两张<b>实跑在用</b>（仅绘制帧）",
     [("open", "batch-B18", "看 B18 原图 / 提示词")]),
    ("战斗背景",
     "贴图：<code>v05/formal/backgrounds/art-006-battle-720x1280.jpg</code>（MVP 正式批次）",
     "✅ <b>实跑在用</b>",
     [("open", "mvp-formal", "看 MVP 正式批次分组")]),
]
audit_rows = []
for el_name, how, assets, actions in BATTLE_AUDIT:
    btns = "".join(
        ('<button class="btn" data-gopen="%s">%s</button>' % (esc(aid), esc(txt))) if act == "open"
        else ('<button class="btn gold" data-gfilter="%s">%s</button>' % (esc(aid), esc(txt)))
        for act, aid, txt in actions)
    audit_rows.append("<tr><td><b>%s</b></td><td>%s</td><td>%s</td><td class=\"auditbtns\">%s</td></tr>" % (el_name, how, assets, btns))
BATTLE_AUDIT_HTML = (
    '<details class="baudit" open><summary>战斗画面元素实测对照：截图里的砖块 / 弹珠 / 挡板 / 炉核 到底来自哪张图？</summary>'
    '<p class="bdesc">截图里能看到砖块、弹珠、挡板，不等于它们来自同名贴图。逐项核对<b>源码 + 编译产物（13:05 构建）+ 实跑贴图取样</b>：砖块 / 弹珠 / 炉核是代码 Graphics 直接绘制，对应贴图确实没被使用；<b>挡板用的是 A02 雪碧图（实跑在用）</b>，只是卡片名原来写作“老火钳动画”不容易认出，现已改名并可直接跳转。</p>'
    '<div class="tblwrap"><table class="audit"><tr><th>画面里看到的</th><th>游戏里实际怎么画的（核对结论）</th><th>对应贴图与实跑状态</th><th>查看</th></tr>'
    + "".join(audit_rows) + '</table></div></details>'
)

html_parts = []
html_parts.append('<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">')
html_parts.append('<title>炉火不熄 · 运行时素材使用清单（实跑确认版）</title>')
html_parts.append('<style>' + CSS + '</style></head><body><div class="wrap">')
html_parts.append('<h1>炉火不熄 · 运行时素材使用清单（实跑确认版）</h1>')
html_parts.append('<div class="sub">真实 Web 构建实跑取样：明确标注每张素材是否在游戏里用到 · 按来源分组展示原图、提示词与切割处理结果 · 生成 %s</div>' % now)
html_parts.append('<div class="metaline"><span>构建 index.html：%s…（%s）</span><span>v05 资源表配置：%s…</span><span>浏览器 %s</span><span>390×844 @2x</span><span>来源分组 %d 组</span></div>' % (esc(idx_sha), esc(build.get("indexModifiedAt", "")[:19]), esc(v05_sha), esc(trace_meta.get("browser", "")), len(GROUPS_META)))
html_parts.append(kpi_top)
html_parts.append(
    '<div class="guide"><b>怎么读这张清单</b>'
    '<ul>'
    '<li><b>游戏实跑在用（绿色角标）</b>：本次在真实运行的 Web 构建里，它确实出现在屏幕上（<b>屏显</b>）或这一步被绘制/切换过（<b>仅绘制帧</b>，含动画帧、按钮按下态、瞬时提示）。点卡片可看实跑画面截图与全部出现位置。</li>'
    '<li><b>注意：画面里看到的 ≠ 一定来自贴图。</b>战斗里的砖块 / 弹珠 / 炉核是代码 <code>Graphics</code> 直接绘制，对应贴图确实未使用；<b>挡板用的是 A02 老火钳动画雪碧图</b>（实跑在用）。详见下方“战斗画面元素实测对照”。</li>'
    '<li><b>未见·已登记</b>：资源表登记了它（启动会整包加载），但本次走遍 17 个界面 + 25 单 + Boss/暂停/改炉/结算等状态，没见到它显示。</li>'
    '<li><b>未见·仅打包</b>：进了运行包但未登记资源 id，默认不会被加载。</li>'
    '<li><b>未进包</b>：只在磁盘源目录里，构建产物里没有。</li>'
    '<li><b>来源分组</b>：出自同一份原图 / 同一批生成来源的素材归为一组；下方“来源分组总览”可查看每组的原图、提示词与切割处理结果，顶部“来源分类”可筛选。</li>'
    '</ul></div>'
)
html_parts.append(BATTLE_AUDIT_HTML)

html_parts.append('<div class="toolbar">')
html_parts.append('<div class="tbrow">')
html_parts.append('<button class="fbtn on" data-filter="all">全部 %d</button>' % S["totalDiskImages"])
html_parts.append('<button class="fbtn" data-filter="observed">游戏实跑在用 %d</button>' % S["observed"])
html_parts.append('<button class="fbtn" data-filter="unseen-registered">未见·已登记 %d</button>' % S["unseenRegistered"])
html_parts.append('<button class="fbtn" data-filter="unseen-bundled">未见·仅打包 %d</button>' % S["unseenBundled"])
html_parts.append('<button class="fbtn" data-filter="not-bundled">未进包 %d</button>' % S["notBundled"])
html_parts.append('<input id="q" class="search" type="search" placeholder="搜索：名称 / 文件名 / 路径 / 资源 id / 界面 / 来源分组…">')
html_parts.append('</div><div class="tbrow">')
html_parts.append('<span class="tblab">来源分类筛选</span><select id="src" class="sel"></select>')
html_parts.append('</div></div><div class="count" id="count"></div>')

# 来源筛选提示条（选中单个来源组时显示）
html_parts.append('<div class="srcbanner" id="srcBanner"></div>')

# 来源分组总览
html_parts.append('<section class="sec" id="sec-sources"><details class="gsrc" open><summary>来源分组总览（%d 组：原图 · 提示词 · 切割处理结果）</summary>'
                  '<div class="gdesc">按“同一份原图 / 同一批生成来源”分组：点任意分组卡查看原图、提示词、处理方式与该组全部切割结果；也可用顶部“来源分类筛选”直接筛选下方素材。</div>'
                  '<div class="ggrid" id="gGrid"></div></details></section>' % len(GROUPS_META))

# 分区
html_parts.append(section_html("sec-observed", "一、游戏实跑在用（%d 张）" % len(observed),
    "卡片左上角明确标注「游戏实跑在用」：本次实跑某个画面快照里可见（屏显）或某一步被赋给精灵绘制（仅绘制帧）。点卡片看实跑截图、出现位置与来源分组。",
    sorted(observed, key=sort_key)))
html_parts.append(section_html("sec-unseen-registered", "二、本次实跑未见到 · 已登记资源表（%d 张）" % len(unseen_reg),
    "登记在 V05_RESOURCE_PATHS（启动时会被整包加载），但本次 17 界面 + 25 单 + 各类战斗/浮层状态里都没见到它显示。若确认是废素材，删掉可减小包体与内存。",
    sorted(unseen_reg, key=sort_key)))
html_parts.append(section_html("sec-unseen-bundled", "三、本次实跑未见到 · 仅在运行包内（%d 张）" % len(unseen_bun),
    "构建产物里带了这张图，但资源表没有登记它，游戏默认不会加载；也不在本次实跑里的任何画面出现。",
    sorted(unseen_bun, key=sort_key)))
html_parts.append(section_html("sec-not-bundled", "四、未进运行包 · 磁盘源文件（%d 张）" % len(not_bundled),
    "留在 game/assets 源目录里、但构建产物中没有的图片（旧版、多尺寸派生、被替换的素材等）。它们不占包体，可按需清理或归档。",
    sorted(not_bundled, key=sort_key)))

# 证据区
html_parts.append('<section class="sec" id="sec-evidence"><div class="sec-h"><h2>五、实跑是怎么测的</h2><span class="cnt">%d 个检查点 · %d 场战斗 · %d 张截图 · 控制台错误 %d</span></div>' % (S["checkpoints"], S["battles"], S["shots"], S["consoleErrors"]))
html_parts.append('<p class="sec-d">在快照版 Web 构建（web-mobile，Release/调试构建均可运行）上用无头 Chrome 390×844@2x 实跑；每一步清空贴图捕获日志后，同时记录“屏幕快照里 active 精灵所挂贴图”与“本步内被赋给 Sprite 的贴图（含动画帧）”。每个订单都真实跑到结算，Boss 单每 0.5 秒采样。</p>')
html_parts.append('<h3 class="sec-t">实跑截图墙（精选 %d 张，点图看大图；全部 %d 张存于 evidence/2026-12-15-runtime-asset-trace/shots/）</h3><div class="figs" id="gallery"></div>' % (len(curated_ok), S["shots"]))
html_parts.append('<details class="tbl" open><summary>战斗实跑记录（%d 场：25 单标准战 + 改炉/Boss 专项途中 + 4 件炉具 + 失败路线）</summary><div class="tblwrap"><table><tr><th>场次</th><th>游戏内用时</th><th>状态流转</th><th>收尾状态</th><th>可见 / 绘制贴图</th><th>截图</th></tr>%s</table></div></details>' % (len(doc["battles"]), "".join(battle_rows)))
html_parts.append('<details class="tbl"><summary>界面与状态检查点（%d 个）</summary><div class="tblwrap"><table><tr><th>检查点</th><th>界面 / 状态</th><th>可见 / 绘制贴图</th><th>截图</th></tr>%s</table></div></details>' % (len(doc["screens"]), "".join(cp_rows)))
html_parts.append(
    '<footer>'
    '口径：① <code>屏显</code>＝检查点快照瞬间，场景树里自身与所有祖先都 active 的精灵上挂着的贴图（经 bundle 路径表反查成 <code>v05:…</code>）；② <code>绘制</code>＝该步骤内 <code>Sprite.spriteFrame</code> setter 捕获到的贴图，覆盖动画帧、按钮按下/禁用切换、瞬时精灵；③ 战斗场次把整场所有采样的并集算作“见过”。<br>'
    '实跑环境：%s · 端口 9333 独立无头 Chrome · 8766 端口读取构建快照 · 贴图反查表 %s 条 · 资源表快照 %s（%d id / %d 路径）。<br>'
    '数据文件：<code>docs/validation/2026-12-15-runtime-asset-usage-report.json</code>（主树）、<code>docs/validation/2026-12-15-runtime-asset-usage-report.json</code> 与 <code>evidence/2026-12-15-runtime-asset-trace/</code>（MVP 树）。本报告为单文件，图片全部内嵌，可单独拷走/分享查看。'
    '</footer>' % (esc(trace_meta.get("browser", "")), instrument.get("mapSize", "?"), esc(meta["registeredSnapshot"]["generatedAt"]), meta["registeredSnapshot"]["idCount"], meta["registeredSnapshot"]["pathCount"])
)
html_parts.append('<div class="ov" id="ov"><div class="modal" id="modal"></div></div>')
html_parts.append('<script>window.__CARD_DATA__=' + json.dumps(card_data, ensure_ascii=False, separators=(",", ":")) + ';</script>')
html_parts.append('<script>window.__GROUP_DATA__=' + json.dumps(group_js, ensure_ascii=False, separators=(",", ":")) + ';</script>')
html_parts.append('<script>window.__SHOTS__=' + json.dumps(shots_js, ensure_ascii=False, separators=(",", ":")) + ';</script>')
html_parts.append('<script>window.__CURATED__=' + json.dumps(curated_js, ensure_ascii=False, separators=(",", ":")) + ';</script>')
html_parts.append('<script>' + JS + '</script>')
html_parts.append('</div></body></html>')

OUT_HTML.parent.mkdir(parents=True, exist_ok=True)
OUT_HTML.write_text("".join(html_parts), encoding="utf-8")
print("HTML:", OUT_HTML, "%.2f MB" % (OUT_HTML.stat().st_size / 1024 / 1024))

# ---- Markdown 摘要 ----
md = []
md.append("""---\ntitle: 运行时素材使用清单（实跑确认版）生成记录\nstatus: active\nowner: AI\ncreated: 2026-12-15\nupdated: 2026-12-15\nsource: 对 2026-12-15 13:05 web-mobile 构建的实跑取样（trace-runtime-assets-v2.mjs）与逐文件对账\ntags: [assets, runtime, trace, inventory, validation, by-screen]\n---\n""")
md.append("# 运行时素材使用清单（实跑确认版）· 生成记录\n")
md.append("- 生成时间：%s" % now)
md.append("- 交付物：`docs/design/2026-12-15-运行时素材使用清单.html`（单文件，缩略图/截图/原图全部内嵌）")
md.append("- 实跑对象：`douyin-minigame-competition-mvp/game/build/web-mobile`（index.html 修改于 %s，sha256 %s…；v05 config sha256 %s…）" % (build.get("indexModifiedAt", ""), idx_sha, v05_sha))
md.append("- 取证方式：独立无头 Chrome（CDP 9333）打开构建快照（8766 端口），390×844@2x；每一步清空贴图捕获日志，抓“active 精灵屏显贴图”+“Sprite.spriteFrame setter 绘制贴图”+“asset: 命名节点”。")
md.append("- 本次增强：① 每张卡片左上角明确标注实跑结论（游戏实跑在用 / 未见·已登记 / 未见·仅打包 / 未进包），弹窗附实跑画面截图与出现位置；② 新增“来源分类筛选”与“来源分组总览”（%d 组）：同一份原图/同一批生成来源分组展示原图、提示词、切割处理结果。\n" % len(GROUPS_META))
md.append("## 结论数字\n")
md.append("| 分类 | 张数 | 说明 |")
md.append("|---|---|---|")
md.append("| 游戏实跑在用 | %d | 屏显 %d · 仅绘制帧 %d |" % (S["observed"], S["observedVisible"], S["observedDrawnOnly"]))
md.append("| 实跑未见 · 已登记资源表（启动会加载） | %d | 本次全部路径走完仍未见到显示 |" % S["unseenRegistered"])
md.append("| 实跑未见 · 仅打包未登记 | %d | 进包但默认不加载 |" % S["unseenBundled"])
md.append("| 未进运行包（磁盘源文件） | %d | 不占包体，可归档清理 |" % S["notBundled"])
md.append("| 运行包内图片合计 | %d | 登记资源表图片 %d 张 · 登记却不在构建里 %d 条 |" % (S["bundleImages"], S["manifestImages"], S["manifestMissingFromBuild"]))
md.append("| 取证检查点 / 战斗场次 / 截图 | %d / %d / %d | 控制台错误 %d · 异常 %d |" % (S["checkpoints"], S["battles"], S["shots"], S["consoleErrors"], S["exceptions"]))
md.append("")
md.append("## 来源分组（原图 · 提示词 · 切割处理结果）\n")
md.append("| 分组 | 类别 | 切割结果 | 游戏实跑在用 | 未见·已登记 | 未见·仅打包 | 原图 | 提示词 |")
md.append("|---|---|---:|---:|---:|---:|---|---|")
for g in GROUPS_META:
    gj = group_js[g["id"]]
    md.append("| %s | %s | %d | %d | %d | %d | %s | %s |" % (
        gj["title"], gj["category"], gj["total"], gj["observed"], gj["unseenRegistered"], gj["unseenBundled"],
        ("%d 张" % len(gj["sheets"])) if gj["sheets"] else "-", gj["promptTitle"] or "-"))
md.append("")
md.append("## 战斗画面元素实测对照（源码 + 编译产物 + 实跑取样）\n")
md.append("| 画面里看到的 | 游戏里实际怎么画的（核对结论） | 对应贴图与实跑状态 |")
md.append("|---|---|---|")
for el_name, how, assets, _ in BATTLE_AUDIT:
    clean = lambda s: s.replace("<code>", "`").replace("</code>", "`").replace("<b>", "**").replace("</b>", "**")
    md.append("| %s | %s | %s |" % (el_name, clean(how), clean(assets)))
md.append("")
md.append("- 核对依据：`douyin-minigame-competition-mvp/game/assets/scripts/presentation/GrayboxView.ts`（`drawV05Brick/drawBrick`、`drawV05Core`、`drawBall`、`drawPaddle`；`B12_BRICK_ASSETS`/`B17_BALL_ASSETS` 仅定义未使用）与 13:05 构建产物 `assets/main/index.js`（`dynamicSprite`/`dynamicAnimationSprite` 调用 0 次，`drawPaddle` 取 `A02`/`A03` 帧），以及本次实跑贴图取样（`v05:core/A02/sprite-sheet` 出现在 29 场战斗，无任何 `b12-combat`/`bricks-v3`/`b17/ball`/`b18/paddle` 贴图）。")
md.append("")
md.append("## 游戏实跑在用的素材文件（按出现场景）\n")
groups = {}
for f in observed:
    g = first_group(f) or "其他"
    groups.setdefault(g, []).append(f)
for g in GROUP_ORDER + sorted(k for k in groups if k not in GROUP_ORDER):
    if g not in groups:
        continue
    names = []
    for f in sorted(groups[g], key=lambda x: x["path"]):
        names.append("%s (`%s`)" % (base_name(f), f["rel"]))
    md.append("- **%s**（%d）：%s" % (g, len(groups[g]), "、".join(names)))
md.append("")
md.append("## 实跑未见 · 已登记资源表（启动时仍会整包加载）\n")
md.append("、".join("`%s`" % f["rel"] for f in sorted(unseen_reg, key=lambda x: x["rel"])) or "无")
md.append("")
md.append("## 实跑未见 · 仅打包未登记\n")
md.append("、".join("`%s`" % f["rel"] for f in sorted(unseen_bun, key=lambda x: x["rel"])) or "无")
md.append("")
md.append("## 边界与说明\n")
md.append("- 本报告只覆盖图片素材；音频、字体不在内。")
md.append("- 每次采样是一个时刻的画面快照；“实跑未见”仅代表本次测试路径（17 界面 + 额外界面 + 25 单战斗 + 暂停/改炉/Boss 提示/新手提示/轻提示/成功失败结算 + 4 件炉具）没触发，不能 100% 排除极稀有状态。")
md.append("- 战斗中砖块/炉核/挡板等当前版本主要由 Graphics 代码绘制，不经贴图；这类“没用到的贴图”会如实落在“实跑未见”里。")
md.append("- 来源分组：同一份批次原图 / 同一批生成来源归为一组；B12、B18 原始批次图源文件已按 2026-12-14 清理确认删除，报告中的原图为 2026-12-13 备份副本缩略图；程序化生成批次（v0.5 UI/核心动画/宝箱/箭头等）标注为无生图原图/提示词。")
md.append("- 缩略图、原图缩略与截图只写进 `_temp/asset-trace-v2/thumbs_v2/` 与 HTML 内嵌，不修改任何游戏素材。")
OUT_MD.parent.mkdir(parents=True, exist_ok=True)
OUT_MD.write_text("\n".join(md) + "\n", encoding="utf-8")
print("MD:", OUT_MD)
