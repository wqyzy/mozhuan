"""Generate six pixel-art scene chest assets: bronze / silver / gold, closed / open.

Outputs full-size RGBA sprites and a contact sheet. Uses only Pillow and a
deterministic 72x60 logical pixel grid scaled 4x with nearest-neighbor.
"""
from __future__ import annotations

import hashlib
import json
import uuid
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "assets-source/furnace-fire/ui/scene-chests-20261215"
GAME = ROOT / "game/assets/v05/formal/chests-b19"
SCALE = 4
W, H = 72, 60
OUTLINE = "#231528"

PALETTES = {
    "bronze": {
        "metal.hi": "#ffd28a", "metal.light": "#efad62", "metal.mid": "#c16f36",
        "metal.dark": "#8a4826", "metal.deep": "#542a20",
        "wood.light": "#a66037", "wood.mid": "#7b4328", "wood.dark": "#532b21", "wood.deep": "#351c1c",
        "gem": "#5fd7c2", "gem.hi": "#d5fff3", "gem.dark": "#237e7e",
        "glow.hi": "#fff2ac", "glow.mid": "#ffc651", "glow.dark": "#e27a35",
        "coin": "#ffd578", "coin.dark": "#b26426", "spark": "#fff3b5",
    },
    "silver": {
        "metal.hi": "#ffffff", "metal.light": "#dbe8f7", "metal.mid": "#9cb4d0",
        "metal.dark": "#627b99", "metal.deep": "#33445c",
        "wood.light": "#5b6b8b", "wood.mid": "#3d4964", "wood.dark": "#292f46", "wood.deep": "#191d2d",
        "gem": "#72dcf7", "gem.hi": "#e1fbff", "gem.dark": "#2c7da6",
        "glow.hi": "#fff4b8", "glow.mid": "#ffd169", "glow.dark": "#e58d45",
        "coin": "#ffe08b", "coin.dark": "#ad6d2f", "spark": "#e9fbff",
    },
    "gold": {
        "metal.hi": "#fffbd2", "metal.light": "#ffe478", "metal.mid": "#edb13a",
        "metal.dark": "#b47326", "metal.deep": "#70411d",
        "wood.light": "#c04d3c", "wood.mid": "#8e2e31", "wood.dark": "#641f28", "wood.deep": "#401520",
        "gem": "#ff6e68", "gem.hi": "#ffe0c8", "gem.dark": "#a72d43",
        "glow.hi": "#fffbd0", "glow.mid": "#ffdc66", "glow.dark": "#f18b3a",
        "coin": "#ffe88e", "coin.dark": "#b97525", "spark": "#fffbd2",
    },
}


def rgba(hex_color: str, alpha: int = 255) -> tuple[int, int, int, int]:
    value = hex_color.lstrip("#")
    return int(value[0:2], 16), int(value[2:4], 16), int(value[4:6], 16), alpha


def new_layer() -> Image.Image:
    return Image.new("RGBA", (W, H), (0, 0, 0, 0))


def px(draw: ImageDraw.ImageDraw, x: int, y: int, color: str, alpha: int = 255) -> None:
    draw.point((x, y), fill=rgba(color, alpha))


def line(draw: ImageDraw.ImageDraw, points, fill: str, width: int = 1) -> None:
    draw.line(points, fill=rgba(fill), width=width)


def rect(draw: ImageDraw.ImageDraw, box, fill: str, alpha: int = 255) -> None:
    draw.rectangle(box, fill=rgba(fill, alpha))


def poly(draw: ImageDraw.ImageDraw, points, fill: str) -> None:
    draw.polygon(points, fill=rgba(fill))


def rivet(draw: ImageDraw.ImageDraw, x: int, y: int, pal: dict[str, str]) -> None:
    px(draw, x, y, pal["metal.hi"])
    px(draw, x + 1, y, pal["metal.light"])
    px(draw, x, y + 1, pal["metal.dark"])
    px(draw, x + 1, y + 1, pal["metal.deep"])


def masked_over(base: Image.Image, layer: Image.Image, mask: Image.Image) -> Image.Image:
    """Alpha-composite layer on top of base only inside mask."""
    result = base.copy()
    alpha = ImageChops.multiply(layer.getchannel("A"), mask)
    result.paste(layer, (0, 0), alpha)
    return result


