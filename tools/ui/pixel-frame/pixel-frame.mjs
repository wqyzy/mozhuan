/**
 * 像素 UI 渲染器：标题界面「对话框 + 开始营业按钮」的程序化复刻。
 *
 * 基准（941x1672 原图，1 逻辑像素 = 3 源像素）：
 *   panel  268x83 → 3x = 804x249（原图外框约 805x250）
 *   button 153x36 → 3x = 459x108（原图按钮约 460x110）
 *
 * 所有图形由矩形、线段、噪声和回纹段描述，不引用任何位图贴图。
 * 输出 RGBA：透明区域 Alpha=0，实体区域 Alpha=255，无半透明毛边。
 */

import zlib from 'node:zlib';

export const PALETTE = {
  outline: '#1b0a04',
  outlineSoft: '#33160a',

  woodDeep: '#4a1f0e',
  wood: '#7a3a18',
  woodLight: '#a25c28',
  woodHi: '#c98744',
  woodGrain: '#8d4720',

  goldEdge: '#2c1204',
  goldShadow: '#5a2b08',
  goldDeep: '#8a4f12',
  goldDark: '#b06f1e',
  gold: '#dfa140',
  goldLight: '#f6c96e',
  goldHi: '#ffedbc',

  seam: '#43200e',
  bevel: '#efd3a0',

  parchTop: '#fae4b0',
  parch: '#f7d894',
  parchMid: '#f7d694',
  parchLow: '#f0c983',
  parchShade: '#edcc8e',
  parchCloud: '#f1d193',

  redHi: '#f78235',
  redLight: '#eb5f1f',
  red: '#d94712',
  redDark: '#bc3208',
  redDeep: '#8b1d03',
  redShadow: '#5f1301',
};

const hex = (s) => [
  parseInt(s.slice(1, 3), 16),
  parseInt(s.slice(3, 5), 16),
  parseInt(s.slice(5, 7), 16),
];
const C = Object.fromEntries(Object.entries(PALETTE).map(([k, v]) => [k, hex(v)]));

// ---------------------------------------------------------------- buffer

export function makeBuffer(w, h) {
  return { w, h, data: new Uint8ClampedArray(w * h * 4) };
}

const at = (b, x, y) => (y * b.w + x) * 4;

export function put(b, x, y, c) {
  if (x < 0 || y < 0 || x >= b.w || y >= b.h) return;
  const i = at(b, x, y);
  b.data[i] = c[0];
  b.data[i + 1] = c[1];
  b.data[i + 2] = c[2];
  b.data[i + 3] = 255;
}

export function get(b, x, y) {
  const i = at(b, x, y);
  return [b.data[i], b.data[i + 1], b.data[i + 2], b.data[i + 3]];
}

function alphaAt(b, x, y) {
  if (x < 0 || y < 0 || x >= b.w || y >= b.h) return 0;
  return b.data[at(b, x, y) + 3];
}

function fill(b, x, y, w, h, c) {
  for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) put(b, xx, yy, c);
}

function strokeRect(b, x, y, w, h, c) {
  for (let i = 0; i < w; i++) {
    put(b, x + i, y, c);
    put(b, x + i, y + h - 1, c);
  }
  for (let i = 0; i < h; i++) {
    put(b, x, y + i, c);
    put(b, x + w - 1, y + i, c);
  }
}

function mix(a, b, t) {
  return [
    Math.round(a[0] + (b[0] - a[0]) * t),
    Math.round(a[1] + (b[1] - a[1]) * t),
    Math.round(a[2] + (b[2] - a[2]) * t),
  ];
}

