import { _decorator, Component } from "cc";
import {
  CARDS,
  TOOLS,
  getCardById,
  getOrderById,
  getToolById,
  type OrderDefinition,
  type QualityResult,
} from "../core/model";
import { FIXED_DT, RoundSimulation, type GameEvent, type SimulationSnapshot } from "../core/simulation";
import {
  applyRoundResult,
  createInitialSaveData,
  purchaseTool,
  sanitizeSaveData,
  type SaveData,
} from "../core/save";
import { GrayboxView, type GrayboxCodexEntry, type GrayboxRenderState } from "../presentation/GrayboxView";
import type { ViewCommand } from "../presentation/ViewCommand";
import { formatText, MVP_TEXT } from "../data/text";
import type { PlatformPort } from "../services/platform-port";
import { createLocalPlatform } from "../services/local-platform";
import { createDouyinPlatform, type DouyinShareResult } from "../services/douyin-platform";

const { ccclass } = _decorator;

// Cocos supplies this compile-time build constant; Release can dead-code-eliminate the probe API.
declare const CC_DEBUG: boolean;

const P0_ORDER_IDS = ["manual-light-hook", "light-rack", "shade-holder", "plowshare", "small-bronze-bell"] as const;
const GRADE_LABEL = { coarse: "粗品", good: "良品", fine: "精品", divine: "神品" } as const;

export type RuntimeScreen =
  | "QuickStart"
  | "Settings"
  | "Shop"
  | "OrderSelect"
  | "OrderIntro"
  | "ToolSelect"
  | "LayoutSelect"
  | "Round"
  | "Settlement"
  | "Codex";

export interface FurnaceFireAutomationApi {
  getScreen(): RuntimeScreen;
  getState(): SimulationSnapshot | null;
  getRenderState(): GrayboxRenderState | null;
  getSaveData(): SaveData;
  selectOrder(orderId: string): boolean;
  confirmOrder(): boolean;
  selectTool(toolId?: string): boolean;
  unlockTool(toolId: string): boolean;
  showCodex(): void;
  backToShop(): void;
  startOrder(orderId: string, toolId?: string, layoutId?: string): void;
  chooseCard(cardId: string): void;
  returnToShop(): void;
  simulate(seconds: number, autoPaddle?: boolean): SimulationSnapshot | null;
  setPaused(paused: boolean): void;
}

function cloneSave(save: SaveData): SaveData {
  return JSON.parse(JSON.stringify(save)) as SaveData;
}

@ccclass("GrayboxGame")
export class GrayboxGame extends Component {
  private platform!: PlatformPort;
  private grayboxView!: GrayboxView;
  private simulation: RoundSimulation | null = null;
  private saveData: SaveData = createInitialSaveData();
  private currentOrder: OrderDefinition | null = null;
  private currentRoundId: string | null = null;
  private settledRoundId: string | null = null;
  private selectedToolId: string | null = null;
  private screen: RuntimeScreen = "Shop";
  private roundNumber = 0;
  private shopNotice = "";
  private settingsReturnScreen: RuntimeScreen = "Shop";
  private codexReturnScreen: RuntimeScreen = "Shop";
  private automationExposed = false;
  private initialized = false;
  private hidden = false;
  private automationPaused = false;
  private unsubscribeLifecycle: Array<() => void> = [];

  onLoad(): void {
    this.platform = typeof (globalThis as any).tt !== "undefined" ? createDouyinPlatform() : createLocalPlatform();
    this.grayboxView = new GrayboxView(this.node, (command) => this.handleViewCommand(command));
    this.unsubscribeLifecycle.push(this.platform.lifecycle.onShow(() => {
      this.hidden = false;
      this.refreshSafeArea();
    }));
    this.unsubscribeLifecycle.push(this.platform.lifecycle.onHide(() => {
      this.hidden = true;
    }));
    this.refreshSafeArea();
    this.exposeAutomation();
    void this.initialize();
  }

  onDestroy(): void {
    this.unsubscribeLifecycle.forEach((unsubscribe) => unsubscribe());
    this.unsubscribeLifecycle = [];
    this.grayboxView?.destroy();
    if (this.automationExposed) this.removeAutomation();
  }

