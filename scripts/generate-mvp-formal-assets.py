#!/usr/bin/env python3
"""Generate the MVP formal pixel-art batch for Furnace Fire.

All raster assets are drawn on small native grids and exported with NEAREST.
Scene keyframes are consumed from the reproducible sensenova pipeline outputs.
"""
from __future__ import annotations

import hashlib
import json
import math
import random
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageFont, ImageStat

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "assets-source/furnace-fire/assets/mvp-formal-20261203"
STYLE_BIBLE_PATH = ROOT / "assets-source/furnace-fire/prompts/style-bible.json"

# The existing batch predates the style-bible schema. Keep its generator contract
# stable while making prompts/style-bible.json the single upstream source.
LEGACY_PALETTE_ALIASES = {
    "mountains": "mountain",
    "walls": "wall",
    "roofs": "roof",
    "timber": "wood",
}
LEGACY_PALETTE_EXTENSIONS = {
    "paper": ["#FFF4DD", "#FFF7D6"],
    "brass": ["#D9A66C", "#F2C66D"],
    "clay": ["#B94E3B"],
    "jade": ["#2F9E8F"],
    "iron": ["#454B4D"],
    "plum": ["#6B4E71"],
}


def load_style_tokens(path=STYLE_BIBLE_PATH):
    raw = json.loads(path.read_text(encoding="utf-8"))
    palette = dict(raw.get("palette", {}))
    for legacy_key, current_key in LEGACY_PALETTE_ALIASES.items():
        if legacy_key not in palette and current_key in palette:
            palette[legacy_key] = palette[current_key]
    for key, value in LEGACY_PALETTE_EXTENSIONS.items():
        palette.setdefault(key, value)
    required = [
        "outline", "paper", "sky", "snow", "water", "grass", "mountains",
        "walls", "roofs", "stone", "timber", "lantern", "furnace", "brass",
        "clay", "jade", "iron", "plum",
    ]
    missing = [key for key in required if key not in palette]
    if missing:
        raise ValueError(f"style-bible palette missing required keys: {', '.join(missing)}")
    return {
        "styleId": raw["id"],
        "name": raw["style"]["name"],
        "author": raw.get("author", "项目内部 AI 协作生成"),
        "palette": palette,
    }


T = load_style_tokens()
P = T["palette"]
O = P["outline"][0]
PAPER, PAPER2 = P["paper"]
SKY, SKY2 = P["sky"]
SNOW, SNOW2, SNOW3 = P["snow"]
WATER, WATER2, WATER3 = P["water"]
GRASS, GRASS2, GRASS3 = P["grass"]
MOUNT, MOUNT2, MOUNT3 = P["mountains"]
WALL, WALL2 = P["walls"]
ROOF, ROOF2, ROOF3 = P["roofs"]
STONE, STONE2 = P["stone"]
WOOD, WOOD2 = P["timber"]
LANTERN, ORANGE = P["lantern"]
FIRE, FIRE2 = P["furnace"]
BRASS, GOLD = P["brass"]
CLAY = P["clay"][0]
JADE = P["jade"][0]
IRON = P["iron"][0]
PLUM = P["plum"][0]
SKIN, SKIN2 = "#F0C49B", "#C98D68"
HAIR, HAIR2 = "#4A3B35", "#78604B"
PINK = "#D98E91"
MUTED, PALE = "#6E675C", "#DED5BE"
EXTRA_DARK = "#2B3033"
RARITY = ["#8D8A7E", "#2F9E8F", "#4D7EC9", "#8B6CA8", "#D9A441"]
RARITY_DARK = ["#5E5D57", "#1F6F65", "#335A91", "#5F477B", "#8A6427"]
RARITY_LIGHT = ["#E8E4D8", "#D9EEE2", "#DCE8F7", "#E7DDF0", "#FFF0BE"]
SEED = 20261203
AUTHOR = T["author"]
LICENSE = "项目原创；LicenseRef-FurnaceFire-Original"
ITEMS: list[dict] = []
PREVIEWS: list[tuple[str, str, Image.Image]] = []


def rgba(value, alpha=255):
    value = value.lstrip("#")
    return tuple(int(value[i:i + 2], 16) for i in (0, 2, 4)) + (alpha,)


def mix(a, b, t, alpha=255):
    ca, cb = rgba(a), rgba(b)
    return tuple(round(ca[i] * (1 - t) + cb[i] * t) for i in range(3)) + (alpha,)


def canvas(size):
    return Image.new("RGBA", size, (0, 0, 0, 0))


def rect(d, box, fill, outline=None, width=1):
    d.rectangle(box, fill=fill, outline=outline, width=width)


def ellipse(d, box, fill, outline=None, width=1):
    d.ellipse(box, fill=fill, outline=outline, width=width)


def poly(d, pts, fill, outline=O, width=2):
    d.polygon(pts, fill=fill)
    if outline is not None:
        d.line(pts + [pts[0]], fill=outline, width=width, joint="curve")


def line(d, pts, fill, width=2, edge=O):
    d.line(pts, fill=edge, width=width + 2, joint="curve")
    d.line(pts, fill=fill, width=width, joint="curve")


def thick_line(d, pts, color, width=3):
    line(d, pts, color, width)


def star(cx, cy, ro, ri, n=8, rotation=-math.pi / 2):
    return [(round(cx + (ro if i % 2 == 0 else ri) * math.cos(rotation + i * math.pi / n)),
             round(cy + (ro if i % 2 == 0 else ri) * math.sin(rotation + i * math.pi / n))) for i in range(n * 2)]


def hexagon(cx, cy, r, rotation=-math.pi / 2):
    return [(round(cx + r * math.cos(rotation + i * math.tau / 6)),
             round(cy + r * math.sin(rotation + i * math.tau / 6))) for i in range(6)]


def spark(d, x, y, color=FIRE2, size=3):
    rect(d, (x - 1, y - size, x + 1, y + size), color)
    rect(d, (x - size, y - 1, x + size, y + 1), color)


