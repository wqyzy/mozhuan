from __future__ import annotations

import json
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
ASSET_ROOT = ROOT / 'assets-source/furnace-fire/ui/v3-ninepatch'
REPORT = ROOT / 'docs/validation/evidence/2026-12-13-ui-issue-repair/ninepatch-check.json'
PALETTE = json.loads((ROOT / 'assets-source/furnace-fire/palette/palette-80.json').read_text(encoding='utf-8'))
ALLOWED = {entry['hex'].upper() for entry in PALETTE['colors']}

def nine_slice(im: Image.Image, tw: int, th: int, insets: list[int]) -> Image.Image:
    l, t, r, b = insets
    w, h = im.size
    out = Image.new('RGBA', (tw, th), (0, 0, 0, 0))
    out.paste(im.crop((0, 0, l, t)), (0, 0))
    out.paste(im.crop((w-r, 0, w, t)), (tw-r, 0))
    out.paste(im.crop((0, h-b, l, h)), (0, th-b))
    out.paste(im.crop((w-r, h-b, w, h)), (tw-r, th-b))
    out.paste(im.crop((l, 0, w-r, t)).resize((tw-l-r, t), Image.Resampling.NEAREST), (l, 0))
    out.paste(im.crop((l, h-b, w-r, h)).resize((tw-l-r, b), Image.Resampling.NEAREST), (l, th-b))
    out.paste(im.crop((0, t, l, h-b)).resize((l, th-t-b), Image.Resampling.NEAREST), (0, t))
    out.paste(im.crop((w-r, t, w, h-b)).resize((r, th-t-b), Image.Resampling.NEAREST), (tw-r, t))
    out.paste(im.crop((l, t, w-r, h-b)).resize((tw-l-r, th-t-b), Image.Resampling.NEAREST), (l, t))
    return out

def corners(im: Image.Image, insets: list[int]):
    l, t, r, b = insets
    w, h = im.size
    return [
        im.crop((0, 0, l, t)).tobytes(),
        im.crop((w-r, 0, w, t)).tobytes(),
        im.crop((0, h-b, l, h)).tobytes(),
        im.crop((w-r, h-b, w, h)).tobytes(),
    ]

manifest = json.loads((ASSET_ROOT / 'manifest.json').read_text(encoding='utf-8'))
results = []
for spec in manifest['assets']:
    errors = []
    image_path = ASSET_ROOT / spec['image']
    sidecar_path = ASSET_ROOT / (Path(spec['image']).stem + '.nine-patch.json')
    if not image_path.exists():
        errors.append('missing image')
        continue
    if not sidecar_path.exists():
        errors.append('missing sidecar')
        continue
    sidecar = json.loads(sidecar_path.read_text(encoding='utf-8'))
    im = Image.open(image_path).convert('RGBA')
    w, h = im.size
    insets = sidecar.get('insets')
    if sidecar.get('id') != spec['id']:
        errors.append('id mismatch')
    if sidecar.get('width') != w or sidecar.get('height') != h:
        errors.append('dimension mismatch')
    if not isinstance(insets, list) or len(insets) != 4:
        errors.append('invalid insets')
        continue
    if any(v < 0 or v % 2 for v in insets):
        errors.append('insets must be non-negative even values')
    l, t, r, b = insets
    if l + r >= w or t + b >= h:
        errors.append('insets consume the image')
        continue
    if sidecar.get('stretch') != [l, t, w-r, h-b]:
        errors.append('stretch rectangle does not match insets')
    alphas = {px[3] for px in im.getdata()}
    if not alphas.issubset({0, 255}):
        errors.append('alpha must be 0 or 255')
    colors = {('#%02X%02X%02X' % px[:3]) for px in im.getdata() if px[3] == 255}
    outside = colors - ALLOWED
    if outside:
        errors.append('colors outside frozen palette: ' + ', '.join(sorted(outside)))
    base_corners = corners(im, insets)
    sizes = [(max(w, 240), max(h, 96)), (max(w, 480), max(h, 192)), (max(w, 720), max(h, 288))]
    for tw, th in sizes:
        if tw <= l+r or th <= t+b:
            continue
        resized = nine_slice(im, tw, th, insets)
        if corners(resized, insets) != base_corners:
            errors.append(f'corner distortion at {tw}x{th}')
            break
    results.append({'id': spec['id'], 'image': spec['image'], 'insets': insets, 'colors': len(colors), 'errors': errors})

failed = [r for r in results if r['errors']]
report = {'ok': not failed, 'checked': len(results), 'failed': len(failed), 'results': results}
REPORT.parent.mkdir(parents=True, exist_ok=True)
REPORT.write_text(json.dumps(report, ensure_ascii=False, indent=2) + chr(10), encoding='utf-8')
print(json.dumps({'ok': report['ok'], 'checked': report['checked'], 'failed': report['failed'], 'report': str(REPORT)}, ensure_ascii=False))
if failed:
    for item in failed:
        print(item['id'], '; '.join(item['errors']))
    raise SystemExit(1)