def add_shadow(layer: Image.Image) -> None:
    draw = ImageDraw.Draw(layer)
    draw.rounded_rectangle((7, 53, 64, 57), radius=2, fill=rgba("#1a1020", 105))
    draw.rounded_rectangle((11, 55, 60, 58), radius=1, fill=rgba("#1a1020", 70))


def draw_lock(d: ImageDraw.ImageDraw, pal: dict[str, str], plate_y: int) -> None:
    dark_pts = [(30, plate_y), (41, plate_y), (43, plate_y + 2), (43, plate_y + 11), (41, plate_y + 14), (36, plate_y + 16), (31, plate_y + 14), (29, plate_y + 11), (29, plate_y + 2)]
    poly(d, dark_pts, pal["metal.deep"])
    inner_pts = [(31, plate_y + 1), (40, plate_y + 1), (41, plate_y + 3), (41, plate_y + 10), (39, plate_y + 13), (36, plate_y + 14), (33, plate_y + 13), (31, plate_y + 10), (31, plate_y + 3)]
    poly(d, inner_pts, pal["metal.mid"])
    line(d, [(32, plate_y + 2), (32, plate_y + 9)], pal["metal.light"], 1)
    line(d, [(33, plate_y + 2), (39, plate_y + 2)], pal["metal.hi"], 1)
    line(d, [(34, plate_y + 12), (38, plate_y + 12)], pal["metal.dark"], 1)
    d.ellipse((34, plate_y + 5, 37, plate_y + 8), fill=rgba(pal["wood.deep"]))
    poly(d, [(35, plate_y + 7), (37, plate_y + 7), (38, plate_y + 11), (34, plate_y + 11)], pal["wood.deep"])
    px(d, 34, plate_y + 5, pal["metal.hi"])
    px(d, 38, plate_y + 9, pal["metal.light"])
    gem_y = plate_y - 5
    poly(d, [(36, gem_y), (38, gem_y + 2), (36, gem_y + 4), (34, gem_y + 2)], pal["metal.deep"])
    poly(d, [(36, gem_y), (37, gem_y + 2), (36, gem_y + 3), (35, gem_y + 2)], pal["gem"])
    px(d, 35, gem_y + 1, pal["gem.hi"])


def draw_base(pal: dict[str, str], open_lid: bool, skip_lock: bool = False) -> Image.Image:
    """Front wall, wood panel, metal straps, trim, lock and handles."""
    layer = new_layer()
    d = ImageDraw.Draw(layer)
    body_top = 29 if open_lid else 27
    # Hinged side handles sit behind the chest wall.
    for left in (True, False):
        bbox = (1, 33, 11, 46) if left else (60, 33, 70, 46)
        d.ellipse(bbox, fill=rgba(pal["metal.dark"]))
        d.arc(bbox, 180, 360, fill=rgba(pal["metal.light"]), width=1)
        hole = (4, 36, 8, 43) if left else (63, 36, 67, 43)
        d.ellipse(hole, fill=(0, 0, 0, 0))
    # Main wooden front wall.
    d.rounded_rectangle((9, body_top - 2, 62, 53), radius=2, fill=rgba(pal["wood.dark"]))
    rect(d, (11, body_top, 60, 51), pal["wood.mid"])
    # Recessed wood panel and horizontal grain.
    d.rounded_rectangle((18, body_top + 5, 53, 47), radius=1, fill=rgba(pal["wood.dark"]))
    for y in range(body_top + 7, 47, 4):
        line(d, [(20, y), (50, y)], pal["wood.deep"])
        line(d, [(22, y + 1), (31, y + 1)], pal["wood.light"])
        px(d, 46, y + 1, pal["wood.light"])
    # Patchy central boards.
    rect(d, (34, body_top + 5, 35, 47), pal["wood.deep"])
    px(d, 36, body_top + 9, pal["wood.light"])
    px(d, 32, 41, pal["wood.light"])
    # Front corner straps following the rounded body.
    for x in (10, 54):
        rect(d, (x, body_top - 1, x + 6, 50), pal["metal.mid"])
        rect(d, (x, body_top - 1, x + 1, 50), pal["metal.light"])
        rect(d, (x + 5, body_top - 1, x + 6, 50), pal["metal.dark"])
        rect(d, (x + 2, body_top + 2, x + 3, body_top + 4), pal["metal.hi"])
    for y in (34, 43):
        rivet(d, 11, y, pal)
        rivet(d, 56, y, pal)
    # Top lip / rim.
    rect(d, (9, body_top - 2, 62, body_top), pal["metal.dark"])
    rect(d, (10, body_top - 1, 61, body_top - 1), pal["metal.light"])
    rect(d, (12, body_top, 59, body_top + 1), pal["metal.mid"])
    rect(d, (14, body_top + 1, 57, body_top + 1), pal["metal.deep"])
    # Bottom metal trim and small feet.
    d.rounded_rectangle((7, 49, 64, 55), radius=1, fill=rgba(pal["metal.dark"]))
    rect(d, (9, 49, 62, 51), pal["metal.mid"])
    rect(d, (12, 50, 59, 50), pal["metal.light"])
    rect(d, (10, 51, 61, 51), pal["metal.dark"])
    rect(d, (9, 54, 62, 54), pal["metal.deep"])
    for x in (11, 16, 53, 58):
        px(d, x, 49, pal["metal.hi"])
        px(d, x + 1, 49, pal["metal.light"])
    # Hinge pins.
    for x in (10, 59):
        rect(d, (x, 27, x + 2, 29), pal["metal.deep"])
        px(d, x + 1, 27, pal["metal.hi"])
    # Shield-shaped lock plate.
    plate_y = 31 if open_lid else 24
    if not skip_lock:
        draw_lock(d, pal, plate_y)
    return layer