function hash2(x, y, seed = 0) {
  let h = Math.imul(x + 0x9e37, 374761393) + Math.imul(y + 0x85eb, 668265263) + Math.imul(seed + 1, 2246822519);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function valueNoise(x, y, cell, seed) {
  const gx = Math.floor(x / cell);
  const gy = Math.floor(y / cell);
  const fx = (x % cell) / cell;
  const fy = (y % cell) / cell;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const a = hash2(gx, gy, seed);
  const b = hash2(gx + 1, gy, seed);
  const c = hash2(gx, gy + 1, seed);
  const d = hash2(gx + 1, gy + 1, seed);
  return (a + (b - a) * sx) * (1 - sy) + (c + (d - c) * sx) * sy;
}

// ---------------------------------------------------------------- masks

const newMask = (w, h) => new Uint8Array(w * h);

function maskBar(m, w, h, x, y, rw, rh) {
  for (let yy = y; yy < y + rh; yy++) {
    for (let xx = x; xx < x + rw; xx++) {
      if (xx >= 0 && yy >= 0 && xx < w && yy < h) m[yy * w + xx] = 1;
    }
  }
}

function dilate(m, w, h, times = 1) {
  let cur = m;
  for (let t = 0; t < times; t++) {
    const next = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (!cur[y * w + x]) continue;
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            const nx = x + dx;
            const ny = y + dy;
            if (nx >= 0 && ny >= 0 && nx < w && ny < h) next[ny * w + nx] = 1;
          }
        }
      }
    }
    cur = next;
  }
  return cur;
}

/**
 * 金饰渲染：深色描边 → 右下阴影 → 硬边倒角（上亮、左亮、下深、右暗）。
 */
function drawGoldShape(b, mask, opts = {}) {
  const { w, h } = b;
  const edge = opts.edge || C.goldEdge;
  const shadow = opts.shadow || C.goldShadow;
  const inner = dilate(mask, w, h, 1);

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (inner[y * w + x] && !mask[y * w + x]) put(b, x, y, edge);
    }
  }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (inner[y * w + x]) continue;
      const hit =
        (x > 1 && y > 1 && inner[(y - 2) * w + (x - 2)]) ||
        (y > 1 && inner[(y - 2) * w + x]) ||
        (x > 1 && inner[y * w + (x - 2)]);
      if (hit && alphaAt(b, x, y) === 0) put(b, x, y, shadow);
    }
  }

  const hi = opts.hi || C.goldHi;
  const light = opts.light || C.goldLight;
  const base = opts.base || C.gold;
  const dark = opts.dark || C.goldDark;
  const deep = opts.deep || C.goldDeep;
  const solid = (x, y) => x >= 0 && y >= 0 && x < w && y < h && mask[y * w + x] === 1;

  // 到上下左右实心边界的距离（用于 2px 硬边倒角，避免大面积死平）
  const distTo = (x, y, dx, dy, max = 3) => {
    let n = 0;
    for (let k = 1; k <= max; k++) {
      if (solid(x + dx * k, y + dy * k)) n++;
      else break;
    }
    return n;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!solid(x, y)) continue;
      const up = distTo(x, y, 0, -1);
      const dn = distTo(x, y, 0, 1);
      const lf = distTo(x, y, -1, 0);
      const rt = distTo(x, y, 1, 0);
      let c = base;
      if (up === 0) c = hi;
      else if (up === 1) c = mix(hi, light, 0.55);
      else if (lf === 0) c = light;
      else if (lf === 1) c = mix(light, base, 0.45);
      else if (dn === 0) c = deep;
      else if (dn === 1) c = mix(deep, base, 0.4);
      else if (rt === 0) c = dark;
      else if (rt === 1) c = mix(dark, base, 0.45);
      put(b, x, y, c);
    }
  }
}

// ---------------------------------------------------------------- panel

export const PANEL_SIZE = { w: 268, h: 83 };
export const PANEL_MARGIN = 10;

export function renderPanel(opt = {}) {
  const w = opt.w ?? PANEL_SIZE.w;
  const h = opt.h ?? PANEL_SIZE.h;
  const m = opt.margin ?? PANEL_MARGIN;
  const b = makeBuffer(w + m * 2, h + m * 2);
  const X = m;
  const Y = m;

  paintPanelFrame(b, X, Y, w, h);
  paintParchment(b, X + FRAME, Y + FRAME, w - FRAME * 2, h - FRAME * 2);

  for (const corner of ['tl', 'tr', 'bl', 'br']) drawPanelCorner(b, X, Y, w, h, corner);
  return b;
}

// 外框截面（8 像素）：2px 深色外沿 → 3px 框体 → 1px 亮口 → 2px 暗缝
const FRAME = 8;

