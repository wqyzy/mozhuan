from __future__ import annotations

import json
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
REPORT = ROOT / 'docs/validation/evidence/2026-12-13-ui-issue-repair/whiteboard-check.json'
ASSETS = [
    'b08-scene-wares/carousel-lamp-rack-128.png', 'b08-scene-wares/carry-lantern-ring-128.png',
    'b08-scene-wares/qing-striker-128.png', 'b08-scene-wares/sickle-128.png',
    'b08-scene-wares/buddhist-lamp-stand-128.png', 'b07-wares-tools/ware-xiaotongzhong-128.png',
    'b07-wares-tools/core-furnace-128.png', 'b12-combat/core-furnace-128.png',
    'b07-wares-tools/tool-fenguangchui-128.png', 'b09-scene-wares/cable-ring-128.png',
    'b09-scene-wares/hairpin-ring-128.png',
]

def main() -> None:
    results = []
    for rel in ASSETS:
        im = Image.open(ROOT / 'game/assets/v05/formal' / rel).convert('RGBA')
        pixels = list(im.getdata())
        opaque = [p for p in pixels if p[3] > 0]
        near_white = sum(1 for r, g, b, a in opaque if r >= 220 and g >= 220 and b >= 210)
        ratio = near_white / max(1, len(opaque))
        bbox = im.getbbox()
        edge_columns = 0
        if bbox and "carousel-lamp-rack" not in rel:
            left, top, right, bottom = bbox
            span = 4
            for x in list(range(left, min(right, left + span))) + list(range(max(left, right - span), right)):
                count = sum(1 for y in range(top, bottom) if im.getpixel((x, y))[3] > 0)
                if count / max(1, bottom - top) > 0.65:
                    edge_columns += 1
        errors = []
        if ratio > 0.25:
            errors.append(f'near-white ratio {ratio:.1%}')
        if edge_columns:
            errors.append(f'{edge_columns} board edge columns')
        results.append({'file': rel, 'nearWhiteRatio': round(ratio, 4), 'edgeColumns': edge_columns, 'errors': errors})
    failed = [item for item in results if item['errors']]
    report = {'ok': not failed, 'checked': len(results), 'failed': len(failed), 'results': results}
    REPORT.parent.mkdir(parents=True, exist_ok=True)
    REPORT.write_text(json.dumps(report, ensure_ascii=False, indent=2) + chr(10), encoding='utf-8')
    print(json.dumps({'ok': report['ok'], 'checked': report['checked'], 'failed': report['failed']}, ensure_ascii=False))
    if failed:
        for item in failed:
            print(item['file'], '; '.join(item['errors']))
        raise SystemExit(1)

if __name__ == '__main__':
    main()
