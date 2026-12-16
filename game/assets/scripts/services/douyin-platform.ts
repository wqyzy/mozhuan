import { deserialize, serialize, type SaveData } from "../core/save";
import { AUDIO_PATHS } from "../data/audio-paths";
import type {
  AudioPort,
  HapticPattern,
  HapticsPort,
  LifecyclePort,
  PlatformDiagnostic,
  PlatformPort,
  SafeAreaInsets,
  SafeAreaPort,
  SidebarPort,
  WindowInfo,
} from "./platform-port";

type UnknownRecord = Record<string, unknown>;
type WebAudioOscillatorLike = UnknownRecord & {
  frequency?: { setValueAtTime?: (value: number, time: number) => void };
  type?: string;
  connect?: (target: unknown) => void;
  start?: () => void;
  stop?: (when?: number) => void;
};
type WebAudioContextLike = UnknownRecord & {
  destination?: unknown;
  currentTime?: number;
  resume?: () => unknown;
  createOscillator?: () => WebAudioOscillatorLike;
  createGain?: () => UnknownRecord & {
    gain?: { setValueAtTime?: (value: number, time: number) => void; exponentialRampToValueAtTime?: (value: number, time: number) => void };
    connect?: (target: unknown) => void;
  };
};

type InnerAudioContextLike = UnknownRecord & {
  src?: string;
  loop?: boolean;
  volume?: number;
  autoplay?: boolean;
  play?: () => unknown;
  pause?: () => unknown;
  stop?: () => unknown;
  seek?: (position: number) => unknown;
  destroy?: () => unknown;
  onError?: (callback: (error: unknown) => void) => void;
};

const STORAGE_KEY = "furnace-fire-save-v1";
const AUDIO_ASSET_ROOT = "assets/main/resources/p0/audio/";
const BGM_ASSET_ID = "F10";
const SFX_THROTTLE_MS = 40;
const SFX_VOICES_PER_ASSET = 2;
const SFX_ASSET_IDS = new Map<string, string>([
  ["paddle-hit", "F01"],
  ["brick-hit", "F01"],
  ["brick-break", "F02"],
  ["heavy-brick-hit", "F03"],
  ["heavy-brick-break", "F03"],
  ["eye-brick-hit", "F01"],
  ["eye-brick-break", "F04"],
  ["bounce-brick-hit", "F05"],
  ["core-hit", "F06"],
  ["core-break", "F07"],
  ["overdrive", "F08"],
  ["ui-click", "F09"],
  ["drop-pickup", "sfx_coin"],
  ["overdrive-end", "sfx_quench"],
  ["combo", "sfx_coin"],
  ["ball-lost", "sfx_fail"],
  ["round-clear", "sfx_ware_in"],
  ["round-fail", "sfx_fail"],
]);

