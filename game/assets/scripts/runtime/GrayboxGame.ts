import { _decorator, Component } from "cc";
import {
  CARDS,
  TOOLS,
  V05_ORDERS,
  generateDailyOffers,
  getCardById,
  getOrderById,
  getRarityConfig,
  getToolById,
  getV05OrderById,
  type OrderDefinition,
  type QualityResult,
} from "../core/model";
import { FIXED_DT, RoundSimulation, type GameEvent, type SimulationSnapshot } from "../core/simulation";
import {
  SKIN_IDS,
  checkout,
  createInitialSaveData,
  getUnlockedSetIds,
  purchaseTool,
  queueSettlement,
  sanitizeSaveData,
  selectDailyOrder,
  selectSkin,
  setDailyOffers,
  type ArtifactId,
  type PendingSettlement,
  type SaveData,
  type SetId,
  type SkinId,
} from "../core/save";
import {
  GrayboxView,
  type DailyOrderView,
  type GrayboxCodexEntry,
  type GrayboxCodexSetView,
  type GrayboxRenderState,
} from "../presentation/GrayboxView";
import type { ViewCommand } from "../presentation/ViewCommand";
import { formatText, MVP_TEXT } from "../data/text";
import type { PlatformPort } from "../services/platform-port";
import { createLocalPlatform } from "../services/local-platform";
import { createDouyinPlatform, type DouyinShareResult } from "../services/douyin-platform";

const { ccclass } = _decorator;
declare const CC_DEBUG: boolean;

const P0_ORDER_IDS = ["manual-light-hook", "light-rack", "shade-holder", "plowshare", "small-bronze-bell"] as const;
const GRADE_LABEL = { coarse: "粗品", good: "良品", fine: "精品", divine: "神品" } as const;
const CUSTOMER_NAMES: Readonly<Record<string, string>> = { cui: "老崔", tie: "铁娘子", monastery: "寺僧", alu: "阿鲁", tongbo: "铜伯", zhishi: "志士" };
const SET_DEFS: ReadonlyArray<{ id: SetId; name: string; description: string; reward: string }> = [
  { id: "shangyuan-lamps", name: "上元灯器", description: "灯钩、灯架、灯罩托", reward: "挡板皮肤·余火纹" },
  { id: "liujin", name: "流金器坯", description: "四件器物达到稀有", reward: "余火珠拖尾·流金" },
  { id: "buxi", name: "不熄炉心", description: "五件器物达到史诗", reward: "炼器核心特效·不熄炉心" },
];

const MAX_SFX_PER_FRAME = 4;

function sfxPriority(id: string): number {
  if (id === "overdrive" || id === "overdrive-end" || id === "round-clear" || id === "round-fail" || id === "ball-lost" || id === "core-break") return 3;
  if (id === "paddle-hit" || id === "core-hit" || id === "drop-pickup" || id === "combo") return 2;
  return 1;
}

export type RuntimeScreen =
  | "DailyOrders"
  | "Guide"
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
  getPerformanceStats(): ReturnType<GrayboxView["getPerformanceStats"]> | null;
  getSaveData(): SaveData;
  selectDailyOrder(orderId: string, offerId?: string): boolean;
  confirmDailyOrder(orderId: string, offerId?: string): boolean;
  checkout(): void;
  selectSkin(skinId: string): boolean;
  showGuide(): void;
  openDailyOrders(): void;
  selectOrder(orderId: string): boolean;
  confirmOrder(): boolean;
  selectTool(toolId?: string): boolean;
  unlockTool(toolId: string): boolean;
  showCodex(): void;
  backToShop(): void;
  startOrder(orderId: string, toolId?: string, layoutId?: string): void;
  chooseCard(cardId: string): void;
  returnToShop(): void;
  simulate(seconds: number, autoPaddle?: boolean, autoChoose?: boolean, render?: boolean): SimulationSnapshot | null;
  setPaused(paused: boolean): void;
}

function cloneSave(save: SaveData): SaveData {
  return JSON.parse(JSON.stringify(save)) as SaveData;
}

