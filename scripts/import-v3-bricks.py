from __future__ import annotations

import hashlib
import json
import uuid
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / 'assets-source/sn-sprites/bricks'
DST = ROOT / 'game/assets/v05/formal/b12-combat'
MANIFEST = ROOT / 'game/assets/v05/asset-manifest.json'
MAP = {
    '料砖': 'normal',
    '夹灰器坯': 'heavy',
    '火眼器坯': 'eye',
    '回弹砖': 'rebound',
    '护盾砖': 'shield',
    '官模砖': 'rule',
}

def stable_uuid(rel: str) -> str:
    return str(uuid.uuid5(uuid.NAMESPACE_URL, 'furnace-fire:' + rel))

def write_json(path: Path, value) -> None:
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2) + chr(10), encoding='utf-8')

def image_meta(path: Path) -> None:
    rel = path.relative_to(ROOT).as_posix()
    uid = stable_uuid(rel)
    write_json(path.with_suffix(path.suffix + '.meta'), {
        'ver': '1.0.27', 'importer': 'image', 'imported': True, 'uuid': uid,
        'files': ['.json', '.png'],
        'subMetas': {'6c48a': {
            'importer': 'texture', 'uuid': uid + '@6c48a', 'displayName': path.stem,
            'id': '6c48a', 'name': 'texture',
            'userData': {
                'wrapModeS': 'clamp', 'wrapModeT': 'clamp', 'minfilter': 'nearest',
                'magfilter': 'nearest', 'mipfilter': 'none', 'anisotropy': 0,
                'isUuid': True, 'imageUuidOrDatabaseUri': uid, 'visible': False,
            },
            'ver': '1.0.22', 'imported': True, 'files': ['.json'], 'subMetas': {},
        }},
        'userData': {'type': 'texture', 'fixAlphaTransparencyArtifacts': False, 'hasAlpha': True, 'redirect': uid + '@6c48a'},
    })

manifest = json.loads(MANIFEST.read_text(encoding='utf-8'))
existing = {item['path']: item for item in manifest['files']}
for source_name, key in MAP.items():
    src = SRC / f'{source_name}-16x11.png'
    dst = DST / f'brick-v3-{key}-16.png'
    dst.write_bytes(src.read_bytes())
    image_meta(dst)
    rel = dst.relative_to(ROOT / 'game/assets/v05').as_posix()
    digest = hashlib.sha256(dst.read_bytes()).hexdigest()
    item = existing.get(rel)
    if item is None:
        item = {'path': rel}
        manifest['files'].append(item)
    item.update({'bytes': dst.stat().st_size, 'sha256': digest, 'sourceSha256': digest, 'transform': 'sensenova-16x11-fixed-palette'})
manifest['fileCount'] = len(manifest['files'])
manifest['totalBytes'] = sum(item['bytes'] for item in manifest['files'])
write_json(MANIFEST, manifest)
print(f'imported {len(MAP)} bricks')
