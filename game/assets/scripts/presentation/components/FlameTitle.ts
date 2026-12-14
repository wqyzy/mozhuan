import { Font, Graphics, Label, Node } from "cc";
import { PIXEL_FONT, PIXEL_SPACE, PIXEL_STROKE, TITLE_FLAME_RECIPE } from "../theme/tokens";
import { createPixelLabel, measurePixelTextWidth, pixelColor } from "./PixelUI";

/** 开场标题“炉火不熄”：金色叠字 + 背后跳动的火舌。颜色、字号、描边全部取自规格锁定表。 */

const FLAME_FRAMES_PER_SECOND = 12;

/** 标题字体把字画得比文字框中心偏下，这个数把字挪回节点中心（按实际渲染测得）。 */
const GLYPH_CENTER_OFFSET_Y = 0;

const FLAME_LAYERS = [
  { color: TITLE_FLAME_RECIPE.flameOuter, height: 1, width: 1 },
  { color: TITLE_FLAME_RECIPE.flame, height: 0.94, width: 0.86 },
  { color: TITLE_FLAME_RECIPE.flameInner, height: 0.66, width: 0.56 },
  { color: TITLE_FLAME_RECIPE.flameCore, height: 0.36, width: 0.3 },
] as const;

/** [横向位置（相对字宽的一半）, 火舌宽（×字号）, 火舌高（×字号）]；高低宽窄错开，彼此搭成一片火。 */
const TONGUE_LAYOUT: ReadonlyArray<readonly [number, number, number]> = [
  [-1.2, 0.5, 0.6], [-0.98, 0.78, 1], [-0.74, 0.9, 1.35], [-0.5, 0.76, 0.9], [-0.26, 1.05, 1.6],
  [0, 0.86, 1.15], [0.26, 1.1, 1.8], [0.5, 0.8, 1], [0.74, 0.92, 1.4], [0.98, 0.76, 0.82], [1.2, 0.5, 0.56],
];

const EMBER_COUNT = 8;

interface Tongue { x: number; width: number; height: number; phase: number }

/** 火舌从底到尖的半宽比例：下三分之一最宽，往上收成略圆的尖。 */
function flameProfile(u: number): number {
  return Math.pow(Math.sin(Math.PI * Math.pow(u, 0.62)), 0.9);
}

/** 0–1 的来回摆动，只由时间决定，同一时刻画面总是一样的。 */
function flicker(time: number, phase: number): number {
  const value = 0.62 * Math.sin(time * 8.3 + phase) + 0.38 * Math.sin(time * 13.7 + phase * 2.1);
  return 0.5 + 0.5 * Math.max(-1, Math.min(1, value));
}

function swayOf(time: number, phase: number): number {
  return 0.6 * Math.sin(time * 5.1 + phase * 1.3) + 0.4 * Math.sin(time * 9.7 + phase * 0.7);
}

export class FlameTitle {
  readonly node: Node;
  private readonly flames: Graphics;
  private readonly embers: Graphics;
  private readonly tongues: Tongue[];
  private readonly textWidth: number;
  private readonly fontSize: number;
  private readonly baseY: number;
  private lastFrame = -1;

  constructor(parent: Node, text: string, x: number, y: number, font: Font | null) {
    this.fontSize = PIXEL_FONT.display;
    this.textWidth = measurePixelTextWidth(text, this.fontSize);
    this.baseY = -this.fontSize * 0.2;
    this.node = new Node("FlameTitle");
    this.node.parent = parent;
    this.node.setPosition(x, y, 0);
    const half = this.textWidth / 2;
    this.flames = this.addGraphics("FlameTitleFlames");
    this.embers = this.addGraphics("FlameTitleEmbers");
    this.tongues = TONGUE_LAYOUT.map(([offset, width, height], index) => ({
      x: offset * half,
      width: width * this.fontSize,
      height: height * this.fontSize,
      phase: index * 1.9,
    }));

    // 叠字做描边与金边：只用普通文字层，不依赖引擎的描边功能。
    const radius = PIXEL_STROKE.frame;
    const outline: ReadonlyArray<readonly [number, number]> = [
      [radius, 0], [-radius, 0], [0, radius], [0, -radius],
      [radius - 1, radius - 1], [radius - 1, 1 - radius], [1 - radius, radius - 1], [1 - radius, 1 - radius],
    ];
    for (const [dx, dy] of outline) this.addTextLayer(text, font, dx, dy, TITLE_FLAME_RECIPE.outline);
    this.addTextLayer(text, font, 0, -PIXEL_STROKE.thick, TITLE_FLAME_RECIPE.shade);
    this.addTextLayer(text, font, 0, -PIXEL_STROKE.thin, TITLE_FLAME_RECIPE.lowlight);
    this.addTextLayer(text, font, 0, PIXEL_STROKE.medium, TITLE_FLAME_RECIPE.highlight);
    this.addTextLayer(text, font, 0, 0, TITLE_FLAME_RECIPE.body);
    this.update(0);
  }

