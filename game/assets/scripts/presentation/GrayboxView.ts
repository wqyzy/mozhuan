import {
  Color,
  Graphics,
  Input,
  input,
  Label,
  Node,
  Size,
  Sprite,
  type SpriteFrame,
  UITransform,
  Vec3,
  view,
} from "cc";
import type { BrickType, DropType, GameEvent, SimulationSnapshot } from "../core/simulation";
import type { CampaignProgress } from "../core/save";
import type { FurnaceToolDefinition, ModifierCardDefinition, OrderDefinition, QualityResult } from "../core/model";
import { formatText, MVP_TEXT } from "../data/text";
import type { ViewCommand } from "./ViewCommand";
import { AssetCatalog } from "./AssetCatalog";
import {
  P0_BRICK_ASSETS,
  V05_ANIMATION_FRAMES,
  V05_FRAME_MS,
  V05_PADDLE_COLLISION_RECT,
  P0_CARD_ASSETS,
  P0_CUSTOMER_ASSETS,
  P0_DROP_ASSETS,
  P0_GRADE_ASSETS,
  P0_ORDER_ASSETS,
  P0_TOOL_ASSETS,
  type P0ResourceId,
} from "../data/asset-manifest";

export interface GrayboxRenderBrick {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  hp: number;
  maxHp: number;
  type: "normal" | "heavy" | "rule" | "eye" | "rebound" | "shield" | "core";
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
  bumpers?: GrayboxRenderBrick[];
  core?: GrayboxRenderBrick | null;
  balls: GrayboxRenderBall[];
  drops: GrayboxRenderDrop[];
  paddleX: number;
  paddleWidth: number;
  paddleY: number;
}

interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  rotation: number;
  spin: number;
  color: Color;
  shard: boolean;
}

interface Floater {
  label: Label;
  life: number;
  maxLife: number;
  drift: number;
}

interface TrailPoint { x: number; y: number; }

interface SpriteCache {
  frame: SpriteFrame | null;
  x: number;
  y: number;
  width: number;
  height: number;
  color: Color;
}

const BRICK_GROUPS: Readonly<Record<GrayboxRenderBrick["type"], string>> = {
  normal: "A04", heavy: "A05", rule: "A06", eye: "A07", rebound: "A08", shield: "A10", core: "A09",
};
const BRICK_RENDER_ORDER: ReadonlyArray<GrayboxRenderBrick["type"]> = ["normal", "heavy", "rule", "eye", "rebound", "shield"];

interface PressableButton {
  node: Node;
  backgroundId: string;
  sprite: Sprite | null;
  label: Label;
  width: number;
  height: number;
  accent: boolean;
  disabled: boolean;
  pressed: boolean;
  pointerId: number | null;
}

export interface GrayboxCodexEntry {
  id: string;
  name: string;
  clears: number;
  fails: number;
  wareId?: string;
  highestRarity?: DailyOrderView["rarity"];
}

export interface DailyOrderView {
  id: string;
  orderId: string;
  ware: string;
  customerId: string;
  customerName: string;
  rarity: "normal" | "fine" | "rare" | "epic" | "mythic";
  basePrice: number;
  brickCount: number;
  coreHp: number;
}

export interface GrayboxCodexSetView {
  id: string;
  name: string;
  description: string;
  unlocked: boolean;
  reward: string;
}

export interface GrayboxSettlementDetails {
  bondUnlocked?: boolean;
  campaignAdvanced?: boolean;
  chapterCompleted?: boolean;
}

// Warm paper-and-copper palette: bright playfield, no large dark surfaces.
const COLOR_BG = new Color(255, 247, 231);
const COLOR_TOP = new Color(255, 237, 202);
const COLOR_BOTTOM = new Color(247, 225, 185);
const COLOR_TEXT = new Color(67, 45, 31);
const COLOR_MUTED = new Color(126, 95, 68);
const COLOR_ACCENT = new Color(211, 111, 37);
const COLOR_RED = new Color(196, 67, 47);
const COLOR_BUTTON = new Color(255, 250, 239);
const COLOR_BUTTON_STROKE = new Color(190, 149, 104);
const COLOR_DISABLED = new Color(235, 224, 204);
const COLOR_DISABLED_TEXT = new Color(151, 127, 101);
const COLOR_PANEL = new Color(255, 251, 241, 244);
const COLOR_HEAT = new Color(245, 126, 36);
const COLOR_HOT = new Color(255, 245, 205);
const COLOR_TEAL = new Color(37, 151, 158);
const COLOR_BLUE = new Color(59, 119, 205);
const COLOR_VIOLET = new Color(139, 91, 185);
const COLOR_GREEN = new Color(61, 157, 103);
const BRICK_COLORS: Record<BrickType, { top: Color; body: Color; edge: Color }> = {
  normal: { top: new Color(245, 185, 113), body: new Color(215, 132, 66), edge: new Color(157, 82, 42) },
  heavy: { top: new Color(174, 170, 159), body: new Color(119, 120, 116), edge: new Color(76, 81, 82) },
  rule: { top: new Color(236, 139, 113), body: new Color(190, 75, 56), edge: new Color(130, 43, 37) },
  eye: { top: new Color(255, 190, 91), body: new Color(232, 93, 41), edge: new Color(153, 45, 30) },
  shield: { top: new Color(155, 218, 222), body: new Color(76, 157, 177), edge: new Color(43, 100, 129) },
  core: { top: new Color(255, 226, 128), body: new Color(238, 162, 47), edge: new Color(170, 90, 28) },
  rebound: { top: new Color(126, 214, 226), body: new Color(49, 139, 163), edge: new Color(28, 78, 105) },
};
const DROP_STYLE: Record<DropType, { color: Color; textId: string }> = {
  multi: { color: COLOR_TEAL, textId: "drop.multi.name" },
  slow: { color: COLOR_BLUE, textId: "drop.slow.name" },
  shield: { color: COLOR_VIOLET, textId: "drop.shield.name" },
  wide: { color: COLOR_GREEN, textId: "drop.wide.name" },
};
const MAX_PARTICLES = 160;
const MAX_FLOATERS = 10;
const MAX_TRAIL_SEGMENTS = 6;
const MIN_BUTTON_HEIGHT = 96;
const BRICK_LEGEND: Array<{ label: string; color: Color }> = [
  { label: "料砖", color: BRICK_COLORS.normal.body },
  { label: "夹灰器坯", color: BRICK_COLORS.heavy.body },
  { label: "火眼器坯", color: BRICK_COLORS.eye.body },
  { label: "回弹砖", color: BRICK_COLORS.rebound.body },
];

const P0_ORDER_IDS = ["manual-light-hook", "light-rack", "shade-holder", "plowshare", "small-bronze-bell"] as const;
const LAYOUT_IDS = ["wall", "gate", "spiral"] as const;
const GRADE_NAMES = { coarse: "粗品", good: "良品", fine: "精品", divine: "神品" } as const;
const CODEX_WARE_ASSETS: Readonly<Record<string, P0ResourceId>> = { denggou: "ware_denggou", dengjia: "ware_dengjia", dengzhaotuo: "ware_dengzhaotuo", lihua: "ware_lihua", tongzhong: "ware_xiaotongzhong" };
const V05_ORDER_ASSETS: Readonly<Record<string, string>> = { "manual-light-hook": "v05.ware.denggou", "light-rack": "v05.ware.dengjia", "shade-holder": "v05.ware.dengzhaotuo", plowshare: "v05.ware.lihua", "small-bronze-bell": "v05.ware.xiaotongzhong" };
const V05_TOOL_ASSETS: Readonly<Record<string, string>> = { "split-hammer": "v05.tool.fengxiang", "gold-chisel": "v05.tool.cuojinzhan", "official-mold": "v05.tool.guanmo", bellows: "v05.tool.fenguangchui" };
const V05_CARD_ASSETS: Readonly<Record<string, string>> = { "add-coal": "v05.card.tiantan", "change-water": "v05.card.huanshui", "seal-furnace": "v05.card.fenglu", "ask-help": "v05.card.qingbangshou" };
const V05_CUSTOMER_ASSETS: Readonly<Record<string, string>> = { cui: "v05.customer.cui", tie: "v05.customer.alu", monastery: "v05.customer.tongbo", alu: "v05.customer.alu", tongbo: "v05.customer.tongbo" };
const V05_GRADE_ASSETS = P0_GRADE_ASSETS;
const RARITY_NAMES = { normal: "普通", fine: "精良", rare: "稀有", epic: "史诗", mythic: "神话" } as const;
const RARITY_TIERS = { normal: 1, fine: 2, rare: 3, epic: 4, mythic: 5 } as const;

function resolveText(id: string): string {
  return (MVP_TEXT as Readonly<Record<string, string>>)[id] ?? id;
}

function orderText(order: OrderDefinition, suffix: "reason" | "goal"): string {
  const legacyId = order.id.replace(/-(normal|fine|rare|epic|mythic)$/, "");
  const key = "line.in.order." + legacyId + "." + suffix;
  const value = resolveText(key);
  if (value !== key) return value;
  return suffix === "goal"
    ? (order.goal.type === "boss" ? "先破 12 块护盾，再击破炼器核心" : "击破炼器核心，砖块可以不清")
    : order.name + "，火候要稳。";
}

const SKIN_NAMES: Readonly<Record<string, string>> = { default: "默认外观", "ember-pattern": "余火纹", "liquid-gold": "流金", "undying-heart": "不熄炉心" };
const SET_SKIN_IDS: Readonly<Record<string, string>> = { "shangyuan-lamps": "ember-pattern", liujin: "liquid-gold", buxi: "undying-heart" };
function skinName(id: string): string { return SKIN_NAMES[id] ?? id; }

function clamp01(value: number): number {
  return Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : 0;
}

function animationPhase(id: string, periodMs: number): number {
  let hash = 0;
  for (let index = 0; index < id.length; index++) hash = (hash * 31 + id.charCodeAt(index)) | 0;
  return Math.abs(hash) % Math.max(1, periodMs);
}

function withAlpha(color: Color, alpha: number): Color {
  return new Color(color.r, color.g, color.b, Math.round(clamp01(alpha) * 255));
}

function fadeColor(color: Color, alpha: number): Color {
  return withAlpha(color, alpha);
}

export class GrayboxView {
  private readonly world: Node;
  private readonly uiRoot: Node;
  private readonly graphics: Graphics;
  private readonly graphicsNode: Node;
  private readonly root: Node;
  private readonly onCommand: (command: ViewCommand) => void;
  private readonly assets: AssetCatalog;
  private readonly backgroundNode: Node;
  private readonly backgroundSprite: Sprite;
  private readonly bossBackdropSprite: Sprite;
  private readonly brickSprites = new Map<string, Sprite>();
  private readonly brickBuckets: Record<GrayboxRenderBrick["type"], GrayboxRenderBrick[]> = { normal: [], heavy: [], rule: [], eye: [], rebound: [], shield: [], core: [] };
  private readonly ballSprites = new Map<string | number, Sprite>();
  private readonly dropSprites = new Map<string | number, Sprite>();
  private readonly spriteCache = new WeakMap<Sprite, SpriteCache>();
  private paddleSprite: Sprite | null = null;
  private progressSprite: Sprite | null = null;
  private currentBackgroundId: string = "v05.bg.shop";
  private selectedDailyOrderId = "";
  private reducedEffects = false;
  private hitStopFrames = 0;
  private finisherMs = 0;
  private finisherTriggered = false;
  private lastPaddleX = 0;
  private ballSquashMs = 0;
  private lastSnapshot: SimulationSnapshot | null = null;
  private lastRenderState: GrayboxRenderState | null = null;
  private coreSprite: Sprite | null = null;
  private wareBlueprintSprite: Sprite | null = null;
  private hudLabels: Label[] = [];
  private bossIntroLabels: Label[] = [];
  private choiceCountdown: Label | null = null;
  private activePointerId: number | null = null;
  private lastPointerX = 0;
  private mode: "screen" | "round" | "boss-intro" | "choice" = "screen";
  private hudRoundNumber = 1;
  private particles: Particle[] = [];
  private floaters: Floater[] = [];
  private trails = new Map<string | number, TrailPoint[]>();
  private brickFlashes = new Map<string, number>();
  private paddleFlash = 0;
  private shakeTime = 0;
  private shakeDuration = 0;
  private shakeStrength = 0;
  private overdriveActive = false;
  private lastBossPhase = 0;
  private hudHeatLabel: Label | null = null;
  private hudBuffLabel: Label | null = null;
  private buttons = new Map<Node, PressableButton>();
  private visualTime = 0;
  private safeArea = { left: 0, top: 0, right: 0, bottom: 0 };
  private renderSamples: number[] = [];
  private frameSamples: number[] = [];
  private lastRenderMs = 0;
  private performanceMode = false;
  private hudTextCache: string[] = [];
  private lastHudUpdateTime = -1;

