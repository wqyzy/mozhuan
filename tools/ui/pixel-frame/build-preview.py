"""
对比与预览构建：把代码渲染结果与原图同位置裁切做并排、叠加、误差统计，
并生成自包含的 preview.html（图片以 base64 内嵌，无外链）。

用法：python tools/ui/pixel-frame/build-preview.py
"""
from __future__ import annotations

import base64
import io
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[3]
OUT = ROOT / "assets-source/furnace-fire/ui/frame-button-replica-20261214"
SRC = Image.open(OUT / "source/screen-title-source.png").convert("RGB")
SCALE = 3

# 原图裁切框（与渲染逻辑尺寸 1:1 对应）
PANEL_BOX = (68, 676, 872, 925)     # 804x249 = 268x83 @3x
BUTTON_BOX = (234, 1159, 693, 1267)  # 459x108 = 153x36 @3x
PANEL_MARGIN = 10
BUTTON_MARGIN = 6


def load_render(path: Path) -> Image.Image:
    im = Image.open(path).convert("RGBA")
    return im


def trim_margin(im: Image.Image, margin: int) -> Image.Image:
    m = margin * SCALE
    return im.crop((m, m, im.width - m, im.height - m))


def on_bg(im: Image.Image, color=(24, 20, 18)) -> Image.Image:
    bg = Image.new("RGBA", im.size, (*color, 255))
    bg.alpha_composite(im)
    return bg.convert("RGB")


def label(im: Image.Image, text: str, h: int = 26) -> Image.Image:
    out = Image.new("RGB", (im.width, im.height + h), (18, 15, 13))
    out.paste(im, (0, h))
    d = ImageDraw.Draw(out)
    d.text((8, 7), text, fill=(214, 198, 170))
    return out


def stack(ims: list[Image.Image], gap: int = 10) -> Image.Image:
    w = max(i.width for i in ims)
    h = sum(i.height for i in ims) + gap * (len(ims) - 1)
    out = Image.new("RGB", (w, h), (18, 15, 13))
    y = 0
    for im in ims:
        out.paste(im, (0, y))
        y += im.height + gap
    return out


def b64(im: Image.Image) -> str:
    buf = io.BytesIO()
    im.save(buf, format="PNG", optimize=True)
    return "data:image/png;base64," + base64.b64encode(buf.getvalue()).decode()


def mae(a: Image.Image, b: Image.Image) -> dict:
    x = np.asarray(a.convert("RGB")).astype(float)
    y = np.asarray(b.convert("RGB")).astype(float)
    d = np.abs(x - y)
    m = d.mean()
    near = (d.max(axis=2) <= 24).mean()
    return {"mae": round(float(m), 2), "within24": round(float(near) * 100, 1)}


panel_rnd_full = load_render(OUT / "panel/dialog-panel-864x309.png")
button_rnd_full = load_render(OUT / "button/start-button-495x144.png")
panel_rnd = trim_margin(panel_rnd_full, PANEL_MARGIN)
button_rnd = trim_margin(button_rnd_full, BUTTON_MARGIN)

panel_src = SRC.crop(PANEL_BOX)
button_src = SRC.crop(BUTTON_BOX)

assert panel_rnd.size == panel_src.size, (panel_rnd.size, panel_src.size)
assert button_rnd.size == button_src.size, (button_rnd.size, button_src.size)

(OUT / "comparison").mkdir(parents=True, exist_ok=True)

# 并排对照
panel_cmp = stack([
    label(panel_src, "原图裁切 / source"),
    label(on_bg(panel_rnd), "代码渲染 / procedural"),
])
panel_cmp.save(OUT / "comparison/panel-source-vs-code.png")

button_cmp = stack([
    label(button_src, "原图裁切 / source"),
    label(on_bg(button_rnd), "代码渲染 / procedural"),
])
button_cmp.save(OUT / "comparison/button-source-vs-code.png")

# 角部 12x 放大（原图 120x100 px → 4x 显示）
ZOOM = 4
corner_panel_src = SRC.crop((68 - 26, 676 - 26, 68 + 94, 676 + 74)).resize((480, 400), Image.NEAREST)
corner_panel_rnd = on_bg(panel_rnd_full).crop((30 - 26, 30 - 26, 30 + 94, 30 + 74)).resize((480, 400), Image.NEAREST)
corner_panel = stack([label(corner_panel_src, "原图 4x"), label(corner_panel_rnd, "渲染 4x")], gap=8)
corner_panel.save(OUT / "comparison/corner-panel-4x.png")

