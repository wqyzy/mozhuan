"""生成 P02 场景大厅左右翻页的 128px 像素箭头盘。

输出：
  assets-source/furnace-fire/ui/p02-arrows-20261214/arrow-left-128.png
  assets-source/furnace-fire/ui/p02-arrows-20261214/arrow-right-128.png
  assets-source/furnace-fire/ui/p02-arrows-20261214/contact-sheet.png
  game/assets/v05/formal/icons-b04/icon-arrow-left-128.png(.meta)
  game/assets/v05/formal/icons-b04/icon-arrow-right-128.png(.meta)

只使用炉城 v3 已登记色，32 逻辑格 × 4 倍最近邻输出 128×128，透明底。
"""
from __future__ import annotations
import hashlib
import json
import math
import uuid
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "assets-source/furnace-fire/ui/p02-arrows-20261214"
GAME = ROOT / "game/assets/v05/formal/icons-b04"
TEMPLATE_META = GAME / "icon-chest-128.png.meta"

PAL = {
    "paper": "#F3E6C8", "paperShade": "#E2D2AE", "paperDeep": "#C9B48A",
    "wood": "#8A6244", "woodDark": "#5C3F2A", "woodDeepest": "#3A281C",
    "ink": "#383846", "inkOnDark": "#FFF7E8",
    "ember": "#D97836", "emberLight": "#F2A33A", "emberGlow": "#FFE2A3", "emberDark": "#A8522A",
}
S = 32       # 逻辑像素格
SCALE = 4     # 最近邻放大倍数 → 128×128
C = 15.5      # 圆盘中心


def rgba(key: str) -> tuple[int, int, int, int]:
    h = PAL[key].lstrip("#")
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), 255)


def dist_to_segment(px: float, py: float, ax: float, ay: float, bx: float, by: float) -> float:
    vx, vy = bx - ax, by - ay
    wx, wy = px - ax, py - ay
    t = max(0.0, min(1.0, (wx * vx + wy * vy) / (vx * vx + vy * vy)))
    return math.hypot(px - (ax + vx * t), py - (ay + vy * t))


def chevron_left(x: float, y: float) -> bool:
    """粗笔画「‹」：两段圆头粗斜线并集。"""
    return (dist_to_segment(x, y, 7.2, 16.0, 16.6, 7.2) <= 2.35
            or dist_to_segment(x, y, 7.2, 16.0, 16.6, 24.8) <= 2.35)


def cell_color(gx: int, gy: int, mirror: bool) -> str | None:
    x, y = gx + 0.5, gy + 0.5
    dx, dy = x - C, y - C
    r = math.hypot(dx, dy)
    if r > 15.15:
        return None
    if r > 14.1:
        return "woodDeepest"            # 最深外轮廓
    if r > 12.55:
        lit = -dx - dy                  # 左上受光，右下压暗
        if lit > 15: return "emberGlow"
        if lit > 7: return "emberLight"
        if lit > -8: return "ember"
        return "emberDark"
    if r > 11.5:
        return "woodDark"               # 内圈木框
    if r < 10.9:
        ax = 31 - gx if mirror else gx
        if chevron_left(ax + 0.5, gy + 0.5):
            # 粗箭头：上半亮、下半暖金；与铜盘形成高对比
            return "inkOnDark" if (gy + 0.5 < 17 and ax + 0.5 < 18) else "emberGlow"
        if chevron_left(ax + 0.5 - 1.1, gy + 0.5 - 1.1):
            return "woodDeepest"        # 1 格右下落影
    # 木盘内部：上亮下深，保留一条水平像素明暗分界
    return "woodDark" if gy < 17 else "woodDeepest"


def make_arrow(mirror: bool) -> Image.Image:
    img = Image.new("RGBA", (S * SCALE, S * SCALE), (0, 0, 0, 0))
    px = img.load()
    for gy in range(S):
        for gx in range(S):
            key = cell_color(gx, gy, mirror)
            if key is None:
                continue
            color = rgba(key)
            for oy in range(SCALE):
                for ox in range(SCALE):
                    px[gx * SCALE + ox, gy * SCALE + oy] = color
    return img


def write_meta(png: Path, display_name: str) -> None:
    meta_path = png.with_suffix(png.suffix + ".meta")
    if meta_path.exists():
        return
    meta = json.loads(TEMPLATE_META.read_text(encoding="utf-8"))
    old = meta["uuid"]
    new = str(uuid.uuid4())
    text = json.dumps(meta, ensure_ascii=False, indent=2)
    text = text.replace(old, new).replace("icon-chest-128", display_name)
    meta_path.write_text(text + "\n", encoding="utf-8")


def main() -> None:
    SRC.mkdir(parents=True, exist_ok=True)
    for side, mirror in (("left", False), ("right", True)):
        img = make_arrow(mirror)
        source_png = SRC / f"arrow-{side}-128.png"
        img.save(source_png)
        game_png = GAME / f"icon-arrow-{side}-128.png"
        if game_png.exists():
            raise SystemExit(f"refusing to overwrite existing asset: {game_png}")
        img.save(game_png)
        write_meta(game_png, f"icon-arrow-{side}-128")

    # 供人工查看的 4 倍放大接触表：米纸与深棕两种底，左右两向。
    sheet = Image.new("RGBA", (640, 520), rgba("paper"))
    draw = ImageDraw.Draw(sheet)
    draw.rectangle([0, 260, 640, 520], fill=rgba("woodDeepest"))
    for index, side in enumerate(("left", "right")):
        img = Image.open(SRC / f"arrow-{side}-128.png").convert("RGBA").resize((256, 256), Image.Resampling.NEAREST)
        sheet.alpha_composite(img, (20 + index * 280, 2))
        sheet.alpha_composite(img, (20 + index * 280, 262))
    sheet.save(SRC / "contact-sheet.png")

    manifest = {
        "generatedAt": "2026-12-14",
        "generator": "scripts/generate-p02-arrow-sprites.py",
        "grid": [S, S], "scale": SCALE, "size": [S * SCALE, S * SCALE],
        "sourcePalette": "game/assets/scripts/presentation/theme/tokens.ts: FURNACE_CITY_PALETTE",
        "files": {},
    }
    for side in ("left", "right"):
        name = f"arrow-{side}-128.png"
        data = (SRC / name).read_bytes()
        manifest["files"][name] = {"sha256": hashlib.sha256(data).hexdigest(), "bytes": len(data)}
    (SRC / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print("generated P02 arrow sprites in", SRC)


if __name__ == "__main__":
    main()
