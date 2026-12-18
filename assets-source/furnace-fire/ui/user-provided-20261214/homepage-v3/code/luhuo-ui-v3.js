/**
 * 《炉火不熄》v3 比例与四角回纹校准模块
 * 适配抖音小游戏原生 Canvas / 小游戏引擎离屏渲染
 */

function createOffscreen(width, height) {
  const canvas = typeof tt !== "undefined" && tt.createCanvas
    ? tt.createCanvas()
    : document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  return { canvas, ctx };
}

function hash2(x, y, seed = 0) {
  let n = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041)) >>> 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) & 0xffff) / 65535;
}

function smoothNoise(x, y, scaleXY, seed = 0) {
  const gx = x / scaleXY;
  const gy = y / scaleXY;
  const x0 = Math.floor(gx);
  const y0 = Math.floor(gy);
  const fx = gx - x0;
  const fy = gy - y0;
  const u = fx * fx * (3 - 2 * fx);
  const v = fy * fy * (3 - 2 * fy);
  const a = hash2(x0, y0, seed);
  const b = hash2(x0 + 1, y0, seed);
  const c = hash2(x0, y0 + 1, seed);
  const d = hash2(x0 + 1, y0 + 1, seed);
  return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
}

export function createDialogV3Canvas(scale = 4) {
  const w = 176, h = 58;
  const base = createOffscreen(w, h);
  const { ctx, canvas } = base;
  const rect = (x0, y0, x1, y1, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(x0, y0, x1 - x0 + 1, y1 - y0 + 1);
  };
  const px = (x, y, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, 1, 1);
  };

  const OUTLINE = "#261007", WOOD_HI = "#b0662a", WOOD_MID = "#803e16", WOOD_DK = "#4e220b";
  const GOLD_HI = "#ffe894", GOLD_MID = "#e4ae48";
  const P_BASE = "#f7e9cb", P_LIGHT = "#fdf6e4", P_WARM = "#efdcba", P_SHADE = "#e0c69c", P_CLOUD = "#e8d2ac";

  rect(2, 2, w - 3, h - 3, OUTLINE);
  for (const sx of [1, -1]) {
    for (const sy of [1, -1]) {
      rect(sx === 1 ? 6 : w - 16, sy === 1 ? 0 : h - 9, sx === 1 ? 15 : w - 7, sy === 1 ? 8 : h - 1, OUTLINE);
      rect(sx === 1 ? 0 : w - 9, sy === 1 ? 6 : h - 16, sx === 1 ? 8 : w - 1, sy === 1 ? 15 : h - 7, OUTLINE);
    }
  }

  rect(15, 2, w - 16, 2, WOOD_HI); rect(15, 3, w - 16, 3, WOOD_MID); rect(15, 4, w - 16, 4, WOOD_DK);
  rect(15, h - 5, w - 16, h - 5, WOOD_HI); rect(15, h - 4, w - 16, h - 4, WOOD_MID); rect(15, h - 3, w - 16, h - 3, WOOD_DK);
  rect(2, 15, 2, h - 16, WOOD_HI); rect(3, 15, 3, h - 16, WOOD_MID); rect(4, 15, 4, h - 16, WOOD_DK);
  rect(w - 5, 15, w - 5, h - 16, WOOD_HI); rect(w - 4, 15, w - 4, h - 16, WOOD_MID); rect(w - 3, 15, w - 3, h - 16, WOOD_DK);

  const ix0 = 5, iy0 = 5, ix1 = w - 6, iy1 = h - 6;
  const cloudLumps = [[9, 4, 4.5, 2.0], [14, 5.5, 5.2, 2.2], [20, 6.5, 4.2, 1.8], [12, 8, 4.0, 1.7], [7, 8, 3.4, 1.5]];
  const isCloud = (x, y) => {
    for (const [cxBase, sx] of [[5, 1], [w - 6, -1]]) {
      for (const [cyBase, sy] of [[5, 1], [h - 6, -1]]) {
        const dx = (x - cxBase) * sx, dy = (y - cyBase) * sy;
        if (dx >= 3 && dx <= 26 && dy >= 2 && dy <= 12) {
          for (const [lx, ly, rx, ry] of cloudLumps) {
            const v = ((dx - lx) / rx) ** 2 + ((dy - ly) / ry) ** 2;
            if (v <= 1.0) return !(v >= 0.44 && v <= 0.64 && dy > ly - 0.3);
          }
        }
      }
    }
    return false;
  };

  for (let y = iy0; y <= iy1; y++) {
    for (let x = ix0; x <= ix1; x++) {
      const val = smoothNoise(x, y, 7.5, 1) * 0.55 + smoothNoise(x, y, 3.2, 2) * 0.30 + hash2(x, y, 3) * 0.15 + ((y % 3 === 0 && hash2(x, y, 7) > 0.45) ? -0.04 : 0);
      const distEdge = Math.min(x - ix0, ix1 - x, y - iy0, iy1 - y);
      let col = P_BASE;
      if (distEdge === 0) col = P_SHADE;
      else if (distEdge === 1) col = val < 0.6 ? P_WARM : P_BASE;
      else if (isCloud(x, y)) col = val < 0.65 ? P_CLOUD : P_WARM;
      else if (val < 0.34) col = P_WARM;
      else if (val > 0.68) col = P_LIGHT;
      if (y === iy0 + 1 && distEdge >= 1) col = P_WARM;
      else if (y >= iy1 - 2 && distEdge >= 1 && val < 0.55) col = P_WARM;
      px(x, y, col);
    }
  }

  const cornerMap = new Map();
  const cRect = (x0, y0, x1, y1, col) => {
    for (let yy = y0; yy <= y1; yy++) for (let xx = x0; xx <= x1; xx++) cornerMap.set(`${xx},${yy}`, col);
  };
  cRect(6, 0, 15, 8, OUTLINE); cRect(0, 6, 8, 15, OUTLINE); cRect(4, 4, 11, 11, OUTLINE);
  cRect(6, 1, 14, 7, WOOD_MID); cRect(6, 1, 14, 1, WOOD_HI);
  cRect(1, 6, 7, 14, WOOD_MID); cRect(1, 6, 1, 14, WOOD_HI);
  cRect(5, 5, 10, 10, WOOD_DK);

  cRect(7, 2, 13, 2, GOLD_HI); cRect(7, 3, 7, 8, GOLD_MID); cRect(13, 3, 13, 5, GOLD_MID); cRect(8, 8, 12, 8, "#9e661e");
  cRect(9, 4, 11, 4, GOLD_HI); cRect(9, 5, 9, 6, GOLD_MID); cRect(10, 6, 11, 6, "#9e661e"); cRect(11, 5, 11, 5, GOLD_HI);

  cRect(2, 7, 8, 7, GOLD_HI); cRect(2, 8, 2, 13, GOLD_MID); cRect(3, 13, 8, 13, "#9e661e"); cRect(8, 9, 8, 12, GOLD_MID);
  cRect(4, 9, 6, 9, GOLD_HI); cRect(4, 10, 4, 11, GOLD_MID); cRect(5, 11, 6, 11, "#9e661e"); cRect(6, 10, 8, 10, GOLD_HI);

  rect(15, 5, w - 16, 5, GOLD_MID); rect(15, h - 6, w - 16, h - 6, GOLD_MID);
  rect(5, 15, 5, h - 16, GOLD_MID); rect(w - 6, 15, w - 6, h - 16, GOLD_MID);

  for (const [key, col] of cornerMap.entries()) {
    const [dx, dy] = key.split(",").map(Number);
    px(dx, dy, col); px(w - 1 - dx, dy, col); px(dx, h - 1 - dy, col); px(w - 1 - dx, h - 1 - dy, col);
  }
  for (const [sx, ox] of [[1, 0], [-1, w - 1]]) {
    for (const [sy, oy] of [[1, 0], [-1, h - 1]]) {
      for (let dy = 0; dy < 5; dy++) for (let dx = 0; dx < 5; dx++) {
        if (dx < 4 || dy < 4) ctx.clearRect(sx === 1 ? ox + dx : ox - dx, sy === 1 ? oy + dy : oy - dy, 1, 1);
      }
    }
  }

  const out = createOffscreen(w * scale, h * scale);
  out.ctx.drawImage(canvas, 0, 0, out.canvas.width, out.canvas.height);
  return out.canvas;
}

