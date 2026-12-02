import fs from 'node:fs/promises';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const root = process.cwd();
const previewDir = path.join(root, 'docs/design/previews/v0.5');
const outDir = path.join(previewDir, 'renders');
const chrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const pages = [
  'daily-orders', 'order-intro', 'tool-select', 'layout-select',
  'battle-start', 'battle-dense', 'boost-choice', 'boss-shield',
  'boss-core', 'core-finish', 'settlement-success', 'settlement-fail',
  'codex', 'codex-reward', 'settings', 'shop'
];

await fs.mkdir(outDir, { recursive: true });
const profile = path.join(root, '_temp/chrome-v0.5-preview-profile');
await fs.mkdir(profile, { recursive: true });

for (const page of pages) {
  const url = pathToFileURL(path.join(previewDir, 'index.html'));
  url.searchParams.set('page', page);
  const out = path.join(outDir, page + '.png');
  const args = [
    '--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run',
    '--allow-file-access-from-files', '--force-device-scale-factor=2',
    '--window-size=393,852', '--virtual-time-budget=2500',
    '--user-data-dir=' + profile,
    '--screenshot=' + out,
    url.href
  ];
  await new Promise((resolve, reject) => {
    const child = spawn(chrome, args, { stdio: 'ignore' });
    child.on('error', reject);
    child.on('exit', (code) => code === 0 ? resolve() : reject(new Error(page + ' chrome exit ' + code)));
  });
  console.log(page + '.png');
}
