import { Color, Graphics, Label, Node, Size, UITransform, Vec3 } from "cc";
import { BUTTON_SIZE_SPEC, COMPONENT_SPEC, type ButtonSize } from "../theme/components";
import { V3_SEMANTIC_COLOR } from "../theme/semantic";
import { PIXEL_PALETTE, PIXEL_SPACE, PIXEL_STROKE } from "../theme/tokens";

export interface ButtonLayoutOverrides {
  fontSize?: number;
  paddingX?: number;
  gap?: number;
  iconSize?: number;
  /** 固定图标列中心（按钮本地坐标）；与 labelLeftX 同时提供时，图标和文字不再按文案宽度整体居中。 */
  iconX?: number;
  /** 固定文字列左边界（按钮本地坐标）。 */
  labelLeftX?: number;
}

export function measurePixelTextWidth(text: string, fontSize: number): number {
  let widest = 0;
  for (const line of text.split("\n")) {
    let units = 0;
    for (const char of line) units += (char.codePointAt(0) ?? 0) <= 0xff ? 0.56 : 1;
    widest = Math.max(widest, Math.ceil(units * fontSize));
  }
  return widest;
}

export function resolveButtonLayout(width: number, height: number, text: string, fontSize: number, hasIcon: boolean, size?: ButtonSize, overrides: ButtonLayoutOverrides = {}) {
  const resolvedSize: ButtonSize = size ?? (width <= 170 ? "dock" : height <= 76 ? "sm" : height <= 92 ? "md" : "lg");
  const spec = BUTTON_SIZE_SPEC[resolvedSize];
  const iconSize = hasIcon ? overrides.iconSize ?? spec.iconSize : 0;
  const gap = hasIcon ? overrides.gap ?? spec.gap : 0;
  const paddingX = overrides.paddingX ?? spec.paddingX;
  const fixedColumns = hasIcon && overrides.iconX !== undefined && overrides.labelLeftX !== undefined;
  const fixedLabelLeftX = fixedColumns ? overrides.labelLeftX! : 0;
  const fixedLabelWidth = fixedColumns ? Math.max(24, width / 2 - fixedLabelLeftX - paddingX) : 0;
  const maxTextWidth = fixedColumns
    ? fixedLabelWidth
    : Math.max(24, width - paddingX * 2 - iconSize - gap);
  let resolvedFontSize = Math.min(fontSize, overrides.fontSize ?? spec.fontSize);
  let textWidth = hasIcon ? measurePixelTextWidth(text, resolvedFontSize) : maxTextWidth;
  if (hasIcon && textWidth > maxTextWidth) {
    resolvedFontSize = Math.max(COMPONENT_SPEC.label.minFontSize, Math.floor(resolvedFontSize * maxTextWidth / textWidth));
    textWidth = measurePixelTextWidth(text, resolvedFontSize);
  }
  if (fixedColumns) {
    return {
      size: resolvedSize,
      fontSize: resolvedFontSize,
      iconSize,
      gap,
      textWidth,
      totalWidth: textWidth,
      iconX: overrides.iconX!,
      labelX: fixedLabelLeftX + fixedLabelWidth / 2,
      labelWidth: fixedLabelWidth,
    };
  }
  const totalWidth = hasIcon ? iconSize + gap + textWidth : textWidth;
  const startX = -totalWidth / 2;
  return {
    size: resolvedSize,
    fontSize: resolvedFontSize,
    iconSize,
    gap,
    textWidth,
    totalWidth,
    iconX: hasIcon ? startX + iconSize / 2 : 0,
    labelX: hasIcon ? startX + iconSize + gap + textWidth / 2 : 0,
    labelWidth: hasIcon ? textWidth + 4 : maxTextWidth,
  };
}

export type PixelTone = "panel" | "raised" | "primary" | "secondary" | "danger" | "disabled";
export type CompactControlTone = "brown" | "accent" | "paper" | "toast";

export interface PixelPanelOptions {
  selected?: boolean;
  disabled?: boolean;
  shadow?: boolean;
  tone?: PixelTone;
}

export interface PixelButtonOptions {
  tone?: PixelTone;
  pressed?: boolean;
  disabled?: boolean;
  selected?: boolean;
}

