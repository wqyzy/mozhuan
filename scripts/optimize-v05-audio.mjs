import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';

const root = process.cwd();
const file = path.join(root, 'game/assets/resources/v0.5/audio/v05_F10_战斗BGM_轻打击古风五声.mp3');
const temp = path.join(root, '_temp/v05-bgm-96k.mp3');
await fs.mkdir(path.dirname(temp), { recursive: true });
await new Promise((resolve, reject) => {
  const child = spawn('C:/FFmpeg/bin/ffmpeg.exe', ['-y', '-i', file, '-ac', '1', '-ar', '44100', '-b:a', '96k', '-codec:a', 'libmp3lame', '-write_xing', '1', temp], { stdio: 'ignore' });
  child.on('error', reject);
  child.on('exit', (code) => code === 0 ? resolve() : reject(new Error('ffmpeg exit ' + code)));
});
await fs.copyFile(temp, file);
const manifestPath = path.join(root, 'game/assets/resources/v0.5/asset-manifest.json');
const manifest = JSON.parse(await fs.readFile(manifestPath, 'utf8'));
const rel = 'audio/v05_F10_战斗BGM_轻打击古风五声.mp3';
const item = manifest.files.find((entry) => entry.path === rel);
const data = await fs.readFile(file);
item.bytes = data.length;
item.sha256 = crypto.createHash('sha256').update(data).digest('hex');
item.transform = 'mp3-96k-mono';
manifest.totalBytes = manifest.files.reduce((sum, entry) => sum + entry.bytes, 0);
await fs.writeFile(manifestPath, JSON.stringify(manifest, null, 2));
console.log(JSON.stringify({ ok: true, bytes: item.bytes, totalBytes: manifest.totalBytes }, null, 2));
