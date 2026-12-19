import { assetManager, Font, JsonAsset, Rect, Size, SpriteFrame, Texture2D, type Asset, type Constructor } from "cc";

interface AssetBundleLike {
  load<T extends Asset>(path: string, type: Constructor<T>, onProgress: (completed: number, total: number) => void, onComplete: (error: Error | null, data: T | null) => void): void;
}
import {
  P0_FONT_IDS,
  P0_RESOURCE_PATHS,
  V05_ANIMATION_FRAMES,
  V05_FALLBACK_SPRITES,
  V05_RESOURCE_PATHS,
  V05_SHEET_RECTS,
  type P0ResourceId,
} from "../data/asset-manifest";
import { resolveUiSliceInsets, type UiSliceInsets } from "./theme/components";
import { UI_NINEPATCH_IDS } from "../data/ui-ninepatch-manifest";
import { UI_USER_PILOT_IDS } from "../data/ui-user-pilot-manifest";
import { UI_USER_FULL_IDS } from "../data/ui-user-full-manifest";

function loadResource<T extends Asset>(bundle: AssetBundleLike, path: string, type: Constructor<T>): Promise<T | null> {
  return new Promise((resolve) => {
    try {
      bundle.load(path, type, () => {}, (error: Error | null, data: T | null) => {
        const asset = data as T | null;
        if (error || !asset) {
          console.warn("[FurnaceFire] asset unavailable: " + path + (error ? " (" + error.message + ")" : ""));
          resolve(null);
          return;
        }
        resolve(asset);
      });
    } catch (error) {
      console.warn("[FurnaceFire] asset load threw: " + path + " (" + (error instanceof Error ? error.message : String(error)) + ")");
      resolve(null);
    }
  });
}

const ANIMATION_FALLBACK: Readonly<Record<string, P0ResourceId>> = {
  A01: "ball_ember", A02: "paddle_old_tongs", A03: "paddle_old_tongs",
  A04: "brick_normal", A05: "brick_heavy", A06: "brick_rule", A07: "brick_eye",
  A08: "boss_shield", A09: "boss_core", A10: "boss_shield",
  B01: "particle_spark", B02: "particle_smoke", B03: "particle_spark", B04: "ball_ember",
  B05: "particle_spark", B06: "particle_spark", B07: "particle_spark",
};

/** First-screen critical assets (intro scenes 0-2 / home): backgrounds, title art, dialog panel, primary button and fonts. */
export const FIRST_SCREEN_ASSET_IDS: readonly string[] = [
  "v05.font.body",
  "v05.font.title",
  "v05.font.button",
  "v05.bg.shop",
  "v05.bg.storefront",
  "v05.bg.shopInterior",
  "v05.ui.title.ink",
  "v05.ui.user.homepage-v3.panel.dialog",
  "v05.ui.user.homepage-v3.button.primary",
  "v05.ui.user.homepage-v3.button.primary.pressed",
  "v05.ui.user.homepage-v3.button.primary.disabled",
];
const FIRST_SCREEN_ID_SET = new Set(FIRST_SCREEN_ASSET_IDS);
const FIRST_SCREEN_NINEPATCH_IDS = new Set([
  "v05.ui.user.homepage-v3.panel.dialog",
  "v05.ui.user.homepage-v3.button.primary",
  "v05.ui.user.homepage-v3.button.primary.pressed",
  "v05.ui.user.homepage-v3.button.primary.disabled",
]);

/** Fail-soft v0.5 + P0 cache. Missing assets never reject view initialization. */
export class AssetCatalog {
  private readonly sprites = new Map<string, SpriteFrame | null>();
  private readonly fonts = new Map<string, Font | null>();
  private readonly animationCache = new Map<string, SpriteFrame[]>();
  private readonly ninePatchInsets = new Map<string, UiSliceInsets>();
  private readonly failures = new Set<string>();
  private criticalPending: Promise<void> | null = null;
  private deferredPending: Promise<void> | null = null;
  private bundlePending: Promise<{ bundle: AssetBundleLike | null; prefix: string }> | null = null;

  constructor(private readonly loadBundle?: (name: string) => Promise<void>) {}

  async loadAll(): Promise<void> {
    await this.loadCritical();
    await this.loadDeferred();
  }

  /** Loads only the assets needed to draw the first interactive screen. */
  async loadCritical(): Promise<void> {
    if (!this.criticalPending) this.criticalPending = this.loadPhase("critical");
    return this.criticalPending;
  }

  /** Loads all remaining assets in the background after the first screen is visible. */
  async loadDeferred(): Promise<void> {
    await this.loadCritical();
    if (!this.deferredPending) this.deferredPending = this.loadPhase("deferred");
    return this.deferredPending;
  }