export interface PixelLabelOptions {
  fontSize?: number;
  color?: Color;
  width?: number;
  height?: number;
  font?: "title" | "body";
  overflow?: "none" | "shrink" | "wrap";
  align?: "left" | "center" | "right";
}

export function pixelColor(hex: string, alpha = 255): Color {
  const match = /^#?([0-9a-f]{6})$/i.exec(hex);
  if (!match) return new Color(255, 255, 255, alpha);
  const value = parseInt(match[1], 16);
  return new Color((value >> 16) & 255, (value >> 8) & 255, value & 255, alpha);
}

function toneColor(tone: PixelTone): string {
  if (tone === "primary") return V3_SEMANTIC_COLOR["v3.action.primary"];
  if (tone === "secondary") return V3_SEMANTIC_COLOR["v3.surface.paper"];
  if (tone === "danger") return V3_SEMANTIC_COLOR["v3.state.danger"];
  if (tone === "disabled") return V3_SEMANTIC_COLOR["v3.state.disabledSurface"];
  if (tone === "raised") return V3_SEMANTIC_COLOR["v3.surface.paperShade"];
  return V3_SEMANTIC_COLOR["v3.surface.paper"];
}

export function drawPixelPanel(g: Graphics, width: number, height: number, options: PixelPanelOptions = {}): void {
  const spec = COMPONENT_SPEC.panel;
  const left = -width / 2;
  const bottom = -height / 2;
  if (options.shadow !== false) {
    g.fillColor = pixelColor(V3_SEMANTIC_COLOR["v3.fx.shadow"]);
    g.rect(left + spec.shadowOffset, bottom - spec.shadowOffset, width, height);
    g.fill();
  }
  g.fillColor = pixelColor(options.disabled ? V3_SEMANTIC_COLOR["v3.state.disabledSurface"] : toneColor(options.tone ?? "panel"));
  g.rect(left, bottom, width, height);
  g.fill();
  g.strokeColor = pixelColor(options.selected ? V3_SEMANTIC_COLOR["v3.state.selected"] : V3_SEMANTIC_COLOR["v3.frame.wood"]);
  g.lineWidth = options.selected ? spec.stroke + 1 : spec.stroke;
  g.rect(left + 1, bottom + 1, width - 2, height - 2);
  g.stroke();
  g.strokeColor = pixelColor(V3_SEMANTIC_COLOR["v3.frame.woodDark"]);
  g.lineWidth = spec.innerStroke;
  g.rect(left + spec.inset, bottom + spec.inset, width - spec.inset * 2, height - spec.inset * 2);
  g.stroke();
}

export function drawPixelButton(g: Graphics, width: number, height: number, options: PixelButtonOptions = {}): void {
  const spec = COMPONENT_SPEC.button;
  const left = -width / 2;
  const bottom = -height / 2 + (options.pressed ? 3 : 0);
  const tone = options.disabled ? "disabled" : options.tone ?? "secondary";
  g.fillColor = pixelColor(V3_SEMANTIC_COLOR["v3.fx.shadow"]);
  g.roundRect(left + spec.shadowOffset, bottom - spec.shadowOffset, width, height, 8);
  g.fill();
  g.fillColor = pixelColor(toneColor(tone));
  g.roundRect(left, bottom, width, height, 8);
  g.fill();
  g.strokeColor = pixelColor(options.selected ? V3_SEMANTIC_COLOR["v3.state.selected"] : options.tone === "primary" ? V3_SEMANTIC_COLOR["v3.frame.wood"] : V3_SEMANTIC_COLOR["v3.frame.woodDark"]);
  g.lineWidth = options.selected ? spec.stroke + 1 : spec.stroke;
  g.roundRect(left + 1, bottom + 1, width - 2, height - 2, 7);
  g.stroke();
  if (!options.disabled) {
    g.fillColor = new Color(255, 248, 221, options.pressed ? 28 : 62);
    g.rect(left + 10, bottom + height - 10, width - 20, 3);
    g.fill();
  }
}

export function drawPixelCard(g: Graphics, width: number, height: number, selected: boolean, disabled: boolean, shadow = true): void {
  drawPixelPanel(g, width, height, { selected, disabled, tone: disabled ? "disabled" : "panel", shadow });
  if (selected) {
    g.fillColor = pixelColor(V3_SEMANTIC_COLOR["v3.state.selected"]);
    g.rect(-width / 2 + 10, -height / 2 + 10, 6, height - 20);
    g.fill();
  }
}