  update(dt: number): void {
    if (this.automationPaused || this.hidden) return;
    this.grayboxView.tick(dt);
    if (!this.simulation || this.screen !== "Round") return;
    this.simulation.advance(dt);
    this.processEvents();
    const snapshot = this.simulation.snapshot;
    if (snapshot.state === "Choice") {
      this.grayboxView.setChoiceCountdown(snapshot.choiceRemainingMs);
    } else if (snapshot.state === "BossIntro") {
      this.grayboxView.showBossIntro(snapshot, this.getRenderState());
    } else if (snapshot.state === "RoundStart" || snapshot.state === "Playing" || snapshot.state === "Boss") {
      this.grayboxView.showRound(snapshot, this.getRenderState(), this.roundNumber);
    }
  }

  private async initialize(): Promise<void> {
    try {
      const loaded = await this.platform.storage.load();
      this.saveData = sanitizeSaveData(loaded ?? createInitialSaveData());
      if (this.saveData.diagnostics?.length) {
        this.shopNotice = MVP_TEXT["sys.error.body"];
        console.warn("[FurnaceFire] save diagnostics: " + JSON.stringify(this.saveData.diagnostics));
      }
    } catch (error) {
      this.saveData = createInitialSaveData();
      this.shopNotice = MVP_TEXT["sys.error.body"];
      console.warn("[FurnaceFire] save load failed: " + (error instanceof Error ? error.message : String(error)));
    }
    await this.grayboxView.loadAssets();
    this.initialized = true;
    this.platform.audio.setBgmEnabled(this.saveData.settings.sound);
    if (this.isNewPlayer()) this.showQuickStart();
    else this.showShop();
  }

  private p0Orders(): OrderDefinition[] {
    return P0_ORDER_IDS
      .map((id) => getOrderById(id))
      .filter((order): order is OrderDefinition => Boolean(order));
  }

  private isOrderUnlocked(orderId: string): boolean {
    const index = P0_ORDER_IDS.indexOf(orderId as typeof P0_ORDER_IDS[number]);
    if (index < 0 || index > this.saveData.campaign.currentOrderIndex) return false;
    return P0_ORDER_IDS.slice(0, index).every((id) => this.saveData.campaign.clearedOrderIds.indexOf(id) >= 0);
  }

  private isNewPlayer(): boolean {
    return this.saveData.campaign.currentOrderIndex === 0 && this.saveData.campaign.clearedOrderIds.length === 0;
  }

  private refreshSafeArea(): void {
    if (!this.platform || !this.grayboxView) return;
    this.grayboxView.setSafeAreaInsets(this.platform.safeArea.getInsets(), this.platform.safeArea.getWindowInfo());
  }

  private showQuickStart(): void {
    this.simulation = null;
    this.currentOrder = null;
    this.currentRoundId = null;
    this.settledRoundId = null;
    this.selectedToolId = null;
    this.shopNotice = "";
    this.screen = "QuickStart";
    const order = this.p0Orders()[Math.min(this.saveData.campaign.currentOrderIndex, P0_ORDER_IDS.length - 1)] ?? this.p0Orders()[0];
    if (order) this.grayboxView.showQuickStart(this.saveData.coins, this.saveData.campaign, order);
    else this.showShop();
  }

  private startQuickOrder(): void {
    if (!this.initialized || this.screen !== "QuickStart") return;
    const order = this.p0Orders()[Math.min(this.saveData.campaign.currentOrderIndex, P0_ORDER_IDS.length - 1)];
    if (!order || !this.isOrderUnlocked(order.id)) return;
    this.currentOrder = order;
    this.screen = "ToolSelect";
    this.selectedToolId = null;
    this.grayboxView.showToolSelect(order, TOOLS.filter((tool) => this.saveData.unlockedToolIds.indexOf(tool.id) >= 0));
    this.tapHaptics("light");
  }

  private showSettings(returnScreen: RuntimeScreen): void {
    if (!this.initialized) return;
    this.settingsReturnScreen = returnScreen;
    this.screen = "Settings";
    this.grayboxView.showSettings(this.saveData.settings, () => this.returnFromSettings());
  }

  private returnFromSettings(): void {
    if (this.settingsReturnScreen === "QuickStart") this.showQuickStart();
    else this.showShop();
  }