def draw_closed_lid(pal: dict[str, str]) -> Image.Image:
    layer = new_layer()
    d = ImageDraw.Draw(layer)
    lid_pts = [(14, 8), (57, 8), (60, 10), (63, 14), (63, 29), (8, 29), (8, 15), (10, 11)]
    poly(d, lid_pts, pal["wood.dark"])
    mask = Image.new("L", (W, H), 0)
    ImageDraw.Draw(mask).polygon(lid_pts, fill=255)
    # Planked dome with soft stepped top light.
    rect(d, (15, 11, 55, 13), pal["wood.mid"])
    rect(d, (18, 10, 52, 10), pal["wood.light"])
    rect(d, (15, 14, 55, 14), pal["wood.dark"])
    rect(d, (17, 15, 53, 17), pal["wood.mid"])
    for x in (23, 34, 45):
        line(d, [(x, 10), (x, 27)], pal["wood.deep"])
    for x, y in ((20, 16), (27, 19), (42, 12), (48, 20), (30, 23)):
        px(d, x, y, pal["wood.light"])
    # Wide polished metal rim across the top and down the side shoulders.
    trim = new_layer()
    td = ImageDraw.Draw(trim)
    rect(td, (12, 8, 58, 12), pal["metal.mid"])
    rect(td, (14, 7, 56, 8), pal["metal.light"])
    rect(td, (15, 9, 48, 9), pal["metal.hi"])
    rect(td, (13, 11, 57, 11), pal["metal.dark"])
    rect(td, (12, 12, 58, 12), pal["metal.deep"])
    rect(td, (10, 13, 16, 28), pal["metal.mid"])
    rect(td, (54, 13, 60, 28), pal["metal.mid"])
    rect(td, (10, 13, 11, 28), pal["metal.light"])
    rect(td, (54, 13, 55, 28), pal["metal.light"])
    rect(td, (15, 13, 16, 28), pal["metal.dark"])
    rect(td, (59, 13, 60, 28), pal["metal.dark"])
    rect(td, (12, 14, 14, 27), pal["metal.light"])
    rect(td, (56, 14, 58, 27), pal["metal.mid"])
    line(td, [(17, 27), (53, 27)], pal["metal.dark"], 1)
    # Decorative centre crest on the lid.
    rect(td, (32, 16, 39, 17), pal["metal.dark"])
    rect(td, (33, 16, 37, 16), pal["metal.light"])
    poly(td, [(36, 19), (39, 22), (36, 25), (33, 22)], pal["metal.deep"])
    poly(td, [(36, 20), (37, 22), (36, 23), (35, 22)], pal["gem"])
    px(td, 35, 21, pal["gem.hi"])
    layer = masked_over(layer, trim, mask)
    d = ImageDraw.Draw(layer)
    # Rivets only remain where the dome mask allows them.
    rivets = new_layer()
    rd = ImageDraw.Draw(rivets)
    for x in (12, 14, 56, 58):
        for y in (17, 24):
            rivet(rd, x, y, pal)
    for x in (17, 27, 44, 54):
        px(rd, x, 9, pal["metal.hi"])
        px(rd, x + 1, 10, pal["metal.dark"])
    layer = masked_over(layer, rivets, mask)
    return layer