export function drawPixelProgress(g: Graphics, width: number, height: number, ratio: number, colorHex: string = V3_SEMANTIC_COLOR["v3.state.success"], x = 0, y = 0): void {
  const safeRatio = Math.max(0, Math.min(1, Number.isFinite(ratio) ? ratio : 0));
  const left = x - width / 2;
  const bottom = y - height / 2;
  g.fillColor = pixelColor(V3_SEMANTIC_COLOR["v3.fx.shadow"]);
  g.rect(left, bottom, width, height);
  g.fill();
  if (safeRatio > 0) {
    g.fillColor = pixelColor(colorHex);
    g.rect(left + 2, bottom + 2, Math.max(4, (width - 4) * safeRatio), height - 4);
    g.fill();
  }
  g.strokeColor = pixelColor(V3_SEMANTIC_COLOR["v3.frame.woodDark"]);
  g.lineWidth = PIXEL_STROKE.medium;
  g.rect(left, bottom, width, height);
  g.stroke();
}

export function drawPixelDockItem(g: Graphics, width: number, height: number, active: boolean): void {
  if (!active) return;
  g.fillColor = pixelColor(V3_SEMANTIC_COLOR["v3.action.primary"]);
  g.rect(-width / 2, -height / 2, width, height);
  g.fill();
  g.strokeColor = pixelColor(V3_SEMANTIC_COLOR["v3.frame.wood"]);
  g.lineWidth = PIXEL_STROKE.thick;
  g.rect(-width / 2 + 1, -height / 2 + 1, width - 2, height - 2);
  g.stroke();
}

/**
 * 小型闭合像素框：给页签、资源条、嵌在卡片里的短按钮使用。
 * 只组合炉城 v3 已登记色，不带大回纹，避免角饰侵占文字安全区。
 */
export function drawCompactFrame(
  g: Graphics,
  width: number,
  height: number,
  tone: CompactControlTone = "brown",
  pressed = false,
): void {
  const left = -width / 2;
  const bottom = -height / 2 + (pressed ? 2 : 0);
  const fillKey: keyof typeof V3_SEMANTIC_COLOR = tone === "accent"
    ? "v3.action.primaryShadow"
    : tone === "paper"
      ? "v3.surface.paper"
      : tone === "toast"
        ? "v3.frame.woodDeepest"
        : "v3.frame.woodDark";
  const lineKey: keyof typeof V3_SEMANTIC_COLOR = tone === "paper" ? "v3.frame.woodDark" : "v3.action.primaryHighlight";
  const pinKey: keyof typeof V3_SEMANTIC_COLOR = tone === "paper" ? "v3.frame.wood" : "v3.state.selected";
  if (tone !== "paper") {
    g.fillColor = pixelColor(V3_SEMANTIC_COLOR["v3.fx.shadow"]);
    g.rect(left + 4, bottom - 4, width, height);
    g.fill();
  }
  g.fillColor = pixelColor(V3_SEMANTIC_COLOR["v3.frame.woodDeepest"]);
  g.rect(left, bottom, width, height);
  g.fill();
  g.fillColor = pixelColor(V3_SEMANTIC_COLOR[fillKey]);
  g.rect(left + 3, bottom + 3, width - 6, height - 6);
  g.fill();
  g.strokeColor = pixelColor(V3_SEMANTIC_COLOR[lineKey]);
  g.lineWidth = 1;
  g.rect(left + 6, bottom + 6, width - 12, height - 12);
  g.stroke();
  const pin = 4;
  g.fillColor = pixelColor(V3_SEMANTIC_COLOR[pinKey]);
  for (const [px, py] of [
    [left + 4, bottom + 4],
    [left + width - 4 - pin, bottom + 4],
    [left + 4, bottom + height - 4 - pin],
    [left + width - 4 - pin, bottom + height - 4 - pin],
  ] as const) {
    g.rect(px, py, pin, pin);
    g.fill();
  }
}

