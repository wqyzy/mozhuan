import type { SaveData } from "../core/save";

export interface StoragePort {
  /** Resolves null only when no save exists; corrupted JSON is restored with diagnostics. */
  load(): Promise<SaveData | null>;
  save(data: SaveData): Promise<void>;
  clear(): Promise<void>;
}

/** Synchronous, fire-and-forget by contract. Adapters record unavailable API diagnostics. */
export interface AudioPort {
  /** Must no-op after setBgmEnabled(false), even if a caller forgets the master sound setting. */
  playSfx(id: string): void;
  /** Runtime uses this as the master sound setting: false suppresses SFX and BGM, true restores BGM. */
  setBgmEnabled(enabled: boolean): void;
}

export type HapticPattern = "light" | "medium";

/** Synchronous by contract. */
export interface HapticsPort {
  tap(pattern: HapticPattern): void;
}

/** Synchronous subscription; call the returned function to unbind. */
export interface LifecyclePort {
  onShow(callback: () => void): () => void;
  onHide(callback: () => void): () => void;
}

export interface SafeAreaInsets {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export interface WindowInfo {
  width: number;
  height: number;
  pixelRatio: number;
}

/** Synchronous by contract; unavailable safe-area data resolves to zero insets. */
export interface SafeAreaPort {
  getInsets(): SafeAreaInsets;
  getWindowInfo(): WindowInfo;
}

export interface PlatformDiagnostic {
  operation: string;
  message: string;
}

export interface AssetBundlePort {
  load(name: string): Promise<void>;
}

export interface PlatformPort {
  storage: StoragePort;
  assets: AssetBundlePort;
  audio: AudioPort;
  haptics: HapticsPort;
  lifecycle: LifecyclePort;
  safeArea: SafeAreaPort;
  /** Optional diagnostics for synchronous no-op degradation and storage failures. */
  getDiagnostics?(): readonly PlatformDiagnostic[];
}
