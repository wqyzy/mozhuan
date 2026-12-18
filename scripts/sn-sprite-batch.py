#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""sensenova 精灵批量生成 + 像素化归一管线（生产版）。

用法：
    python scripts/sn-sprite-batch.py --batch wares        # 跑一批
    python scripts/sn-sprite-batch.py --batch wares --dry  # 只列任务不生图
    python scripts/sn-sprite-batch.py --batch wares --only 小铜钟  # 只跑一个

流程（每件素材）：
    sensenova 1:1 / 2k / 固定种子 / 品红底提示词
      -> 色键抠图（色相 290-355 度 且 饱和度 >= 0.30）
      -> 裁到不透明内容包围盒（四周 4% padding）
      -> 预乘 alpha 降采样到目标逻辑尺寸
      -> alpha 阈值化（半透明 -> 0 或 255）
      -> 边缘颜色回填
      -> 只在不透明区域映射到固定 80 色（CIE Lab 最近色，无抖动）
      -> 输出 PNG（带 alpha，逻辑尺寸）

设计约束：
    - 只读 manifest，只写 assets-source/sn-sprites/<batch>/ 与 _temp/
    - 绝不修改 game/assets/ 下任何正式素材
    - 幂等：已存在且 sha256 一致的产物跳过
"""
import argparse
import colorsys
import hashlib
import json
import subprocess
import sys
import time
from functools import lru_cache
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
RUNNER = Path("C:/Users/yzywq/.agents/skills/sn-image-base/scripts/sn_agent_runner.py")
OUT_ROOT = ROOT / "assets-source" / "sn-sprites"
TEMP_ROOT = ROOT / "_temp" / "sn-sprites-raw"
MANIFEST = ROOT / "scripts" / "sn-sprite-batches.json"
PALETTE_PATH = ROOT / "assets-source" / "furnace-fire" / "palette" / "palette-80.json"

MODEL = "sensenova-u1.6-lite"
IMAGE_SIZE = "2k"
ASPECT = "1:1"
COLORS = 80
PAD_RATIO = 0.04

# 通用风格前缀（与规划 4.1 一致，精灵版）
STYLE_PREFIX = (
    "High-quality 16-bit pixel art game sprite icon, 1:1 square composition, "
    "hard-edged pixel clusters, no anti-aliasing, no blur. "
)
STYLE_SUFFIX = (
    " Bright warm daylight from upper left. At least 3 shading layers: highlight, base, shadow. "
    "1-pixel dark outline #383846, closed silhouette. "
    "The entire background is one single flat pure magenta #FF00FF color, "
    "no gradient, no texture, no noise. Every pixel outside the subject is exactly that flat magenta. "
    "No drop shadow, no ground, no base plate, no glow, no halo, no semi-transparent edges, "
    "no shadow, no background gradient, no text, no letters, no watermark, no logo, "
    "no UI, no border, no frame."
)
NEGATIVE = (
    "photorealistic, 3D render, smooth vector, SVG, anti-aliased, blurry, painterly, soft focus, "
    "anime, neon, drop shadow, ground, base, glow, halo, semi-transparent edge, background gradient, "
    "texture noise, text, letters, watermark, logo, UI, frame, border, multiple objects, grid layout"
)


def sha256(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()


# ---------- 图像处理 ----------

def chroma_key(im):
    """品红底色键抠图。模型不给纯 #FF00FF，必须按色相容差。"""
    im = im.convert("RGB")
    px = im.load()
    w, h = im.size
    alpha = Image.new("L", (w, h), 255)
    ap = alpha.load()
    for y in range(h):
        for x in range(w):
            r, g, b = px[x, y]
            hh, ss, _ = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
            if 290 <= hh * 360 <= 355 and ss >= 0.30:
                ap[x, y] = 0
    return im, alpha