export function createPixelLabel(parent: Node, text: string, x: number, y: number, options: PixelLabelOptions = {}): Label {
  const node = new Node("PixelLabel");
  node.parent = parent;
  node.setPosition(new Vec3(x, y, 0));
  const fontSize = options.fontSize ?? COMPONENT_SPEC.label.body;
  const width = options.width ?? 650;
  const height = options.height ?? fontSize + COMPONENT_SPEC.label.lineGap;
  node.addComponent(UITransform).contentSize = new Size(width, height);
  const label = node.addComponent(Label);
  label.string = text;
  label.fontSize = fontSize;
  label.lineHeight = fontSize + COMPONENT_SPEC.label.lineGap;
  label.color = options.color ?? pixelColor(V3_SEMANTIC_COLOR["v3.text.primary"]);
  label.horizontalAlign = options.align === "left" ? Label.HorizontalAlign.LEFT : options.align === "right" ? Label.HorizontalAlign.RIGHT : Label.HorizontalAlign.CENTER;
  label.verticalAlign = Label.VerticalAlign.CENTER;
  label.overflow = options.overflow === "none" ? Label.Overflow.NONE : options.overflow === "wrap" ? Label.Overflow.RESIZE_HEIGHT : Label.Overflow.SHRINK;
  return label;
}

export interface CoreDrawOptions {
  stage?: "intact" | "cracked" | "shattered";
  /** 0..1 累计伤害比例：裂纹阶段随伤害增加亮出更多裂纹。 */
  damage?: number;
  /** 击碎演出剩余生命 0..1（1=刚击碎，0=结束）。 */
  shatter?: number;
}

function clampCoreUnit(value: number): number {
  return Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0));
}

// 2026-12-18：标题战徽同款「熔岩火球」核心。深色岩壳板 + 熔岩旋涡 + 外圈火舌；裂纹与击碎为后两档状态。
const CORE_CRACK_PATHS: ReadonlyArray<ReadonlyArray<readonly [number, number]>> = [
  [[-0.92, 0.28], [-0.64, 0.2], [-0.52, 0.42], [-0.3, 0.3], [-0.18, 0.44]],
  [[0.92, 0.12], [0.62, 0.2], [0.54, -0.04], [0.34, 0.08], [0.22, -0.1]],
  [[-0.5, -0.78], [-0.36, -0.52], [-0.12, -0.46], [-0.18, -0.24], [0.04, -0.2]],
  [[0.12, 0.92], [0.22, 0.64], [0.02, 0.54], [0.12, 0.34]],
  [[0.82, -0.42], [0.58, -0.36], [0.46, -0.58], [0.24, -0.5]],
  [[-0.94, -0.12], [-0.7, -0.2], [-0.58, -0.02], [-0.36, -0.12]],
  [[0.62, 0.66], [0.44, 0.52], [0.5, 0.32], [0.3, 0.24]],
];

function drawCoreFlameRing(g: Graphics, x: number, y: number, radius: number, time: number, strength: number): void {
  g.fillColor = new Color(255, 140, 54, Math.round(36 * strength));
  g.circle(x, y, radius * 1.5);
  g.fill();
  g.fillColor = new Color(255, 196, 96, Math.round(28 * strength));
  g.circle(x, y, radius * 1.27);
  g.fill();
  const layerTongues = [10, 9, 7] as const;
  for (let layer = 0; layer < 3; layer++) {
    const tongues = layerTongues[layer];
    const color = layer === 0
      ? new Color(168, 82, 42, Math.round(180 * strength))
      : layer === 1
        ? new Color(217, 120, 54, Math.round(205 * strength))
        : new Color(242, 163, 58, Math.round(225 * strength));
    const lengthScale = layer === 0 ? 1 : layer === 1 ? 0.7 : 0.44;
    const baseRadius = radius * (layer === 0 ? 0.96 : layer === 1 ? 0.9 : 0.84);
    const direction = layer % 2 === 0 ? 1 : -1;
    for (let i = 0; i < tongues; i++) {
      const jitter = Math.sin(i * 12.9898 + layer * 4.7) * 0.16;
      const angle = (i / tongues) * Math.PI * 2 + jitter + time * 0.3 * direction + layer * 0.4;
      const flicker = 0.68 + 0.32 * Math.sin(time * 6.4 + i * 1.9 + layer * 1.3);
      const length = radius * (0.32 + 0.22 * Math.abs(Math.sin(i * 7.13 + layer * 2.3 + time * 0.9))) * lengthScale * flicker;
      const half = (Math.PI / tongues) * (layer === 0 ? 0.56 : 0.5);
      const sway = Math.sin(time * 5.2 + i * 1.3 + layer) * radius * 0.09;
      const shoulderR = baseRadius + length * 0.42;
      const tipR = baseRadius + length;
      const tipX = x + Math.cos(angle) * tipR - Math.sin(angle) * sway;
      const tipY = y + Math.sin(angle) * tipR + Math.cos(angle) * sway;
      g.fillColor = color;
      // 叶片形火舌：底部收窄、中段鼓起、尖端带摆动，比直三角更接近火焰。
      g.moveTo(x + Math.cos(angle - half) * baseRadius, y + Math.sin(angle - half) * baseRadius);
      g.lineTo(x + Math.cos(angle - half * 0.72) * shoulderR, y + Math.sin(angle - half * 0.72) * shoulderR);
      g.lineTo(tipX, tipY);
      g.lineTo(x + Math.cos(angle + half * 0.72) * shoulderR, y + Math.sin(angle + half * 0.72) * shoulderR);
      g.lineTo(x + Math.cos(angle + half) * baseRadius, y + Math.sin(angle + half) * baseRadius);
      g.close();
      g.fill();
    }
  }
}