function paintPanelFrame(b, X, Y, w, h) {
  const sides = {
    top: ['#241007', '#43200e', '#8a4520', '#a86028', '#c4762f', '#d98f45', '#43200e', '#3a1a0c'],
    bottom: ['#241007', '#5a2a12', '#a0521f', '#c07a2e', '#d99a48', '#f0bf6a', '#43200e', '#3a1a0c'],
    left: ['#241007', '#3a1a0c', '#8a4520', '#b06a2a', '#d29240', '#f7cc72', '#43200e', '#3a1a0c'],
    right: ['#241007', '#3a1a0c', '#7c3c1a', '#a86028', '#c07a2e', '#e0a14c', '#43200e', '#3a1a0c'],
  };

  for (let yy = 0; yy < h; yy++) {
    for (let xx = 0; xx < w; xx++) {
      const d = Math.min(xx, yy, w - 1 - xx, h - 1 - yy);
      if (d >= FRAME) continue;
      let key = 'top';
      if (yy === d) key = 'top';
      else if (yy === h - 1 - d) key = 'bottom';
      else if (xx === d) key = 'left';
      else key = 'right';
      put(b, X + xx, Y + yy, hex(sides[key][d]));
    }
  }
}

function paintParchment(b, ix, iy, iw, ih) {
  for (let y = 0; y < ih; y++) {
    const t = y / (ih - 1);
    let base = t < 0.4 ? mix(C.parchTop, C.parch, t / 0.4) : mix(C.parch, C.parchLow, (t - 0.4) / 0.6);
    for (let x = 0; x < iw; x++) {
      // 多倍频柔和斑驳（不做椒盐噪点）
      const t1 = valueNoise(x, y, 11, 3);
      const t2 = valueNoise(x, y, 5, 11);
      const t3 = valueNoise(x, y, 2, 5);
      const t = 0.5 + (t1 - 0.5) * 0.5 + (t2 - 0.5) * 0.28 + (t3 - 0.5) * 0.12;
      // 平滑过渡，避免色带产生的云斑
      let c = t > 0.5
        ? mix(base, C.parchTop, Math.min(0.5, (t - 0.5) * 0.9))
        : mix(base, C.parchShade, Math.min(0.35, (0.5 - t) * 0.7));

      // 稀疏颗粒：只占 2%，压低对比
      const n = hash2(x, y, 17);
      if (n > 0.975) c = mix(c, C.parchShade, 0.35);
      else if (n < 0.02) c = mix(c, C.parchTop, 0.45);

      put(b, ix + x, iy + y, c);
    }
  }

  for (let y = 0; y < ih; y++) {
    for (let x = 0; x < iw; x++) {
      const d = Math.min(x, y, iw - 1 - x, ih - 1 - y);
      if (d < 2) {
        const c = get(b, ix + x, iy + y);
        put(b, ix + x, iy + y, mix([c[0], c[1], c[2]], C.parchShade, d === 0 ? 0.5 : 0.24));
      }
    }
  }

}

function drawClouds(b, ix, iy, iw, ih) {
  const tone = mix(C.parchLow, C.parchShade, 0.45);
  const faint = mix(C.parchLow, C.parchCloud, 0.5);

  const disc = (cx, cy, r, c) => {
    for (let y = -r; y <= r; y++) {
      for (let x = -r; x <= r; x++) {
        if (x * x + y * y <= r * r + 1) put(b, cx + x, cy + y, c);
      }
    }
  };

  // 云头：三个错落圆 + 平底，低对比暗纹
  const cloud = (cx, cy, s, c) => {
    disc(cx - s, cy + 1, Math.max(2, s - 1), c);
    disc(cx, cy - 1, s, c);
    disc(cx + s, cy + 1, Math.max(2, s - 1), c);
    for (let x = cx - s * 2; x <= cx + s * 2; x++) put(b, x, cy + s, c);
    // 云尾
    for (let i = 0; i < s * 3; i++) {
      const y = cy + s + Math.round(Math.sin((i / (s * 3)) * Math.PI) * 2);
      put(b, cx - s * 2 - i, y, c);
    }
  };

  cloud(ix + 30, iy + ih - 20, 4, tone);
  cloud(ix + iw - 34, iy + ih - 22, 5, tone);
  cloud(ix + 60, iy + ih - 12, 3, faint);
  cloud(ix + iw - 64, iy + 14, 3, faint);
}

