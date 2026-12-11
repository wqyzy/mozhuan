from pathlib import Path
import json, hashlib, wave, xml.etree.ElementTree as ET
from PIL import Image
from fontTools.ttLib import TTFont

root=Path(r"D:\ccproject\douyin-minigame-competition")
base=root/"assets-source"/"furnace-fire"/"assets"/"p0"
report={"schemaVersion":1,"checkedAt":"2026-12-01","ok":True,"errors":[],"warnings":[],"categories":{},"totalBytes":0}

def err(msg): report["ok"]=False; report["errors"].append(msg)
def warn(msg): report["warnings"].append(msg)
def sha(p):
    h=hashlib.sha256()
    with p.open("rb") as f:
        for b in iter(lambda:f.read(1024*1024),b""): h.update(b)
    return h.hexdigest()
def resolve(value,manifest_dir):
    p=Path(value)
    if p.is_absolute(): return p
    if (root/p).exists(): return root/p
    return manifest_dir/p

required={
 "gameplay":{"brick_normal","brick_heavy","brick_rule","brick_eye","paddle_old_tongs","ball_ember","drop_spark","drop_water","drop_charcoal","drop_tongs","boss_bell","boss_shield","boss_core","particle_spark","particle_smoke"},
 "ui":{"panel_frame","button_primary","button_secondary","hud_frame","tab_orders","tab_tools","tab_forge","tab_codex","icon_fire","icon_coin","icon_settings","lantern_on","lantern_off","grade_coarse","grade_good","grade_fine","grade_divine","progress_fill","bond_shangyuan","fire_mark_full","fire_mark_shallow","scroll_page"},
 "content":{"fenguangchui","cuojinzhan","guanmo","fengxiang","tiantan","huanshui","fenglu","qingbangshou","denggou","dengjia","dengzhaotuo","lihua","xiaotongzhong","cui","alu","tongbo","zhishi","npc_ajin","npc_xinbo","npc_louxiazi","npc_heisan","npc_zhupopo"},
 "audio":{"sfx_hammer","sfx_brick_break","sfx_catch","sfx_quench","sfx_coin","sfx_ware_in","sfx_fail","sfx_ui_click","sfx_bell","bgm_furnace_loop"},
 "backgrounds":{"bg_shop","bg_gameplay","bg_boss","loc_banjianlu","loc_gongsuo","loc_zanzuo","loc_tanshi","loc_feijizhong","loc_dengshijie","loc_zhonglou"}
}

for cat,req in required.items():
    mp=base/cat/"manifest.json"
    if not mp.exists(): err(f"missing manifest: {mp}"); continue
    data=json.loads(mp.read_text(encoding="utf-8"))
    items=data.get("assets") or data.get("items") or []
    ids=[str(x.get("id")) for x in items]
    missing=req-set(ids)
    if missing: err(f"{cat} missing ids: {sorted(missing)}")
    cat_bytes=0
    for it in items:
        aid=str(it.get("id"))
        files={}
        for k in ["path","file","svg","png","jpg","mp3"]:
            v=it.get(k)
            if v: files["audio" if k in ("path","file") else k]=v
        hashes=it.get("sha256")
        if isinstance(hashes,dict): hashes=hashes
        elif isinstance(hashes,str): hashes={next(iter(files)):hashes} if files else {}
        else: hashes={}
        for k,key in [("svg","svg_sha256"),("png","sha256"),("jpg","jpg_sha256"),("mp3","mp3_sha256")]:
            if it.get(key): hashes.setdefault(k,it[key])
        for kind,value in files.items():
            p=resolve(value,mp.parent)
            if not p.exists(): err(f"{cat}/{aid} missing file: {value}"); continue
            cat_bytes+=p.stat().st_size
            expected=hashes.get(kind)
            if expected and sha(p)!=expected: err(f"{cat}/{aid} hash mismatch: {value}")
            if kind=="svg":
                try: ET.parse(p)
                except Exception as e: err(f"{cat}/{aid} invalid SVG: {e}")
            elif kind in ("png","jpg"):
                try:
                    with Image.open(p) as im:
                        if kind=="png":
                            ew=it.get("png_width") or (it.get("width",0)*2)
                            eh=it.get("png_height") or (it.get("height",0)*2)
                            if ew and eh and im.size!=(ew,eh): err(f"{cat}/{aid} PNG size {im.size} expected {(ew,eh)}")
                        else:
                            ew=it.get("width"); eh=it.get("height")
                            if ew and eh and im.size!=(ew,eh): err(f"{cat}/{aid} JPG size {im.size} expected {(ew,eh)}")
                except Exception as e: err(f"{cat}/{aid} invalid image: {e}")
            elif kind=="audio":
                try:
                    with wave.open(str(p),"rb") as w:
                        if w.getframerate()!=22050 or w.getnchannels()!=1 or w.getsampwidth()!=2: err(f"{cat}/{aid} WAV format mismatch")
                except Exception as e: err(f"{cat}/{aid} invalid WAV: {e}")
    report["categories"][cat]={"count":len(items),"bytes":cat_bytes,"missing":sorted(missing)}
    report["totalBytes"]+=cat_bytes

