export interface RectLike {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface PointLike {
  x: number;
  y: number;
}

export interface CircleRectHit {
  /** Sweep fraction in [0, 1]. */
  time: number;
  x: number;
  y: number;
  /** Outward contact normal. */
  nx: number;
  ny: number;
  /** Circle/rectangle overlap depth at the contact. */
  penetration: number;
}

export function pointInRect(px: number, py: number, rect: RectLike): boolean {
  return px >= rect.x && px <= rect.x + rect.width && py >= rect.y && py <= rect.y + rect.height;
}

export function circleRectOverlap(cx: number, cy: number, radius: number, rect: RectLike): boolean {
  if (![cx, cy, radius, rect.x, rect.y, rect.width, rect.height].every(Number.isFinite) || radius < 0) return false;
  const closestX = Math.max(rect.x, Math.min(cx, rect.x + rect.width));
  const closestY = Math.max(rect.y, Math.min(cy, rect.y + rect.height));
  const dx = cx - closestX;
  const dy = cy - closestY;
  return dx * dx + dy * dy <= radius * radius;
}

/**
 * Conservative scalar broadphase for a swept circle. The segment AABB is
 * expanded by the radius, so a false result guarantees the exact sweep cannot
 * hit the rectangle. Inputs are expected to be finite with a non-negative radius.
 */
export function sweptCircleRectAabbOverlap(
  prevX: number,
  prevY: number,
  currentX: number,
  currentY: number,
  radius: number,
  rectX: number,
  rectY: number,
  rectWidth: number,
  rectHeight: number,
): boolean {
  const minX = (prevX < currentX ? prevX : currentX) - radius;
  const maxX = (prevX < currentX ? currentX : prevX) + radius;
  const minY = (prevY < currentY ? prevY : currentY) - radius;
  const maxY = (prevY < currentY ? currentY : prevY) + radius;
  return minX <= rectX + rectWidth && maxX >= rectX && minY <= rectY + rectHeight && maxY >= rectY;
}

/** Resolve a current overlap using the nearest outward rectangle normal. */
export function circleRectContact(cx: number, cy: number, radius: number, rect: RectLike): CircleRectHit | null {
  if (!circleRectOverlap(cx, cy, radius, rect)) return null;
  if (pointInRect(cx, cy, rect)) {
    const distances = [
      { value: cx - rect.x, nx: -1, ny: 0 },
      { value: rect.x + rect.width - cx, nx: 1, ny: 0 },
      { value: cy - rect.y, nx: 0, ny: -1 },
      { value: rect.y + rect.height - cy, nx: 0, ny: 1 },
    ];
    distances.sort((a, b) => a.value - b.value);
    const nearest = distances[0];
    return { time: 0, x: cx, y: cy, nx: nearest.nx, ny: nearest.ny, penetration: radius + nearest.value };
  }
  const closestX = Math.max(rect.x, Math.min(cx, rect.x + rect.width));
  const closestY = Math.max(rect.y, Math.min(cy, rect.y + rect.height));
  const dx = cx - closestX;
  const dy = cy - closestY;
  const distance = Math.hypot(dx, dy);
  if (distance > 0) {
    return { time: 0, x: cx, y: cy, nx: dx / distance, ny: dy / distance, penetration: radius - distance };
  }
  // A centre exactly on an edge still needs a stable outward normal.
  return circleRectContact(cx + 0.0001, cy + 0.0001, radius, rect);
}

/**
 * Continuous circle-versus-rectangle sweep. The rectangle is expanded by the
 * circle radius; slab entry identifies the first contact and its outward normal.
 */
export function sweepCircleRect(prev: PointLike, current: PointLike, radius: number, rect: RectLike): CircleRectHit | null {
  if (![prev.x, prev.y, current.x, current.y, radius, rect.x, rect.y, rect.width, rect.height].every(Number.isFinite) || radius < 0) return null;
  const initial = circleRectContact(prev.x, prev.y, radius, rect);
  if (initial) return initial;

  const minX = rect.x - radius;
  const maxX = rect.x + rect.width + radius;
  const minY = rect.y - radius;
  const maxY = rect.y + rect.height + radius;
  const dx = current.x - prev.x;
  const dy = current.y - prev.y;
  let entryX = -Infinity;
  let exitX = Infinity;
  let entryY = -Infinity;
  let exitY = Infinity;

  if (Math.abs(dx) < 1e-12) {
    if (prev.x < minX || prev.x > maxX) return null;
  } else {
    const a = (minX - prev.x) / dx;
    const b = (maxX - prev.x) / dx;
    entryX = Math.min(a, b);
    exitX = Math.max(a, b);
  }
  if (Math.abs(dy) < 1e-12) {
    if (prev.y < minY || prev.y > maxY) return null;
  } else {
    const a = (minY - prev.y) / dy;
    const b = (maxY - prev.y) / dy;
    entryY = Math.min(a, b);
    exitY = Math.max(a, b);
  }

  const entry = Math.max(entryX, entryY);
  const exit = Math.min(exitX, exitY);
  if (entry > exit || entry < 0 || entry > 1) return null;
  const x = prev.x + dx * entry;
  const y = prev.y + dy * entry;
  let nx = 0;
  let ny = 0;
  if (entryX > entryY) nx = dx > 0 ? -1 : 1;
  else ny = dy > 0 ? -1 : 1;
  const contact = circleRectContact(x, y, radius, rect);
  return {
    time: entry,
    x,
    y,
    nx: contact?.nx ?? nx,
    ny: contact?.ny ?? ny,
    penetration: contact?.penetration ?? 0,
  };
}

export function reflectVelocity(vx: number, vy: number, nx: number, ny: number): { vx: number; vy: number } {
  const dot = vx * nx + vy * ny;
  return { vx: vx - 2 * dot * nx, vy: vy - 2 * dot * ny };
}