def sha256(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for block in iter(lambda: f.read(1024 * 1024), b""):
            h.update(block)
    return h.hexdigest()


def save_image(img: Image.Image, rel: str, size: tuple[int, int] | None = None):
    path = OUT / rel
    path.parent.mkdir(parents=True, exist_ok=True)
    if size is not None and img.size != size:
        img = img.resize(size, Image.Resampling.NEAREST)
    img.save(path, format="PNG", optimize=True)
    return path


def record_file(path: Path):
    dims = mode = None
    if path.suffix.lower() in (".png", ".jpg", ".jpeg"):
        with Image.open(path) as im:
            dims = list(im.size)
            mode = im.mode
    b = path.read_bytes()
    return {"file": path.relative_to(OUT).as_posix(), "dimensions": dims, "mode": mode,
            "bytes": len(b), "sha256": sha256(path)}


def add_item(iid, name, files, native, output, **extra):
    records = [record_file(p) if isinstance(p, Path) else p for p in files]
    ITEMS.append({"id": iid, "name": name, "files": records,
                  "nativeSize": list(native), "outputSize": list(output),
                  "bytes": sum(r["bytes"] for r in records), "author": AUTHOR,
                  "license": LICENSE, **extra})


def export_sprite(iid, name, slug, native: Image.Image, out_size=(256, 256), folder="sprites", **extra):
    rel = f"{folder}/{slug}.png"
    path = save_image(native, rel, out_size)
    add_item(iid, name, [path], native.size, out_size, source="deterministic Pillow pixel drawing", **extra)
    PREVIEWS.append((iid, slug, path))
    return path


def nine_patch(iid, name, slug, native: Image.Image, out_size, stretch, content, state="normal", folder="ui"):
    png_rel = f"{folder}/{slug}-{state}.png"
    json_rel = f"{folder}/{slug}-{state}.nine-patch.json"
    png = save_image(native, png_rel, out_size)
    doc = {"schemaVersion": 1, "id": iid, "state": state, "image": Path(png_rel).name,
           "width": out_size[0], "height": out_size[1], "stretch": stretch,
           "content": content, "padding": [0, 0, 0, 0], "textureFilter": "nearest",
           "transparent": True}
    meta = OUT / json_rel
    meta.parent.mkdir(parents=True, exist_ok=True)
    meta.write_text(json.dumps(doc, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    add_item(iid, name, [png, meta], native.size, out_size, state=state,
             source="deterministic Pillow pixel drawing", ninePatch=doc)
    PREVIEWS.append((iid, f"{slug}-{state}", png))
    return png


def font(size=18):
    for p in ("C:/Windows/Fonts/msyh.ttc", "C:/Windows/Fonts/DejaVuSans.ttf"):
        if Path(p).exists():
            return ImageFont.truetype(p, size)
    return ImageFont.load_default()


# ---------- ART-001 order tickets ----------
def ticket(state: str, size=(320, 85)):
    w, h = size
    im = canvas(size)
    d = ImageDraw.Draw(im)
    edge = {"normal": WOOD, "selected": GOLD, "locked": MUTED}[state]
    fill = {"normal": PAPER, "selected": PAPER2, "locked": PALE}[state]
    body = [(10, 2), (w - 10, 2), (w - 3, 8), (w - 1, h // 2),
            (w - 8, h - 3), (10, h - 3), (3, h - 9), (1, h // 2), (7, 8)]
    poly(d, body, rgba(fill), rgba(O), 3)
    inner = [(14, 7), (w - 14, 7), (w - 7, 12), (w - 6, h // 2),
             (w - 12, h - 8), (14, h - 8), (8, h - 13), (7, h // 2), (11, 12)]
    poly(d, inner, rgba(fill), rgba(edge), 2)
    # Side notches make the ticket silhouette readable without text.
    for x in (2, w - 3):
        d.ellipse((x - 7, h // 2 - 8, x + 7, h // 2 + 8), fill=(0, 0, 0, 0))
    # Perforation near the stub.
    stub = 54 if w > 300 else 46
    for y in range(12, h - 10, 8):
        d.line((stub, y, stub, min(y + 4, h - 10)), fill=rgba(edge), width=2)
    for x, y in ((18, 14), (w - 20, 14), (18, h - 16), (w - 20, h - 16)):
        d.rectangle((x - 3, y - 3, x + 3, y + 3), fill=rgba(O))
        d.rectangle((x - 1, y - 1, x + 1, y + 1), fill=rgba(BRASS))
    if state == "selected":
        d.rectangle((10, 10, w - 11, h - 11), outline=rgba(GOLD), width=3)
        poly(d, [(w - 42, 12), (w - 14, 12), (w - 14, 40)], rgba(GOLD), rgba(O), 2)
        d.line((w - 34, 25, w - 27, 32, w - 20, 20), fill=rgba(O), width=4)
        for y in (18, h - 20):
            poly(d, [(w // 2 - 12, y), (w // 2, y - 7), (w // 2 + 12, y), (w // 2, y + 7)], rgba(LANTERN), rgba(O), 1)
    elif state == "locked":
        for x in range(-20, w + 20, 18):
            for y in range(10, h - 8, 18):
                if (x + y) % 36 == 0:
                    d.line((x, y, x + 8, y + 8), fill=rgba(MUTED), width=2)
        cx, cy = w // 2, h // 2
        d.arc((cx - 10, cy - 17, cx + 10, cy + 3), 180, 360, fill=rgba(O), width=4)
        d.rectangle((cx - 14, cy - 5, cx + 14, cy + 15), fill=rgba(MUTED), outline=rgba(O), width=3)
        d.rectangle((cx - 2, cy, cx + 2, cy + 8), fill=rgba(PAPER))
    else:
        # Small copper seal; deliberately no letters.
        d.rectangle((w - 42, h // 2 - 10, w - 22, h // 2 + 10), fill=rgba(BRASS), outline=rgba(O), width=2)
        d.polygon([(w - 37, h // 2 - 5), (w - 32, h // 2), (w - 37, h // 2 + 5), (w - 27, h // 2 + 5)], fill=rgba(CLAY))
    return im


def render_tickets():
    for slug, size, out, stretch, content in [
        ("art-001_ticket-wide", (320, 85), (640, 170), [72, 18, 560, 150], [84, 28, 548, 138]),
        ("art-001_ticket-tall", (280, 125), (560, 250), [64, 24, 492, 218], [78, 36, 476, 206]),
    ]:
        for state in ("normal", "selected", "locked"):
            nine_patch("ART-001", "订单票券整套", slug, ticket(state, size), out, stretch, content, state)


# ---------- ART-002 rarity badges ----------
def rarity_badge(level: int):
    im = canvas((64, 64)); d = ImageDraw.Draw(im)
    c, dark, light = RARITY[level - 1], RARITY_DARK[level - 1], RARITY_LIGHT[level - 1]
    cx = cy = 32
    if level == 1:
        pts = [(14, 12), (50, 12), (54, 18), (54, 48), (48, 54), (16, 54), (10, 48), (10, 18)]
    elif level == 2:
        pts = [(32, 6), (52, 14), (55, 38), (44, 55), (20, 55), (9, 38), (12, 14)]
    elif level == 3:
        pts = hexagon(cx, cy, 27)
    elif level == 4:
        pts = [(32, 4), (48, 12), (56, 28), (50, 48), (32, 59), (14, 48), (8, 28), (16, 12)]
    else:
        pts = star(cx, cy, 29, 21, 12)
    poly(d, pts, rgba(dark), rgba(O), 3)
    inner = [(round(cx + (x - cx) * 0.78), round(cy + (y - cy) * 0.78)) for x, y in pts]
    poly(d, inner, rgba(c), rgba(light), 2)
    if level == 1:
        rect(d, (22, 25, 42, 39), rgba(light), rgba(O), 2)
        rect(d, (27, 29, 37, 35), rgba(dark))
    elif level == 2:
        poly(d, [(32, 15), (45, 24), (42, 41), (32, 50), (22, 41), (19, 24)], rgba(light), rgba(O), 2)
        d.line((25, 32, 39, 32), fill=rgba(dark), width=4)
        d.line((32, 25, 32, 39), fill=rgba(dark), width=4)
    elif level == 3:
        poly(d, [(32, 14), (45, 32), (32, 50), (19, 32)], rgba(light), rgba(O), 2)
        poly(d, [(32, 22), (39, 32), (32, 42), (25, 32)], rgba(dark), None)
    elif level == 4:
        poly(d, [(18, 24), (27, 18), (32, 28), (37, 18), (46, 24), (43, 38), (32, 48), (21, 38)], rgba(light), rgba(O), 2)
        rect(d, (28, 29, 36, 40), rgba(dark))
        spark(d, 32, 20, GOLD, 2)
    else:
        ellipse(d, (19, 19, 45, 45), rgba(light), rgba(O), 2)
        poly(d, star(32, 32, 16, 7, 8), rgba(dark), rgba(O), 1)
        ellipse(d, (27, 27, 37, 37), rgba(GOLD), rgba(O), 2)
        for a in range(0, 360, 45):
            r = math.radians(a)
            x, y = round(32 + 24 * math.cos(r)), round(32 + 24 * math.sin(r))
            d.rectangle((x - 2, y - 2, x + 2, y + 2), fill=rgba(PAPER2))
    return im


def render_badges():
    names = ["normal", "fine", "rare", "epic", "mythic"]
    for level, name in enumerate(names, 1):
        export_sprite("ART-002", "五档品级纹章", f"art-002_badge-{name}", rarity_badge(level), (128, 128), "badges", tier=level)


# ---------- ART-003 artifact hero sprites ----------
def ware(kind: str):
    im = canvas((128, 128)); d = ImageDraw.Draw(im)
    if kind == "denggou":
        # Wall plate, curled hook and chain; upper-left highlight.
        poly(d, [(40, 18), (88, 18), (94, 26), (94, 48), (86, 56), (42, 56), (34, 48), (34, 26)], rgba(IRON), rgba(O), 4)
        rect(d, (42, 24, 86, 48), rgba(STONE2), rgba(O), 2)
        for x, y in ((44, 28), (82, 28), (44, 43), (82, 43)):
            ellipse(d, (x - 3, y - 3, x + 3, y + 3), rgba(GOLD), rgba(O), 1)
        thick_line(d, [(64, 50), (64, 72)], BRASS, 7)
        d.arc((30, 56, 98, 112), 0, 180, fill=rgba(O), width=18)
        d.arc((30, 56, 98, 112), 0, 180, fill=rgba(BRASS), width=10)
        d.arc((35, 61, 93, 107), 0, 180, fill=rgba(GOLD), width=3)
        thick_line(d, [(31, 83), (22, 75)], BRASS, 5)
        rect(d, (52, 70, 76, 84), rgba(IRON), rgba(O), 3)
        rect(d, (57, 74, 71, 79), rgba(GOLD))
        spark(d, 91, 22, GOLD, 3)
    elif kind == "dengjia":
        # Stable lamp stand with crossbar and shade seat.
        ellipse(d, (24, 103, 104, 119), rgba(IRON), rgba(O), 4)
        ellipse(d, (31, 106, 97, 115), rgba(BRASS), rgba(O), 2)
        thick_line(d, [(64, 24), (64, 106)], WOOD, 9)
        thick_line(d, [(38, 44), (90, 44)], BRASS, 6)
        for x in (38, 90):
            thick_line(d, [(x, 44), (x - 7, 66)], WOOD2, 4)
            ellipse(d, (x - 10, 61, x + 4, 75), rgba(GOLD), rgba(O), 2)
        poly(d, [(42, 45), (52, 70), (76, 70), (86, 45)], rgba(PAPER2), rgba(O), 4)
        rect(d, (48, 50, 80, 65), rgba(GOLD), rgba(O), 2)
        for x in range(52, 80, 8):
            d.line((x, 52, x, 63), fill=rgba(BRASS), width=2)
        ellipse(d, (54, 13, 74, 29), rgba(BRASS), rgba(O), 3)
        rect(d, (59, 17, 69, 24), rgba(FIRE))
        spark(d, 88, 22, FIRE2, 3)
    elif kind == "dengzhaotuo":
        # Circular shade holder with three prongs.
        ellipse(d, (18, 61, 110, 101), rgba(IRON), rgba(O), 4)
        ellipse(d, (24, 64, 104, 94), rgba(BRASS), rgba(O), 3)
        ellipse(d, (34, 69, 94, 88), rgba(GOLD), rgba(O), 2)
        ellipse(d, (51, 73, 77, 86), rgba(WOOD), rgba(O), 2)
        thick_line(d, [(64, 80), (64, 112)], BRASS, 8)
        poly(d, [(46, 111), (82, 111), (76, 122), (52, 122)], rgba(IRON), rgba(O), 3)
        for x, top in ((30, 24), (64, 12), (98, 24)):
            thick_line(d, [(x, 64), (x, top)], BRASS, 5)
            ellipse(d, (x - 7, top - 7, x + 7, top + 7), rgba(GOLD), rgba(O), 2)
        d.arc((30, 22, 98, 72), 190, 350, fill=rgba(O), width=5)
        d.arc((30, 22, 98, 72), 190, 350, fill=rgba(BRASS), width=2)
        spark(d, 96, 18, FIRE2, 3)
    elif kind == "lihua":
        # Plowshare blade with wooden haft and iron strap.
        poly(d, [(24, 40), (70, 22), (111, 48), (91, 83), (55, 111), (30, 88)], rgba(IRON), rgba(O), 5)
        poly(d, [(35, 46), (70, 32), (99, 50), (83, 77), (56, 98), (40, 82)], rgba(STONE2), rgba(O), 3)
        poly(d, [(43, 50), (69, 39), (88, 51), (76, 70), (58, 86), (48, 76)], rgba("#AEB5A3"), None)
        thick_line(d, [(28, 43), (10, 20), (2, 26)], WOOD, 8)
        rect(d, (19, 34, 44, 52), rgba(WOOD2), rgba(O), 3)
        for x in (24, 36):
            ellipse(d, (x - 2, 40, x + 2, 44), rgba(GOLD))
        d.line((48, 56, 75, 46), fill=rgba(PAPER2), width=3)
        d.line((58, 86, 82, 65), fill=rgba(BRASS), width=3)
    else:
        # Small bronze bell with crown, bands and clapper.
        poly(d, [(35, 30), (45, 18), (83, 18), (93, 30), (99, 78), (110, 91), (101, 103), (27, 103), (18, 91), (29, 78)], rgba(BRASS), rgba(O), 5)
        poly(d, [(39, 34), (48, 25), (80, 25), (89, 34), (94, 77), (83, 82), (45, 82), (34, 77)], rgba(GOLD), rgba(O), 2)
        rect(d, (31, 55, 97, 65), rgba(WOOD2), rgba(O), 2)
        rect(d, (28, 84, 100, 94), rgba(GOLD), rgba(O), 3)
        for x in range(38, 94, 12):
            d.line((x, 37, x, 52), fill=rgba(BRASS), width=2)
        ellipse(d, (51, 8, 77, 25), rgba(GOLD), rgba(O), 3)
        rect(d, (58, 3, 70, 11), rgba(WOOD), rgba(O), 2)
        thick_line(d, [(64, 101), (64, 113)], IRON, 4)
        ellipse(d, (54, 110, 74, 123), rgba(BRASS), rgba(O), 3)
        d.line((42, 40, 53, 32), fill=rgba(PAPER2), width=4)
        spark(d, 100, 24, FIRE2, 3)
    return im


def render_wares():
    specs = [("denggou", "灯钩"), ("dengjia", "灯架"), ("dengzhaotuo", "灯罩托"),
             ("lihua", "犁铧"), ("xiaotongzhong", "小铜钟")]
    for slug, cn in specs:
        export_sprite("ART-003", "五件器物主视觉", f"art-003_ware-{slug}", ware(slug), (256, 256), "wares", label=cn)


# ---------- ART-004 / ART-017 customer portraits ----------
PORTRAITS = {
    "cui": ("崔婶", CLAY, "#4F7E8C", "headscarf"),
    "tie": ("铁娘子", "#9A4F3E", "#5B4A43", "bun"),
    "monastery": ("守寺人", "#7A7E78", "#6A5B4A", "monk"),
    "alu": ("阿萝", JADE, "#3E6F68", "buns"),
    "tongbo": ("铜伯", "#6E8B58", "#7A6246", "hat"),
    "zhishi": ("志士", "#4D6485", "#3F4A5A", "official"),
    "laokan": ("更夫老阚", "#596B70", "#5B4A3A", "band"),
    "dingjiu": ("货郎丁九", "#9A6B3F", "#5B4636", "hat"),
    "suer": ("梳头娘子苏二", PLUM, "#5A4165", "buns"),
    "liuxianzi": ("茶棚柳先生", "#6B7F6A", "#4B4238", "scholar"),
    "laoguan": ("船家老关", WATER3, "#4F5D5A", "band"),
}


def portrait(kind: str, expression="neutral"):
    label, robe, accent, style = PORTRAITS[kind]
    im = canvas((128, 128)); d = ImageDraw.Draw(im)
    # Shoulders and robe.
    poly(d, [(8, 127), (14, 101), (34, 88), (94, 88), (114, 101), (120, 127)], rgba(robe), rgba(O), 4)
    poly(d, [(42, 91), (64, 108), (86, 91), (94, 100), (64, 122), (34, 100)], rgba(PAPER2), rgba(O), 2)
    rect(d, (55, 78, 73, 96), rgba(SKIN), rgba(O), 2)
    # Ears and face.
    ellipse(d, (22, 48, 36, 68), rgba(SKIN), rgba(O), 3)
    ellipse(d, (92, 48, 106, 68), rgba(SKIN), rgba(O), 3)
    ellipse(d, (29, 22, 99, 94), rgba(SKIN), rgba(O), 4)
    # Hair base and silhouettes.
    ellipse(d, (27, 16, 101, 60), rgba(HAIR), rgba(O), 3)
    if style == "monk":
        rect(d, (30, 19, 98, 34), rgba(SKIN2), None)
        for x in (42, 56, 70, 84):
            d.point((x, 25), fill=rgba(HAIR2))
    elif style == "headscarf":
        poly(d, [(20, 38), (28, 12), (58, 5), (94, 15), (108, 40), (94, 50), (84, 28), (48, 27), (34, 48)], rgba(accent), rgba(O), 4)
        poly(d, [(26, 43), (16, 76), (31, 84), (42, 52)], rgba(accent), rgba(O), 3)
        d.line((33, 20, 82, 18), fill=rgba(PAPER2), width=3)
    elif style in ("bun", "buns"):
        if style == "bun":
            ellipse(d, (49, 2, 79, 24), rgba(HAIR), rgba(O), 3)
            rect(d, (57, 0, 71, 7), rgba(GOLD), rgba(O), 1)
        else:
            ellipse(d, (20, 10, 44, 34), rgba(HAIR), rgba(O), 3)
            ellipse(d, (84, 10, 108, 34), rgba(HAIR), rgba(O), 3)
            rect(d, (27, 7, 37, 14), rgba(GOLD), rgba(O), 1)
            rect(d, (91, 7, 101, 14), rgba(GOLD), rgba(O), 1)
        poly(d, [(30, 43), (38, 24), (55, 18), (76, 19), (94, 31), (98, 49), (86, 38), (74, 30), (54, 31), (41, 41)], rgba(HAIR), rgba(O), 2)
    elif style == "hat":
        poly(d, [(33, 28), (45, 10), (83, 10), (95, 28)], rgba(HAIR2), rgba(O), 3)
        poly(d, [(12, 28), (64, 16), (116, 28), (104, 37), (24, 37)], rgba(GOLD), rgba(O), 3)
        d.line((25, 30, 103, 30), fill=rgba(BRASS), width=2)
    elif style == "official":
        rect(d, (35, 15, 93, 30), rgba(HAIR), rgba(O), 3)
        rect(d, (49, 3, 79, 18), rgba(IRON), rgba(O), 3)
        rect(d, (54, 7, 74, 13), rgba(GOLD))
        poly(d, [(24, 37), (36, 26), (48, 34), (41, 48)], rgba(HAIR), rgba(O), 2)
        poly(d, [(104, 37), (92, 26), (80, 34), (87, 48)], rgba(HAIR), rgba(O), 2)
    elif style == "band":
        rect(d, (28, 27, 100, 39), rgba(accent), rgba(O), 3)
        poly(d, [(96, 31), (116, 41), (101, 47)], rgba(accent), rgba(O), 2)
    elif style == "scholar":
        rect(d, (38, 8, 90, 25), rgba(HAIR), rgba(O), 3)
        rect(d, (55, 1, 73, 12), rgba(HAIR2), rgba(O), 2)
        poly(d, [(30, 42), (38, 26), (54, 22), (78, 23), (94, 33), (98, 47), (84, 35), (68, 31), (49, 34)], rgba(HAIR), rgba(O), 2)
    # Brows and eyes change with expression.
    d.line((40, 51, 52, 49), fill=rgba(HAIR), width=3)
    d.line((76, 49, 88, 51), fill=rgba(HAIR), width=3)
    if expression == "happy":
        d.arc((39, 54, 54, 66), 200, 340, fill=rgba(O), width=3)
        d.arc((74, 54, 89, 66), 200, 340, fill=rgba(O), width=3)
    elif expression == "worried":
        d.line((41, 58, 52, 62), fill=rgba(O), width=3)
        d.line((76, 62, 87, 58), fill=rgba(O), width=3)
        d.line((40, 47, 52, 50), fill=rgba(HAIR), width=2)
        d.line((76, 50, 88, 47), fill=rgba(HAIR), width=2)
    else:
        rect(d, (43, 56, 50, 63), rgba(O))
        rect(d, (78, 56, 85, 63), rgba(O))
        d.point((45, 57), fill=rgba(PAPER2)); d.point((80, 57), fill=rgba(PAPER2))
    rect(d, (61, 61, 67, 74), rgba(SKIN2))
    if expression == "happy":
        d.arc((51, 70, 77, 87), 10, 170, fill=rgba(CLAY), width=3)
        rect(d, (34, 68, 42, 73), rgba(PINK)); rect(d, (86, 68, 94, 73), rgba(PINK))
    elif expression == "worried":
        d.arc((54, 79, 74, 90), 190, 350, fill=rgba(CLAY), width=3)
    else:
        d.line((55, 82, 73, 82), fill=rgba(CLAY), width=3)
    # Role props.
    if kind == "cui":
        poly(d, [(92, 101), (113, 94), (119, 113), (101, 121)], rgba(WOOD), rgba(O), 3)
        for y in range(101, 117, 5):
            d.line((97, y, 114, y - 3), fill=rgba(BRASS), width=2)
        rect(d, (100, 96, 113, 103), rgba(PAPER2), rgba(O), 1)
    elif kind == "tie":
        thick_line(d, [(99, 94), (113, 69)], WOOD, 6)
        poly(d, [(104, 61), (124, 55), (126, 76), (107, 82)], rgba(IRON), rgba(O), 3)
    elif kind == "monastery":
        for x in (46, 64, 82):
            ellipse(d, (x - 3, 108, x + 3, 114), rgba(BRASS), rgba(O), 1)
    elif kind == "zhishi":
        rect(d, (91, 99, 116, 119), rgba(PAPER2), rgba(O), 2)
        d.line((96, 105, 111, 105), fill=rgba(MUTED), width=2)
        d.line((96, 111, 108, 111), fill=rgba(MUTED), width=2)
    return im


def render_portraits():
    p0 = ["cui", "tie", "monastery", "alu", "tongbo", "zhishi"]
    for kind in p0:
        export_sprite("ART-004", "P0 顾客头像", f"art-004_customer-{kind}", portrait(kind), (256, 256), "customers", customerId=kind)
    extra = ["laokan", "dingjiu", "suer", "liuxianzi", "laoguan", "cui", "alu", "tongbo"]
    for kind in extra:
        for expression in ("neutral", "happy", "worried"):
            export_sprite("ART-017", "额外顾客头像", f"art-017_customer-{kind}-{expression}",
                          portrait(kind, expression), (256, 256), "customers-extra",
                          customerId=kind, expression=expression)


# ---------- ART-007 bronze bell boss ----------
def boss_layer(layer: str, phase: int = 1):
    im = canvas((256, 256)); d = ImageDraw.Draw(im)
    if layer == "shield":
        alpha = 210 if phase == 1 else 150
        pts = hexagon(128, 128, 112, -math.pi / 2)
        poly(d, pts, rgba(WATER2, alpha), rgba(ROOF2), 7)
        inner = hexagon(128, 128, 88, -math.pi / 2)
        poly(d, inner, rgba(SNOW, 35), rgba(WATER), 4)
        for a in range(0, 360, 60):
            r = math.radians(a)
            x, y = round(128 + 98 * math.cos(r)), round(128 + 98 * math.sin(r))
            poly(d, star(x, y, 10, 4, 4), rgba(GOLD), rgba(O), 2)
        if phase == 2:
            line(d, [(54, 96), (92, 118), (78, 148), (112, 171), (96, 205)], O, 5, edge=O)
            line(d, [(202, 82), (174, 111), (190, 137), (158, 158)], O, 4, edge=O)
    elif layer == "core":
        glow = [(80, 80, 176, 176), (92, 92, 164, 164), (104, 104, 152, 152)]
        for box, color, a in zip(glow, (FIRE, GOLD, FIRE2), (45, 75, 110)):
            ellipse(d, box, rgba(color, a))
        poly(d, star(128, 128, 62, 28, 12), rgba(CLAY), rgba(O), 5)
        poly(d, star(128, 128, 45, 20, 10), rgba(GOLD), rgba(O), 3)
        ellipse(d, (103, 103, 153, 153), rgba(FIRE2), rgba(O), 4)
        ellipse(d, (116, 116, 140, 140), rgba(PAPER2))
        if phase == 2:
            for a in range(0, 360, 45):
                r = math.radians(a)
                x, y = round(128 + 72 * math.cos(r)), round(128 + 72 * math.sin(r))
                spark(d, x, y, FIRE2, 5)
    else:
        # Bell body.
        poly(d, [(70, 52), (91, 30), (165, 30), (186, 52), (198, 174), (220, 198),
                 (204, 220), (52, 220), (36, 198), (58, 174)], rgba(BRASS), rgba(O), 7)
        poly(d, [(80, 60), (98, 42), (158, 42), (176, 60), (186, 170), (170, 182),
                 (86, 182), (70, 170)], rgba(GOLD), rgba(O), 3)
        rect(d, (64, 104, 192, 126), rgba(WOOD2), rgba(O), 4)
        rect(d, (58, 174, 198, 194), rgba(GOLD), rgba(O), 4)
        for x in range(84, 182, 16):
            d.line((x, 66, x, 98), fill=rgba(BRASS), width=3)
            poly(d, [(x, 138), (x + 7, 147), (x, 156), (x - 7, 147)], rgba(ROOF2), rgba(O), 1)
        ellipse(d, (104, 12, 152, 38), rgba(GOLD), rgba(O), 4)
        rect(d, (116, 4, 140, 16), rgba(WOOD), rgba(O), 3)
        line(d, [(128, 216), (128, 240)], IRON, 6)
        ellipse(d, (108, 232, 148, 252), rgba(BRASS), rgba(O), 4)
        d.line((82, 72, 105, 53), fill=rgba(PAPER2), width=6)
        if phase == 2:
            line(d, [(82, 88), (106, 111), (94, 136), (122, 153), (112, 181)], O, 5, edge=O)
            line(d, [(181, 76), (159, 103), (174, 126), (147, 145)], O, 4, edge=O)
            for x, y in ((62, 72), (194, 92), (74, 188), (190, 182)):
                spark(d, x, y, FIRE2, 5)
    return im


def render_boss():
    for phase in (1, 2):
        for layer in ("bell", "core", "shield"):
            export_sprite("ART-007", "铜钟 Boss 主视觉", f"art-007_boss-{layer}-phase{phase}",
                          boss_layer(layer, phase), (512, 512), "boss", phase=phase, layer=layer)


# ---------- ART-008 furnace tools ----------
def tool(kind: str):
    im = canvas((128, 128)); d = ImageDraw.Draw(im)
    if kind == "fen guang chui".replace(" ", ""):
        # Split hammer: heavy head, split prism and bright edge.
        thick_line(d, [(30, 104), (82, 42)], WOOD, 12)
        for y in range(54, 96, 10):
            d.line((35 + (96 - y) // 3, y, 47 + (96 - y) // 3, y - 8), fill=rgba(BRASS), width=3)
        poly(d, [(62, 28), (104, 18), (122, 38), (112, 64), (72, 70), (54, 50)], rgba(IRON), rgba(O), 5)
        poly(d, [(70, 34), (101, 27), (112, 40), (104, 56), (77, 60), (64, 47)], rgba(STONE2), rgba(O), 2)
        poly(d, [(83, 31), (94, 20), (106, 31), (100, 45), (88, 45)], rgba(GOLD), rgba(O), 2)
        d.line((72, 36, 98, 30), fill=rgba(PAPER2), width=4)
        spark(d, 108, 16, FIRE2, 4)
    elif kind == "cuojinzhan":
        # Gold inlaid chisel.
        thick_line(d, [(24, 104), (91, 35)], WOOD, 13)
        poly(d, [(72, 48), (92, 20), (116, 12), (124, 28), (103, 58), (84, 64)], rgba(IRON), rgba(O), 5)
        poly(d, [(84, 47), (99, 26), (113, 22), (115, 32), (101, 52)], rgba(STONE2), rgba(O), 2)
        line(d, [(91, 43), (109, 25)], GOLD, 4)
        poly(d, [(50, 70), (68, 58), (82, 72), (64, 84)], rgba(BRASS), rgba(O), 3)
        d.line((57, 72, 72, 65), fill=rgba(PAPER2), width=3)
    elif kind == "guanmo":
        # Official mold block with recessed geometric channel.
        poly(d, [(22, 30), (94, 20), (116, 36), (112, 100), (34, 112), (14, 94)], rgba(IRON), rgba(O), 5)
        rect(d, (30, 39, 101, 96), rgba(STONE2), rgba(O), 3)
        poly(d, [(49, 50), (82, 47), (91, 68), (70, 87), (45, 76)], rgba(EXTRA_DARK := "#2B3033"), rgba(O), 3)
        rect(d, (25, 24, 104, 36), rgba(BRASS), rgba(O), 3)
        rect(d, (51, 12, 78, 26), rgba(GOLD), rgba(O), 3)
        for x, y in ((28, 42), (103, 42), (28, 98), (103, 98)):
            ellipse(d, (x - 3, y - 3, x + 3, y + 3), rgba(GOLD), rgba(O), 1)
        d.line((39, 48, 60, 44), fill=rgba(PAPER2), width=3)
    else:
        # Bellows with wooden frame, leather fold and brass nozzle.
        poly(d, [(18, 42), (76, 24), (110, 44), (104, 92), (42, 108), (14, 88)], rgba(WOOD), rgba(O), 5)
        poly(d, [(28, 48), (75, 35), (98, 49), (94, 84), (44, 95), (25, 82)], rgba(CLAY), rgba(O), 3)
        for x in range(36, 94, 10):
            d.line((x, 44, x - 5, 88), fill=rgba(WOOD2), width=3)
        rect(d, (12, 38, 30, 94), rgba(WOOD2), rgba(O), 3)
        rect(d, (91, 52, 119, 72), rgba(BRASS), rgba(O), 3)
        poly(d, [(119, 55), (128, 62), (119, 69)], rgba(GOLD), rgba(O), 2)
        thick_line(d, [(24, 24), (10, 10)], IRON, 5)
        d.line((34, 51, 70, 42), fill=rgba(PAPER2), width=3)
        spark(d, 124, 48, FIRE2, 3)
    return im


def render_tools():
    specs = [("fenguangchui", "分光锤"), ("cuojinzhan", "错金錾"),
             ("guanmo", "官模"), ("fengxiang", "风箱")]
    for slug, cn in specs:
        export_sprite("ART-008", "四件炉具插图", f"art-008_tool-{slug}", tool(slug), (256, 256), "tools", label=cn)


# ---------- ART-009 modifier card illustrations ----------
def card_art(kind: str):
    im = canvas((128, 128)); d = ImageDraw.Draw(im)
    if kind == "tiantan":
        poly(d, [(20, 62), (108, 62), (98, 112), (32, 112)], rgba(WOOD), rgba(O), 5)
        for x in range(30, 103, 14):
            d.line((x, 68, x + 3, 106), fill=rgba(WOOD2), width=3)
        rect(d, (16, 54, 112, 68), rgba(BRASS), rgba(O), 3)
        for pts, color in [([(38, 58), (30, 35), (48, 20), (55, 42), (72, 28), (76, 58)], FIRE),
                           ([(70, 58), (78, 34), (96, 24), (98, 48), (108, 40), (104, 60)], GOLD)]:
            poly(d, pts, rgba(color), rgba(O), 3)
        spark(d, 26, 24, FIRE2, 4); spark(d, 108, 18, FIRE2, 3)
    elif kind == "huanshui":
        thick_line(d, [(28, 22), (83, 76)], WOOD, 9)
        ellipse(d, (60, 54, 112, 98), rgba(BRASS), rgba(O), 5)
        ellipse(d, (69, 61, 104, 89), rgba(WATER2), rgba(O), 3)
        poly(d, [(91, 96), (108, 113), (96, 126), (80, 111)], rgba(WATER), rgba(O), 3)
        poly(d, [(47, 16), (57, 31), (52, 42), (40, 31)], rgba(WATER2), rgba(O), 2)
        d.line((73, 67, 91, 63), fill=rgba(SNOW), width=4)
    elif kind == "fenglu":
        rect(d, (20, 26, 108, 114), rgba(STONE), rgba(O), 5)
        poly(d, [(31, 42), (97, 42), (91, 101), (37, 101)], rgba(EXTRA_DARK), rgba(O), 4)
        poly(d, [(44, 88), (51, 62), (63, 73), (76, 55), (84, 88)], rgba(FIRE), rgba(O), 2)
        poly(d, [(55, 88), (62, 73), (70, 88)], rgba(FIRE2), None)
        rect(d, (12, 20, 116, 34), rgba(BRASS), rgba(O), 3)
        rect(d, (54, 7, 74, 22), rgba(GOLD), rgba(O), 3)
        rect(d, (62, 11, 66, 30), rgba(CLAY), rgba(O), 1)
        poly(d, [(74, 27), (94, 34), (86, 50), (70, 43)], rgba(PAPER2), rgba(O), 2)
        d.line((77, 34, 86, 38), fill=rgba(CLAY), width=2)
    else:
        # Helper: two sleeves/hands passing a tool, with a plus-shaped spark.
        poly(d, [(8, 84), (20, 58), (42, 50), (54, 70), (45, 104), (18, 112)], rgba(JADE), rgba(O), 4)
        poly(d, [(120, 84), (108, 58), (86, 50), (74, 70), (83, 104), (110, 112)], rgba(JADE), rgba(O), 4)
        ellipse(d, (43, 61, 62, 82), rgba(SKIN), rgba(O), 3)
        ellipse(d, (66, 61, 85, 82), rgba(SKIN), rgba(O), 3)
        thick_line(d, [(50, 56), (78, 30)], WOOD, 7)
        poly(d, [(68, 20), (94, 12), (102, 30), (80, 40)], rgba(IRON), rgba(O), 3)
        spark(d, 64, 18, GOLD, 6); spark(d, 104, 48, FIRE2, 4)
    return im


def render_cards():
    specs = [("tiantan", "添一把炭"), ("huanshui", "换一勺水"),
             ("fenglu", "封这一炉"), ("qingbangshou", "请帮手")]
    for slug, cn in specs:
        export_sprite("ART-009", "四张改炉卡插图", f"art-009_card-{slug}", card_art(slug), (256, 256), "cards", label=cn)


# ---------- ART-010 / ART-011 result illustrations ----------
def result_art(success: bool):
    im = canvas((256, 256)); d = ImageDraw.Draw(im)
    if success:
        # Warm halo behind a finished lamp hook passing between two hands.
        for r, a in ((104, 22), (86, 35), (68, 55)):
            ellipse(d, (128 - r, 118 - r, 128 + r, 118 + r), rgba(FIRE, a))
        poly(d, [(0, 210), (28, 170), (72, 158), (104, 184), (94, 226), (42, 248), (0, 244)], rgba(JADE), rgba(O), 5)
        poly(d, [(256, 210), (228, 170), (184, 158), (152, 184), (162, 226), (214, 248), (256, 244)], rgba(ROOF2), rgba(O), 5)
        ellipse(d, (82, 174, 122, 210), rgba(SKIN), rgba(O), 4)
        ellipse(d, (134, 174, 174, 210), rgba(SKIN), rgba(O), 4)
        # Finished hook.
        rect(d, (112, 48, 144, 82), rgba(IRON), rgba(O), 4)
        rect(d, (118, 54, 138, 75), rgba(BRASS), rgba(O), 2)
        thick_line(d, [(128, 80), (128, 116)], BRASS, 8)
        d.arc((82, 92, 174, 174), 0, 180, fill=rgba(O), width=20)
        d.arc((82, 92, 174, 174), 0, 180, fill=rgba(GOLD), width=11)
        d.arc((88, 98, 168, 168), 0, 180, fill=rgba(PAPER2), width=3)
        rect(d, (114, 114, 142, 132), rgba(IRON), rgba(O), 3)
        spark(d, 66, 62, GOLD, 6); spark(d, 190, 54, FIRE2, 5); spark(d, 208, 108, GOLD, 4)
        for x, y in ((48, 108), (72, 34), (182, 26), (216, 140), (38, 154)):
            rect(d, (x, y, x + 4, y + 8), rgba(LANTERN))
    else:
        # Cooled furnace and unfinished blank, still warm and hopeful.
        ellipse(d, (44, 168, 212, 224), rgba(STONE), rgba(O), 5)
        poly(d, [(52, 92), (78, 48), (178, 48), (204, 92), (196, 190), (60, 190)], rgba(STONE2), rgba(O), 6)
        poly(d, [(80, 106), (96, 76), (160, 76), (176, 106), (168, 174), (88, 174)], rgba(EXTRA_DARK), rgba(O), 4)
        poly(d, [(96, 158), (108, 116), (126, 138), (145, 108), (160, 158)], rgba(CLAY), rgba(O), 3)
        poly(d, [(112, 158), (124, 132), (136, 158)], rgba(FIRE), None)
        # Unfinished blank on the counter.
        poly(d, [(24, 204), (62, 184), (104, 196), (118, 224), (76, 240), (30, 232)], rgba(IRON), rgba(O), 4)
        poly(d, [(38, 204), (64, 193), (90, 201), (98, 218), (70, 228), (44, 220)], rgba(STONE2), rgba(O), 2)
        line(d, [(62, 198), (72, 208), (64, 218)], O, 2, edge=O)
        for x, y, r in ((48, 62, 12), (72, 40, 9), (94, 56, 7)):
            ellipse(d, (x - r, y - r, x + r, y + r), rgba(SNOW2, 120))
        spark(d, 178, 148, ORANGE, 3)
    return im


def render_results():
    export_sprite("ART-010", "出炉成功插画", "art-010_result-success", result_art(True), (512, 512), "results")
    export_sprite("ART-011", "回炉失败插画", "art-011_result-fail", result_art(False), (512, 512), "results")


# ---------- ART-012 tutorial illustrations ----------
def tutorial(kind: str):
    im = canvas((128, 128)); d = ImageDraw.Draw(im)
    if kind == "drag":
        # Brass paddle and a clear horizontal motion trail.
        for x, a in ((18, 90), (30, 130), (42, 170)):
            d.line((x, 88, x + 20, 88), fill=rgba(GOLD, a), width=4)
        poly(d, [(24, 70), (104, 70), (112, 82), (104, 94), (24, 94), (16, 82)], rgba(IRON), rgba(O), 4)
        poly(d, [(28, 75), (100, 75), (106, 82), (100, 89), (28, 89), (22, 82)], rgba(BRASS), rgba(O), 2)
        d.line((32, 77, 96, 77), fill=rgba(PAPER2), width=3)
        ellipse(d, (48, 42, 72, 66), rgba(FIRE), rgba(O), 3)
        spark(d, 60, 30, FIRE2, 4)
        line(d, [(18, 50), (44, 50)], WATER2, 3)
        poly(d, [(18, 50), (28, 42), (28, 58)], rgba(WATER2), rgba(O), 1)
        line(d, [(110, 50), (84, 50)], WATER2, 3)
        poly(d, [(110, 50), (100, 42), (100, 58)], rgba(WATER2), rgba(O), 1)
    elif kind == "core":
        # Ball trajectory into a furnace core.
        for x, y in ((22, 30), (42, 42), (62, 54)):
            ellipse(d, (x - 5, y - 5, x + 5, y + 5), rgba(GOLD), rgba(O), 2)
        ellipse(d, (82, 72, 118, 108), rgba(CLAY), rgba(O), 4)
        ellipse(d, (90, 80, 110, 100), rgba(FIRE2), rgba(O), 2)
        poly(d, star(100, 90, 30, 12, 8), rgba(GOLD, 120), None)
        d.line((26, 26, 72, 68), fill=rgba(PAPER2), width=3)
        spark(d, 36, 22, FIRE2, 4); spark(d, 116, 42, GOLD, 3)
    else:
        # Three cards with the center one lifted and checked.
        for i, x in enumerate((10, 47, 84)):
            y = 34 if i == 1 else 44
            fill = PAPER2 if i == 1 else PAPER
            edge = GOLD if i == 1 else WOOD
            poly(d, [(x, y), (x + 34, y), (x + 38, y + 68), (x + 4, y + 68)], rgba(fill), rgba(O), 3)
            d.rectangle((x + 4, y + 4, x + 34, y + 64), outline=rgba(edge), width=2)
            if i == 1:
                poly(d, [(x + 24, y + 6), (x + 36, y + 6), (x + 36, y + 18)], rgba(GOLD), rgba(O), 1)
                d.line((x + 27, y + 12, x + 31, y + 16, x + 35, y + 9), fill=rgba(O), width=2)
                spark(d, x + 18, y + 26, FIRE2, 4)
            else:
                rect(d, (x + 10, y + 20, x + 28, y + 40), rgba(PALE), rgba(MUTED), 1)
        d.line((20, 118, 108, 118), fill=rgba(BRASS), width=3)
    return im


def render_tutorial():
    for slug, cn in (("drag", "拖钳"), ("core", "击核心"), ("cards", "选卡")):
        export_sprite("ART-012", "玩法说明分步插图", f"art-012_tutorial-{slug}", tutorial(slug), (256, 256), "tutorial", label=cn)


# ---------- ART-013 official layout thumbnails ----------
def layout_thumb(kind: str):
    im = canvas((128, 80)); d = ImageDraw.Draw(im)
    rect(d, (2, 2, 125, 77), rgba(WALL2), rgba(O), 3)
    def brick(x, y, c=BRASS):
        rect(d, (x, y, x + 10, y + 6), rgba(c), rgba(O), 1)
        d.line((x + 2, y + 2, x + 8, y + 2), fill=rgba(PAPER2), width=1)
    if kind == "wall":
        for row in range(4):
            for col in range(8):
                brick(12 + col * 13 + (row % 2) * 5, 12 + row * 13, BRASS if (row + col) % 3 else GOLD)
    elif kind == "gate":
        for row in range(5):
            for col in range(8):
                x = 12 + col * 13
                if 3 <= col <= 4 and 2 <= row <= 4:
                    continue
                brick(x, 10 + row * 12, ROOF2 if col in (2, 5) else BRASS)
        rect(d, (49, 35, 79, 69), rgba(PAPER), rgba(GOLD), 2)
    else:
        cells = set()
        for row in range(5):
            for col in range(8):
                x, y = col, row
                if (x - 3.5) ** 2 + (y - 2) ** 2 <= 10 and (x - 3.5) ** 2 + (y - 2) ** 2 >= 2:
                    cells.add((x, y))
        for col, row in sorted(cells):
            brick(12 + col * 13, 10 + row * 12, JADE if (col + row) % 4 == 0 else BRASS)
    return im


def render_layouts():
    for slug, cn in (("wall", "墙"), ("gate", "门"), ("spiral", "旋")):
        export_sprite("ART-013", "官模砖阵缩略图", f"art-013_layout-{slug}", layout_thumb(slug), (256, 160), "layouts", label=cn)


# ---------- ART-014 codex detail layers ----------
def codex_ware(slug: str):
    im = canvas((256, 256)); d = ImageDraw.Draw(im)
    # Display plinth and halo keep the artifact readable at detail size.
    ellipse(d, (28, 206, 228, 242), rgba(STONE), rgba(O), 4)
    ellipse(d, (42, 210, 214, 234), rgba(BRASS), rgba(O), 2)
    base = ware(slug).resize((224, 224), Image.Resampling.NEAREST)
    im.alpha_composite(base, (16, 8))
    return im


def fire_mark(mode: str):
    im = canvas((256, 256)); d = ImageDraw.Draw(im)
    alpha = 220 if mode == "full" else 95
    color = FIRE if mode == "full" else WATER2
    # Ornamental furnace ring, intentionally behind the artifact layer.
    pts = []
    for i in range(24):
        a = i * math.tau / 24
        r = 104 + (6 if i % 3 == 0 else 0)
        pts.append((round(128 + r * math.cos(a)), round(128 + r * math.sin(a))))
    d.line(pts + [pts[0]], fill=rgba(color, alpha), width=5, joint="curve")
    for i in range(8):
        a = i * math.tau / 8
        x, y = round(128 + 92 * math.cos(a)), round(128 + 92 * math.sin(a))
        poly(d, star(x, y, 13, 5, 4), rgba(color, alpha), rgba(O, alpha), 2)
    if mode == "full":
        for i in range(12):
            a = i * math.tau / 12
            x, y = round(128 + 118 * math.cos(a)), round(128 + 118 * math.sin(a))
            spark(d, x, y, GOLD, 3)
    return im


def render_codex():
    for slug in ("denggou", "dengjia", "dengzhaotuo", "lihua", "xiaotongzhong"):
        export_sprite("ART-014", "图鉴器物详情大图", f"art-014_codex-{slug}-ware", codex_ware(slug), (512, 512), "codex", artifactId=slug, layer="ware")
        export_sprite("ART-014", "图鉴器物详情大图", f"art-014_codex-{slug}-fire-full", fire_mark("full"), (512, 512), "codex", artifactId=slug, layer="fire-full")
        export_sprite("ART-014", "图鉴器物详情大图", f"art-014_codex-{slug}-fire-shallow", fire_mark("shallow"), (512, 512), "codex", artifactId=slug, layer="fire-shallow")


# ---------- ART-015 share card template ----------
def share_card():
    im = canvas((375, 500)); d = ImageDraw.Draw(im)
    rect(d, (4, 4, 370, 495), rgba(PAPER), rgba(O), 6)
    rect(d, (14, 14, 360, 485), rgba(PAPER2), rgba(WOOD), 3)
    # Corner ornaments.
    for x, y in ((24, 24), (350, 24), (24, 475), (350, 475)):
        poly(d, [(x, y - 10), (x + 10, y), (x, y + 10), (x - 10, y)], rgba(GOLD), rgba(O), 2)
    # Header band and central artifact medallion.
    poly(d, [(54, 30), (321, 30), (310, 72), (65, 72)], rgba(ROOF2), rgba(O), 3)
    for x in range(80, 310, 28):
        d.polygon([(x, 44), (x + 7, 51), (x, 58), (x - 7, 51)], fill=rgba(GOLD))
    ellipse(d, (105, 88, 270, 253), rgba(IRON), rgba(O), 6)
    ellipse(d, (116, 99, 259, 242), rgba(BRASS), rgba(O), 4)
    ellipse(d, (128, 111, 247, 230), rgba(PAPER), rgba(GOLD), 3)
    bell = ware("xiaotongzhong").resize((150, 150), Image.Resampling.NEAREST)
    im.alpha_composite(bell, (112, 70))
    # Rarity band, score placeholders and QR area; no baked text.
    rect(d, (48, 270, 327, 302), rgba(GOLD), rgba(O), 3)
    for x in range(60, 316, 18):
        d.polygon([(x, 286), (x + 6, 280), (x + 12, 286), (x + 6, 292)], fill=rgba(PAPER2))
    for y, w in ((322, 220), (344, 170), (366, 200)):
        rect(d, (78, y, 78 + w, y + 10), rgba(PALE), rgba(MUTED), 1)
    rect(d, (260, 326, 336, 402), rgba(PAPER), rgba(O), 3)
    for x, y in ((268, 334), (286, 334), (304, 334), (322, 334),
                 (268, 352), (286, 352), (304, 352), (322, 352),
                 (268, 370), (286, 370), (304, 370), (322, 370)):
        rect(d, (x, y, x + 10, y + 10), rgba(IRON))
    rect(d, (48, 420, 327, 452), rgba(ROOF2), rgba(O), 3)
    for x in range(62, 314, 22):
        d.line((x, 436, x + 10, 436), fill=rgba(GOLD), width=3)
    return im


def render_share():
    png = save_image(share_card(), "share/art-015_share-template.png", (750, 1000))
    layout = {"schemaVersion": 1, "id": "ART-015", "image": png.name,
              "safeArea": [48, 48, 654, 904], "header": [108, 60, 642, 144],
              "artifact": [210, 176, 540, 506], "rarity": [96, 540, 654, 604],
              "score": [156, 644, 596, 736], "qr": [520, 652, 672, 804],
              "footer": [96, 840, 654, 904], "textBaked": False}
    meta = OUT / "share/art-015_share-template.layout.json"
    meta.write_text(json.dumps(layout, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    add_item("ART-015", "分享成绩卡模板", [png, meta], (375, 500), (750, 1000), source="deterministic Pillow pixel drawing")
    PREVIEWS.append(("ART-015", "share-template", png))


# ---------- ART-016 white-hot edge glow ----------
def whitehot_edge():
    w, h = 360, 640
    im = canvas((w, h))
    px = im.load()
    for y in range(h):
        for x in range(w):
            edge = min(x, w - 1 - x, y, h - 1 - y)
            if edge >= 90:
                continue
            t = max(0.0, 1.0 - edge / 90)
            corner = min(1.0, ((min(x, w - 1 - x) + min(y, h - 1 - y)) / 150))
            alpha = round((28 + 150 * t + 35 * corner) * (0.82 + 0.18 * ((x + y) % 3 == 0)))
            color = FIRE2 if edge < 26 else (GOLD if edge < 58 else LANTERN)
            px[x, y] = rgba(color, min(220, alpha))
    return im


def render_edge():
    export_sprite("ART-016", "白热专属边缘光效", "art-016_whitehot-edge", whitehot_edge(), (720, 1280), "effects")


# ---------- ART-018 paddle skin previews ----------
def skin_preview(kind: str):
    im = canvas((256, 128)); d = ImageDraw.Draw(im)
    # Neutral display shadow.
    ellipse(d, (28, 100, 228, 120), rgba(IRON, 45))
    poly(d, [(30, 44), (226, 44), (234, 56), (226, 72), (30, 72), (22, 56)], rgba(IRON), rgba(O), 5)
    poly(d, [(34, 49), (222, 49), (228, 56), (222, 67), (34, 67), (28, 56)], rgba(BRASS), rgba(O), 2)
    d.line((40, 51, 216, 51), fill=rgba(PAPER2), width=4)
    if kind == "ember":
        for x in (48, 208):
            rect(d, (x - 12, 74, x + 12, 94), rgba(CLAY), rgba(O), 3)
            poly(d, [(x - 7, 88), (x, 74), (x + 7, 88)], rgba(FIRE), rgba(O), 1)
        poly(d, star(128, 84, 16, 6, 8), rgba(FIRE), rgba(O), 2)
    elif kind == "gold":
        for x in (54, 202):
            poly(d, [(x - 14, 84), (x, 74), (x + 14, 84), (x, 96)], rgba(GOLD), rgba(O), 2)
        for x in range(104, 160, 14):
            rect(d, (x, 80, x + 6, 88), rgba(PAPER2), rgba(O), 1)
    else:
        for x in (50, 206):
            rect(d, (x - 13, 74, x + 13, 94), rgba(JADE), rgba(O), 3)
            poly(d, star(x, 84, 8, 3, 4), rgba(FIRE2), rgba(O), 1)
        poly(d, hexagon(128, 84, 18), rgba(JADE), rgba(O), 3)
        ellipse(d, (120, 76, 136, 92), rgba(FIRE2), rgba(O), 2)
    return im


def render_skins():
    for slug, cn in (("ember", "余火纹"), ("gold", "流金"), ("heart", "不熄炉心")):
        export_sprite("ART-018", "炉具皮肤预览", f"art-018_skin-{slug}", skin_preview(slug), (512, 256), "skins", label=cn)


# ---------- ART-019 chapter banners ----------
def chapter_banner(kind: str):
    im = canvas((360, 120)); d = ImageDraw.Draw(im)
    # Ribbon body with forked ends.
    poly(d, [(18, 28), (342, 28), (326, 60), (342, 92), (18, 92), (34, 60)], rgba(ROOF2), rgba(O), 5)
    poly(d, [(30, 37), (330, 37), (318, 60), (330, 83), (30, 83), (42, 60)], rgba(PAPER2), rgba(GOLD), 3)
    for x in (18, 342):
        poly(d, [(x, 28), (x - 14, 20), (x - 8, 60), (x - 14, 100), (x, 92)], rgba(CLAY), rgba(O), 3)
    # Central medallion and semantic emblem.
    ellipse(d, (146, 14, 214, 82), rgba(GOLD), rgba(O), 4)
    ellipse(d, (155, 23, 205, 73), rgba(ROOF2), rgba(O), 2)
    if kind == "chapter":
        poly(d, [(170, 34), (190, 34), (196, 44), (190, 64), (170, 64), (164, 44)], rgba(BRASS), rgba(O), 2)
        rect(d, (174, 28, 186, 35), rgba(FIRE), rgba(O), 1)
        spark(d, 180, 50, FIRE2, 4)
    else:
        for x in (166, 180, 194):
            rect(d, (x - 4, 42, x + 4, 60), rgba(BRASS), rgba(O), 1)
            poly(d, [(x - 6, 42), (x, 34), (x + 6, 42)], rgba(LANTERN), rgba(O), 1)
        d.line((160, 62, 200, 62), fill=rgba(GOLD), width=3)
    for x in range(58, 130, 18):
        d.polygon([(x, 55), (x + 5, 60), (x, 65), (x - 5, 60)], fill=rgba(BRASS))
    for x in range(230, 302, 18):
        d.polygon([(x, 55), (x + 5, 60), (x, 65), (x - 5, 60)], fill=rgba(BRASS))
    return im


def render_banners():
    for slug, cn in (("chapter", "首章完成"), ("lamps", "灯器集齐")):
        export_sprite("ART-019", "章节完成横幅", f"art-019_banner-{slug}", chapter_banner(slug), (720, 240), "banners", label=cn)


# ---------- ART-005 / ART-006 scene keyframes ----------
def fallback_battle_scene():
    w, h = 360, 640
    im = Image.new("RGBA", (w, h), rgba(PAPER2)); d = ImageDraw.Draw(im)
    # Architectural frame.
    rect(d, (0, 0, w - 1, 92), rgba(SKY))
    poly(d, [(0, 92), (42, 58), (86, 92), (132, 50), (182, 92), (232, 62), (278, 92), (322, 54), (360, 92), (360, 132), (0, 132)], rgba(MOUNT2), None)
    rect(d, (0, 118, w - 1, 520), rgba(WALL), rgba(O), 3)
    for x in (0, 330):
        rect(d, (x, 0, x + 29, 560), rgba(WOOD), rgba(O), 4)
        rect(d, (x + 5, 10, x + 23, 548), rgba(WOOD2))
        for y in range(30, 530, 58):
            rect(d, (x - 4, y, x + 33, y + 10), rgba(BRASS), rgba(O), 2)
    rect(d, (0, 0, 360, 22), rgba(ROOF), rgba(O), 4)
    for x in range(10, 350, 22):
        d.line((x, 4, x + 10, 18), fill=rgba(ROOF3), width=2)
    # Low-contrast central playfield.
    rect(d, (48, 142, 312, 430), rgba("#F7E8C6"), rgba(BRASS), 2)
    for y in range(160, 420, 42):
        d.line((58, y, 302, y), fill=rgba("#EAD8B4"), width=1)
    for x in range(70, 300, 56):
        d.line((x, 152, x, 420), fill=rgba("#EAD8B4"), width=1)
    # Side furnaces and tools.
    for x in (2, 302):
        rect(d, (x, 250, x + 56, 430), rgba(STONE), rgba(O), 4)
        ellipse(d, (x + 10, 300, x + 46, 372), rgba(EXTRA_DARK), rgba(O), 3)
        poly(d, [(x + 15, 356), (x + 23, 322), (x + 31, 344), (x + 40, 314), (x + 44, 356)], rgba(FIRE), None)
        poly(d, [(x + 23, 356), (x + 29, 336), (x + 36, 356)], rgba(FIRE2), None)
        rect(d, (x - 3, 420, x + 59, 434), rgba(STONE2), rgba(O), 2)
    for x, y in ((44, 196), (316, 196)):
        line(d, [(x, y), (x, y + 16)], WOOD, 2)
        ellipse(d, (x - 10, y + 12, x + 10, y + 34), rgba(LANTERN), rgba(O), 2)
        rect(d, (x - 5, y + 17, x + 5, y + 27), rgba(FIRE2))
    # Counter and core zone.
    rect(d, (0, 520, 360, 640), rgba("#E7D9BA"))
    for y in range(532, 640, 26):
        d.line((0, y, 360, y), fill=rgba("#D6C7A6"), width=1)
    rect(d, (44, 500, 316, 524), rgba(WOOD), rgba(O), 4)
    rect(d, (52, 504, 308, 516), rgba(BRASS))
    ellipse(d, (130, 534, 230, 606), rgba(IRON), rgba(O), 4)
    ellipse(d, (142, 542, 218, 594), rgba(BRASS), rgba(O), 3)
    poly(d, star(180, 568, 28, 12, 8), rgba(CLAY), rgba(O), 2)
    ellipse(d, (168, 556, 192, 580), rgba(FIRE2), rgba(O), 2)
    # Sparse edge sparks only.
    for x, y in ((20, 180), (338, 230), (26, 470), (334, 460), (58, 548), (302, 552)):
        spark(d, x, y, GOLD, 2)
    return im


def clean_shop_native(img: Image.Image):
    im = img.convert("RGBA")
    d = ImageDraw.Draw(im)
    # Remove model-invented pseudo-writing on two hanging paper strips while
    # preserving the raw source unchanged. Replace with wordless furnace marks.
    for box in ((10, 104, 31, 148), (328, 104, 350, 148)):
        d.rectangle(box, fill=rgba(WALL))
        x0, y0, x1, y1 = box
        cx, cy = (x0 + x1) // 2, (y0 + y1) // 2
        poly(d, [(cx, cy - 8), (cx + 6, cy), (cx, cy + 8), (cx - 6, cy)], rgba(BRASS), rgba(O), 1)
        d.line((cx, cy - 5, cx, cy + 5), fill=rgba(CLAY), width=1)
    return im


def export_scene(iid, name, slug, native: Image.Image, provenance: dict):
    bg = OUT / "backgrounds"
    native_path = save_image(native.convert("RGB"), f"backgrounds/{slug}-native.png", (360, 640))
    png_path = save_image(native.convert("RGB"), f"backgrounds/{slug}-720x1280.png", (720, 1280))
    jpg_path = bg / f"{slug}-720x1280.jpg"
    jpg_path.parent.mkdir(parents=True, exist_ok=True)
    native.resize((720, 1280), Image.Resampling.NEAREST).convert("RGB").save(jpg_path, format="JPEG", quality=80, subsampling=0, optimize=True, progressive=True)
    add_item(iid, name, [native_path, png_path, jpg_path], (360, 640), (720, 1280),
             source=provenance.get("method", "deterministic Pillow pixel drawing"), provenance=provenance)
    PREVIEWS.append((iid, slug, png_path))


def render_scenes():
    shop_src = OUT / "scenes/art-005-shop/source/native-pixel.png"
    if shop_src.exists():
        with Image.open(shop_src) as im:
            native = clean_shop_native(im).convert("RGB").quantize(colors=96, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert("RGB")
        prov = {"method": "sensenova-u1.6-lite + 96-color pixel normalization + wordless mark cleanup",
                "source": shop_src.relative_to(OUT).as_posix(), "seed": 20261203005,
                "model": "sensenova-u1.6-lite", "generationSucceeded": True,
                "cleanup": "two pseudo-writing strips replaced with wordless furnace marks; raw retained"}
    else:
        native = fallback_battle_scene()
        prov = {"method": "deterministic Pillow pixel fallback", "generationSucceeded": False,
                "reason": "shop scene source unavailable"}
    export_scene("ART-005", "铺子场景关键帧", "art-005-shop", native, prov)

    battle_src = OUT / "scenes/art-006-battle/source/native-pixel.png"
    if battle_src.exists():
        with Image.open(battle_src) as im:
            native = im.convert("RGBA")
        prov = {"method": "sensenova-u1.6-lite + 96-color pixel normalization",
                "source": battle_src.relative_to(OUT).as_posix(), "seed": 20261203006,
                "model": "sensenova-u1.6-lite", "generationSucceeded": True}
    else:
        native = fallback_battle_scene()
        prov = {"method": "deterministic Pillow pixel fallback", "generationSucceeded": False,
                "reason": "battle scene generation unavailable or rate-limited"}
    export_scene("ART-006", "战斗场景关键帧", "art-006-battle", native, prov)


# ---------- contact sheets ----------
def fit_nearest(img: Image.Image, box: tuple[int, int]):
    scale = min(box[0] / img.width, box[1] / img.height)
    size = (max(1, round(img.width * scale)), max(1, round(img.height * scale)))
    return img.resize(size, Image.Resampling.NEAREST)


def write_sheet(title: str, entries: list[tuple[str, str, Path]], filename: str,
                cols: int = 6, cell: tuple[int, int] = (240, 280), small=64):
    rows = math.ceil(len(entries) / cols)
    board = Image.new("RGB", (cols * cell[0] + 20, rows * cell[1] + 90), "#EEE6D4")
    d = ImageDraw.Draw(board)
    d.text((20, 18), title, fill=O, font=font(26))
    d.text((20, 54), "仅用于人工验收；正式资产无文字。左侧大图，右下角 64px 最近邻预览。", fill=MUTED, font=font(16))
    for i, (iid, label, path) in enumerate(entries):
        x, y = 10 + (i % cols) * cell[0], 90 + (i // cols) * cell[1]
        d.rectangle((x, y, x + cell[0] - 10, y + cell[1] - 10), fill="#FFF9EA", outline="#D9CDB4", width=2)
        with Image.open(path) as im:
            im = im.convert("RGBA")
            big = fit_nearest(im, (cell[0] - 30, cell[1] - 70))
            board.paste(big, (x + (cell[0] - 10 - big.width) // 2, y + 10), big)
            thumb = fit_nearest(im, (small, small))
            board.paste(thumb, (x + cell[0] - thumb.width - 18, y + cell[1] - thumb.height - 30), thumb)
        short_label = label if len(label) <= 18 else label[:17] + "…"
        d.text((x + 10, y + cell[1] - 28), f"{iid} · {short_label}", fill=O, font=font(12))
    path = OUT / "previews" / filename
    path.parent.mkdir(parents=True, exist_ok=True)
    board.save(path, format="PNG", optimize=True)
    return path


def write_size_sheet():
    reps = [e for e in PREVIEWS if e[0] in {"ART-002", "ART-003", "ART-008", "ART-009", "ART-012", "ART-013", "ART-018"}]
    sizes = [32, 48, 64, 96, 128]
    row_h = 150
    board = Image.new("RGB", (620, len(reps) * row_h + 100), "#EEE6D4")
    d = ImageDraw.Draw(board)
    d.text((20, 16), "炉城 · MVP 正式素材 · 多尺寸可辨性", fill=O, font=font(24))
    d.text((20, 52), "同一素材分别按 32 / 48 / 64 / 96 / 128px 最近邻缩放，人工检查轮廓与语义。", fill=MUTED, font=font(15))
    for i, size in enumerate(sizes):
        d.text((150 + i * 92, 82), f"{size}px", fill=O, font=font(15))
    for r, (iid, label, path) in enumerate(reps):
        y = 108 + r * row_h
        d.rectangle((10, y, 610, y + row_h - 8), fill="#FFF9EA", outline="#D9CDB4", width=1)
        short_label = label if len(label) <= 16 else label[:15] + "…"
        d.text((18, y + 54), f"{iid}\n{short_label}", fill=O, font=font(12), spacing=2)
        with Image.open(path) as im:
            im = im.convert("RGBA")
            for i, size in enumerate(sizes):
                thumb = fit_nearest(im, (size, size))
                x = 150 + i * 92 + (80 - thumb.width) // 2
                yy = y + (row_h - 12 - thumb.height) // 2
                board.paste(thumb, (x, yy), thumb)
    path = OUT / "previews/contact-sheet-sizes.png"
    path.parent.mkdir(parents=True, exist_ok=True)
    board.save(path, format="PNG", optimize=True)
    return path


def write_contact_sheets():
    groups = {
        "ui": ["ART-001", "ART-002", "ART-015", "ART-019"],
        "content": ["ART-003", "ART-007", "ART-008", "ART-009", "ART-012", "ART-013", "ART-014", "ART-018"],
        "customers": ["ART-004", "ART-017"],
        "results": ["ART-010", "ART-011", "ART-016"],
    }
    sheets = []
    for name, ids in groups.items():
        entries = [e for e in PREVIEWS if e[0] in ids]
        sheets.append(write_sheet(f"炉城 · MVP 正式素材 · {name.upper()}", entries, f"contact-sheet-{name}.png"))
    scene_entries = [e for e in PREVIEWS if e[0] in ("ART-005", "ART-006")]
    sheets.append(write_sheet("炉城 · MVP 正式素材 · SCENES", scene_entries, "contact-sheet-scenes.png", cols=2, cell=(360, 520), small=96))
    sheets.append(write_size_sheet())
    return sheets


# ---------- ART-020 coverage and validation ----------
def art020_coverage():
    base = ROOT / "assets-source/furnace-fire/assets/v0.5"
    audio = sorted((base / "audio").glob("*.mp3")) + sorted((base / "audio").glob("*.wav"))
    fonts = sorted((base / "fonts").glob("*.ttf")) + sorted((base / "fonts").glob("*.otf"))
    text = (ROOT.parent / "douyin-minigame-competition-mvp/game/assets/scripts/data/text.ts")
    text_chars = set()
    if text.exists():
        for ch in text.read_text(encoding="utf-8"):
            if "\u4e00" <= ch <= "\u9fff":
                text_chars.add(ch)
    return {"id": "ART-020", "status": "existing-assets-reused", "audioFiles": len(audio),
            "fontFiles": len(fonts), "textChineseCharacters": len(text_chars),
            "note": "本批次不新增音频或字体；接入新文案后仍需重新子集化并做真机音频中断恢复测试。",
            "files": [p.relative_to(ROOT).as_posix() for p in audio + fonts]}


def nearest_block_ok(img: Image.Image, native_size: tuple[int, int]):
    if img.width % native_size[0] or img.height % native_size[1]:
        return False
    sx, sy = img.width // native_size[0], img.height // native_size[1]
    if sx <= 1 or sy <= 1:
        return True
    small = Image.new("RGBA", native_size)
    for y in range(native_size[1]):
        for x in range(native_size[0]):
            small.putpixel((x, y), img.getpixel((x * sx + sx // 2, y * sy + sy // 2)))
    rebuilt = small.resize(img.size, Image.Resampling.NEAREST)
    return ImageChops.difference(img.convert("RGBA"), rebuilt).getbbox() is None


def validate(items: list[dict], sheets: list[Path], coverage: dict):
    errors, warnings, checks = [], [], []
    expected = {f"ART-{i:03d}" for i in range(1, 20)}
    actual = {item["id"] for item in items}
    if actual != expected:
        errors.append(f"ID mismatch missing={sorted(expected-actual)} extra={sorted(sorted(actual-expected))}")
    for item in items:
        iid = item["id"]
        native = tuple(item["nativeSize"])
        output = tuple(item["outputSize"])
        for rec in item["files"]:
            path = OUT / rec["file"]
            if not path.is_file():
                errors.append(f"missing {rec['file']}"); continue
            if path.stat().st_size != rec["bytes"] or sha256(path) != rec["sha256"]:
                errors.append(f"hash/bytes {rec['file']}")
            if path.suffix.lower() == ".png":
                if path.stat().st_size > 512 * 1024:
                    errors.append(f"png>512KB {rec['file']} {path.stat().st_size}")
                with Image.open(path) as im:
                    expected_size = native if path.name.endswith("-native.png") else output
                    if list(im.size) != list(expected_size):
                        errors.append(f"dimensions {rec['file']} {im.size} != {expected_size}")
                    rgba_im = im.convert("RGBA")
                    visible_rgb = {rgb[:3] for rgb in rgba_im.get_flattened_data() if rgb[3] > 0}
                    colors = len(visible_rgb)
                    if colors > 96:
                        errors.append(f"palette>96 {rec['file']} {colors}")
                    if not nearest_block_ok(im, native):
                        errors.append(f"nearest-block {rec['file']}")
                    folder = path.relative_to(OUT).parts[0]
                    if folder not in ("backgrounds", "share", "effects"):
                        if im.mode != "RGBA" or im.getpixel((0, 0))[3] != 0 or im.getchannel("A").getbbox() is None:
                            errors.append(f"alpha {rec['file']}")
                    if folder == "backgrounds":
                        rgb = im.convert("RGB")
                        brightness = ImageStat.Stat(rgb.convert("L")).mean[0]
                        if brightness < 100:
                            errors.append(f"dark background {rec['file']} {brightness}")
                        if iid in ("ART-005", "ART-006"):
                            crop_native = (90, 420, 270, 620) if iid == "ART-005" else (108, 100, 252, 300)
                            scale = rgb.width / native[0]
                            crop = tuple(round(v * scale) for v in crop_native)
                            center = rgb.crop(crop).convert("L")
                            std = ImageStat.Stat(center).stddev[0]
                            checks.append({"id": iid, "brightness": round(brightness, 2), "centerStdDev": round(std, 2)})
                            if std > 45:
                                warnings.append(f"center noise {rec['file']} std={std:.2f}")
                    if iid == "ART-016":
                        center_alpha = im.getchannel("A").crop((im.width // 4, im.height // 4, im.width * 3 // 4, im.height * 3 // 4))
                        if center_alpha.getbbox() is not None:
                            errors.append("ART-016 center is not transparent")
            elif path.suffix.lower() == ".json":
                doc = json.loads(path.read_text(encoding="utf-8"))
                if "stretch" in doc:
                    s, c = doc["stretch"], doc["content"]
                    if not (0 <= s[0] < s[2] <= doc["width"] and 0 <= s[1] < s[3] <= doc["height"]):
                        errors.append(f"9patch stretch {rec['file']}")
                    if not (0 <= c[0] < c[2] <= doc["width"] and 0 <= c[1] < c[3] <= doc["height"]):
                        errors.append(f"9patch content {rec['file']}")
    for sheet in sheets:
        if not sheet.is_file():
            errors.append(f"missing contact sheet {sheet.name}")
    if coverage.get("audioFiles", 0) < 10 or coverage.get("fontFiles", 0) < 2:
        warnings.append("ART-020 existing audio/font count below expected baseline")
    return {"schemaVersion": 1, "result": "pass" if not errors else "fail",
            "itemCount": len(items), "fileCount": sum(len(i["files"]) for i in items),
            "expectedIds": sorted(expected), "actualIds": sorted(actual),
            "checks": ["id-set", "file-exists", "sha256", "bytes", "dimensions", "png<=512KB",
                       "palette<=96", "nearest-block", "alpha", "background-brightness", "center-noise",
                       "whitehot-center-transparent", "nine-patch", "contact-sheets"],
            "sceneMetrics": checks, "art020": coverage, "errors": errors, "warnings": warnings}


# ---------- manifests and entrypoint ----------
def write_readme(report: dict):
    text = f"""# MVP 正式像素素材批次 · 2026-12-03

本目录是《炉火不熄》MVP 正式美术批次，统一为“炉城·明亮田园像素风”。

- 规格：`docs/design/2026-12-03-mvp-formal-asset-batch-spec.md`
- 清单：`manifest.json`
- 验收：`validation.json`（{report['result']}，{report['itemCount']} 个 ID，{report['fileCount']} 个登记文件）
- 接触表：`previews/contact-sheet-*.png`
- 引擎候选：`engine-ready-manifest.json`

## 目录

- `ui/`：订单票券与 9-patch 元数据
- `badges/`：五档品级纹章
- `wares/`、`customers/`、`customers-extra/`：器物与人物
- `tools/`、`cards/`、`boss/`：炉具、改炉卡与 Boss 分层
- `results/`、`tutorial/`、`layouts/`、`codex/`：结算、说明、砖阵与图鉴
- `share/`、`effects/`、`skins/`、`banners/`：分享、白热、皮肤与横幅
- `backgrounds/`：铺子与战斗关键帧
- `scenes/`：场景原始生图、原生像素图与生成清单
- `prompts/`：场景提示词

## 使用边界

1. 本批次未导入 Cocos，未修改场景、Prefab、动画或 `.meta`。
2. 接入时按 `engine-ready-manifest.json` 选择文件；9-patch 必须同时读取 JSON。
3. 场景原始生图只读保留；正式导出使用 `backgrounds/` 中文件。
4. 分享模板不烘焙文字与二维码，运行时按 layout JSON 填充。
5. `ART-020` 复用既有音频与字体，新增文本后仍需重新子集化并做真机测试。
"""
    (OUT / "README.md").write_text(text, encoding="utf-8")


def main():
    import argparse
    ap = argparse.ArgumentParser()
    ap.add_argument("--force", action="store_true")
    ap.add_argument("--verify-only", action="store_true")
    args = ap.parse_args()
    OUT.mkdir(parents=True, exist_ok=True)
    manifest_path = OUT / "manifest.json"
    if args.verify_only:
        manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
        report = validate(manifest["items"], [OUT / p for p in manifest["contactSheets"]], manifest["art020"])
        print(json.dumps(report, ensure_ascii=False, indent=2))
        raise SystemExit(0 if report["result"] == "pass" else 1)
    if manifest_path.exists() and not args.force:
        raise SystemExit("manifest.json already exists; use --force to regenerate generated exports")

    render_tickets(); render_badges(); render_wares(); render_portraits(); render_boss()
    render_tools(); render_cards(); render_results(); render_tutorial(); render_layouts()
    render_codex(); render_share(); render_edge(); render_skins(); render_banners(); render_scenes()
    sheets = write_contact_sheets()
    coverage = art020_coverage()
    report = validate(ITEMS, sheets, coverage)
    validation_path = OUT / "validation.json"
    validation_path.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    # Include final backgrounds and all exported sprites, but not native scene sources.
    engine_files = []
    for item in ITEMS:
        for rec in item["files"]:
            p = Path(rec["file"])
            if p.suffix.lower() in (".png", ".jpg") and "-native" not in p.name:
                engine_files.append(rec)
    engine = {"schemaVersion": 1, "batch": "mvp-formal-20261203", "files": engine_files,
              "fileCount": len(engine_files), "bytes": sum(r["bytes"] for r in engine_files),
              "note": "Native scene files and raw generation sources are excluded; 9-patch JSON must be paired from manifest."}
    (OUT / "engine-ready-manifest.json").write_text(json.dumps(engine, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    sheet_records = [record_file(p) for p in sheets]
    manifest = {"schemaVersion": 1, "project": "furnace-fire", "batch": "mvp-formal-20261203",
                "styleId": T["styleId"], "styleName": T["name"], "seedBase": SEED,
                "generator": "scripts/generate-mvp-formal-assets.py", "author": AUTHOR,
                "license": LICENSE, "sourceRequest": "docs/design/analysis/2026-12-03-mvp-asset-gap-list.md",
                "spec": "docs/design/2026-12-03-mvp-formal-asset-batch-spec.md",
                "items": ITEMS, "contactSheets": [r["file"] for r in sheet_records],
                "contactSheetRecords": sheet_records, "art020": coverage,
                "validation": "validation.json", "engineReady": "engine-ready-manifest.json"}
    manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    write_readme(report)
    print(json.dumps({"ok": report["result"] == "pass", "items": len(ITEMS),
                      "files": report["fileCount"], "errors": report["errors"],
                      "warnings": report["warnings"], "manifest": str(manifest_path)}, ensure_ascii=False, indent=2))
    raise SystemExit(0 if report["result"] == "pass" else 1)


if __name__ == "__main__":
    main()