function drawLavaCoreBody(g: Graphics, x: number, y: number, radius: number, time: number, cracked: boolean, damage: number): void {
  const R = radius;
  const pulse = 0.5 + 0.5 * Math.sin(time * 3.4);
  drawCoreFlameRing(g, x, y, R * (1.03 + pulse * 0.02), time, cracked ? 0.9 : 1);

  // 1) 熔岩球体：由外到内逐层提亮，最里层为白热旋涡核心。
  g.fillColor = new Color(122, 46, 22, 255);
  g.circle(x, y, R);
  g.fill();
  g.fillColor = new Color(168, 82, 42, 255);
  g.circle(x, y, R * 0.9);
  g.fill();
  g.fillColor = new Color(217, 120, 54, 255);
  g.circle(x, y, R * 0.78);
  g.fill();
  g.fillColor = new Color(242, 163, 58, 255);
  g.circle(x, y, R * 0.62);
  g.fill();
  const coreRadius = R * (0.34 + pulse * 0.03);
  g.fillColor = new Color(255, 226, 163, 255);
  g.circle(x, y, coreRadius);
  g.fill();
  g.fillColor = new Color(255, 247, 218, 255);
  g.circle(x, y, coreRadius * 0.52);
  g.fill();

  // 2) 深色岩壳板：7 块环绕、留出熔岩缝与中心旋涡孔，缓慢转动。
  const plateCount = 7;
  const spin = time * 0.22;
  for (let i = 0; i < plateCount; i++) {
    const base = (i / plateCount) * Math.PI * 2 + spin;
    const half = Math.PI / plateCount - (0.24 + 0.02 * Math.sin(i * 2.1)) / 2;
    const inner = R * (0.4 + 0.03 * Math.sin(i * 1.7));
    const outer = R * (0.93 + 0.025 * Math.cos(i * 1.3));
    g.fillColor = new Color(40, 25, 18, 255);
    g.moveTo(x + Math.cos(base - half) * outer, y + Math.sin(base - half) * outer);
    for (let s = 1; s <= 6; s++) {
      const a = base - half + (half * 2) * (s / 6);
      g.lineTo(x + Math.cos(a) * outer, y + Math.sin(a) * outer);
    }
    for (let s = 6; s >= 0; s--) {
      const a = base - half + (half * 2) * (s / 6);
      g.lineTo(x + Math.cos(a) * inner, y + Math.sin(a) * inner);
    }
    g.close();
    g.fill();
  }
  // 岩壳受光边与暗部层次。
  g.strokeColor = new Color(255, 226, 163, 58);
  g.lineWidth = 2.4;
  g.arc(x, y, R * 0.82, Math.PI * 0.64, Math.PI * 1.06, false);
  g.stroke();
  g.strokeColor = new Color(18, 11, 9, 150);
  g.lineWidth = 2;
  g.arc(x, y, R * 0.96, Math.PI * 0.08, Math.PI * 0.62, false);
  g.stroke();

  // 3) 中心熔岩旋涡：三条螺旋亮纹 + 少量飞溅熔滴。
  const swirlSpin = spin * 2.4 + time * 0.5;
  for (let arm = 0; arm < 3; arm++) {
    const start = arm * (Math.PI * 2 / 3) + swirlSpin;
    g.strokeColor = arm === 1 ? new Color(255, 236, 186, 235) : new Color(255, 178, 74, 235);
    g.lineWidth = Math.max(2.2, R * 0.075);
    for (let s = 0; s <= 10; s++) {
      const t = s / 10;
      const angle = start + t * 1.55;
      const rr = R * (0.16 + 0.34 * t);
      const px = x + Math.cos(angle) * rr;
      const py = y + Math.sin(angle) * rr;
      if (s === 0) g.moveTo(px, py);
      else g.lineTo(px, py);
    }
    g.stroke();
  }
  for (let i = 0; i < 4; i++) {
    const a = time * 0.7 + i * 1.7;
    const rr = R * (0.56 + 0.05 * Math.sin(time * 2.3 + i));
    g.fillColor = new Color(255, 226, 163, 210);
    g.circle(x + Math.cos(a) * rr, y + Math.sin(a) * rr, Math.max(1.2, R * 0.045));
    g.fill();
  }

  // 4) 裂纹状态：深色裂口 + 熔岩亮线，随累计伤害从 2 条逐步增加到 5 条，保持克制不遮住中心旋涡。
  if (cracked) drawCoreCrackOverlay(g, x, y, R, damage, time);
}

