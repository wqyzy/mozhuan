import { assetManager, Font, Rect, Size, SpriteFrame, Texture2D, type Asset, type Constructor } from "cc";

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

/** Fail-soft v0.5 + P0 cache. Missing assets never reject view initialization. */
export class AssetCatalog {
  private readonly sprites = new Map<string, SpriteFrame | null>();
  private readonly fonts = new Map<string, Font | null>();
  private readonly animationCache = new Map<string, SpriteFrame[]>();
  private readonly failures = new Set<string>();
  private pending: Promise<void> | null = null;

  constructor(private readonly loadBundle?: (name: string) => Promise<void>) {}

  async loadAll(): Promise<void> {
    if (this.pending) return this.pending;
    this.pending = this.loadResources();
    return this.pending;
  }

  private async loadResources(): Promise<void> {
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
    const activeBundle = bundle;
    if (!activeBundle) return;
    const jobs: Array<Promise<void>> = [];
    for (const id of Object.keys(V05_RESOURCE_PATHS)) {
      if (/^v05\.[AB]\d+\.\d+$/.test(id)) continue;
      const path = prefix + V05_RESOURCE_PATHS[id].replace(/^v0\.5\//, "");
      if (id === "v05.font.body" || id === "v05.font.title") jobs.push(loadResource<Font>(activeBundle, path, Font).then((font) => this.storeFont(id, font)));
      else jobs.push(loadResource<SpriteFrame>(activeBundle, path, SpriteFrame).then((frame) => frame ? this.storeSprite(id, frame) : loadResource<Texture2D>(activeBundle, path + "/texture", Texture2D).then((asset) => this.storeSprite(id, this.toSpriteFrame(asset)))));
    }
    for (let index = 0; index < jobs.length; index += 24) await Promise.all(jobs.slice(index, index + 24));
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
    this.sprites.set(id, frame);
    if (!frame) this.failures.add(id);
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
    const baseId = id.replace(/\.(pressed|disabled)$/, "");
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
    if (id === "font.body" || id === "font.title") {
      const v05 = this.fonts.get("v05." + id);
      if (v05) return v05;
    }
    return this.fonts.get(id) ?? null;
  }

  getFailureCount(): number { return this.failures.size; }
  getFailureIds(): string[] { return Array.from(this.failures); }
}
