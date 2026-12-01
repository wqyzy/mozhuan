import {
  _decorator,
  ccclass,
  Component,
  Node,
  Graphics,
  Label,
  Color,
  Size,
  Vec3,
  Input,
  EventType,
  UITransform,
  view,
  sys,
} from "cc";
import {
  CARDS,
  ORDERS,
  TOOLS,
  calculateQuality,
  clamp,
  getOrderById,
  type GameState,
  type Grade,
  type OrderDefinition,
  type QualityResult,
  type RoundResult,
} from "../core/model";
import { circleRectOverlap } from "../core/geometry";
import { createSeededRandom } from "../core/random";

const { ccclass: _ccclass } = { ccclass };

interface Brick {
  x: number;
  y: number;
  width: number;
  height: number;
  hp: number;
  maxHp: number;
  type: "normal" | "heavy" | "rule" | "eye";
  alive: boolean;
}

interface Ball {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
}

interface Drop {
  x: number;
  y: number;
  vy: number;
  type: "multi" | "slow" | "shield" | "wide";
}

export interface GrayboxSnapshot {
  state: GameState;
  orderId: string | null;
  toolId: string | null;
  layoutId: string | null;
  fireLeft: number;
  score: number;
  combo: number;
  maxCombo: number;
  progress: number;
  bricksRemaining: number;
  balls: number;
  elapsedMs: number;
  grade: Grade | null;
  price: number | null;
  result: RoundResult | null;
}

@ccclass("GrayboxGame")
export class GrayboxGame extends Component {
  private world!: Node;
  private uiRoot!: Node;
  private gameGraphics!: Graphics;
  private state: GameState = "OrderSelect";
  private order: OrderDefinition | null = null;
  private toolId: string | null = null;
  private layoutId: string | null = null;
  private bricks: Brick[] = [];
  private balls: Ball[] = [];
  private drops: Drop[] = [];
  private paddleX = 0;
  private paddleWidth = 160;
  private paddleY = -535;
  private fireLeft = 3;
  private score = 0;
  private combo = 0;
  private maxCombo = 0;
  private comboTimer = 0;
  private elapsedMs = 0;
  private totalBreakable = 0;
  private clearedBreakable = 0;
  private totalEyes = 0;
  private clearedEyes = 0;
  private choiceTriggered = false;
  private launchTimer = 0;
  private shield = false;
  private slowTimer = 0;
  private wideTimer = 0;
  private comboWindow = 3;
  private comboCap = 5;
  private autoPaddle = false;
  private qualityResult: QualityResult | null = null;
  private hudLabels: Label[] = [];
  private random: () => number = Math.random;

  onLoad() {
    cc.log("[FurnaceFire] GrayboxGame onLoad");
    const visible = view.getVisibleSize();
    const scale = Math.min(visible.width / 720, visible.height / 1280);
    this.world = new Node("GrayboxWorld");
    this.world.parent = this.node;
    this.world.setPosition(0, 0, 0);
    this.world.setScale(scale, scale, scale);

    this.gameGraphics = new Node("GameGraphics").addComponent(Graphics);
    this.gameGraphics.parent = this.world;

    this.uiRoot = new Node("UIRoot");
    this.uiRoot.parent = this.world;

    this.node.on(Input.EventType.TOUCH_START, this.onTouchStart, this);
    this.node.on(Input.EventType.TOUCH_MOVE, this.onTouchMove, this);
    this.node.on(Input.EventType.TOUCH_END, this.onTouchEnd, this);

    this.exposeAutomation();
    this.showOrderSelect();
  }

  onDestroy() {
    this.node.off(Input.EventType.TOUCH_START, this.onTouchStart, this);
    this.node.off(Input.EventType.TOUCH_MOVE, this.onTouchMove, this);
    this.node.off(Input.EventType.TOUCH_END, this.onTouchEnd, this);
    delete (globalThis as any).__furnaceFireAutomation__;
  }

  private onTouchStart(event: any) {
    this.movePaddleFromEvent(event);
  }

  private onTouchMove(event: any) {
    this.movePaddleFromEvent(event);
  }

  private onTouchEnd(event: any) {
    this.movePaddleFromEvent(event);
    if (this.state === "RoundStart") {
      this.launchTimer = 0;
    }
  }

