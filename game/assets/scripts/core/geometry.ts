export interface RectLike {
  x: number;
  y: number;
  width: number;
  height: number;
}

export function circleRectOverlap(cx: number, cy: number, radius: number, rect: RectLike): boolean {
  const closestX = Math.max(rect.x, Math.min(cx, rect.x + rect.width));
  const closestY = Math.max(rect.y, Math.min(cy, rect.y + rect.height));
  const dx = cx - closestX;
  const dy = cy - closestY;
  return dx * dx + dy * dy <= radius * radius;
}

export function pointInRect(px: number, py: number, rect: RectLike): boolean {
  return px >= rect.x && px <= rect.x + rect.width && py >= rect.y && py <= rect.y + rect.height;
}
