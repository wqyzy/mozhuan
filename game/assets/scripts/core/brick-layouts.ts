export interface BrickPatternDefinition {
  id: string;
  name: string;
  /** Higher weights are placed first; col/row are zero-based grid coordinates. */
  weight: (u: number, v: number, col: number, row: number) => number;
}

export interface BrickPatternCell {
  col: number;
  row: number;
}

export interface BrickPatternOrderOptions {
  layoutId?: string | null;
  mold?: boolean;
  /** Reserved cells (the four core entrances) are filled only when no other cells remain. */
  reserved?: Iterable<string>;
}

function band(value: number, period: number, width: number): number {
  const wrapped = ((value % period) + period) % period;
  return wrapped < width ? 1 : 0;
}

function centeredBand(value: number, period: number, width: number): number {
  const wrapped = ((value + period / 2) % period + period) % period - period / 2;
  return Math.abs(wrapped) < width / 2 ? 1 : 0;
}

/** Deterministic cell texture so equal motif tiers do not collapse into top-row slabs. */
function cellTexture(col: number, row: number): number {
  const value = Math.sin(col * 127.1 + row * 311.7) * 43758.5453;
  return value - Math.floor(value);
}

const TAU = Math.PI * 2;

/**
 * 25 hand-tuned formations for the 25 campaign orders. Each motif is evaluated
 * across the whole grid, then the first N usable cells become bricks. Brick
 * counts rise every level, so the same motif naturally becomes a denser fortress
 * later in the campaign without changing its visual identity.
 */