/**
 * 面板四角回纹：以左上角设计，其余三角镜像。
 * 坐标相对面板外框左上角（0,0）。
 * 上螺旋沿上边卷向内侧，左螺旋由对角线镜像得到，两者在角部互相咬合。
 */
// 上边回旋（从角部向内侧卷两圈）：外圈顶 → 右 → 底，内圈左 → 顶 → 右
const SPIRAL_TOP = [
  [6, -5, 15, 3],
  [18, -2, 3, 10],
  [8, 5, 13, 3],
  [8, 0, 3, 8],
  [8, 0, 10, 3],
  [14, 2, 3, 6],
  [9, -8, 2, 3],
];

// 左边回旋 = 上边回旋沿对角线镜像
const SPIRAL_LEFT = SPIRAL_TOP.map(([x, y, bw, bh]) => [y, x, bh, bw]);

const PANEL_SPIRAL = [...SPIRAL_TOP, ...SPIRAL_LEFT];

const PANEL_CORNER_BARS = PANEL_SPIRAL;

function drawPanelCorner(b, X, Y, w, h, corner) {
  const mask = newMask(b.w, b.h);
  const flipX = corner === 'tr' || corner === 'br';
  const flipY = corner === 'bl' || corner === 'br';
  const px = (lx) => (flipX ? X + w - 1 - lx : X + lx);
  const py = (ly) => (flipY ? Y + h - 1 - ly : Y + ly);

  for (const [x, y, bw, bh] of PANEL_CORNER_BARS) {
    for (let yy = 0; yy < bh; yy++) {
      for (let xx = 0; xx < bw; xx++) {
        const gx = px(x + xx);
        const gy = py(y + yy);
        if (gx >= 0 && gy >= 0 && gx < b.w && gy < b.h) mask[gy * b.w + gx] = 1;
      }
    }
  }
  drawGoldShape(b, mask);
}

// ---------------------------------------------------------------- button

export const BUTTON_SIZE = { w: 153, h: 36 };
export const BUTTON_MARGIN = 6;

