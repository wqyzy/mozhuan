import { Color, Graphics, Label, Node, Size, UITransform, Vec3 } from "cc";
import { BUTTON_SIZE_SPEC, COMPONENT_SPEC, type ButtonSize } from "../theme/components";
import { SEMANTIC_COLOR } from "../theme/semantic";
import { PIXEL_PALETTE, PIXEL_SPACE, PIXEL_STROKE } from "../theme/tokens";

export function measurePixelTextWidth(text: string, fontSize: number): number {
  let units = 0;
  for (const char of text) units += (char.codePointAt(0) ?? 0) <= 0xff ? 0.56 : 1;
  return Math.ceil(units * fontSize);
}

export function resolveButtonLayout(width: number, height: number, text: string, fontSize: number, hasIcon: boolean, size?: ButtonSize) {
  const resolvedSize: ButtonSize = size ?? (width <= 170 ? "dock" : height <= 76 ? "sm" : height <= 92 ? "md" : "lg");
  const spec = BUTTON_SIZE_SPEC[resolvedSize];
  const iconSize = hasIcon ? spec.iconSize : 0;
  const gap = hasIcon ? spec.gap : 0;
  const maxTextWidth = Math.max(24, width - spec.paddingX * 2 - iconSize - gap);
  let resolvedFontSize = Math.min(fontSize, spec.fontSize);
  let textWidth = hasIcon ? measurePixelTextWidth(text, resolvedFontSize) : maxTextWidth;
  if (hasIcon && textWidth > maxTextWidth) {
    resolvedFontSize = Math.max(14, Math.floor(resolvedFontSize * maxTextWidth / textWidth));
    textWidth = measurePixelTextWidth(text, resolvedFontSize);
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
  if (tone === "primary") return SEMANTIC_COLOR["action.primary"];
  if (tone === "secondary") return SEMANTIC_COLOR["action.secondary"];
  if (tone === "danger") return SEMANTIC_COLOR["state.danger"];
  if (tone === "disabled") return SEMANTIC_COLOR["state.disabled"];
  if (tone === "raised") return SEMANTIC_COLOR["surface.raised"];
  return SEMANTIC_COLOR["surface.panel"];
}

export function drawPixelPanel(g: Graphics, width: number, height: number, options: PixelPanelOptions = {}): void {
  const spec = COMPONENT_SPEC.panel;
  const left = -width / 2;
  const bottom = -height / 2;
  if (options.shadow !== false) {
    g.fillColor = pixelColor(SEMANTIC_COLOR["shadow.pixel"]);
    g.rect(left + spec.shadowOffset, bottom - spec.shadowOffset, width, height);
    g.fill();
  }
  g.fillColor = pixelColor(options.disabled ? SEMANTIC_COLOR["state.disabled"] : toneColor(options.tone ?? "panel"));
  g.rect(left, bottom, width, height);
  g.fill();
  g.strokeColor = pixelColor(options.selected ? SEMANTIC_COLOR["state.selected"] : SEMANTIC_COLOR["border.frame"]);
  g.lineWidth = options.selected ? spec.stroke + 1 : spec.stroke;
  g.rect(left + 1, bottom + 1, width - 2, height - 2);
  g.stroke();
  g.strokeColor = pixelColor(SEMANTIC_COLOR["border.subtle"]);
  g.lineWidth = spec.innerStroke;
  g.rect(left + spec.inset, bottom + spec.inset, width - spec.inset * 2, height - spec.inset * 2);
  g.stroke();
}

export function drawPixelButton(g: Graphics, width: number, height: number, options: PixelButtonOptions = {}): void {
  const spec = COMPONENT_SPEC.button;
  const left = -width / 2;
  const bottom = -height / 2 + (options.pressed ? 3 : 0);
  const tone = options.disabled ? "disabled" : options.tone ?? "secondary";
  g.fillColor = pixelColor(SEMANTIC_COLOR["shadow.pixel"]);
  g.roundRect(left + spec.shadowOffset, bottom - spec.shadowOffset, width, height, 8);
  g.fill();
  g.fillColor = pixelColor(toneColor(tone));
  g.roundRect(left, bottom, width, height, 8);
  g.fill();
  g.strokeColor = pixelColor(options.selected ? SEMANTIC_COLOR["state.selected"] : options.tone === "primary" ? SEMANTIC_COLOR["border.frame"] : SEMANTIC_COLOR["border.subtle"]);
  g.lineWidth = options.selected ? spec.stroke + 1 : spec.stroke;
  g.roundRect(left + 1, bottom + 1, width - 2, height - 2, 7);
  g.stroke();
  if (!options.disabled) {
    g.fillColor = new Color(255, 248, 221, options.pressed ? 28 : 62);
    g.rect(left + 10, bottom + height - 10, width - 20, 3);
    g.fill();
  }
}

export function drawPixelCard(g: Graphics, width: number, height: number, selected: boolean, disabled: boolean): void {
  drawPixelPanel(g, width, height, { selected, disabled, tone: disabled ? "disabled" : "panel", shadow: true });
  if (selected) {
    g.fillColor = pixelColor(SEMANTIC_COLOR["state.selected"]);
    g.rect(-width / 2 + 10, -height / 2 + 10, 6, height - 20);
    g.fill();
  }
}

export function drawPixelProgress(g: Graphics, width: number, height: number, ratio: number, colorHex: string = SEMANTIC_COLOR["state.success"], x = 0, y = 0): void {
  const safeRatio = Math.max(0, Math.min(1, Number.isFinite(ratio) ? ratio : 0));
  const left = x - width / 2;
  const bottom = y - height / 2;
  g.fillColor = pixelColor(SEMANTIC_COLOR["shadow.pixel"]);
  g.rect(left, bottom, width, height);
  g.fill();
  if (safeRatio > 0) {
    g.fillColor = pixelColor(colorHex);
    g.rect(left + 2, bottom + 2, Math.max(4, (width - 4) * safeRatio), height - 4);
    g.fill();
  }
  g.strokeColor = pixelColor(SEMANTIC_COLOR["border.subtle"]);
  g.lineWidth = PIXEL_STROKE.medium;
  g.rect(left, bottom, width, height);
  g.stroke();
}

export function drawPixelDockItem(g: Graphics, width: number, height: number, active: boolean): void {
  if (!active) return;
  g.fillColor = pixelColor(SEMANTIC_COLOR["action.primary"]);
  g.rect(-width / 2, -height / 2, width, height);
  g.fill();
  g.strokeColor = pixelColor(SEMANTIC_COLOR["border.frame"]);
  g.lineWidth = PIXEL_STROKE.thick;
  g.rect(-width / 2 + 1, -height / 2 + 1, width - 2, height - 2);
  g.stroke();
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
  label.color = options.color ?? pixelColor(SEMANTIC_COLOR["text.primary"]);
  label.horizontalAlign = options.align === "left" ? Label.HorizontalAlign.LEFT : options.align === "right" ? Label.HorizontalAlign.RIGHT : Label.HorizontalAlign.CENTER;
  label.verticalAlign = Label.VerticalAlign.CENTER;
  label.overflow = options.overflow === "none" ? Label.Overflow.NONE : options.overflow === "wrap" ? Label.Overflow.RESIZE_HEIGHT : Label.Overflow.SHRINK;
  return label;
}

export function drawPixelCore(g: Graphics, x: number, y: number, radius: number, time: number, defeated = false): void {
  const pulse = 0.5 + 0.5 * Math.sin(time * 3.2);
  const outer = radius * (1.02 + pulse * 0.06);
  g.fillColor = new Color(7, 24, 27, 235);
  g.circle(x, y, outer + 8);
  g.fill();
  g.strokeColor = pixelColor(SEMANTIC_COLOR["border.frame"]);
  g.lineWidth = 4;
  g.circle(x, y, outer + 4);
  g.stroke();
  g.fillColor = pixelColor(defeated ? SEMANTIC_COLOR["state.disabled"] : SEMANTIC_COLOR["action.primary"]);
  g.circle(x, y, radius);
  g.fill();
  g.strokeColor = pixelColor(SEMANTIC_COLOR["state.warning"]);
  g.lineWidth = 3;
  g.circle(x, y, radius * 0.72);
  g.stroke();
  g.fillColor = pixelColor(SEMANTIC_COLOR["state.warning"]);
  g.circle(x, y, radius * 0.48);
  g.fill();
  g.fillColor = pixelColor(PIXEL_PALETTE.white);
  g.circle(x, y, radius * 0.2);
  g.fill();
}

export function drawPixelBall(g: Graphics, x: number, y: number, radius: number, hot: boolean, ringHex = SEMANTIC_COLOR["state.success"]): void {
  const ring = pixelColor(hot ? SEMANTIC_COLOR["fx.overdrive"] : ringHex);
  g.fillColor = new Color(ring.r, ring.g, ring.b, 28);
  g.circle(x, y, radius + 6);
  g.fill();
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