export const BRICK_PATTERNS: readonly BrickPatternDefinition[] = [
  {
    id: "double-lantern", name: "双灯照壁",
    weight: (u, _v, col, row) => {
      const pillars = Math.abs(u) > 0.38 && Math.abs(u) < 0.82 ? 1 : 0;
      const eaves = band(row, 5, 2) && Math.abs(u) < 0.72 ? 1 : 0;
      return pillars + eaves - Math.abs(Math.abs(u) - 0.58) * 0.25 + band(col, 4, 1) * 0.25;
    },
  },
  {
    id: "inner-ring", name: "回字藏核",
    weight: (u, v, col, row) => {
      const radius = Math.max(Math.abs(u) * 1.05, Math.abs(v) * 1.25);
      return centeredBand(radius, 0.55, 0.32) - Math.abs(radius - 0.68) * 0.4 + band(col + row, 5, 2) * 0.2;
    },
  },
  {
    id: "checker", name: "棋盘错落",
    weight: (_u, _v, col, row) => ((col + row) % 2 === 0 ? 1 : 0) + band(row, 5, 2) * 0.2 + band(col, 4, 1) * 0.2,
  },
  {
    id: "diagonal", name: "斜风穿堂",
    weight: (_u, _v, col, row) => {
      const diagonal = col * 0.65 + row;
      return band(diagonal, 8, 5) + band(row, 4, 1) * 0.25 + band(col, 5, 2) * 0.15;
    },
  },
  {
    id: "butterfly", name: "蝶翼环核",
    weight: (u, v, col, row) => {
      const wing = centeredBand(v + 0.12 - 0.6 * u * u, 0.58, 0.3);
      return wing + band(Math.abs(u) > 0.22 ? v * 7 : row * 7, 5, 2) * 0.3 + band(col, 3, 1) * 0.15;
    },
  },
  {
    id: "hourglass", name: "沙漏",
    weight: (u, v, col, row) => {
      const edge = 0.22 + 0.72 * Math.abs(v);
      const shell = Math.abs(Math.abs(u) - edge);
      return (shell < 0.18 ? 1 : 0) - shell * 0.6 + band(col + row, 5, 2) * 0.2;
    },
  },
  {
    id: "stairs", name: "步步高升",
    weight: (_u, _v, col, row) => {
      const block = (Math.floor(col / 2) + Math.floor((row + (col % 4 >= 2 ? 1 : 0)) / 3)) % 2 === 0;
      return (block ? 1 : 0) + band(row, 5, 2) * 0.25 + band(col, 3, 1) * 0.15;
    },
  },
  {
    id: "cross", name: "十字镇炉",
    weight: (u, v, _col, row) => {
      const arm = Math.abs(u) < 0.28 || Math.abs(v) < 0.2;
      const border = Math.abs(u) > 0.82 || Math.abs(v) > 0.86;
      return (arm ? 1.1 : 0) + (border ? 0.95 : 0) + centeredBand(Math.abs(u), 0.5, 0.16) * 0.4 + band(row, 6, 2) * 0.15;
    },
  },
  {
    id: "twin-crescents", name: "双月牙",
    weight: (u, v, col, row) => {
      const curve = Math.abs(u) - (0.65 - 0.42 * Math.sin(Math.abs(v) * Math.PI * 0.72));
      return centeredBand(curve, 0.55, 0.25) - Math.abs(curve) * 0.25 + band(col * 2 + row, 8, 3) * 0.2;
    },
  },
  {
    id: "twin-towers", name: "双塔",
    weight: (u, _v, col, row) => {
      const edge = Math.abs(u) > 0.64 ? 1 : 0;
      return edge + (band(row, 6, 2) ? 0.8 : 0) + centeredBand(Math.abs(u), 0.5, 0.18) * 0.45 + band(col, 5, 1) * 0.12;
    },
  },
  {
    id: "flying-eaves", name: "飞檐",
    weight: (u, v, col, row) => {
      const roof = v + 0.55 - 0.42 * Math.abs(u);
      return centeredBand(roof, 0.42, 0.22) + band(row, 7, 2) * 0.45 + band(col, 5, 2) * 0.25;
    },
  },
  {
    id: "waves", name: "水波叠纹",
    weight: (u, v, col) => {
      const wave = Math.sin(v * 10 + Math.sin(u * 3) * 2.2);
      return (wave > 0 ? 1 : 0) + wave * 0.25 + band(col, 6, 2) * 0.25;
    },
  },
  {
    id: "coin", name: "铜钱方孔",
    weight: (u, v, col, row) => {
      const diamond = Math.abs(u) + Math.abs(v);
      return centeredBand(diamond, 0.55, 0.28) - Math.abs(diamond - 0.68) * 0.45 + band(col, 4, 1) * 0.25 + band(row, 5, 2) * 0.15;
    },
  },
  {
    id: "honeycomb", name: "蜂窝",
    weight: (_u, _v, col, row) => {
      const half = Math.floor(col / 2);
      const shiftedRow = row + (half % 2 ? 1 : -1) * 0.5;
      const cell = (Math.floor(shiftedRow / 3) + half) % 2 === 0;
      return (cell ? 1 : 0) + band(row, 4, 1) * 0.25 + band(col, 5, 2) * 0.15;
    },
  },
  {
    id: "meander", name: "回雷纹",
    weight: (_u, _v, col, row) => {
      const cell = (Math.floor(row / 2) + Math.floor(col / 3)) % 2 === 0;
      return (cell ? 1 : 0) + band((col % 6) + (row % 4), 4, 2) * 0.3 + band(row, 3, 1) * 0.15;
    },
  },
  {
    id: "mountain", name: "叠峦",
    weight: (u, v, col, row) => {
      const ridge = Math.sin(v * 13 + Math.abs(u) * 5);
      return (ridge > 0 ? 1 : 0) + ridge * 0.25 + band(col, 5, 2) * 0.25 + band(row, 4, 2) * 0.15;
    },
  },
  {
    id: "gatehouse", name: "城门",
    weight: (u, v, col, row) => {
      const border = Math.abs(u) > 0.72 || Math.abs(v) > 0.78;
      const merlon = (Math.abs(u) > 0.72 && band(col, 4, 2)) || (Math.abs(v) > 0.78 && band(row, 4, 2));
      const gate = Math.abs(u) < 0.24 && v > -0.05 && v < 0.55;
      return (border ? 1 : 0) + (merlon ? 0.55 : 0) + (gate ? 0.8 : 0) + centeredBand(v, 0.45, 0.15) * 0.3 + band(col + row, 5, 1) * 0.2;
    },
  },
  {
    id: "pinwheel", name: "风车",
    weight: (u, v) => {
      const angle = Math.atan2(v, u);
      const radius = Math.hypot(u, v);
      const arm = centeredBand(angle, Math.PI / 2, 0.8);
      return arm - radius * 0.2 + band(angle * 5 + radius * 7, 4, 2) * 0.3;
    },
  },
  {
    id: "lotus", name: "莲瓣",
    weight: (u, v, col) => {
      const petal = centeredBand(v - 0.15 - 0.52 * Math.cos(u * Math.PI * 1.5), 0.48, 0.27);
      return petal + centeredBand(v + 0.55 - 0.25 * Math.sin(u * 5), 0.4, 0.16) * 0.4 + band(col, 4, 1) * 0.2;
    },
  },
  {
    id: "hundred-rings", name: "百炼环",
    weight: (u, v, col, row) => {
      const radius = Math.hypot(u * 1.05, v * 1.15);
      const ripple = Math.sin(radius * 20);
      return (ripple > 0 ? 1 : 0) - Math.abs(radius - 0.7) * 0.25 + band(col + row, 5, 2) * 0.2;
    },
  },
  {
    id: "star", name: "星阵",
    weight: (u, v, col, row) => {
      const diagonal = Math.abs(Math.abs(u) - Math.abs(v)) < 0.22;
      const border = Math.abs(u) > 0.78 || Math.abs(v) > 0.82;
      return (diagonal ? 1 : 0) + (border ? 0.85 : 0) + band(col + row, 6, 2) * 0.2 + band(col, 5, 1) * 0.12;
    },
  },
  {
    id: "chains", name: "锁链",
    weight: (_u, _v, col, row) => {
      const chain = col + Math.round(3 * Math.sin(row * 0.9));
      return band(chain, 8, 4) + band(row, 5, 2) * 0.25 + band(col, 5, 1) * 0.15;
    },
  },
  {
    id: "dragon-scales", name: "龙鳞",
    weight: (_u, _v, col, row) => {
      const scallop = row * 0.9 + (col % 6 < 3 ? (col % 6) * 0.18 : -(5 - (col % 6)) * 0.18);
      return centeredBand(scallop, 5, 2.9) + band(col, 6, 2) * 0.2 + band(row, 4, 1) * 0.15;
    },
  },
  {
    id: "maze", name: "迷宫",
    weight: (_u, _v, col, row) => {
      const wall = row % 4 === 0 || row % 4 === 2;
      const open = wall ? (row % 4 === 0 ? col % 7 < 5 : col % 7 >= 2) : col % 9 < 2;
      return (open ? 1 : 0) + band(col + row, 7, 3) * 0.2 + band(col, 4, 1) * 0.12;
    },
  },
  {
    id: "final-furnace", name: "终局炉阵",
    weight: (u, v, col, row) => {
      const radius = Math.max(Math.abs(u), Math.abs(v));
      const ring = Math.sin(radius * 22) > 0;
      const border = Math.abs(u) > 0.82 || Math.abs(v) > 0.86;
      return (ring ? 1 : 0) + (border ? 0.5 : 0) + band(col + row, 6, 2) * 0.25 + band(col * 3 + row * 2, 7, 2) * 0.16;
    },
  },
];

