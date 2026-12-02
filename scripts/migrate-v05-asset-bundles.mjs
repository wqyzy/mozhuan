import fs from 'node:fs/promises';
import path from 'node:path';

const root = process.cwd();
const moves = [
  { from: 'game/assets/resources/v0.5', to: 'game/assets/v05', bundle: 'v05', priority: 8 },
  { from: 'game/assets/resources/p0', to: 'game/assets/p0', bundle: 'p0', priority: 9 },
];
for (const item of moves) {
  const source = path.join(root, item.from);
  const dest = path.join(root, item.to);
  if (!await fs.stat(source).then(() => true).catch(() => false)) throw new Error('Missing source: ' + source);
  if (await fs.stat(dest).then(() => true).catch(() => false)) throw new Error('Destination exists: ' + dest);
}
for (const item of moves) {
  const source = path.join(root, item.from);
  const dest = path.join(root, item.to);
  await fs.rename(source, dest);
  const metaPath = dest + '.meta';
  const meta = JSON.parse(await fs.readFile(metaPath, 'utf8'));
  meta.userData = { isBundle: true, bundleConfigID: 'default', bundleName: item.bundle, priority: item.priority };
  await fs.writeFile(metaPath, JSON.stringify(meta, null, 2));
}
console.log(JSON.stringify({ ok: true, moves: moves.map((item) => item.to) }, null, 2));