export function createButtonV3Canvas(scale = 4) {
  const w = 94, h = 30;
  const base = createOffscreen(w, h);
  const { ctx, canvas } = base;
  const rect = (x0, y0, x1, y1, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(x0, y0, x1 - x0 + 1, y1 - y0 + 1);
  };
  const px = (x, y, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, 1, 1);
  };

  const OUTLINE = "#220d05", WOOD_HI = "#b66c2c", WOOD_MID = "#823e16";
  const GOLD_HI = "#fff0aa", GOLD_MID = "#eeba50", GOLD_DK = "#aa6e20";
  const T_RIM_HI = "#f69e4e", T_TOP = "#d45620", T_MID = "#c44818", T_LOW = "#b03a12", T_BOT_DK = "#80240a";
  const T_GRAIN_LT = "#de6026", T_GRAIN_DK = "#b64014";

  rect(3, 0, w - 4, h - 1, OUTLINE); rect(1, 3, w - 2, h - 4, OUTLINE); rect(0, 8, w - 1, h - 9, OUTLINE);
  rect(4, 1, w - 5, 1, GOLD_HI); rect(4, 2, w - 5, 2, WOOD_HI); rect(4, 3, w - 5, 3, OUTLINE); rect(4, 4, w - 5, 4, GOLD_HI); rect(4, 5, w - 5, 5, GOLD_MID);
  rect(4, h - 6, w - 5, h - 6, GOLD_MID); rect(4, h - 5, w - 5, h - 5, GOLD_DK); rect(4, h - 4, w - 5, h - 4, OUTLINE); rect(4, h - 3, w - 5, h - 3, WOOD_MID); rect(4, h - 2, w - 5, h - 2, GOLD_DK);

  const bx0 = 8, by0 = 6, bx1 = w - 9, by1 = h - 7;
  for (let y = by0; y <= by1; y++) {
    const relY = (y - by0) / Math.max(1, by1 - by0);
    for (let x = bx0; x <= bx1; x++) {
      const n = hash2(x, y, 11), streak = smoothNoise(x * 0.4, y * 1.5, 3.2, 19);
      let col = T_MID;
      if (y === by0) col = T_RIM_HI;
      else if (y === by0 + 1) col = T_TOP;
      else if (y >= by1 - 1) col = T_BOT_DK;
      else if (relY < 0.38) col = (n > 0.78 || streak > 0.68) ? T_GRAIN_LT : T_TOP;
      else if (relY < 0.72) col = n > 0.82 ? T_GRAIN_LT : (n < 0.18 || streak < 0.30) ? T_GRAIN_DK : T_MID;
      else col = (n < 0.35 || streak < 0.40) ? T_GRAIN_DK : T_LOW;
      px(x, y, col);
    }
  }

  const halfSide = new Map();
  const hRect = (x0, y0, x1, y1, col) => {
    for (let yy = y0; yy <= y1; yy++) for (let xx = x0; xx <= x1; xx++) halfSide.set(`${xx},${yy}`, col);
  };
  hRect(2, 4, 10, 10, OUTLINE); hRect(2, 4, 3, 7, WOOD_HI);
  hRect(4, 4, 9, 4, GOLD_HI); hRect(4, 5, 4, 9, GOLD_HI); hRect(9, 5, 9, 9, GOLD_MID); hRect(5, 9, 9, 9, GOLD_MID); hRect(6, 6, 7, 7, "#50200a");
  hRect(1, 8, 6, 14, OUTLINE); hRect(2, 8, 5, 8, GOLD_HI); hRect(2, 9, 2, 11, GOLD_HI); hRect(1, 11, 4, 11, GOLD_MID); hRect(1, 12, 1, 14, GOLD_HI);
  hRect(4, 9, 5, 9, GOLD_MID); hRect(5, 9, 5, 12, GOLD_MID); hRect(3, 12, 5, 12, GOLD_DK);

  const fullSide = new Map();
  for (const [key, col] of halfSide.entries()) {
    const [xx, yy] = key.split(",").map(Number);
    fullSide.set(`${xx},${yy}`, col);
    fullSide.set(`${xx},${h - 1 - yy}`, col);
  }
  for (let xx = 4; xx <= 9; xx++) {
    fullSide.set(`${xx},${h - 5}`, GOLD_DK);
    fullSide.set(`${xx},${h - 10}`, GOLD_HI);
  }
  for (const [key, col] of fullSide.entries()) {
    const [dx, dy] = key.split(",").map(Number);
    px(dx, dy, col); px(w - 1 - dx, dy, col);
  }

  const out = createOffscreen(w * scale, h * scale);
  out.ctx.drawImage(canvas, 0, 0, out.canvas.width, out.canvas.height);
  return out.canvas;
}