  constructor(root: Node, onCommand: (command: ViewCommand) => void, loadBundle?: (name: string) => Promise<void>) {
    this.root = root;
    this.onCommand = onCommand;
    this.assets = new AssetCatalog(loadBundle);
    const visible = view.getVisibleSize();
    const scale = Math.min(visible.width / 720, visible.height / 1280);

    this.world = new Node("GrayboxWorld");
    this.world.parent = root;
    this.world.setPosition(0, 0, 0);
    this.world.setScale(scale, scale, scale);
    const worldTransform = this.world.addComponent(UITransform);
    worldTransform.contentSize = new Size(720, 1280);

    this.backgroundNode = new Node("AssetBackground");
    this.backgroundNode.parent = this.world;
    this.backgroundSprite = this.makeAssetSprite("v05.bg.shop", this.backgroundNode, 0, 0, 720, 1280);
    this.bossBackdropSprite = this.makeAssetSprite("boss_bell", this.backgroundNode, 0, 120, 300, 300);
    this.bossBackdropSprite.color = new Color(255, 255, 255, 90);

    const graphicsNode = new Node("GameGraphics");
    graphicsNode.parent = this.world;
    graphicsNode.addComponent(UITransform).contentSize = new Size(720, 1280);
    this.graphicsNode = graphicsNode;
    this.graphics = graphicsNode.addComponent(Graphics);
    for (let i = 0; i < MAX_PARTICLES; i++) {
      this.particles.push({ active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 1, size: 3, rotation: 0, spin: 0, color: COLOR_ACCENT, shard: false });
    }

    this.uiRoot = new Node("UIRoot");
    this.uiRoot.parent = this.world;
    this.uiRoot.addComponent(UITransform).contentSize = new Size(720, 1280);

    input.on(Input.EventType.TOUCH_START, this.onTouchStart, this);
    input.on(Input.EventType.TOUCH_MOVE, this.onTouchMove, this);
    input.on(Input.EventType.TOUCH_END, this.onTouchEnd, this);
    input.on(Input.EventType.TOUCH_CANCEL, this.onTouchCancel, this);
  }

  /** Loads every P0 resource once; individual failures are logged and never reject. */
  async loadAssets(): Promise<void> {
    await this.assets.loadAll();
    this.bindAssetSprites(this.world);
    this.applyAssetFonts(this.world);
    for (const button of this.buttons.values()) this.paintButton(button);
    this.drawBackground();
    console.log("[FurnaceFire] P0 assets ready; failures=" + this.assets.getFailureCount());
  }

  private makeAssetSprite(id: string | null | undefined, parent: Node, x: number, y: number, width: number, height: number, alpha = 1): Sprite {
    const node = new Node(id ? "asset:" + id : "AssetSprite");
    node.parent = parent;
    node.setPosition(x, y, 0);
    node.addComponent(UITransform).contentSize = new Size(width, height);
    const sprite = node.addComponent(Sprite);
    const sliced = Boolean(id && (id.includes("button") || id.includes("panel") || id.includes("card") || id.includes("order.") || id.includes("tool.") || id.includes("codex.")));
    sprite.sizeMode = Sprite.SizeMode.CUSTOM;
    sprite.type = sliced ? Sprite.Type.SLICED : Sprite.Type.SIMPLE;
    sprite.spriteFrame = this.assets.getSprite(id);
    sprite.color = new Color(255, 255, 255, Math.round(clamp01(alpha) * 255));
    return sprite;
  }

  private makePanel(parent: Node, x: number, y: number, width: number, height: number, alpha = 250): Graphics {
    const node = new Node("PaperPanel");
    node.parent = parent;
    node.setPosition(x, y, 0);
    node.addComponent(UITransform).contentSize = new Size(width, height);
    const g = node.addComponent(Graphics);
    g.fillColor = new Color(255, 251, 241, alpha);
    g.roundRect(-width / 2, -height / 2, width, height, 24);
    g.fill();
    g.strokeColor = new Color(190, 149, 104, 255);
    g.lineWidth = 3;
    g.roundRect(-width / 2, -height / 2, width, height, 24);
    g.stroke();
    g.strokeColor = new Color(225, 198, 158, 255);
    g.lineWidth = 1;
    g.roundRect(-width / 2 + 10, -height / 2 + 10, width - 20, height - 20, 18);
    g.stroke();
    return g;
  }

  private setAssetSprite(sprite: Sprite | null, id: string | null | undefined, x: number, y: number, width: number, height: number, alpha = 1): boolean {
    if (!sprite) return false;
    return this.applySpriteState(sprite, this.assets.getSprite(id), x, y, width, height, alpha);
  }

  private applySpriteState(sprite: Sprite, frame: SpriteFrame | null, x: number, y: number, width: number, height: number, alpha: number): boolean {
    const cache = this.spriteCache.get(sprite);
    const targetAlpha = Math.round(clamp01(alpha) * 255);
    if (!cache) {
      sprite.spriteFrame = frame;
      sprite.node.setPosition(x, y, 0);
      const ut = sprite.node.getComponent(UITransform);
      if (ut) ut.contentSize = new Size(width, height);
      sprite.color = new Color(255, 255, 255, targetAlpha);
      this.spriteCache.set(sprite, { frame, x, y, width, height, color: new Color(255, 255, 255, targetAlpha) });
      return Boolean(frame);
    }
    if (cache.frame !== frame) { sprite.spriteFrame = frame; cache.frame = frame; }
    if (Math.abs(cache.x - x) > 0.01 || Math.abs(cache.y - y) > 0.01) {
      sprite.node.setPosition(x, y, 0);
      cache.x = x; cache.y = y;
    }
    if (Math.abs(cache.width - width) > 0.01 || Math.abs(cache.height - height) > 0.01) {
      const ut = sprite.node.getComponent(UITransform);
      if (ut) ut.contentSize = new Size(width, height);
      cache.width = width; cache.height = height;
    }
    if (cache.color.r !== 255 || cache.color.g !== 255 || cache.color.b !== 255 || cache.color.a !== targetAlpha) {
      sprite.color = new Color(255, 255, 255, targetAlpha);
      cache.color = new Color(255, 255, 255, targetAlpha);
    }
    return Boolean(frame);
  }

  private setSpriteTint(sprite: Sprite, color: Color): void {
    const cache = this.spriteCache.get(sprite);
    if (cache && cache.color.r === color.r && cache.color.g === color.g && cache.color.b === color.b && cache.color.a === color.a) return;
    sprite.color = color;
    if (cache) cache.color = new Color(color.r, color.g, color.b, color.a);
  }

  setReducedEffects(enabled: boolean): void { this.reducedEffects = Boolean(enabled); }

  private animationSprite(group: string): Sprite | null {
    if (this.assets.getAnimationFrames(group).length === 0) return null;
    if (!this.coreSprite) this.coreSprite = this.makeAssetSprite("v05." + group + ".0", this.graphicsNode, 0, 0, 1, 1);
    return this.coreSprite;
  }

  private setAnimationSprite(sprite: Sprite | null, group: string, frameIndex: number, x: number, y: number, width: number, height: number, alpha = 1): boolean {
    const frames = this.assets.getAnimationFrames(group);
    if (!sprite || frames.length === 0) return false;
    const index = Math.max(0, Math.min(frames.length - 1, frameIndex));
    return this.applySpriteState(sprite, frames[index], x, y, width, height, alpha);
  }

  private bindAssetSprites(node: Node): void {
    if (node.name.startsWith("asset:")) {
      const sprite = node.getComponent(Sprite);
      if (sprite) sprite.spriteFrame = this.assets.getSprite(node.name.slice(6));
    }
    for (const child of node.children) this.bindAssetSprites(child);
  }

  private applyAssetFonts(node: Node): void {
    const label = node.getComponent(Label);
    if (label) label.font = this.assets.getFont(label.fontSize >= 34 ? "font.title" : "font.body");
    for (const child of node.children) this.applyAssetFonts(child);
  }

  /** Converts platform pixels into the same 720×1280 design space as the UI. */
  setSafeAreaInsets(insets: { left: number; top: number; right: number; bottom: number }, windowInfo: { width: number; height: number }): void {
    const width = Number.isFinite(windowInfo.width) && windowInfo.width > 0 ? windowInfo.width : 720;
    const height = Number.isFinite(windowInfo.height) && windowInfo.height > 0 ? windowInfo.height : 1280;
    const scale = Math.min(width / 720, height / 1280);
    const clean = (value: number) => Number.isFinite(value) ? Math.max(0, value) : 0;
    this.safeArea = {
      left: Math.min(clean(insets.left) / scale, 180),
      top: Math.min(clean(insets.top) / scale, 180),
      right: Math.min(clean(insets.right) / scale, 180),
      bottom: Math.min(clean(insets.bottom) / scale, 180),
    };
    this.uiRoot.setPosition(0, (this.safeArea.bottom - this.safeArea.top) / 2, 0);
  }

  /** Ephemeral feedback for share outcomes without replacing the settlement. */
  showNotice(message: string): void {
    if (!message) return;
    this.spawnFloater(message, 0, -365, COLOR_ACCENT, 23);
    const floater = this.floaters[this.floaters.length - 1];
    if (floater) floater.life = floater.maxLife = 2.4;
  }

  destroy(): void {
    this.resetFeedback();
    input.off(Input.EventType.TOUCH_START, this.onTouchStart, this);
    input.off(Input.EventType.TOUCH_MOVE, this.onTouchMove, this);
    input.off(Input.EventType.TOUCH_END, this.onTouchEnd, this);
    input.off(Input.EventType.TOUCH_CANCEL, this.onTouchCancel, this);
    this.buttons.clear();
    this.world.removeFromParent();
  }

