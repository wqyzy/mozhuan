/**
 * 导出「对话框面板 + 开始营业按钮」的代码渲染成品。
 *
 * 用法：node tools/ui/pixel-frame/build.mjs
 * 输出：assets-source/furnace-fire/ui/frame-button-replica-20261214/
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { renderPanel, renderButton, encodePNG, scaleBuffer, PANEL_SIZE, PANEL_MARGIN, BUTTON_SIZE, BUTTON_MARGIN } from './pixel-frame.mjs';

const ROOT = path.resolve(import.meta.dirname, '../../..');
const OUT = path.join(ROOT, 'assets-source/furnace-fire/ui/frame-button-replica-20261214');

const panel = renderPanel();
const button = renderButton();

function emit(dir, name, buf) {
  fs.mkdirSync(path.join(OUT, dir), { recursive: true });
  const files = [];
  for (const s of [1, 2, 3, 4]) {
    const scaled = s === 1 ? buf : scaleBuffer(buf, s);
    const file = `${name}-${scaled.w}x${scaled.h}.png`;
    const png = encodePNG(scaled);
    fs.writeFileSync(path.join(OUT, dir, file), png);
    files.push({
      file: `${dir}/${file}`,
      scale: s,
      width: scaled.w,
      height: scaled.h,
      bytes: png.length,
      sha256: crypto.createHash('sha256').update(png).digest('hex'),
    });
  }
  return files;
}

const panelFiles = emit('panel', 'dialog-panel', panel);
const buttonFiles = emit('button', 'start-button', button);

const manifest = {
  title: '标题界面对话框与开始营业按钮 · 代码像素复刻',
  kind: 'procedural-pixel-ui',
  createdAt: '2026-12-14',
  source: 'source/screen-title-source.png（用户提供的 941x1672 标题界面原图）',
  logicalPixel: '1 逻辑像素 = 原图 3 像素',
  panel: {
    ...PANEL_SIZE,
    margin: PANEL_MARGIN,
    frameThickness: 8,
    interior: PANEL_SIZE.w - 16 + 'x' + (PANEL_SIZE.h - 16),
    note: '导出图含 10px 透明留白，供四角回纹外凸；面板本体从 (10,10) 开始。',
  },
  button: {
    ...BUTTON_SIZE,
    margin: BUTTON_MARGIN,
    note: '导出图含 6px 透明留白；按钮本体从 (6,6) 开始。按钮文字不烘焙，运行时叠加。',
  },
  files: [...panelFiles, ...buttonFiles],
};

fs.writeFileSync(path.join(OUT, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
console.log(`wrote ${manifest.files.length} png + manifest.json → ${path.relative(ROOT, OUT)}`);
