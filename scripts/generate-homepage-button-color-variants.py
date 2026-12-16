from __future__ import annotations

import json
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
BASE = ROOT / "assets-source/furnace-fire/ui/button-frame-variants-20261214"
OUT = BASE / "homepage-color-variants"
LOGICAL = (140, 24)

VARIANTS = {
    "navy-gold": {
        "label": "深蓝金",
        "outer": (32, 32, 48, 255),
        "outer_dark": (14, 23, 45, 255),
        "inner": (242, 163, 58, 255),
        "inner_dark": (176, 104, 24, 255),
        "stud": (246, 187, 105, 255),
        "stud_light": (255, 241, 205, 255),
    },
    "burgundy-gold": {
        "label": "暗红金",
        "outer": (90, 31, 42, 255),
        "outer_dark": (42, 13, 22, 255),
        "inner": (224, 163, 58, 255),
        "inner_dark": (150, 88, 24, 255),
        "stud": (246, 208, 138, 255),
        "stud_light": (255, 236, 190, 255),
    },
    "teal-copper": {
        "label": "深青铜",
        "outer": (31, 78, 74, 255),
        "outer_dark": (18, 48, 47, 255),
        "inner": (201, 122, 61, 255),
        "inner_dark": (139, 75, 33, 255),
        "stud": (230, 176, 106, 255),
        "stud_light": (255, 214, 150, 255),
    },
    "purple-silver": {
        "label": "紫银",
        "outer": (74, 54, 92, 255),
        "outer_dark": (35, 24, 48, 255),
        "inner": (190, 188, 205, 255),
        "inner_dark": (112, 108, 132, 255),
        "stud": (225, 220, 235, 255),
        "stud_light": (250, 246, 255, 255),
    },
    "slate-silver": {
        "label": "灰蓝银",
        "outer": (55, 72, 88, 255),
        "outer_dark": (28, 40, 54, 255),
        "inner": (176, 196, 210, 255),
        "inner_dark": (98, 122, 142, 255),
        "stud": (214, 228, 238, 255),
        "stud_light": (246, 252, 255, 255),
    },
    "brown-champagne": {
        "label": "棕香槟",
        "outer": (92, 64, 45, 255),
        "outer_dark": (48, 32, 23, 255),
        "inner": (222, 184, 112, 255),
        "inner_dark": (148, 104, 48, 255),
        "stud": (246, 216, 158, 255),
        "stud_light": (255, 242, 208, 255),
    },
}

CENTER = (254, 241, 227, 255)
CENTER_LIGHT = (255, 245, 231, 255)
CENTER_SHADOW = (228, 216, 204, 255)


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
    inner = translate(shape_points(w - 4, h - 4, 2), 2, 2)
    center = translate(shape_points(w - 6, h - 6, 2), 3, 3)
    d.polygon(outer, fill=p["outer_dark"])
    d.line(outer + [outer[0]], fill=p["outer"], width=1)
    d.polygon(inner, fill=p["inner"])
    d.line(inner + [inner[0]], fill=p["inner_dark"], width=1)
    d.polygon(center, fill=CENTER)
    d.line(center + [center[0]], fill=CENTER_SHADOW, width=1)
    d.line([(2, 0), (w - 3, 0)], fill=p["outer"], width=1)
    d.line([(0, 2), (0, h - 3)], fill=p["outer"], width=1)
    d.line([(4, 2), (w - 5, 2)], fill=p["stud_light"], width=1)
    d.line([(2, 4), (2, h - 5)], fill=p["stud_light"], width=1)
    d.line([(5, 3), (w - 6, 3)], fill=CENTER_LIGHT, width=1)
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


def export() -> list[dict]:
    (OUT / "production").mkdir(parents=True, exist_ok=True)
    records = []
    alpha_reference = None
    for slug, p in VARIANTS.items():
        native = draw_button(p)
        alpha = native.getchannel("A")
        if alpha_reference is None:
            alpha_reference = alpha.tobytes()
        else:
            assert alpha.tobytes() == alpha_reference, f"Shape mismatch: {slug}"
        hi = native.resize((560, 96), Image.Resampling.NEAREST)
        lo = native.resize((280, 48), Image.Resampling.NEAREST)
        hi_path = OUT / f"homepage-button-{slug}-560x96.png"
        lo_path = OUT / "production" / f"homepage-button-{slug}-280x48.png"
        hi.save(hi_path)
        lo.save(lo_path)
        records.append({
            "id": slug,
            "label": p["label"],
            "high_res": str(hi_path.relative_to(ROOT)),
            "production": str(lo_path.relative_to(ROOT)),
            "sizes": [[560, 96], [280, 48]],
            "colors": len(hi.getcolors(maxcolors=256) or []),
            "alpha_values": sorted(set(hi.getchannel("A").getdata())),
            "center_rgba": list(hi.getpixel((280, 48))),
        })
    (OUT / "manifest.json").write_text(json.dumps(records, ensure_ascii=False, indent=2), encoding="utf-8")
    return records


def make_overview(records: list[dict]) -> None:
    cell_w, cell_h = 600, 180
    header = 70
    sheet = Image.new("RGBA", (cell_w * 2, header + cell_h * 3), (243, 237, 223, 255))
    d = ImageDraw.Draw(sheet)
    d.text((18, 16), "HOMEPAGE BUTTON COLOR VARIANTS / SAME SHAPE + CENTER", font=font(22), fill=(32, 32, 48, 255))
    d.text((18, 46), "仅改变外框与内框配色 · 560×96 高清 · 280×48 生产尺寸", font=font(15), fill=(80, 75, 68, 255))
    for index, item in enumerate(records):
        row, col = divmod(index, 2)
        x0, y0 = col * cell_w, header + row * cell_h
        sheet.paste(checkerboard((cell_w, cell_h)), (x0, y0))
        asset = Image.open(ROOT / item["high_res"]).convert("RGBA")
        sheet.alpha_composite(asset, (x0 + (cell_w - asset.width) // 2, y0 + 36))
        label = f"{item['label']} / {item['id'].upper()}"
        bbox = d.textbbox((0, 0), label, font=font(16))
        d.text((x0 + (cell_w - (bbox[2] - bbox[0])) // 2, y0 + 10), label, font=font(16), fill=(32, 32, 48, 255))
        bbox = d.textbbox((0, 0), "560×96 / 280×48", font=font(13))
        d.text((x0 + (cell_w - (bbox[2] - bbox[0])) // 2, y0 + cell_h - 26), "560×96 / 280×48", font=font(13), fill=(80, 75, 68, 255))
    sheet.save(OUT / "homepage-color-variants-overview.png")


def main() -> None:
    records = export()
    make_overview(records)
    print(f"Generated {len(records)} color variants")
    print(OUT)


if __name__ == "__main__":
    main()
