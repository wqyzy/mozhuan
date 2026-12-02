from pathlib import Path
from PIL import Image
import json, hashlib

root = Path('D:/ccproject/douyin-minigame-competition-mvp/game/assets/resources/v0.5')
manifest_path = root / 'asset-manifest.json'
manifest = json.loads(manifest_path.read_text(encoding='utf-8'))
for item in manifest['files']:
    if not item['path'].startswith('backgrounds/') or not item['path'].endswith('-720x1280.jpg'):
        continue
    file = root / item['path']
    image = Image.open(file).convert('RGB')
    image = image.resize((540, 960), Image.Resampling.NEAREST)
    image.save(file, 'JPEG', quality=70, optimize=True, progressive=True)
    data = file.read_bytes()
    item['bytes'] = len(data)
    item['sha256'] = hashlib.sha256(data).hexdigest()
    item['transform'] = 'jpeg-quality-75-optimized'
manifest['totalBytes'] = sum(item['bytes'] for item in manifest['files'])
manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding='utf-8')
print(json.dumps({'ok': True, 'totalBytes': manifest['totalBytes']}, ensure_ascii=False))