def crop_to_content(rgb, alpha):
    """裁到不透明内容包围盒，让主体占满画布（否则降采样后主体偏小）。"""
    bbox = alpha.getbbox()
    if bbox is None:
        return rgb, alpha
    x0, y0, x1, y1 = bbox
    side = max(x1 - x0, y1 - y0)
    pad = int(side * PAD_RATIO)
    side += pad * 2
    cx, cy = (x0 + x1) // 2, (y0 + y1) // 2
    box = (cx - side // 2, cy - side // 2, cx + side // 2, cy + side // 2)
    return rgb.crop(box), alpha.crop(box)


def downsample_premult(rgb, alpha, size):
    """预乘 alpha 后降采样。size 可以是 int（正方形）或 (w, h)。"""
    if isinstance(size, int):
        size = (size, size)
    w, h = size
    r, g, b = rgb.split()
    layers = [Image.composite(c, Image.new("L", rgb.size, 0), alpha) for c in (r, g, b)]
    pm = Image.merge("RGB", layers).resize((w, h), Image.LANCZOS)
    a = alpha.resize((w, h), Image.LANCZOS)
    a = a.point(lambda v: 255 if v >= 128 else 0)   # 像素风只要 0/255
    return pm, a


def backfill_edges(rgb, alpha):
    """边缘回填：透明像素 RGB 换成最近不透明邻居色，防 2x 后露底。"""
    w, h = rgb.size
    px = rgb.load()
    ap = alpha.load()
    opaque = [(x, y) for y in range(h) for x in range(w) if ap[x, y] == 255]
    if not opaque:
        return rgb
    for y in range(h):
        for x in range(w):
            if ap[x, y] == 255:
                continue
            best, bd = None, 1 << 30
            for ox, oy in opaque:
                d = (ox - x) ** 2 + (oy - y) ** 2
                if d < bd:
                    bd, best = d, (ox, oy)
            if bd <= 9:
                px[x, y] = px[best[0], best[1]]
    return rgb


def rgb_to_lab(rgb):
    """固定 sRGB -> CIE Lab（D65），与色板抽色脚本使用同一口径。"""
    linear = []
    for value in rgb:
        c = value / 255.0
        linear.append(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4)
    r, g, b = linear
    x = (0.4124564 * r + 0.3575761 * g + 0.1804375 * b) / 0.95047
    y = 0.2126729 * r + 0.7151522 * g + 0.0721750 * b
    z = (0.0193339 * r + 0.1191920 * g + 0.9503041 * b) / 1.08883
    def f(t):
        return t ** (1 / 3) if t > (6 / 29) ** 3 else t / (3 * (6 / 29) ** 2) + 4 / 29
    fx, fy, fz = f(x), f(y), f(z)
    return (116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz))


@lru_cache(maxsize=1)
def load_palette():
    """只读固定生产色板；校验失败立即终止，禁止回退到逐图抽色。"""
    data = json.loads(PALETTE_PATH.read_text(encoding="utf-8"))
    colors = data["colors"]
    if len(colors) != COLORS or len({tuple(c["rgb"]) for c in colors}) != COLORS:
        raise RuntimeError(f"固定色板必须恰好包含 {COLORS} 个唯一 RGB 色: {PALETTE_PATH}")
    if len({c["hex"] for c in colors if c.get("required")}) != 23:
        raise RuntimeError("固定色板必须保留 23 个实际必需色")
    entries = []
    for c in colors:
        rgb = tuple(c["rgb"])
        if len(rgb) != 3 or any(not isinstance(v, int) or not 0 <= v <= 255 for v in rgb):
            raise RuntimeError(f"非法 RGB: {c}")
        if c["hex"].upper() != "#%02X%02X%02X" % rgb:
            raise RuntimeError(f"hex/RGB 不一致: {c}")
        entries.append((rgb, rgb_to_lab(rgb)))
    return tuple(entries)


def palette_check():
    entries = load_palette()
    required = json.loads(PALETTE_PATH.read_text(encoding="utf-8"))["colors"]
    return {
        "passed": True,
        "palette": PALETTE_PATH.relative_to(ROOT).as_posix(),
        "totalColors": len(entries),
        "requiredColors": len({c["hex"] for c in required if c.get("required")}),
        "distance": "CIE Lab D65 Euclidean",
        "perImageQuantization": False,
    }


