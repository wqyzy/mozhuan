import { _decorator, Component } from "cc";
import {
  CARDS,
  TOOLS,
  V05_ORDERS,
  SCENES,
  SCENE_ORDERS,
  buildSceneOrderVariant,
  generateDailyOffers,
  getCardById,
  getOrderById,
  getRarityConfig,
  getSceneById,
  getSceneOrderById,
  getSceneOrderRerollCost,
  getSceneOrders,
  getToolById,
  getV05OrderById,
  QUALITY_WEIGHTS,
  type OrderDefinition,
  type QualityResult,
} from "../core/model";
import { BASE_PADDLE_WIDTH, FIXED_DT, RoundSimulation, type DropType, type GameEvent, type SimulationSnapshot } from "../core/simulation";
import {
  PADDLE_LOOK_IDS,
  SKIN_IDS,
  TUTORIAL_HINT_IDS,
  applyTestFullUnlock,
  checkout,
  claimSceneChest,
  completeSceneOrder,
  createInitialSaveData,
  equipChestItem,
  exchangeChestItem,
  getSceneOrderRarity,
  getSceneTotalScore,
  getSetProgress,
  getUnlockedSetIds,
  isSkinUnlocked,
  isPaddleLookUnlocked,
  isSceneOrderUnlocked,
  isSceneUnlocked,
  markTutorialHint,
  purchaseTool,
  rerollSceneOrderRarity,
  queueSettlement,
  resolveArtifactId,
  sanitizeSaveData,
  serialize,
  selectDailyOrder,
  selectSkin,
  setPaddleLook,
  setDailyOffers,
  setItemEffectsEnabled,
  unequipChestItem,
  type ArtifactId,
  type PendingSettlement,
  type SaveData,
  type SetId,
  type SkinId,
  type TutorialHintId,
} from "../core/save";
import {
  GrayboxView,
  type DailyOrderView,
  type GrayboxCodexEntry,
  type GrayboxCodexSetView,
  type GrayboxRenderState,
  type SceneHubCardView,
  type SceneOrdersView,
  type SceneInventoryView,
} from "../presentation/GrayboxView";
import type { ViewCommand } from "../presentation/ViewCommand";
import { formatText, MVP_TEXT } from "../data/text";
import { CHEST_ITEMS, CHEST_THRESHOLDS, duplicateFragmentValue, getChestItem } from "../data/chests";
import type { PlatformPort } from "../services/platform-port";
import { createLocalPlatform } from "../services/local-platform";
import { createDouyinPlatform, type DouyinShareResult } from "../services/douyin-platform";

const { ccclass } = _decorator;
declare const CC_DEBUG: boolean;

const P0_ORDER_IDS = ["manual-light-hook", "light-rack", "shade-holder", "plowshare", "small-bronze-bell"] as const;
const GRADE_LABEL = { coarse: "粗品", good: "良品", fine: "精品", divine: "神品" } as const;
const RARITY_NAMES = { normal: "普通", fine: "精良", rare: "稀有", epic: "史诗", mythic: "神话" } as const;
const CUSTOMER_NAMES: Readonly<Record<string, string>> = {
  cui: "崔掌柜",
  tie: "佟伯",
  monastery: "守寺人",
  alu: "阿萝",
  tongbo: "老关",
  zhishi: "织坊师傅",
  "lao-kan": "老阚",
  "ding-jiu": "丁九",
  "su-er": "苏二",
  "liu-xianzi": "柳先生",
};
const SET_DEFS: ReadonlyArray<{ id: SetId; name: string; description: string; reward: string }> = [
  { id: "shangyuan-lamps", name: "上元灯器", description: "集齐灯钩、灯架、灯罩托", reward: "挡板皮肤·余火纹" },
  { id: "liujin", name: "流金器坯", description: "灯市街 5 单均达良品", reward: "余火球拖尾·流金" },
  { id: "buxi", name: "不熄炉心", description: "每个场景各有一单达神品", reward: "炼器核心特效·不熄炉心" },
];

const MAX_SFX_PER_FRAME = 4;

function sfxPriority(id: string): number {
  if (id === "overdrive" || id === "overdrive-end" || id === "round-clear" || id === "round-fail" || id === "ball-lost" || id === "core-break") return 3;
  if (id === "paddle-hit" || id === "core-hit" || id === "drop-pickup" || id === "combo") return 2;
  return 1;
}

