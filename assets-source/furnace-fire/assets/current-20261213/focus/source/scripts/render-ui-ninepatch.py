from __future__ import annotations

import json
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'assets-source/furnace-fire/ui/v3-ninepatch'
PREVIEW = ROOT / 'docs/design/previews/2026-12-13-ui-ninepatch'
OUT.mkdir(parents=True, exist_ok=True)
PREVIEW.mkdir(parents=True, exist_ok=True)

C = {
    'paper': '#F3E6C8', 'paperShade': '#E2D2AE', 'paperDeep': '#C9B48A',
    'wood': '#8A6244', 'woodDark': '#5C3F2A', 'woodDeepest': '#3A281C',
    'ink': '#383846', 'inkSoft': '#5E5A58', 'inkOnDark': '#FFF7E8',
    'ember': '#D97836', 'emberLight': '#F2A33A', 'emberGlow': '#FFE2A3',
    'emberDark': '#A8522A', 'cinnabar': '#C46B4E', 'jade': '#4E8E8D',
    'jadeLight': '#5AB6B3', 'moss': '#76B46D', 'locked': '#9A9488',
    'lockedBg': '#C4BFAE', 'shadow': '#2A2018',
}

SPECS = []

def add_spec(asset_id: str, filename: str, width: int, height: int, insets: tuple[int, int, int, int], group: str, state: str = 'normal'):
    SPECS.append({
        'id': asset_id, 'image': filename, 'width': width, 'height': height,
        'insets': list(insets), 'group': group, 'state': state,
    })

def notch_polygon(w: int, h: int, cut: int = 4, inner: int = 2, offset_y: int = 0):
    return [
        (cut, 0), (w - cut, 0), (w - cut, inner), (w - inner, inner),
        (w - inner, cut), (w, cut), (w, h - cut), (w - inner, h - cut),
        (w - inner, h - inner), (w - cut, h - inner), (w - cut, h),
        (cut, h), (cut, h - inner), (inner, h - inner), (inner, h - cut),
        (0, h - cut), (0, cut), (inner, cut), (inner, inner), (cut, inner),
    ]

def shifted(points, dy):
    return [(x, y + dy) for x, y in points]

def rect(draw, box, fill):
    draw.rectangle(tuple(int(v) for v in box), fill=fill)

def button(kind: str, state: str) -> Image.Image:
    w, h = 320, 112
    im = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    body = notch_polygon(w, h)
    pressed = state == 'pressed'
    disabled = state == 'disabled'
    dy = 4 if pressed else 0
    if kind == 'primary':
        fill = C['emberDark'] if pressed else C['ember']
        top = C['ember'] if pressed else C['emberLight']
        bottom = C['woodDark'] if pressed else C['emberDark']
        frame = C['woodDeepest']
        nail = C['emberGlow']
    elif kind == 'secondary':
        fill = C['paperDeep'] if pressed else C['paper']
        top = C['paperShade'] if pressed else C['inkOnDark']
        bottom = C['wood'] if pressed else C['paperDeep']
        frame = C['woodDeepest']
        nail = C['paperDeep']
    elif kind == 'ghost':
        fill = None
        top = None
        bottom = None
        frame = C['woodDark']
        nail = C['woodDark']
    else:
        fill = C['lockedBg']
        top = None
        bottom = None
        frame = C['locked']
        nail = C['locked']
    if not pressed and not disabled and kind != 'ghost':
        d.polygon(shifted(body, 4), fill=C['shadow'])
    if fill:
        d.polygon(shifted(body, dy), fill=fill)
    # Outer frame and inner keyline.
    d.line(shifted(body + [body[0]], dy), fill=frame, width=4, joint='curve')
    if kind in ('primary', 'secondary'):
        d.line(shifted(body + [body[0]], dy), fill=C['woodDeepest'], width=2, joint='curve')
    if top:
        rect(d, (20, 10 + dy, w - 20, 12 + dy), top)
    if bottom:
        rect(d, (20, h - 16 + dy, w - 20, h - 12 + dy), bottom)
    if kind in ('primary', 'secondary') and not disabled:
        for x in (8, w - 12):
            rect(d, (x, 48 + dy, x + 4, 52 + dy), nail)
            rect(d, (x, 48 + dy, x + 2, 50 + dy), C['inkOnDark'])
    return im

def panel(kind: str) -> Image.Image:
    w, h = {'dialog': (320, 240), 'card': (320, 160), 'hud': (320, 96)}[kind]
    im = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    body = notch_polygon(w, h)
    d.polygon(shifted(body, 6), fill=C['shadow'])
    d.polygon(body, fill=C['paper'])
    frame = 8 if kind == 'dialog' else 4
    d.line(body + [body[0]], fill=C['woodDeepest'], width=2, joint='curve')
    d.line([(x + (2 if x < w/2 else -2), y + (2 if y < h/2 else -2)) for x, y in body + [body[0]]], fill=C['wood'], width=frame, joint='curve')
    d.line([(x + (frame if x < w/2 else -frame), y + (frame if y < h/2 else -frame)) for x, y in body + [body[0]]], fill=C['woodDark'], width=2, joint='curve')
    if kind == 'dialog':
        for x in (12, w - 16):
            for y in (12, h - 16):
                rect(d, (x, y, x + 4, y + 4), C['paperDeep'])
    return im