  /** time 为秒；按每秒 12 格取整，火舌一跳一跳像手绘。 */
  update(time: number): void {
    const frame = Math.floor(time * FLAME_FRAMES_PER_SECOND);
    if (frame === this.lastFrame) return;
    this.lastFrame = frame;
    const t = frame / FLAME_FRAMES_PER_SECOND;
    this.drawFlames(t);
    this.drawEmbers(t);
  }

  private addGraphics(name: string): Graphics {
    const node = new Node(name);
    node.parent = this.node;
    return node.addComponent(Graphics);
  }

  private addTextLayer(text: string, font: Font | null, dx: number, dy: number, hex: string): Label {
    const label = createPixelLabel(this.node, text, dx, dy + GLYPH_CENTER_OFFSET_Y, { fontSize: this.fontSize, color: pixelColor(hex), overflow: "none" });
    label.font = font;
    return label;
  }

  private drawFlames(t: number): void {
    const g = this.flames;
    g.clear();
    // 先画完一层的全部火舌再画下一层，内层才不会被邻舌的外层盖住。
    for (const layer of FLAME_LAYERS) {
      g.fillColor = pixelColor(layer.color);
      for (const tongue of this.tongues) this.drawTongue(g, t, tongue, layer.height, layer.width);
    }
  }

  private drawTongue(g: Graphics, t: number, tongue: Tongue, heightScale: number, widthScale: number): void {
    const steps = 10;
    const height = tongue.height * heightScale * (0.72 + 0.36 * flicker(t, tongue.phase));
    const width = tongue.width * widthScale;
    // 越靠里的火层摆得越厉害，火心比外圈活。
    const sway = this.fontSize * 0.22 * swayOf(t, tongue.phase) * (1.6 - 0.6 * heightScale);
    const half = width / 2;
    const bend = (u: number) => sway * Math.pow(u, 1.8);
    // 底边画成向下微鼓的小弧：一排火舌连起来是起伏的火根，不是一条直线下切。
    g.moveTo(tongue.x - half, this.baseY);
    for (let i = 1; i <= 3; i++) {
      const v = i / 4;
      g.lineTo(tongue.x - half + v * width, this.baseY - half * 0.18 * Math.sin(Math.PI * v));
    }
    g.lineTo(tongue.x + half, this.baseY);
    for (let i = 1; i <= steps; i++) {
      const u = i / steps;
      g.lineTo(tongue.x + bend(u) + flameProfile(u) * half, this.baseY + u * height);
    }
    for (let i = steps - 1; i >= 0; i--) {
      const u = i / steps;
      g.lineTo(tongue.x + bend(u) - flameProfile(u) * half, this.baseY + u * height);
    }
    g.close();
    g.fill();
  }

  private drawEmbers(t: number): void {
    const g = this.embers;
    g.clear();
    const size = PIXEL_SPACE.xs;
    for (let i = 0; i < EMBER_COUNT; i++) {
      const period = 1 + (i % 3) * 0.2;
      const progress = ((t / period) + i * 0.37) % 1;
      const x = ((i + 0.5) / EMBER_COUNT - 0.5) * this.textWidth * 1.2 + Math.sin(progress * 6 + i) * this.fontSize * 0.08;
      const y = this.baseY + this.fontSize * 0.9 + progress * this.fontSize * 1.7;
      g.fillColor = pixelColor(i % 2 === 0 ? TITLE_FLAME_RECIPE.flameCore : TITLE_FLAME_RECIPE.flameInner, Math.round(255 * (1 - progress)));
      g.rect(x - size / 2, y - size / 2, size, size);
      g.fill();
    }
  }
}
