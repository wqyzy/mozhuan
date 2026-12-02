import { assetManager, Font, resources, SpriteFrame, Texture2D, type Asset, type Constructor } from "cc";
import { P0_FONT_IDS, P0_RESOURCE_PATHS, type P0ResourceId } from "../data/asset-manifest";

function loadResource<T extends Asset>(path: string, type: Constructor<T>): Promise<T | null> {
  return new Promise((resolve) => {
    try {
      resources.load(path, type, () => {}, (error: Error | null, data) => {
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

/** Fail-soft resource cache. A missing asset never rejects view initialization. */
export class AssetCatalog {
  private readonly sprites = new Map<string, SpriteFrame | null>();
  private readonly fonts = new Map<string, Font | null>();
  private readonly failures = new Set<string>();
  private pending: Promise<void> | null = null;

  async loadAll(): Promise<void> {
    if (this.pending) return this.pending;
    this.pending = this.loadResources();
    return this.pending;
  }

  private async loadResources(): Promise<void> {
    await new Promise<void>((resolve) => {
      try {
        assetManager.loadBundle("resources", (error) => {
          if (error) console.warn("[FurnaceFire] resources bundle load failed: " + error.message);
          resolve();
        });
      } catch (error) {
        console.warn("[FurnaceFire] resources bundle load threw: " + (error instanceof Error ? error.message : String(error)));
        resolve();
      }
    });
    const jobs: Array<{ id: string; promise: Promise<unknown> }> = [];
    for (const id of Object.keys(P0_RESOURCE_PATHS) as P0ResourceId[]) {
      const path = P0_RESOURCE_PATHS[id];
      if (P0_FONT_IDS.indexOf(id) >= 0) {
        jobs.push({ id, promise: loadResource<Font>(path, Font).then((font) => {
          this.fonts.set(id, font);
          if (!font) this.failures.add(id);
        }) });
      } else {
        jobs.push({ id, promise: loadResource<Texture2D>(path + "/texture", Texture2D).then((asset) => {
          const frame = this.toSpriteFrame(asset);
          this.sprites.set(id, frame);
          if (!frame) this.failures.add(id);
        }) });
      }
    }
    await Promise.all(jobs.map((job) => job.promise));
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

  getSprite(id: string | null | undefined): SpriteFrame | null {
    if (!id) return null;
    if (this.sprites.has(id)) return this.sprites.get(id) ?? null;
    const pending = this.pending;
    if (pending) {
      // The completion pass in GrayboxView binds placeholders after loadAll resolves.
      return null;
    }
    return null;
  }

  getFont(id: string | null | undefined): Font | null {
    return id ? this.fonts.get(id) ?? null : null;
  }

  getFailureCount(): number { return this.failures.size; }
  getFailureIds(): string[] { return Array.from(this.failures); }
}