  /** Presentation-only event effects; safe in every screen and during headless probes. */
  handleEvent(event: GameEvent): void {
    switch (event.type) {
      case "BRICK_HIT":
        this.triggerHitStop();
        this.brickFlashes.set(event.brickId, 0.11);
        this.emitParticles(event.x, event.y, 5, BRICK_COLORS[event.brickType].top, false, 90);
        this.addShake(0.055, 1.5);
        break;
      case "BRICK_DESTROYED":
        this.brickFlashes.delete(event.brickId);
        this.emitParticles(event.x, event.y, event.overdrive ? 14 : 10, BRICK_COLORS[event.brickType].body, true, event.overdrive ? 250 : 180);
        this.emitParticles(event.x, event.y, 4, event.overdrive ? COLOR_HOT : COLOR_ACCENT, false, 120);
        this.addShake(event.overdrive ? 0.12 : 0.075, event.overdrive ? 5 : 3);
        break;
      case "PADDLE_HIT":
        this.ballSquashMs = 80;
        this.paddleFlash = 0.16;
        this.emitParticles(event.x, event.y, event.perfect ? 12 : 6, event.perfect ? COLOR_HOT : COLOR_ACCENT, false, 140);
        if (event.perfect) this.spawnFloater(MVP_TEXT["sys.fx.perfect"], 0, -455, COLOR_ACCENT, 25);
        break;
      case "DROP_PICKED_UP":
        this.emitParticles(event.x, event.y, 14, DROP_STYLE[event.dropType].color, false, 160);
        this.spawnFloater(formatText(MVP_TEXT["sys.fx.pickup"], { name: resolveText(DROP_STYLE[event.dropType].textId) }), 0, -455, DROP_STYLE[event.dropType].color, 24);
        break;
      case "OVERDRIVE_START":
        this.overdriveActive = true;
        this.trails.clear();
        this.emitParticles(0, -300, 50, COLOR_HOT, false, 420);
        this.addShake(0.32, 8);
        this.spawnFloater(MVP_TEXT["sys.fx.overdriveStart"], 0, -455, COLOR_RED, 30);
        break;
      case "OVERDRIVE_END":
        this.overdriveActive = false;
        this.addShake(0.12, 2.5);
        this.spawnFloater(MVP_TEXT["sys.fx.overdriveEnd"], 0, -455, COLOR_MUTED, 24);
        break;
      case "COMBO_MILESTONE":
        if (event.combo > 0) this.spawnFloater(formatText(MVP_TEXT["sys.fx.combo"], { combo: event.combo }), 0, -455, COLOR_ACCENT, 30);
        break;
      case "STATE_CHANGED":
        if (event.state === "RoundStart" || event.state === "Boss" || event.state === "BossIntro") {
          this.trails.clear();
          this.addShake(0.14, event.state === "Boss" ? 5 : 2.5);
          if (event.state === "RoundStart") this.spawnFloater(MVP_TEXT["sys.fx.roundStart"], 0, -455, COLOR_ACCENT, 28);
          if (event.state === "Boss") this.spawnFloater(MVP_TEXT["sys.fx.bossPhase"], 0, -455, COLOR_RED, 28);
        }
        if (event.state === "OrderSelect" || event.state === "RoundEnd" || event.state === "Settlement") this.resetFeedback();
        break;
      default: {
        const expandedType = (event as GameEvent & { type: string }).type;
        if (expandedType === "CORE_HIT" || expandedType === "BUMPER_HIT") {
          this.triggerHitStop();
          this.addShake(0.08, 3);
        }
        break;
      }
    }
  }

  private triggerHitStop(): void {
    this.hitStopFrames = this.reducedEffects ? 1 : this.performanceMode ? 2 : 4;
  }

  private effectScale(): number {
    return this.reducedEffects ? 0.5 : this.performanceMode ? 0.35 : 1;
  }

  /** Advances purely visual timers. dt is seconds, clamped for lifecycle stalls. */
  tick(dt: number): void {
    if (!Number.isFinite(dt) || dt <= 0) return;
    if (this.mode === "round") {
      this.frameSamples.push(dt);
      if (this.frameSamples.length > 120) this.frameSamples.shift();
      if (!this.performanceMode && this.frameSamples.length >= 120) {
        let total = 0;
        for (const sample of this.frameSamples) total += sample;
        if (total / this.frameSamples.length > 1 / 35) this.performanceMode = true;
      }
    }
    const step = Math.min(dt, 0.05);
    if (this.hitStopFrames > 0) { this.hitStopFrames--; return; }
    this.ballSquashMs = Math.max(0, this.ballSquashMs - step * 1000);
    this.finisherMs = Math.max(0, this.finisherMs - step * 1000);
    this.visualTime += step * (this.finisherMs > 0 ? 0.25 : 1);
    let activeParticles = 0;
    for (const particle of this.particles) {
      if (!particle.active) continue;
      particle.life -= step;
      if (particle.life <= 0) { particle.active = false; continue; }
      if (this.performanceMode && ++activeParticles > 48) { particle.active = false; continue; }
      particle.x += particle.vx * step;
      particle.y += particle.vy * step;
      particle.vy -= 260 * step;
      particle.vx *= 1 - 1.8 * step;
      particle.rotation += particle.spin * step;
    }
    for (let i = this.floaters.length - 1; i >= 0; i--) {
      const floater = this.floaters[i];
      floater.life -= step;
      if (floater.life <= 0) {
        floater.label.node.removeFromParent();
        this.floaters.splice(i, 1);
        continue;
      }
      const progress = 1 - floater.life / floater.maxLife;
      floater.label.node.setPosition(floater.label.node.position.x, floater.label.node.position.y + floater.drift * step, 0);
      floater.label.color = fadeColor(floater.label.color, Math.min(1, (1 - progress) * 2.5));
    }
    for (const [id, points] of this.trails) {
      for (const point of points) point.y -= 95 * step;
      if (points.length > 0) points.shift();
      if (points.length === 0) this.trails.delete(id);
    }
    for (const [id, remaining] of this.brickFlashes) {
      if (remaining <= step) this.brickFlashes.delete(id);
      else this.brickFlashes.set(id, remaining - step);
    }
    this.paddleFlash = Math.max(0, this.paddleFlash - step);
    this.shakeTime = Math.max(0, this.shakeTime - step);
    this.graphicsNode.setPosition(this.shakeOffsetX(), this.shakeOffsetY(), 0);
  }

  showDailyOrders(orders: DailyOrderView[], dayNumber: number, coins: number, selectedOrderId = ""): void {
    this.beginScreen("v05.bg.daily");
    this.selectedDailyOrderId = selectedOrderId || (orders.length === 1 ? orders[0].id : "");
    this.makeAssetSprite("v05.ui.icon.calendar", this.uiRoot, -245, 555, 42, 42);
    this.makeLabel(formatText(MVP_TEXT["sys.daily.title"], { day: dayNumber }), 0, 555, 38, COLOR_ACCENT);
    this.makeLabel(formatText(MVP_TEXT["sys.shop.coins"], { coins }), 0, 500, 24, COLOR_MUTED);
    orders.slice(0, 3).forEach((offer, index) => {
      const selected = offer.id === this.selectedDailyOrderId;
      const y = 360 - index * 180;
      const tier = RARITY_TIERS[offer.rarity];
      const text = formatText(MVP_TEXT["sys.daily.offer"], {
        rarity: RARITY_NAMES[offer.rarity], ware: offer.ware, customer: offer.customerName,
        price: offer.basePrice, bricks: offer.brickCount, core: offer.coreHp,
      });
      this.makeButton(text, 0, y, 640, 170, () => {
        this.selectedDailyOrderId = offer.id;
        this.command({ type: "SELECT_DAILY_ORDER", orderId: offer.orderId, offerId: offer.id });
      }, false, 24, false, V05_ORDER_ASSETS[offer.orderId] ?? P0_ORDER_ASSETS[offer.orderId], selected ? "v05.ui.order.selected" : "v05.ui.order.normal");
      this.makeAssetSprite("v05.ui.tier." + tier, this.uiRoot, 275, y + 48, 54, 54);
    });
    const selected = orders.find((offer) => offer.id === this.selectedDailyOrderId);
    this.makeButton(selected ? MVP_TEXT["sys.daily.confirm"] : MVP_TEXT["sys.daily.select"], 0, -205, 540, 96, () => {
      if (selected) this.command({ type: "CONFIRM_DAILY_ORDER", orderId: selected.orderId, offerId: selected.id });
    }, true, 27, !selected);
    this.makeButton(MVP_TEXT["sys.guide.title"], -160, -320, 300, 96, () => this.command({ type: "SHOW_GUIDE" }), false, 22, false, "v05.ui.icon.codex");
    this.makeButton(MVP_TEXT["sys.shop.title"], 160, -320, 300, 96, () => this.command({ type: "BACK_TO_SHOP" }), false, 22, false, "v05.ui.icon.furnace");
    this.makeButton(MVP_TEXT["sys.shop.settings"], 0, -435, 460, 96, () => this.command({ type: "SHOW_SETTINGS" }), false, 22, false, "v05.ui.icon.settings");
  }

  showGuide(onBack?: () => void): void {
    this.beginScreen("v05.bg.town");
    this.makeLabel(MVP_TEXT["sys.guide.title"], 0, 520, 38, COLOR_ACCENT);
    this.makeLabel(MVP_TEXT["sys.guide.goal"], 0, 430, 25, COLOR_TEXT, 650, 100);
    this.makeLabel(MVP_TEXT["sys.guide.controls"], 0, 300, 23, COLOR_TEXT, 650, 130);
    this.makeLabel(MVP_TEXT["sys.guide.elements"], 0, 150, 22, COLOR_MUTED, 650, 150);
    this.makeLabel(MVP_TEXT["sys.guide.beginner"], 0, -30, 23, COLOR_ACCENT, 650, 150);
    this.makeButton(MVP_TEXT["sys.guide.back"], 0, -250, 460, 96, () => onBack ? onBack() : this.command({ type: "BACK_TO_SHOP" }), true, 25, false, "v05.ui.icon.back");
  }

  showShop(coins: number, campaign: CampaignProgress, unlockedToolIds: string[], tools: FurnaceToolDefinition[], notice = ""): void {
    this.beginScreen();
    this.makeLabel(MVP_TEXT["sys.shop.title"], 0, 555, 40, COLOR_ACCENT);
    this.makeLabel(formatText(MVP_TEXT["sys.shop.coins"], { coins }), 0, 495, 30);
    this.makeAssetSprite("v05.ui.icon.coin", this.uiRoot, 205, 495, 34, 34);
    this.makeAssetSprite(campaign.chapterCompleted ? "lantern_on" : "lantern_off", this.uiRoot, 275, 448, 46, 46);
    this.makeLabel(
      campaign.chapterCompleted
        ? MVP_TEXT["sys.shop.chapterComplete"]
        : formatText(MVP_TEXT["sys.shop.chapter"], { cleared: campaign.clearedOrderIds.length, total: P0_ORDER_IDS.length }),
      0, 448, 23, COLOR_MUTED,
    );
    this.makeButton(MVP_TEXT["sys.shop.codex"], 0, 355, 460, 78, () => this.command({ type: "SHOW_CODEX" }));
    this.makeButton(MVP_TEXT["sys.shop.next"], 0, 255, 460, 82, () => this.command({ type: "OPEN_ORDERS" }), true);
    this.makePanel(this.uiRoot, 0, -100, 620, 520);
    this.makeLabel(MVP_TEXT["sys.shop.tools"], 0, 120, 26, COLOR_ACCENT);
    tools.forEach((tool, index) => {
      const owned = unlockedToolIds.indexOf(tool.id) >= 0;
      const affordable = coins >= tool.price;
      const text = owned
        ? tool.name + " · 已置办"
        : affordable
          ? tool.name + " · " + tool.price + " 炉钱\n" + tool.description
          : tool.name + " · " + tool.price + " 炉钱\n炉钱不足";
      this.makeButton(text, 0, 45 - index * 115, 570, 100, () => this.command({ type: "UNLOCK_TOOL", toolId: tool.id }), false, 20, owned || !affordable, V05_TOOL_ASSETS[tool.id]);
    });
    this.makeButton(MVP_TEXT["sys.shop.settings"], 0, -480, 460, 88, () => this.command({ type: "SHOW_SETTINGS" }), false, 24, false, "icon_settings");
    if (notice) this.showNotice(notice);
    else this.makeLabel(MVP_TEXT["line.out.ajin.idle.01"], 0, -570, 20, COLOR_MUTED);
  }

  showQuickStart(coins: number, campaign: CampaignProgress, order: OrderDefinition): void {
    this.beginScreen();
    this.makeLabel(MVP_TEXT["sys.quick.title"], 0, 555, 40, COLOR_ACCENT);
    this.makeLabel(formatText(MVP_TEXT["sys.shop.coins"], { coins }), 0, 505, 24, COLOR_MUTED);
    this.makeLabel(MVP_TEXT["sys.quick.today"], 0, 435, 25, COLOR_ACCENT);
    this.makeAssetSprite(V05_CUSTOMER_ASSETS[order.customerId], this.uiRoot, -235, 330, 130, 130);
    this.drawWareGlyph(order.id, 0, 330);
    this.makeLabel(formatText(MVP_TEXT["line.in.goal.01"], { ware: order.name }), 0, 235, 34);
    this.makeLabel(formatText(MVP_TEXT["sys.order.intro.goal"], { goal: resolveText("line.in.order." + order.id + ".goal") }), 0, 165, 23, COLOR_TEXT, 650, 96);
    this.makeLabel(MVP_TEXT["sys.quick.hint"], 0, 80, 21, COLOR_MUTED);
    this.makeButton(MVP_TEXT["sys.quick.start"], 0, -10, 540, 96, () => this.command({ type: "START_QUICK_ORDER" }), true, 28);
    this.makeButton(MVP_TEXT["sys.quick.shop"], -160, -135, 300, 88, () => this.command({ type: "BACK_TO_SHOP" }));
    this.makeButton(MVP_TEXT["sys.quick.codex"], 160, -135, 300, 88, () => this.command({ type: "SHOW_CODEX" }));
    this.makeButton(MVP_TEXT["sys.quick.settings"], 0, -245, 460, 88, () => this.command({ type: "SHOW_SETTINGS" }));
    const status = campaign.clearedOrderIds.length === 0
      ? formatText(MVP_TEXT["sys.shop.chapter"], { cleared: 0, total: P0_ORDER_IDS.length })
      : MVP_TEXT["sys.shop.chapterComplete"];
    this.makeLabel(status, 0, -335, 20, COLOR_MUTED);
  }

