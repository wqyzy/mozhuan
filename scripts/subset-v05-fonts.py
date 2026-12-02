from pathlib import Path
import sys, json, hashlib

root = Path('D:/ccproject/douyin-minigame-competition-mvp')
sys.path.insert(0, str(root / '_temp/fonttools'))
from fontTools import subset

chars = set(chr(i) for i in range(32, 127))
for file in (root / 'game/assets/scripts').rglob('*.ts'):
    chars.update(file.read_text(encoding='utf-8'))
chars.update((root / 'docs/design/game-guide-v0.5.md').read_text(encoding='utf-8'))
text = ''.join(sorted(chars))
asset_root = root / 'game/assets/resources/v0.5'
manifest_path = asset_root / 'asset-manifest.json'
manifest = json.loads(manifest_path.read_text(encoding='utf-8'))

for name in ['NotoSansSC-Subset-Regular.otf', 'NotoSerifSC-Subset-Bold.otf']:
    file = asset_root / 'fonts' / name
    options = subset.Options()
    options.layout_features = ['*']
    options.name_IDs = ['*']
    options.name_legacy = True
    options.name_languages = ['*']
    font = subset.load_font(str(file), options)
    sub = subset.Subsetter(options=options)
    sub.populate(text=text)
    sub.subset(font)
    subset.save_font(font, str(file), options)
    item = next(item for item in manifest['files'] if item['path'] == 'fonts/' + name)
    data = file.read_bytes()
    item['bytes'] = len(data)
    item['sha256'] = hashlib.sha256(data).hexdigest()
    item['transform'] = 'engine-glyph-subset'
    item['glyphCount'] = len(chars)

manifest['totalBytes'] = sum(item['bytes'] for item in manifest['files'])
manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding='utf-8')
print(json.dumps({'ok': True, 'glyphCount': len(chars), 'totalBytes': manifest['totalBytes']}, ensure_ascii=False))
