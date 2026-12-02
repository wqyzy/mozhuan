import fs from 'node:fs/promises';
import path from 'node:path';

const root = process.cwd();
const moves = [
  { from: 'game/assets/resources/v0.5', to: 'game/assets/v05', fromMeta: 'game/assets/resources/v0.5.meta', toMeta: 'game/assets/v05.meta', bundle: 'v05', priority: 8 },
  { from: 'game/assets/resources/p0', to: 'game/assets/p0', fromMeta: 'game/assets/resources/p0.meta', toMeta: 'game/assets/p0.meta', bundle: 'p0', priority: 9 },
];
for (const item of moves) {
  const source = path.join(root, item.from);
  const dest = path.join(root, item.to);
  const sourceExists = await fs.stat(source).then(() => true).catch(() => false);
  const destExists = await fs.stat(dest).then(() => true).catch(() => false);
  if (!sourceExists && !destExists) throw new Error('Missing source and destination: ' + item.from);
  if (sourceExists && destExists) throw new Error('Both source and destination exist: ' + item.from);
}
for (const item of moves) {
  const source = path.join(root, item.from);
  const dest = path.join(root, item.to);
  if (await fs.stat(source).then(() => true).catch(() => false)) await fs.rename(source, dest);
  const fromMeta = path.join(root, item.fromMeta);
  const toMeta = path.join(root, item.toMeta);
  if (await fs.stat(fromMeta).then(() => true).catch(() => false)) {
    if (await fs.stat(toMeta).then(() => true).catch(() => false)) throw new Error('Destination meta exists: ' + item.toMeta);
    await fs.rename(fromMeta, toMeta);
  }
  const meta = JSON.parse(await fs.readFile(toMeta, 'utf8'));
  meta.userData = { isBundle: true, bundleConfigID: 'default', bundleName: item.bundle, priority: item.priority };
  await fs.writeFile(toMeta, JSON.stringify(meta, null, 2));
}
console.log(JSON.stringify({ ok: true, moves: moves.map((item) => item.to) }, null, 2));
