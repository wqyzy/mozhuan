/**
 * 《炉火不熄》古风像素 UI 绘制模块（适配抖音小游戏原生 Canvas / 小游戏引擎离屏渲染）
 * 用法：
 *   const dialogCanvas = createAncientDialogCanvas(4);
 *   const btnCanvas = createAncientButtonCanvas(4);
 *   ctx.drawImage(dialogCanvas, x, y, width, height);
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

function drawSteppedRect(ctx, scale, x, y, w, h, color, cut = 1) {
  ctx.fillStyle = color;
  for (let dy = 0; dy < h; dy++) {
    for (let dx = 0; dx < w; dx++) {
      const tl = dx + dy < cut;
      const tr = (w - 1 - dx) + dy < cut;
      const bl = dx + (h - 1 - dy) < cut;
      const br = (w - 1 - dx) + (h - 1 - dy) < cut;
      if (!tl && !tr && !bl && !br) {
        ctx.fillRect((x + dx) * scale, (y + dy) * scale, scale, scale);
      }
    }
  }
}

export function createAncientDialogCanvas(scale = 4) {
  const cols = 104;
  const rows = 44;
  const { canvas, ctx } = createOffscreen(cols * scale, rows * scale);
  const px = (x, y, color, w = 1, h = 1) => {
    ctx.fillStyle = color;
    ctx.fillRect(x * scale, y * scale, w * scale, h * scale);
  };

  drawSteppedRect(ctx, scale, 1, 1, cols - 2, rows - 2, "#24140b", 2);
  drawSteppedRect(ctx, scale, 2, 2, cols - 4, rows - 4, "#7c4d20", 2);
  drawSteppedRect(ctx, scale, 3, 3, cols - 6, rows - 6, "#d8a349", 1);
  drawSteppedRect(ctx, scale, 4, 4, cols - 8, rows - 8, "#593415", 1);

  const ix = 5, iy = 5, iw = cols - 10, ih = rows - 10;
  px(ix, iy, "#f5e8cc", iw, ih);
  px(ix, iy, "#faefd7", iw, 2);
  px(ix, iy + ih - 3, "#e5cfa6", iw, 3);
  px(ix, iy, "#e8d5b0", 1, ih);
  px(ix + iw - 1, iy, "#e8d5b0", 1, ih);

  const grain = ["#ead8b5", "#fbf2de", "#dec79c"];
  for (let y = iy + 1; y < iy + ih - 1; y++) {
    for (let x = ix + 1; x < ix + iw - 1; x++) {
      const h = (x * 37 + y * 17) % 19;
      if (h < grain.length) px(x, y, grain[h], 1, 1);
    }
  }

  const drawCornerFret = (ox, oy, sx, sy) => {
    const cMain = "#8c3b19";
    const cSub = "#bd682b";
    px(sx > 0 ? ox : ox - 4, oy, cMain, 5, 1);
    px(ox, sy > 0 ? oy : oy - 4, cMain, 1, 5);
    px(sx > 0 ? ox + 2 : ox - 2, sy > 0 ? oy + 2 : oy - 2, cMain, sx > 0 ? 3 : 1, 1);
    px(sx > 0 ? ox + 2 : ox - 2, sy > 0 ? oy + 2 : oy - 2, cMain, 1, sy > 0 ? 3 : 1);
    px(sx > 0 ? ox + 1 : ox - 1, sy > 0 ? oy + 1 : oy - 1, cSub, 1, 1);
  };

  drawCornerFret(ix + 1, iy + 1, 1, 1);
  drawCornerFret(ix + iw - 2, iy + 1, -1, 1);
  drawCornerFret(ix + 1, iy + ih - 2, 1, -1);
  drawCornerFret(ix + iw - 2, iy + ih - 2, -1, -1);

  return canvas;
}

export function createAncientButtonCanvas(scale = 4) {
  const cols = 68;
  const rows = 18;
  const { canvas, ctx } = createOffscreen(cols * scale, rows * scale);
  const px = (x, y, color, w = 1, h = 1) => {
    ctx.fillStyle = color;
    ctx.fillRect(x * scale, y * scale, w * scale, h * scale);
  };

  drawSteppedRect(ctx, scale, 1, 0, cols - 2, rows, "#1c0e07", 2);
  drawSteppedRect(ctx, scale, 0, 1, cols, rows - 2, "#1c0e07", 2);
  drawSteppedRect(ctx, scale, 2, 1, cols - 4, rows - 2, "#e8b44c", 2);
  drawSteppedRect(ctx, scale, 1, 2, cols - 2, rows - 4, "#e8b44c", 2);
  drawSteppedRect(ctx, scale, 3, 2, cols - 6, rows - 4, "#9c6318", 1);

  const ix = 4, iy = 3, iw = cols - 8, ih = rows - 6;
  px(ix, iy, "#c85622", iw, Math.floor(ih * 0.45));
  px(ix, iy + Math.floor(ih * 0.45), "#ad4117", iw, Math.ceil(ih * 0.35));
  px(ix, iy + Math.floor(ih * 0.8), "#852c0e", iw, Math.max(1, ih - Math.floor(ih * 0.8)));

  px(ix + 1, iy, "#f39b4a", iw - 2, 1);
  px(ix + 1, iy + ih - 1, "#5e1c07", iw - 2, 1);

  const studs = [
    [3, 2],
    [cols - 4, 2],
    [3, rows - 3],
    [cols - 4, rows - 3]
  ];
  studs.forEach(([sx, sy]) => px(sx, sy, "#fff0b3", 1, 1));

  return canvas;
}
