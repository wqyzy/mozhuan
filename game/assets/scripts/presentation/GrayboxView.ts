import {
  Color,
  Graphics,
  Input,
  input,
  Label,
  Node,
  Size,
  UITransform,
  Vec3,
  view,
} from "cc";
import type { GameCommand, SimulationSnapshot } from "../core/simulation";
import type { FurnaceToolDefinition, ModifierCardDefinition, OrderDefinition, QualityResult } from "../core/model";
import { formatText, MVP_TEXT } from "../data/text";

export interface GrayboxRenderBrick {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  hp: number;
  maxHp: number;
  type: "normal" | "heavy" | "rule" | "eye" | "shield" | "core";
  alive: boolean;
}

export interface GrayboxRenderBall {
  id: string | number;
  x: number;
  y: number;
  radius: number;
}

export interface GrayboxRenderDrop {
  id: string | number;
  x: number;
  y: number;
  type: "multi" | "slow" | "shield" | "wide";
}

export interface GrayboxRenderState {
  bricks: GrayboxRenderBrick[];
  balls: GrayboxRenderBall[];
  drops: GrayboxRenderDrop[];
  paddleX: number;
  paddleWidth: number;
  paddleY: number;
}

const COLOR_BG = new Color(26, 20, 16);
const COLOR_TOP = new Color(36, 28, 22);
const COLOR_BOTTOM = new Color(48, 34, 25);
const COLOR_TEXT = new Color(232, 220, 192);
const COLOR_MUTED = new Color(180, 160, 130);
const COLOR_ACCENT = new Color(242, 178, 74);
const COLOR_RED = new Color(194, 69, 47);
const COLOR_BUTTON = new Color(58, 48, 40);
const COLOR_BUTTON_STROKE = new Color(120, 96, 72);

export class GrayboxView {
  private readonly world: Node;
  private readonly uiRoot: Node;
  private readonly graphics: Graphics;
  private readonly root: Node;
  private readonly onCommand: (command: GameCommand) => void;
  private hudLabels: Label[] = [];
  private choiceCountdown: Label | null = null;
  private activePointerId: number | null = null;
  private lastPointerX = 0;

  constructor(root: Node, onCommand: (command: GameCommand) => void) {
    this.root = root;
    this.onCommand = onCommand;
    const visible = view.getVisibleSize();
    const scale = Math.min(visible.width / 720, visible.height / 1280);

    this.world = new Node("GrayboxWorld");
    this.world.parent = root;
    this.world.setPosition(0, 0, 0);
    this.world.setScale(scale, scale, scale);
    const worldTransform = this.world.addComponent(UITransform);
    worldTransform.contentSize = new Size(720, 1280);

    const graphicsNode = new Node("GameGraphics");
    graphicsNode.parent = this.world;
    graphicsNode.addComponent(UITransform).contentSize = new Size(720, 1280);
    this.graphics = graphicsNode.addComponent(Graphics);

    this.uiRoot = new Node("UIRoot");
    this.uiRoot.parent = this.world;

    input.on(Input.EventType.TOUCH_START, this.onTouchStart, this);
    input.on(Input.EventType.TOUCH_MOVE, this.onTouchMove, this);
    input.on(Input.EventType.TOUCH_END, this.onTouchEnd, this);
    input.on(Input.EventType.TOUCH_CANCEL, this.onTouchCancel, this);
  }

  destroy(): void {
    input.off(Input.EventType.TOUCH_START, this.onTouchStart, this);
    input.off(Input.EventType.TOUCH_MOVE, this.onTouchMove, this);
    input.off(Input.EventType.TOUCH_END, this.onTouchEnd, this);
    input.off(Input.EventType.TOUCH_CANCEL, this.onTouchCancel, this);
    this.world.removeFromParent();
  }

  showShop(coins: number): void {
    this.clearUI();
    this.drawBackground();
    this.makeLabel(MVP_TEXT["sys.shop.title"], 0, 520, 42, COLOR_ACCENT);
    this.makeLabel(formatText(MVP_TEXT["sys.shop.coins"], { coins }), 0, 450, 30);
    this.makeLabel(MVP_TEXT["line.out.ajin.idle.01"], 0, 360, 24, COLOR_MUTED);
    this.makeButton(MVP_TEXT["sys.shop.next"], 0, 180, 420, 90, () => {
      this.onCommand({ type: "RETURN_TO_SHOP" });
    }, true);
  }