# Fonts and glyph coverage
fm=base/"fonts"/"font-subset-manifest.json"
if not fm.exists(): err("missing font manifest")
else:
    fd=json.loads(fm.read_text(encoding="utf-8"))
    subset_chars=fd.get("subsetCharacters",{})
    font_bytes=0
    for f in fd["fonts"]:
        required_chars=set(subset_chars.get("sansP0" if "Sans" in f["id"] else "serifDisplay",""))
        p=root/f["file"]
        if not p.exists(): err(f"missing font: {f['file']}"); continue
        font_bytes+=p.stat().st_size
        if sha(p)!=f["sha256"]: err(f"font hash mismatch: {f['file']}")
        try:
            font=TTFont(p)
            cmap=set()
            for table in font["cmap"].tables: cmap.update(table.cmap.keys())
            missing=[c for c in required_chars if ord(c) not in cmap and not c.isspace()]
            if missing: err(f"font missing {len(missing)} glyphs: {f['file']}")
        except Exception as e: err(f"invalid font: {f['file']}: {e}")
    report["categories"]["fonts"]={"count":len(fd["fonts"]),"bytes":font_bytes}
    report["totalBytes"]+=font_bytes

# Coverage paths
cp=base/"script-asset-coverage.json"
if cp.exists():
    cov=json.loads(cp.read_text(encoding="utf-8"))
    for item in cov["items"]:
        if item["tier"]!="P0" or item["status"]!="ready": continue
        for part in item["assetPath"].split(" + "):
            p=base/part
            if not p.exists(): err(f"coverage missing: {item['contentId']} -> {part}")
else:
    err("missing script-asset-coverage.json")

out=root/"docs"/"validation"
out.mkdir(parents=True,exist_ok=True)
(out/"2026-12-01-p0-assets-validation.json").write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding="utf-8")
lines=["---","title: P0 素材批量验收","status: active","owner: AI","created: 2026-12-01","updated: 2026-12-01","source: P0 素材自动验收脚本","tags: [validation, assets, p0, furnace-fire]","---","","# P0 素材批量验收","","- 结果："+("通过" if report["ok"] else "未通过"),f"- 登记资产：{sum(v.get('count',0) for v in report['categories'].values())}",f"- 文件总字节：{report['totalBytes']}","","## 分类","","| 类别 | 数量 | 字节 |","|---|---:|---:|"]
for k,v in report["categories"].items(): lines.append(f"| {k} | {v.get('count',0)} | {v.get('bytes',0)} |")
lines+=["","## 错误",""]
lines += ["- "+x for x in report["errors"]] or ["- 无"]
lines+=["","## 警告",""]
lines += ["- "+x for x in report["warnings"]] or ["- 无"]
(out/"2026-12-01-p0-assets-validation.md").write_text("\n".join(lines)+"\n",encoding="utf-8")
print(json.dumps({"ok":report["ok"],"errors":report["errors"],"warnings":report["warnings"],"totalBytes":report["totalBytes"]},ensure_ascii=False,indent=2))