  showSettings(settings: { sound: boolean; haptics: boolean }, onBack?: () => void, reducedEffects = this.reducedEffects): void {
    this.beginScreen();
    this.makeLabel(MVP_TEXT["sys.settings.title"], 0, 480, 40, COLOR_ACCENT);
    this.makeAssetSprite("v05.ui.icon.settings", this.uiRoot, 0, 565, 64, 64);
    this.makeLabel(MVP_TEXT["sys.settings.saved"], 0, 410, 22, COLOR_MUTED);
    this.makeButton(settings.sound ? MVP_TEXT["sys.settings.sound.on"] : MVP_TEXT["sys.settings.sound.off"], 0, 250, 540, 96, () => this.command({ type: "SET_SOUND", enabled: !settings.sound }), settings.sound, 28);
    this.makeButton(settings.haptics ? MVP_TEXT["sys.settings.haptics.on"] : MVP_TEXT["sys.settings.haptics.off"], 0, 100, 540, 96, () => this.command({ type: "SET_HAPTICS", enabled: !settings.haptics }), settings.haptics, 28);
    this.makeButton(reducedEffects ? MVP_TEXT["sys.settings.effects.off"] : MVP_TEXT["sys.settings.effects.on"], 0, -50, 540, 96, () => { this.reducedEffects = !reducedEffects; this.command({ type: "SET_REDUCED_EFFECTS", enabled: this.reducedEffects }); }, !reducedEffects, 24);
    this.makeButton(MVP_TEXT["sys.settings.back"], 0, -250, 460, 96, () => onBack ? onBack() : this.command({ type: "BACK_TO_SHOP" }), true);
  }