/** 2026-12-18：炉心裂纹覆盖层（可单独画在贴图核心上层）。随累计伤害从 2 条递增到 5 条。 */
export function drawCoreCrackOverlay(g: Graphics, x: number, y: number, radius: number, damage: number, time: number): void {
  const R = radius;
  const visibleCracks = Math.min(CORE_CRACK_PATHS.length, 2 + Math.floor(clampCoreUnit(damage) * 3.4));
  const flicker = 0.84 + 0.16 * Math.sin(time * 7.5);
  for (let c = 0; c < visibleCracks; c++) {
    const path = CORE_CRACK_PATHS[c];
    g.strokeColor = new Color(18, 11, 8, 225);
    g.lineWidth = Math.max(2.6, R * 0.085);
    for (let i = 0; i < path.length; i++) {
      const px = x + path[i][0] * R;
      const py = y + path[i][1] * R;
      if (i === 0) g.moveTo(px, py);
      else g.lineTo(px, py);
    }
    g.stroke();
    g.strokeColor = c % 2 === 0
      ? new Color(255, 176, 78, Math.round(235 * flicker))
      : new Color(255, 214, 128, Math.round(225 * flicker));
    g.lineWidth = Math.max(1.4, R * 0.045);
    for (let i = 0; i < path.length; i++) {
      const px = x + path[i][0] * R;
      const py = y + path[i][1] * R;
      if (i === 0) g.moveTo(px, py);
      else g.lineTo(px, py);
    }
    g.stroke();
  }
}

