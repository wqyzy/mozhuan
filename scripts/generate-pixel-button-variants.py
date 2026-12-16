from __future__ import annotations

import json
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "assets-source/furnace-fire/ui/button-frame-variants-20261214"
SCALE = 4

CASES = {
    "wide": {"logical": (80, 24), "output": (320, 96), "label": "横向拉长"},
    "short": {"logical": (64, 16), "output": (256, 64), "label": "纵向缩短"},
}

VARIANTS = {
    "classic": {
        "label": "经典深蓝金",
        "shape": "classic",
        "outer": (32, 32, 48, 255),
        "outer_dark": (14, 23, 45, 255),
        "outer_light": (56, 56, 72, 255),
        "gold": (242, 163, 58, 255),
        "gold_light": (246, 187, 105, 255),
        "gold_dark": (176, 104, 24, 255),
        "center": (248, 240, 208, 255),
        "center_light": (255, 248, 226, 255),
        "center_shadow": (224, 210, 176, 255),
        "stud": (246, 187, 105, 255),
        "stud_light": (255, 241, 205, 255),
    },
    "bronze": {
        "label": "青铜绿铜",
        "shape": "stepped",
        "outer": (31, 78, 74, 255),
        "outer_dark": (18, 48, 47, 255),
        "outer_light": (58, 112, 105, 255),
        "gold": (201, 122, 61, 255),
        "gold_light": (230, 176, 106, 255),
        "gold_dark": (139, 75, 33, 255),
        "center": (243, 230, 200, 255),
        "center_light": (255, 244, 218, 255),
        "center_shadow": (214, 198, 179, 255),
        "stud": (230, 176, 106, 255),
        "stud_light": (255, 214, 150, 255),
    },
    "burgundy": {
        "label": "暗红金",
        "shape": "chamfer",
        "outer": (90, 31, 42, 255),
        "outer_dark": (42, 13, 22, 255),
        "outer_light": (128, 52, 62, 255),
        "gold": (224, 163, 58, 255),
        "gold_light": (246, 208, 138, 255),
        "gold_dark": (150, 88, 24, 255),
        "center": (247, 231, 207, 255),
        "center_light": (255, 244, 224, 255),
        "center_shadow": (224, 198, 170, 255),
        "stud": (246, 208, 138, 255),
        "stud_light": (255, 236, 190, 255),
    },
}