def draw_open_parts(pal: dict[str, str]) -> tuple[Image.Image, Image.Image]:
    """Return (back layer: raised lid + glow + treasure, front layer: open base)."""
    back = new_layer()
    d = ImageDraw.Draw(back)
    # Raised lid, tilted back, with bright metal frame and a deep inner panel.
    lid_pts = [(14, 3), (57, 3), (61, 5), (64, 9), (64, 22), (8, 22), (8, 9), (10, 5)]
    poly(d, lid_pts, pal["metal.mid"])
    lid_mask = Image.new("L", (W, H), 0)
    ImageDraw.Draw(lid_mask).polygon(lid_pts, fill=255)
    rect(d, (11, 5, 60, 6), pal["metal.hi"])
    rect(d, (13, 4, 58, 4), pal["metal.light"])
    rect(d, (9, 14, 62, 15), pal["metal.dark"])
    # Inner recessed panel.
    d.rounded_rectangle((15, 8, 56, 19), radius=1, fill=rgba(pal["wood.deep"]))
    rect(d, (17, 9, 54, 10), pal["wood.dark"])
    rect(d, (17, 11, 54, 17), pal["wood.mid"])
    for x in (23, 29, 43, 49):
        line(d, [(x, 11), (x, 17)], pal["wood.deep"])
    line(d, [(18, 18), (53, 18)], pal["wood.dark"])
    # Broad metal straps at both ends.
    rect(d, (9, 7, 15, 21), pal["metal.mid"])
    rect(d, (56, 7, 62, 21), pal["metal.mid"])
    rect(d, (10, 8, 11, 21), pal["metal.light"])
    rect(d, (57, 8, 58, 21), pal["metal.light"])
    rect(d, (14, 13, 15, 21), pal["metal.dark"])
    rect(d, (61, 13, 62, 21), pal["metal.dark"])
    # Raised inner crest gem.
    poly(d, [(36, 10), (40, 14), (36, 18), (32, 14)], pal["metal.deep"])
    poly(d, [(36, 11), (39, 14), (36, 17), (33, 14)], pal["metal.mid"])
    poly(d, [(36, 12), (38, 14), (36, 16), (34, 14)], pal["gem"])
    px(d, 35, 13, pal["gem.hi"])
    for x in (11, 13, 58, 60):
        rivet(d, x, 17, pal)
    # Warm glow spilling out of the open chest.
    d.ellipse((10, 18, 62, 36), fill=rgba(pal["glow.dark"]))
    d.ellipse((14, 19, 58, 34), fill=rgba(pal["glow.mid"]))
    d.ellipse((20, 21, 52, 32), fill=rgba(pal["glow.hi"]))
    # Treasure mound inside: layered coins and a central gem.
    for bbox, top in [((22, 25, 31, 31), "coin"), ((29, 23, 39, 30), "coin"), ((37, 25, 47, 31), "coin"), ((43, 26, 50, 31), "coin")]:
        d.ellipse(bbox, fill=rgba(pal["coin.dark"]))
        x0, y0, x1, y1 = bbox
        d.ellipse((x0 + 1, y0, x1 - 1, y1 - 1), fill=rgba(pal["coin"]))
        d.arc((x0 + 2, y0 + 1, x1 - 2, y1 - 2), 195, 330, fill=rgba(pal["glow.hi"]), width=1)
    # Chunky gem sitting proud of the coins.
    poly(d, [(36, 21), (41, 25), (36, 30), (31, 25)], pal["gem.dark"])
    poly(d, [(36, 22), (40, 25), (36, 29), (32, 25)], pal["gem"])
    poly(d, [(36, 22), (38, 24), (36, 26), (34, 24)], pal["gem.hi"])
    px(d, 34, 25, pal["gem.hi"])
    px(d, 39, 27, pal["gem.dark"])
    # Extra loose coins and tiny glints on top.
    for x, y in [(24, 24), (28, 23), (44, 24), (48, 28), (21, 28)]:
        px(d, x, y, pal["glow.hi"])
        px(d, x + 1, y + 1, pal["coin.dark"])
    px(d, 50, 23, pal["glow.hi"])
    px(d, 18, 24, pal["glow.hi"])
    px(d, 53, 30, pal["glow.mid"])
    # Back rim restored in front of the cavity top edge.
    line(d, [(9, 22), (63, 22)], pal["metal.dark"], 2)
    line(d, [(10, 21), (62, 21)], pal["metal.light"], 1)
    front = draw_base(pal, open_lid=True)
    # Little upward lip on the front rim.
    fd = ImageDraw.Draw(front)
    line(fd, [(13, 29), (59, 29)], pal["metal.hi"], 1)
    return back, front