  private updateSetting(setting: "sound" | "haptics", enabled: boolean): void {
    if (!this.initialized || this.screen !== "Settings") return;
    this.saveData = { ...this.saveData, settings: { ...this.saveData.settings, [setting]: enabled } };
    if (setting === "sound") this.platform.audio.setBgmEnabled(enabled);
    this.grayboxView.showSettings(this.saveData.settings, () => this.returnFromSettings());
    void this.persistSave();
    if (setting === "haptics" && enabled) this.tapHaptics("light");
  }

  private showShop(): void {
    this.simulation = null;
    this.currentOrder = null;
    this.currentRoundId = null;
    this.settledRoundId = null;
    this.selectedToolId = null;
    this.screen = "Shop";
    this.refreshSafeArea();
    this.grayboxView.showShop(
      this.saveData.coins,
      this.saveData.campaign,
      this.saveData.unlockedToolIds,
      TOOLS,
      this.shopNotice,
    );
  }

  private showOrderSelect(): void {
    this.simulation = null;
    this.currentOrder = null;
    this.currentRoundId = null;
    this.selectedToolId = null;
    this.shopNotice = "";
    this.screen = "OrderSelect";
    this.refreshSafeArea();
    this.grayboxView.showOrderSelect(this.p0Orders(), this.saveData.campaign);
  }

  private selectOrder(orderId: string): boolean {
    if (!this.initialized || this.screen !== "OrderSelect") return false;
    const order = getOrderById(orderId);
    if (!order || P0_ORDER_IDS.indexOf(order.id as typeof P0_ORDER_IDS[number]) < 0 || !this.isOrderUnlocked(order.id)) return false;
    this.currentOrder = order;
    this.screen = "OrderIntro";
    this.grayboxView.showOrderIntro(order, P0_ORDER_IDS.indexOf(order.id as typeof P0_ORDER_IDS[number]));
    this.tapHaptics("light");
    return true;
  }

  private confirmOrder(): boolean {
    if (!this.initialized || this.screen !== "OrderIntro" || !this.currentOrder) return false;
    this.screen = "ToolSelect";
    this.selectedToolId = null;
    const tools = TOOLS.filter((tool) => this.saveData.unlockedToolIds.indexOf(tool.id) >= 0);
    this.grayboxView.showToolSelect(this.currentOrder, tools);
    this.tapHaptics("light");
    return true;
  }

  private selectTool(toolId?: string): boolean {
    if (!this.initialized || !this.currentOrder) return false;
    if (this.screen === "LayoutSelect" && !toolId) {
      this.confirmOrder();
      return true;
    }
    if (this.screen !== "ToolSelect") return false;
    const normalized = !toolId || toolId === "none" ? null : toolId;
    if (normalized && (!getToolById(normalized) || this.saveData.unlockedToolIds.indexOf(normalized) < 0)) return false;
    this.selectedToolId = normalized;
    if (normalized === "official-mold") {
      this.screen = "LayoutSelect";
      this.grayboxView.showLayoutSelect(this.currentOrder);
      return true;
    }
    this.startSelectedRound(normalized === "official-mold" ? "wall" : this.currentOrder.goal.type === "boss" ? "boss" : this.currentOrder.patternId);
    return true;
  }

  private selectLayout(layoutId: string): boolean {
    if (!this.initialized || this.screen !== "LayoutSelect" || this.selectedToolId !== "official-mold") return false;
    if (["wall", "gate", "spiral"].indexOf(layoutId) < 0) return false;
    this.startSelectedRound(layoutId);
    return true;
  }

  private unlockTool(toolId: string): boolean {
    if (!this.initialized || this.screen !== "Shop") return false;
    const tool = getToolById(toolId);
    if (!tool) {
      this.shopNotice = MVP_TEXT["sys.shop.toolInvalid"];
      this.showShop();
      return false;
    }
    if (this.saveData.unlockedToolIds.indexOf(toolId) >= 0) {
      this.shopNotice = formatText(MVP_TEXT["sys.shop.toolUnlocked"], { name: tool.name });
      this.showShop();
      return true;
    }
    const before = this.saveData;
    this.saveData = purchaseTool(before, toolId, tool.price);
    const purchased = this.saveData.unlockedToolIds.indexOf(toolId) >= 0;
    this.shopNotice = purchased
      ? formatText(MVP_TEXT["sys.shop.toolUnlocked"], { name: tool.name })
      : MVP_TEXT["sys.shop.toolInsufficient"];
    this.showShop();
    if (purchased) {
      void this.persistSave();
      this.tapHaptics("light");
    }
    return purchased;
  }

