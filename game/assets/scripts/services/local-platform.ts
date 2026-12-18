import { createInitialSaveData, deserialize, serialize, type SaveData } from "../core/save";
import type {
  AudioPort,
  HapticPattern,
  HapticsPort,
  LifecyclePort,
  PlatformDiagnostic,
  PlatformPort,
  SafeAreaInsets,
  SafeAreaPort,
  StoragePort,
  WindowInfo,
} from "./platform-port";

export interface LocalStorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface LocalPlatformOptions {
  localStorage?: LocalStorageLike | null;
  storageKey?: string;
  safeArea?: Partial<SafeAreaInsets>;
  windowInfo?: Partial<WindowInfo>;
}

export interface LocalAudioState {
  sfxIds: string[];
  bgmEnabled: boolean;
  bgmPlayCount: number;
  bgmStopCount: number;
}

export interface LocalPlatform extends PlatformPort {
  readonly audioState: LocalAudioState;
  readonly hapticPatterns: HapticPattern[];
  readonly storage: StoragePort & { readonly size: number };
  readonly lifecycle: LifecyclePort & { readonly showListenerCount: number; readonly hideListenerCount: number };
  emitShow(): void;
  emitHide(): void;
  resetObservations(): void;
}

class MemoryStorage implements LocalStorageLike {
  private values = new Map<string, string>();

  getItem(key: string): string | null {
    return this.values.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    this.values.set(key, value);
  }

  removeItem(key: string): void {
    this.values.delete(key);
  }

  get size(): number {
    return this.values.size;
  }
}

function finiteNonNegative(value: number | undefined, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : fallback;
}

/** Editor/test adapter with controllable observations and optional localStorage injection. */
export function createLocalPlatform(options: LocalPlatformOptions = {}): LocalPlatform {
  const backend = options.localStorage ?? new MemoryStorage();
  const storageKey = options.storageKey ?? "furnace-fire-save-v1";
  const diagnostics: PlatformDiagnostic[] = [];
  const record = (operation: string, error: unknown): void => {
    diagnostics.push({ operation, message: error instanceof Error ? error.message : String(error) });
  };
  const storage = {
    async load(): Promise<SaveData | null> {
      try {
        const raw = backend.getItem(storageKey);
        return raw === null ? null : deserialize(raw);
      } catch (error) {
        record("storage.load", error);
        throw error;
      }
    },
    async save(data: SaveData): Promise<void> {
      try {
        backend.setItem(storageKey, serialize(data));
      } catch (error) {
        record("storage.save", error);
        throw error;
      }
    },
    async clear(): Promise<void> {
      try {
        backend.removeItem(storageKey);
      } catch (error) {
        record("storage.clear", error);
        throw error;
      }
    },
    get size(): number {
      return backend instanceof MemoryStorage ? backend.size : backend.getItem(storageKey) === null ? 0 : 1;
    },
  };
  const audioState: LocalAudioState = {
    sfxIds: [],
    bgmEnabled: false,
    bgmPlayCount: 0,
    bgmStopCount: 0,
  };
  const audio: AudioPort = {
    playSfx(id: string): void {
      audioState.sfxIds.push(id);
    },
    setBgmEnabled(enabled: boolean): void {
      if (enabled === audioState.bgmEnabled) return;
      audioState.bgmEnabled = enabled;
      if (enabled) audioState.bgmPlayCount += 1;
      else audioState.bgmStopCount += 1;
    },
  };
  const hapticPatterns: HapticPattern[] = [];
  const haptics: HapticsPort = {
    tap(pattern: HapticPattern): void {
      hapticPatterns.push(pattern);
    },
  };
  const showListeners = new Set<() => void>();
  const hideListeners = new Set<() => void>();
  const subscribe = (listeners: Set<() => void>, callback: () => void): (() => void) => {
    listeners.add(callback);
    return () => { listeners.delete(callback); };
  };
  const lifecycle = {
    onShow(callback: () => void): () => void { return subscribe(showListeners, callback); },
    onHide(callback: () => void): () => void { return subscribe(hideListeners, callback); },
    get showListenerCount(): number { return showListeners.size; },
    get hideListenerCount(): number { return hideListeners.size; },
  };
  const safeArea: SafeAreaPort = {
    getInsets(): SafeAreaInsets {
      return {
        left: finiteNonNegative(options.safeArea?.left, 0),
        top: finiteNonNegative(options.safeArea?.top, 0),
        right: finiteNonNegative(options.safeArea?.right, 0),
        bottom: finiteNonNegative(options.safeArea?.bottom, 0),
      };
    },
    getWindowInfo(): WindowInfo {
      return {
        width: finiteNonNegative(options.windowInfo?.width, 720),
        height: finiteNonNegative(options.windowInfo?.height, 1280),
        pixelRatio: finiteNonNegative(options.windowInfo?.pixelRatio, 1),
      };
    },
  };
  return {
    storage,
    assets: { async load(): Promise<void> {} },
    audio,
    audioState,
    haptics,
    hapticPatterns,
    lifecycle,
    safeArea,
    getDiagnostics(): readonly PlatformDiagnostic[] { return diagnostics.slice(); },
    emitShow(): void { for (const callback of Array.from(showListeners)) callback(); },
    emitHide(): void { for (const callback of Array.from(hideListeners)) callback(); },
    resetObservations(): void {
      audioState.sfxIds.length = 0;
      audioState.bgmPlayCount = 0;
      audioState.bgmStopCount = 0;
      hapticPatterns.length = 0;
      diagnostics.length = 0;
    },
  };
}

/** Used by tests to prove a fresh instance has no state by default. */
export function createEmptyLocalSaveData(): SaveData {
  return createInitialSaveData();
}
