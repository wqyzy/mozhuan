from __future__ import annotations

import hashlib
import json
import shutil
from collections import deque
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
FORMAL = ROOT / 'game/assets/v05/formal'
PROCESSED = ROOT / 'assets-source/furnace-fire/assets/asset-batch-20261209/processed'
BACKUP = ROOT / '_temp/ui-whiteboard-backup-20261213'
EVIDENCE = ROOT / 'docs/validation/evidence/2026-12-13-ui-issue-repair'
PAPER_SHADE = (226, 210, 174, 255)

GROUPS = [
    ('b08-scene-wares', 'b08', 'carousel-lamp-rack', 'recolor'),
    ('b08-scene-wares', 'b08', 'carry-lantern-ring', 'remove'),
    ('b08-scene-wares', 'b08', 'qing-striker', 'remove'),
    ('b08-scene-wares', 'b08', 'sickle', 'remove'),
    ('b08-scene-wares', 'b08', 'buddhist-lamp-stand', 'remove'),
    ('b07-wares-tools', 'b07', 'ware-xiaotongzhong', 'remove'),
    ('b07-wares-tools', 'b07', 'core-furnace', 'remove'),
    ('b12-combat', 'b12', 'core-furnace', 'remove'),
    ('b07-wares-tools', 'b07', 'tool-fenguangchui', 'remove'),
    ('b09-scene-wares', 'b09', 'cable-ring', 'remove'),
    ('b09-scene-wares', 'b09', 'hairpin-ring', 'remove'),
]

def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()

def near_white(px) -> bool:
    r, g, b, a = px
    if a <= 0:
        return False
    if r >= 220 and g >= 220 and b >= 210:
        return True
    return min(r, g, b) >= 190 and max(r, g, b) - min(r, g, b) <= 28

def clean_large_white_components(im: Image.Image, action: str) -> tuple[Image.Image, int]:
    rgba = im.convert('RGBA')
    w, h = rgba.size
    px = rgba.load()
    opaque = sum(1 for y in range(h) for x in range(w) if px[x, y][3] > 0)
    threshold = max(12, int(opaque * 0.10)) if action == "recolor" else max(4, int(opaque * 0.005))
    visited = bytearray(w * h)
    changed = 0
    for y in range(h):
        for x in range(w):
            idx = y * w + x
            if visited[idx] or not near_white(px[x, y]):
                continue
            queue = deque([(x, y)])
            visited[idx] = 1
            component = []
            while queue:
                cx, cy = queue.popleft()
                component.append((cx, cy))
                for nx, ny in ((cx-1, cy), (cx+1, cy), (cx, cy-1), (cx, cy+1)):
                    if 0 <= nx < w and 0 <= ny < h:
                        nidx = ny * w + nx
                        if not visited[nidx] and near_white(px[nx, ny]):
                            visited[nidx] = 1
                            queue.append((nx, ny))
            if len(component) < threshold:
                continue
            for cx, cy in component:
                px[cx, cy] = PAPER_SHADE if action == 'recolor' else (0, 0, 0, 0)
                changed += 1
    if action == "remove":
        bbox = rgba.getbbox()
        if bbox:
            left, top, right, bottom = bbox
            span = max(2, int((right - left) * 0.18))
            for x in list(range(left, min(right, left + span))) + list(range(max(left, right - span), right)):
                opaque_column = sum(1 for y in range(top, bottom) if px[x, y][3] > 0)
                if opaque_column / max(1, bottom - top) > 0.65:
                    for y in range(top, bottom):
                        if px[x, y][3] > 0:
                            px[x, y] = (0, 0, 0, 0)
                            changed += 1
    return rgba, changed

def update_json(path: Path, game_path: Path, source_path: Path) -> None:
    data = json.loads(path.read_text(encoding='utf-8'))
    for item in data.get('files', []):
        candidate = item.get('game') or item.get('path')
        if not candidate:
            continue
        normalized = candidate.replace(chr(92), '/')
        if normalized.endswith(game_path.relative_to(ROOT).as_posix()) or normalized.endswith(source_path.relative_to(ROOT).as_posix()):
            item['bytes'] = game_path.stat().st_size
            if 'sha256' in item:
                item['sha256'] = sha256(game_path)
            if 'sourceSha256' in item:
                item['sourceSha256'] = sha256(source_path)
    if 'fileCount' in data:
        data['fileCount'] = len(data.get('files', []))
    if 'totalBytes' in data:
        data['totalBytes'] = sum(item.get('bytes', 0) for item in data.get('files', []))
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + chr(10), encoding='utf-8')

def main() -> None:
    BACKUP.mkdir(parents=True, exist_ok=True)
    EVIDENCE.mkdir(parents=True, exist_ok=True)
    before = []
    after = []
    report = []
    for formal_dir, batch, name, action in GROUPS:
        source_128 = FORMAL / formal_dir / (name + '-128.png')
        if not source_128.exists():
            raise SystemExit(f'missing {source_128}')
        backup = BACKUP / formal_dir / source_128.name
        backup.parent.mkdir(parents=True, exist_ok=True)
        if not backup.exists():
            shutil.copyfile(source_128, backup)
        original = Image.open(backup).convert('RGBA')
        cleaned, changed = clean_large_white_components(original, action)
        targets = []
        for size in (128, 64, 32):
            game_path = FORMAL / formal_dir / f'{name}-{size}.png'
            source_path = PROCESSED / batch / f'{name}-{size}.png'
            output = cleaned if size == 128 else cleaned.resize((size, size), Image.Resampling.NEAREST)
            output.save(game_path, optimize=True)
            output.save(source_path, optimize=True)
            update_json(PROCESSED / batch / 'manifest.json', game_path, source_path)
            update_json(ROOT / 'game/assets/v05/asset-manifest.json', game_path, source_path)
            targets.append((game_path, source_path))
        before.append((formal_dir + '/' + name, original))
        after.append((formal_dir + '/' + name, cleaned))
        report.append({'asset': name, 'directory': formal_dir, 'action': action, 'changedPixels': changed, 'files': [str(p) for p, _ in targets]})
    font = ImageFont.truetype('C:/Windows/Fonts/NotoSansSC-VF.ttf', 16)
    for label, rows in (('before', before), ('after', after)):
        sheet = Image.new('RGB', (1200, 420), '#0D1F24')
        draw = ImageDraw.Draw(sheet)
        for idx, (name, im) in enumerate(rows):
            col, row = idx % 6, idx // 6
            preview = im.resize((128, 128), Image.Resampling.NEAREST)
            x, y = col * 200 + 36, row * 210 + 20
            sheet.paste(preview, (x, y), preview)
            draw.text((col * 200 + 10, y + 140), name.split('/')[-1], fill='#F3E6C8', font=font)
        sheet.save(EVIDENCE / f'whiteboard-{label}.png')
    (EVIDENCE / 'whiteboard-cleanup.json').write_text(json.dumps({'ok': True, 'assets': report}, ensure_ascii=False, indent=2) + chr(10), encoding='utf-8')
    print(json.dumps({'ok': True, 'assets': len(report), 'evidence': str(EVIDENCE)}, ensure_ascii=False))

if __name__ == '__main__':
    main()