function localDateKey(date = new Date()): string {
  const year = date.getFullYear();
  const monthValue = date.getMonth() + 1;
  const dayValue = date.getDate();
  const month = (monthValue < 10 ? "0" : "") + monthValue;
  const day = (dayValue < 10 ? "0" : "") + dayValue;
  return year + "-" + month + "-" + day;
}

function qualityFromPending(pending: PendingSettlement): QualityResult {
  return {
    score: pending.score,
    grade: pending.grade,
    completion: pending.coreDefeated ? 1 : 0,
    fireLeftRatio: 0,
    maxCombo: 0,
    eyeClearRatio: 0,
    result: pending.result,
    coreDefeated: pending.coreDefeated,
    price: pending.price,
    reasons: pending.result === "fail" ? ["余火归零，按粗品半价结算"] : ["炼器核心已击破"],
  };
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
  private selectedDailyOfferId: string | null = null;
  private screen: RuntimeScreen = "DailyOrders";
  private roundNumber = 0;
  private shopNotice = "";
  private settingsReturnScreen: RuntimeScreen = "DailyOrders";
  private codexReturnScreen: RuntimeScreen = "DailyOrders";
  private guideReturnScreen: RuntimeScreen = "DailyOrders";
  private reducedEffects = false;
  private automationExposed = false;
  private initialized = false;
  private hidden = false;
  private automationPaused = false;
  private unsubscribeLifecycle: Array<() => void> = [];
  private pendingSfx = new Set<string>();
  private audioFrameSfxIds = new Set<string>();
  private audioFrameSfxCount = 0;
  private overdriveActive = false;

  onLoad(): void {
    this.platform = typeof (globalThis as any).tt !== "undefined" ? createDouyinPlatform() : createLocalPlatform();
    this.grayboxView = new GrayboxView(this.node, (command) => this.handleViewCommand(command), (name) => this.platform.assets.load(name));
    this.unsubscribeLifecycle.push(this.platform.lifecycle.onShow(() => {
      this.hidden = false;
      this.refreshSafeArea();
    }));
    this.unsubscribeLifecycle.push(this.platform.lifecycle.onHide(() => { this.hidden = true; }));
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
    this.beginAudioFrame();
    if (this.automationPaused || this.hidden) return;
    this.grayboxView.tick(dt);
    if (!this.simulation || this.screen !== "Round") return;
    this.simulation.advance(dt);
    this.processEvents();
    const snapshot = this.simulation.snapshot;
    if (this.grayboxView.shouldSkipRoundRender()) return;
    if (snapshot.state === "BossIntro") this.grayboxView.showBossIntro(snapshot, this.getRenderState());
    else if (snapshot.state === "RoundStart" || snapshot.state === "Playing" || snapshot.state === "Boss") {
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
    this.ensureDailyOffers();
    await this.grayboxView.loadAssets();
    this.initialized = true;
    this.platform.audio.setBgmEnabled(this.saveData.settings.sound);
    if (this.saveData.pendingSettlement) this.showPendingSettlement(this.saveData.pendingSettlement);
    else this.showDailyOrders();
  }

  private ensureDailyOffers(): void {
    if (this.saveData.dailyOffers.length > 0) return;
    this.saveData = setDailyOffers(this.saveData, generateDailyOffers(this.saveData.dayNumber, localDateKey()));
  }

  private p0Orders(): OrderDefinition[] {
    return P0_ORDER_IDS.map((id) => getOrderById(id)).filter((order): order is OrderDefinition => Boolean(order));
  }

  private artifactOrders(): OrderDefinition[] {
    const ids = ["light-hook-normal", "light-rack-normal", "shade-holder-normal", "plowshare-normal", "small-bronze-bell-normal"];
    return ids.map((id) => getV05OrderById(id)).filter((order): order is OrderDefinition => Boolean(order));
  }

  private refreshSafeArea(): void {
    if (!this.platform || !this.grayboxView) return;
    this.grayboxView.setSafeAreaInsets(this.platform.safeArea.getInsets(), this.platform.safeArea.getWindowInfo());
  }

  private dailyOrderViews(): DailyOrderView[] {
    const rows: DailyOrderView[] = [];
    for (const offer of this.saveData.dailyOffers) {
      const order = getV05OrderById(offer.orderId);
      if (!order) continue;
      const config = getRarityConfig(offer.rarity);
      rows.push({
        id: order.id,
        orderId: order.id,
        ware: order.name.split("·")[0],
        customerId: order.customerId,
        customerName: CUSTOMER_NAMES[order.customerId] ?? order.customerId,
        rarity: offer.rarity,
        basePrice: order.basePrice,
        brickCount: config.brickCount,
        coreHp: config.coreMaxHp,
      });
    }
    return rows;
  }

  private showDailyOrders(selectedOfferId = this.selectedDailyOfferId): void {
    if (!this.initialized) return;
    if (this.saveData.pendingSettlement) {
      this.showPendingSettlement(this.saveData.pendingSettlement);
      return;
    }
    this.ensureDailyOffers();
    this.simulation = null;
    this.currentOrder = null;
    this.currentRoundId = null;
    this.settledRoundId = null;
    this.selectedToolId = null;
    this.selectedDailyOfferId = selectedOfferId;
    this.overdriveActive = false;
    this.screen = "DailyOrders";
    this.refreshSafeArea();
    this.grayboxView.showDailyOrders(this.dailyOrderViews(), this.saveData.dayNumber, this.saveData.coins, selectedOfferId ?? "");
  }

  private selectDailyOrder(orderId: string, offerId = orderId): boolean {
    if (!this.initialized || this.screen !== "DailyOrders") return false;
    const offer = this.saveData.dailyOffers.find((item) => item.orderId === orderId);
    const order = getV05OrderById(orderId);
    if (!offer || !order) return false;
    this.selectedDailyOfferId = offerId || orderId;
    this.currentOrder = order;
    this.grayboxView.showDailyOrders(this.dailyOrderViews(), this.saveData.dayNumber, this.saveData.coins, this.selectedDailyOfferId);
    this.tapHaptics("light");
    void this.persistSave();
    return true;
  }

  private confirmDailyOrder(orderId: string, offerId = orderId): boolean {
    if (!this.initialized || this.screen !== "DailyOrders" || !this.currentOrder) return false;
    if (this.selectedDailyOfferId !== (offerId || orderId)) return false;
    this.screen = "OrderIntro";
    this.grayboxView.showOrderIntro(this.currentOrder, Math.max(0, V05_ORDERS.indexOf(this.currentOrder)));
    this.tapHaptics("light");
    return true;
  }

  private startQuickOrder(): void {
    if (!this.initialized || this.screen !== "DailyOrders") return;
    const first = this.saveData.dailyOffers[0];
    if (!first) return;
    if (!this.selectDailyOrder(first.orderId, first.orderId)) return;
    this.confirmDailyOrder(first.orderId, first.orderId);
  }

  private showGuide(): void {
    if (!this.initialized) return;
    this.guideReturnScreen = this.screen;
    this.screen = "Guide";
    this.grayboxView.showGuide(() => this.returnFromGuide());
  }

  private returnFromGuide(): void {
    if (this.guideReturnScreen === "Shop") this.showShop();
    else if (this.guideReturnScreen === "DailyOrders") this.showDailyOrders();
    else if (this.guideReturnScreen === "Codex") this.showCodex();
    else this.showDailyOrders();
  }

  private showSettings(returnScreen: RuntimeScreen): void {
    if (!this.initialized) return;
    this.settingsReturnScreen = returnScreen;
    this.screen = "Settings";
    this.grayboxView.showSettings(this.saveData.settings, () => this.returnFromSettings(), this.reducedEffects);
  }

  private returnFromSettings(): void {
    if (this.settingsReturnScreen === "Shop") this.showShop();
    else if (this.settingsReturnScreen === "Guide") this.showGuide();
    else this.showDailyOrders();
  }

  private updateSetting(setting: "sound" | "haptics", enabled: boolean): void {
    if (!this.initialized || this.screen !== "Settings") return;
    this.saveData = { ...this.saveData, settings: { ...this.saveData.settings, [setting]: enabled } };
    if (setting === "sound") this.platform.audio.setBgmEnabled(enabled);
    this.grayboxView.showSettings(this.saveData.settings, () => this.returnFromSettings(), this.reducedEffects);
    void this.persistSave();
    if (setting === "haptics" && enabled) this.tapHaptics("light");
  }

  private setReducedEffects(enabled: boolean): void {
    this.reducedEffects = Boolean(enabled);
    this.grayboxView.setReducedEffects(this.reducedEffects);
    if (this.screen === "Settings") this.grayboxView.showSettings(this.saveData.settings, () => this.returnFromSettings(), this.reducedEffects);
  }

  private showShop(): void {
    if (!this.initialized) return;
    if (this.saveData.pendingSettlement) {
      this.showPendingSettlement(this.saveData.pendingSettlement);
      return;
    }
    this.simulation = null;
    this.currentOrder = null;
    this.currentRoundId = null;
    this.settledRoundId = null;
    this.selectedToolId = null;
    this.overdriveActive = false;
    this.screen = "Shop";
    this.refreshSafeArea();
    this.grayboxView.showShop(this.saveData.coins, this.saveData.campaign, this.saveData.unlockedToolIds, TOOLS, this.shopNotice);
  }

  private showOrderSelect(): void {
    this.showDailyOrders("");
  }

  private selectOrder(orderId: string): boolean {
    const v05 = getV05OrderById(orderId);
    if (v05) return this.selectDailyOrder(orderId, orderId);
    if (!this.initialized || this.screen !== "OrderSelect") return false;
    const order = getOrderById(orderId);
    if (!order || P0_ORDER_IDS.indexOf(order.id as typeof P0_ORDER_IDS[number]) < 0) return false;
    this.currentOrder = order;
    this.screen = "OrderIntro";
    this.grayboxView.showOrderIntro(order, P0_ORDER_IDS.indexOf(order.id as typeof P0_ORDER_IDS[number]));
    return true;
  }

  private confirmOrder(): boolean {
    if (!this.initialized || this.screen !== "OrderIntro" || !this.currentOrder) return false;
    this.screen = "ToolSelect";
    this.selectedToolId = null;
    this.grayboxView.showToolSelect(this.currentOrder, TOOLS.filter((tool) => this.saveData.unlockedToolIds.indexOf(tool.id) >= 0));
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
    this.saveData = purchaseTool(this.saveData, toolId, tool.price);
    const purchased = this.saveData.unlockedToolIds.indexOf(toolId) >= 0;
    this.shopNotice = purchased ? formatText(MVP_TEXT["sys.shop.toolUnlocked"], { name: tool.name }) : MVP_TEXT["sys.shop.toolInsufficient"];
    this.showShop();
    if (purchased) {
      void this.persistSave();
      this.tapHaptics("light");
    }
    return purchased;
  }

  private showCodex(): void {
    if (!this.initialized) return;
    this.codexReturnScreen = this.screen === "Shop" ? "Shop" : "DailyOrders";
    this.screen = "Codex";
    const entries: GrayboxCodexEntry[] = this.artifactOrders().map((order) => {
      const progress = this.saveData.codex[order.rewards.codexId];
      return {
        id: order.rewards.codexId,
        name: order.name.split("·")[0],
        clears: progress?.clears ?? 0,
        fails: progress?.fails ?? 0,
        wareId: order.rewards.codexId,
        highestRarity: progress?.highestRarity,
      };
    });
    const unlocked = new Set<SetId>(getUnlockedSetIds(this.saveData.codex));
    const sets: GrayboxCodexSetView[] = SET_DEFS.map((set) => ({ ...set, unlocked: unlocked.has(set.id) }));
    this.grayboxView.showCodexV05(entries, sets, this.saveData.selectedSkin, () => this.backToShop());
  }

  private chooseSkin(skinId: string): boolean {
    if (!this.initialized || SKIN_IDS.indexOf(skinId as SkinId) < 0) return false;
    this.saveData = selectSkin(this.saveData, skinId as SkinId);
    void this.persistSave();
    if (this.screen === "Codex") this.showCodex();
    return true;
  }

  private backToShop(): void {
    if (!this.initialized || this.screen === "Round") return;
    if (this.screen === "Guide") {
      this.returnFromGuide();
      return;
    }
    if (this.screen === "Codex") {
      if (this.codexReturnScreen === "Shop") this.showShop();
      else this.showDailyOrders();
      return;
    }
    if (this.screen === "Settlement" && this.saveData.pendingSettlement) {
      this.checkout();
      return;
    }
    this.showShop();
  }

  private replayOrder(): void {
    if (!this.initialized || this.screen !== "Settlement") return;
    if (this.saveData.pendingSettlement) this.checkout();
    else this.showDailyOrders();
  }

  private checkout(): void {
    if (!this.initialized) return;
    const pending = this.saveData.pendingSettlement;
    if (!pending) {
      this.showDailyOrders();
      return;
    }
    this.saveData = checkout(this.saveData, pending.roundId);
    this.saveData = setDailyOffers(this.saveData, generateDailyOffers(this.saveData.dayNumber, localDateKey()));
    this.selectedDailyOfferId = null;
    this.showDailyOrders("");
    void this.persistSave();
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
    this.saveData = selectDailyOrder(this.saveData, order.id);
    this.roundNumber += 1;
    this.currentRoundId = Date.now() + "-" + this.roundNumber;
    this.settledRoundId = null;
    this.overdriveActive = false;
    this.simulation = new RoundSimulation({
      order,
      toolId: this.selectedToolId ?? undefined,
      layoutId,
      seed: order.seed ?? "2026-12-02",
      extraCardIds: this.saveData.bonds.indexOf("shangyuan-lamps") >= 0 ? ["ask-help"] : undefined,
      skinId: this.saveData.selectedSkin,
    });
    this.simulation.handleCommand({
      type: "START_ROUND",
      orderId: order.id,
      toolId: this.selectedToolId ?? undefined,
      layoutId,
      extraCardIds: this.saveData.bonds.indexOf("shangyuan-lamps") >= 0 ? ["ask-help"] : undefined,
      skinId: this.saveData.selectedSkin,
    });
    this.screen = "Round";
    this.grayboxView.showRound(this.simulation.snapshot, this.getRenderState(), this.roundNumber);
    this.processEvents();
  }

  private handleViewCommand(command: ViewCommand): void {
    if (!this.initialized) return;
    switch (command.type) {
      case "START_QUICK_ORDER": this.startQuickOrder(); return;
      case "OPEN_DAILY_ORDERS": this.showDailyOrders(""); return;
      case "SELECT_DAILY_ORDER": this.selectDailyOrder(command.orderId, command.offerId); return;
      case "CONFIRM_DAILY_ORDER": this.confirmDailyOrder(command.orderId, command.offerId); return;
      case "SHOW_GUIDE": this.showGuide(); return;
      case "OPEN_ORDERS": this.showDailyOrders(""); return;
      case "SELECT_ORDER": this.selectOrder(command.orderId); return;
      case "CONFIRM_ORDER": this.confirmOrder(); return;
      case "SELECT_TOOL": this.selectTool(command.toolId); return;
      case "SELECT_LAYOUT": this.selectLayout(command.layoutId); return;
      case "UNLOCK_TOOL": this.unlockTool(command.toolId); return;
      case "SHOW_CODEX": this.showCodex(); return;
      case "SELECT_SKIN": this.chooseSkin(command.skinId); return;
      case "SHOW_SETTINGS": this.showSettings(this.screen); return;
      case "SET_SOUND": this.updateSetting("sound", Boolean(command.enabled)); return;
      case "SET_HAPTICS": this.updateSetting("haptics", Boolean(command.enabled)); return;
      case "SET_REDUCED_EFFECTS": this.setReducedEffects(Boolean(command.enabled)); return;
      case "BACK_TO_SHOP": this.backToShop(); return;
      case "RETURN_TO_SHOP": if (this.screen === "Settlement") this.checkout(); return;
      case "REPLAY_ORDER": this.replayOrder(); return;
      case "CHECKOUT": this.checkout(); return;
      case "SHARE_RESULT": void this.shareResult(); return;
      case "MOVE_PADDLE_BY":
      case "LAUNCH_BALL":
      case "CHOOSE_CARD":
        this.simulation?.handleCommand(command);
        this.processEvents();
        return;
    }
  }

  private beginAudioFrame(): void {
    this.pendingSfx.clear();
    this.audioFrameSfxIds.clear();
    this.audioFrameSfxCount = 0;
  }

  private playSfx(id: string): void {
    if (!this.saveData.settings.sound || this.audioFrameSfxIds.has(id)) return;
    if (this.overdriveActive && (id === "brick-hit" || id === "heavy-brick-hit" || id === "eye-brick-hit" || id === "bounce-brick-hit")) return;
    this.pendingSfx.add(id);
  }

  private flushSfx(): void {
    if (this.pendingSfx.size === 0) return;
    const ids = Array.from(this.pendingSfx).sort((a, b) => sfxPriority(b) - sfxPriority(a));
    this.pendingSfx.clear();
    for (const id of ids) {
      if (this.audioFrameSfxCount >= MAX_SFX_PER_FRAME) break;
      if (this.audioFrameSfxIds.has(id)) continue;
      this.audioFrameSfxIds.add(id);
      this.audioFrameSfxCount += 1;
      this.platform.audio.playSfx(id);
    }
  }

  private processEvents(): void {
    if (!this.simulation) return;
    const events = this.simulation.drainEvents();
    for (const event of events) {
      this.grayboxView.handleEvent(event);
      this.handleEvent(event);
    }
    this.flushSfx();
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
      this.grayboxView.showChoice(cards, 0);
      return;
    }
    if (event.type === "ROUND_ENDED") {
      this.settleRound(event.result);
      return;
    }
    if (event.type === "PADDLE_HIT") { this.playSfx("paddle-hit"); return; }
    if (event.type === "BRICK_HIT") {
      const id = event.brickType === "heavy" ? "heavy-brick-hit" : event.brickType === "eye" ? "eye-brick-hit" : event.brickType === "rebound" ? "bounce-brick-hit" : "brick-hit";
      this.playSfx(id);
      return;
    }
    if (event.type === "CORE_HIT") { this.playSfx("core-hit"); return; }
    if (event.type === "BUMPER_HIT") { this.playSfx("bounce-brick-hit"); return; }
    if (event.type === "DROP_PICKED_UP") { this.playSfx("drop-pickup"); return; }
    if (event.type === "OVERDRIVE_START") { this.overdriveActive = true; this.playSfx("overdrive"); return; }
    if (event.type === "OVERDRIVE_END") { this.overdriveActive = false; this.playSfx("overdrive-end"); return; }
    if (event.type === "COMBO_MILESTONE") { this.playSfx("combo"); return; }
    if (event.type === "BRICK_DESTROYED") {
      const id = event.brickType === "heavy" ? "heavy-brick-break" : event.brickType === "eye" ? "eye-brick-break" : "brick-break";
      this.playSfx(id);
      return;
    }
    if (event.type === "BALL_LOST") {
      this.playSfx("ball-lost");
      this.tapHaptics("medium");
      return;
    }
    if (event.type === "SAVE_FAILED") console.warn("[FurnaceFire] simulation: " + event.error);
  }

  private settleRound(result: QualityResult): void {
    if (!this.currentOrder || !this.currentRoundId || this.settledRoundId === this.currentRoundId || !result) return;
    this.settledRoundId = this.currentRoundId;
    this.overdriveActive = false;
    const before = this.saveData;
    const rarity = this.currentOrder.rarity ?? "normal";
    this.saveData = queueSettlement(before, {
      roundId: this.currentRoundId,
      orderId: this.currentOrder.id,
      artifactId: this.currentOrder.rewards.codexId as ArtifactId,
      rarity,
      result,
      grade: result.grade,
      basePrice: this.currentOrder.basePrice,
      coreDefeated: result.coreDefeated,
      elapsedMs: this.simulation?.snapshot.elapsedMs ?? 0,
      orderIndex: V05_ORDERS.indexOf(this.currentOrder),
      advanceCampaign: result.result === "clear",
    });
    const bondUnlocked = before.bonds.indexOf("shangyuan-lamps") < 0 && this.saveData.bonds.indexOf("shangyuan-lamps") >= 0;
    const campaignAdvanced = this.saveData.campaign.currentOrderIndex > before.campaign.currentOrderIndex || this.saveData.campaign.clearedOrderIds.length > before.campaign.clearedOrderIds.length;
    const chapterCompleted = !before.campaign.chapterCompleted && this.saveData.campaign.chapterCompleted;
    this.screen = "Settlement";
    this.grayboxView.showSettlement(this.currentOrder, result, { bondUnlocked, campaignAdvanced, chapterCompleted });
    this.playSfx(result.result === "fail" ? "round-fail" : "round-clear");
    void this.persistSave();
  }

  private showPendingSettlement(pending: PendingSettlement): void {
    const order = getV05OrderById(pending.orderId) ?? getOrderById(pending.orderId);
    if (!order) {
      this.showDailyOrders("");
      return;
    }
    this.currentOrder = order;
    this.screen = "Settlement";
    this.grayboxView.showSettlement(order, qualityFromPending(pending), { campaignAdvanced: false, chapterCompleted: false });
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
      bumpers: [],
      core: null,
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
    // Built Debug packages do not always define CC_DEBUG; Release builds remove this API in post-processing.
    if (typeof CC_DEBUG !== "undefined" && !CC_DEBUG) return;
    const api: FurnaceFireAutomationApi = {
      getScreen: () => this.screen,
      getState: () => this.simulation?.snapshot ?? null,
      getRenderState: () => this.simulation?.getRenderState() ?? null,
      getPerformanceStats: () => this.grayboxView?.getPerformanceStats() ?? null,
      getSaveData: () => cloneSave(this.saveData),
      setPaused: (paused) => { this.automationPaused = Boolean(paused); },
      selectDailyOrder: (orderId, offerId) => this.selectDailyOrder(orderId, offerId),
      confirmDailyOrder: (orderId, offerId) => this.confirmDailyOrder(orderId, offerId),
      checkout: () => this.checkout(),
      selectSkin: (skinId) => this.chooseSkin(skinId),
      showGuide: () => this.showGuide(),
      openDailyOrders: () => this.showDailyOrders(""),
      selectOrder: (orderId) => this.selectOrder(orderId),
      confirmOrder: () => this.confirmOrder(),
      selectTool: (toolId) => this.selectTool(toolId),
      unlockTool: (toolId) => this.unlockTool(toolId),
      showCodex: () => this.showCodex(),
      backToShop: () => this.backToShop(),
      startOrder: (orderId, toolId, layoutId) => {
        const order = getV05OrderById(orderId) ?? getOrderById(orderId);
        if (!order) return;
        this.currentOrder = order;
        this.selectedToolId = toolId && toolId !== "none" ? toolId : null;
        this.screen = "ToolSelect";
        this.startSelectedRound(layoutId ?? (this.selectedToolId === "official-mold" ? "wall" : order.goal.type === "boss" ? "boss" : order.patternId));
      },
      chooseCard: (cardId) => this.handleViewCommand({ type: "CHOOSE_CARD", cardId }),
      returnToShop: () => this.handleViewCommand({ type: "RETURN_TO_SHOP" }),
      simulate: (seconds, autoPaddle = true, autoChoose = true, render = false) => {
        if (!this.simulation || !Number.isFinite(seconds) || seconds <= 0) return this.simulation?.snapshot ?? null;
        const steps = Math.ceil(Math.min(seconds, 600) * 60);
        for (let i = 0; i < steps; i++) {
          this.beginAudioFrame();
          const snapshot = this.simulation.snapshot;
          if (snapshot.state === "Choice") {
            if (!autoChoose) break;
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
          if (render && this.screen === "Round") this.grayboxView.showRound(this.simulation.snapshot, this.getRenderState(), this.roundNumber);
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
