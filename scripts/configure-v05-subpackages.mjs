import fs from 'node:fs/promises';
import path from 'node:path';

const root = process.cwd();
const file = path.join(root, 'game/build/bytedance-mini-game/game.json');
const config = JSON.parse(await fs.readFile(file, 'utf8'));
const entries = [
  { name: 'v05', root: 'assets/v05/' },
  { name: 'p0', root: 'assets/p0/' },
];
const existing = new Map((config.subPackages || []).map((item) => [item.root, item]));
for (const entry of entries) existing.set(entry.root, { ...existing.get(entry.root), ...entry });
config.subPackages = Array.from(existing.values());
delete config.subpackages;
await fs.writeFile(file, JSON.stringify(config, null, 4));
for (const entry of entries) {
  const entryFile = path.join(root, 'game/build/bytedance-mini-game', entry.root, 'game.js');
  await fs.mkdir(path.dirname(entryFile), { recursive: true });
  await fs.writeFile(entryFile, '// Asset Bundle subpackage entry. Cocos loads index.js through assetManager.\n');
}
console.log(JSON.stringify({ ok: true, subPackages: config.subPackages }, null, 2));
