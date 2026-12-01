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
import type { SimulationSnapshot } from "../core/simulation";
import type { CampaignProgress } from "../core/save";
import type { FurnaceToolDefinition, ModifierCardDefinition, OrderDefinition, QualityResult } from "../core/model";
import { formatText, MVP_TEXT } from "../data/text";
import type { ViewCommand } from "./ViewCommand";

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

export interface GrayboxCodexEntry {
  id: string;
  name: string;
  clears: number;
  fails: number;
}

export interface GrayboxSettlementDetails {
  bondUnlocked?: boolean;
  campaignAdvanced?: boolean;
  chapterCompleted?: boolean;
}

const COLOR_BG = new Color(26, 20, 16);
const COLOR_TOP = new Color(36, 28, 22);
const COLOR_BOTTOM = new Color(48, 34, 25);
const COLOR_TEXT = new Color(238, 226, 201);
const COLOR_MUTED = new Color(194, 175, 147);
const COLOR_ACCENT = new Color(242, 178, 74);
const COLOR_RED = new Color(171, 61, 43);
const COLOR_BUTTON = new Color(58, 48, 40);
const COLOR_BUTTON_STROKE = new Color(120, 96, 72);
const COLOR_DISABLED = new Color(43, 38, 33);
const COLOR_DISABLED_TEXT = new Color(126, 113, 96);
const COLOR_PANEL = new Color(31, 25, 21, 238);

const P0_ORDER_IDS = ["manual-light-hook", "light-rack", "shade-holder", "plowshare", "small-bronze-bell"] as const;
const LAYOUT_IDS = ["wall", "gate", "spiral"] as const;
const GRADE_NAMES = { coarse: "粗品", good: "良品", fine: "精品", divine: "神品" } as const;

function resolveText(id: string): string {
  return (MVP_TEXT as Readonly<Record<string, string>>)[id] ?? id;
}

export class GrayboxView {
  private readonly world: Node;
  private readonly uiRoot: Node;
  private readonly graphics: Graphics;
  private readonly root: Node;
  private readonly onCommand: (command: ViewCommand) => void;
  private hudLabels: Label[] = [];
  private bossIntroLabels: Label[] = [];
  private choiceCountdown: Label | null = null;
  private activePointerId: number | null = null;
  private lastPointerX = 0;
  private mode: "screen" | "round" | "boss-intro" | "choice" = "screen";
  private hudRoundNumber = 1;

