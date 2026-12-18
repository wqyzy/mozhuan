from __future__ import annotations

import hashlib
import json
import uuid
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
FORMAL = ROOT / 'game/assets/v05/formal'
MANIFEST = ROOT / 'game/assets/v05/asset-manifest.json'
DIRS = [FORMAL / 'b07-wares-tools', FORMAL / 'b08-scene-wares', FORMAL / 'b09-scene-wares', FORMAL / 'wares']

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
            'userData': {'wrapModeS': 'clamp', 'wrapModeT': 'clamp', 'minfilter': 'nearest', 'magfilter': 'nearest', 'mipfilter': 'none', 'anisotropy': 0, 'isUuid': True, 'imageUuidOrDatabaseUri': uid, 'visible': False},
            'ver': '1.0.22', 'imported': True, 'files': ['.json'], 'subMetas': {},
        }},
        'userData': {'type': 'texture', 'fixAlphaTransparencyArtifacts': False, 'hasAlpha': True, 'redirect': uid + '@6c48a'},
    })

sources = []
for directory in DIRS:
    sources.extend(directory.glob('*-128.png'))
sources.append(FORMAL / 'wares/scene-order-tea-lift.png')
manifest = json.loads(MANIFEST.read_text(encoding='utf-8'))
existing = {item['path']: item for item in manifest['files']}
count = 0
for src in sources:
    if not src.exists():
        continue
    stem = src.stem[:-4] if src.stem.endswith('-128') else src.stem
    dst = src.with_name(stem + '-48.png')
    Image.open(src).convert('RGBA').resize((48, 48), Image.Resampling.NEAREST).save(dst, optimize=True)
    image_meta(dst)
    rel = dst.relative_to(ROOT / 'game/assets/v05').as_posix()
    digest = hashlib.sha256(dst.read_bytes()).hexdigest()
    item = existing.get(rel)
    if item is None:
        item = {'path': rel}
        manifest['files'].append(item)
    item.update({'bytes': dst.stat().st_size, 'sha256': digest, 'sourceSha256': digest, 'transform': 'nearest-48-production'})
    count += 1
manifest['fileCount'] = len(manifest['files'])
manifest['totalBytes'] = sum(item['bytes'] for item in manifest['files'])
write_json(MANIFEST, manifest)
print(f'generated {count} medium ware assets')