  private showCodex(): void {
    if (!this.initialized) return;
    this.codexReturnScreen = this.screen === "QuickStart" ? "QuickStart" : "Shop";
    this.screen = "Codex";
    this.shopNotice = "";
    const entries: GrayboxCodexEntry[] = this.p0Orders().map((order) => {
      const progress = this.saveData.codex[order.rewards.codexId] ?? { clears: 0, fails: 0 };
      return { id: order.rewards.codexId, name: order.name, clears: progress.clears, fails: progress.fails };
    });
    this.grayboxView.showCodex(entries, this.saveData.bonds.indexOf("shangyuan-lamps") >= 0, () => this.backToShop());
  }

  private backToShop(): void {
    if (!this.initialized || this.screen === "Round") return;
    if (this.screen === "Codex" && this.codexReturnScreen === "QuickStart") this.showQuickStart();
    else this.showShop();
    this.codexReturnScreen = "Shop";
  }

  private replayOrder(): void {
    if (!this.initialized || this.screen !== "Settlement" || !this.currentOrder) return;
    this.screen = "ToolSelect";
    this.selectedToolId = null;
    this.grayboxView.showToolSelect(this.currentOrder, TOOLS.filter((tool) => this.saveData.unlockedToolIds.indexOf(tool.id) >= 0));
    this.tapHaptics("light");
  }

  private async shareResult(): Promise<void> {
    if (!this.initialized || this.screen !== "Settlement" || !this.currentOrder) return;
    const share = (this.platform as typeof this.platform & { shareResult?: (payload: { title: string; query?: string }) => Promise<DouyinShareResult> }).shareResult;
    let outcome: DouyinShareResult = "unsupported";
    if (share) {
      try {
        outcome = await share.call(this.platform, {
          title: formatText(MVP_TEXT["sys.result.grade"], { ware: this.currentOrder.name, grade: GRADE_LABEL[this.simulation?.snapshot.grade ?? "coarse"], score: this.simulation?.snapshot.score ?? 0 }),
          query: "order=" + this.currentOrder.id,
        });
      } catch {
        outcome = "failed";
      }
    }
    const message = (MVP_TEXT as Readonly<Record<string, string>>)["sys.share." + outcome] ?? MVP_TEXT["sys.share.failed"];
    if (this.screen === "Settlement") this.grayboxView.showNotice(message);
  }

  private tapHaptics(pattern: "light" | "medium"): void {
    if (this.saveData.settings.haptics) this.platform.haptics.tap(pattern);
  }

  private startSelectedRound(layoutId: string): void {
    if (!this.currentOrder) return;
    const order = this.currentOrder;
    this.roundNumber += 1;
    this.currentRoundId = `${Date.now()}-${this.roundNumber}`;
    this.settledRoundId = null;
    this.simulation = new RoundSimulation({
      order,
      toolId: this.selectedToolId ?? undefined,
      layoutId,
      seed: order.seed ?? "2026-12-01",
    });
    this.simulation.handleCommand({
      type: "START_ROUND",
      orderId: order.id,
      toolId: this.selectedToolId ?? undefined,
      layoutId,
      extraCardIds: this.saveData.bonds.indexOf("shangyuan-lamps") >= 0 ? ["ask-help"] : undefined,
    });
    this.screen = "Round";
    this.grayboxView.showRound(this.simulation.snapshot, this.getRenderState(), this.roundNumber);
    this.processEvents();
  }