corner_button_src = SRC.crop((234 - 10, 1159 - 12, 234 + 110, 1159 + 88)).resize((480, 400), Image.NEAREST)
corner_button_rnd = on_bg(button_rnd_full).crop((18 - 10, 18 - 12, 18 + 110, 18 + 88)).resize((480, 400), Image.NEAREST)
corner_button = stack([label(corner_button_src, "原图 4x"), label(corner_button_rnd, "渲染 4x")], gap=8)
corner_button.save(OUT / "comparison/corner-button-4x.png")

# 误差统计：缩到逻辑分辨率后比对（排除原图文字对中心的干扰）
def logical(im: Image.Image, size) -> Image.Image:
    return im.resize(size, Image.BOX)


pw, ph = 268, 83
bw, bh = 153, 36
panel_src_l = logical(panel_src, (pw, ph))
panel_rnd_l = logical(on_bg(panel_rnd), (pw, ph))
button_src_l = logical(button_src, (bw, bh))
button_rnd_l = logical(on_bg(button_rnd), (bw, bh))

panel_all = mae(panel_src_l, panel_rnd_l)
# 只比外框环（去掉内部 30% 中心区，避开文字）
def ring(im: Image.Image, inset: int) -> Image.Image:
    w, h = im.size
    out = im.copy()
    ImageDraw.Draw(out).rectangle([inset, inset, w - 1 - inset, h - 1 - inset], fill=(0, 0, 0))
    return out

frame_src = panel_src_l.copy()
frame_rnd = panel_rnd_l.copy()
d = ImageDraw.Draw(frame_src); d.rectangle([16, 16, pw - 17, ph - 17], fill=(0, 0, 0))
d = ImageDraw.Draw(frame_rnd); d.rectangle([16, 16, pw - 17, ph - 17], fill=(0, 0, 0))
panel_frame = mae(frame_src, frame_rnd)
button_all = mae(button_src_l, button_rnd_l)

report = {
    "title": "对话框与按钮 · 代码复刻保真度报告",
    "method": "1 逻辑像素 = 原图 3 像素；两端各自按同尺寸裁切后缩小到逻辑分辨率，按 RGB 求平均绝对误差。",
    "panel": {
        "logical": [pw, ph],
        "mae_rgb": panel_all["mae"],
        "pixels_within_24": panel_all["within24"],
        "frame_ring_mae": panel_frame["mae"],
        "frame_ring_within24": panel_frame["within24"],
        "note": "整图误差含原图文字与云纹；外框环误差更能代表边框与回纹的接近程度。",
    },
    "button": {
        "logical": [bw, bh],
        "mae_rgb": button_all["mae"],
        "pixels_within_24": button_all["within24"],
        "note": "原图按钮中心有「开始营业」文字，代码素材不含文字，该项误差含文字差异。",
    },
}
(OUT / "report.json").write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

# ---------------------------------------------------------------- preview.html

panel_src_uri = b64(panel_src)
panel_rnd_uri = b64(on_bg(panel_rnd))
button_src_uri = b64(button_src)
button_rnd_uri = b64(on_bg(button_rnd))
corner_panel_uri = b64(corner_panel)
corner_button_uri = b64(corner_button)
panel_2x_uri = b64(on_bg(load_render(OUT / "panel/dialog-panel-576x206.png")))
button_2x_uri = b64(on_bg(load_render(OUT / "button/start-button-330x96.png")))