function hashOrderId(id: string): number {
  let hash = 0;
  for (let index = 0; index < id.length; index++) hash = (hash * 31 + id.charCodeAt(index)) >>> 0;
  return hash;
}

export function getBrickPatternIndex(order: { id?: string; layoutIndex?: number; globalIndex?: number }): number {
  const raw = Number.isFinite(order.layoutIndex)
    ? Math.floor(order.layoutIndex as number)
    : Number.isFinite(order.globalIndex)
      ? Math.floor(order.globalIndex as number) - 1
      : hashOrderId(order.id ?? "furnace");
  return ((raw % BRICK_PATTERNS.length) + BRICK_PATTERNS.length) % BRICK_PATTERNS.length;
}

export function getBrickPatternForOrder(order: { id?: string; layoutIndex?: number; globalIndex?: number }): { index: number; pattern: BrickPatternDefinition } {
  const index = getBrickPatternIndex(order);
  return { index, pattern: BRICK_PATTERNS[index] };
}

export function getBrickPatternDifficulty(index: number): number {
  return Math.max(0, Math.min(1, index / Math.max(1, BRICK_PATTERNS.length - 1)));
}

/** Encountered heavy/eye rates rise with campaign progress; tests pin these values. */
export function getBrickTypeMix(index: number): { heavyChance: number; eyeChance: number } {
  const difficulty = getBrickPatternDifficulty(index);
  return { heavyChance: 0.22 + 0.24 * difficulty, eyeChance: 0.03 + 0.05 * difficulty };
}

export function orderBrickPatternCells(
  pattern: BrickPatternDefinition,
  cols: number,
  rows: number,
  options: BrickPatternOrderOptions = {},
): BrickPatternCell[] {
  const reserved = new Set(options.reserved ?? []);
  const gateRows = Math.floor(rows * 0.4);
  const cells: Array<BrickPatternCell & { weight: number }> = [];
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const u = (col - (cols - 1) / 2) / (cols / 2);
      const v = (row - (rows - 1) / 2) / (rows / 2);
      let weight = pattern.weight(u, v, col, row) + cellTexture(col, row) * 0.42;
      if (reserved.has(`${col}:${row}`)) weight -= 12;
      if (options.mold && options.layoutId === "gate" && (col === cols / 2 - 1 || col === cols / 2) && row < gateRows) weight -= 3.2;
      if (options.mold && options.layoutId === "spiral") {
        weight += Math.sin((col - cols / 2) * 0.55 + (row - rows / 2) * 0.42) * 0.7;
      }
      cells.push({ col, row, weight });
    }
  }
  cells.sort((left, right) => right.weight - left.weight || left.row - right.row || left.col - right.col);
  return cells.map(({ col, row }) => ({ col, row }));
}

export function brickPatternUsesMold(layoutId: string | null | undefined): boolean {
  return layoutId === "gate" || layoutId === "spiral";
}
