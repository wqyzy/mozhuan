from __future__ import annotations

import json
from pathlib import Path
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parents[1]
REPORT = ROOT / 'docs/validation/evidence/2026-12-13-ui-issue-repair/font-coverage.json'

def collect_chars() -> set[str]:
    chars = {chr(i) for i in range(32, 127)}
    for file in (ROOT / 'game/assets/scripts').rglob('*.ts'):
        chars.update(file.read_text(encoding='utf-8'))
    guide = ROOT / 'docs/design/game-guide-v0.5.md'
    if guide.exists():
        chars.update(guide.read_text(encoding='utf-8'))
    return chars

def main() -> None:
    chars = collect_chars()
    results = []
    for rel in (
        'game/assets/p0/fonts/LXGWWenKaiSC-Subset-Regular-cocos.ttf',
        'game/assets/p0/fonts/NotoSerifSC-Subset-Bold-cocos.ttf',
        'game/assets/v05/fonts/LXGWWenKaiSC-Subset-Regular-cocos.ttf',
        'game/assets/v05/fonts/NotoSerifSC-Subset-Bold-cocos.ttf',
    ):
        font = TTFont(ROOT / rel)
        cmap = font.getBestCmap()
        missing = sorted(c for c in chars if ord(c) >= 0x3000 and ord(c) not in cmap)
        results.append({'file': rel, 'missingCount': len(missing), 'missingChars': ''.join(missing)})
    failed = [item for item in results if item['missingCount']]
    report = {'ok': not failed, 'characters': len(chars), 'results': results}
    REPORT.parent.mkdir(parents=True, exist_ok=True)
    REPORT.write_text(json.dumps(report, ensure_ascii=False, indent=2) + chr(10), encoding='utf-8')
    print(json.dumps({'ok': report['ok'], 'characters': len(chars), 'fonts': len(results), 'report': str(REPORT)}, ensure_ascii=False))
    if failed:
        for item in failed:
            print(item['file'], item['missingCount'], item['missingChars'][:120])
        raise SystemExit(1)

if __name__ == '__main__':
    main()