  showOrderSelect(orders: OrderDefinition[], roundNumber: number): void {
    this.clearUI();
    this.drawBackground();
    this.makeLabel(formatText(MVP_TEXT["line.in.title.01"], { n: roundNumber }), 0, 520, 40, COLOR_ACCENT);
    this.makeLabel(MVP_TEXT["sys.order.select"], 0, 450, 28);
    orders.forEach((order, index) => {
      const y = 320 - index * 110;
      this.makeButton(order.name, 0, y, 460, 82, () => {
        this.onCommand({ type: "START_ROUND", orderId: order.id });
      }, index === 0);
    });
    this.makeLabel(MVP_TEXT["sys.order.goal"], 0, -420, 22, COLOR_MUTED);
  }

  showToolSelect(order: OrderDefinition, tools: FurnaceToolDefinition[]): void {
    this.clearUI();
    this.drawBackground();
    this.makeLabel(formatText(MVP_TEXT["line.in.goal.01"], { ware: order.name }), 0, 520, 38, COLOR_ACCENT);
    this.makeLabel(MVP_TEXT["line.out.cui.order.01"], 0, 455, 22, COLOR_MUTED);
    this.makeLabel(MVP_TEXT["sys.tool.select"], 0, 395, 26);
    tools.forEach((tool, index) => {
      const y = 280 - index * 130;
      this.makeButton(tool.name + "\n" + tool.description, 0, y, 600, 108, () => {
        this.onCommand({ type: "START_ROUND", orderId: order.id, toolId: tool.id });
      });
    });
    this.makeButton(MVP_TEXT["sys.tool.none"], 0, -300, 460, 90, () => {
      this.onCommand({ type: "START_ROUND", orderId: order.id });
    }, true);
  }

  showLayoutSelect(order: OrderDefinition): void {
    this.clearUI();
    this.drawBackground();
    this.makeLabel(MVP_TEXT["sys.layout.select"], 0, 500, 38, COLOR_ACCENT);
    this.makeLabel(formatText(MVP_TEXT["line.in.goal.01"], { ware: order.name }), 0, 430, 26);
    const layouts = ["wall", "gate", "spiral"] as const;
    layouts.forEach((layout, index) => {
      this.makeButton(MVP_TEXT["sys.layout." + layout], 0, 280 - index * 140, 420, 96, () => {
        this.onCommand({ type: "START_ROUND", orderId: order.id, toolId: "official-mold", layoutId: layout });
      }, index === 0);
    });
  }

  showRound(snapshot: SimulationSnapshot, renderState: GrayboxRenderState): void {
    if (this.hudLabels.length < 4) {
      this.clearUI();
      this.ensureHud(snapshot);
    }
    this.render(snapshot, renderState);
  }

  showChoice(cards: ModifierCardDefinition[], timeoutMs: number): void {
    this.clearUI();
    this.drawBackground();
    this.makeLabel(MVP_TEXT["sys.choice.title"], 0, 500, 38, COLOR_ACCENT);
    this.makeLabel(MVP_TEXT["line.in.card.hint"], 0, 440, 24, COLOR_MUTED);
    cards.forEach((card, index) => {
      const y = 290 - index * 180;
      this.makeButton(card.name + "\n" + card.benefit + "｜" + card.cost, 0, y, 600, 142, () => {
        this.onCommand({ type: "CHOOSE_CARD", cardId: card.id });
      }, index === 0);
    });
    this.choiceCountdown = this.makeLabel("", 0, -390, 22, COLOR_MUTED);
    this.setChoiceCountdown(timeoutMs);
  }

  setChoiceCountdown(timeoutMs: number): void {
    if (!this.choiceCountdown) return;
    const seconds = Math.max(0, Math.ceil(timeoutMs / 1000));
    this.choiceCountdown.string = formatText(MVP_TEXT["sys.choice.countdown"], { seconds });
  }

