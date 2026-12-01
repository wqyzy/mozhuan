import { _decorator, Component, sys } from "cc";
import {
  CARDS,
  ORDERS,
  getCardById,
  getOrderById,
  type OrderDefinition,
} from "../core/model";
import { RoundSimulation, type GameCommand, type GameEvent, type SimulationSnapshot } from "../core/simulation";
import { applyRoundResult, createInitialSaveData, sanitizeSaveData, type SaveData } from "../core/save";
import { GrayboxView, type GrayboxRenderState } from "../presentation/GrayboxView";
import type { PlatformPort } from "../services/platform-port";
import { createLocalPlatform } from "../services/local-platform";
import { createDouyinPlatform } from "../services/douyin-platform";

const { ccclass } = _decorator;

interface AutomationApi {
  getState(): SimulationSnapshot | null;
  getRenderState(): GrayboxRenderState | null;
  startOrder(orderId: string, toolId?: string, layoutId?: string): void;
  chooseCard(cardId: string): void;
  returnToShop(): void;
  simulate(seconds: number, autoPaddle?: boolean): SimulationSnapshot | null;
}

@ccclass("GrayboxGame")
export class GrayboxGame extends Component {
  private platform!: PlatformPort;
  private grayboxView!: GrayboxView;
  private simulation: RoundSimulation | null = null;
  private saveData: SaveData = createInitialSaveData();
  private currentOrder: OrderDefinition | null = null;
  private currentRoundId: string | null = null;
  private roundNumber = 0;
  private hidden = false;
  private unsubscribeLifecycle: Array<() => void> = [];

  onLoad(): void {
    this.platform = typeof (globalThis as any).tt !== "undefined" ? createDouyinPlatform() : createLocalPlatform();
    this.grayboxView = new GrayboxView(this.node, (command) => this.handleCommand(command));
    this.unsubscribeLifecycle.push(this.platform.lifecycle.onShow(() => {
      this.hidden = false;
    }));
    this.unsubscribeLifecycle.push(this.platform.lifecycle.onHide(() => {
      this.hidden = true;
    }));
    this.exposeAutomation();
    void this.initialize();
  }

  onDestroy(): void {
    this.unsubscribeLifecycle.forEach((unsubscribe) => unsubscribe());
    this.unsubscribeLifecycle = [];
    this.grayboxView?.destroy();
    delete (globalThis as any).__furnaceFireAutomation__;
    if ((globalThis as any).window) delete (globalThis as any).window.__furnaceFireAutomation__;
    if ((globalThis as any).tt) delete (globalThis as any).tt.__furnaceFireAutomation__;
  }

  update(dt: number): void {
    if (this.hidden || !this.simulation) return;
    this.simulation.advance(dt);
    this.processEvents();
    const snapshot = this.simulation.snapshot;
    if (snapshot.state === "Choice") {
      this.grayboxView.setChoiceCountdown(snapshot.choiceRemainingMs);
    } else if (snapshot.state === "Playing" || snapshot.state === "RoundStart") {
      this.grayboxView.showRound(snapshot, this.getRenderState());
    }
  }

  private async initialize(): Promise<void> {
    try {
      const loaded = await this.platform.storage.load();
      this.saveData = sanitizeSaveData(loaded ?? createInitialSaveData());
      this.showShop();
    } catch (error) {
      this.saveData = createInitialSaveData();
      this.grayboxView.showError(error instanceof Error ? error.message : "存档读取失败，已使用安全默认值。");
    }
  }

  private showShop(): void {
    this.simulation = null;
    this.currentOrder = null;
    this.currentRoundId = null;
    this.grayboxView.showShop(this.saveData.coins);
  }

  private showOrderSelect(): void {
    this.simulation = null;
    this.currentOrder = null;
    this.currentRoundId = null;
    this.grayboxView.showOrderSelect(ORDERS, this.roundNumber + 1);
  }

  private handleCommand(command: GameCommand): void {
    if (command.type === "RETURN_TO_SHOP") {
      this.showOrderSelect();
      return;
    }
    if (command.type === "START_ROUND") {
      const order = getOrderById(command.orderId);
      if (!order) return;
      if (command.toolId === "official-mold" && !command.layoutId) {
        this.grayboxView.showLayoutSelect(order);
        return;
      }
      this.startRound(order, command.toolId, command.layoutId);
      return;
    }
    this.simulation?.handleCommand(command);
    this.processEvents();
  }

