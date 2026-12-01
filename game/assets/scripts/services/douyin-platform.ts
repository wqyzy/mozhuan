import { deserialize, serialize, type SaveData } from "../core/save";
import type {
  AudioPort,
  HapticPattern,
  HapticsPort,
  LifecyclePort,
  PlatformDiagnostic,
  PlatformPort,
  SafeAreaInsets,
  SafeAreaPort,
  WindowInfo,
} from "./platform-port";

type UnknownRecord = Record<string, unknown>;
type WebAudioContextLike = UnknownRecord & {
  destination?: unknown;
  currentTime?: number;
  resume?: () => unknown;
  createOscillator?: () => UnknownRecord & {
    frequency?: { setValueAtTime?: (value: number, time: number) => void };
    type?: string;
    connect?: (target: unknown) => void;
    start?: () => void;
    stop?: (when?: number) => void;
  };
  createGain?: () => UnknownRecord & {
    gain?: { setValueAtTime?: (value: number, time: number) => void; exponentialRampToValueAtTime?: (value: number, time: number) => void };
    connect?: (target: unknown) => void;
  };
};

const STORAGE_KEY = "furnace-fire-save-v1";

export type DouyinShareResult = "shared" | "cancelled" | "failed" | "unsupported";
export interface DouyinSharePayload { title: string; query?: string }
export interface DouyinPlatformPort extends PlatformPort {
  shareResult(payload: DouyinSharePayload): Promise<DouyinShareResult>;
}

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function asRecord(value: unknown): UnknownRecord | null {
  return isRecord(value) ? value : null;
}

function finiteNonNegative(value: unknown, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : fallback;
}

function resolveApi(scope: unknown): UnknownRecord | null {
  const root = asRecord(scope);
  if (!root) return null;
  const tt = asRecord(root.tt);
  if (tt) return tt;
  const game = asRecord(root.game);
  if (game && ["getStorageSync", "setStorageSync", "onShow", "onHide", "createWebAudioContext", "vibrateShort", "getWindowInfo", "getSystemInfoSync"].some((key) => typeof game[key] === "function")) {
    return game;
  }
  return null;
}

/**
 * Douyin adapter. No cc import is allowed here. Missing APIs degrade safely:
 * storage rejects with an explicit error; synchronous capabilities record a
 * readable diagnostic and become no-ops (or zero safe-area insets).
 */
