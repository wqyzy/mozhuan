from __future__ import annotations

import json
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parents[1]
BASE = ROOT / "assets-source/furnace-fire/ui/button-frame-variants-20261214"
OUT = BASE / "homepage-light-states"
LOGICAL = (140, 24)

P = {
    "outer": (32, 32, 48, 255),
    "outer_dark": (14, 23, 45, 255),
    "inner": (242, 163, 58, 255),
    "inner_dark": (176, 104, 24, 255),
    "center": (254, 241, 227, 255),
    "center_light": (255, 248, 232, 255),
    "center_shadow": (228, 216, 204, 255),
    "stud": (246, 187, 105, 255),
    "stud_light": (255, 241, 205, 255),
}


def shape_points(w: int, h: int, cut: int = 2) -> list[tuple[int, int]]:
    return [
        (cut, 0), (w - cut - 1, 0), (w - 1, cut), (w - 1, h - cut - 1),
        (w - cut - 1, h - 1), (cut, h - 1), (0, h - cut - 1), (0, cut),
    ]


def translate(points: list[tuple[int, int]], dx: int, dy: int) -> list[tuple[int, int]]:
    return [(x + dx, y + dy) for x, y in points]


def draw_body(state: str) -> Image.Image:
    w, h = LOGICAL
    im = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    outer = shape_points(w, h, 2)
    inner = translate(shape_points(w - 4, h - 4, 2), 2, 2)
    center = translate(shape_points(w - 6, h - 6, 2), 3, 3)
    center_color = P["center"]
    if state == "pressed":
        center_color = (246, 233, 219, 255)
    d.polygon(outer, fill=P["outer_dark"])
    d.line(outer + [outer[0]], fill=P["outer"], width=1)
    d.polygon(inner, fill=P["inner"])
    d.line(inner + [inner[0]], fill=P["inner_dark"], width=1)
    d.polygon(center, fill=center_color)
    d.line(center + [center[0]], fill=P["center_shadow"], width=1)
    d.line([(2, 0), (w - 3, 0)], fill=P["outer"], width=1)
    d.line([(0, 2), (0, h - 3)], fill=P["outer"], width=1)
    d.line([(4, 2), (w - 5, 2)], fill=P["stud_light"], width=1)
    d.line([(2, 4), (2, h - 5)], fill=P["stud_light"], width=1)
    for x, y in ((2, 2), (w - 3, 2), (2, h - 3), (w - 3, h - 3)):
        d.point((x, y), fill=P["stud"])

    shade = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    sd = ImageDraw.Draw(shade)
    if state == "normal":
        sd.line([(5, 3), (w - 6, 3)], fill=(255, 255, 255, 70), width=1)
        sd.line([(5, h - 4), (w - 6, h - 4)], fill=(120, 82, 40, 38), width=1)
    elif state == "hover":
        sd.line([(5, 3), (w - 6, 3)], fill=(255, 255, 255, 120), width=1)
        sd.line([(5, h - 4), (w - 6, h - 4)], fill=(120, 82, 40, 52), width=1)
        sd.line([(3, 5), (3, h - 6)], fill=(255, 255, 255, 45), width=1)
    else:
        sd.line([(5, 3), (w - 6, 3)], fill=(110, 72, 35, 78), width=1)
        sd.line([(5, h - 4), (w - 6, h - 4)], fill=(255, 255, 255, 92), width=1)
        sd.line([(3, 5), (3, h - 6)], fill=(110, 72, 35, 45), width=1)
    im.alpha_composite(shade)
    return im


def add_outer_shadow(body: Image.Image, strength: int = 1) -> Image.Image:
    pad = 4
    canvas = Image.new("RGBA", (body.width + pad * 2, body.height + pad * 2 + 2), (0, 0, 0, 0))
    mask = body.getchannel("A")
    shadow = Image.new("RGBA", body.size, (10, 16, 28, 0))
    shadow.putalpha(mask.point(lambda v: int(v * 0.22 * strength)))
    layer = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    layer.alpha_composite(shadow, (pad, pad + 2))
    layer = layer.filter(ImageFilter.GaussianBlur(1))
    canvas.alpha_composite(layer)
    canvas.alpha_composite(body, (pad, pad))
    return canvas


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
    OUT.mkdir(parents=True, exist_ok=True)
    records = []
    frames = []
    for state, strength in (("normal", 0.75), ("hover", 1.15), ("pressed", 0.45)):
        body = draw_body(state)
        hi = body.resize((560, 96), Image.Resampling.NEAREST)
        hi_path = OUT / f"homepage-button-navy-gold-{state}-560x96.png"
        hi.save(hi_path)
        demo = add_outer_shadow(body, strength).resize((592, 128), Image.Resampling.NEAREST)
        demo_path = OUT / f"homepage-button-navy-gold-{state}-shadow-592x128.png"
        demo.save(demo_path)
        frames.append(demo)
        records.append({
            "state": state,
            "button": str(hi_path.relative_to(ROOT)),
            "shadow_demo": str(demo_path.relative_to(ROOT)),
            "shadow_strength": strength,
            "alpha_values": sorted(set(hi.getchannel("A").getdata())),
        })
    (OUT / "manifest.json").write_text(json.dumps(records, ensure_ascii=False, indent=2), encoding="utf-8")
    return records, frames


def make_overview(frames: list[Image.Image]) -> None:
    cell_w, cell_h = 620, 210
    header = 70
    sheet = Image.new("RGBA", (cell_w * 3, header + cell_h), (243, 237, 223, 255))
    d = ImageDraw.Draw(sheet)
    d.text((18, 16), "HOMEPAGE BUTTON LIGHT STATES / NORMAL · HOVER · PRESSED", font=font(22), fill=(32, 32, 48, 255))
    d.text((18, 46), "淡高光 + 内阴影 + 外侧投影 · 560×96 按钮本体", font=font(15), fill=(80, 75, 68, 255))
    labels = [("normal", "正常"), ("hover", "悬停"), ("pressed", "按下")]
    for col, (state, label) in enumerate(labels):
        x0 = col * cell_w
        sheet.paste(checkerboard((cell_w, cell_h)), (x0, header))
        sheet.alpha_composite(frames[col], (x0 + (cell_w - frames[col].width) // 2, header + 36))
        text = f"{label} / {state.upper()}"
        bbox = d.textbbox((0, 0), text, font=font(17))
        d.text((x0 + (cell_w - (bbox[2] - bbox[0])) // 2, header + 8), text, font=font(17), fill=(32, 32, 48, 255))
    sheet.save(OUT / "homepage-light-states-overview.png")


def make_gif(frames: list[Image.Image]) -> None:
    gif_frames = []
    for frame in frames:
        bg = checkerboard(frame.size, 16)
        bg.alpha_composite(frame)
        gif_frames.append(bg.convert("RGB"))
    gif_frames[0].save(OUT / "homepage-light-states.gif", save_all=True, append_images=gif_frames[1:], duration=[800, 500, 350], loop=0, disposal=2)


def main() -> None:
    records, frames = export()
    make_overview(frames)
    make_gif(frames)
    print(json.dumps(records, ensure_ascii=False, indent=2))
    print(OUT)


if __name__ == "__main__":
    main()