export type RuntimeScreen =
  | "Intro"
  | "Home"
  | "SceneHub"
  | "SceneOrders"
  | "SceneInventory"
  | "Storefront"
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
  loadSaveDataForAutomation(save: SaveData): void;
  selectDailyOrder(orderId: string, offerId?: string): boolean;
  confirmDailyOrder(orderId: string, offerId?: string): boolean;
  openSceneHub(): void;
  openSceneOrders(sceneId: string): void;
  openSceneInventory(sceneId: string): void;
  claimSceneChest(sceneId: string, threshold: number): boolean;
  equipChestItem(itemId: string): boolean;
  unequipChestItem(slot: "ball" | "paddle"): void;
  exchangeChestItem(itemId: string): boolean;
  setItemEffectsEnabled(enabled: boolean): void;
  selectSceneOrder(orderId: string): boolean;
  retrySceneOrder(): void;
  checkout(): void;
  selectSkin(skinId: string): boolean;
  selectPaddleLook(lookId: string): boolean;
  showGuide(): void;
  openDailyOrders(): void;
  selectOrder(orderId: string): boolean;
  confirmOrder(): boolean;
  selectTool(toolId?: string): boolean;
  confirmTool(): void;
  unlockTool(toolId: string): boolean;
  showCodex(): void;
  showStorefront(): void;
  enterShop(): void;
  openCurrentSceneOrders(): void;
  skipIntro(): void;
  resetSave(): void;
  backToShop(): void;
  startOrder(orderId: string, toolId?: string, layoutId?: string): void;
  chooseCard(cardId: string): void;
  spawnDrop(type: DropType): void;
  applyDrop(type: DropType): void;
  returnToShop(): void;
  simulate(seconds: number, autoPaddle?: boolean, autoChoose?: boolean, render?: boolean): SimulationSnapshot | null;
  togglePause(): void;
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
    breakdown: (["completion", "fireLeft", "combo", "eye", "time"] as const).map((key) => ({ key, earned: 0, max: QUALITY_WEIGHTS[key] })),
    comboRaw: 0,
    comboCapped: 0,
    elapsedMs: pending.elapsedMs ?? 0,
    timeEarned: 0,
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
  private inventorySceneId = this.saveData.sceneProgress.currentSceneId;
  private screen: RuntimeScreen = "Home";
  private roundNumber = 0;
  private shopNotice = "";
  private settingsReturnScreen: RuntimeScreen = "SceneHub";
  private codexReturnScreen: RuntimeScreen = "SceneHub";
  private guideReturnScreen: RuntimeScreen = "SceneHub";
  private sidebarAvailable = false;
  private sidebarCheckToken = 0;
  private reducedEffects = true;
  private automationExposed = false;
  private initialized = false;
  private hidden = false;
  private automationPaused = false;
  private userPaused = false;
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
      void this.refreshSidebarAvailability();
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
    if (this.automationPaused || this.userPaused || this.hidden) return;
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
    this.reducedEffects = this.saveData.settings.reducedEffects;
    this.grayboxView.setReducedEffects(this.reducedEffects);
    this.grayboxView.setTutorialHintsSeen(this.saveData.tutorialHintsSeen);
    await this.grayboxView.loadAssets();
    this.initialized = true;
    this.platform.audio.setBgmEnabled(this.saveData.settings.sound);
    if (this.saveData.pendingSettlement) this.showPendingSettlement(this.saveData.pendingSettlement);
    else this.showStartupScreen();
    void this.refreshSidebarAvailability();
  }

  private showStartupScreen(): void {
    if (this.saveData.pendingSettlement) {
      this.showPendingSettlement(this.saveData.pendingSettlement);
      return;
    }
    if (!this.saveData.introSeen) this.showIntro();
    else this.showHome();
  }

  private showIntro(): void {
    this.simulation = null;
    this.currentOrder = null;
    this.currentRoundId = null;
    this.settledRoundId = null;
    this.selectedToolId = null;
    this.overdriveActive = false;
    this.userPaused = false;
    this.grayboxView.setPaused(false);
    this.screen = "Intro";
    this.refreshSafeArea();
    this.grayboxView.showIntro((skipped) => this.completeIntro(skipped));
  }

  private completeIntro(skipped = false): void {
    if (!this.saveData.introSeen || skipped) {
      this.saveData = {
        ...this.saveData,
        introSeen: true,
        tutorialHintsSeen: skipped ? [...TUTORIAL_HINT_IDS] : this.saveData.tutorialHintsSeen,
      };
      this.grayboxView.setTutorialHintsSeen(this.saveData.tutorialHintsSeen);
      void this.persistSave();
    }
    this.showSceneHub();
  }

  private recordTutorialHint(hintId: TutorialHintId): void {
    if (!this.initialized || this.saveData.tutorialHintsSeen.includes(hintId)) return;
    this.saveData = markTutorialHint(this.saveData, hintId);
    this.grayboxView.setTutorialHintsSeen(this.saveData.tutorialHintsSeen);
    void this.persistSave();
  }

  private ensureDailyOffers(): void {
    if (this.saveData.dailyOffers.length > 0) return;
    this.saveData = setDailyOffers(this.saveData, generateDailyOffers(this.saveData.dayNumber, localDateKey()));
  }

  private p0Orders(): OrderDefinition[] {
    return P0_ORDER_IDS.map((id) => getOrderById(id)).filter((order): order is OrderDefinition => Boolean(order));
  }

  private artifactOrders(): OrderDefinition[] {
    return [...SCENE_ORDERS];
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
    this.showSceneHub();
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
    this.showSceneHub();
  }

  private showGuide(): void {
    if (!this.initialized) return;
    this.guideReturnScreen = this.screen;
    this.screen = "Guide";
    this.grayboxView.showGuide(() => this.returnFromGuide());
  }

  private returnFromGuide(): void {
    if (this.guideReturnScreen === "Home") this.showHome();
    else if (this.guideReturnScreen === "Storefront" || this.guideReturnScreen === "SceneHub") this.showSceneHub();
    else if (this.guideReturnScreen === "Shop") this.showShop();
    else if (this.guideReturnScreen === "DailyOrders") this.showSceneHub();
    else if (this.guideReturnScreen === "SceneOrders") this.showSceneOrders(this.saveData.sceneProgress.currentSceneId);
    else if (this.guideReturnScreen === "SceneInventory") this.showSceneInventory(this.inventorySceneId);
    else if (this.guideReturnScreen === "Codex") this.showCodex();
    else this.showSceneHub();
  }

  private async refreshSidebarAvailability(): Promise<void> {
    const sidebar = this.platform.sidebar;
    if (!sidebar) { this.sidebarAvailable = false; return; }
    const token = ++this.sidebarCheckToken;
    let available = false;
    try { available = await sidebar.isAvailable(); } catch { available = false; }
    if (token !== this.sidebarCheckToken) return;
    this.sidebarAvailable = available;
    if (this.initialized && this.screen === "Settings") {
      this.grayboxView.showSettings(this.saveData.settings, () => this.returnFromSettings(), this.reducedEffects, this.sidebarAvailable);
    }
  }

  private openSidebar(): void {
    if (!this.initialized || !this.sidebarAvailable) return;
    this.platform.sidebar?.navigate();
  }

  private showSettings(returnScreen: RuntimeScreen): void {
    if (!this.initialized) return;
    this.settingsReturnScreen = returnScreen;
    this.screen = "Settings";
    this.grayboxView.showSettings(this.saveData.settings, () => this.returnFromSettings(), this.reducedEffects, this.sidebarAvailable);
  }

  private returnFromSettings(): void {
    if (this.settingsReturnScreen === "Storefront" || this.settingsReturnScreen === "SceneHub") this.showSceneHub();
    else if (this.settingsReturnScreen === "Shop") this.showShop();
    else if (this.settingsReturnScreen === "Guide") this.showGuide();
    else if (this.settingsReturnScreen === "DailyOrders") this.showSceneHub();
    else if (this.settingsReturnScreen === "SceneOrders") this.showSceneOrders(this.saveData.sceneProgress.currentSceneId);
    else if (this.settingsReturnScreen === "SceneInventory") this.showSceneInventory(this.inventorySceneId);
    else this.showSceneHub();
  }

  private updateSetting(setting: "sound" | "haptics", enabled: boolean): void {
    if (!this.initialized || this.screen !== "Settings") return;
    this.saveData = { ...this.saveData, settings: { ...this.saveData.settings, [setting]: enabled } };
    if (setting === "sound") this.platform.audio.setBgmEnabled(enabled);
    this.grayboxView.showSettings(this.saveData.settings, () => this.returnFromSettings(), this.reducedEffects, this.sidebarAvailable);
    void this.persistSave();
    if (setting === "haptics" && enabled) this.tapHaptics("light");
  }

  private setReducedEffects(enabled: boolean): void {
    this.reducedEffects = Boolean(enabled);
    this.saveData = { ...this.saveData, settings: { ...this.saveData.settings, reducedEffects: this.reducedEffects } };
    this.grayboxView.setReducedEffects(this.reducedEffects);
    if (this.screen === "Settings") this.grayboxView.showSettings(this.saveData.settings, () => this.returnFromSettings(), this.reducedEffects, this.sidebarAvailable);
    void this.persistSave();
  }

  /** 2026-12-19：设置页测试入口，一次性解锁全部订单、皮肤、炉具与图鉴，随后回到场景大厅直观看到结果。 */
  private unlockAllForTesting(): void {
    if (!this.initialized || this.screen !== "Settings") return;
    this.saveData = applyTestFullUnlock(this.saveData);
    void this.persistSave();
    this.showSceneHub();
  }

  private showStorefront(): void {
    this.showHome();
  }

  private showHome(): void {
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
    this.userPaused = false;
    this.grayboxView.setPaused(false);
    this.screen = "Home";
    this.refreshSafeArea();
    this.grayboxView.showHome(() => this.showSceneHub());
  }

  private sceneHubCards(): SceneHubCardView[] {
    const cards: SceneHubCardView[] = [];
    for (const scene of SCENES) {
      const unlocked = isSceneUnlocked(this.saveData, scene.id);
      if (!unlocked) continue;
      const orders = getSceneOrders(scene.id);
      const completedCount = orders.filter((order) => this.saveData.sceneProgress.completedOrderIds.includes(order.id)).length;
      cards.push({
        id: scene.id,
        name: scene.name,
        request: scene.request,
        accent: scene.accent,
        assetId: scene.assetId,
        unlocked: true,
        completed: completedCount === orders.length,
        completedCount,
        totalScore: getSceneTotalScore(this.saveData, scene.id),
      });
    }
    if (cards.length < SCENES.length) {
      cards.push({
        id: "locked",
        name: "",
        request: "",
        accent: "#6F665C",
        unlocked: false,
        completed: false,
        completedCount: 0,
        totalScore: 0,
      });
    }
    return cards;
  }

  private showSceneHub(focusedSceneId = this.saveData.sceneProgress.currentSceneId): void {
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
    this.userPaused = false;
    this.grayboxView.setPaused(false);
    this.screen = "SceneHub";
    this.refreshSafeArea();
    this.grayboxView.showSceneHub(this.sceneHubCards(), focusedSceneId, this.saveData.coins, this.saveData.fragments);
  }

  private sceneOrdersView(sceneId: string): SceneOrdersView | null {
    const scene = getSceneById(sceneId);
    if (!scene || !isSceneUnlocked(this.saveData, sceneId)) return null;
    const orders = getSceneOrders(sceneId).map((order) => {
      const progress = this.saveData.sceneProgress.orders[order.id];
      // 2026-12-17：订单列表展示当前刷出的品级，难度/奖励随品级变化。
      const variant = buildSceneOrderVariant(order, getSceneOrderRarity(this.saveData, order.id));
      return {
        id: variant.id,
        name: variant.name,
        assetId: variant.assetId,
        buildTag: variant.buildTag!,
        rarity: variant.rarity!,
        finale: variant.finale,
        unlocked: isSceneOrderUnlocked(this.saveData, order.id),
        completed: this.saveData.sceneProgress.completedOrderIds.includes(order.id),
        bestScore: progress?.bestScore ?? 0,
        bestTimeMs: progress?.bestTimeMs ?? 0,
        requestText: variant.requestText,
        basePrice: variant.basePrice,
        brickCount: variant.brickCount ?? 0,
        coreHp: variant.coreMaxHp ?? 0,
      };
    });
    return {
      sceneId,
      name: scene.name,
      request: scene.request,
      resultLine: scene.resultLine,
      accent: scene.accent,
      assetId: scene.assetId,
      totalScore: getSceneTotalScore(this.saveData, sceneId),
      completedCount: orders.filter((order) => order.completed).length,
      orders,
      chests: CHEST_THRESHOLDS.map((threshold) => ({
        threshold,
        unlocked: getSceneTotalScore(this.saveData, sceneId) >= threshold,
        claimed: Boolean(this.saveData.chestClaims[sceneId + ":" + threshold]),
      })),
    };
  }

  private showSceneOrders(sceneId: string): void {
    if (!this.initialized) return;
    const view = this.sceneOrdersView(sceneId);
    if (!view) {
      this.showSceneHub();
      return;
    }
    this.simulation = null;
    this.currentOrder = null;
    this.currentRoundId = null;
    this.settledRoundId = null;
    this.selectedToolId = null;
    this.overdriveActive = false;
    this.userPaused = false;
    this.grayboxView.setPaused(false);
    this.screen = "SceneOrders";
    this.refreshSafeArea();
    this.grayboxView.showSceneOrders(view);
  }

  private selectSceneOrder(orderId: string): boolean {
    if (!this.initialized || this.screen !== "SceneOrders") return false;
    const order = getSceneOrderById(orderId);
    if (!order || !isSceneOrderUnlocked(this.saveData, orderId)) return false;
    const variant = buildSceneOrderVariant(order, getSceneOrderRarity(this.saveData, orderId));
    this.currentOrder = variant;
    this.screen = "OrderIntro";
    this.grayboxView.showOrderIntro(variant, order.sceneOrderIndex);
    this.tapHaptics("light");
    return true;
  }

  /** 刷新当前订单品级：同一张订单可刷出普通到神话任意品级，图鉴按品级分别记录；按场景扣铜钱。 */
  private refreshSceneOrderRarity(orderId: string): boolean {
    if (!this.initialized || this.screen !== "OrderIntro") return false;
    if (!this.currentOrder || this.currentOrder.id !== orderId) return false;
    const base = getSceneOrderById(orderId);
    if (!base) return false;
    const cost = getSceneOrderRerollCost(base.sceneId);
    if (this.saveData.coins < cost) {
      this.grayboxView.showNotice("炉钱不足 · 刷新需 " + cost + " 炉钱");
      return false;
    }
    try {
      this.saveData = rerollSceneOrderRarity(this.saveData, orderId, Math.random());
    } catch {
      return false;
    }
    const variant = buildSceneOrderVariant(base, getSceneOrderRarity(this.saveData, orderId));
    this.currentOrder = variant;
    void this.persistSave();
    this.tapHaptics("light");
    this.grayboxView.showOrderIntro(variant, base.sceneOrderIndex);
    return true;
  }

  private sceneInventoryView(sceneId: string): SceneInventoryView | null {
    const scene = getSceneById(sceneId);
    if (!scene || !isSceneUnlocked(this.saveData, sceneId)) return null;
    const items = CHEST_ITEMS.map((item) => ({
      id: item.id,
      name: item.name,
      rarity: item.rarity,
      slot: item.slot,
      description: item.description,
      count: this.saveData.inventory[item.id]?.count ?? 0,
      equipped: this.saveData.equipment.ballItemId === item.id || this.saveData.equipment.paddleItemId === item.id,
      exchangeCost: { normal: 15, fine: 25, rare: 40, epic: 65, mythic: 100 }[item.rarity],
    }));
    return {
      sceneId,
      sceneName: scene.name,
      fragments: this.saveData.fragments,
      itemEffectsEnabled: this.saveData.itemEffectsEnabled,
      ballItemId: this.saveData.equipment.ballItemId,
      paddleItemId: this.saveData.equipment.paddleItemId,
      paddleLook: this.saveData.paddleLook,
      items,
    };
  }

  private showSceneInventory(sceneId: string): void {
    if (!this.initialized) return;
    const view = this.sceneInventoryView(sceneId);
    if (!view) {
      this.showSceneHub();
      return;
    }
    this.inventorySceneId = sceneId;
    this.simulation = null;
    this.currentOrder = null;
    this.currentRoundId = null;
    this.settledRoundId = null;
    this.selectedToolId = null;
    this.screen = "SceneInventory";
    this.refreshSafeArea();
    this.grayboxView.showSceneInventory(view);
  }

  private claimSceneChest(sceneId: string, threshold: number): boolean {
    if (!this.initialized || this.screen !== "SceneOrders" && this.screen !== "SceneInventory") return false;
    const before = this.saveData;
    try {
      this.saveData = claimSceneChest(this.saveData, sceneId, threshold, Math.random(), Math.random());
    } catch {
      return false;
    }
    if (serialize(before) === serialize(this.saveData)) return false;
    const claim = this.saveData.chestClaims[sceneId + ":" + threshold];
    const item = claim ? getChestItem(claim.itemId) : undefined;
    const duplicate = Boolean(item && (before.inventory[item.id]?.count ?? 0) > 0);
    void this.persistSave();
    this.tapHaptics("light");
    if (this.screen === "SceneInventory") this.grayboxView.showSceneInventory(this.sceneInventoryView(this.inventorySceneId)!);
    else this.grayboxView.showSceneOrders(this.sceneOrdersView(sceneId)!);
    // 2026-12-17 用户要求：宝箱奖励改为屏幕中央弹窗，显著展示获得的道具。
    if (item) {
      this.grayboxView.showChestReward({
        itemId: item.id,
        name: item.name,
        rarity: item.rarity,
        slot: item.slot,
        description: item.description,
        duplicate,
        fragmentValue: duplicate ? duplicateFragmentValue(item.rarity) : 0,
      });
    }
    return true;
  }

  private equipChestItem(itemId: string): boolean {
    if (!this.initialized) return false;
    try {
      this.saveData = equipChestItem(this.saveData, itemId);
    } catch {
      return false;
    }
    void this.persistSave();
    if (this.screen === "SceneInventory") this.grayboxView.showSceneInventory(this.sceneInventoryView(this.inventorySceneId)!);
    return true;
  }

  private unequipChestItem(slot: "ball" | "paddle"): void {
    if (!this.initialized) return;
    this.saveData = unequipChestItem(this.saveData, slot);
    void this.persistSave();
    if (this.screen === "SceneInventory") this.grayboxView.showSceneInventory(this.sceneInventoryView(this.inventorySceneId)!);
  }

  private exchangeChestItem(itemId: string): boolean {
    if (!this.initialized || this.screen !== "SceneInventory") return false;
    try {
      this.saveData = exchangeChestItem(this.saveData, itemId);
    } catch {
      return false;
    }
    void this.persistSave();
    this.grayboxView.showSceneInventory(this.sceneInventoryView(this.inventorySceneId)!);
    return true;
  }

  private setItemEffectsEnabled(enabled: boolean): void {
    if (!this.initialized || this.screen !== "SceneInventory") return;
    this.saveData = setItemEffectsEnabled(this.saveData, enabled);
    void this.persistSave();
    this.grayboxView.showSceneInventory(this.sceneInventoryView(this.inventorySceneId)!);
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
    this.showSceneOrders(this.saveData.sceneProgress.currentSceneId);
  }

  private selectOrder(orderId: string): boolean {
    const sceneOrder = getSceneOrderById(orderId);
    if (sceneOrder) return this.selectSceneOrder(orderId);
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
    this.grayboxView.showToolSelect(this.currentOrder, TOOLS.filter((tool) => this.saveData.unlockedToolIds.indexOf(tool.id) >= 0), null);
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
    this.grayboxView.showToolSelect(this.currentOrder, TOOLS.filter((tool) => this.saveData.unlockedToolIds.indexOf(tool.id) >= 0), this.selectedToolId);
    return true;
  }

  private confirmTool(): void {
    if (!this.initialized || this.screen !== "ToolSelect" || !this.currentOrder) return;
    const layoutId = this.currentOrder.goal.type === "boss" ? "boss" : this.currentOrder.patternId;
    this.startSelectedRound(layoutId);
  }

  private selectLayout(_layoutId: string): boolean {
    // 2026-12-16: official-mold (layout selection) has been removed; legacy commands are ignored.
    return false;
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

  private showCodex(keepTab = false): void {
    if (!this.initialized) return;
    this.codexReturnScreen = this.screen === "Shop" ? "Shop"
      : this.screen === "SceneOrders" ? "SceneOrders"
        : this.screen === "SceneInventory" ? "SceneInventory"
          : this.screen === "DailyOrders" ? "DailyOrders" : "SceneHub";
    this.screen = "Codex";
    const entries: GrayboxCodexEntry[] = this.artifactOrders().map((order) => {
      const artifactId = resolveArtifactId(order.rewards.codexId) ?? resolveArtifactId(order.id);
      const progress = artifactId ? this.saveData.codex[artifactId] : undefined;
      const clears = progress?.clears ?? 0;
      const fails = progress?.fails ?? 0;
      return {
        id: artifactId ?? order.rewards.codexId,
        name: order.name.split("·")[0],
        clears,
        fails,
        wareId: order.rewards.codexId,
        itemId: order.itemId,
        assetId: order.assetId,
        highestRarity: progress?.highestRarity,
        seen: Boolean(artifactId && this.saveData.seenArtifactIds.includes(artifactId)) || clears + fails > 0,
        collected: clears > 0,
        rarities: progress?.rarities ?? {},
      };
    });
    const unlocked = new Set<SetId>(getUnlockedSetIds(this.saveData.codex, this.saveData.sceneProgress));
    // 2026-12-17：套装行显示的进度与“还差”必须和解锁判定同源，否则会出现“还没达标却已能装备”。
    const setProgress = getSetProgress(this.saveData.codex, this.saveData.sceneProgress);
    const missingNames = (setId: SetId, missingIds: string[]): string[] => {
      if (setId === "shangyuan-lamps") return missingIds.map((artifactId) => entries.find((entry) => entry.id === artifactId)?.name ?? artifactId);
      if (setId === "liujin") {
        if (missingIds.length > 3) return [`灯市街 ${missingIds.length} 单未达良品`];
        return missingIds.map((orderId) => getSceneOrderById(orderId)?.name ?? orderId);
      }
      if (missingIds.length > 3) return [`${missingIds.length} 个场景尚未出神品`];
      return missingIds.map((sceneId) => getSceneById(sceneId)?.name ?? sceneId);
    };
    const sets: GrayboxCodexSetView[] = SET_DEFS.map((set) => {
      const progress = setProgress.find((entry) => entry.id === set.id)!;
      return { ...set, unlocked: unlocked.has(set.id), current: progress.current, target: progress.target, missing: missingNames(set.id, progress.missingIds) };
    });
    // 2026-12-16：在“套装奖励”页点击已解锁套装会切换外观并刷新图鉴，刷新时必须保留当前页签，不能跳回器物页。
    this.grayboxView.showCodexV05(entries, sets, this.saveData.selectedSkin, () => this.backToShop(), keepTab, this.saveData.paddleLook, this.availablePaddleLooks());
  }

  private chooseSkin(skinId: string): boolean {
    if (!this.initialized || SKIN_IDS.indexOf(skinId as SkinId) < 0) return false;
    // 2026-12-17：未解锁的套装奖励皮肤不可选择、不可使用，直接拒绝且不抛异常。
    if (!isSkinUnlocked(this.saveData, skinId as SkinId)) return false;
    try {
      this.saveData = selectSkin(this.saveData, skinId as SkinId);
    } catch {
      return false;
    }
    void this.persistSave();
    if (this.screen === "Codex") this.showCodex(true);
    return true;
  }

  /** 2026-12-17：玩家在图鉴外观区挑选挡板外观（套装皮肤或已拥有的宝箱挡板都可选）。 */
  private choosePaddleLook(lookId: string): boolean {
    if (!this.initialized || (PADDLE_LOOK_IDS as readonly string[]).indexOf(lookId) < 0) return false;
    if (!isPaddleLookUnlocked(this.saveData, lookId)) return false;
    try {
      this.saveData = setPaddleLook(this.saveData, lookId);
    } catch {
      return false;
    }
    void this.persistSave();
    if (this.screen === "Codex") this.showCodex(true);
    return true;
  }

  private availablePaddleLooks(): string[] {
    return PADDLE_LOOK_IDS.filter((lookId) => isPaddleLookUnlocked(this.saveData, lookId));
  }

  /** 开局只使用已解锁的皮肤；若存档/命令携带未解锁皮肤则回退默认外观。 */
  private activeSkinId(): SkinId {
    const skin = this.saveData.selectedSkin;
    return isSkinUnlocked(this.saveData, skin) ? skin : "default";
  }

  private backToShop(): void {
    if (!this.initialized || this.screen === "Round") return;
    if (this.screen === "Guide") {
      this.returnFromGuide();
      return;
    }
    if (this.screen === "Codex") {
      if (this.codexReturnScreen === "Shop") this.showShop();
      else if (this.codexReturnScreen === "SceneOrders") this.showSceneOrders(this.saveData.sceneProgress.currentSceneId);
      else if (this.codexReturnScreen === "SceneInventory") this.showSceneInventory(this.inventorySceneId);
      else if (this.codexReturnScreen === "DailyOrders") this.showSceneHub();
      else this.showSceneHub();
      return;
    }
    if (this.screen === "Settlement" && this.saveData.pendingSettlement) {
      this.checkout();
      return;
    }
    this.showStorefront();
  }

  private replayOrder(): void {
    if (!this.initialized || this.screen !== "Settlement") return;
    if (this.saveData.pendingSettlement) this.checkout();
    else this.showSceneOrders(this.saveData.sceneProgress.currentSceneId);
  }

  private checkout(): void {
    if (!this.initialized) return;
    const pending = this.saveData.pendingSettlement;
    if (!pending) {
      this.showStorefront();
      return;
    }
    this.saveData = checkout(this.saveData, pending.roundId);
    this.selectedDailyOfferId = null;
    this.showStorefront();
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

  private equipmentLabel(): string {
    const ball = this.saveData.equipment.ballItemId ? getChestItem(this.saveData.equipment.ballItemId)?.name : undefined;
    const paddle = this.saveData.equipment.paddleItemId ? getChestItem(this.saveData.equipment.paddleItemId)?.name : undefined;
    return "纪录装备：" + (ball ?? "无余火球道具") + " · " + (paddle ?? "无挡板道具") + (this.saveData.itemEffectsEnabled ? " · 效果开启" : " · 练习模式");
  }

  private retrySceneOrder(): void {
    if (!this.initialized || !this.currentOrder?.sceneId) return;
    const layoutId = this.currentOrder.goal.type === "boss" ? "boss" : this.currentOrder.patternId;
    this.startSelectedRound(layoutId);
  }

  private startSelectedRound(layoutId: string): void {
    if (!this.currentOrder) return;
    const order = this.currentOrder;
    if (order.sceneId && !isSceneOrderUnlocked(this.saveData, order.id)) return;
    if (!order.sceneId) this.saveData = selectDailyOrder(this.saveData, order.id);
    this.roundNumber += 1;
    this.currentRoundId = Date.now() + "-" + this.roundNumber;
    this.settledRoundId = null;
    this.overdriveActive = false;
    const equipmentItemIds = [this.saveData.equipment.ballItemId, this.saveData.equipment.paddleItemId]
      .filter((itemId): itemId is string => Boolean(itemId));
    this.simulation = new RoundSimulation({
      order,
      toolId: this.selectedToolId ?? undefined,
      layoutId,
      seed: order.seed ?? "2026-12-02",
      extraCardIds: this.saveData.bonds.indexOf("shangyuan-lamps") >= 0 ? ["ask-help"] : undefined,
      skinId: this.activeSkinId(),
      paddleLook: this.saveData.paddleLook,
      equipmentItemIds,
      itemEffectsEnabled: this.saveData.itemEffectsEnabled,
    });
    this.simulation.handleCommand({
      type: "START_ROUND",
      orderId: order.id,
      toolId: this.selectedToolId ?? undefined,
      layoutId,
      extraCardIds: this.saveData.bonds.indexOf("shangyuan-lamps") >= 0 ? ["ask-help"] : undefined,
      skinId: this.activeSkinId(),
      paddleLook: this.saveData.paddleLook,
      equipmentItemIds,
      itemEffectsEnabled: this.saveData.itemEffectsEnabled,
    });
    this.screen = "Round";
    this.userPaused = false;
    this.grayboxView.setPaused(false);
    this.grayboxView.showRound(this.simulation.snapshot, this.getRenderState(), this.roundNumber);
    this.processEvents();
  }

  private setUserPaused(paused: boolean): void {
    if (!this.initialized || this.screen !== "Round" || !this.simulation) return;
    this.userPaused = Boolean(paused);
    this.grayboxView.setPaused(this.userPaused);
  }

  private handleViewCommand(command: ViewCommand): void {
    if (!this.initialized) return;
    switch (command.type) {
      case "OPEN_SCENE_HUB": this.showSceneHub(); return;
      case "BACK_TO_HOME": this.showHome(); return;
      case "OPEN_SCENE_ORDERS": this.showSceneOrders(command.sceneId); return;
      case "OPEN_CURRENT_SCENE_ORDERS": this.showSceneOrders(this.saveData.sceneProgress.currentSceneId); return;
      case "SELECT_SCENE_ORDER": this.selectSceneOrder(command.orderId); return;
      case "OPEN_SCENE_INVENTORY": this.showSceneInventory(command.sceneId); return;
      case "CLAIM_SCENE_CHEST": this.claimSceneChest(command.sceneId, command.threshold); return;
      case "REROLL_SCENE_ORDER_RARITY": this.refreshSceneOrderRarity(command.orderId); return;
      case "EQUIP_CHEST_ITEM": this.equipChestItem(command.itemId); return;
      case "UNEQUIP_CHEST_ITEM": this.unequipChestItem(command.slot); return;
      case "EXCHANGE_CHEST_ITEM": this.exchangeChestItem(command.itemId); return;
      case "SET_ITEM_EFFECTS_ENABLED": this.setItemEffectsEnabled(command.enabled); return;
      case "MARK_TUTORIAL_HINT": this.recordTutorialHint(command.hintId); return;
      case "RETRY_SCENE_ORDER": this.retrySceneOrder(); return;
      case "CONFIRM_TOOL": this.confirmTool(); return;
      case "START_QUICK_ORDER": this.startQuickOrder(); return;
      case "OPEN_DAILY_ORDERS": this.showDailyOrders(""); return;
      case "SELECT_DAILY_ORDER": this.selectDailyOrder(command.orderId, command.offerId); return;
      case "CONFIRM_DAILY_ORDER": this.confirmDailyOrder(command.orderId, command.offerId); return;
      case "SHOW_GUIDE": this.showGuide(); return;
      case "OPEN_ORDERS": this.showSceneOrders(this.saveData.sceneProgress.currentSceneId); return;
      case "SELECT_ORDER": this.selectOrder(command.orderId); return;
      case "CONFIRM_ORDER": this.confirmOrder(); return;
      case "SELECT_TOOL": this.selectTool(command.toolId); return;
      case "SELECT_LAYOUT": this.selectLayout(command.layoutId); return;
      case "UNLOCK_TOOL": this.unlockTool(command.toolId); return;
      case "SHOW_CODEX": this.showCodex(); return;
      case "ENTER_SHOP": this.showShop(); return;
      case "SELECT_SKIN": this.chooseSkin(command.skinId); return;
      case "SELECT_PADDLE_LOOK": this.choosePaddleLook(command.lookId); return;
      case "SHOW_SETTINGS": this.showSettings(this.screen); return;
      case "GO_SIDEBAR": this.openSidebar(); return;
      case "SET_SOUND": this.updateSetting("sound", Boolean(command.enabled)); return;
      case "SET_HAPTICS": this.updateSetting("haptics", Boolean(command.enabled)); return;
      case "SET_REDUCED_EFFECTS": this.setReducedEffects(Boolean(command.enabled)); return;
      case "TEST_UNLOCK_ALL": this.unlockAllForTesting(); return;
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
      case "TOGGLE_PAUSE": this.setUserPaused(!this.userPaused); return;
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
    const order = this.currentOrder;
    if (order.sceneId) {
      if (result.result === "clear" && result.coreDefeated) {
        const before = this.saveData;
        this.saveData = completeSceneOrder(this.saveData, {
          roundId: this.currentRoundId,
          orderId: order.id,
          artifactId: order.rewards.codexId as ArtifactId,
          rarity: order.rarity ?? "normal",
          grade: result.grade,
          score: result.score,
          price: result.price,
          elapsedMs: this.simulation?.snapshot.elapsedMs ?? 0,
        });
        const sceneCompleted = before.sceneProgress.currentSceneId !== this.saveData.sceneProgress.currentSceneId
          || (!before.sceneProgress.completed && this.saveData.sceneProgress.completed);
        const replayFragments = Math.max(0, this.saveData.fragments - before.fragments);
        this.screen = "Settlement";
        this.grayboxView.showSettlement(order, result, { sceneCompleted, equipmentLabel: this.equipmentLabel(), replayFragments });
        this.playSfx("round-clear");
        void this.persistSave();
        return;
      }
      const failed: QualityResult = { ...result, result: "fail", coreDefeated: false, price: 0, score: 0, grade: "coarse" };
      this.screen = "Settlement";
      this.grayboxView.showSettlement(order, failed, { sceneCompleted: false });
      this.playSfx("round-fail");
      return;
    }
    const before = this.saveData;
    const rarity = order.rarity ?? "normal";
    this.saveData = queueSettlement(before, {
      roundId: this.currentRoundId,
      orderId: order.id,
      artifactId: order.rewards.codexId as ArtifactId,
      rarity,
      result,
      grade: result.grade,
      basePrice: order.basePrice,
      coreDefeated: result.coreDefeated,
      elapsedMs: this.simulation?.snapshot.elapsedMs ?? 0,
      orderIndex: V05_ORDERS.indexOf(order),
      advanceCampaign: result.result === "clear",
    });
    const bondUnlocked = before.bonds.indexOf("shangyuan-lamps") < 0 && this.saveData.bonds.indexOf("shangyuan-lamps") >= 0;
    const campaignAdvanced = this.saveData.campaign.currentOrderIndex > before.campaign.currentOrderIndex || this.saveData.campaign.clearedOrderIds.length > before.campaign.clearedOrderIds.length;
    const chapterCompleted = !before.campaign.chapterCompleted && this.saveData.campaign.chapterCompleted;
    this.screen = "Settlement";
    this.grayboxView.showSettlement(order, result, { bondUnlocked, campaignAdvanced, chapterCompleted, equipmentLabel: this.equipmentLabel() });
    this.playSfx(result.result === "fail" ? "round-fail" : "round-clear");
    void this.persistSave();
  }

  private showPendingSettlement(pending: PendingSettlement): void {
    const order = getSceneOrderById(pending.orderId) ?? getV05OrderById(pending.orderId) ?? getOrderById(pending.orderId);
    if (!order) {
      this.showSceneHub();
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
      paddleWidth: BASE_PADDLE_WIDTH,
      paddleY: -455,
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
      loadSaveDataForAutomation: (save) => {
        this.saveData = sanitizeSaveData(save);
        this.reducedEffects = this.saveData.settings.reducedEffects;
        this.grayboxView.setReducedEffects(this.reducedEffects);
        this.grayboxView.setTutorialHintsSeen(this.saveData.tutorialHintsSeen);
        this.simulation = null;
        this.currentOrder = null;
        this.currentRoundId = null;
        this.settledRoundId = null;
        this.selectedToolId = null;
        this.overdriveActive = false;
        if (this.saveData.pendingSettlement) this.showPendingSettlement(this.saveData.pendingSettlement);
        else this.showStartupScreen();
        void this.persistSave();
      },
      togglePause: () => this.setUserPaused(!this.userPaused),
      setPaused: (paused) => { this.automationPaused = Boolean(paused); },
      selectDailyOrder: (orderId, offerId) => this.selectDailyOrder(orderId, offerId),
      confirmDailyOrder: (orderId, offerId) => this.confirmDailyOrder(orderId, offerId),
      openSceneHub: () => this.showSceneHub(),
      openSceneOrders: (sceneId) => this.showSceneOrders(sceneId),
      openSceneInventory: (sceneId) => this.showSceneInventory(sceneId),
      claimSceneChest: (sceneId, threshold) => this.claimSceneChest(sceneId, threshold),
      equipChestItem: (itemId) => this.equipChestItem(itemId),
      unequipChestItem: (slot) => this.unequipChestItem(slot),
      exchangeChestItem: (itemId) => this.exchangeChestItem(itemId),
      setItemEffectsEnabled: (enabled) => this.setItemEffectsEnabled(enabled),
      selectSceneOrder: (orderId) => this.selectSceneOrder(orderId),
      retrySceneOrder: () => this.retrySceneOrder(),
      confirmTool: () => this.confirmTool(),
      checkout: () => this.checkout(),
      selectSkin: (skinId) => this.chooseSkin(skinId),
      selectPaddleLook: (lookId) => this.choosePaddleLook(lookId),
      showGuide: () => this.showGuide(),
      openDailyOrders: () => this.showDailyOrders(""),
      selectOrder: (orderId) => this.selectOrder(orderId),
      confirmOrder: () => this.confirmOrder(),
      selectTool: (toolId) => this.selectTool(toolId),
      unlockTool: (toolId) => this.unlockTool(toolId),
      showCodex: () => this.showCodex(),
      showStorefront: () => this.showStorefront(),
      enterShop: () => this.handleViewCommand({ type: "ENTER_SHOP" }),
      openCurrentSceneOrders: () => this.handleViewCommand({ type: "OPEN_CURRENT_SCENE_ORDERS" }),
      skipIntro: () => this.completeIntro(true),
      resetSave: () => {
        this.saveData = createInitialSaveData();
        void this.persistSave();
        this.showStartupScreen();
      },
      backToShop: () => this.backToShop(),
      startOrder: (orderId, toolId, layoutId) => {
        const order = getSceneOrderById(orderId) ?? getV05OrderById(orderId) ?? getOrderById(orderId);
        if (!order) return;
        this.currentOrder = order;
        this.selectedToolId = toolId && toolId !== "none" ? toolId : null;
        this.screen = "ToolSelect";
        this.startSelectedRound(layoutId ?? (order.goal.type === "boss" ? "boss" : order.patternId));
      },
      chooseCard: (cardId) => this.handleViewCommand({ type: "CHOOSE_CARD", cardId }),
      spawnDrop: (type) => { (this.simulation as any)?.spawnDrop(type, true); },
      applyDrop: (type) => { (this.simulation as any)?.applyDrop(type); this.processEvents(); },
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