function drawShatteredCore(g: Graphics, x: number, y: number, radius: number, time: number, life: number): void {
  const fade = clampCoreUnit(life);
  if (fade <= 0) return;
  const R = radius;
  const t = 1 - fade;
  const alpha = Math.round(255 * clampCoreUnit(fade * 1.6));
  // 爆散冲击环。
  g.strokeColor = new Color(255, 196, 104, Math.round(190 * fade));
  g.lineWidth = 3.5 * fade + 1;
  g.circle(x, y, R * (0.95 + 0.85 * t));
  g.stroke();
  // 中心残余火光（快速熄灭）。
  if (fade > 0.45) {
    const glow = (fade - 0.45) / 0.55;
    g.fillColor = new Color(255, 140, 54, Math.round(72 * glow));
    g.circle(x, y, R * (0.62 + 0.26 * glow));
    g.fill();
    g.fillColor = new Color(255, 214, 140, Math.round(105 * glow));
    g.circle(x, y, R * 0.24 * glow);
    g.fill();
  }
  // 崩飞的深色岩壳碎片（带熔岩亮边）。
  const shards: ReadonlyArray<{ angle: number; dist: number; size: number; spin: number }> = [
    { angle: -0.7, dist: 1.15, size: 0.44, spin: 0.5 },
    { angle: 2.2, dist: 1.2, size: 0.4, spin: -0.7 },
    { angle: 4.0, dist: 1.12, size: 0.36, spin: 0.9 },
    { angle: 1.1, dist: 1.5, size: 0.24, spin: 0.3 },
    { angle: 3.2, dist: 1.56, size: 0.22, spin: -0.4 },
    { angle: 5.3, dist: 1.46, size: 0.24, spin: 0.7 },
    { angle: 5.9, dist: 1.05, size: 0.3, spin: -0.6 },
  ];
  const localPoints: ReadonlyArray<readonly [number, number]> = [
    [-0.9, -0.35], [0.1, -0.85], [0.95, -0.1], [0.55, 0.8], [-0.5, 0.62],
  ];
  for (const shard of shards) {
    const distance = R * (0.25 + shard.dist * (0.35 + 0.85 * t));
    const cx = x + Math.cos(shard.angle) * distance;
    const cy = y + Math.sin(shard.angle) * distance;
    const s = R * shard.size;
    const rot = shard.spin + t * 2.1 * Math.sign(shard.spin);
    const cos = Math.cos(rot);
    const sin = Math.sin(rot);
    g.fillColor = new Color(44, 27, 19, alpha);
    for (let i = 0; i < localPoints.length; i++) {
      const lx = localPoints[i][0] * s;
      const ly = localPoints[i][1] * s;
      const px = cx + lx * cos - ly * sin;
      const py = cy + lx * sin + ly * cos;
      if (i === 0) g.moveTo(px, py);
      else g.lineTo(px, py);
    }
    g.close();
    g.fill();
    g.strokeColor = new Color(242, 140, 58, Math.round(210 * fade));
    g.lineWidth = 2;
    g.moveTo(cx - s * 0.55, cy - s * 0.2);
    g.lineTo(cx + s * 0.3, cy + s * 0.25);
    g.stroke();
  }
  // 飞散火星。
  for (let i = 0; i < 10; i++) {
    const a = i * 2.399 + 0.4 + Math.sin(time * 3 + i) * 0.08;
    const d = R * (0.8 + 1.5 * t) * (0.8 + (i % 3) * 0.25);
    g.fillColor = new Color(255, i % 2 === 0 ? 226 : 170, i % 2 === 0 ? 163 : 80, Math.round(225 * fade));
    g.circle(x + Math.cos(a) * d, y + Math.sin(a) * d, Math.max(1.2, R * 0.055 * fade));
    g.fill();
  }
}

export function drawPixelCore(g: Graphics, x: number, y: number, radius: number, time: number, defeated = false, options: CoreDrawOptions = {}): void {
  const stage = options.stage ?? (defeated ? "shattered" : "intact");
  if (stage === "shattered") {
    drawShatteredCore(g, x, y, radius, time, clampCoreUnit(options.shatter ?? 1));
    return;
  }
  drawLavaCoreBody(g, x, y, radius, time, stage === "cracked", clampCoreUnit(options.damage ?? 0));
}

export function drawPixelBall(g: Graphics, x: number, y: number, radius: number, hot: boolean, ringHex: string = V3_SEMANTIC_COLOR["v3.state.success"]): void {
  const ring = pixelColor(hot ? V3_SEMANTIC_COLOR["v3.action.primaryHighlight"] : ringHex);
  // 2026-12-17：初始无皮肤球保持朴素（普通状态不画外圈柔光），只有白热时才发亮。
  if (hot) {
    g.fillColor = new Color(ring.r, ring.g, ring.b, 28);
    g.circle(x, y, radius + 6);
    g.fill();
  }
  g.fillColor = pixelColor(PIXEL_PALETTE.black);
  g.circle(x, y, radius + 3);
  g.fill();
  g.fillColor = pixelColor(PIXEL_PALETTE.white);
  g.circle(x, y, radius);
  g.fill();
  g.strokeColor = ring;
  g.lineWidth = 2;
  g.circle(x, y, radius + 4);
  g.stroke();
}

export const PIXEL_LAYOUT = {
  safeX: COMPONENT_SPEC.screen.safeX,
  contentWidth: COMPONENT_SPEC.screen.width - COMPONENT_SPEC.screen.safeX * 2,
  gap: PIXEL_SPACE.lg,
} as const;
