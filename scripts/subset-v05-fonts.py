from __future__ import annotations

import hashlib
import json
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
MAIN_ROOT = ROOT.parent / "douyin-minigame-competition"
sys.path.insert(0, str(MAIN_ROOT / '_temp/fonttools'))
from fontTools import subset
from fontTools.ttLib import TTFont

SOURCE_FONTS = {
    'sans': MAIN_ROOT / '_temp/p0-assets/fonts/NotoSansCJKsc-Regular.otf',
    'serif': MAIN_ROOT / '_temp/p0-assets/fonts/NotoSerifCJKsc-Bold.otf',
}
TARGETS = {
    'p0': ROOT / 'game/assets/p0',
    'v05': ROOT / 'game/assets/v05',
}
NAMES = {
    'sans': 'NotoSansSC-Subset-Regular',
    'serif': 'NotoSerifSC-Subset-Bold',
}

def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()

def collect_chars() -> set[str]:
    chars = {chr(i) for i in range(32, 127)}
    for file in (ROOT / 'game/assets/scripts').rglob('*.ts'):
        chars.update(file.read_text(encoding='utf-8'))
    guide = ROOT / 'docs/design/game-guide-v0.5.md'
    if guide.exists():
        chars.update(guide.read_text(encoding='utf-8'))
    return chars

def update_manifest(manifest_path: Path, asset_root: Path, entries: list[dict]) -> None:
    manifest = json.loads(manifest_path.read_text(encoding='utf-8'))
    by_path = {item['path']: item for item in manifest['files']}
    for entry in entries:
        rel = entry['path']
        file = asset_root / rel
        data = file.read_bytes()
        item = by_path.get(rel)
        if item is None:
            item = {'id': file.stem, 'category': 'fonts', 'path': rel}
            manifest['files'].append(item)
        item['bytes'] = len(data)
        item['sha256'] = hashlib.sha256(data).hexdigest()
        item['source'] = entry['source']
        item['transform'] = entry['transform']
        item['glyphCount'] = entry['glyphCount']
        if 'sourceSha256' in item or asset_root.name == 'v05':
            item['sourceSha256'] = entry['sourceSha256']
    manifest['fileCount'] = len(manifest['files'])
    manifest['totalBytes'] = sum(item['bytes'] for item in manifest['files'])
    manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + chr(10), encoding='utf-8')

def main() -> None:
    chars = collect_chars()
    text = ''.join(sorted(chars))
    summary = []
    for target_name, asset_root in TARGETS.items():
        entries = []
        for kind, source in SOURCE_FONTS.items():
            if not source.exists():
                raise SystemExit(f'missing full source font: {source}')
            options = subset.Options()
            options.layout_features = ['*']
            options.name_IDs = ['*']
            options.name_legacy = True
            options.name_languages = ['*']
            font = subset.load_font(str(source), options)
            sub = subset.Subsetter(options=options)
            sub.populate(text=text)
            sub.subset(font)
            cmap = font.getBestCmap()
            missing = [c for c in chars if ord(c) >= 0x3000 and ord(c) not in cmap]
            if missing:
                raise SystemExit(f'{source.name} still misses {len(missing)} characters: ' + ''.join(sorted(missing))[:120])
            base = NAMES[kind]
            otf = asset_root / 'fonts' / (base + '.otf')
            ttf = asset_root / 'fonts' / (base + '-cocos.ttf')
            subset.save_font(font, str(otf), options)
            shutil.copyfile(otf, ttf)
            source_hash = sha256(source)
            for file, transform in ((otf, 'engine-glyph-subset'), (ttf, 'ttf-engine-copy')):
                entries.append({
                    'path': 'fonts/' + file.name,
                    'source': str(source.relative_to(MAIN_ROOT)).replace(chr(92), '/'),
                    'sourceSha256': source_hash,
                    'transform': transform,
                    'glyphCount': len(cmap),
                })
            summary.append({'target': target_name, 'font': base, 'glyphCount': len(cmap), 'bytes': otf.stat().st_size})
        update_manifest(asset_root / 'asset-manifest.json', asset_root, entries)
    print(json.dumps({'ok': True, 'characters': len(chars), 'fonts': summary}, ensure_ascii=False))

if __name__ == '__main__':
    main()