  private async ensureBundle(): Promise<{ bundle: AssetBundleLike | null; prefix: string }> {
    if (this.bundlePending) return this.bundlePending;
    this.bundlePending = this.loadBundleResources();
    return this.bundlePending;
  }

  private async loadBundleResources(): Promise<{ bundle: AssetBundleLike | null; prefix: string }> {
    let bundle: AssetBundleLike | null = null;
    let prefix = "";
    if (this.loadBundle) {
      try {
        await this.loadBundle("v05");
      } catch (error) {
        console.warn("[FurnaceFire] v05 subpackage load failed: " + (error instanceof Error ? error.message : String(error)));
      }
    }
    await new Promise<void>((resolve) => {
      try {
        assetManager.loadBundle("v05", (error, loaded) => {
          if (!error && loaded) bundle = loaded;
          resolve();
        });
      } catch {
        resolve();
      }
    });
    if (!bundle) {
      await new Promise<void>((resolve) => {
        try {
          assetManager.loadBundle("resources", (error, loaded) => {
            if (error) console.warn("[FurnaceFire] resources bundle load failed: " + error.message);
            bundle = loaded ?? null;
            prefix = "v0.5/";
            resolve();
          });
        } catch (error) {
          console.warn("[FurnaceFire] resources bundle load threw: " + (error instanceof Error ? error.message : String(error)));
          resolve();
        }
      });
    }
    return { bundle, prefix };
  }