  showSettlement(order: OrderDefinition, result: QualityResult): void {
    this.clearUI();
    this.drawBackground();
    const gradeNames = { coarse: "粗品", good: "良品", fine: "精品", divine: "神品" } as const;
    this.makeLabel(result.result === "fail" ? MVP_TEXT["sys.result.fail"] : MVP_TEXT["sys.result.clear"], 0, 520, 40, COLOR_ACCENT);
    this.makeLabel(formatText(MVP_TEXT["line.in.result.01"], { ware: order.name, grade: gradeNames[result.grade] }), 0, 430, 32);
    this.makeLabel(formatText(MVP_TEXT["sys.result.price"], { price: result.price }), 0, 350, 30);
    this.makeLabel(formatText(MVP_TEXT["sys.result.reasons"], { reasons: result.reasons.join("｜") }), 0, 270, 20, COLOR_MUTED);
    this.makeButton(MVP_TEXT["sys.result.return"], 0, -180, 420, 90, () => {
      this.onCommand({ type: "RETURN_TO_SHOP" });
    }, true);
  }

  showError(message: string): void {
    this.clearUI();
    this.drawBackground();
    this.makeLabel(MVP_TEXT["sys.error.title"], 0, 480, 40, COLOR_ACCENT);
    this.makeLabel(message || MVP_TEXT["sys.error.body"], 0, 380, 24, COLOR_MUTED);
  }

  render(snapshot: SimulationSnapshot, renderState: GrayboxRenderState): void {
    const g = this.graphics;
    g.clear();
    g.fillColor = COLOR_BG;
    g.fillRect(-360, -640, 720, 1280);
    g.fillColor = COLOR_TOP;
    g.fillRect(-360, 470, 720, 170);
    g.fillColor = COLOR_BOTTOM;
    g.fillRect(-360, -640, 720, 90);

    for (const brick of renderState.bricks) {
      if (!brick.alive) continue;
      if (brick.type === "rule") g.fillColor = new Color(120, 45, 35);
      else if (brick.type === "heavy") g.fillColor = new Color(70, 62, 55);
      else if (brick.type === "eye") g.fillColor = COLOR_RED;
      else if (brick.type === "shield") g.fillColor = new Color(84, 102, 112);
      else if (brick.type === "core") g.fillColor = new Color(242, 178, 74);
      else g.fillColor = new Color(92, 74, 55);
      g.roundRect(brick.x, brick.y, brick.width, brick.height, 6);
      g.fill();
      if (brick.hp < brick.maxHp) {
        g.strokeColor = COLOR_ACCENT;
        g.lineWidth = 2;
        g.stroke();
      }
    }

    g.fillColor = COLOR_ACCENT;
    g.roundRect(renderState.paddleX - renderState.paddleWidth / 2, renderState.paddleY - 12, renderState.paddleWidth, 24, 10);
    g.fill();

    for (const ball of renderState.balls) {
      g.fillColor = new Color(255, 230, 170);
      g.circle(ball.x, ball.y, ball.radius);
      g.fill();
    }

    for (const drop of renderState.drops) {
      g.fillColor = new Color(120, 200, 220);
      g.circle(drop.x, drop.y, 12);
      g.fill();
    }

    this.updateHud(snapshot);
  }

  private ensureHud(snapshot: SimulationSnapshot): void {
    if (this.hudLabels.length >= 4) return;
    const title = this.makeLabel("", 0, 570, 30, COLOR_ACCENT);
    const fire = this.makeLabel("", 0, 520, 26);
    const score = this.makeLabel("", 0, 475, 24);
    const progress = this.makeLabel("", 0, -430, 22, COLOR_MUTED);
    this.hudLabels = [title, fire, score, progress];
    this.updateHud(snapshot);
  }

  private updateHud(snapshot: SimulationSnapshot): void {
    if (this.hudLabels.length < 4) return;
    this.hudLabels[0].string = snapshot.orderName ? formatText(MVP_TEXT["line.in.goal.01"], { ware: snapshot.orderName }) : "";
    this.hudLabels[1].string = MVP_TEXT["line.in.hud.fire"] + " " + "●".repeat(snapshot.fireLeft) + "○".repeat(Math.max(0, 3 - snapshot.fireLeft));
    this.hudLabels[2].string = "分数 " + snapshot.score + "｜连击 " + snapshot.combo;
    this.hudLabels[3].string = "进度 " + Math.round(snapshot.progress * 100) + "%";
  }

