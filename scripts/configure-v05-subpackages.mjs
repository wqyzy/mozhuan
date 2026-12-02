import fs from 'node:fs/promises';
import path from 'node:path';

const root = process.cwd();
const file = path.join(root, 'game/build/bytedance-mini-game/game.json');
const config = JSON.parse(await fs.readFile(file, 'utf8'));
const entries = [
  { name: 'v05', root: 'assets/v05' },
  { name: 'p0', root: 'assets/p0' },
];
const existing = new Map((config.subpackages || []).map((item) => [item.root, item]));
for (const entry of entries) existing.set(entry.root, { ...existing.get(entry.root), ...entry });
config.subpackages = Array.from(existing.values());
await fs.writeFile(file, JSON.stringify(config, null, 4));
console.log(JSON.stringify({ ok: true, subpackages: config.subpackages }, null, 2));