  private movePaddleFromEvent(event: any) {
    if (this.state !== "Playing" && this.state !== "RoundStart") return;
    const ut = this.world.getComponent(UITransform);
    if (!ut) return;
    const local = ut.convertToNodeSpaceAR(event.getLocation());
    this.paddleX = clamp(local.x, -360 + this.paddleWidth / 2, 360 - this.paddleWidth / 2);
  }

  private makeLabel(text: string, x: number, y: number, fontSize = 28, color = new Color(232, 220, 192)): Label {
    const node = new Node("Label");
    node.parent = this.uiRoot;
    node.setPosition(x, y, 0);
    const ut = node.addComponent(UITransform);
    ut.contentSize = new Size(680, fontSize + 16);
    const label = node.addComponent(Label);
    label.string = text;
    label.fontSize = fontSize;
    label.lineHeight = fontSize + 8;
    label.color = color;
    label.horizontalAlign = Label.HorizontalAlign.CENTER;
    label.verticalAlign = Label.VerticalAlign.CENTER;
    return label;
  }

  private makeButton(text: string, x: number, y: number, width: number, height: number, onClick: () => void, accent = false) {
    const node = new Node("Button");
    node.parent = this.uiRoot;
    node.setPosition(x, y, 0);
    const ut = node.addComponent(UITransform);
    ut.contentSize = new Size(width, height);
    const g = node.addComponent(Graphics);
    g.fillColor = accent ? new Color(194, 69, 47) : new Color(58, 48, 40);
    g.roundRect(-width / 2, -height / 2, width, height, 16);
    g.fill();
    g.strokeColor = accent ? new Color(242, 178, 74) : new Color(120, 96, 72);
    g.lineWidth = 2;
    g.stroke();
    const labelNode = new Node("ButtonLabel");
    labelNode.parent = node;
    const label = labelNode.addComponent(Label);
    label.string = text;
    label.fontSize = 26;
    label.lineHeight = 34;
    label.color = new Color(232, 220, 192);
    label.horizontalAlign = Label.HorizontalAlign.CENTER;
    label.verticalAlign = Label.VerticalAlign.CENTER;
    node.on(Input.EventType.TOUCH_END, onClick);
    return node;
  }

  private clearUI() {
    this.uiRoot.removeAllChildren();
    this.hudLabels = [];
  }

  private drawBackground() {
    const g = this.gameGraphics;
    g.clear();
    g.fillColor = new Color(26, 20, 16);
    g.fillRect(-360, -640, 720, 1280);
    g.fillColor = new Color(36, 28, 22);
    g.fillRect(-360, 470, 720, 170);
    g.fillColor = new Color(48, 34, 25);
    g.fillRect(-360, -640, 720, 90);
  }

  private showOrderSelect() {
    this.state = "OrderSelect";
    this.clearUI();
    this.drawBackground();
    this.makeLabel("炉火不熄 · 灰盒", 0, 520, 42, new Color(242, 178, 74));
    this.makeLabel("选择今日订单", 0, 450, 30);
    this.makeButton("手工单：灯钩", 0, 300, 420, 90, () => this.selectOrder("manual-light-hook"), true);
    this.makeButton("程序变体：灯钩", 0, 170, 420, 90, () => this.selectOrder("variant-light-hook"));
    this.makeLabel("目标：清完杂质，出一件器物", 0, -420, 24, new Color(180, 160, 130));
  }

  private selectOrder(orderId: string) {
    const order = getOrderById(orderId);
    if (!order) return;
    this.order = order;
    this.state = "ToolSelect";
    this.clearUI();
    this.drawBackground();
    this.makeLabel(`今日打：${order.name}`, 0, 520, 38, new Color(242, 178, 74));
    this.makeLabel("开工前选 1 件炉具", 0, 450, 28);
    TOOLS.forEach((tool, index) => {
      const y = 330 - index * 150;
      this.makeButton(`${tool.name}｜${tool.description}`, 0, y, 560, 110, () => this.selectTool(tool.id));
    });
    this.makeButton("不带炉具", 0, -330, 560, 90, () => this.selectTool("none"));
  }