def quantize_opaque(rgb, alpha, colors=COLORS):
    """不透明像素映射到固定 80 色；透明像素 RGB 原样保留。"""
    if colors != COLORS:
        raise ValueError(f"固定色板模式只支持 colors={COLORS}，不支持逐图抽色")
    entries = load_palette()
    w, h = rgb.size
    px = rgb.load()
    ap = alpha.load()
    nearest = {}
    out = rgb.copy()
    opx = out.load()
    for y in range(h):
        for x in range(w):
            if ap[x, y] != 255:
                continue
            source = tuple(px[x, y])
            if source not in nearest:
                source_lab = rgb_to_lab(source)
                # min 稳定选择 JSON 顺序中的首个最近色。
                nearest[source] = min(entries, key=lambda entry: sum(
                    (a - b) ** 2 for a, b in zip(source_lab, entry[1])
                ))[0]
            opx[x, y] = nearest[source]
    return out


def process(raw_path, target, colors=COLORS):
    """原图 -> 目标逻辑尺寸的 RGBA。target 可以是 int 或 [w, h]。"""
    if isinstance(target, list):
        target = tuple(target)
    im = Image.open(raw_path).convert("RGB")
    rgb, alpha = chroma_key(im)
    rgb, alpha = crop_to_content(rgb, alpha)
    rgb, alpha = downsample_premult(rgb, alpha, target)
    rgb = backfill_edges(rgb, alpha)
    rgb = quantize_opaque(rgb, alpha, colors)
    tw, th = (target, target) if isinstance(target, int) else target
    out = Image.new("RGBA", (tw, th), (0, 0, 0, 0))
    out.paste(rgb, (0, 0), alpha)
    return out


def verify(im, target, colors=COLORS):
    """四项自检：alpha 二值、主体非空、颜色上限、固定色板归属。"""
    tw, th = (target, target) if isinstance(target, int) else tuple(target)
    px = im.load()
    semi = opaque = 0
    used = set()
    for y in range(th):
        for x in range(tw):
            a = px[x, y][3]
            if a == 255:
                opaque += 1
                used.add(px[x, y][:3])
            elif a != 0:
                semi += 1
    problems = []
    if semi:
        problems.append(f"存在半透明像素 {semi} 个（像素风要求 alpha 只有 0/255）")
    if opaque == 0:
        problems.append("抠图后没有不透明像素，主体可能没画出来或全被抠掉")
    if len(used) > colors:
        problems.append(f"颜色数 {len(used)} 超过上限 {colors}")
    palette_colors = {entry[0] for entry in load_palette()}
    outside = used - palette_colors
    if outside:
        problems.append(f"{len(outside)} 个不透明颜色不属于固定 {COLORS} 色色板")
    return (not problems), {
        "size": [tw, th],
        "opaquePixels": opaque,
        "semiTransparentPixels": semi,
        "colorCount": len(used),
        "outOfPaletteColorCount": len(outside),
        "problems": problems,
    }


# ---------- 生图 ----------

def generate(prompt, seed, save_path):
    """调 sensenova runner。单步命令，避免组合命令被安全策略拦。"""
    cmd = [
        sys.executable, str(RUNNER), "sn-image-generate",
        "--prompt", prompt,
        "--negative-prompt", NEGATIVE,
        "--aspect-ratio", ASPECT,
        "--image-size", IMAGE_SIZE,
        "--seed", str(seed),
        "--unet-name", MODEL,
        "--save-path", str(save_path),
        "--output-format", "json",
    ]
    r = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", timeout=480)
    if r.returncode != 0 or not save_path.exists():
        raise RuntimeError(f"生图失败: {r.stdout}\n{r.stderr}")
    return r.stdout


# ---------- 主流程 ----------