def add_sparkles(layer: Image.Image, palette: dict[str, str], variant: str) -> None:
    d = ImageDraw.Draw(layer)
    color = palette["spark"]
    # Four-point pixel sparkles float around the opened lid.
    stars = [(6, 12, 2), (65, 10, 2), (64, 26, 1), (8, 29, 1), (18, 2, 1), (55, 2, 1)] if variant == "open" else [(65, 17, 1), (6, 20, 1), (64, 39, 1)]
    for x, y, size in stars:
        if size >= 2:
            for off in range(-size, size + 1):
                px(d, x + off, y, color)
                px(d, x, y + off, color)
            px(d, x, y, "#ffffff")
            px(d, x - 1, y, palette["metal.hi"])
        else:
            px(d, x, y, color)
            if 0 < x < W - 1:
                px(d, x - 1, y, palette["metal.light"])
                px(d, x + 1, y, palette["metal.light"])
            if 0 < y < H - 1:
                px(d, x, y - 1, palette["metal.light"])
                px(d, x, y + 1, palette["metal.light"])
    if variant == "open":
        # Thin rays that make the open/closed state unmistakable at small size.
        rays = [(26, 6, -2, -1), (46, 5, 2, -1), (30, 2, 0, -1), (42, 2, 0, -1), (23, 13, -1, -1), (49, 13, 1, -1)]
        for x, y, dx, dy in rays:
            px(d, x, y, palette["glow.mid"])
            px(d, x + dx, y + dy, palette["glow.hi"])


def render_chest(tier: str, state: str) -> Image.Image:
    palette = PALETTES[tier]
    shadow_layer = new_layer()
    add_shadow(shadow_layer)
    if state == "closed":
        shadow_layer = shadow_layer.copy()
        main = draw_base(palette, open_lid=False, skip_lock=True)
        main.alpha_composite(draw_closed_lid(palette))
        clasp = new_layer()
        draw_lock(ImageDraw.Draw(clasp), palette, 24)
        main.alpha_composite(clasp)
    else:
        back, front = draw_open_parts(palette)
        main = new_layer()
        main.alpha_composite(back)
        # Preserve the front wall while letting a few central treasure pixels sit above it.
        main.alpha_composite(front)
    alpha = main.getchannel("A")
    mask = alpha.point(lambda value: 255 if value > 128 else 0)
    halo_mask = mask.filter(ImageFilter.MaxFilter(5))
    outline = Image.new("RGBA", (W, H), rgba(OUTLINE))
    outlined = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    outlined.paste(outline, (0, 0), halo_mask)
    # Keep every opaque interior pixel of the colored sprite.
    outlined.alpha_composite(main)
    # Ground shadow goes under the silhouette so it does not get a heavy outline.
    shadowed = shadow_layer.copy()
    shadowed.alpha_composite(outlined)
    add_sparkles(shadowed, palette, state)
    return shadowed.resize((W * SCALE, H * SCALE), Image.Resampling.NEAREST)