  private async loadPhase(phase: "critical" | "deferred"): Promise<void> {
    const { bundle: activeBundle, prefix } = await this.ensureBundle();
    if (!activeBundle) return;
    const critical = phase === "critical";
    const jobs: Array<Promise<void>> = [];
    const fontIdsByPath = new Map<string, string[]>();
    for (const id of Object.keys(V05_RESOURCE_PATHS)) {
      if (/^v05\.[AB]\d+\.\d+$/.test(id)) continue;
      if (critical !== FIRST_SCREEN_ID_SET.has(id)) continue;
      const path = prefix + V05_RESOURCE_PATHS[id].replace(/^v0\.5\//, "");
      if (id === "v05.font.body" || id === "v05.font.title" || id === "v05.font.button") {
        // v05.font.title 与 v05.font.button 指向同一个字体文件：按路径合并加载，避免重复请求。
        const ids = fontIdsByPath.get(path) ?? [];
        ids.push(id);
        fontIdsByPath.set(path, ids);
        continue;
      }
      // 2026-12-19 启动加载优化：v05 图片资源自带 /texture 子资源（无 /spriteFrame），此前先请求裸路径 SpriteFrame 会对 174 个资源逐一失败并打印 warning 再回退 Texture2D；现在直接加载 /texture 构造 SpriteFrame，仅在其缺失时才回退裸路径。
      jobs.push(loadResource<Texture2D>(activeBundle, path + "/texture", Texture2D).then((texture) => texture ? this.storeSprite(id, this.toSpriteFrame(texture)) : loadResource<SpriteFrame>(activeBundle, path, SpriteFrame).then((frame) => this.storeSprite(id, frame))));
    }
    for (const [path, ids] of fontIdsByPath) {
      jobs.push(loadResource<Font>(activeBundle, path, Font).then((font) => { for (const id of ids) this.storeFont(id, font); }));
    }
    for (const id of [...UI_NINEPATCH_IDS, ...UI_USER_PILOT_IDS, ...UI_USER_FULL_IDS]) {
      const resourcePath = V05_RESOURCE_PATHS[id];
      if (!resourcePath) continue;
      if (critical !== FIRST_SCREEN_NINEPATCH_IDS.has(id)) continue;
      const path = prefix + resourcePath.replace(/^v0\.5\//, "") + ".nine-patch";
      jobs.push(loadResource<JsonAsset>(activeBundle, path, JsonAsset).then((asset) => this.storeNinePatch(id, asset)));
    }
    for (let index = 0; index < jobs.length; index += 24) await Promise.all(jobs.slice(index, index + 24));
    for (const [id, insets] of this.ninePatchInsets) {
      const frame = this.sprites.get(id);
      if (frame) this.applyInsets(frame, insets, true);
    }
    this.buildSheetFrames();
  }

  private buildSheetFrames(): void {
    for (const group of Object.keys(V05_SHEET_RECTS)) {
      const sheet = this.sprites.get("v05.sheet." + group);
      if (!sheet || !sheet.texture) continue;
      const rects = V05_SHEET_RECTS[group];
      rects.forEach((rect, index) => {
        const frame = new SpriteFrame();
        frame.texture = sheet.texture;
        frame.rect = new Rect(rect[0], rect[1], rect[2], rect[3]);
        frame.originalSize = new Size(rect[2], rect[3]);
        this.sprites.set("v05." + group + "." + index, frame);
      });
    }
  }

  private storeSprite(id: string, frame: SpriteFrame | null): void {
    if (frame) this.applyUiSliceInsets(id, frame);
    this.sprites.set(id, frame);
    if (!frame) this.failures.add(id);
  }

  private applyUiSliceInsets(id: string, frame: SpriteFrame): void {
    const insets = this.getUiSliceInsets(id);
    if (insets) this.applyInsets(frame, insets, false);
  }

  private applyInsets(frame: SpriteFrame, insets: UiSliceInsets, strict: boolean): void {
    const texture = frame.texture;
    if (!texture) return;
    const [left, top, right, bottom] = insets;
    if (strict && (left + right >= texture.width || top + bottom >= texture.height)) return;
    const maxX = Math.max(0, Math.floor(texture.width / 2) - 1);
    const maxY = Math.max(0, Math.floor(texture.height / 2) - 1);
    frame.insetLeft = Math.min(left, maxX);
    frame.insetTop = Math.min(top, maxY);
    frame.insetRight = Math.min(right, maxX);
    frame.insetBottom = Math.min(bottom, maxY);
  }

  private storeNinePatch(id: string, asset: JsonAsset | null): void {
    const value = asset?.json as unknown;
    if (!value || typeof value !== "object") return;
    const candidate = value as { insets?: unknown; width?: unknown; height?: unknown };
    const insets = candidate.insets;
    if (!Array.isArray(insets) || insets.length !== 4) return;
    if (!insets.every((entry) => typeof entry === "number" && Number.isInteger(entry) && entry >= 0 && entry % 2 === 0)) return;
    const frame = this.sprites.get(id);
    if (frame?.texture && (candidate.width !== frame.texture.width || candidate.height !== frame.texture.height)) return;
    this.ninePatchInsets.set(id, insets as unknown as UiSliceInsets);
  }

  getUiSliceInsets(id: string): UiSliceInsets | null {
    return this.ninePatchInsets.get(id) ?? resolveUiSliceInsets(id);
  }

  private storeFont(id: string, font: Font | null): void {
    this.fonts.set(id, font);
    if (!font) this.failures.add(id);
  }

  private toSpriteFrame(asset: SpriteFrame | Texture2D | null): SpriteFrame | null {
    if (!asset) return null;
    if (asset instanceof SpriteFrame) return asset;
    if (asset instanceof Texture2D) {
      const frame = new SpriteFrame();
      frame.texture = asset;
      return frame;
    }
    return null;
  }

  getSprite(id: string | null | undefined, visited: Set<string> = new Set()): SpriteFrame | null {
    if (!id || visited.has(id)) return null;
    visited.add(id);
    if (this.sprites.has(id)) {
      const frame = this.sprites.get(id) ?? null;
      if (frame) return frame;
    }
    const baseId = id.replace(/\.(pressed|disabled|medium)$/, "");
    if (baseId !== id) {
      const base = this.sprites.get(baseId) ?? null;
      if (base) return base;
    }
    const fallback = V05_FALLBACK_SPRITES[id] ?? V05_FALLBACK_SPRITES[baseId];
    return fallback ? this.getSprite(fallback, visited) : null;
  }

  getAnimationFrames(group: string | null | undefined): SpriteFrame[] {
    if (!group) return [];
    const cached = this.animationCache.get(group);
    if (cached) return cached;
    const ids = V05_ANIMATION_FRAMES[group];
    let frames: SpriteFrame[] = [];
    if (ids) {
      for (const id of ids) {
        const frame = this.sprites.get(id) ?? null;
        if (frame) frames.push(frame);
      }
      if (frames.length !== ids.length) frames = [];
    }
    if (frames.length === 0) {
      const fallback = ANIMATION_FALLBACK[group];
      const frame = fallback ? this.sprites.get(fallback) ?? null : null;
      frames = frame ? [frame] : [];
    }
    this.animationCache.set(group, frames);
    return frames;
  }

  getFont(id: string | null | undefined): Font | null {
    if (!id) return null;
    if (id === "font.body" || id === "font.title" || id === "font.button") {
      const v05 = this.fonts.get("v05." + id);
      if (v05) return v05;
    }
    return this.fonts.get(id) ?? null;
  }

  getFailureCount(): number { return this.failures.size; }
  getFailureIds(): string[] { return Array.from(this.failures); }
}