  constructor(root: Node, onCommand: (command: ViewCommand) => void) {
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

  showShop(coins: number, campaign: CampaignProgress, unlockedToolIds: string[], tools: FurnaceToolDefinition[], notice = ""): void {
    this.beginScreen();
    this.makeLabel(MVP_TEXT["sys.shop.title"], 0, 555, 40, COLOR_ACCENT);
    this.makeLabel(formatText(MVP_TEXT["sys.shop.coins"], { coins }), 0, 495, 30);
    this.makeLabel(
      campaign.chapterCompleted
        ? MVP_TEXT["sys.shop.chapterComplete"]
        : formatText(MVP_TEXT["sys.shop.chapter"], { cleared: campaign.clearedOrderIds.length, total: P0_ORDER_IDS.length }),
      0, 448, 23, COLOR_MUTED,
    );
    this.makeButton(MVP_TEXT["sys.shop.codex"], 0, 355, 460, 78, () => this.command({ type: "SHOW_CODEX" }));
    this.makeButton(MVP_TEXT["sys.shop.next"], 0, 255, 460, 82, () => this.command({ type: "OPEN_ORDERS" }), true);
    this.makeLabel(MVP_TEXT["sys.shop.tools"], 0, 178, 24, COLOR_MUTED);
    tools.forEach((tool, index) => {
      const owned = unlockedToolIds.indexOf(tool.id) >= 0;
      const affordable = coins >= tool.price;
      const text = owned
        ? formatText(MVP_TEXT["sys.shop.toolOwned"], { name: tool.name })
        : formatText(MVP_TEXT["sys.shop.toolEntry"], { name: tool.name, price: tool.price, description: tool.description });
      this.makeButton(text, 0, 78 - index * 112, 620, 98, () => this.command({ type: "UNLOCK_TOOL", toolId: tool.id }), false, 21, owned || !affordable);
    });
    if (notice) this.makeLabel(notice, 0, -510, 20, COLOR_ACCENT, 660, 58);
    else this.makeLabel(MVP_TEXT["line.out.ajin.idle.01"], 0, -510, 20, COLOR_MUTED);
  }

  showOrderSelect(orders: OrderDefinition[], campaign: CampaignProgress): void {
    this.beginScreen();
    this.makeLabel(MVP_TEXT["sys.order.select"], 0, 550, 38, COLOR_ACCENT);
    this.makeLabel(
      campaign.chapterCompleted
        ? MVP_TEXT["sys.shop.chapterComplete"]
        : formatText(MVP_TEXT["sys.shop.chapter"], { cleared: campaign.clearedOrderIds.length, total: P0_ORDER_IDS.length }),
      0, 495, 22, COLOR_MUTED,
    );
    orders.forEach((order, index) => {
      const cleared = campaign.clearedOrderIds.indexOf(order.id) >= 0;
      const unlocked = index <= campaign.currentOrderIndex;
      const statusId = cleared ? "sys.order.status.cleared" : unlocked ? "sys.order.status.current" : "sys.order.status.locked";
      const text = formatText(MVP_TEXT["sys.order.entry"], {
        index: index + 1,
        ware: order.name,
        price: order.basePrice,
        status: resolveText(statusId),
      });
      this.makeButton(text, 0, 385 - index * 130, 620, 112, () => this.command({ type: "SELECT_ORDER", orderId: order.id }), unlocked && !cleared, 22, !unlocked);
    });
    this.makeButton(MVP_TEXT["sys.order.back"], 0, -335, 420, 78, () => this.command({ type: "BACK_TO_SHOP" }));
  }

  showOrderIntro(order: OrderDefinition, orderIndex: number): void {
    this.beginScreen();
    this.makeLabel(formatText(MVP_TEXT["sys.order.intro.title"], { index: orderIndex + 1 }), 0, 550, 38, COLOR_ACCENT);
    this.makeLabel(resolveText("line.in.order." + order.id + ".reason"), 0, 455, 24, COLOR_TEXT, 650, 82);
    this.drawWareGlyph(order.id, 0, 340);
    this.makeLabel(formatText(MVP_TEXT["sys.order.intro.ware"], { ware: order.name }), 0, 275, 27);
    this.makeLabel(formatText(MVP_TEXT["sys.order.intro.base"], { price: order.basePrice }), 0, 225, 24, COLOR_MUTED);
    this.makeLabel(formatText(MVP_TEXT["sys.order.intro.goal"], { goal: resolveText("line.in.order." + order.id + ".goal") }), 0, 160, 22, COLOR_TEXT, 650, 82);
    this.makeButton(MVP_TEXT["sys.order.intro.confirm"], 0, 25, 460, 86, () => this.command({ type: "CONFIRM_ORDER" }), true);
    this.makeButton(MVP_TEXT["sys.order.intro.back"], 0, -85, 420, 76, () => this.command({ type: "OPEN_ORDERS" }));
  }

  showToolSelect(order: OrderDefinition, tools: FurnaceToolDefinition[]): void {
    this.beginScreen();
    this.makeLabel(formatText(MVP_TEXT["line.in.goal.01"], { ware: order.name }), 0, 550, 36, COLOR_ACCENT);
    this.makeLabel(MVP_TEXT["sys.tool.select"], 0, 488, 26);
    this.makeLabel(MVP_TEXT["line.out.ajin.tool.01"], 0, 440, 21, COLOR_MUTED);
    tools.forEach((tool, index) => {
      const text = formatText(MVP_TEXT["sys.tool.entry"], {
        name: tool.name,
        benefit: resolveText("tool." + tool.id + ".benefit"),
        cost: resolveText("tool." + tool.id + ".cost"),
      });
      this.makeButton(text, 0, 310 - index * 132, 620, 116, () => this.command({ type: "SELECT_TOOL", toolId: tool.id }), false, 21);
    });
    const noneY = tools.length > 0 ? 310 - tools.length * 132 : 300;
    this.makeButton(MVP_TEXT["sys.tool.none"], 0, noneY, 460, 82, () => this.command({ type: "SELECT_TOOL" }), true);
    this.makeButton(MVP_TEXT["sys.tool.back"], 0, noneY - 120, 420, 76, () => this.command({ type: "OPEN_ORDERS" }));
  }

  showLayoutSelect(order: OrderDefinition): void {
    this.beginScreen();
    this.makeLabel(MVP_TEXT["sys.layout.select"], 0, 535, 38, COLOR_ACCENT);
    this.makeLabel(formatText(MVP_TEXT["line.in.goal.01"], { ware: order.name }), 0, 470, 25, COLOR_MUTED);
    LAYOUT_IDS.forEach((layout, index) => {
      this.makeButton(resolveText("sys.layout." + layout), 0, 330 - index * 145, 460, 102, () => this.command({ type: "SELECT_LAYOUT", layoutId: layout }), index === 0);
    });
    this.makeButton(MVP_TEXT["sys.layout.back"], 0, -170, 420, 78, () => this.command({ type: "SELECT_TOOL" }));
  }

  showRound(snapshot: SimulationSnapshot, renderState: GrayboxRenderState, roundNumber = 1): void {
    if (this.mode !== "round") {
      this.clearUI();
      this.mode = "round";
      this.hudRoundNumber = roundNumber;
      this.ensureHud(snapshot);
    } else {
      this.hudRoundNumber = roundNumber;
    }
    this.render(snapshot, renderState);
  }

  showChoice(cards: ModifierCardDefinition[], timeoutMs: number): void {
    this.clearUI();
    this.mode = "choice";
    this.drawBackground();
    this.makeLabel(cards.length >= 4 ? MVP_TEXT["sys.choice.titleFour"] : MVP_TEXT["sys.choice.title"], 0, 520, 36, COLOR_ACCENT);
    this.makeLabel(MVP_TEXT["line.in.card.hint"], 0, 460, 23, COLOR_MUTED);
    if (cards.length >= 4) this.makeLabel(MVP_TEXT["sys.choice.bond"], 0, 410, 20, COLOR_ACCENT, 650, 54);
    const top = cards.length >= 4 ? 300 : 310;
    const spacing = cards.length >= 4 ? 140 : 185;
    cards.forEach((card, index) => {
      const text = card.name + "\n" + card.benefit + "｜" + card.cost;
      this.makeButton(text, 0, top - index * spacing, 620, cards.length >= 4 ? 120 : 154, () => this.command({ type: "CHOOSE_CARD", cardId: card.id }), index === 0, 22);
    });
    this.choiceCountdown = this.makeLabel("", 0, -430, 22, COLOR_MUTED);
    this.setChoiceCountdown(timeoutMs);
  }

  setChoiceCountdown(timeoutMs: number): void {
    if (!this.choiceCountdown) return;
    const seconds = Math.max(0, Math.ceil(timeoutMs / 1000));
    this.choiceCountdown.string = formatText(MVP_TEXT["sys.choice.countdown"], { seconds });
  }

  showBossIntro(snapshot: SimulationSnapshot, renderState: GrayboxRenderState): void {
    if (this.mode !== "boss-intro") {
      this.clearUI();
      this.mode = "boss-intro";
      this.ensureHud(snapshot);
    }
    this.render(snapshot, renderState);
    const g = this.graphics;
    g.fillColor = COLOR_PANEL;
    g.roundRect(-320, -20, 640, 260, 18);
    g.fill();
    if (this.bossIntroLabels.length < 3) {
      this.bossIntroLabels = [
        this.makeLabel(MVP_TEXT["sys.boss.intro.title"], 0, 175, 34, COLOR_ACCENT),
        this.makeLabel(MVP_TEXT["sys.boss.intro.body"], 0, 95, 22, COLOR_TEXT, 580, 76),
        this.makeLabel(formatText(MVP_TEXT["sys.boss.hp"], { hp: this.bossHp(snapshot), max: this.bossMaxHp(snapshot) }), 0, 20, 23, COLOR_MUTED),
      ];
    }
  }

  showSettlement(order: OrderDefinition, result: QualityResult, details: GrayboxSettlementDetails = {}): void {
    this.beginScreen();
    this.makeLabel(result.result === "fail" ? MVP_TEXT["sys.result.fail"] : MVP_TEXT["sys.result.clear"], 0, 540, 40, COLOR_ACCENT);
    this.makeLabel(formatText(MVP_TEXT["sys.result.grade"], { ware: order.name, grade: GRADE_NAMES[result.grade], score: result.score }), 0, 465, 30);
    this.makeLabel(formatText(MVP_TEXT["sys.result.price"], { price: result.price }), 0, 395, 29);
    this.makeLabel(formatText(MVP_TEXT["sys.result.reasons"], { reasons: result.reasons.join("｜") }), 0, 285, 19, COLOR_MUTED, 650, 130);
    const epilogueId = result.result === "fail" ? "line.in.order." + order.id + ".aftermath" : "line.in.order." + order.id + ".delivery";
    this.makeLabel(resolveText(epilogueId), 0, 150, 23, COLOR_TEXT, 650, 82);
    if (details.campaignAdvanced) this.makeLabel(MVP_TEXT["sys.result.campaignAdvanced"], 0, 55, 21, COLOR_ACCENT);
    else if (details.chapterCompleted) this.makeLabel(MVP_TEXT["sys.result.chapterComplete"], 0, 55, 21, COLOR_ACCENT);
    else this.makeLabel(MVP_TEXT["sys.result.codexRecorded"], 0, 55, 19, COLOR_MUTED);
    if (details.bondUnlocked) this.makeLabel(MVP_TEXT["sys.result.bondUnlocked"], 0, -35, 21, COLOR_ACCENT, 650, 64);
    this.makeButton(MVP_TEXT["sys.result.return"], 0, -230, 460, 88, () => this.command({ type: "RETURN_TO_SHOP" }), true);
  }

  showCodex(entries: GrayboxCodexEntry[], bondActive: boolean): void {
    this.beginScreen();
    this.makeLabel(MVP_TEXT["sys.codex.title"], 0, 550, 40, COLOR_ACCENT);
    const discovered = entries.filter((entry) => entry.clears + entry.fails > 0).length;
    this.makeLabel(formatText(MVP_TEXT["sys.codex.summary"], { discovered, total: entries.length }), 0, 490, 23, COLOR_MUTED);
    entries.forEach((entry, index) => {
      const found = entry.clears + entry.fails > 0;
      const text = found
        ? formatText(MVP_TEXT["sys.codex.entry"], { name: entry.name, clears: entry.clears, fails: entry.fails })
        : MVP_TEXT["sys.codex.unknown"];
      this.makeButton(text, 0, 380 - index * 126, 620, 108, () => undefined, false, 22, !found);
    });
    this.makeLabel(bondActive ? MVP_TEXT["sys.codex.bondActive"] : MVP_TEXT["sys.codex.bondLocked"], 0, -320, 21, bondActive ? COLOR_ACCENT : COLOR_MUTED, 650, 80);
    this.makeButton(MVP_TEXT["sys.codex.back"], 0, -455, 420, 80, () => this.command({ type: "BACK_TO_SHOP" }), true);
  }

  showError(message: string): void {
    this.beginScreen();
    this.makeLabel(MVP_TEXT["sys.error.title"], 0, 480, 40, COLOR_ACCENT);
    this.makeLabel(message || MVP_TEXT["sys.error.body"], 0, 360, 23, COLOR_MUTED, 650, 100);
  }

  render(snapshot: SimulationSnapshot, renderState: GrayboxRenderState): void {
    const g = this.graphics;
    this.drawBackground();
    for (const brick of renderState.bricks) {
      if (!brick.alive) continue;
      if (brick.type === "rule") g.fillColor = new Color(120, 45, 35);
      else if (brick.type === "heavy") g.fillColor = new Color(70, 62, 55);
      else if (brick.type === "eye") g.fillColor = COLOR_RED;
      else if (brick.type === "shield") g.fillColor = new Color(84, 102, 112);
      else if (brick.type === "core") g.fillColor = COLOR_ACCENT;
      else g.fillColor = new Color(92, 74, 55);
      g.roundRect(brick.x - brick.width / 2, brick.y - brick.height / 2, brick.width, brick.height, 6);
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
    if (this.hudLabels.length >= 6) return;
    this.hudLabels = [
      this.makeLabel("", 0, 575, 28, COLOR_ACCENT),
      this.makeLabel("", 0, 525, 22, COLOR_MUTED),
      this.makeLabel("", 0, 470, 25),
      this.makeLabel("", 0, 420, 23),
      this.makeLabel("", 0, -430, 21, COLOR_MUTED),
      this.makeLabel("", 0, -480, 20, COLOR_MUTED, 650, 60),
    ];
    this.updateHud(snapshot);
  }

  private updateHud(snapshot: SimulationSnapshot): void {
    if (this.hudLabels.length < 6) return;
    this.hudLabels[0].string = formatText(MVP_TEXT["line.in.goal.01"], { ware: snapshot.orderName ?? "" });
    this.hudLabels[1].string = this.bossMaxHp(snapshot) > 0
      ? this.bossPhase(snapshot) === 2 ? MVP_TEXT["sys.boss.phase2"] : MVP_TEXT["sys.boss.phase1"]
      : MVP_TEXT["line.in.hud.fire"] + " " + "●".repeat(Math.max(0, snapshot.fireLeft)) + "○".repeat(Math.max(0, 3 - snapshot.fireLeft));
    this.hudLabels[2].string = this.bossMaxHp(snapshot) > 0
      ? formatText(MVP_TEXT["sys.boss.hp"], { hp: this.bossHp(snapshot), max: this.bossMaxHp(snapshot) })
      : formatText(MVP_TEXT["sys.round.time"], { seconds: Math.floor(snapshot.elapsedMs / 1000) });
    this.hudLabels[3].string = formatText(MVP_TEXT["sys.round.hud"], { n: this.hudRoundNumber, score: snapshot.score, combo: snapshot.combo });
    this.hudLabels[4].string = formatText(MVP_TEXT["sys.round.progress"], { progress: Math.round(snapshot.progress * 100), remaining: snapshot.bricksRemaining });
    this.hudLabels[5].string = snapshot.softTimeoutReached ? MVP_TEXT["sys.round.softTimeout"] : MVP_TEXT["sys.round.launch"];
  }

  private bossPhase(snapshot: SimulationSnapshot): number {
    return (snapshot as SimulationSnapshot & { bossPhase?: number }).bossPhase ?? 0;
  }

  private bossHp(snapshot: SimulationSnapshot): number {
    return (snapshot as SimulationSnapshot & { bossHp?: number }).bossHp ?? 0;
  }

  private bossMaxHp(snapshot: SimulationSnapshot): number {
    return (snapshot as SimulationSnapshot & { bossMaxHp?: number }).bossMaxHp ?? 0;
  }

  private beginScreen(): void {
    this.clearUI();
    this.mode = "screen";
    this.drawBackground();
  }

  private clearUI(): void {
    this.uiRoot.removeAllChildren();
    this.hudLabels = [];
    this.bossIntroLabels = [];
    this.choiceCountdown = null;
    this.activePointerId = null;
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
    g.strokeColor = new Color(82, 62, 45);
    g.lineWidth = 2;
    g.rect(-330, -590, 660, 1140);
    g.stroke();
    g.strokeColor = new Color(58, 44, 34);
    g.lineWidth = 1;
    for (let i = 0; i < 7; i++) {
      const y = 420 - i * 150;
      g.moveTo(-330, y);
      g.lineTo(330, y);
      g.stroke();
    }
    const embers = [[-302, 410], [288, 390], [-270, -330], [305, -180], [-315, -80], [270, 80]];
    for (const [x, y] of embers) {
      g.fillColor = new Color(112, 57, 34);
      g.circle(x, y, 3);
      g.fill();
    }
  }

  private drawWareGlyph(orderId: string, x: number, y: number): void {
    const g = this.graphics;
    g.strokeColor = COLOR_ACCENT;
    g.fillColor = new Color(92, 60, 35);
    g.lineWidth = 7;
    if (orderId === "manual-light-hook") {
      g.moveTo(x - 48, y + 38); g.lineTo(x - 48, y - 10);
      g.arc(x - 8, y - 10, 40, Math.PI, 0, false);
      g.lineTo(x + 32, y + 38); g.stroke();
    } else if (orderId === "light-rack") {
      g.moveTo(x - 55, y + 38); g.lineTo(x + 55, y + 38);
      g.moveTo(x - 35, y + 38); g.lineTo(x - 35, y - 38);
      g.moveTo(x + 35, y + 38); g.lineTo(x + 35, y - 38);
      g.moveTo(x - 55, y - 18); g.lineTo(x + 55, y - 18); g.stroke();
    } else if (orderId === "shade-holder") {
      g.moveTo(x - 48, y + 30); g.lineTo(x + 48, y + 30);
      g.lineTo(x + 28, y - 20); g.lineTo(x - 28, y - 20); g.close(); g.fill(); g.stroke();
      g.moveTo(x, y - 20); g.lineTo(x, y - 45); g.stroke();
    } else if (orderId === "plowshare") {
      g.moveTo(x - 60, y + 28); g.lineTo(x + 60, y + 28);
      g.lineTo(x + 10, y - 18); g.lineTo(x - 45, y - 5); g.close(); g.fill(); g.stroke();
    } else {
      g.arc(x, y - 18, 48, 0, Math.PI, false); g.lineTo(x - 48, y - 38); g.lineTo(x + 48, y - 38); g.close(); g.fill(); g.stroke();
      g.moveTo(x, y + 30); g.lineTo(x, y + 50); g.stroke();
    }
  }

  private makeLabel(text: string, x: number, y: number, fontSize = 28, color = COLOR_TEXT, width = 650, height = fontSize + 18): Label {
    const node = new Node("Label");
    node.parent = this.uiRoot;
    node.setPosition(new Vec3(x, y, 0));
    const ut = node.addComponent(UITransform);
    ut.contentSize = new Size(width, height);
    const label = node.addComponent(Label);
    label.string = text;
    label.fontSize = fontSize;
    label.lineHeight = fontSize + 8;
    label.color = color;
    label.horizontalAlign = Label.HorizontalAlign.CENTER;
    label.verticalAlign = Label.VerticalAlign.CENTER;
    label.overflow = Label.Overflow.SHRINK;
    return label;
  }

  private makeButton(text: string, x: number, y: number, width: number, height: number, onClick: () => void, accent = false, fontSize = 24, disabled = false): Node {
    const node = new Node("Button");
    node.parent = this.uiRoot;
    node.setPosition(new Vec3(x, y, 0));
    const ut = node.addComponent(UITransform);
    ut.contentSize = new Size(width, height);
    const g = node.addComponent(Graphics);
    g.fillColor = disabled ? COLOR_DISABLED : accent ? COLOR_RED : COLOR_BUTTON;
    g.roundRect(-width / 2, -height / 2, width, height, 16);
    g.fill();
    g.strokeColor = disabled ? new Color(72, 61, 50) : accent ? COLOR_ACCENT : COLOR_BUTTON_STROKE;
    g.lineWidth = 2;
    g.stroke();
    const labelNode = new Node("ButtonLabel");
    labelNode.parent = node;
    const label = labelNode.addComponent(Label);
    label.string = text;
    label.fontSize = fontSize;
    label.lineHeight = fontSize + 7;
    label.color = disabled ? COLOR_DISABLED_TEXT : COLOR_TEXT;
    label.horizontalAlign = Label.HorizontalAlign.CENTER;
    label.verticalAlign = Label.VerticalAlign.CENTER;
    label.overflow = Label.Overflow.SHRINK;
    if (!disabled) node.on(Input.EventType.TOUCH_END, onClick, this);
    return node;
  }

  private command(command: ViewCommand): void {
    this.onCommand(command);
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
    if (Math.abs(deltaX) > 0.01) this.onCommand({ type: "MOVE_PADDLE_BY", deltaX: deltaX * 1.15 });
  }

  private onTouchEnd(event: any): void {
    const pointerId = event.pointerId ?? 0;
    if (this.activePointerId === pointerId) this.activePointerId = null;
    if (this.mode === "round") this.onCommand({ type: "LAUNCH_BALL" });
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