  private handleViewCommand(command: ViewCommand): void {
    if (!this.initialized) return;
    switch (command.type) {
      case "START_QUICK_ORDER":
        this.startQuickOrder();
        return;
      case "OPEN_ORDERS":
        if (this.screen === "Shop" || this.screen === "QuickStart" || this.screen === "OrderIntro" || this.screen === "ToolSelect" || this.screen === "LayoutSelect") this.showOrderSelect();
        return;
      case "SELECT_ORDER":
        this.selectOrder(command.orderId);
        return;
      case "CONFIRM_ORDER":
        this.confirmOrder();
        return;
      case "SELECT_TOOL":
        this.selectTool(command.toolId);
        return;
      case "SELECT_LAYOUT":
        this.selectLayout(command.layoutId);
        return;
      case "UNLOCK_TOOL":
        this.unlockTool(command.toolId);
        return;
      case "SHOW_CODEX":
        if (this.screen === "Shop" || this.screen === "QuickStart") this.showCodex();
        return;
      case "SHOW_SETTINGS":
        if (this.screen === "Shop" || this.screen === "QuickStart") this.showSettings(this.screen);
        return;
      case "SET_SOUND":
        this.updateSetting("sound", Boolean(command.enabled));
        return;
      case "SET_HAPTICS":
        this.updateSetting("haptics", Boolean(command.enabled));
        return;
      case "BACK_TO_SHOP":
        this.backToShop();
        return;
      case "RETURN_TO_SHOP":
        if (this.screen === "Settlement") {
          this.refreshSafeArea();
          if (this.isNewPlayer()) this.showQuickStart();
          else this.showShop();
        }
        return;
      case "REPLAY_ORDER":
        this.replayOrder();
        return;
      case "SHARE_RESULT":
        void this.shareResult();
        return;
      case "MOVE_PADDLE_BY":
      case "LAUNCH_BALL":
      case "CHOOSE_CARD":
        this.simulation?.handleCommand(command);
        this.processEvents();
        return;
    }
  }

  private playSfx(id: string): void {
    if (this.saveData.settings.sound) this.platform.audio.playSfx(id);
  }

  private processEvents(): void {
    if (!this.simulation) return;
    const events = this.simulation.drainEvents();
    for (const event of events) {
      this.grayboxView.handleEvent(event);
      this.handleEvent(event);
    }
  }

  private handleEvent(event: GameEvent): void {
    if (event.type === "STATE_CHANGED") {
      if (event.state === "RoundStart" || event.state === "Playing" || event.state === "Boss") {
        if (this.screen === "Round" && this.simulation) this.grayboxView.showRound(this.simulation.snapshot, this.getRenderState(), this.roundNumber);
      } else if (event.state === "BossIntro") {
        if (this.screen === "Round" && this.simulation) this.grayboxView.showBossIntro(this.simulation.snapshot, this.getRenderState());
      }
      return;
    }
    if (event.type === "CHOICE_OPEN") {
      if (this.screen !== "Round") return;
      const cards = event.cardIds.map(getCardById).filter((card): card is NonNullable<typeof card> => Boolean(card));
      this.grayboxView.showChoice(cards, event.timeoutMs);
      return;
    }
    if (event.type === "ROUND_ENDED") {
      this.settleRound(event.result);
      return;
    }
    if (event.type === "PADDLE_HIT") {
      this.playSfx("paddle-hit");
      return;
    }
    if (event.type === "BRICK_HIT") {
      this.playSfx("brick-hit");
      return;
    }
    if (event.type === "DROP_PICKED_UP") {
      this.playSfx("drop-pickup");
      return;
    }
    if (event.type === "OVERDRIVE_START") {
      this.playSfx("overdrive");
      return;
    }
    if (event.type === "OVERDRIVE_END") {
      this.playSfx("overdrive-end");
      return;
    }
    if (event.type === "COMBO_MILESTONE") {
      this.playSfx("combo");
      return;
    }
    if (event.type === "BRICK_DESTROYED") {
      this.playSfx("brick-break");
      return;
    }
    if (event.type === "BALL_LOST") {
      this.playSfx("ball-lost");
      this.tapHaptics("medium");
      return;
    }
    if (event.type === "SAVE_FAILED") {
      console.warn("[FurnaceFire] simulation: " + event.error);
    }
  }

