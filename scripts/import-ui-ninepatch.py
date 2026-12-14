from __future__ import annotations

import hashlib
import json
import shutil
import uuid
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / 'assets-source/furnace-fire/ui/v3-ninepatch'
DST = ROOT / 'game/assets/v05/ui/v3'
TS_PATH = ROOT / 'game/assets/scripts/data/ui-ninepatch-manifest.ts'
MANIFEST_PATH = ROOT / 'game/assets/v05/asset-manifest.json'

def stable_uuid(relative_path: str) -> str:
    return str(uuid.uuid5(uuid.NAMESPACE_URL, 'furnace-fire:' + relative_path))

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
        'userData': {
            'type': 'texture', 'fixAlphaTransparencyArtifacts': False,
            'hasAlpha': True, 'redirect': uid + '@6c48a',
        },
    })

def json_meta(path: Path) -> None:
    rel = path.relative_to(ROOT).as_posix()
    write_json(path.with_suffix(path.suffix + '.meta'), {
        'ver': '2.0.1', 'importer': 'json', 'imported': True,
        'uuid': stable_uuid(rel), 'files': ['.json'], 'subMetas': {}, 'userData': {},
    })

def ts_meta(path: Path) -> None:
    rel = path.relative_to(ROOT).as_posix()
    write_json(path.with_suffix(path.suffix + '.meta'), {
        'ver': '4.0.24', 'importer': 'typescript', 'imported': True,
        'uuid': stable_uuid(rel), 'files': [], 'subMetas': {}, 'userData': {},
    })

DST.mkdir(parents=True, exist_ok=True)
write_json(DST.with_suffix(DST.suffix + '.meta'), {
    'ver': '1.2.0', 'importer': 'directory', 'imported': True,
    'uuid': stable_uuid(DST.relative_to(ROOT).as_posix()), 'files': [],
    'subMetas': {}, 'userData': {},
})

source_manifest = json.loads((SRC / 'manifest.json').read_text(encoding='utf-8'))
path_lines = ['/** Generated from assets-source/furnace-fire/ui/v3-ninepatch/manifest.json. */', 'export const UI_NINEPATCH_RESOURCE_PATHS = Object.freeze({']
for spec in source_manifest['assets']:
    for suffix in ('.png', '.nine-patch.json'):
        src = SRC / (Path(spec['image']).stem + suffix)
        dst = DST / src.name
        shutil.copyfile(src, dst)
        if suffix == '.png':
            image_meta(dst)
        else:
            json_meta(dst)
    path_lines.append(f'  "{spec["id"]}": "v0.5/ui/v3/{Path(spec["image"]).stem}",')
path_lines.extend(['} as const);', '', 'export const UI_NINEPATCH_IDS = Object.freeze(Object.keys(UI_NINEPATCH_RESOURCE_PATHS));', ''])
TS_PATH.write_text(chr(10).join(path_lines), encoding='utf-8')
ts_meta(TS_PATH)

manifest = json.loads(MANIFEST_PATH.read_text(encoding='utf-8'))
existing = {item['path'] for item in manifest['files']}
for spec in source_manifest['assets']:
    for suffix in ('.png', '.nine-patch.json'):
        name = Path(spec['image']).stem + suffix
        rel = 'ui/v3/' + name
        if rel in existing:
            continue
        file = DST / name
        digest = hashlib.sha256(file.read_bytes()).hexdigest()
        manifest['files'].append({'path': rel, 'bytes': file.stat().st_size, 'sha256': digest, 'sourceSha256': digest})
manifest['fileCount'] = len(manifest['files'])
manifest['totalBytes'] = sum(item['bytes'] for item in manifest['files'])
write_json(MANIFEST_PATH, manifest)
print(f'imported {len(source_manifest["assets"])} nine-patch assets to {DST}')