  private selectTool(toolId: string) {
    this.toolId = toolId === "none" ? null : toolId;
    if (this.toolId === "official-mold") {
      this.state = "LayoutSelect";
      this.clearUI();
      this.drawBackground();
      this.makeLabel("官模：选择砖阵", 0, 480, 36, new Color(242, 178, 74));
      this.makeButton("墙", 0, 300, 420, 90, () => this.startRound("wall"), true);
      this.makeButton("门", 0, 160, 420, 90, () => this.startRound("gate"));
      this.makeButton("旋", 0, 20, 420, 90, () => this.startRound("spiral"));
      return;
    }
    this.startRound(this.order?.patternId === "seeded-wall" ? "seeded-wall" : "wall");
  }

  private startRound(layoutId: string) {
    if (!this.order) return;
    this.layoutId = layoutId;
    this.state = "RoundStart";
    this.bricks = [];
    this.balls = [];
    this.drops = [];
    this.fireLeft = 3;
    this.score = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.comboTimer = 0;
    this.elapsedMs = 0;
    this.clearedBreakable = 0;
    this.clearedEyes = 0;
    this.choiceTriggered = false;
    this.shield = false;
    this.slowTimer = 0;
    this.wideTimer = 0;
    this.comboWindow = this.toolId === "bellows" ? 4 : 3;
    this.comboCap = this.toolId === "bellows" ? 4 : 5;
    this.paddleWidth = this.toolId === "split-hammer" ? 136 : 160;
    this.paddleX = 0;
    this.qualityResult = null;
    this.random = this.order.procedural ? createSeededRandom(`${this.order.seed}-${layoutId}`) : createSeededRandom("manual-light-hook");
    this.buildBricks(layoutId);
    this.totalBreakable = this.bricks.filter((brick) => brick.type !== "rule").length;
    this.totalEyes = this.bricks.filter((brick) => brick.type === "eye").length;
    this.launchTimer = 1.2;
    this.clearUI();
    this.drawBackground();
    this.createHud();
    this.makeLabel("点击屏幕可提前发球", 0, -430, 22, new Color(180, 160, 130));
  }

