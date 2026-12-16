/**
 * 渲染 + 导出：面板与按钮的 1x~4x PNG，以及比对用的原始 RGBA。
 * 用法：node tools/ui/pixel-frame/render.mjs [输出目录]
 */
import fs from 'node:fs';
import path from 'node:path';
import { renderPanel, renderButton, encodePNG, scaleBuffer } from './pixel-frame.mjs';

const outDir = process.argv[2] || '_temp/frame-replica/render';
fs.mkdirSync(outDir, { recursive: true });

function emit(name, buf) {
  for (const s of [1, 2, 3, 4]) {
    const scaled = s === 1 ? buf : scaleBuffer(buf, s);
    fs.writeFileSync(path.join(outDir, `${name}-${s}x.png`), encodePNG(scaled));
  }
  fs.writeFileSync(path.join(outDir, `${name}.rgba`), Buffer.from(buf.data.buffer));
  console.log(`${name}: ${buf.w}x${buf.h}`);
}

emit('dialog-panel', renderPanel());
emit('start-button', renderButton());