def shape_points(w: int, h: int, style: str) -> list[tuple[int, int]]:
    if style == "classic":
        cut = max(1, min(2, h // 10))
        return [
            (cut, 0), (w - cut - 1, 0), (w - 1, cut), (w - 1, h - cut - 1),
            (w - cut - 1, h - 1), (cut, h - 1), (0, h - cut - 1), (0, cut),
        ]
    if style == "stepped":
        s = 2 if w >= 20 and h >= 12 else 1
        return [
            (s, 0), (w - s - 1, 0), (w - s - 1, 1), (w - 1, 1),
            (w - 1, h - s - 1), (w - s - 1, h - s - 1), (w - s - 1, h - 1),
            (s, h - 1), (s, h - s - 1), (0, h - s - 1), (0, 1), (s, 1),
        ]
    cut = max(2, min(4, h // 6))
    return [
        (cut, 0), (w - cut - 1, 0), (w - 1, cut), (w - 1, h - cut - 1),
        (w - cut - 1, h - 1), (cut, h - 1), (0, h - cut - 1), (0, cut),
    ]


def translated(points: list[tuple[int, int]], dx: int, dy: int) -> list[tuple[int, int]]:
    return [(x + dx, y + dy) for x, y in points]


def draw_stud(d: ImageDraw.ImageDraw, x: int, y: int, style: str, p: dict) -> None:
    if style == "diamond":
        d.polygon([(x + 1, y), (x + 2, y + 1), (x + 1, y + 2), (x, y + 1)], fill=p["stud"])
        d.point((x + 1, y), fill=p["stud_light"])
        return
    d.rectangle((x, y, x + 1, y + 1), fill=p["stud"])
    d.point((x, y), fill=p["stud_light"])
    if style == "hole":
        d.point((x + 1, y + 1), fill=p["outer_dark"])


def draw_button(w: int, h: int, variant: str) -> Image.Image:
    p = VARIANTS[variant]
    style = p["shape"]
    im = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)

    outer = shape_points(w, h, style)
    gold = translated(shape_points(w - 4, h - 4, style), 2, 2)
    center = translated(shape_points(w - 8, h - 8, style), 4, 4)

    d.polygon(outer, fill=p["outer_dark"])
    d.line(outer + [outer[0]], fill=p["outer"], width=1)
    d.polygon(gold, fill=p["gold"])
    d.line(gold + [gold[0]], fill=p["gold_dark"], width=1)
    d.polygon(center, fill=p["center"])
    d.line(center + [center[0]], fill=p["center_shadow"], width=1)

    # Top-left pixel highlight and bottom-right shadow keep the frame readable at small sizes.
    d.line([(outer[0][0], 0), (outer[1][0], 0)], fill=p["outer_light"], width=1)
    d.line([(0, outer[-1][1]), (0, outer[-2][1])], fill=p["outer_light"], width=1)
    d.line([(gold[0][0], 2), (gold[1][0], 2)], fill=p["gold_light"], width=1)
    d.line([(2, gold[-1][1]), (2, gold[-2][1])], fill=p["gold_light"], width=1)
    d.line([(center[0][0], 4), (center[1][0], 4)], fill=p["center_light"], width=1)
    d.line([(center[-2][0], h - 5), (center[-3][0], h - 5)], fill=p["center_shadow"], width=1)

    stud_off = 3 if h >= 20 else 2
    stud_style = "hole" if variant == "bronze" else "diamond" if variant == "burgundy" else "square"
    positions = [
        (stud_off, stud_off),
        (w - stud_off - 2, stud_off),
        (stud_off, h - stud_off - 2),
        (w - stud_off - 2, h - stud_off - 2),
    ]
    for x, y in positions:
        draw_stud(d, x, y, stud_style, p)
    return im


def export_assets() -> list[dict]:
    OUT.mkdir(parents=True, exist_ok=True)
    records = []
    for case_name, case in CASES.items():
        w, h = case["logical"]
        for variant_name, variant in VARIANTS.items():
            native = draw_button(w, h, variant_name)
            out_w, out_h = case["output"]
            output = native.resize((out_w, out_h), Image.Resampling.NEAREST)
            path = OUT / f"{case_name}-{variant_name}-{out_w}x{out_h}.png"
            output.save(path)
            records.append({
                "case": case_name,
                "case_label": case["label"],
                "variant": variant_name,
                "variant_label": variant["label"],
                "logical_size": [w, h],
                "output_size": [out_w, out_h],
                "path": str(path.relative_to(ROOT)),
                "colors": len(output.getcolors(maxcolors=256) or []),
                "transparent_ratio": round(output.getchannel("A").histogram()[0] / (out_w * out_h), 4),
            })
    (OUT / "manifest.json").write_text(json.dumps(records, ensure_ascii=False, indent=2), encoding="utf-8")
    return records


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


def make_overview(records: list[dict]) -> None:
    cell_w, cell_h = 360, 190
    header = 74
    sheet = Image.new("RGBA", (cell_w * 3, header + cell_h * 2), (243, 237, 223, 255))
    d = ImageDraw.Draw(sheet)
    d.text((18, 16), "PIXEL BUTTON FRAME VARIANTS / 2 RATIOS x 3 STYLES", font=font(22), fill=(32, 32, 48, 255))
    d.text((18, 46), "透明底 · 4x 最近邻 · 外框 / 内框 / 中心 / 角钉均为像素绘制", font=font(15), fill=(80, 75, 68, 255))
    for index, item in enumerate(records):
        row, col = divmod(index, 3)
        x0, y0 = col * cell_w, header + row * cell_h
        sheet.paste(checkerboard((cell_w, cell_h)), (x0, y0))
        asset = Image.open(ROOT / item["path"]).convert("RGBA")
        sheet.alpha_composite(asset, (x0 + (cell_w - asset.width) // 2, y0 + 42))
        title = f"{item['case_label']} {item['output_size'][0]}x{item['output_size'][1]}"
        label = f"{item['variant_label']} / {item['variant'].upper()}"
        bbox = d.textbbox((0, 0), title, font=font(16))
        d.text((x0 + (cell_w - (bbox[2] - bbox[0])) // 2, y0 + 10), title, font=font(16), fill=(32, 32, 48, 255))
        bbox = d.textbbox((0, 0), label, font=font(14))
        d.text((x0 + (cell_w - (bbox[2] - bbox[0])) // 2, y0 + cell_h - 28), label, font=font(14), fill=(80, 75, 68, 255))
    sheet.save(OUT / "button-variants-overview.png")


def main() -> None:
    records = export_assets()
    make_overview(records)
    print(f"Generated {len(records)} button PNGs")
    print(OUT)


if __name__ == "__main__":
    main()