  private settleRound(result: QualityResult): void {
    if (!this.currentOrder || !this.currentRoundId || this.settledRoundId === this.currentRoundId || !result) return;
    this.settledRoundId = this.currentRoundId;
    const before = this.saveData;
    const orderIndex = P0_ORDER_IDS.indexOf(this.currentOrder.id as typeof P0_ORDER_IDS[number]);
    this.saveData = applyRoundResult(before, {
      roundId: this.currentRoundId,
      orderId: this.currentOrder.id,
      codexId: this.currentOrder.rewards.codexId,
      elapsedMs: this.simulation?.snapshot.elapsedMs ?? 0,
      orderIndex,
      advanceCampaign: result.result === "clear",
      result,
    });
    const bondUnlocked = before.bonds.indexOf("shangyuan-lamps") < 0 && this.saveData.bonds.indexOf("shangyuan-lamps") >= 0;
    const campaignAdvanced = result.result === "clear" && (
      this.saveData.campaign.currentOrderIndex > before.campaign.currentOrderIndex
      || this.saveData.campaign.clearedOrderIds.length > before.campaign.clearedOrderIds.length
    );
    const chapterCompleted = !before.campaign.chapterCompleted && this.saveData.campaign.chapterCompleted;
    this.screen = "Settlement";
    this.grayboxView.showSettlement(this.currentOrder, result, { bondUnlocked, campaignAdvanced, chapterCompleted });
    this.playSfx(result.result === "fail" ? "round-fail" : "round-clear");
    void this.persistSave();
  }

  private async persistSave(): Promise<void> {
    try {
      await this.platform.storage.save(this.saveData);
    } catch (error) {
      console.warn("[FurnaceFire] save failed: " + (error instanceof Error ? error.message : String(error)));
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

  private removeAutomation(): void {
    delete (globalThis as any).__furnaceFireAutomation__;
    if ((globalThis as any).window) delete (globalThis as any).window.__furnaceFireAutomation__;
    if ((globalThis as any).tt) delete (globalThis as any).tt.__furnaceFireAutomation__;
    this.automationExposed = false;
  }

  private exposeAutomation(): void {
    if (typeof CC_DEBUG === "undefined" || !CC_DEBUG) return;
    const api: FurnaceFireAutomationApi = {
      getScreen: () => this.screen,
      getState: () => this.simulation?.snapshot ?? null,
      getRenderState: () => this.simulation?.getRenderState() ?? null,
      getSaveData: () => cloneSave(this.saveData),
      setPaused: (paused) => { this.automationPaused = Boolean(paused); },
      selectOrder: (orderId) => this.selectOrder(orderId),
      confirmOrder: () => this.confirmOrder(),
      selectTool: (toolId) => this.selectTool(toolId),
      unlockTool: (toolId) => this.unlockTool(toolId),
      showCodex: () => this.showCodex(),
      backToShop: () => this.backToShop(),
      startOrder: (orderId, toolId, layoutId) => {
        if (this.screen === "Shop" || this.screen === "QuickStart") this.showOrderSelect();
        if (!this.selectOrder(orderId)) return;
        this.confirmOrder();
        this.selectTool(toolId);
        if (layoutId && this.screen === "LayoutSelect") this.selectLayout(layoutId);
      },
      chooseCard: (cardId) => this.handleViewCommand({ type: "CHOOSE_CARD", cardId }),
      returnToShop: () => this.handleViewCommand({ type: "RETURN_TO_SHOP" }),
      simulate: (seconds, autoPaddle = true) => {
        if (!this.simulation || !Number.isFinite(seconds) || seconds <= 0) return this.simulation?.snapshot ?? null;
        const steps = Math.ceil(Math.min(seconds, 600) * 60);
        for (let i = 0; i < steps; i++) {
          const snapshot = this.simulation.snapshot;
          if (snapshot.state === "Choice") {
            const cardId = snapshot.offeredCardIds[0] ?? CARDS[0].id;
            this.simulation.handleCommand({ type: "CHOOSE_CARD", cardId });
          } else if (autoPaddle && (snapshot.state === "Playing" || snapshot.state === "Boss")) {
            const balls = this.simulation.getRenderState().balls;
            let lowest = balls.length > 0 ? balls[0] : null;
            for (const ball of balls) if (!lowest || ball.y < lowest.y) lowest = ball;
            if (lowest) this.simulation.handleCommand({ type: "SET_PADDLE_X", x: lowest.x + Math.sin(i * 0.03) * 30 });
          }
          this.simulation.stepFixed();
          this.processEvents();
          this.grayboxView.tick(FIXED_DT);
          if (this.screen === "Settlement") break;
        }
        return this.simulation.snapshot;
      },
    };
    (globalThis as any).__furnaceFireAutomation__ = api;
    if ((globalThis as any).window) (globalThis as any).window.__furnaceFireAutomation__ = api;
    if ((globalThis as any).tt) (globalThis as any).tt.__furnaceFireAutomation__ = api;
    this.automationExposed = true;
  }
}