  private startRound(order: OrderDefinition, toolId?: string, layoutId?: string): void {
    this.roundNumber += 1;
    this.currentOrder = order;
    this.currentRoundId = `${Date.now()}-${this.roundNumber}`;
    this.simulation = new RoundSimulation({
      order,
      toolId,
      layoutId: layoutId ?? (toolId === "official-mold" ? "wall" : order.patternId),
      seed: order.seed ?? `${order.id}-${this.roundNumber}`,
    });
    this.simulation.handleCommand({ type: "START_ROUND", orderId: order.id, toolId, layoutId: layoutId ?? (toolId === "official-mold" ? "wall" : order.patternId) });
    this.grayboxView.showRound(this.simulation.snapshot, this.getRenderState());
    this.processEvents();
  }

  private processEvents(): void {
    if (!this.simulation) return;
    const events = this.simulation.drainEvents();
    for (const event of events) this.handleEvent(event);
  }

  private handleEvent(event: GameEvent): void {
    if (event.type === "CHOICE_OPEN") {
      const cards = event.cardIds.map(getCardById).filter((card): card is NonNullable<typeof card> => Boolean(card));
      this.grayboxView.showChoice(cards, event.timeoutMs);
      return;
    }
    if (event.type === "ROUND_ENDED") {
      if (this.currentOrder && this.currentRoundId) {
        this.saveData = applyRoundResult(this.saveData, {
          roundId: this.currentRoundId,
          orderId: this.currentOrder.id,
          codexId: this.currentOrder.rewards.codexId,
          elapsedMs: this.simulation?.snapshot.elapsedMs ?? 0,
          result: event.result,
        });
        void this.persistSave();
      }
      if (this.currentOrder) this.grayboxView.showSettlement(this.currentOrder, event.result);
      this.platform.audio.playSfx(event.result.result === "fail" ? "round-fail" : "round-clear");
      return;
    }
    if (event.type === "BRICK_DESTROYED") {
      this.platform.audio.playSfx("brick-break");
      return;
    }
    if (event.type === "BALL_LOST") {
      this.platform.audio.playSfx("ball-lost");
      this.platform.haptics.tap("medium");
    }
  }

  private async persistSave(): Promise<void> {
    try {
      await this.platform.storage.save(this.saveData);
    } catch (error) {
      sys.warn("[FurnaceFire] save failed: " + (error instanceof Error ? error.message : String(error)));
    }
  }

  private getRenderState(): GrayboxRenderState {
    return this.simulation ? this.simulation.getRenderState() : {
      bricks: [],
      balls: [],
      drops: [],
      paddleX: 0,
      paddleWidth: 160,
      paddleY: -535,
    };
  }

  private exposeAutomation(): void {
    const api: AutomationApi = {
      getState: () => this.simulation?.snapshot ?? null,
      getRenderState: () => this.simulation?.getRenderState() ?? null,
      startOrder: (orderId, toolId, layoutId) => this.handleCommand({ type: "START_ROUND", orderId, toolId, layoutId }),
      chooseCard: (cardId) => this.handleCommand({ type: "CHOOSE_CARD", cardId }),
      returnToShop: () => this.handleCommand({ type: "RETURN_TO_SHOP" }),
      simulate: (seconds, autoPaddle = true) => {
        if (!this.simulation) return null;
        const steps = Math.ceil(seconds * 60);
        for (let i = 0; i < steps; i++) {
          const snapshot = this.simulation.snapshot;
          if (snapshot.state === "Choice") {
            this.handleCommand({ type: "CHOOSE_CARD", cardId: CARDS[0].id });
          } else if (autoPaddle && snapshot.state === "Playing") {
            const renderState = this.getRenderState();
            const ball = renderState.balls[0];
            if (ball) this.handleCommand({ type: "SET_PADDLE_X", x: ball.x + Math.sin(i * 0.03) * 90 });
          }
          this.simulation.advance(1 / 60);
          this.processEvents();
          if (["Settlement", "GradeSettlement", "FailSettlement"].includes(this.simulation.snapshot.state)) break;
        }
        return this.simulation.snapshot;
      },
    };
    (globalThis as any).__furnaceFireAutomation__ = api;
    if ((globalThis as any).window) (globalThis as any).window.__furnaceFireAutomation__ = api;
    if ((globalThis as any).tt) (globalThis as any).tt.__furnaceFireAutomation__ = api;
  }
}
