import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';

const sourceRoot = path.resolve('D:/ccproject/douyin-minigame-competition/assets-source/furnace-fire/assets/v0.5');
const destRoot = path.resolve('game/assets/resources/v0.5');
const manifest = JSON.parse(await fs.readFile(path.join(sourceRoot, 'engine-ready-manifest.json'), 'utf8'));

function keep(rel) {
  if (rel.startsWith('audio/')) return rel.endsWith('.mp3');
  if (rel.startsWith('backgrounds/')) return rel.endsWith('-720x1280.jpg');
  if (rel.startsWith('content/')) return rel.endsWith('.png') && !rel.endsWith('-64.png');
  if (rel.startsWith('ui/')) return rel.endsWith('.png') && !rel.endsWith('contact-sheet.png');
  if (rel.startsWith('fonts/')) return rel.endsWith('.otf');
  if (rel.startsWith('core/')) {
    if (rel.endsWith('collision.json') || rel.endsWith('frames.json')) return true;
    if (rel.endsWith('sprite-sheet.png')) return true;
    if (rel.includes('/frames/') && rel.endsWith('.png')) return true;
    return false;
  }
  return false;
}

const out = [];
for (const item of manifest.files) {
  const rel = item.path.replaceAll('\\', '/');
  if (!keep(rel)) continue;
  const src = path.join(sourceRoot, rel);
  const dest = path.join(destRoot, rel);
  await fs.mkdir(path.dirname(dest), { recursive: true });
  await fs.copyFile(src, dest);
  const data = await fs.readFile(dest);
  out.push({ path: rel, bytes: data.length, sha256: crypto.createHash('sha256').update(data).digest('hex'), sourceSha256: item.sha256 });
}

const metadata = [];
for (let i = 1; i <= 11; i++) {
  const id = 'A' + String(i).padStart(2, '0');
  for (const name of ['frames.json', 'collision.json']) {
    const src = path.join(sourceRoot, 'core', id, name);
    if (await fs.stat(src).then(() => true).catch(() => false)) metadata.push(path.join('core', id, name));
  }
}
for (const name of await fs.readdir(path.join(sourceRoot, 'ui'))) {
  if (name.endsWith('.nine-patch.json')) metadata.push(path.join('ui', name));
}
for (const rel of metadata) {
  const src = path.join(sourceRoot, rel);
  const dest = path.join(destRoot, rel);
  await fs.mkdir(path.dirname(dest), { recursive: true });
  await fs.copyFile(src, dest);
  const data = await fs.readFile(dest);
  out.push({ path: rel.replaceAll('\\', '/'), bytes: data.length, sha256: crypto.createHash('sha256').update(data).digest('hex'), sourceSha256: crypto.createHash('sha256').update(await fs.readFile(src)).digest('hex') });
}

for (const license of ['LICENSE-NotoSansCJK.txt', 'LICENSE-NotoSerifCJK.txt']) {
  const src = path.join(sourceRoot, 'fonts', license);
  if (await fs.stat(src).then(() => true).catch(() => false)) await fs.copyFile(src, path.join(destRoot, 'fonts', license));
}

await fs.writeFile(path.join(destRoot, 'asset-manifest.json'), JSON.stringify({ schemaVersion: 1, designVersion: 'v0.5', source: 'engine-ready-manifest.json', fileCount: out.length, totalBytes: out.reduce((sum, item) => sum + item.bytes, 0), files: out }, null, 2));
console.log(JSON.stringify({ ok: true, destRoot, fileCount: out.length, totalBytes: out.reduce((sum, item) => sum + item.bytes, 0) }, null, 2));