  showOrderSelect(orders: OrderDefinition[], campaign: CampaignProgress): void {
    this.beginScreen("bg_town");
    this.makeAssetSprite("v05.ui.card", this.uiRoot, 0, 40, 640, 930);
    this.makeAssetSprite(campaign.chapterCompleted ? "lantern_on" : "lantern_off", this.uiRoot, 275, 495, 44, 44);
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
      this.makeButton(text, 0, 385 - index * 130, 620, 112, () => this.command({ type: "SELECT_ORDER", orderId: order.id }), unlocked && !cleared, 22, !unlocked, V05_ORDER_ASSETS[order.id]);
    });
    this.makeButton(MVP_TEXT["sys.order.back"], 0, -335, 420, 78, () => this.command({ type: "BACK_TO_SHOP" }));
  }

  showOrderIntro(order: OrderDefinition, orderIndex: number): void {
    this.beginScreen();
    this.makeLabel(formatText(MVP_TEXT["sys.order.intro.title"], { index: orderIndex + 1 }), 0, 550, 38, COLOR_ACCENT);
    this.makeLabel(orderText(order, "reason"), 0, 455, 24, COLOR_TEXT, 650, 82);
    this.makeAssetSprite(V05_CUSTOMER_ASSETS[order.customerId], this.uiRoot, -235, 340, 150, 150);
    this.drawWareGlyph(order.id, 0, 340);
    this.makeLabel(formatText(MVP_TEXT["sys.order.intro.ware"], { ware: order.name }), 0, 275, 27);
    this.makeLabel(formatText(MVP_TEXT["sys.order.intro.base"], { price: order.basePrice }), 0, 225, 24, COLOR_MUTED);
    this.makeLabel(formatText(MVP_TEXT["sys.order.intro.goal"], { goal: orderText(order, "goal") }), 0, 160, 22, COLOR_TEXT, 650, 82);
    this.makeLabel(RARITY_NAMES[order.rarity ?? "normal"] + "订单", 0, 105, 21, COLOR_ACCENT);
    this.makePanel(this.uiRoot, 0, -110, 560, 250);
    this.makeLabel("交货规则", 0, -10, 24, COLOR_ACCENT);
    this.makeLabel("击破炼器核心即可交差\n料砖可以不清，回弹砖不可击碎\n失败按粗品半价结算", 0, -105, 22, COLOR_TEXT, 520, 120);
    this.makeButton(MVP_TEXT["sys.order.intro.confirm"], 0, -300, 460, 96, () => this.command({ type: "CONFIRM_ORDER" }), true);
    this.makeButton(MVP_TEXT["sys.order.intro.back"], 0, -420, 420, 96, () => this.command({ type: "OPEN_ORDERS" }));
  }

  showToolSelect(order: OrderDefinition, tools: FurnaceToolDefinition[]): void {
    this.beginScreen();
    this.makeLabel(formatText(MVP_TEXT["line.in.goal.01"], { ware: order.name }), 0, 550, 36, COLOR_ACCENT);
    this.makeLabel(MVP_TEXT["sys.tool.select"], 0, 488, 26);
    this.makeLabel(MVP_TEXT["line.out.ajin.tool.01"], 0, 440, 21, COLOR_MUTED);
    this.makeAssetSprite(V05_ORDER_ASSETS[order.id] ?? P0_ORDER_ASSETS[order.id], this.uiRoot, -245, 500, 74, 74);
    this.makeAssetSprite(V05_CUSTOMER_ASSETS[order.customerId], this.uiRoot, 245, 500, 74, 74);
    tools.forEach((tool, index) => {
      const text = formatText(MVP_TEXT["sys.tool.entry"], {
        name: tool.name,
        benefit: resolveText("tool." + tool.id + ".benefit"),
        cost: resolveText("tool." + tool.id + ".cost"),
      });
      this.makeButton(text, 0, 310 - index * 132, 620, 116, () => this.command({ type: "SELECT_TOOL", toolId: tool.id }), false, 21, false, V05_TOOL_ASSETS[tool.id]);
    });
    const noneY = tools.length > 0 ? 310 - tools.length * 132 : -250;
    if (tools.length === 0) {
      this.makePanel(this.uiRoot, 0, -40, 560, 360);
      this.makeAssetSprite(V05_ORDER_ASSETS[order.id] ?? P0_ORDER_ASSETS[order.id], this.uiRoot, 0, 55, 190, 190);
      this.makeLabel("空手开工也能打\n击破核心即可交差\n炉具可在铺子用炉钱解锁", 0, -105, 23, COLOR_TEXT, 520, 130);
    }
    this.makeButton(MVP_TEXT["sys.tool.none"], 0, noneY, 460, 96, () => this.command({ type: "SELECT_TOOL" }), true);
    this.makeButton(MVP_TEXT["sys.tool.back"], 0, noneY - 125, 420, 96, () => this.command({ type: "OPEN_ORDERS" }));
  }

  showLayoutSelect(order: OrderDefinition): void {
    this.beginScreen();
    this.makeLabel(MVP_TEXT["sys.layout.select"], 0, 535, 38, COLOR_ACCENT);
    this.makeLabel(formatText(MVP_TEXT["line.in.goal.01"], { ware: order.name }), 0, 470, 25, COLOR_MUTED);
    LAYOUT_IDS.forEach((layout, index) => {
      this.makeButton(resolveText("sys.layout." + layout), 0, 330 - index * 145, 460, 102, () => this.command({ type: "SELECT_LAYOUT", layoutId: layout }), index === 0, 24, false, "tool_guanmo");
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
    this.currentBackgroundId = "v05.bg.shop";
    this.makePanel(this.uiRoot, 0, 0, 680, 1100);
    this.drawBackground();
    this.makeLabel(cards.length >= 4 ? MVP_TEXT["sys.choice.titleFour"] : MVP_TEXT["sys.choice.title"], 0, 520, 36, COLOR_ACCENT);
    this.makeLabel(MVP_TEXT["line.in.card.hint"], 0, 460, 23, COLOR_MUTED);
    if (cards.length >= 4) this.makeLabel(MVP_TEXT["sys.choice.bond"], 0, 410, 20, COLOR_ACCENT, 650, 54);
    const top = cards.length >= 4 ? 300 : 310;
    const spacing = cards.length >= 4 ? 140 : 185;
    cards.forEach((card, index) => {
      const text = card.name + "\n" + card.benefit + "｜" + card.cost;
      this.makeButton(text, 0, top - index * spacing, 620, cards.length >= 4 ? 120 : 154, () => this.command({ type: "CHOOSE_CARD", cardId: card.id }), index === 0, 22, false, V05_CARD_ASSETS[card.id]);
    });
    this.choiceCountdown = null;
    this.makeLabel(MVP_TEXT["sys.choice.manual"], 0, -430, 22, COLOR_ACCENT);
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
    this.makeAssetSprite(V05_GRADE_ASSETS[result.grade], this.uiRoot, -240, 465, 84, 84);
    this.drawWareGlyph(order.id, 0, 335, 100);
    this.makeAssetSprite(V05_CUSTOMER_ASSETS[order.customerId], this.uiRoot, -235, 150, 120, 120);
    this.makeLabel(formatText(MVP_TEXT["sys.result.reasons"], { reasons: result.reasons.join("｜") }), 0, 285, 19, COLOR_MUTED, 650, 130);
    const legacyOrderId = order.id.replace(/-(normal|fine|rare|epic|mythic)$/, "");
    const epilogueId = result.result === "fail"
      ? "line.in.order." + legacyOrderId + ".aftermath"
      : "line.in.order." + legacyOrderId + ".delivery." + result.grade;
    const epilogue = resolveText(epilogueId);
    this.makeLabel(epilogue === epilogueId ? (result.result === "fail" ? "炉火暂歇，明日再接着打。" : "器物交付，炉火继续。") : epilogue, 0, 150, 23, COLOR_TEXT, 650, 82);
    if (details.campaignAdvanced) this.makeLabel(MVP_TEXT["sys.result.campaignAdvanced"], 0, 55, 21, COLOR_ACCENT);
    else if (details.chapterCompleted) this.makeLabel(MVP_TEXT["sys.result.chapterComplete"], 0, 55, 21, COLOR_ACCENT);
    else this.makeLabel(MVP_TEXT["sys.result.codexRecorded"], 0, 55, 19, COLOR_MUTED);
    if (details.bondUnlocked) {
      this.makeLabel(MVP_TEXT["sys.result.bondUnlocked"], 0, -35, 21, COLOR_ACCENT, 650, 64);
      this.makeAssetSprite("bond_shangyuan", this.uiRoot, 245, -35, 58, 58);
    }
    this.makeButton(MVP_TEXT["sys.result.checkout"], 0, -190, 460, 96, () => this.command({ type: "CHECKOUT" }), true, 25);
    this.makeButton(MVP_TEXT["sys.result.share"], 0, -305, 460, 96, () => this.command({ type: "SHARE_RESULT" }), false, 24, false, "v05.ui.icon.share");
    this.makeButton(MVP_TEXT["sys.result.return"], 0, -420, 460, 96, () => this.command({ type: "RETURN_TO_SHOP" }), false, 24);
  }

  showCodex(entries: GrayboxCodexEntry[], bondActive: boolean, onBack?: () => void): void {
    this.beginScreen("bg_town");
    this.makeAssetSprite("v05.ui.card", this.uiRoot, 0, 40, 640, 930);
    this.makeLabel(MVP_TEXT["sys.codex.title"], 0, 550, 40, COLOR_ACCENT);
    const discovered = entries.filter((entry) => entry.clears + entry.fails > 0).length;
    this.makeLabel(formatText(MVP_TEXT["sys.codex.summary"], { discovered, total: entries.length }), 0, 490, 23, COLOR_MUTED);
    entries.forEach((entry, index) => {
      const found = entry.clears + entry.fails > 0;
      const text = found
        ? formatText(MVP_TEXT["sys.codex.entry"], { name: entry.name, clears: entry.clears, fails: entry.fails })
        : MVP_TEXT["sys.codex.unknown"];
      this.makeButton(text, 0, 380 - index * 126, 620, 108, () => undefined, false, 22, !found, CODEX_WARE_ASSETS[entry.id]);
      this.makeAssetSprite(entry.clears > 0 ? "fire_mark_full" : "fire_mark_shallow", this.uiRoot, 275, 380 - index * 126, 32, 32);
    });
    this.makeLabel(bondActive ? MVP_TEXT["sys.codex.bondActive"] : MVP_TEXT["sys.codex.bondLocked"], 0, -320, 21, bondActive ? COLOR_ACCENT : COLOR_MUTED, 650, 80);
    this.makeAssetSprite("bond_shangyuan", this.uiRoot, 260, -320, 54, 54);
    this.makeButton(MVP_TEXT["sys.codex.back"], 0, -455, 420, 88, () => onBack ? onBack() : this.command({ type: "BACK_TO_SHOP" }), true);
  }

  showCodexV05(entries: GrayboxCodexEntry[], sets: GrayboxCodexSetView[], selectedSkin: string, onBack?: () => void): void {
    this.beginScreen("v05.bg.town");
    this.makeLabel(MVP_TEXT["sys.codex.title"], 0, 550, 38, COLOR_ACCENT);
    const discovered = entries.filter((entry) => entry.clears + entry.fails > 0).length;
    this.makeLabel(formatText(MVP_TEXT["sys.codex.summary"], { discovered, total: entries.length }), 0, 495, 22, COLOR_MUTED);
    entries.slice(0, 25).forEach((entry, index) => {
      const col = index % 5;
      const row = Math.floor(index / 5);
      const found = entry.clears + entry.fails > 0;
      const state = !found ? "locked" : entry.highestRarity === "mythic" ? "mythic" : "discovered";
      const ware = entry.wareId ? V05_ORDER_ASSETS[entry.wareId] ?? P0_ORDER_ASSETS[entry.wareId] : undefined;
      this.makeButton(entry.highestRarity ? RARITY_NAMES[entry.highestRarity] : "?", -244 + col * 122, 365 - row * 104, 110, 96, () => undefined, false, 16, true, ware, "v05.ui.codex." + state);
    });
    this.makeLabel(MVP_TEXT["sys.codex.sets"], 0, -150, 25, COLOR_ACCENT);
    sets.slice(0, 3).forEach((set, index) => {
      const y = -220 - index * 85;
      this.makeButton(formatText(MVP_TEXT["sys.codex.setEntry"], { name: set.name, reward: set.reward }), 0, y, 620, 84, () => {
        if (set.unlocked && SET_SKIN_IDS[set.id]) this.command({ type: "SELECT_SKIN", skinId: SET_SKIN_IDS[set.id] });
      }, set.unlocked, 19, !set.unlocked, index === 0 ? "v05.set.shangyuan" : index === 1 ? "v05.set.liujin" : "v05.set.buxi", "v05.ui.tool." + (set.unlocked ? "selected" : "locked"));
    });
    this.makeLabel(formatText(MVP_TEXT["sys.round.skin"], { skin: skinName(selectedSkin) }), 0, -450, 19, COLOR_MUTED);
    this.makeButton(MVP_TEXT["sys.codex.back"], 0, -535, 420, 96, () => onBack ? onBack() : this.command({ type: "BACK_TO_SHOP" }), true, 23, false, "v05.ui.icon.back");
  }

  showError(message: string): void {
    this.beginScreen();
    this.makeLabel(MVP_TEXT["sys.error.title"], 0, 480, 40, COLOR_ACCENT);
    this.makeLabel(message || MVP_TEXT["sys.error.body"], 0, 360, 23, COLOR_MUTED, 650, 100);
  }

  render(snapshot: SimulationSnapshot, renderState: GrayboxRenderState): void {
    const renderStart = Date.now();
    if (this.hitStopFrames > 0 && this.lastSnapshot && this.lastRenderState) {
      snapshot = this.lastSnapshot;
      renderState = this.lastRenderState;
    } else {
      this.lastSnapshot = snapshot;
      this.lastRenderState = renderState;
    }
    const v = snapshot as SimulationSnapshot & {
      rarity?: DailyOrderView["rarity"]; skinId?: string; coreHp?: number; coreMaxHp?: number;
      coreDefeated?: boolean; bumpers?: number; shieldsRemaining?: number;
    };
    if (v.coreDefeated && !this.finisherTriggered) {
      this.finisherTriggered = true;
      this.finisherMs = this.reducedEffects ? 0 : 400;
      this.addShake(0.16, 6);
    }
    const g = this.graphics;
    this.currentBackgroundId = "v05.bg.battle";
    this.drawBackground();
    this.overdriveActive = Boolean(snapshot.overdriveActive);
    const phase = this.bossPhase(snapshot);
    if (this.bossMaxHp(snapshot) > 0 && phase > 0 && phase !== this.lastBossPhase) {
      if (this.lastBossPhase > 0) {
        this.addShake(0.16, 4);
        this.spawnFloater(MVP_TEXT["sys.fx.bossPhase"], 0, 110, COLOR_RED, 27);
      }
      this.lastBossPhase = phase;
    }
    this.drawWareBlueprint(snapshot.orderId);
    this.updateTrails(renderState.balls);
    this.drawTrails();
    const seenBricks = new Set<string>();
    for (const type of BRICK_RENDER_ORDER) this.brickBuckets[type].length = 0;
    for (const brick of renderState.bricks) {
      if (!brick.alive || brick.type === "core") continue;
      seenBricks.add(brick.id);
      this.brickBuckets[brick.type].push(brick);
    }
    for (const bumper of renderState.bumpers ?? []) {
      if (!bumper.alive || seenBricks.has(bumper.id)) continue;
      seenBricks.add(bumper.id);
      this.brickBuckets[bumper.type].push(bumper);
    }
    for (const type of BRICK_RENDER_ORDER) {
      const bucket = this.brickBuckets[type];
      for (let index = 0; index < bucket.length; index++) this.drawV05Brick(bucket[index], snapshot);
    }
    this.pruneDynamicSprites(this.brickSprites, seenBricks);
    this.drawV05Core(renderState.core ?? renderState.bricks.find((brick) => brick.alive && brick.type === "core") ?? null, v);
    this.drawParticles();
    this.drawPaddle(renderState, snapshot.activeBuffs.shieldCharges, v.skinId);
    const seenBalls = new Set<string | number>();
    for (const ball of renderState.balls) {
      seenBalls.add(ball.id);
      const sprite = this.dynamicAnimationSprite(this.ballSprites, ball.id, "A01");
      const movingFrame = Math.floor(this.visualTime * 1000 / V05_FRAME_MS.A01) % 2 + 2;
      const frame = this.ballSquashMs > 0 ? 4 : movingFrame;
      if (!this.setAnimationSprite(sprite, "A01", frame, ball.x, ball.y, ball.radius * 3.2, ball.radius * 3.2)) this.drawBall(ball.x, ball.y, ball.radius, this.overdriveActive);
    }
    this.pruneDynamicSprites(this.ballSprites, seenBalls);
    const seenDrops = new Set<string | number>();
    for (const drop of renderState.drops) {
      seenDrops.add(drop.id);
      const id = P0_DROP_ASSETS[drop.type];
      const sprite = this.dynamicSprite(this.dropSprites, drop.id, id);
      if (!this.setAssetSprite(sprite, id, drop.x, drop.y, 44, 44)) this.drawDrop(drop);
    }
    this.pruneDynamicSprites(this.dropSprites, seenDrops);
    this.drawHudBars(snapshot);
    if (this.visualTime - this.lastHudUpdateTime >= 0.1) {
      this.lastHudUpdateTime = this.visualTime;
      this.updateHud(snapshot);
    }
    if (this.shakeTime <= 0) this.graphicsNode.setPosition(0, 0, 0);
    this.lastRenderMs = Date.now() - renderStart;
    this.renderSamples.push(this.lastRenderMs);
    if (this.renderSamples.length > 120) this.renderSamples.shift();
    if (!this.performanceMode && this.renderSamples.length >= 120) {
      let total = 0;
      for (const sample of this.renderSamples) total += sample;
      if (total / this.renderSamples.length > 20) this.performanceMode = true;
    }
  }

  getPerformanceStats(): { lastRenderMs: number; avgRenderMs: number; maxRenderMs: number; performanceMode: boolean; brickSprites: number; activeParticles: number; trailSegments: number } {
    let total = 0;
    let max = 0;
    for (const sample of this.renderSamples) { total += sample; if (sample > max) max = sample; }
    let activeParticles = 0;
    for (const particle of this.particles) if (particle.active) activeParticles++;
    let trailSegments = 0;
    for (const points of this.trails.values()) trailSegments += points.length;
    return {
      lastRenderMs: this.lastRenderMs,
      avgRenderMs: this.renderSamples.length ? total / this.renderSamples.length : 0,
      maxRenderMs: max,
      performanceMode: this.performanceMode,
      brickSprites: this.brickSprites.size,
      activeParticles,
      trailSegments,
    };
  }

  private drawV05Brick(brick: GrayboxRenderBrick, snapshot: SimulationSnapshot): void {
    const group = BRICK_GROUPS[brick.type];
    const sprite = this.dynamicAnimationSprite(this.brickSprites, brick.id, group);
    let frame = 0;
    if (brick.type === "heavy") frame = brick.hp < brick.maxHp ? (brick.hp <= 1 ? 2 : 1) : 0;
    else if (brick.type === "eye") frame = Math.floor((this.visualTime * 1000 + animationPhase(brick.id, V05_FRAME_MS.A07)) / V05_FRAME_MS.A07) % 4;
    else if (brick.type === "rebound") frame = Math.floor((this.visualTime * 1000 + animationPhase(brick.id, V05_FRAME_MS.A08)) / V05_FRAME_MS.A08) % 3;
    else if (brick.type === "shield") frame = brick.hp < brick.maxHp ? 3 + Math.min(2, brick.maxHp - brick.hp) : Math.floor((this.visualTime * 1000 + animationPhase(brick.id, V05_FRAME_MS.A10)) / V05_FRAME_MS.A10) % 3;
    const flash = this.brickFlashes.get(brick.id) ?? 0;
    if (this.setAnimationSprite(sprite, group, frame, brick.x, brick.y, brick.width, brick.height, this.brickRevealAlpha(snapshot))) {
      if (sprite && flash > 0) this.setSpriteTint(sprite, new Color(255, 245, 205, Math.round(255 * this.brickRevealAlpha(snapshot))));
      return;
    }
    this.drawBrick(brick, this.brickRevealAlpha(snapshot));
  }

  private drawV05Core(core: GrayboxRenderBrick | null, snapshot: { coreHp?: number; coreMaxHp?: number; coreDefeated?: boolean }): void {
    if (!core) { if (this.coreSprite) this.coreSprite.node.active = false; return; }
    if (!this.coreSprite && this.assets.getAnimationFrames("A09").length > 0) this.coreSprite = this.makeAssetSprite("v05.A09.0", this.graphicsNode, 0, 0, 1, 1);
    if (this.coreSprite) this.coreSprite.node.active = true;
    const ratio = snapshot.coreMaxHp ? clamp01((snapshot.coreHp ?? 0) / snapshot.coreMaxHp) : clamp01(core.hp / Math.max(1, core.maxHp));
    let frame = Math.floor(this.visualTime * 1000 / V05_FRAME_MS.A09) % 4;
    if (snapshot.coreDefeated) frame = this.finisherMs > 0 ? 10 + (Math.floor(this.finisherMs / 70) % 2) : 11;
    else if (ratio <= 0.25) frame = 8 + (Math.floor(this.visualTime * 1000 / V05_FRAME_MS.A09) % 2);
    else if (ratio <= 0.5) frame = 5 + (Math.floor(this.visualTime * 1000 / V05_FRAME_MS.A09) % 3);
    if (!this.setAnimationSprite(this.coreSprite, "A09", frame, core.x, core.y, core.width, core.height)) this.drawBrick(core, 1);
  }

  private drawWareBlueprint(orderId: string | null): void {
    const index = ["manual-light-hook", "light-rack", "shade-holder", "plowshare", "small-bronze-bell"].indexOf(orderId ?? "");
    if (index < 0) { if (this.wareBlueprintSprite) this.wareBlueprintSprite.node.active = false; return; }
    if (!this.wareBlueprintSprite && this.assets.getAnimationFrames("A11").length > 0) this.wareBlueprintSprite = this.makeAssetSprite("v05.A11.0", this.graphicsNode, 0, 0, 1, 1);
    if (this.wareBlueprintSprite) this.wareBlueprintSprite.node.active = true;
    this.setAnimationSprite(this.wareBlueprintSprite, "A11", index, 0, 330, 150, 150, 0.1);
  }

  private dynamicAnimationSprite<K extends string | number>(map: Map<K, Sprite>, key: K, group: string): Sprite | null {
    if (this.assets.getAnimationFrames(group).length === 0) return null;
    const existing = map.get(key);
    if (existing) return existing;
    const sprite = this.makeAssetSprite("v05." + group + ".0", this.graphicsNode, 0, 0, 1, 1);
    map.set(key, sprite);
    return sprite;
  }

  private dynamicSprite<K extends string | number>(map: Map<K, Sprite>, key: K, id: string): Sprite | null {
    if (!this.assets.getSprite(id)) return null;
    const existing = map.get(key);
    if (existing) return existing;
    const sprite = this.makeAssetSprite(id, this.graphicsNode, 0, 0, 1, 1);
    map.set(key, sprite);
    return sprite;
  }

  private pruneDynamicSprites<K extends string | number>(map: Map<K, Sprite>, seen: Set<K>): void {
    for (const [key, sprite] of map) {
      if (seen.has(key)) continue;
      sprite.node.removeFromParent();
      map.delete(key);
    }
  }

  private brickRevealAlpha(snapshot: SimulationSnapshot): number {
    const delay = snapshot.revealDelayMs;
    if (typeof delay !== "number" || !Number.isFinite(delay) || delay <= 0) return 1;
    return Math.max(0.12, clamp01(1 - delay / 1500));
  }

  private drawBrick(brick: GrayboxRenderBrick, revealAlpha: number): void {
    const g = this.graphics;
    const source = BRICK_COLORS[brick.type];
    const palette = revealAlpha < 1 ? { top: withAlpha(source.top, revealAlpha), body: withAlpha(source.body, revealAlpha), edge: withAlpha(source.edge, revealAlpha) } : source;
    const x = brick.x - brick.width / 2;
    const y = brick.y - brick.height / 2;
    const bevel = Math.min(7, brick.height * 0.24);
    g.fillColor = palette.edge;
    g.roundRect(x, y, brick.width, brick.height, 7); g.fill();
    g.fillColor = palette.body;
    g.roundRect(x + 1.5, y + 1.5, brick.width - 3, brick.height - 3, 6); g.fill();
    g.fillColor = palette.top;
    g.roundRect(x + 3, y + brick.height - bevel, brick.width - 6, bevel - 2, 4); g.fill();
    g.strokeColor = withAlpha(palette.edge, 0.7);
    g.lineWidth = 1;
    g.moveTo(x + 7, y + brick.height - bevel - 1); g.lineTo(x + brick.width - 7, y + brick.height - bevel - 1); g.stroke();
    // Material layers: recessed mortar, cast seam and struck edge remain readable without assets.
    g.strokeColor = withAlpha(COLOR_HOT, 0.22 * revealAlpha); g.lineWidth = 1;
    g.moveTo(x + 8, y + 8); g.lineTo(x + brick.width - 8, y + 8); g.stroke();
    for (const studX of [x + 12, x + brick.width - 12]) {
      g.fillColor = withAlpha(palette.edge, 0.55 * revealAlpha); g.circle(studX, y + brick.height / 2, 2.1); g.fill();
    }
    if (revealAlpha < 1) {
      g.strokeColor = withAlpha(COLOR_BLUE, 0.8); g.lineWidth = 2;
      g.roundRect(x - 2, y - 2, brick.width + 4, brick.height + 4, 9); g.stroke();
    }
    const flash = this.brickFlashes.get(brick.id) ?? 0;
    if (flash > 0) {
      g.fillColor = new Color(255, 255, 246, Math.round((this.reducedEffects ? 120 : 235) * flash / 0.11 * revealAlpha));
      g.roundRect(x + 2, y + 2, brick.width - 4, brick.height - 4, 5); g.fill();
    }
    if (brick.hp < brick.maxHp) this.drawCracks(brick, x, y);
    if (brick.type === "eye") {
      g.fillColor = withAlpha(COLOR_HOT, revealAlpha); g.circle(brick.x, brick.y, 5); g.fill();
      g.fillColor = palette.edge; g.circle(brick.x, brick.y, 2.3); g.fill();
    } else if (brick.type === "shield") {
      g.strokeColor = withAlpha(COLOR_HOT, 0.85); g.lineWidth = 2;
      g.circle(brick.x, brick.y, Math.min(brick.width, brick.height) * 0.23); g.stroke();
    } else if (brick.type === "core") {
      g.strokeColor = COLOR_HOT; g.lineWidth = 2.5; g.circle(brick.x, brick.y, 8); g.stroke();
    }
  }

  private drawCracks(brick: GrayboxRenderBrick, x: number, y: number): void {
    const g = this.graphics;
    const damage = clamp01(1 - brick.hp / Math.max(1, brick.maxHp));
    const cx = brick.x + brick.width * 0.08;
    const cy = brick.y - brick.height * 0.04;
    g.strokeColor = withAlpha(BRICK_COLORS[brick.type].edge, 0.9);
    g.lineWidth = 1.6;
    g.moveTo(cx, cy + brick.height * 0.28); g.lineTo(cx - 5, cy + 2); g.lineTo(cx + 3, cy - 5); g.lineTo(cx - 3, cy - brick.height * 0.3); g.stroke();
    if (damage > 0.25) {
      g.moveTo(cx - 5, cy + 2); g.lineTo(cx - brick.width * 0.2, cy - 2); g.stroke();
      g.moveTo(cx + 3, cy - 5); g.lineTo(cx + brick.width * 0.18, cy - 9); g.stroke();
    }
  }

  private drawPaddle(state: GrayboxRenderState, shieldCharges: number, skinId?: string): void {
    const skinned = Boolean(skinId && skinId !== "default");
    const skinIndex = skinId === "undying-heart" ? 2 : skinId === "liquid-gold" ? 1 : 0;
    const group = skinned ? "A03" : "A02";
    if (!this.paddleSprite && this.assets.getAnimationFrames(group).length > 0) this.paddleSprite = this.makeAssetSprite("v05." + group + ".0", this.graphicsNode, 0, 0, 1, 1);
    const displayWidth = state.paddleWidth * 256 / V05_PADDLE_COLLISION_RECT[2];
    const displayHeight = displayWidth * 128 / 256;
    const brassCenterFromBottom = 1 - (V05_PADDLE_COLLISION_RECT[1] + V05_PADDLE_COLLISION_RECT[3] / 2) / 128;
    const displayY = state.paddleY - (brassCenterFromBottom - 0.5) * displayHeight;
    let frame = skinIndex > 0 ? skinIndex : Math.floor(this.visualTime * 1000 / V05_FRAME_MS.A02) % 2;
    if (!skinned && Math.abs(state.paddleX - this.lastPaddleX) > 0.5) frame = state.paddleX < this.lastPaddleX ? 2 : 3;
    if (!skinned && this.paddleFlash > 0) frame = 4;
    else if (!skinned && shieldCharges > 0) frame = 5;
    else if (!skinned && this.overdriveActive) frame = 6;
    this.lastPaddleX = state.paddleX;
    if (this.setAnimationSprite(this.paddleSprite, group, frame, state.paddleX, displayY, displayWidth, displayHeight)) return;
    const g = this.graphics;
    const x = state.paddleX - state.paddleWidth / 2;
    const y = state.paddleY - 12;
    if (this.overdriveActive) {
      g.fillColor = new Color(255, 178, 63, 65); g.roundRect(x - 8, y - 8, state.paddleWidth + 16, 40, 18); g.fill();
    }
    g.fillColor = new Color(117, 77, 45); g.roundRect(x, y, state.paddleWidth, 24, 10); g.fill();
    g.fillColor = this.paddleFlash > 0 ? COLOR_HOT : new Color(231, 183, 112); g.roundRect(x + 2, y + 3, state.paddleWidth - 4, 16, 8); g.fill();
    g.fillColor = new Color(255, 239, 196); g.roundRect(x + 8, y + 14, state.paddleWidth - 16, 4, 2); g.fill();
    for (const capX of [x + 7, x + state.paddleWidth - 7]) {
      g.fillColor = this.overdriveActive ? COLOR_HOT : COLOR_ACCENT; g.circle(capX, state.paddleY, 5); g.fill();
    }
    // Forged iron shoe, brass rim and center pin distinguish the tool from the balls.
    g.fillColor = new Color(66, 68, 65); g.roundRect(x - 3, y - 4, state.paddleWidth + 6, 31, 11); g.fill();
    g.strokeColor = this.overdriveActive ? COLOR_HOT : new Color(193, 148, 79); g.lineWidth = 2;
    g.roundRect(x - 3, y - 4, state.paddleWidth + 6, 31, 11); g.stroke();
    g.strokeColor = this.overdriveActive ? COLOR_HOT : COLOR_MUTED; g.lineWidth = 2;
    g.circle(state.paddleX, state.paddleY, 6); g.stroke();
    g.moveTo(state.paddleX - 10, state.paddleY); g.lineTo(state.paddleX - 4, state.paddleY);
    g.moveTo(state.paddleX + 4, state.paddleY); g.lineTo(state.paddleX + 10, state.paddleY); g.stroke();
    if (shieldCharges > 0) {
      g.strokeColor = withAlpha(COLOR_VIOLET, 0.85); g.lineWidth = 3;
      g.arc(state.paddleX, state.paddleY, state.paddleWidth * 0.55, 0.15, Math.PI - 0.15, false); g.stroke();
    }
  }

  private drawBall(x: number, y: number, radius: number, hot: boolean): void {
    const g = this.graphics;
    g.fillColor = hot ? new Color(255, 174, 48, 70) : new Color(245, 170, 62, 48);
    g.circle(x, y, radius + 9); g.fill();
    g.fillColor = hot ? new Color(255, 239, 183, 125) : new Color(255, 209, 125, 110);
    g.circle(x, y, radius + 4); g.fill();
    g.fillColor = hot ? new Color(255, 255, 246) : new Color(255, 230, 167);
    g.circle(x, y, radius); g.fill();
    g.fillColor = new Color(255, 255, 255, 235); g.circle(x - radius * 0.28, y + radius * 0.32, radius * 0.3); g.fill();
  }

  private drawDrop(drop: GrayboxRenderDrop): void {
    const g = this.graphics;
    const style = DROP_STYLE[drop.type];
    g.fillColor = withAlpha(style.color, 0.16); g.circle(drop.x, drop.y, 19); g.fill();
    g.fillColor = new Color(255, 252, 242); g.circle(drop.x, drop.y, 13); g.fill();
    g.strokeColor = style.color; g.lineWidth = 2.5; g.circle(drop.x, drop.y, 13); g.stroke();
    g.strokeColor = style.color; g.lineWidth = 2.2;
    if (drop.type === "multi") {
      g.moveTo(drop.x - 5, drop.y - 4); g.lineTo(drop.x - 5, drop.y + 4);
      g.moveTo(drop.x, drop.y - 4); g.lineTo(drop.x, drop.y + 4);
      g.moveTo(drop.x + 5, drop.y - 4); g.lineTo(drop.x + 5, drop.y + 4); g.stroke();
    } else if (drop.type === "slow") {
      g.circle(drop.x, drop.y, 5.5); g.stroke();
      g.moveTo(drop.x, drop.y); g.lineTo(drop.x, drop.y + 3.5); g.moveTo(drop.x, drop.y); g.lineTo(drop.x + 3, drop.y); g.stroke();
    } else if (drop.type === "shield") {
      g.moveTo(drop.x, drop.y + 6); g.lineTo(drop.x + 5, drop.y + 3); g.lineTo(drop.x + 4, drop.y - 3); g.lineTo(drop.x, drop.y - 6);
      g.lineTo(drop.x - 4, drop.y - 3); g.lineTo(drop.x - 5, drop.y + 3); g.close(); g.stroke();
    } else {
      g.moveTo(drop.x - 6, drop.y); g.lineTo(drop.x + 6, drop.y);
      g.moveTo(drop.x - 6, drop.y); g.lineTo(drop.x - 2, drop.y + 4); g.moveTo(drop.x - 6, drop.y); g.lineTo(drop.x - 2, drop.y - 4);
      g.moveTo(drop.x + 6, drop.y); g.lineTo(drop.x + 2, drop.y + 4); g.moveTo(drop.x + 6, drop.y); g.lineTo(drop.x + 2, drop.y - 4); g.stroke();
    }
  }

  private updateTrails(balls: GrayboxRenderBall[]): void {
    const seen = new Set<string | number>();
    for (const ball of balls) {
      seen.add(ball.id);
      const points = this.trails.get(ball.id) ?? [];
      const last = points[points.length - 1];
      if (!last || Math.hypot(last.x - ball.x, last.y - ball.y) >= 5) {
        points.push({ x: ball.x, y: ball.y });
        while (points.length > MAX_TRAIL_SEGMENTS) points.shift();
      }
      this.trails.set(ball.id, points);
    }
    for (const id of Array.from(this.trails.keys())) if (!seen.has(id)) this.trails.delete(id);
  }

  private drawTrails(): void {
    const g = this.graphics;
    for (const points of this.trails.values()) {
      const start = this.reducedEffects || this.performanceMode ? Math.max(1, points.length - 3) : 1;
      for (let i = start; i < points.length; i++) {
        const alpha = Math.round((i / points.length) * (this.overdriveActive ? 155 : 90));
        g.strokeColor = this.overdriveActive ? new Color(255, 250, 224, alpha) : new Color(245, 158, 54, alpha);
        g.lineWidth = 2 + (i / points.length) * 7;
        g.moveTo(points[i - 1].x, points[i - 1].y); g.lineTo(points[i].x, points[i].y); g.stroke();
      }
    }
  }

  private drawParticles(): void {
    const g = this.graphics;
    for (const particle of this.particles) {
      if (!particle.active) continue;
      const alpha = Math.round(255 * clamp01(particle.life / particle.maxLife));
      g.fillColor = withAlpha(particle.color, alpha / 255);
      if (particle.shard) {
        const angle = particle.rotation * Math.PI / 180;
        const cos = Math.cos(angle); const sin = Math.sin(angle);
        const halfW = particle.size;
        const halfH = particle.size * 0.6;
        g.moveTo(particle.x - halfW * cos + halfH * sin, particle.y - halfW * sin - halfH * cos);
        g.lineTo(particle.x + halfW * cos + halfH * sin, particle.y + halfW * sin - halfH * cos);
        g.lineTo(particle.x + halfW * cos - halfH * sin, particle.y + halfW * sin + halfH * cos);
        g.lineTo(particle.x - halfW * cos - halfH * sin, particle.y - halfW * sin + halfH * cos);
        g.close(); g.fill();
      } else {
        g.circle(particle.x, particle.y, particle.size * clamp01(particle.life / particle.maxLife)); g.fill();
      }
    }
  }

  private drawHudBars(snapshot: SimulationSnapshot): void {
    const g = this.graphics;
    const heat = clamp01((Number.isFinite(snapshot.heat) ? snapshot.heat : 0) / 100);
    g.fillColor = new Color(232, 211, 178); g.roundRect(-180, 462, 360, 9, 5); g.fill();
    if (heat > 0) {
      g.fillColor = this.overdriveActive ? COLOR_RED : COLOR_HEAT; g.roundRect(-180, 462, Math.max(12, 360 * heat), 9, 5); g.fill();
      g.fillColor = withAlpha(COLOR_HOT, 0.75); g.roundRect(-176, 465, Math.max(6, 352 * heat), 3, 2); g.fill();
    }
    const v = snapshot as SimulationSnapshot & { coreHp?: number; coreMaxHp?: number };
    const progress = v.coreMaxHp ? clamp01(1 - (v.coreHp ?? 0) / v.coreMaxHp) : clamp01(snapshot.progress);
    if (this.progressSprite) {
      const width = Math.max(0, 360 * progress);
      this.setAssetSprite(this.progressSprite, "v05.ui.coreProgress", -180 + width / 2, 425, width, 8);
      this.progressSprite.node.active = width > 0;
    }
    g.fillColor = new Color(232, 211, 178); g.roundRect(-180, 425, 360, 8, 4); g.fill();
    if (progress > 0) {
      g.fillColor = COLOR_TEAL; g.roundRect(-180, 425, Math.max(9, 360 * progress), 8, 4); g.fill();
    }

  }

  private ensureHud(snapshot: SimulationSnapshot): void {
    if (this.hudLabels.length >= 9) return;
    this.makePanel(this.uiRoot, 0, 495, 660, 150);
    this.makePanel(this.uiRoot, 0, -505, 660, 150);
    this.progressSprite = this.makeAssetSprite("v05.ui.coreProgress", this.graphicsNode, 0, 425, 1, 8);
    this.hudLabels = [
      this.makeLabel("", 0, 545, 26, COLOR_ACCENT),
      this.makeLabel("", 0, 510, 22, COLOR_TEXT),
      this.hudHeatLabel = this.makeLabel("", 0, 478, 20, COLOR_HEAT),
      this.makeLabel("", 0, 448, 18, COLOR_MUTED),
      this.makeLabel("", 0, -455, 22, COLOR_TEXT),
      this.makeLabel(MVP_TEXT["sys.round.legend"], 0, -490, 16, COLOR_MUTED),
      this.makeLabel("", 0, -520, 17, COLOR_MUTED),
      this.hudBuffLabel = this.makeLabel("", 0, -548, 18, COLOR_MUTED, 650, 30),
      this.makeLabel("", 0, -570, 16, COLOR_MUTED, 650, 28),
    ];
    this.updateHud(snapshot);
    this.lastHudUpdateTime = this.visualTime;
  }

  private setHudText(index: number, text: string): void {
    if (this.hudTextCache[index] === text) return;
    this.hudTextCache[index] = text;
    if (this.hudLabels[index]) this.hudLabels[index].string = text;
  }

  private updateHud(snapshot: SimulationSnapshot): void {
    if (this.hudLabels.length < 9) return;
    const maxHp = this.bossMaxHp(snapshot);
    this.setHudText(0, formatText(MVP_TEXT["line.in.goal.01"], { ware: snapshot.orderName ?? "" }));
    const v = snapshot as SimulationSnapshot & { coreHp?: number; coreMaxHp?: number; shieldsRemaining?: number; skinId?: string };
    this.setHudText(1, (v.coreMaxHp
      ? formatText(MVP_TEXT["sys.round.core"], { hp: v.coreHp ?? 0, max: v.coreMaxHp })
      : MVP_TEXT["line.in.hud.fire"] + " " + "●".repeat(Math.max(0, snapshot.fireLeft)) + "○".repeat(Math.max(0, 3 - snapshot.fireLeft)))
      + " · " + formatText(MVP_TEXT["sys.round.bricks"], { remaining: snapshot.bricksRemaining }));
    this.setHudText(2, snapshot.overdriveActive
      ? formatText(MVP_TEXT["sys.hud.overdrive"], { seconds: Math.max(0, Math.ceil(snapshot.overdriveRemainingMs / 1000)) })
      : formatText(MVP_TEXT["sys.hud.heat"], { heat: Math.round(clamp01((Number.isFinite(snapshot.heat) ? snapshot.heat : 0) / 100) * 100) }));
    this.setHudText(3, formatText(MVP_TEXT["sys.round.time"], { seconds: Math.floor(snapshot.elapsedMs / 1000) }) + ((v.shieldsRemaining ?? 0) > 0 ? " · " + formatText(MVP_TEXT["sys.round.shields"], { remaining: v.shieldsRemaining }) : ""));
    this.setHudText(4, formatText(MVP_TEXT["sys.round.hud"], { n: this.hudRoundNumber, score: snapshot.score, combo: snapshot.combo }));
    this.setHudText(6, v.skinId ? formatText(MVP_TEXT["sys.round.skin"], { skin: skinName(v.skinId) }) : "");
    const buffs: string[] = [];
    if (snapshot.activeBuffs.slowRemainingMs > 0) buffs.push(formatText(MVP_TEXT["sys.buff.slow"], { seconds: Math.ceil(snapshot.activeBuffs.slowRemainingMs / 1000) }));
    if (snapshot.activeBuffs.wideRemainingMs > 0) buffs.push(formatText(MVP_TEXT["sys.buff.wide"], { seconds: Math.ceil(snapshot.activeBuffs.wideRemainingMs / 1000) }));
    if (snapshot.activeBuffs.shieldRemainingMs > 0 || snapshot.activeBuffs.shieldCharges > 0) buffs.push(formatText(MVP_TEXT["sys.buff.shield"], { seconds: Math.ceil(snapshot.activeBuffs.shieldRemainingMs / 1000), charges: snapshot.activeBuffs.shieldCharges }));
    this.setHudText(7, buffs.join(" · "));
    const revealDelay = snapshot.revealDelayMs;
    this.setHudText(8, revealDelay > 0
      ? formatText(MVP_TEXT["sys.round.reveal"], { seconds: Math.max(1, Math.ceil(revealDelay / 1000)) })
      : snapshot.softTimeoutReached ? MVP_TEXT["sys.round.softTimeout"] : MVP_TEXT["sys.round.launch"]);
  }

  private bossPhase(snapshot: SimulationSnapshot): number { return snapshot.bossPhase ?? 0; }
  private bossHp(snapshot: SimulationSnapshot): number { return snapshot.bossHp ?? 0; }
  private bossMaxHp(snapshot: SimulationSnapshot): number { return snapshot.bossMaxHp ?? 0; }

  private beginScreen(backgroundId = "v05.bg.shop"): void {
    this.clearUI();
    this.mode = "screen";
    this.currentBackgroundId = backgroundId;
    this.makePanel(this.uiRoot, 0, 0, 680, 1200);
    this.drawBackground();
  }

  private clearUI(): void {
    this.uiRoot.removeAllChildren();
    this.resetFeedback();
    this.hudLabels = [];
    this.hudTextCache = [];
    this.renderSamples = [];
    this.frameSamples = [];
    this.lastRenderMs = 0;
    this.hudHeatLabel = null;
    this.hudBuffLabel = null;
    this.bossIntroLabels = [];
    this.choiceCountdown = null;
    this.activePointerId = null;
    this.resetPressedButtons();
    this.buttons.clear();
    this.clearDynamicSprites();
  }

  private clearDynamicSprites(): void {
    for (const sprite of this.brickSprites.values()) sprite.node.removeFromParent();
    for (const sprite of this.ballSprites.values()) sprite.node.removeFromParent();
    for (const sprite of this.dropSprites.values()) sprite.node.removeFromParent();
    this.brickSprites.clear();
    this.ballSprites.clear();
    this.dropSprites.clear();
    if (this.paddleSprite) this.paddleSprite.node.removeFromParent();
    if (this.progressSprite) this.progressSprite.node.removeFromParent();
    this.paddleSprite = null;
    this.progressSprite = null;
    this.coreSprite = null;
    this.wareBlueprintSprite = null;
    this.finisherTriggered = false;
  }

  private drawBackground(): void {
    const g = this.graphics;
    g.clear();
    const background = this.assets.getSprite(this.currentBackgroundId);
    if (this.backgroundSprite.spriteFrame !== background) this.backgroundSprite.spriteFrame = background;
    const backgroundActive = Boolean(background);
    if (this.backgroundSprite.node.active !== backgroundActive) this.backgroundSprite.node.active = backgroundActive;
    const bossFrame = this.assets.getSprite("boss_bell");
    if (this.bossBackdropSprite.spriteFrame !== bossFrame) this.bossBackdropSprite.spriteFrame = bossFrame;
    const bossActive = backgroundActive && this.currentBackgroundId === "v05.bg.battle";
    if (this.bossBackdropSprite.node.active !== bossActive) this.bossBackdropSprite.node.active = bossActive;
    if (background) {
      g.fillColor = new Color(255, 251, 241, 58);
      g.fillRect(-360, -640, 720, 1280);
      return;
    }
    g.fillColor = COLOR_BG;
    g.fillRect(-360, -640, 720, 1280);
    g.fillColor = COLOR_TOP;
    g.roundRect(-326, 445, 652, 150, 28); g.fill();
    g.fillColor = COLOR_BOTTOM;
    g.roundRect(-326, -625, 652, 110, 26); g.fill();
    g.strokeColor = new Color(225, 198, 158);
    g.lineWidth = 1.5;
    g.roundRect(-330, -590, 660, 1140, 24); g.stroke();
    g.strokeColor = new Color(236, 216, 184);
    g.lineWidth = 1;
    for (let i = 0; i < 7; i++) {
      const y = 420 - i * 150;
      g.moveTo(-330, y); g.lineTo(330, y); g.stroke();
    }
    // Furnace mouth: nested soot/copper arches and code-drawn flames give the playfield a world.
    g.fillColor = new Color(88, 55, 36, 28); g.roundRect(-284, -626, 568, 178, 62); g.fill();
    g.strokeColor = new Color(138, 85, 46, 95); g.lineWidth = 10;
    g.arc(0, -548, 238, 0, Math.PI, false); g.stroke();
    g.strokeColor = new Color(224, 139, 57, 90); g.lineWidth = 4;
    g.arc(0, -548, 215, 0, Math.PI, false); g.stroke();
    for (let i = 0; i < 5; i++) {
      const x = -144 + i * 72;
      const sway = Math.sin(this.visualTime * 2.1 + i * 1.7) * 7;
      const height = 32 + (i % 3) * 12;
      g.fillColor = new Color(235, 111 + i * 7, 39, 55);
      g.moveTo(x - 19, -604); g.lineTo(x - 8 + sway, -604 + height); g.lineTo(x + sway, -596 + height * 0.55);
      g.lineTo(x + 10 + sway, -604 + height); g.lineTo(x + 20, -604); g.close(); g.fill();
      g.fillColor = new Color(255, 213, 107, 110);
      g.moveTo(x - 7, -604); g.lineTo(x + sway, -590); g.lineTo(x + 8, -604); g.close(); g.fill();
    }
    // Header seal and corner rivets frame the paper menu without external art.
    g.strokeColor = new Color(180, 77, 43, 110); g.lineWidth = 2;
    g.roundRect(-60, 610, 120, 28, 6); g.stroke();
    for (const x of [-338, 338]) for (const y of [-586, 590]) {
      g.fillColor = new Color(151, 100, 58, 130); g.circle(x, y, 5); g.fill();
      g.fillColor = new Color(255, 231, 174, 180); g.circle(x - 1, y + 1, 1.8); g.fill();
    }
    const embers = [[-302, 410], [288, 390], [-270, -330], [305, -180], [-315, -80], [270, 80]];
    for (const [x, y] of embers) {
      g.fillColor = new Color(233, 181, 104); g.circle(x, y, 3); g.fill();
    }
  }

  private resetFeedback(): void {
    for (const floater of this.floaters) floater.label.node.removeFromParent();
    this.floaters = [];
    for (const particle of this.particles) particle.active = false;
    this.trails.clear();
    this.brickFlashes.clear();
    this.paddleFlash = 0;
    this.overdriveActive = false;
    this.lastBossPhase = 0;
    this.shakeTime = 0;
    this.shakeDuration = 0;
    this.shakeStrength = 0;
    this.graphicsNode.setPosition(0, 0, 0);
  }

  private emitParticles(x: number, y: number, count: number, color: Color, shard: boolean, speed: number): void {
    count = Math.ceil(count * this.effectScale());
    let emitted = 0;
    for (const particle of this.particles) {
      if (particle.active) continue;
      const angle = Math.random() * Math.PI * 2;
      const velocity = speed * (0.35 + Math.random() * 0.65);
      particle.active = true;
      particle.x = x; particle.y = y;
      particle.vx = Math.cos(angle) * velocity;
      particle.vy = Math.sin(angle) * velocity + speed * 0.18;
      particle.maxLife = 0.35 + Math.random() * 0.4;
      particle.life = particle.maxLife;
      particle.size = shard ? 3 + Math.random() * 5 : 1.8 + Math.random() * 3.2;
      particle.rotation = Math.random() * 360;
      particle.spin = (Math.random() - 0.5) * 520;
      particle.color = color;
      particle.shard = shard;
      if (++emitted >= count) break;
    }
  }

  private spawnFloater(text: string, x: number, y: number, color: Color, fontSize: number): void {
    if (this.floaters.length >= MAX_FLOATERS) {
      const oldest = this.floaters.shift();
      oldest?.label.node.removeFromParent();
    }
    const label = this.makeLabel(text, clamp01((x + 290) / 580) * 580 - 290, y, fontSize, color, 580, fontSize + 16);
    this.floaters.push({ label, life: 0.9, maxLife: 0.9, drift: 58 });
  }

  private addShake(duration: number, strength: number): void {
    strength *= this.effectScale();
    if (duration >= this.shakeDuration) { this.shakeDuration = duration; this.shakeStrength = strength; }
    this.shakeTime = Math.max(this.shakeTime, duration);
  }

  private shakeOffsetX(): number {
    if (this.shakeTime <= 0 || this.shakeDuration <= 0) return 0;
    return Math.sin(this.shakeTime * 133) * this.shakeStrength * (this.shakeTime / this.shakeDuration);
  }

  private shakeOffsetY(): number {
    if (this.shakeTime <= 0 || this.shakeDuration <= 0) return 0;
    return Math.cos(this.shakeTime * 117) * this.shakeStrength * 0.65 * (this.shakeTime / this.shakeDuration);
  }

  private drawWareGlyph(orderId: string, x: number, y: number, size = 150): void {
    const sprite = this.makeAssetSprite(V05_ORDER_ASSETS[orderId] ?? P0_ORDER_ASSETS[orderId], this.uiRoot, x, y, size, size);
    if (sprite.spriteFrame) return;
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
    label.font = this.assets.getFont(fontSize >= 34 ? "font.title" : "font.body");
    return label;
  }

  private makeButton(text: string, x: number, y: number, width: number, height: number, onClick: () => void, accent = false, fontSize = 24, disabled = false, iconId?: string, backgroundId?: string): Node {
    height = Math.max(MIN_BUTTON_HEIGHT, height);
    const node = new Node("Button");
    node.parent = this.uiRoot;
    node.setPosition(new Vec3(x, y, 0));
    const ut = node.addComponent(UITransform);
    ut.contentSize = new Size(width, height);
    const g = node.addComponent(Graphics);
    const resolvedBackground = backgroundId ?? (accent ? "v05.ui.button.primary" : "v05.ui.button.secondary");
    const sprite = this.makeAssetSprite(resolvedBackground, node, 0, 0, width, height);
    const iconSize = Math.min(64, height - 24);
    if (iconId) this.makeAssetSprite(iconId, node, -width / 2 + 24 + iconSize / 2, 0, iconSize, iconSize);
    const labelNode = new Node("ButtonLabel");
    labelNode.parent = node;
    labelNode.addComponent(UITransform).contentSize = new Size(width - (iconId ? 112 : 24), height - 12);
    labelNode.setPosition(iconId ? 34 : 0, 0, 0);
    const label = labelNode.addComponent(Label);
    label.string = text;
    label.fontSize = fontSize;
    label.lineHeight = fontSize + 7;
    label.color = disabled ? COLOR_DISABLED_TEXT : COLOR_TEXT;
    label.horizontalAlign = Label.HorizontalAlign.CENTER;
    label.verticalAlign = Label.VerticalAlign.CENTER;
    label.overflow = Label.Overflow.SHRINK;
    label.font = this.assets.getFont(fontSize >= 34 ? "font.title" : "font.body");
    const button: PressableButton = { node, backgroundId: resolvedBackground, sprite, label, width, height, accent, disabled, pressed: false, pointerId: null };
    this.buttons.set(node, button);
    this.paintButton(button);
    if (!disabled) {
      node.on(Input.EventType.TOUCH_START, (event: any) => {
        if (button.pointerId !== null) return;
        button.pointerId = event?.pointerId ?? 0;
        this.setButtonPressed(button, true);
      }, this);
      node.on(Input.EventType.TOUCH_END, (event: any) => {
        if (button.pointerId !== (event?.pointerId ?? 0)) return;
        const clicked = button.pressed;
        button.pointerId = null;
        this.setButtonPressed(button, false);
        if (clicked) onClick();
      }, this);
      node.on(Input.EventType.TOUCH_CANCEL, (event: any) => {
        if (button.pointerId === (event?.pointerId ?? 0)) button.pointerId = null;
        this.setButtonPressed(button, false);
      }, this);
    }
    return node;
  }

  private paintButton(button: PressableButton): void {
    const g = button.node.getComponent(Graphics);
    if (!g) return;
    const { width, height, disabled, accent, pressed, sprite } = button;
    if (sprite) sprite.node.active = false;
    g.clear();
    g.fillColor = new Color(92, 57, 31, pressed ? 65 : 35);
    g.roundRect(-width / 2 + 3, -height / 2 - 5, width, height, 17); g.fill();
    g.fillColor = disabled ? COLOR_DISABLED : pressed ? accent ? new Color(145, 45, 35) : new Color(231, 205, 170) : accent ? COLOR_RED : COLOR_BUTTON;
    g.roundRect(-width / 2, -height / 2 + (pressed ? 3 : 0), width, height, 16); g.fill();
    g.strokeColor = disabled ? new Color(151, 127, 101) : pressed ? COLOR_ACCENT : accent ? COLOR_HOT : COLOR_BUTTON_STROKE;
    g.lineWidth = pressed ? 3 : 2;
    g.roundRect(-width / 2 + 1, -height / 2 + 1 + (pressed ? 3 : 0), width - 2, height - 2, 15); g.stroke();
    if (!disabled) {
      g.fillColor = new Color(255, 248, 221, pressed ? 35 : 75);
      g.roundRect(-width / 2 + 9, height / 2 - 10 + (pressed ? 3 : 0), width - 18, 4, 2); g.fill();
    }
    button.label.node.setPosition(button.label.node.position.x, pressed ? -2 : 0, 0);
  }

  private buttonStateId(id: string, pressed: boolean, disabled: boolean): string {
    if (id.startsWith("v05.ui.button.")) {
      if (disabled) return id + ".disabled";
      if (pressed) return id + ".pressed";
      return id;
    }
    return id;
  }

  private setButtonPressed(button: PressableButton, pressed: boolean): void {
    if (button.disabled || button.pressed === pressed) return;
    button.pressed = pressed;
    this.paintButton(button);
  }

  private resetPressedButtons(exceptPointerId?: number): void {
    for (const button of this.buttons.values()) {
      if (exceptPointerId !== undefined && button.pointerId === exceptPointerId) continue;
      button.pointerId = null;
      this.setButtonPressed(button, false);
    }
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
    this.resetPressedButtons(pointerId);
    if (this.mode === "round") this.onCommand({ type: "LAUNCH_BALL" });
  }

  private onTouchCancel(event: any): void {
    const pointerId = event.pointerId ?? 0;
    if (this.activePointerId === pointerId) this.activePointerId = null;
    this.resetPressedButtons(pointerId);
  }

  private toWorldX(event: any): number {
    const location = event.getLocation();
    const visible = view.getVisibleSize();
    const scale = Math.min(visible.width / 720, visible.height / 1280);
    const x = (location.x - visible.width / 2) / scale;
    return Number.isFinite(x) ? x : 0;
  }
}