def png_meta(path: Path, alpha: bool = True) -> dict:
    stem = path.stem
    image_uuid = str(uuid.uuid5(uuid.NAMESPACE_URL, "furnace-fire/chests-b19/" + stem))
    texture_uuid = image_uuid + "@6c48a"
    return {
        "ver": "1.0.27",
        "importer": "image",
        "imported": True,
        "uuid": image_uuid,
        "files": [".json", ".png"],
        "subMetas": {
            "6c48a": {
                "importer": "texture",
                "uuid": texture_uuid,
                "displayName": stem,
                "id": "6c48a",
                "name": "texture",
                "userData": {
                    "wrapModeS": "clamp", "wrapModeT": "clamp",
                    "minfilter": "nearest", "magfilter": "nearest", "mipfilter": "none",
                    "anisotropy": 0, "isUuid": True,
                    "imageUuidOrDatabaseUri": image_uuid,
                    "visible": False,
                },
                "ver": "1.0.22",
                "imported": True,
                "files": [".json"],
                "subMetas": {},
            }
        },
        "userData": {
            "type": "texture", "fixAlphaTransparencyArtifacts": False, "hasAlpha": alpha,
            "redirect": texture_uuid,
        },
    }


def main() -> None:
    SRC.mkdir(parents=True, exist_ok=True)
    GAME.mkdir(parents=True, exist_ok=True)
    manifest = {"generatedAt": "2026-12-15", "logicalGrid": [W, H], "scale": SCALE, "assets": []}
    rendered: dict[tuple[str, str], Image.Image] = {}
    for tier in ("bronze", "silver", "gold"):
        for state in ("closed", "open"):
            image = render_chest(tier, state)
            rendered[(tier, state)] = image
            name = f"scene-chest-{tier}-{state}"
            source_path = SRC / f"{name}.png"
            game_path = GAME / f"{name}.png"
            image.save(source_path)
            image.save(game_path)
            (GAME / f"{name}.png.meta").write_text(json.dumps(png_meta(game_path), ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
            manifest["assets"].append({
                "id": name, "tier": tier, "state": state, "path": str(game_path.relative_to(ROOT)).replace("\\", "/"),
                "sourcePath": str(source_path.relative_to(ROOT)).replace("\\", "/"),
                "size": list(image.size), "sha256": hashlib.sha256(image.tobytes()).hexdigest(),
            })
    # Contact sheet: 3 rows (tiers) x 2 columns (closed / open) on a warm paper backdrop.
    cell = 320
    sheet = Image.new("RGBA", (cell * 2, cell * 3), rgba("#ead9b8"))
    sd = ImageDraw.Draw(sheet)
    for row_index, tier in enumerate(("bronze", "silver", "gold")):
        for col_index, state in enumerate(("closed", "open")):
            x = col_index * cell
            y = row_index * cell
            sd.rectangle((x + 5, y + 5, x + cell - 6, y + cell - 6), fill=rgba("#f3e5c7"), outline=rgba("#8a5e34"), width=3)
            # Checker-free flat swatch in the middle keeps both outlines readable.
            sd.rectangle((x + 24, y + 24, x + cell - 25, y + cell - 45), fill=rgba("#c7a475" if tier != "silver" else "#8e887d"))
            image = rendered[(tier, state)]
            image_big = image.resize((288, 240), Image.Resampling.NEAREST)
            sheet.alpha_composite(image_big, (x + 16, y + 18))
            sd.text((x + 30, y + cell - 35), f"{tier} / {state}", fill=rgba("#3a281c"))
    sheet.convert("RGB").save(SRC / "contact-sheet.png")
    # Folder metadata for Cocos Creator.
    folder_meta = {
        "ver": "1.2.0", "importer": "directory", "imported": True,
        "uuid": str(uuid.uuid5(uuid.NAMESPACE_URL, "furnace-fire/chests-b19")),
        "files": [], "subMetas": {}, "userData": {},
    }
    (GAME.parent / "chests-b19.meta").write_text(json.dumps(folder_meta, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    (SRC / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print("Generated", len(manifest["assets"]), "chest assets in", GAME)


if __name__ == "__main__":
    main()
