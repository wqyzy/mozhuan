from __future__ import annotations

import colorsys
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
BASE = ROOT / "assets-source/furnace-fire/ui/button-frame-variants-20261214"
MASTER = BASE / "frame-1to1-214x312.png"
LOGICAL = (140, 24)
OUTPUTS = {
    "homepage-button-280x48.png": (280, 48),
    "homepage-button-560x96.png": (560, 96),
}


def median_color(values: list[tuple[int, int, int]]) -> tuple[int, int, int, int]:
    arr = np.asarray(values, dtype=np.float32)
    return tuple(int(v) for v in np.median(arr, axis=0)) + (255,)


def extract_palette() -> dict[str, tuple[int, int, int, int]]:
    im = Image.open(MASTER).convert("RGBA")
    pixels = [p[:3] for p in im.getdata() if p[3] == 255]
    dark, gold, cream = [], [], []
    for r, g, b in pixels:
        h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
        if v < 0.35:
            dark.append((r, g, b))
        elif 0.08 < h < 0.16 and s > 0.35 and v > 0.45:
            gold.append((r, g, b))
        elif v > 0.85 and s < 0.25:
            cream.append((r, g, b))
    return {
        "outer_dark": median_color(dark),
        "outer": median_color(dark),
        "gold": median_color(gold),
        "gold_dark": tuple(max(0, int(c * 0.72)) for c in median_color(gold)[:3]) + (255,),
        "center": median_color(cream),
        "center_light": tuple(min(255, int(c * 1.02)) for c in median_color(cream)[:3]) + (255,),
        "center_shadow": tuple(max(0, int(c * 0.90)) for c in median_color(cream)[:3]) + (255,),
        "stud": median_color(gold),
        "stud_light": tuple(min(255, int(c * 1.08)) for c in median_color(gold)[:3]) + (255,),
    }


def shape_points(w: int, h: int, cut: int = 2) -> list[tuple[int, int]]:
    return [
        (cut, 0), (w - cut - 1, 0), (w - 1, cut), (w - 1, h - cut - 1),
        (w - cut - 1, h - 1), (cut, h - 1), (0, h - cut - 1), (0, cut),
    ]


def translate(points: list[tuple[int, int]], dx: int, dy: int) -> list[tuple[int, int]]:
    return [(x + dx, y + dy) for x, y in points]


def draw_button(p: dict) -> Image.Image:
    w, h = LOGICAL
    im = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    outer = shape_points(w, h, 2)
    gold = translate(shape_points(w - 4, h - 4, 2), 2, 2)
    center = translate(shape_points(w - 6, h - 6, 2), 3, 3)
    d.polygon(outer, fill=p["outer_dark"])
    d.line(outer + [outer[0]], fill=p["outer"], width=1)
    d.polygon(gold, fill=p["gold"])
    d.line(gold + [gold[0]], fill=p["gold_dark"], width=1)
    d.polygon(center, fill=p["center"])
    d.line(center + [center[0]], fill=p["center_shadow"], width=1)
    d.line([(2, 0), (w - 3, 0)], fill=p["outer"], width=1)
    d.line([(0, 2), (0, h - 3)], fill=p["outer"], width=1)
    d.line([(4, 2), (w - 5, 2)], fill=p["stud_light"], width=1)
    d.line([(2, 4), (2, h - 5)], fill=p["stud_light"], width=1)
    d.line([(5, 3), (w - 6, 3)], fill=p["center_light"], width=1)
    for x, y in ((2, 2), (w - 3, 2), (2, h - 3), (w - 3, h - 3)):
        d.point((x, y), fill=p["stud"])
    return im


def checkerboard(size: tuple[int, int], cell: int = 12) -> Image.Image:
    im = Image.new("RGBA", size, (217, 209, 194, 255))
    d = ImageDraw.Draw(im)
    for y in range(0, size[1], cell):
        for x in range(0, size[0], cell):
            if (x // cell + y // cell) % 2:
                d.rectangle((x, y, x + cell - 1, y + cell - 1), fill=(207, 198, 182, 255))
    return im


def font(size: int) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    for path in (r"C:\Windows\Fonts\msyh.ttc", r"C:\Windows\Fonts\segoui.ttf", r"C:\Windows\Fonts\arial.ttf"):
        if Path(path).exists():
            return ImageFont.truetype(path, size)
    return ImageFont.load_default()


def make_previews(button: Image.Image) -> None:
    bg = checkerboard((button.width + 48, button.height + 96), 16)
    bg.alpha_composite(button, (24, 48))
    d = ImageDraw.Draw(bg)
    d.text((24, 14), "HOMEPAGE PRIMARY BUTTON / 280x48 LOGICAL / 560x96 DISPLAY", font=font(18), fill=(32, 32, 48, 255))
    bg.save(BASE / "homepage-button-preview.png")

    text_bg = checkerboard((button.width + 48, button.height + 96), 16)
    text_bg.alpha_composite(button, (24, 48))
    td = ImageDraw.Draw(text_bg)
    label = "查看场景订单"
    bbox = td.textbbox((0, 0), label, font=font(30))
    tw, th = bbox[2] - bbox[0], bbox[3] - bbox[1]
    td.text((24 + (button.width - tw) // 2, 48 + (button.height - th) // 2 - bbox[1]), label, font=font(30), fill=(32, 32, 48, 255))
    td.text((24, 14), "TEXT PREVIEW / RUNTIME LABEL NOT BAKED INTO ASSET", font=font(18), fill=(32, 32, 48, 255))
    text_bg.save(BASE / "homepage-button-text-preview.png")


def main() -> None:
    palette = extract_palette()
    native = draw_button(palette)
    report = {"master": str(MASTER.relative_to(ROOT)), "logical_size": list(LOGICAL), "palette": palette, "outputs": []}
    for name, size in OUTPUTS.items():
        scale = size[0] // LOGICAL[0]
        output = native.resize(size, Image.Resampling.NEAREST)
        path = BASE / name
        output.save(path)
        alpha = output.getchannel("A")
        report["outputs"].append({
            "path": str(path.relative_to(ROOT)),
            "size": list(size),
            "scale": scale,
            "alpha_values": sorted(set(alpha.getdata())),
            "transparent_ratio": round(alpha.histogram()[0] / (size[0] * size[1]), 4),
            "colors": len(output.getcolors(maxcolors=256) or []),
        })
    make_previews(native.resize(OUTPUTS["homepage-button-560x96.png"], Image.Resampling.NEAREST))
    (BASE / "homepage-button-report.json").write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps(report, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