def ticket(state: str) -> Image.Image:
    w, h = 320, 128
    im = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    body = notch_polygon(w, h)
    fill = C['lockedBg'] if state == 'locked' else C['paperShade'] if state == 'selected' else C['paper']
    frame = C['locked'] if state == 'locked' else C['emberGlow'] if state == 'selected' else C['woodDeepest']
    d.polygon(shifted(body, 4), fill=C['shadow'])
    d.polygon(body, fill=fill)
    d.line(body + [body[0]], fill=frame, width=4 if state == 'selected' else 2, joint='curve')
    # Fixed tear zone on the left; dashed line never enters the stretch middle.
    for y in range(18, h - 18, 12):
        d.line((20, y, 20, y + 6), fill=C['woodDark'], width=2)
    d.ellipse((4, h//2 - 6, 16, h//2 + 6), fill=(0,0,0,0))
    d.ellipse((w - 16, h//2 - 6, w - 4, h//2 + 6), fill=(0,0,0,0))
    return im

def plaque() -> Image.Image:
    w, h = 320, 80
    im = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    body = notch_polygon(w, h)
    d.polygon(shifted(body, 4), fill=C['shadow'])
    d.polygon(body, fill=C['woodDark'])
    d.line(body + [body[0]], fill=C['woodDeepest'], width=4, joint='curve')
    d.line([(x + (3 if x < w/2 else -3), y + (3 if y < h/2 else -3)) for x, y in body + [body[0]]], fill=C['wood'], width=2, joint='curve')
    for x in (8, w - 12):
        d.ellipse((x, 4, x + 4, 8), outline=C['emberGlow'], width=2)
    return im

def counter() -> Image.Image:
    w, h = 320, 132
    im = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    body = notch_polygon(w, h)
    d.polygon(shifted(body, 4), fill=C['shadow'])
    d.polygon(body, fill=C['wood'])
    d.line(body + [body[0]], fill=C['woodDeepest'], width=4, joint='curve')
    rect(d, (8, 8, w - 8, 12), C['paperDeep'])
    rect(d, (8, h - 16, w - 8, h - 10), C['woodDark'])
    return im

def progress() -> Image.Image:
    w, h = 160, 32
    im = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    body = notch_polygon(w, h, cut=4, inner=2)
    d.polygon(body, fill=C['paperDeep'])
    d.line(body + [body[0]], fill=C['woodDark'], width=4, joint='curve')
    return im

def nameplate() -> Image.Image:
    w, h = 256, 64
    im = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    body = notch_polygon(w, h)
    d.polygon(shifted(body, 4), fill=C['shadow'])
    d.polygon(body, fill=C['paperShade'])
    d.line(body + [body[0]], fill=C['woodDark'], width=4, joint='curve')
    return im

def save(asset_id, filename, image, insets, group, state='normal'):
    image.save(OUT / filename, optimize=True)
    add_spec(asset_id, filename, image.width, image.height, insets, group, state)
    l, t, r, b = insets
    sidecar = {
        'schemaVersion': 1, 'id': asset_id, 'state': state, 'group': group,
        'image': filename, 'width': image.width, 'height': image.height,
        'insets': [l, t, r, b],
        'stretch': [l, t, image.width - r, image.height - b],
        'content': [l, t, image.width - r, image.height - b],
        'padding': [0, 0, 0, 0], 'textureFilter': 'nearest', 'transparent': True,
    }
    (OUT / (Path(filename).stem + '.nine-patch.json')).write_text(json.dumps(sidecar, ensure_ascii=False, indent=2) + chr(10), encoding='utf-8')

BUTTON_INSETS = (16, 8, 16, 12)
PANEL_INSETS = (16, 16, 16, 22)
for kind in ('primary', 'secondary', 'ghost', 'disabled'):
    for state in ('normal', 'pressed', 'disabled'):
        suffix = '' if state == 'normal' else '.' + state
        save(f'v05.ui.v3.button.{kind}{suffix}', f'button-{kind}-{state}.png', button(kind, state), BUTTON_INSETS, 'button', state)
for kind in ('dialog', 'card', 'hud'):
    save(f'v05.ui.v3.panel.{kind}', f'panel-{kind}.png', panel(kind), PANEL_INSETS, 'panel')
for state in ('normal', 'selected', 'locked'):
    save(f'v05.ui.v3.ticket.{state}', f'ticket-{state}.png', ticket(state), (24, 16, 16, 22), 'ticket', state)
save('v05.ui.v3.plaque', 'plaque.png', plaque(), BUTTON_INSETS, 'plaque')
save('v05.ui.v3.counter', 'counter.png', counter(), BUTTON_INSETS, 'counter')
save('v05.ui.v3.progress', 'progress-track.png', progress(), (8, 4, 8, 8), 'progress')
save('v05.ui.v3.nameplate', 'nameplate.png', nameplate(), BUTTON_INSETS, 'nameplate')

(OUT / 'manifest.json').write_text(json.dumps({'schemaVersion': 1, 'assets': SPECS}, ensure_ascii=False, indent=2) + chr(10), encoding='utf-8')

# Component contact sheet at final 2x pixel scale.
font = ImageFont.truetype('C:/Windows/Fonts/NotoSansSC-VF.ttf', 18)
sheet = Image.new('RGB', (1200, 900), '#102428')
d = ImageDraw.Draw(sheet)
for idx, spec in enumerate(SPECS):
    col, row = idx % 4, idx // 4
    im = Image.open(OUT / spec['image']).convert('RGBA')
    im.thumbnail((260, 120), Image.Resampling.NEAREST)
    x, y = col * 300 + 20, row * 100 + 10
    sheet.paste(im, (x, y), im)
    d.text((x, y + 70), spec['id'].replace('v05.ui.v3.', ''), fill='#F3E6C8', font=font)
sheet.save(PREVIEW / 'component-sheet.png')
print(f'generated {len(SPECS)} nine-patch assets at {OUT}')