  private buildBricks(layoutId: string) {
    const cols = 8;
    const rows = 4;
    const width = 72;
    const height = 40;
    const gapX = 10;
    const gapY = 10;
    const startX = -((cols - 1) * (width + gapX)) / 2;
    const startY = 250;
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        if (layoutId === "gate" && (col === 3 || col === 4) && row < 2) continue;
        if (layoutId === "spiral" && (row + col) % 5 === 0) continue;
        if (layoutId === "seeded-wall" && this.random() < 0.12) continue;
        const roll = this.random();
        let type: Brick["type"] = "normal";
        if (roll > 0.93) type = "eye";
        else if (roll > 0.82) type = "rule";
        else if (roll > 0.55) type = "heavy";
        let hp = type === "heavy" ? 2 : 1;
        if (type === "heavy" && this.toolId === "gold-chisel") hp = 1;
        if (type === "normal" && this.toolId === "gold-chisel") hp = 2;
        this.bricks.push({
          x: startX + col * (width + gapX),
          y: startY - row * (height + gapY),
          width,
          height,
          hp,
          maxHp: hp,
          type,
          alive: true,
        });
      }
    }
  }

  private createHud() {
    const title = this.makeLabel(`今日打：${this.order?.name ?? ""}`, 0, 570, 30, new Color(242, 178, 74));
    const fire = this.makeLabel("", 0, 520, 26);
    const score = this.makeLabel("", 0, 475, 24);
    const progress = this.makeLabel("", 0, -430, 22, new Color(180, 160, 130));
    this.hudLabels = [title, fire, score, progress];
    this.updateHud();
  }

  private updateHud() {
    if (this.hudLabels.length < 4) return;
    this.hudLabels[1].string = `余火 ${"●".repeat(this.fireLeft)}${"○".repeat(3 - this.fireLeft)}`;
    this.hudLabels[2].string = `分数 ${this.score}｜连击 ${this.combo}`;
    this.hudLabels[3].string = `进度 ${Math.round((this.clearedBreakable / Math.max(1, this.totalBreakable)) * 100)}%`;
  }

  private launchBall() {
    if (this.fireLeft <= 0) return;
    const speed = this.toolId === "bellows" ? 620 * 0.85 : 620;
    const direction = this.random() > 0.5 ? 1 : -1;
    this.balls.push({ x: this.paddleX, y: this.paddleY + 20, vx: direction * 90, vy: speed, radius: 14 });
    this.state = "Playing";
  }

  update(dt: number) {
    if (this.state === "RoundStart") {
      this.launchTimer -= dt;
      if (this.launchTimer <= 0) this.launchBall();
      this.renderGame();
      return;
    }
    if (this.state !== "Playing") return;
    this.elapsedMs += dt * 1000;
    this.comboTimer -= dt;
    if (this.comboTimer <= 0 && this.combo > 0) this.combo -= 1;
    if (this.slowTimer > 0) this.slowTimer -= dt;
    if (this.wideTimer > 0) {
      this.wideTimer -= dt;
      if (this.wideTimer <= 0) this.paddleWidth = this.toolId === "split-hammer" ? 136 : 160;
    }
    if (this.autoPaddle && this.balls.length > 0) {
      this.paddleX = clamp(this.balls[0].x, -360 + this.paddleWidth / 2, 360 - this.paddleWidth / 2);
    }
    const steps = Math.max(1, Math.ceil(dt / 0.008));
    const stepDt = dt / steps;
    for (let i = 0; i < steps; i++) this.stepPhysics(stepDt);
    this.updateDrops(dt);
    this.updateHud();
    this.renderGame();
    if (this.state === "Playing" && !this.choiceTriggered && this.clearedBreakable / Math.max(1, this.totalBreakable) >= 0.5) {
      this.openChoice();
    }
    if (this.state === "Playing" && this.clearedBreakable >= this.totalBreakable) {
      this.finishRound("clear");
    }
  }

  private stepPhysics(dt: number) {
    const speedFactor = this.slowTimer > 0 ? 0.7 : 1;
    for (const ball of this.balls) {
      const prevX = ball.x;
      const prevY = ball.y;
      ball.x += ball.vx * dt * speedFactor;
      ball.y += ball.vy * dt * speedFactor;

      if (ball.x - ball.radius < -360) {
        ball.x = -360 + ball.radius;
        ball.vx = Math.abs(ball.vx);
      } else if (ball.x + ball.radius > 360) {
        ball.x = 360 - ball.radius;
        ball.vx = -Math.abs(ball.vx);
      }
      if (ball.y + ball.radius > 620) {
        ball.y = 620 - ball.radius;
        ball.vy = -Math.abs(ball.vy);
      }

      const paddleRect = { x: this.paddleX - this.paddleWidth / 2, y: this.paddleY - 12, width: this.paddleWidth, height: 24 };
      if (ball.vy < 0 && circleRectOverlap(ball.x, ball.y, ball.radius, paddleRect)) {
        ball.y = this.paddleY + 12 + ball.radius;
        const hit = clamp((ball.x - this.paddleX) / (this.paddleWidth / 2), -1, 1);
        ball.vy = Math.abs(ball.vy);
        ball.vx = hit * 320;
        if (this.toolId === "split-hammer" && this.balls.length < 6) {
          this.balls.push({ x: ball.x, y: ball.y, vx: -ball.vx || 120, vy: ball.vy, radius: ball.radius });
        }
      }

      for (const brick of this.bricks) {
        if (!brick.alive) continue;
        if (!circleRectOverlap(ball.x, ball.y, ball.radius, brick)) continue;
        if (prevY + ball.radius <= brick.y || prevY - ball.radius >= brick.y + brick.height) {
          ball.vy *= -1;
        } else {
          ball.vx *= -1;
        }
        ball.y += ball.vy > 0 ? 2 : -2;
        this.damageBrick(brick);
        break;
      }

      if (ball.y - ball.radius < -650) {
        ball.y = -700;
        if (!this.shield) {
          this.fireLeft -= 1;
          this.combo = Math.max(0, this.combo - 1);
        } else {
          this.shield = false;
        }
      }
    }
    this.balls = this.balls.filter((ball) => ball.y > -700);
    if (this.balls.length === 0) {
      if (this.fireLeft <= 0) {
        this.finishRound("fail");
      } else {
        this.launchBall();
      }
    }
  }

  private damageBrick(brick: Brick) {
    brick.hp -= 1;
    if (brick.hp > 0) return;
    brick.alive = false;
    this.combo += 1;
    this.maxCombo = Math.max(this.maxCombo, this.combo);
    this.comboTimer = this.comboWindow;
    this.score += (brick.type === "eye" ? 200 : brick.type === "heavy" ? 150 : 100) * Math.min(this.combo, this.comboCap);
    if (brick.type !== "rule") this.clearedBreakable += 1;
    if (brick.type === "eye") this.clearedEyes += 1;
    if (this.toolId !== "official-mold" && this.random() < 0.12 && this.drops.length < 2) {
      const types: Drop["type"][] = ["multi", "slow", "shield", "wide"];
      this.drops.push({ x: brick.x + brick.width / 2, y: brick.y, vy: -120, type: types[Math.floor(this.random() * types.length)] });
    }
  }

  private updateDrops(dt: number) {
    for (const drop of this.drops) {
      drop.y += drop.vy * dt;
      const paddleRect = { x: this.paddleX - this.paddleWidth / 2, y: this.paddleY - 12, width: this.paddleWidth, height: 24 };
      if (circleRectOverlap(drop.x, drop.y, 14, paddleRect)) {
        drop.y = -700;
        if (drop.type === "multi" && this.balls.length < 6) {
          const source = this.balls[0];
          if (source) this.balls.push({ x: source.x, y: source.y, vx: -source.vx, vy: source.vy, radius: source.radius });
        } else if (drop.type === "slow") {
          this.slowTimer = 8;
        } else if (drop.type === "shield") {
          this.shield = true;
        } else if (drop.type === "wide") {
          this.paddleWidth = 192;
          this.wideTimer = 10;
        }
      }
    }
    this.drops = this.drops.filter((drop) => drop.y > -650);
  }

  private openChoice() {
    this.choiceTriggered = true;
    this.state = "Choice";
    this.clearUI();
    this.drawBackground();
    this.makeLabel("改炉三选一", 0, 500, 38, new Color(242, 178, 74));
    CARDS.forEach((card, index) => {
      const y = 300 - index * 190;
      this.makeButton(`${card.name}
${card.benefit}｜${card.cost}`, 0, y, 560, 140, () => this.chooseCard(card.id), index === 0);
    });
  }

  private chooseCard(cardId: string) {
    if (this.state !== "Choice") return;
    if (cardId === "add-coal") {
      if (this.balls.length > 0) {
        const source = this.balls[0];
        this.balls.push({ x: source.x, y: source.y, vx: -source.vx || 100, vy: source.vy * 1.1, radius: source.radius });
      }
    } else if (cardId === "change-water") {
      for (const brick of this.bricks) {
        if (!brick.alive) continue;
        const index = this.bricks.indexOf(brick);
        const neighbor = this.bricks[index + 1];
        if (neighbor?.alive && Math.abs(neighbor.y - brick.y) < 1) this.damageBrick(neighbor);
      }
    } else if (cardId === "seal-furnace") {
      this.paddleWidth = 192;
      this.comboCap = Math.max(1, this.comboCap - 1);
    }
    this.state = "Playing";
    this.clearUI();
    this.createHud();
  }

  private finishRound(result: RoundResult) {
    if (!this.order || this.state === "Settlement") return;
    this.state = result === "fail" ? "Failed" : "RoundEnd";
    this.qualityResult = calculateQuality({
      completion: this.clearedBreakable / Math.max(1, this.totalBreakable),
      fireLeftRatio: this.fireLeft / 3,
      maxCombo: this.maxCombo,
      eyeClearRatio: this.clearedEyes / Math.max(1, this.totalEyes),
      result,
    }, this.order.basePrice);
    this.state = "Settlement";
    this.clearUI();
    this.drawBackground();
    const gradeNames: Record<Grade, string> = { coarse: "粗品", good: "良品", fine: "精品", divine: "神品" };
    this.makeLabel(result === "fail" ? "回炉出粗品" : "器物出炉", 0, 520, 40, new Color(242, 178, 74));
    this.makeLabel(`${this.order.name}｜${gradeNames[this.qualityResult.grade]}`, 0, 430, 34);
    this.makeLabel(`卖得 ${this.qualityResult.price} 枚炉钱`, 0, 350, 32);
    this.makeLabel(this.qualityResult.reasons.join("｜"), 0, 270, 22, new Color(180, 160, 130));
    this.makeButton("回铺子", 0, -180, 420, 90, () => this.returnToShop(), true);
    this.saveResult();
  }

  private saveResult() {
    if (!this.qualityResult) return;
    const key = "furnace-fire-graybox-save";
    const previous = sys.localStorage.getItem(key);
    let coins = 0;
    if (previous) {
      try { coins = JSON.parse(previous).coins ?? 0; } catch { coins = 0; }
    }
    sys.localStorage.setItem(key, JSON.stringify({ schemaVersion: 1, coins: coins + this.qualityResult.price, lastResult: this.qualityResult }));
  }

  private returnToShop() {
    this.state = "Shop";
    this.order = null;
    this.toolId = null;
    this.layoutId = null;
    this.qualityResult = null;
    this.showOrderSelect();
  }

  private renderGame() {
    const g = this.gameGraphics;
    g.clear();
    g.fillColor = new Color(26, 20, 16);
    g.fillRect(-360, -640, 720, 1280);
    g.fillColor = new Color(36, 28, 22);
    g.fillRect(-360, 470, 720, 170);
    for (const brick of this.bricks) {
      if (!brick.alive) continue;
      if (brick.type === "rule") g.fillColor = new Color(120, 45, 35);
      else if (brick.type === "heavy") g.fillColor = new Color(70, 62, 55);
      else if (brick.type === "eye") g.fillColor = new Color(194, 69, 47);
      else g.fillColor = new Color(92, 74, 55);
      g.roundRect(brick.x, brick.y, brick.width, brick.height, 6);
      g.fill();
      if (brick.hp < brick.maxHp) {
        g.strokeColor = new Color(242, 178, 74);
        g.lineWidth = 2;
        g.stroke();
      }
    }
    g.fillColor = new Color(242, 178, 74);
    g.roundRect(this.paddleX - this.paddleWidth / 2, this.paddleY - 12, this.paddleWidth, 24, 10);
    g.fill();
    for (const ball of this.balls) {
      g.fillColor = new Color(255, 230, 170);
      g.circle(ball.x, ball.y, ball.radius);
      g.fill();
    }
    for (const drop of this.drops) {
      g.fillColor = new Color(120, 200, 220);
      g.circle(drop.x, drop.y, 12);
      g.fill();
    }
  }

  private exposeAutomation() {
    (globalThis as any).__furnaceFireAutomation__ = {
      getState: () => this.getSnapshot(),
      startOrder: (orderId: string, toolId?: string) => {
        this.selectOrder(orderId);
        if (toolId) this.selectTool(toolId);
      },
      selectTool: (toolId: string) => this.selectTool(toolId),
      chooseCard: (cardId: string) => this.chooseCard(cardId),
      returnToShop: () => this.returnToShop(),
      simulate: (seconds: number, autoPaddle = true) => {
        const previousAuto = this.autoPaddle;
        this.autoPaddle = autoPaddle;
        const steps = Math.ceil(seconds * 60);
        for (let i = 0; i < steps; i++) {
          if (this.state === "Choice") this.chooseCard(CARDS[0].id);
          this.update(1 / 60);
          if (this.state === "Settlement") break;
        }
        this.autoPaddle = previousAuto;
        return this.getSnapshot();
      },
    };
  }

  private getSnapshot(): GrayboxSnapshot {
    return {
      state: this.state,
      orderId: this.order?.id ?? null,
      toolId: this.toolId,
      layoutId: this.layoutId,
      fireLeft: this.fireLeft,
      score: this.score,
      combo: this.combo,
      maxCombo: this.maxCombo,
      progress: this.clearedBreakable / Math.max(1, this.totalBreakable),
      bricksRemaining: this.bricks.filter((brick) => brick.alive && brick.type !== "rule").length,
      balls: this.balls.length,
      elapsedMs: Math.round(this.elapsedMs),
      grade: this.qualityResult?.grade ?? null,
      price: this.qualityResult?.price ?? null,
      result: this.qualityResult?.result ?? null,
    };
  }
}