export function createDouyinPlatform(scope: unknown = globalThis): DouyinPlatformPort {
  const api = resolveApi(scope);
  const diagnostics: PlatformDiagnostic[] = [];
  const reported = new Set<string>();
  const report = (operation: string, message: string): void => {
    diagnostics.push({ operation, message });
  };
  const unavailable = (operation: string): Error => {
    const message = operation + ": Douyin API is unavailable (globalThis.tt/game not found).";
    report(operation, message);
    return new Error(message);
  };
  const apiUnavailableOnce = (operation: string): void => {
    const message = operation + ": Douyin API is unavailable (globalThis.tt/game not found).";
    if (reported.has(message)) return;
    reported.add(message);
    report(operation, message);
  };
  const callApi = (operation: string, method: () => unknown): unknown => {
    if (!api) throw unavailable(operation);
    try {
      return method();
    } catch (error) {
      report(operation, error instanceof Error ? error.message : String(error));
      throw error;
    }
  };
  const requireMethod = (operation: string, name: string): (...args: unknown[]) => unknown => {
    if (!api) throw unavailable(operation);
    const method = api[name];
    if (typeof method !== "function") throw unavailable(operation);
    return method.bind(api) as (...args: unknown[]) => unknown;
  };

  const storage = {
    async load(): Promise<SaveData | null> {
      const getStorageSync = requireMethod("storage.load", "getStorageSync");
      const raw = callApi("storage.load", () => getStorageSync(STORAGE_KEY));
      if (raw === "" || raw === null || raw === undefined) return null;
      if (typeof raw !== "string") {
        const error = new Error("storage.load: expected a JSON string from getStorageSync.");
        report("storage.load", error.message);
        throw error;
      }
      return deserialize(raw);
    },
    async save(data: SaveData): Promise<void> {
      const setStorageSync = requireMethod("storage.save", "setStorageSync");
      callApi("storage.save", () => setStorageSync(STORAGE_KEY, serialize(data)));
    },
    async clear(): Promise<void> {
      const removeStorageSync = requireMethod("storage.clear", "removeStorageSync");
      callApi("storage.clear", () => removeStorageSync(STORAGE_KEY));
    },
  };

  let webAudio: WebAudioContextLike | null = null;
  const getWebAudio = (operation: string): WebAudioContextLike => {
    if (webAudio) return webAudio;
    if (!api || typeof api.createWebAudioContext !== "function") throw unavailable(operation);
    const factory = api.createWebAudioContext as () => WebAudioContextLike;
    webAudio = callApi(operation, () => factory()) as WebAudioContextLike;
    return webAudio;
  };
  const tone = (frequency: number, duration: number, type: OscillatorType, delay = 0): void => {
    const context = getWebAudio("audio.playSfx");
    if (!context.createOscillator || !context.createGain || !context.destination) throw new Error("audio.playSfx: Web Audio API is incomplete.");
    const start = (context.currentTime ?? 0) + delay;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency?.setValueAtTime?.(frequency, start);
    gain.gain?.setValueAtTime?.(0.0001, start);
    gain.gain?.exponentialRampToValueAtTime?.(0.12, start + 0.005);
    gain.gain?.exponentialRampToValueAtTime?.(0.0001, start + duration);
    oscillator.connect?.(gain);
    gain.connect?.(context.destination);
    oscillator.start?.();
    oscillator.stop?.(start + duration + 0.01);
  };
  const audio: AudioPort = {
    playSfx(id: string): void {
      try {
        if (id === "paddle-hit") tone(300, 0.05, "square");
        else if (id === "brick-hit") tone(420, 0.035, "triangle");
        else if (id === "brick-break") tone(520, 0.06, "square");
        else if (id === "drop-pickup") {
          tone(740, 0.08, "sine");
          tone(980, 0.1, "sine", 0.06);
        } else if (id === "overdrive") {
          tone(330, 0.12, "sawtooth");
          tone(440, 0.12, "sawtooth", 0.08);
          tone(660, 0.18, "sawtooth", 0.16);
        } else if (id === "overdrive-end") {
          tone(440, 0.12, "triangle");
          tone(220, 0.18, "triangle", 0.08);
        } else if (id === "combo") {
          tone(880, 0.07, "square");
          tone(1174, 0.09, "square", 0.06);
        } else if (id === "ball-lost") tone(180, 0.16, "sawtooth");
        else if (id === "round-clear") {
          tone(660, 0.12, "sine");
          tone(880, 0.16, "sine", 0.1);
        } else if (id === "round-fail") tone(220, 0.18, "triangle");
        else tone(440, 0.05, "sine");
      } catch (error) {
        report("audio.playSfx", error instanceof Error ? error.message : String(error));
      }
    },
    setBgmEnabled(_enabled: boolean): void {
      // MVP uses short synthesized cues only; BGM is intentionally deferred.
    },
  };

  const haptics: HapticsPort = {
    tap(pattern: HapticPattern): void {
      try {
        const vibrateShort = requireMethod("haptics.tap", "vibrateShort");
        callApi("haptics.tap", () => vibrateShort({ type: pattern }));
      } catch (error) {
        report("haptics.tap", error instanceof Error ? error.message : String(error));
      }
    },
  };

  const lifecycle: LifecyclePort = {
    onShow(callback: () => void): () => void {
      try {
        const onShow = requireMethod("lifecycle.onShow", "onShow");
        const unsubscribe = callApi("lifecycle.onShow", () => onShow(() => {
          windowInfoCache = null;
          callback();
        }));
        if (typeof unsubscribe === "function") return unsubscribe as () => void;
        const offShow = api && typeof api.offShow === "function" ? api.offShow.bind(api) as () => unknown : null;
        if (!offShow) throw new Error("lifecycle.onShow: API returned no unsubscribe and offShow is unavailable.");
        return () => { offShow(); };
      } catch (error) {
        report("lifecycle.onShow", error instanceof Error ? error.message : String(error));
        return () => {};
      }
    },
    onHide(callback: () => void): () => void {
      try {
        const onHide = requireMethod("lifecycle.onHide", "onHide");
        const unsubscribe = callApi("lifecycle.onHide", () => onHide(callback));
        if (typeof unsubscribe === "function") return unsubscribe as () => void;
        const offHide = api && typeof api.offHide === "function" ? api.offHide.bind(api) as () => unknown : null;
        if (!offHide) throw new Error("lifecycle.onHide: API returned no unsubscribe and offHide is unavailable.");
        return () => { offHide(); };
      } catch (error) {
        report("lifecycle.onHide", error instanceof Error ? error.message : String(error));
        return () => {};
      }
    },
  };

  let windowInfoCache: UnknownRecord | null = null;
  const getWindowInfoRecord = (): UnknownRecord | null => {
    if (!api) {
      apiUnavailableOnce("safeArea.getWindowInfo");
      return null;
    }
    if (windowInfoCache) return windowInfoCache;
    try {
      if (typeof api.getWindowInfo === "function") {
        const getInfo = api.getWindowInfo as () => unknown;
        const info = asRecord(callApi("safeArea.getWindowInfo", () => getInfo()));
        if (info) {
          windowInfoCache = info;
          return info;
        }
      }
      if (typeof api.getSystemInfoSync === "function") {
        const getInfo = api.getSystemInfoSync as () => unknown;
        const info = asRecord(callApi("safeArea.getWindowInfo", () => getInfo()));
        if (info) {
          windowInfoCache = info;
          return info;
        }
      }
      throw new Error("safeArea.getWindowInfo: getWindowInfo/getSystemInfoSync unavailable.");
    } catch (error) {
      report("safeArea.getWindowInfo", error instanceof Error ? error.message : String(error));
      return null;
    }
  };
  const safeArea: SafeAreaPort = {
    getInsets(): SafeAreaInsets {
      const info = getWindowInfoRecord();
      const safe = asRecord(info?.safeArea);
      if (!info || !safe) {
        apiUnavailableOnce("safeArea.getInsets");
        return { left: 0, top: 0, right: 0, bottom: 0 };
      }
      const width = finiteNonNegative(info.windowWidth ?? info.screenWidth, 0);
      const height = finiteNonNegative(info.windowHeight ?? info.screenHeight, 0);
      const left = finiteNonNegative(safe.left, 0);
      const top = finiteNonNegative(safe.top, 0);
      const right = finiteNonNegative(safe.right, left);
      const bottom = finiteNonNegative(safe.bottom, top);
      return {
        left,
        top,
        right: Math.max(0, width - right),
        bottom: Math.max(0, height - bottom),
      };
    },
    getWindowInfo(): WindowInfo {
      const info = getWindowInfoRecord();
      return {
        width: finiteNonNegative(info?.windowWidth ?? info?.screenWidth, 0),
        height: finiteNonNegative(info?.windowHeight ?? info?.screenHeight, 0),
        pixelRatio: finiteNonNegative(info?.pixelRatio, 1),
      };
    },
  };

  const shareResult = async (payload: DouyinSharePayload): Promise<DouyinShareResult> => {
    let shareAppMessage: (...args: unknown[]) => unknown;
    try {
      shareAppMessage = requireMethod("share.result", "shareAppMessage");
    } catch {
      return "unsupported";
    }
    return new Promise<DouyinShareResult>((resolve) => {
      let settled = false;
      const finish = (outcome: DouyinShareResult): void => {
        if (settled) return;
        settled = true;
        resolve(outcome);
      };
      try {
        const returned = callApi("share.result", () => shareAppMessage({
          title: payload.title,
          query: payload.query,
          fail: () => {
            report("share.result", "shareAppMessage failed");
            finish("failed");
          },
          cancel: () => finish("cancelled"),
        }));
        if (returned && typeof (returned as PromiseLike<unknown>).then === "function") {
          void (returned as PromiseLike<unknown>).then(() => finish("shared"), () => {
            report("share.result", "shareAppMessage promise rejected");
            finish("failed");
          });
        } else finish("shared");
      } catch (error) {
        report("share.result", error instanceof Error ? error.message : String(error));
        finish("failed");
      }
    });
  };

  return {
    storage,
    audio,
    haptics,
    lifecycle,
    safeArea,
    shareResult,
    getDiagnostics(): readonly PlatformDiagnostic[] { return diagnostics.slice(); },
  };
}