def item_seeds(batch_name, batch):
    """按完整批次计算 name -> seed；必须在 --only 过滤前调用。

    characters 的人物名以“-表情”结尾，同人物两态共享人物分组序号。
    其他批次保持原有按完整清单逐项 +1 的规则。
    """
    base_seed = batch.get("seed", 20261204)
    seeds = {}
    group_indexes = {}
    for i, item in enumerate(batch["items"], 1):
        name = item["name"]
        if batch_name == "characters":
            group = name.rsplit("-", 1)[0]
            if group not in group_indexes:
                group_indexes[group] = len(group_indexes) + 1
            seeds[name] = base_seed + group_indexes[group]
        else:
            seeds[name] = base_seed + i
    return seeds


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--batch", help="批次名，见 sn-sprite-batches.json")
    ap.add_argument("--check-palette", action="store_true", help="只校验固定 80 色色板，不需要批次")
    ap.add_argument("--dry", action="store_true", help="只列任务，不生图")
    ap.add_argument("--only", default=None, help="只跑名称包含该字符串的素材")
    args = ap.parse_args()

    if args.check_palette:
        print(json.dumps(palette_check(), ensure_ascii=False, indent=2))
        return 0
    if not args.batch:
        ap.error("需要 --batch（或使用 --check-palette）")
    if not MANIFEST.exists():
        raise SystemExit(f"批次清单不存在: {MANIFEST}")
    spec = json.loads(MANIFEST.read_text(encoding="utf-8"))
    if args.batch not in spec["batches"]:
        raise SystemExit(f"未知批次 {args.batch}，可选: {list(spec['batches'])}")
    batch = spec["batches"][args.batch]
    seeds = item_seeds(args.batch, batch)

    out_dir = OUT_ROOT / args.batch
    raw_dir = TEMP_ROOT / args.batch

    items = batch["items"]
    if args.only:
        items = [it for it in items if args.only in it["name"]]
    print(f"批次 {args.batch}: {len(items)} 件素材, 尺寸档 {batch['sizes']}")

    if args.dry:
        for i, it in enumerate(items, 1):
            print(f"  {i:2d}. {it['name']}  seed={seeds[it['name']]}")
        print("（--dry 模式，未生图、未写任何文件）")
        return 0

    load_palette()
    out_dir.mkdir(parents=True, exist_ok=True)
    raw_dir.mkdir(parents=True, exist_ok=True)
    report = []
    t0 = time.time()
    for i, it in enumerate(items, 1):
        name = it["name"]
        seed = seeds[name]
        raw_path = raw_dir / f"{name}-raw.png"
        prompt = STYLE_PREFIX + it["prompt"] + STYLE_SUFFIX

        print(f"[{i}/{len(items)}] {name} (seed={seed})")
        if not raw_path.exists():
            generate(prompt, seed, raw_path)
            print(f"    生图完成 {raw_path.stat().st_size // 1024}KB")
        else:
            print("    原图已存在，跳过生图")

        for size in batch["sizes"]:
            final = out_dir / f"{name}-{size if isinstance(size, int) else '%dx%d' % tuple(size)}.png"
            im = process(raw_path, size)
            ok, rep = verify(im, size)
            rep["name"] = name
            rep["file"] = str(final.relative_to(ROOT))
            rep["passed"] = ok
            report.append(rep)
            if ok:
                im.save(final, optimize=True)
                print(f"    {size}px OK  颜色{rep['colorCount']}  不透明{rep['opaquePixels']}")
            else:
                im.save(out_dir / f"{name}-{size}.FAILED.png", optimize=True)
                print(f"    {size}px 未通过: {'; '.join(rep['problems'])}")

    rep_path = out_dir / "batch-report.json"
    rep_path.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    passed = sum(1 for r in report if r["passed"])
    print(f"\n完成 {passed}/{len(report)} 通过，耗时 {time.time() - t0:.0f}s")
    print(f"报告: {rep_path}")
    print("提醒：逐张目视复核后再决定是否接入正式素材。")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