export function renderButton(opt = {}) {
  const w = opt.w ?? BUTTON_SIZE.w;
  const h = opt.h ?? BUTTON_SIZE.h;
  const m = opt.margin ?? BUTTON_MARGIN;
  const b = makeBuffer(w + m * 2, h + m * 2);
  const X = m;
  const Y = m;

  // 深色木框：两端厚、顶部薄
  fill(b, X, Y, w, h, C.outline);
  for (let yy = 0; yy < h; yy++) {
    for (let xx = 0; xx < w; xx++) {
      const dl = xx;
      const dr = w - 1 - xx;
      const dt = yy;
      const db = h - 1 - yy;
      let c = C.outline;
      if (dl <= 8 || dr <= 8) {
        c = dl === 0 || dr === 0 ? C.outline : dl === 1 || dr === 1 ? C.woodDeep : mix(C.woodDeep, C.wood, dl <= 4 ? 0.5 : 0.25);
        if (db <= 2) c = C.outline;
        if (dt <= 1) c = C.woodDeep;
      } else if (dt <= 1) {
        c = C.woodDeep;
      } else if (db <= 4) {
        c = db === 0 ? C.outline : mix(C.woodDeep, C.wood, 0.25);
      }
      put(b, X + xx, Y + yy, c);
    }
  }

  // 金线（顶、底、左、右各 2px）
  for (let xx = 9; xx < w - 9; xx++) {
    put(b, X + xx, Y + 2, C.goldHi);
    put(b, X + xx, Y + 3, C.goldLight);
    put(b, X + xx, Y + 4, C.redShadow);
    put(b, X + xx, Y + h - 7, C.goldLight);
    put(b, X + xx, Y + h - 6, C.gold);
    put(b, X + xx, Y + h - 5, C.goldDark);
  }
  for (let yy = 2; yy < h - 5; yy++) {
    for (let i = 0; i < 3; i++) {
      const xL = 9 + i;
      const cL = i === 0 ? C.goldHi : i === 1 ? C.gold : C.redShadow;
      const cR = i === 0 ? C.goldHi : i === 1 ? C.gold : C.redShadow;
      put(b, X + xL, Y + yy, cL);
      put(b, X + w - 1 - xL, Y + yy, cR);
    }
  }

  // 红底
  const fx = X + 12;
  const fy = Y + 5;
  const fw = w - 24;
  const fh = h - 10;
  for (let y = 0; y < fh; y++) {
    const t = y / (fh - 1);
    const base = t < 0.18 ? mix(C.redHi, C.redLight, t / 0.18) : t < 0.6 ? mix(C.redLight, C.red, (t - 0.18) / 0.42) : mix(C.red, C.redDark, (t - 0.6) / 0.4);
    for (let x = 0; x < fw; x++) {
      let c = base;
      const v = valueNoise(x, y, 17, 5);
      if (v > 0.76) c = mix(c, C.redHi, 0.18);
      else if (v < 0.24) c = mix(c, C.redDark, 0.2);

      const st = hash2(y, Math.floor(x / 23), 11);
      if (st > 0.84) c = mix(c, C.redHi, 0.12);
      else if (st < 0.16) c = mix(c, C.redDark, 0.14);

      const n = hash2(x >> 1, y, 5);
      if (n > 0.94) c = mix(c, C.redHi, 0.1);

      const d = Math.min(x, y, fw - 1 - x, fh - 1 - y);
      if (d === 0) c = mix(c, C.redShadow, 0.55);
      else if (d === 1) c = mix(c, C.redDeep, 0.35);
      if (y === 0) c = mix(C.redLight, C.goldLight, 0.2);
      if (y === fh - 1) c = mix(c, C.redShadow, 0.5);

      put(b, fx + x, fy + y, c);
    }
  }

  drawButtonBracket(b, X, Y, w, h, 1);
  drawButtonBracket(b, X, Y, w, h, -1);
  return b;
}

/**
 * 按钮两端竖排回纹：上回旋、中钩、下回旋，向红底内侧卷。
 */
function drawButtonBracket(b, X, Y, w, h, side) {
  const mask = newMask(b.w, b.h);
  const top = [
    [0, 0, 13, 3],
    [10, 3, 3, 9],
    [3, 9, 10, 3],
    [3, 6, 3, 5],
    [3, 6, 5, 3],
  ];
  const mid = [
    [0, 15, 7, 3],
    [4, 18, 3, 6],
  ];
  const bars = [...top, ...mid, ...top.map(([x, y, bw, bh]) => [x, h - 10 - y - bh, bw, bh])];

  for (const [lx, ly, bw, bh] of bars) {
    for (let yy = 0; yy < bh; yy++) {
      for (let xx = 0; xx < bw; xx++) {
        const gx = side === 1 ? X + 12 + lx + xx : X + w - 13 - lx - xx;
        const gy = Y + 5 + ly + yy;
        if (gx >= 0 && gy >= 0 && gx < b.w && gy < b.h) mask[gy * b.w + gx] = 1;
      }
    }
  }
  drawGoldShape(b, mask, { shadow: C.redShadow, edge: C.redDeep });
}

// ---------------------------------------------------------------- png

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

export function encodePNG(buffer) {
  const { w, h, data } = buffer;
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (w * 4 + 1)] = 0;
    Buffer.from(data.buffer, y * w * 4, w * 4).copy(raw, y * (w * 4 + 1) + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

export function scaleBuffer(buffer, factor) {
  const { w, h, data } = buffer;
  const out = makeBuffer(w * factor, h * factor);
  for (let y = 0; y < h * factor; y++) {
    for (let x = 0; x < w * factor; x++) {
      const si = (Math.floor(y / factor) * w + Math.floor(x / factor)) * 4;
      const di = (y * w * factor + x) * 4;
      out.data[di] = data[si];
      out.data[di + 1] = data[si + 1];
      out.data[di + 2] = data[si + 2];
      out.data[di + 3] = data[si + 3];
    }
  }
  return out;
}