export type DouyinShareResult = "shared" | "cancelled" | "failed" | "unsupported";
export interface DouyinSharePayload { title: string; query?: string }
export interface DouyinPlatformPort extends PlatformPort {
  shareResult(payload: DouyinSharePayload): Promise<DouyinShareResult>;
  sidebar: SidebarPort;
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
  if (game && ["getStorageSync", "setStorageSync", "onShow", "onHide", "createInnerAudioContext", "createWebAudioContext", "vibrateShort", "getWindowInfo", "getSystemInfoSync"].some((key) => typeof game[key] === "function")) {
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

  let soundEnabled = true;
  let bgmEnabled = false;
  let audioHidden = false;
  let bgmContext: InnerAudioContextLike | null = null;
  let bgmPlaying = false;
  let bgmFailed = false;
  const sfxContexts = new Map<string, InnerAudioContextLike[]>();
  const sfxNextVoiceIndex = new Map<string, number>();
  const failedSfxAssets = new Set<string>();
  const sfxFallbackIds = new Map<string, string>();
  const sfxLastPlayedAt = new Map<string, number>();
  const webAudioSfxVoices = new Map<string, WebAudioOscillatorLike[]>();

  let webAudio: WebAudioContextLike | null = null;
  const getWebAudio = (operation: string): WebAudioContextLike => {
    if (webAudio) return webAudio;
    if (!api || typeof api.createWebAudioContext !== "function") throw unavailable(operation);
    const factory = api.createWebAudioContext as () => WebAudioContextLike;
    webAudio = callApi(operation, () => factory()) as WebAudioContextLike;
    return webAudio;
  };
  const stopWebAudioSfx = (id: string): void => {
    const voice = webAudioSfxVoices.get(id);
    if (!voice) return;
    webAudioSfxVoices.delete(id);
    for (const oscillator of voice) {
      try {
        oscillator.stop?.();
      } catch {
        // A finished oscillator may already be stopped.
      }
    }
  };
  const tone = (frequency: number, duration: number, type: OscillatorType, delay = 0, voice?: WebAudioOscillatorLike[]): void => {
    const context = getWebAudio("audio.playSfx");
    if (!context.createOscillator || !context.createGain || !context.destination) throw new Error("audio.playSfx: Web Audio API is incomplete.");
    const start = (context.currentTime ?? 0) + delay;
    const oscillator = context.createOscillator();
    voice?.push(oscillator);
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
  const synthesizeSfx = (id: string): void => {
    stopWebAudioSfx(id);
    const voice: WebAudioOscillatorLike[] = [];
    webAudioSfxVoices.set(id, voice);
    const playTone = (frequency: number, duration: number, type: OscillatorType, delay = 0): void => {
      tone(frequency, duration, type, delay, voice);
    };
    if (id === "paddle-hit") playTone(300, 0.05, "square");
    else if (id === "brick-hit" || id === "eye-brick-hit") playTone(420, 0.035, "triangle");
    else if (id === "brick-break") playTone(520, 0.06, "square");
    else if (id === "heavy-brick-hit" || id === "heavy-brick-break") {
      playTone(140, 0.12, "triangle");
      playTone(90, 0.16, "sine", 0.04);
    } else if (id === "eye-brick-break") {
      playTone(740, 0.08, "sine");
      playTone(1174, 0.16, "sine", 0.05);
    } else if (id === "bounce-brick-hit") {
      playTone(520, 0.08, "square");
      playTone(260, 0.12, "triangle", 0.04);
    } else if (id === "core-hit") {
      playTone(196, 0.22, "sine");
      playTone(392, 0.18, "sine", 0.03);
    } else if (id === "core-break") {
      playTone(196, 0.36, "sine");
      playTone(392, 0.3, "sine", 0.05);
      playTone(784, 0.24, "sine", 0.12);
    } else if (id === "drop-pickup") {
      playTone(740, 0.08, "sine");
      playTone(980, 0.1, "sine", 0.06);
    } else if (id === "overdrive") {
      playTone(330, 0.12, "sawtooth");
      playTone(440, 0.12, "sawtooth", 0.08);
      playTone(660, 0.18, "sawtooth", 0.16);
    } else if (id === "overdrive-end") {
      playTone(440, 0.12, "triangle");
      playTone(220, 0.18, "triangle", 0.08);
    } else if (id === "combo") {
      playTone(880, 0.07, "square");
      playTone(1174, 0.09, "square", 0.06);
    } else if (id === "ball-lost") playTone(180, 0.16, "sawtooth");
    else if (id === "round-clear") {
      playTone(660, 0.12, "sine");
      playTone(880, 0.16, "sine", 0.1);
    } else if (id === "round-fail") playTone(220, 0.18, "triangle");
    else if (id === "ui-click") playTone(660, 0.04, "sine");
    else playTone(440, 0.05, "sine");
  };
  const destroyInnerAudio = (context: InnerAudioContextLike | null): void => {
    if (!context) return;
    try {
      context.destroy?.();
    } catch {
      // Destruction is best-effort during fallback and lifecycle cleanup.
    }
  };
  const createInnerAudio = (operation: string, assetId: string, loop: boolean): InnerAudioContextLike | null => {
    if (!api || typeof api.createInnerAudioContext !== "function") return null;
    const factory = api.createInnerAudioContext as () => InnerAudioContextLike;
    const context = callApi(operation, () => factory()) as InnerAudioContextLike | null;
    if (!context || typeof context.play !== "function") {
      destroyInnerAudio(context);
      throw new Error(operation + ": Inner Audio API is incomplete.");
    }
    context.src = AUDIO_PATHS[assetId] ?? (AUDIO_ASSET_ROOT + assetId + ".mp3");
    context.loop = loop;
    context.autoplay = false;
    if (typeof context.volume === "number") context.volume = loop ? 0.35 : 0.8;
    return context;
  };
  const failSfxAsset = (assetId: string, fallbackId: string, context: InnerAudioContextLike | null): void => {
    if (failedSfxAssets.has(assetId)) return;
    const id = sfxFallbackIds.get(assetId) ?? fallbackId;
    failedSfxAssets.add(assetId);
    const pool = sfxContexts.get(assetId) ?? [];
    sfxContexts.delete(assetId);
    sfxNextVoiceIndex.delete(assetId);
    sfxFallbackIds.delete(assetId);
    for (const voice of pool) destroyInnerAudio(voice);
    if (context && !pool.includes(context)) destroyInnerAudio(context);
    report("audio.playSfx", "Inner Audio failed for " + assetId + "; using Web Audio fallback.");
    if (!soundEnabled || audioHidden) return;
    try {
      synthesizeSfx(id);
    } catch (error) {
      report("audio.playSfx", error instanceof Error ? error.message : String(error));
    }
  };
  const getSfxContext = (assetId: string, fallbackId: string): InnerAudioContextLike | null => {
    let pool = sfxContexts.get(assetId);
    if (!pool) {
      pool = [];
      sfxContexts.set(assetId, pool);
    }
    if (pool.length < SFX_VOICES_PER_ASSET) {
      const context = createInnerAudio("audio.playSfx", assetId, false);
      if (!context) return null;
      context.onError?.(() => failSfxAsset(assetId, fallbackId, context));
      pool.push(context);
      sfxNextVoiceIndex.set(assetId, pool.length % SFX_VOICES_PER_ASSET);
      return context;
    }
    const index = sfxNextVoiceIndex.get(assetId) ?? 0;
    const context = pool[index % pool.length];
    sfxNextVoiceIndex.set(assetId, (index + 1) % pool.length);
    return context;
  };
  const stopAllSfx = (): void => {
    for (const id of Array.from(webAudioSfxVoices.keys())) stopWebAudioSfx(id);
    sfxLastPlayedAt.clear();
    for (const pool of sfxContexts.values()) {
      for (const context of pool) {
        try {
          if (typeof context.stop === "function") context.stop();
          else context.pause?.();
        } catch {
          // Stopping a stale platform context must not break lifecycle callbacks.
        }
      }
    }
  };
  const stopBgm = (): void => {
    bgmPlaying = false;
    if (!bgmContext) return;
    try {
      if (typeof bgmContext.stop === "function") bgmContext.stop();
      else bgmContext.pause?.();
    } catch (error) {
      report("audio.setBgmEnabled", error instanceof Error ? error.message : String(error));
    }
  };
  const startBgm = (): void => {
    if (!soundEnabled || !bgmEnabled || audioHidden || bgmFailed || bgmPlaying) return;
    if (!bgmContext) {
      try {
        const context = createInnerAudio("audio.setBgmEnabled", BGM_ASSET_ID, true);
        if (!context) return;
        bgmContext = context;
        context.onError?.(() => {
          if (bgmFailed) return;
          bgmFailed = true;
          bgmPlaying = false;
          report("audio.setBgmEnabled", "Inner Audio failed for " + BGM_ASSET_ID + "; BGM disabled.");
        });
      } catch (error) {
        bgmFailed = true;
        report("audio.setBgmEnabled", error instanceof Error ? error.message : String(error));
        return;
      }
    }
    try {
      bgmContext.play?.();
      bgmPlaying = true;
    } catch (error) {
      bgmFailed = true;
      bgmPlaying = false;
      report("audio.setBgmEnabled", error instanceof Error ? error.message : String(error));
    }
  };
  const audio: AudioPort = {
    playSfx(id: string): void {
      if (!soundEnabled) return;
      const now = Date.now();
      const lastPlayedAt = sfxLastPlayedAt.get(id);
      if (lastPlayedAt !== undefined && now - lastPlayedAt < SFX_THROTTLE_MS) return;
      sfxLastPlayedAt.set(id, now);
      stopWebAudioSfx(id);
      const assetId = SFX_ASSET_IDS.get(id);
      if (assetId && !failedSfxAssets.has(assetId)) {
        try {
          const context = getSfxContext(assetId, id);
          if (context) {
            sfxFallbackIds.set(assetId, id);
            if (typeof context.seek === "function") context.seek(0);
            else if (typeof context.stop === "function") context.stop();
            else context.pause?.();
            context.play?.();
            return;
          }
        } catch (error) {
          failSfxAsset(assetId, id, null);
          return;
        }
      }
      try {
        synthesizeSfx(id);
      } catch (error) {
        report("audio.playSfx", error instanceof Error ? error.message : String(error));
      }
    },
    setBgmEnabled(enabled: boolean): void {
      soundEnabled = enabled;
      bgmEnabled = enabled;
      if (!enabled) {
        stopBgm();
        stopAllSfx();
        return;
      }
      startBgm();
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

  // Read the latest onShow payload synchronously for the required Douyin sidebar revisit flow.
  // GrayboxGame subscribes in onLoad before asset loading, so cold and hot sidebar arrivals are captured.
  let fromSidebar = false;
  const readSidebarLaunch = (options: unknown): boolean => {
    const record = asRecord(options);
    return record?.launch_from === "homepage" && record?.location === "sidebar_card";
  };
  const lifecycle: LifecyclePort = {
    onShow(callback: () => void): () => void {
      try {
        const onShow = requireMethod("lifecycle.onShow", "onShow");
        const unsubscribe = callApi("lifecycle.onShow", () => onShow((options: unknown) => {
          fromSidebar = readSidebarLaunch(options);
          windowInfoCache = null;
          audioHidden = false;
          startBgm();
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
        const unsubscribe = callApi("lifecycle.onHide", () => onHide(() => {
          audioHidden = true;
          stopBgm();
          stopAllSfx();
          callback();
        }));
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

  const assets = {
    async load(name: string): Promise<void> {
      const loadSubpackage = requireMethod("assets.load", "loadSubpackage");
      await new Promise<void>((resolve, reject) => {
        try {
          callApi("assets.load", () => loadSubpackage({
            name,
            success: () => resolve(),
            fail: (error: unknown) => {
              report("assets.load", error instanceof Error ? error.message : String(error));
              reject(error instanceof Error ? error : new Error(String(error)));
            },
          }));
        } catch (error) {
          reject(error);
        }
      });
    },
  };

  const sidebar: SidebarPort = {
    isAvailable(): Promise<boolean> {
      return new Promise<boolean>((resolve) => {
        let settled = false;
        const finish = (value: boolean): void => { if (!settled) { settled = true; resolve(value); } };
        const tt = api;
        if (!tt || typeof tt.checkScene !== "function") { finish(false); return; }
        try {
          const returned = callApi("sidebar.checkScene", () => (tt.checkScene as (options: UnknownRecord) => unknown)({
            scene: "sidebar",
            success: (result: unknown) => finish(asRecord(result)?.isExist === true),
            fail: (error: unknown) => {
              report("sidebar.checkScene", isRecord(error) && typeof error.errMsg === "string" ? error.errMsg : String(error));
              finish(false);
            },
          }));
          if (returned && typeof (returned as PromiseLike<unknown>).then === "function") {
            void (returned as PromiseLike<unknown>).then(
              (result) => finish(asRecord(result)?.isExist === true),
              (error) => { report("sidebar.checkScene", error instanceof Error ? error.message : String(error)); finish(false); },
            );
          }
        } catch (error) {
          report("sidebar.checkScene", error instanceof Error ? error.message : String(error));
          finish(false);
        }
      });
    },
    isFromSidebar(): boolean { return fromSidebar; },
    navigate(): boolean {
      const tt = api;
      if (!tt || typeof tt.navigateToScene !== "function") return false;
      try {
        callApi("sidebar.navigateToScene", () => (tt.navigateToScene as (options: UnknownRecord) => unknown)({
          scene: "sidebar",
          fail: (error: unknown) => report("sidebar.navigateToScene", isRecord(error) && typeof error.errMsg === "string" ? error.errMsg : String(error)),
        }));
        return true;
      } catch (error) {
        report("sidebar.navigateToScene", error instanceof Error ? error.message : String(error));
        return false;
      }
    },
  };

  return {
    storage,
    assets,
    audio,
    haptics,
    lifecycle,
    safeArea,
    sidebar,
    shareResult,
    getDiagnostics(): readonly PlatformDiagnostic[] { return diagnostics.slice(); },
  };
}
