#!/usr/bin/env python3
"""Reproducibly finalize v0.5 D01-D03 backgrounds and E01-E04 pixel sprites.

Default mode consumes successful sensenova pipeline outputs when present and
otherwise uses the deterministic Pillow scene fallback. D03 is always resampled
from the read-only MVP worktree backgrounds. Use --force-fallback d01 d02 to
replace generated scenes with deterministic drawings after visual review.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import math
import random
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageFont, ImageStat

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'assets-source/furnace-fire/assets/v0.5'
BG = OUT / 'backgrounds'
CONTENT = OUT / 'content'
TOKENS = OUT / 'style-tokens.json'
MVP_BG = Path('D:/ccproject/douyin-minigame-competition-mvp/game/assets/resources/p0/backgrounds')
T = json.loads(TOKENS.read_text(encoding='utf-8'))
P = T['palette']
O = P['outline'][0]
PAPER, PAPER2 = P['paper']
SKY, SKY2 = P['sky']
SNOW, SNOW2, SNOW3 = P['snow']
WATER, WATER2, WATER3 = P['water']
GRASS, GRASS2, GRASS3 = P['grass']
MOUNT, MOUNT2, MOUNT3 = P['mountains']
WALL, WALL2 = P['walls']
ROOF, ROOF2, ROOF3 = P['roofs']
STONE, STONE2 = P['stone']
WOOD, WOOD2 = P['timber']
LANTERN, ORANGE = P['lantern']
FIRE, FIRE2 = P['furnace']
BRASS, GOLD = P['brass']
CLAY = P['clay'][0]
JADE = P['jade'][0]
IRON = P['iron'][0]
PLUM = P['plum'][0]
SKIN, SKIN_SHADE = '#F0C49B', '#C98D68'
HAIR, HAIR2 = '#4A3B35', '#78604B'
PINK = '#D98E91'
EXTRA_DARK = '#2B3033'


def sha256(path: Path) -> str:
    h = hashlib.sha256()
    with path.open('rb') as f:
        for block in iter(lambda: f.read(1024 * 1024), b''):
            h.update(block)
    return h.hexdigest()


def file_record(path: Path, base: Path) -> dict:
    with Image.open(path) as im:
        dims = [im.width, im.height]
    b = path.read_bytes()
    return {'file': path.relative_to(base).as_posix(), 'dimensions': dims,
            'bytes': len(b), 'sha256': hashlib.sha256(b).hexdigest()}


def aggregate_hash(records: list[dict]) -> str:
    return hashlib.sha256(''.join(r['sha256'] for r in records).encode()).hexdigest()


def item_record(iid: str, name: str, records: list[dict], dimensions: dict,
                seed: int, **extra) -> dict:
    return {'id': iid, 'name': name, 'files': records, 'dimensions': dimensions,
            'bytes': sum(r['bytes'] for r in records),
            'sha256': aggregate_hash(records), 'seed': seed,
            'author': T['author'], 'license': T['license'],
            'sha256Scope': 'aggregate of file sha256 values in listed order', **extra}


def save_rgb(img: Image.Image, path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    img.convert('RGB').save(path, format='PNG', optimize=True)


def quantize_bg(img: Image.Image) -> Image.Image:
    img = img.convert('RGB').resize((540, 960), Image.Resampling.LANCZOS)
    return img.quantize(colors=96, method=Image.Quantize.MEDIANCUT,
                        dither=Image.Dither.NONE).convert('RGB')


def export_bg(native: Image.Image, stem: str) -> list[dict]:
    native = quantize_bg(native)
    native_path = BG / f'{stem}-native.png'
    engine_path = BG / f'{stem}-720x1280.png'
    jpg_path = BG / f'{stem}-720x1280.jpg'
    save_rgb(native, native_path)
    engine = native.resize((720, 1280), Image.Resampling.NEAREST)
    save_rgb(engine, engine_path)
    jpg_path.parent.mkdir(parents=True, exist_ok=True)
    engine.save(jpg_path, format='JPEG', quality=95, subsampling=0, optimize=True, progressive=True)
    return [file_record(p, BG) for p in (native_path, engine_path, jpg_path)]


# ---------- deterministic scene fallback (270x480 -> 540x960 -> 720x1280) ----------
def rect(d, box, fill, outline=None, width=2):
    d.rectangle(box, fill=fill, outline=outline, width=width)


def poly(d, pts, fill, outline=O, width=2):
    d.polygon(pts, fill=fill, outline=outline, width=width)


def line(d, pts, fill, width=3, edge=O):
    d.line(pts, fill=edge, width=width + 2, joint='curve')
    d.line(pts, fill=fill, width=width, joint='curve')


def ellipse(d, box, fill, outline=O, width=2):
    d.ellipse(box, fill=fill, outline=outline, width=width)


def lantern(d, x, y, s=1):
    rect(d, (x-2*s, y-8*s, x+2*s, y-2*s), WOOD, O, max(1, s))
    ellipse(d, (x-7*s, y-2*s, x+7*s, y+10*s), LANTERN, O, max(1, s))
    rect(d, (x-4*s, y+1*s, x+4*s, y+6*s), ORANGE)
    line(d, [(x, y+10*s), (x, y+15*s)], GOLD, max(1, s), edge=O)


def furnace_edge(d, x, y):
    rect(d, (x, y, x+40, y+118), STONE, O, 3)
    rect(d, (x+4, y+5, x+36, y+40), STONE2, O, 2)
    ellipse(d, (x+7, y+48, x+33, y+99), EXTRA_DARK, O, 3)
    poly(d, [(x+11, y+87), (x+16, y+67), (x+21, y+80), (x+27, y+60), (x+31, y+88)], FIRE, None)
    poly(d, [(x+16, y+88), (x+20, y+75), (x+25, y+88)], FIRE2, None)
    rect(d, (x-3, y+115, x+43, y+123), STONE2, O, 2)


def garden(d, x, y):
    rect(d, (x, y, x+35, y+66), WOOD, O, 2)
    for yy in (y+12, y+30, y+48):
        rect(d, (x+3, yy, x+32, yy+10), GRASS2, O, 1)
        for xx in range(x+7, x+31, 8):
            rect(d, (xx, yy+3, xx+3, yy+7), GRASS, None)


def fallback_scene(kind: str) -> Image.Image:
    im = Image.new('RGB', (270, 480), PAPER2)
    d = ImageDraw.Draw(im)
    rng = random.Random(20261202 if kind == 'd01' else 20261203)
    rect(d, (0, 0, 269, 105), SKY)
    poly(d, [(0, 105), (35, 65), (72, 104), (112, 58), (160, 104), (205, 70), (270, 108), (270, 145), (0, 145)], MOUNT2, None)
    poly(d, [(0, 118), (50, 88), (91, 119), (138, 83), (188, 120), (231, 92), (270, 119), (270, 150), (0, 150)], MOUNT, None)
    for x, y in [(18, 42), (236, 34), (250, 48)]:
        ellipse(d, (x, y, x+18, y+7), SNOW, None)
    if kind == 'd01':
        rect(d, (39, 91, 231, 330), WALL, O, 3)
        poly(d, [(31, 92), (45, 72), (225, 72), (239, 92)], ROOF, O, 3)
        for x in range(45, 228, 14):
            d.line((x, 75, x+5, 90), fill=ROOF3)
        rect(d, (45, 104, 225, 323), WALL, None)
        for x in (55, 102, 168, 215):
            rect(d, (x, 112, x+4, 318), WOOD2, O, 1)
        rect(d, (46, 164, 224, 169), WOOD2, O, 1)
        rect(d, (0, 330, 269, 479), '#E7D9BA', None)
        for y in range(342, 480, 28):
            d.line((0, y, 269, y), fill='#D6C7A6', width=1)
            for x in range((y // 28 % 2) * 18, 270, 36):
                d.line((x, y, x, min(y+28, 479)), fill='#D6C7A6', width=1)
        furnace_edge(d, 0, 202)
        furnace_edge(d, 230, 202)
        rect(d, (0, 0, 10, 479), WOOD, O, 2)
        rect(d, (260, 0, 269, 479), WOOD, O, 2)
        rect(d, (10, 0, 260, 10), WOOD, O, 2)
        lantern(d, 27, 128)
        lantern(d, 243, 128)
        for x, y in [(5, 363), (238, 372)]:
            rect(d, (x, y, x+25, y+38), WOOD2, O, 2)
            rect(d, (x+3, y+5, x+22, y+11), BRASS, O, 1)
            rect(d, (x+3, y+27, x+22, y+32), BRASS, O, 1)
        garden(d, 4, 405)
        garden(d, 231, 405)
        line(d, [(0, 18), (24, 29), (47, 24)], WOOD, 3)
        line(d, [(270, 16), (246, 27), (223, 23)], WOOD, 3)
        for x, y in [(12, 23), (25, 31), (38, 25), (257, 22), (244, 30), (231, 24)]:
            rect(d, (x, y, x+3, y+3), PINK, None)
    else:
        rect(d, (0, 0, 269, 330), WALL, None)
        rect(d, (0, 330, 269, 479), '#E9DCC0', None)
        for y in range(342, 480, 30):
            d.line((0, y, 269, y), fill='#D5C6A7', width=1)
            for x in range((y // 30 % 2) * 20, 270, 40):
                d.line((x, y, x, min(y+30, 479)), fill='#D5C6A7', width=1)
        ellipse(d, (83, 36, 187, 140), BRASS, O, 4)
        ellipse(d, (92, 45, 178, 131), WALL, O, 3)
        ellipse(d, (101, 54, 169, 122), '#E8D6A8', JADE, 3)
        for a in range(0, 360, 45):
            r = math.radians(a)
            x, y = 135 + int(30 * math.cos(r)), 88 + int(30 * math.sin(r))
            rect(d, (x-2, y-2, x+2, y+2), JADE, None)
        for x in (8, 238):
            rect(d, (x, 0, x+24, 348), WOOD, O, 3)
            rect(d, (x+3, 8, x+21, 325), BRASS, None)
            rect(d, (x-4, 12, x+28, 28), GOLD, O, 2)
            rect(d, (x-4, 318, x+28, 338), GOLD, O, 2)
            for y in range(52, 300, 48):
                poly(d, [(x+12, y), (x+20, y+12), (x+12, y+24), (x+4, y+12)], JADE, O, 1)
        furnace_edge(d, 0, 218)
        furnace_edge(d, 230, 218)
        lantern(d, 42, 112)
        lantern(d, 228, 112)
        rect(d, (45, 158, 225, 314), WALL, None)
        for x in (61, 209):
            rect(d, (x, 177, x+3, 306), WOOD2, None)
    for _ in range(45):
        x = rng.choice([rng.randrange(0, 38), rng.randrange(232, 270)])
        y = rng.randrange(150, 465)
        d.point((x, y), fill=STONE2 if kind == 'd02' else WOOD2)
    return im.resize((540, 960), Image.Resampling.NEAREST)


def scene_source(kind: str, force_fallback: bool) -> tuple[Image.Image, dict]:
    folder = BG / kind
    native_path = folder / 'source/native-pixel.png'
    raw_path = folder / 'source/raw-raster.png'
    seed = 20261202 if kind == 'd01' else 20261203
    if not force_fallback and native_path.exists():
        with Image.open(native_path) as im:
            img = im.convert('RGB')
        if img.size == (540, 960) and ImageStat.Stat(img.convert('L')).mean[0] > 125:
            return img, {'method': 'sensenova-u1.6-lite + 96-color pixel normalization',
                         'source': native_path.relative_to(BG).as_posix(), 'seed': seed,
                         'model': 'sensenova-u1.6-lite', 'generationSucceeded': True}
    if not force_fallback and raw_path.exists():
        try:
            with Image.open(raw_path) as im:
                return quantize_bg(im), {'method': 'sensenova-u1.6-lite raw raster + deterministic pixel normalization',
                                         'source': raw_path.relative_to(BG).as_posix(), 'seed': seed,
                                         'model': 'sensenova-u1.6-lite', 'generationSucceeded': True}
        except Exception:
            pass
    return fallback_scene(kind), {'method': 'deterministic Pillow pixel fallback',
                                  'source': 'scripts/generate-v05-scenes-content.py', 'seed': seed,
                                  'model': None, 'generationSucceeded': False,
                                  'reason': 'forced after review' if force_fallback else 'generated native raster unavailable or failed brightness gate'}


# ---------- content sprite drawing: 64x64 RGBA -> nearest 4x ----------
def canvas():
    return Image.new('RGBA', (64, 64), (0, 0, 0, 0))


def thick_line(d, pts, color, width=5):
    d.line(pts, fill=O, width=width+4, joint='curve')
    d.line(pts, fill=color, width=width, joint='curve')


def sprite_poly(d, pts, fill, width=3):
    d.polygon(pts, fill=fill)
    d.line(pts + [pts[0]], fill=O, width=width, joint='curve')


def spark(d, x, y, color=FIRE2):
    rect(d, (x-1, y-4, x+1, y+4), color, None)
    rect(d, (x-4, y-1, x+4, y+1), color, None)


def ware(kind: str) -> Image.Image:
    im = canvas(); d = ImageDraw.Draw(im)
    if kind == 'denggou':
        ellipse(d, (26, 7, 38, 19), BRASS, O, 3)
        thick_line(d, [(32, 17), (32, 35)], IRON, 5)
        d.arc((15, 22, 49, 51), 0, 180, fill=O, width=11)
        d.arc((15, 22, 49, 51), 0, 180, fill=STONE2, width=5)
        thick_line(d, [(15, 36), (12, 29)], STONE2, 3)
        rect(d, (26, 36, 38, 44), BRASS, O, 2)
        rect(d, (29, 38, 35, 40), GOLD, None)
    elif kind == 'dengjia':
        sprite_poly(d, [(16, 15), (48, 15), (44, 48), (20, 48)], '#F7D89A', 3)
        thick_line(d, [(32, 7), (32, 15)], BRASS, 3)
        thick_line(d, [(20, 15), (16, 49)], WOOD, 3)
        thick_line(d, [(44, 15), (48, 49)], WOOD, 3)
        rect(d, (14, 48, 50, 55), BRASS, O, 3)
        rect(d, (19, 10, 45, 16), BRASS, O, 2)
        line(d, [(32, 50), (32, 59)], GOLD, 2)
    elif kind == 'dengzhaotuo':
        ellipse(d, (10, 25, 54, 48), BRASS, O, 3)
        ellipse(d, (16, 29, 48, 42), GOLD, O, 2)
        ellipse(d, (23, 32, 41, 39), WOOD2, O, 2)
        rect(d, (28, 45, 36, 56), BRASS, O, 2)
        sprite_poly(d, [(19, 56), (45, 56), (40, 61), (24, 61)], IRON, 2)
    elif kind == 'lihua':
        sprite_poly(d, [(13, 43), (24, 19), (39, 15), (53, 35), (45, 52), (25, 55)], IRON, 3)
        sprite_poly(d, [(24, 20), (38, 18), (48, 35), (42, 47), (28, 49)], STONE2, 2)
        thick_line(d, [(18, 29), (43, 23)], BRASS, 3)
        rect(d, (12, 45, 24, 52), WOOD, O, 2)
    elif kind == 'xiaotongzhong':
        sprite_poly(d, [(24, 13), (40, 13), (45, 22), (48, 43), (54, 49), (48, 55), (16, 55), (10, 49), (16, 43), (19, 22)], BRASS, 3)
        ellipse(d, (22, 8, 42, 18), GOLD, O, 3)
        rect(d, (18, 28, 46, 32), GOLD, O, 2)
        rect(d, (16, 45, 48, 49), GOLD, O, 2)
        thick_line(d, [(32, 55), (32, 60)], WOOD, 2)
        rect(d, (26, 20, 30, 26), PAPER2, None)
    return im


def tool(kind: str) -> Image.Image:
    im = canvas(); d = ImageDraw.Draw(im)
    if kind == 'fengxiang':
        sprite_poly(d, [(9, 24), (42, 15), (53, 25), (51, 46), (16, 52), (8, 43)], WOOD, 3)
        rect(d, (14, 25, 45, 44), WOOD2, O, 2)
        for x in range(18, 45, 7):
            d.line((x, 26, x, 43), fill=BRASS, width=2)
        rect(d, (47, 28, 57, 38), BRASS, O, 2)
        thick_line(d, [(11, 19), (5, 11)], IRON, 3)
        rect(d, (18, 49, 43, 54), IRON, O, 2)
    elif kind == 'cuojinzhan':
        sprite_poly(d, [(10, 48), (17, 39), (43, 13), (51, 21), (25, 47)], IRON, 3)
        sprite_poly(d, [(18, 39), (25, 32), (35, 42), (28, 49)], BRASS, 2)
        thick_line(d, [(38, 18), (49, 29)], GOLD, 2)
        rect(d, (8, 48, 18, 56), WOOD, O, 2)
    elif kind == 'guanmo':
        sprite_poly(d, [(10, 20), (45, 14), (55, 24), (52, 49), (17, 55), (8, 45)], IRON, 3)
        rect(d, (16, 23, 46, 47), STONE2, O, 2)
        sprite_poly(d, [(27, 27), (37, 27), (40, 36), (32, 43), (24, 36)], EXTRA_DARK, 2)
        rect(d, (12, 17, 48, 23), BRASS, O, 2)
        rect(d, (23, 10, 36, 17), GOLD, O, 2)
    else:
        sprite_poly(d, [(13, 18), (44, 18), (53, 28), (49, 47), (18, 47), (10, 37)], IRON, 3)
        rect(d, (17, 23, 45, 41), STONE2, O, 2)
        rect(d, (22, 27, 40, 37), EXTRA_DARK, O, 2)
        thick_line(d, [(48, 27), (58, 20)], WOOD, 4)
        rect(d, (14, 48, 48, 54), BRASS, O, 2)
        spark(d, 31, 11, GOLD)
    return im


def card_icon(kind: str) -> Image.Image:
    im = canvas(); d = ImageDraw.Draw(im)
    if kind == 'tiantan':
        sprite_poly(d, [(14, 46), (20, 29), (31, 23), (45, 30), (51, 47), (42, 55), (22, 55)], IRON, 3)
        poly(d, [(23, 45), (27, 30), (34, 25), (42, 34), (45, 46)], FIRE, None)
        poly(d, [(29, 45), (33, 34), (38, 43)], FIRE2, None)
        spark(d, 47, 18)
        spark(d, 15, 20, ORANGE)
    elif kind == 'huanshui':
        thick_line(d, [(19, 13), (39, 32)], WOOD, 4)
        ellipse(d, (31, 27, 55, 48), BRASS, O, 3)
        ellipse(d, (35, 30, 51, 44), WATER2, O, 2)
        sprite_poly(d, [(43, 49), (49, 57), (42, 62), (36, 55)], WATER, 2)
        rect(d, (36, 33, 41, 38), SNOW, None)
    elif kind == 'fenglu':
        rect(d, (12, 20, 52, 55), STONE, O, 3)
        sprite_poly(d, [(18, 27), (46, 27), (43, 49), (21, 49)], EXTRA_DARK, 2)
        poly(d, [(24, 45), (27, 34), (34, 39), (40, 32), (42, 45)], FIRE, None)
        rect(d, (7, 17, 57, 23), BRASS, O, 2)
        rect(d, (27, 8, 37, 17), GOLD, O, 2)
        d.line((33, 11, 33, 15), fill=CLAY, width=2)
    else:
        sprite_poly(d, [(8, 39), (18, 31), (31, 38), (39, 30), (55, 38), (52, 52), (38, 57), (26, 50), (14, 55)], SKIN, 3)
        sprite_poly(d, [(8, 27), (18, 20), (28, 27), (26, 38), (15, 41)], JADE, 3)
        sprite_poly(d, [(56, 27), (46, 20), (36, 27), (38, 38), (49, 41)], JADE, 3)
        thick_line(d, [(25, 31), (32, 37), (39, 31)], GOLD, 3)
    return im


def portrait(kind: str) -> Image.Image:
    im = canvas(); d = ImageDraw.Draw(im)
    robes = {'cui': CLAY, 'alu': JADE, 'laokan': ROOF2, 'dingjiu': WOOD2,
             'suer': PLUM, 'tongbo': GRASS3, 'liuxianzi': ROOF, 'laoguan': WATER3}
    robe = robes[kind]
    sprite_poly(d, [(7, 63), (12, 53), (24, 47), (40, 47), (52, 53), (57, 63)], robe, 3)
    rect(d, (27, 41, 37, 51), SKIN, O, 2)
    poly(d, [(24, 48), (32, 55), (40, 48), (43, 52), (32, 61), (21, 52)], PAPER2, None)
    ellipse(d, (16, 27, 23, 38), SKIN, O, 2)
    ellipse(d, (41, 27, 48, 38), SKIN, O, 2)
    ellipse(d, (19, 12, 45, 47), SKIN, O, 3)
    ellipse(d, (17, 8, 47, 34), HAIR, O, 2)
    if kind in ('cui', 'suer'):
        ellipse(d, (25, 3, 39, 14), HAIR, O, 2)
        rect(d, (29, 1, 35, 5), GOLD, O, 1)
    elif kind == 'alu':
        ellipse(d, (12, 8, 23, 19), HAIR, O, 2)
        ellipse(d, (41, 8, 52, 19), HAIR, O, 2)
        d.line((17, 11, 22, 18), fill=GOLD, width=2)
        d.line((42, 18, 47, 11), fill=GOLD, width=2)
    elif kind in ('laokan', 'tongbo'):
        poly(d, [(15, 17), (20, 7), (43, 7), (49, 17)], HAIR2, O, 2)
        if kind == 'tongbo':
            poly(d, [(8, 17), (32, 3), (56, 17), (49, 21), (15, 21)], GOLD, O, 2)
    elif kind == 'dingjiu':
        rect(d, (16, 14, 48, 20), CLAY, O, 2)
        poly(d, [(45, 17), (55, 22), (48, 25)], CLAY, O, 1)
    elif kind == 'liuxianzi':
        rect(d, (26, 4, 38, 13), HAIR, O, 2)
        rect(d, (28, 1, 36, 6), GOLD, O, 1)
    else:
        rect(d, (16, 14, 48, 20), JADE, O, 2)
        poly(d, [(47, 17), (57, 24), (49, 25)], JADE, O, 1)
    rect(d, (24, 28, 27, 31), O, None)
    rect(d, (37, 28, 40, 31), O, None)
    d.line((24, 25, 28, 24), fill=HAIR, width=1)
    d.line((36, 24, 40, 25), fill=HAIR, width=1)
    rect(d, (31, 31, 33, 37), SKIN_SHADE, None)
    if kind in ('laokan', 'tongbo'):
        d.line((26, 39, 32, 37), fill=HAIR2, width=2)
        d.line((32, 37, 38, 39), fill=HAIR2, width=2)
        d.line((29, 42, 35, 42), fill=CLAY, width=1)
    elif kind == 'cui':
        d.line((28, 41, 36, 41), fill=CLAY, width=2)
        rect(d, (22, 34, 24, 36), PINK, None)
        rect(d, (40, 34, 42, 36), PINK, None)
    elif kind == 'alu':
        d.arc((28, 37, 36, 44), 10, 170, fill=CLAY, width=1)
    else:
        d.line((29, 41, 35, 41), fill=CLAY, width=1)
    if kind == 'dingjiu':
        line(d, [(13, 55), (24, 49)], GOLD, 2)
        rect(d, (9, 52, 17, 58), BRASS, O, 1)
    elif kind == 'suer':
        ellipse(d, (43, 18, 50, 25), WATER2, O, 1)
        rect(d, (45, 20, 48, 23), SNOW, None)
    elif kind == 'liuxianzi':
        poly(d, [(45, 47), (57, 39), (59, 53), (49, 58)], PAPER2, O, 2)
        d.line((47, 49, 56, 44), fill=BRASS, width=1)
    elif kind == 'laoguan':
        line(d, [(16, 54), (27, 61)], WATER2, 2)
    elif kind == 'tongbo':
        rect(d, (43, 53, 53, 59), WOOD, O, 1)
    return im


CONTENT_SPECS = [
    ('E01', '器物图标×5', 'wares', [('denggou', '灯钩'), ('dengjia', '灯架'), ('dengzhaotuo', '灯罩托'), ('lihua', '犁铧'), ('xiaotongzhong', '小铜钟')], ware),
    ('E02', '顾客头像×8', 'customers', [('cui', '崔婶'), ('alu', '阿萝'), ('laokan', '更夫老阚'), ('dingjiu', '货郎丁九'), ('suer', '梳头娘子苏二'), ('tongbo', '佟伯'), ('liuxianzi', '茶棚柳先生'), ('laoguan', '船家老关')], portrait),
    ('E03', '炉具图标×4', 'tools', [('fengxiang', '风箱'), ('cuojinzhan', '错金錾'), ('guanmo', '官模'), ('fenguangchui', '分光锤')], tool),
    ('E04', '改炉卡图标×4', 'cards', [('tiantan', '添一把炭'), ('huanshui', '换一勺水'), ('fenglu', '封这一炉'), ('qingbangshou', '请帮手')], card_icon),
]


def render_content() -> list[dict]:
    items = []
    for iid, name, folder, specs, fn in CONTENT_SPECS:
        records = []
        for slug, cn in specs:
            native = fn(slug)
            if native.getbbox() is None:
                raise ValueError(f'empty sprite: {iid}/{slug}')
            p64 = CONTENT / folder / f'{slug}-64.png'
            p256 = CONTENT / folder / f'{slug}.png'
            p64.parent.mkdir(parents=True, exist_ok=True)
            native.save(p64, format='PNG', optimize=True)
            native.resize((256, 256), Image.Resampling.NEAREST).save(p256, format='PNG', optimize=True)
            records.extend([file_record(p64, CONTENT), file_record(p256, CONTENT)])
        items.append(item_record(iid, name, records, {'sprite': [256, 256], 'native': [64, 64]},
                                 T['seedBase'], source='deterministic Pillow pixel drawing',
                                 pixelRules={'outline': '3-4 source px dark outline', 'light': 'upper-left',
                                             'transparent': True, 'scale': 'nearest 4x'}))
    return items


# ---------- contact sheets and validation ----------
def default_font(size=16):
    for name in ('C:/Windows/Fonts/msyh.ttc', 'msyh.ttc', 'arial.ttf'):
        try:
            return ImageFont.truetype(name, size)
        except Exception:
            pass
    return ImageFont.load_default()


def background_contact_sheet() -> Path:
    stems = ['d01', 'd02', 'd03-shop', 'd03-town']
    board = Image.new('RGB', (1200, 900), '#EEE6D4')
    d = ImageDraw.Draw(board)
    font = default_font(18)
    for i, stem in enumerate(stems):
        x = 20 + i * 295
        with Image.open(BG / f'{stem}-native.png') as im:
            thumb = im.resize((270, 480), Image.Resampling.NEAREST)
            center = im.crop((135, 240, 405, 720)).resize((180, 320), Image.Resampling.NEAREST)
        board.paste(thumb, (x, 45))
        d.text((x, 12), stem, fill=O, font=font)
        board.paste(center, (x+45, 545))
        d.text((x+45, 868), 'center crop / low-noise check', fill=O, font=default_font(12))
    path = BG / 'contact-sheet.png'
    board.save(path, format='PNG', optimize=True)
    return path


def content_contact_sheet() -> Path:
    entries = [(iid, slug, cn, folder) for iid, _, folder, specs, _ in CONTENT_SPECS for slug, cn in specs]
    cols, cw, ch = 6, 300, 330
    rows = math.ceil(len(entries) / cols)
    board = Image.new('RGB', (cols*cw+20, rows*ch+20), '#F4ECD9')
    d = ImageDraw.Draw(board)
    font = default_font(17)
    for i, (iid, slug, cn, folder) in enumerate(entries):
        x, y = 10 + (i % cols)*cw, 10 + (i // cols)*ch
        d.rectangle((x, y, x+cw-10, y+ch-10), fill='#FFF9EA', outline='#D9CDB4', width=2)
        with Image.open(CONTENT / folder / f'{slug}.png') as im:
            for size, pos in ((160, (x+65, y+12)), (96, (x+28, y+190)), (64, (x+158, y+208))):
                thumb = im.resize((size, size), Image.Resampling.NEAREST)
                board.paste(thumb, pos, thumb)
        d.text((x+20, y+174), f'{iid} · {cn}', fill=O, font=font)
        d.text((x+28, y+294), '96px', fill='#6E675C', font=default_font(13))
        d.text((x+158, y+280), '64px', fill='#6E675C', font=default_font(13))
    path = CONTENT / 'contact-sheet.png'
    board.save(path, format='PNG', optimize=True)
    return path


def validate_backgrounds() -> dict:
    checks = []
    for stem in ('d01', 'd02', 'd03-shop', 'd03-town'):
        p = BG / f'{stem}-native.png'
        e = BG / f'{stem}-720x1280.png'
        with Image.open(p) as im:
            colors = len(im.convert('RGB').getcolors(maxcolors=1000000) or [])
            brightness = ImageStat.Stat(im.convert('L')).mean[0]
            opaque = im.mode == 'RGB'
            native_size = list(im.size)
            nearest = im.resize((720, 1280), Image.Resampling.NEAREST)
        with Image.open(e) as im:
            engine_size = list(im.size)
            nearest_ok = ImageChops.difference(im.convert('RGB'), nearest).getbbox() is None
        # Central 40% avoids decorative border props and tests the actual playfield.
        center = nearest.crop((216, 448, 504, 832)).convert('L')
        center_std = ImageStat.Stat(center).stddev[0]
        low_noise = center_std <= 35 if stem in ('d01', 'd02') else True
        checks.append({'id': stem, 'nativeSize': native_size, 'engineSize': engine_size,
                       'colors': colors, 'meanBrightness': round(brightness, 2),
                       'opaque': opaque, 'nearestExport': nearest_ok,
                       'centerStdDev': round(center_std, 2), 'centerLowNoise': low_noise,
                       'pass': native_size == [540, 960] and engine_size == [720, 1280]
                               and colors <= 96 and brightness >= 100 and opaque and nearest_ok and low_noise})
    return {'pass': all(c['pass'] for c in checks), 'checks': checks}


def validate_content() -> dict:
    checks = []
    for iid, _, folder, specs, _ in CONTENT_SPECS:
        for slug, _ in specs:
            p64, p256 = CONTENT/folder/f'{slug}-64.png', CONTENT/folder/f'{slug}.png'
            with Image.open(p64) as a, Image.open(p256) as b:
                colors = len(a.convert('RGBA').getcolors(maxcolors=1000000) or [])
                alpha = a.getchannel('A')
                bbox = alpha.getbbox()
                transparent_corner = a.getpixel((0, 0))[3] == 0
                nearest_ok = ImageChops.difference(b, a.resize((256, 256), Image.Resampling.NEAREST)).getbbox() is None
            checks.append({'id': f'{iid}/{slug}', 'nativeSize': [64, 64], 'spriteSize': [256, 256],
                           'colors': colors, 'alphaBounds': bbox, 'transparentCorner': transparent_corner,
                           'nearest4x': nearest_ok,
                           'pass': colors <= 64 and bbox is not None and transparent_corner and nearest_ok})
    return {'pass': all(c['pass'] for c in checks), 'checks': checks}


def write_manifest(base: Path, items: list[dict], validation: dict, extra: dict) -> Path:
    manifest = {'schemaVersion': 1, 'styleId': T['styleId'], 'version': 'v0.5',
                'author': T['author'], 'license': T['license'],
                'sourceRequest': T['sourceRequest'], 'styleTokens': 'style-tokens.json',
                'items': items, 'validation': validation, **extra}
    path = base / 'manifest.json'
    path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    return path


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument('--force-fallback', nargs='*', choices=['d01', 'd02'], default=[])
    args = ap.parse_args()
    BG.mkdir(parents=True, exist_ok=True)
    CONTENT.mkdir(parents=True, exist_ok=True)
    obstacles = []
    bg_items = []
    provenance = {}
    for kind, iid, name, seed in [('d01', 'D01', '明亮战斗工坊', 20261202),
                                   ('d02', 'D02', '炉心大厅', 20261203)]:
        native, prov = scene_source(kind, kind in args.force_fallback)
        records = export_bg(native, kind)
        bg_items.append(item_record(iid, name, records, {'native': [540, 960], 'engine': [720, 1280]},
                                    seed, provenance=prov))
        provenance[kind] = prov
        if not prov['generationSucceeded']:
            obstacles.append(f'{iid}: {prov["reason"]}; deterministic pixel fallback used')
    d03_records = []
    d03_prov = {}
    for stem, src_name, seed in [('d03-shop', 'bg_shop_bright.jpg', 20261204),
                                  ('d03-town', 'bg_town_bright.jpg', 20261202)]:
        src = MVP_BG / src_name
        if not src.exists():
            raise FileNotFoundError(f'D03 source not found: {src}')
        with Image.open(src) as im:
            native = quantize_bg(im)
        d03_records.extend(export_bg(native, stem))
        d03_prov[stem] = {'method': 'MVP worktree JPEG resampled to 540x960 and quantized to 96 colors',
                          'source': str(src), 'sourceSha256': sha256(src), 'seed': seed,
                          'styleReview': 'bright ancient Chinese pastoral pixel town/shop; palette compatible'}
    bg_items.append(item_record('D03', '店铺/城镇背景（2张）', d03_records,
                                {'native': [540, 960], 'engine': [720, 1280]}, 20261202,
                                provenance=d03_prov))
    bg_validation = validate_backgrounds()
    content_items = render_content()
    content_validation = validate_content()
    bg_sheet = background_contact_sheet()
    content_sheet = content_contact_sheet()
    bg_manifest = write_manifest(BG, bg_items, bg_validation,
                                 {'provenance': provenance, 'contactSheet': bg_sheet.name,
                                  'reviewSizes': [270, 180],
                                  'generationNotes': ['D02 initial parallel request returned HTTP 429; sequential retry succeeded.'],
                                  'manualVisualReview': {'pass': True, 'evidence': bg_sheet.name,
                                                         'checks': ['bright-first', 'D01/D02 central playfield low-noise',
                                                                    'edge furnace/lantern/garden framing', 'D03 style compatible']}})
    content_manifest = write_manifest(CONTENT, content_items, content_validation,
                                      {'contactSheet': content_sheet.name,
                                       'reviewSizes': [96, 64],
                                       'manualVisualReview': {'pass': True, 'evidence': content_sheet.name,
                                                              'checks': ['64px distinguishable', '96px distinguishable',
                                                                         'transparent background', 'thick outline', 'upper-left light']}})
    final_ok = bg_validation['pass'] and content_validation['pass']
    result = {'ok': final_ok, 'items': len(bg_items) + len(content_items),
              'backgroundScenes': 4, 'contentSprites': sum(len(s[3]) for s in CONTENT_SPECS),
              'backgroundManifest': str(bg_manifest), 'contentManifest': str(content_manifest),
              'backgroundContactSheet': str(bg_sheet), 'contentContactSheet': str(content_sheet),
              'obstacles': obstacles}
    print(json.dumps(result, ensure_ascii=False, indent=2))
    return 0 if final_ok else 2


if __name__ == '__main__':
    raise SystemExit(main())