  private clearUI(): void {
    this.uiRoot.removeAllChildren();
    this.hudLabels = [];
    this.choiceCountdown = null;
  }

  private drawBackground(): void {
    const g = this.graphics;
    g.clear();
    g.fillColor = COLOR_BG;
    g.fillRect(-360, -640, 720, 1280);
    g.fillColor = COLOR_TOP;
    g.fillRect(-360, 470, 720, 170);
    g.fillColor = COLOR_BOTTOM;
    g.fillRect(-360, -640, 720, 90);
  }

  private makeLabel(text: string, x: number, y: number, fontSize = 28, color = COLOR_TEXT): Label {
    const node = new Node("Label");
    node.parent = this.uiRoot;
    node.setPosition(new Vec3(x, y, 0));
    const ut = node.addComponent(UITransform);
    ut.contentSize = new Size(680, fontSize + 18);
    const label = node.addComponent(Label);
    label.string = text;
    label.fontSize = fontSize;
    label.lineHeight = fontSize + 8;
    label.color = color;
    label.horizontalAlign = Label.HorizontalAlign.CENTER;
    label.verticalAlign = Label.VerticalAlign.CENTER;
    return label;
  }

  private makeButton(text: string, x: number, y: number, width: number, height: number, onClick: () => void, accent = false): Node {
    const node = new Node("Button");
    node.parent = this.uiRoot;
    node.setPosition(new Vec3(x, y, 0));
    const ut = node.addComponent(UITransform);
    ut.contentSize = new Size(width, height);
    const g = node.addComponent(Graphics);
    g.fillColor = accent ? COLOR_RED : COLOR_BUTTON;
    g.roundRect(-width / 2, -height / 2, width, height, 16);
    g.fill();
    g.strokeColor = accent ? COLOR_ACCENT : COLOR_BUTTON_STROKE;
    g.lineWidth = 2;
    g.stroke();
    const labelNode = new Node("ButtonLabel");
    labelNode.parent = node;
    const label = labelNode.addComponent(Label);
    label.string = text;
    label.fontSize = 24;
    label.lineHeight = 32;
    label.color = COLOR_TEXT;
    label.horizontalAlign = Label.HorizontalAlign.CENTER;
    label.verticalAlign = Label.VerticalAlign.CENTER;
    node.on(Input.EventType.TOUCH_END, onClick, this);
    return node;
  }

  private onTouchStart(event: any): void {
    if (this.activePointerId !== null) return;
    this.activePointerId = event.pointerId ?? 0;
    this.lastPointerX = this.toWorldX(event);
  }

  private onTouchMove(event: any): void {
    const pointerId = event.pointerId ?? 0;
    const x = this.toWorldX(event);
    if (this.activePointerId === null) {
      this.activePointerId = pointerId;
      this.lastPointerX = x;
      return;
    }
    if (this.activePointerId !== pointerId) return;
    const deltaX = x - this.lastPointerX;
    this.lastPointerX = x;
    if (Math.abs(deltaX) > 0.01) {
      this.onCommand({ type: "MOVE_PADDLE_BY", deltaX: deltaX * 1.15 });
    }
  }

  private onTouchEnd(event: any): void {
    const pointerId = event.pointerId ?? 0;
    if (this.activePointerId === pointerId) this.activePointerId = null;
    this.onCommand({ type: "LAUNCH_BALL" });
  }

  private onTouchCancel(event: any): void {
    const pointerId = event.pointerId ?? 0;
    if (this.activePointerId === pointerId) this.activePointerId = null;
  }

  private toWorldX(event: any): number {
    const location = event.getLocation();
    const visible = view.getVisibleSize();
    const scale = Math.min(visible.width / 720, visible.height / 1280);
    const x = (location.x - visible.width / 2) / scale;
    return Number.isFinite(x) ? x : 0;
  }
}
