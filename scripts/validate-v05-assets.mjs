import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';

const root = path.resolve('game/assets/resources/v0.5');
const manifest = JSON.parse(await fs.readFile(path.join(root, 'asset-manifest.json'), 'utf8'));
const errors = [];
let totalBytes = 0;
for (const item of manifest.files) {
  const file = path.join(root, item.path);
  try {
    const data = await fs.readFile(file);
    totalBytes += data.length;
    const sha256 = crypto.createHash('sha256').update(data).digest('hex');
    if (sha256 !== item.sha256) errors.push(item.path + ': SHA-256 mismatch');
    if (!item.transform && sha256 !== item.sourceSha256) errors.push(item.path + ': source SHA-256 mismatch');
  } catch {
    errors.push(item.path + ': missing');
  }
}
if (totalBytes !== manifest.totalBytes) errors.push('total byte mismatch');
for (const id of ['A02', 'A03']) {
  const collision = JSON.parse(await fs.readFile(path.join(root, 'core', id, 'collision.json'), 'utf8'));
  if (collision.decorationsCollidable !== false) errors.push(id + ': decorations must not collide');
  if (collision.exportRect.join(',') !== '28,46,200,24') errors.push(id + ': unexpected collision rect');
}
if (errors.length) {
  console.error(JSON.stringify({ ok: false, errors }, null, 2));
  process.exitCode = 1;
} else {
  console.log(JSON.stringify({ ok: true, fileCount: manifest.files.length, totalBytes, collision: 'A02/A03 brass bar only' }, null, 2));
}