html = f"""<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>像素框与按钮 · 代码复刻对照</title>
<style>
  :root {{ --ink:#f5e6c8; --dim:#b9a583; --bg:#141110; --panel:#1d1815; --line:#3a2f26; --gold:#e0a63f; }}
  * {{ box-sizing:border-box; }}
  body {{ margin:0; background:var(--bg); color:var(--ink); font:14px/1.7 "PingFang SC","Microsoft YaHei",system-ui,sans-serif; }}
  header {{ padding:28px 24px 8px; max-width:1100px; margin:0 auto; }}
  h1 {{ font-size:22px; margin:0 0 6px; letter-spacing:.5px; }}
  h1 small {{ color:var(--dim); font-weight:400; font-size:13px; margin-left:8px; }}
  .lede {{ color:var(--dim); margin:0 0 18px; }}
  main {{ max-width:1100px; margin:0 auto; padding:0 24px 60px; }}
  section {{ background:var(--panel); border:1px solid var(--line); border-radius:10px; padding:18px; margin:18px 0; }}
  h2 {{ font-size:15px; margin:0 0 12px; color:var(--gold); letter-spacing:.5px; }}
  .cmp {{ position:relative; width:100%; max-width:864px; margin:0 auto; user-select:none; }}
  .cmp .layer {{ position:relative; }}
  .cmp img {{ display:block; width:100%; image-rendering:pixelated; }}
  .cmp .top {{ position:absolute; inset:0; overflow:hidden; }}
  .cmp .top img {{ position:absolute; inset:0; }}
  .cmp .bar {{ position:absolute; top:0; bottom:0; width:2px; background:var(--gold); box-shadow:0 0 0 1px #0008; cursor:ew-resize; }}
  .cmp .bar::after {{ content:"↔"; position:absolute; top:50%; left:50%; transform:translate(-50%,-50%); background:var(--gold); color:#2a1a06; width:30px; height:30px; border-radius:50%; display:grid; place-items:center; font-size:14px; }}
  .row {{ display:flex; flex-wrap:wrap; gap:12px; align-items:center; margin-top:14px; }}
  .row label {{ color:var(--dim); font-size:12px; }}
  input[type=range] {{ accent-color:var(--gold); }}
  .btn {{ background:#2a221c; color:var(--ink); border:1px solid var(--line); border-radius:6px; padding:5px 12px; cursor:pointer; font-size:12px; }}
  .btn[aria-pressed=true] {{ border-color:var(--gold); color:var(--gold); }}
  .grid2 {{ display:grid; grid-template-columns:1fr 1fr; gap:14px; }}
  @media (max-width:760px) {{ .grid2 {{ grid-template-columns:1fr; }} }}
  figure {{ margin:0; }}
  figcaption {{ color:var(--dim); font-size:12px; margin-top:6px; }}
  .checker {{ background-image:linear-gradient(45deg,#2a2420 25%,transparent 25%),linear-gradient(-45deg,#2a2420 25%,transparent 25%),linear-gradient(45deg,transparent 75%,#2a2420 75%),linear-gradient(-45deg,transparent 75%,#2a2420 75%); background-size:16px 16px; background-position:0 0,0 8px,8px -8px,-8px 0; background-color:#181513; }}
  table {{ width:100%; border-collapse:collapse; font-size:13px; }}
  th,td {{ text-align:left; padding:7px 8px; border-bottom:1px solid var(--line); }}
  th {{ color:var(--dim); font-weight:500; }}
  code {{ background:#241d18; padding:1px 5px; border-radius:4px; font-size:12px; }}
  .muted {{ color:var(--dim); font-size:12px; }}
</style>
</head>
<body>
<header>
  <h1>像素框与按钮 · 代码复刻<small>对话框 268×83 / 按钮 153×36（逻辑像素）</small></h1>
  <p class="lede">全部图形由 <code>pixel-frame.mjs</code> 用矩形、线段与噪声绘制，未使用任何贴图。下面把原图同位置裁切和代码渲染放在一起，拖动中间的金线做 A/B 对比。</p>
</header>
<main>

<section>
  <h2>1 · 对话框面板（原图 / 渲染 1:1 对照）</h2>
  <div class="cmp" id="cmpPanel">
    <div class="layer"><img src="{panel_src_uri}" alt="原图面板"></div>
    <div class="top" id="panelTop"><img src="{panel_rnd_uri}" alt="代码渲染面板"></div>
    <div class="bar" id="panelBar" style="left:50%"></div>
  </div>
  <div class="row">
    <label>拖动对比</label>
    <input type="range" min="0" max="100" value="50" id="panelRange" style="flex:1">
    <button class="btn" data-alpha="cmpPanel" aria-pressed="false">显示透明底</button>
  </div>
</section>

<section>
  <h2>2 · 开始营业按钮（文字运行时叠加，素材不含文字）</h2>
  <div class="cmp" id="cmpButton" style="max-width:459px">
    <div class="layer"><img src="{button_src_uri}" alt="原图按钮"></div>
    <div class="top" id="buttonTop"><img src="{button_rnd_uri}" alt="代码渲染按钮"></div>
    <div class="bar" id="buttonBar" style="left:50%"></div>
  </div>
  <div class="row">
    <label>拖动对比</label>
    <input type="range" min="0" max="100" value="50" id="buttonRange" style="flex:1">
    <button class="btn" data-alpha="cmpButton" aria-pressed="false">显示透明底</button>
  </div>
</section>

<section>
  <h2>3 · 角部放大（左：原图 4x，右：渲染 4x）</h2>
  <div class="grid2">
    <figure><img src="{corner_panel_uri}" style="width:100%;image-rendering:pixelated" alt="面板角部对照">
      <figcaption>面板左上角：双回旋金饰、木框受光、羊皮纸颗粒。</figcaption></figure>
    <figure><img src="{corner_button_uri}" style="width:100%;image-rendering:pixelated" alt="按钮角部对照">
      <figcaption>按钮左端：深木外框 + 金线 + 竖排回纹，红底带渐变与刷痕。</figcaption></figure>
  </div>
</section>

<section>
  <h2>4 · 导出尺寸与分辨率</h2>
  <div class="grid2">
    <figure><img src="{panel_2x_uri}" style="width:100%;image-rendering:pixelated" alt="面板 2x">
      <figcaption>面板 2x：576×206（含 20px 透明留白）</figcaption></figure>
    <figure><img src="{button_2x_uri}" style="width:100%;image-rendering:pixelated" alt="按钮 2x">
      <figcaption>按钮 2x：330×96（含 12px 透明留白）</figcaption></figure>
  </div>
</section>

<section>
  <h2>5 · 保真度与边界</h2>
  <table>
    <tr><th>对象</th><th>逻辑尺寸</th><th>整图平均误差</th><th>±24 内像素</th><th>外框环误差</th></tr>
    <tr><td>对话框面板</td><td>{pw}×{ph}</td><td>{report['panel']['mae_rgb']}</td><td>{report['panel']['pixels_within_24']}%</td><td>{report['panel']['frame_ring_mae']}（±24 内 {report['panel']['frame_ring_within24']}%）</td></tr>
    <tr><td>开始营业按钮</td><td>{bw}×{bh}</td><td>{report['button']['mae_rgb']}</td><td>{report['button']['pixels_within_24']}%</td><td>—</td></tr>
  </table>
  <p class="muted">误差按「同尺寸裁切 → 缩到逻辑分辨率 → RGB 平均绝对误差」计算。面板整图误差包含原图的两行文字与云纹，按钮误差包含「开始营业」四个字，因此外框环数据更能代表边框和回纹的接近程度。</p>
  <p class="muted">原图是 AI 生成的像素插画，像素块并不严格对齐整数网格（大量 2～3px 混排、边缘软过渡）。因此代码复刻能对齐的是：逻辑尺寸、框层结构、回纹走向、配色与颗粒感密度，而不是逐像素完全一致。</p>
</section>

<section>
  <h2>6 · 复现</h2>
  <p class="muted">渲染：<code>node tools/ui/pixel-frame/build.mjs</code>　对比与预览：<code>python tools/ui/pixel-frame/build-preview.py</code></p>
  <p class="muted">逻辑尺寸、框层颜色、回纹段和颗粒参数都在 <code>tools/ui/pixel-frame/pixel-frame.mjs</code> 顶部，改完重跑即可得到新图。</p>
</section>

</main>
<script>
  function bind(id, topId, barId, rangeId) {{
    const range = document.getElementById(rangeId);
    const top = document.getElementById(topId);
    const bar = document.getElementById(barId);
    const apply = () => {{
      const v = Number(range.value);
      top.style.clipPath = `inset(0 0 0 ${{v}}%)`;
      bar.style.left = v + '%';
    }};
    range.addEventListener('input', apply);
    apply();
  }}
  bind('cmpPanel','panelTop','panelBar','panelRange');
  bind('cmpButton','buttonTop','buttonBar','buttonRange');
  document.querySelectorAll('.btn').forEach(btn => {{
    btn.addEventListener('click', () => {{
      const el = document.getElementById(btn.dataset.alpha);
      const on = btn.getAttribute('aria-pressed') === 'true';
      btn.setAttribute('aria-pressed', String(!on));
      el.classList.toggle('checker', !on);
    }});
  }});
</script>
</body>
</html>
"""
(OUT / "preview.html").write_text(html, encoding="utf-8")
print("preview.html", len(html))
print(json.dumps(report, ensure_ascii=False, indent=2))
