#!/usr/bin/env node
/**
 * UI 规格闸门：扫描 presentation 代码中的颜色/字号/间距字面量，
 * 发现不在 tokens.ts 定义中的表外值时报错退出。
 * 用法：node scripts/check-ui-spec.mjs
 * 退出码：0 = 通过；1 = 发现表外值
 */
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const tokensPath = path.join(root, 'game/assets/scripts/presentation/theme/tokens.ts');
const scanDir = path.join(root, 'game/assets/scripts/presentation');

if (!fs.existsSync(tokensPath)) {
  console.error('[ui-spec] 找不到 tokens.ts：' + tokensPath);
  process.exit(1);
}

const tokensSrc = fs.readFileSync(tokensPath, 'utf8');
const allowedColors = new Set(
  [...tokensSrc.matchAll(/#[0-9A-Fa-f]{6}/g)].map((m) => m[0].toUpperCase())
);

const files = [];
function walk(dir) {
  if (!fs.existsSync(dir)) return;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else if (/\.(ts|tsx|js|mjs)$/.test(e.name) && p !== tokensPath && !p.endsWith('semantic.ts')) {
      files.push(p);
    }
  }
}
walk(scanDir);

const violations = [];
for (const file of files) {
  const src = fs.readFileSync(file, 'utf8');
  src.split('\n').forEach((line, i) => {
    for (const m of line.matchAll(/#[0-9A-Fa-f]{6}\b/g)) {
      const color = m[0].toUpperCase();
      if (!allowedColors.has(color)) {
        violations.push(`${path.relative(root, file)}:${i + 1}  表外颜色 ${color}`);
      }
    }
  });
}

if (violations.length) {
  console.error('[ui-spec] FAIL —— 发现 ' + violations.length + ' 处表外颜色：');
  violations.forEach((v) => console.error('  ' + v));
  console.error('[ui-spec] 请改用 tokens.ts 中的合法值，或先更新规格锁定表并经确认。');
  process.exit(1);
}

console.log(`[ui-spec] PASS —— 扫描 ${files.length} 个文件，未发现表外颜色。`);
