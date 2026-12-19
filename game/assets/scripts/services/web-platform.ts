import { AUDIO_PATHS } from "../data/audio-paths";
import { BGM_ASSET_ID, SFX_ASSET_IDS } from "../data/audio-cues";
import { createLocalPlatform, type LocalPlatform, type LocalPlatformOptions } from "./local-platform";
import type { AudioPort } from "./platform-port";

export interface WebAudioElementLike {
  src: string;
  loop: boolean;
  volume: number;
  currentTime?: number;
  preload?: string;
  paused?: boolean;
  play?: () => Promise<void> | void;
  pause?: () => void;
  addEventListener?: (type: string, listener: () => void) => void;
}

export interface WebPlatformOptions extends LocalPlatformOptions {
  /** Override audio element creation for tests. */
  createAudio?: (src: string) => WebAudioElementLike | null;
  /** Override how the one-time browser autoplay unlock listeners are registered. */
  addUnlockListeners?: (unlock: () => void) => void;
}

const BGM_VOLUME = 0.35;
const SFX_VOLUME = 0.8;
const SFX_THROTTLE_MS = 40;
const UNLOCK_RETRY_GAP_MS = 400;
const UNLOCK_EVENTS = ["pointerdown", "touchstart", "keydown", "click"];

type BrowserAudioScope = {
  Audio?: new () => WebAudioElementLike;
  document?: { createElement?: (tagName: string) => WebAudioElementLike };
  addEventListener?: (type: string, listener: () => void, options?: unknown) => void;
};

function defaultCreateAudio(src: string): WebAudioElementLike | null {
  const scope = globalThis as unknown as BrowserAudioScope;
  let element: WebAudioElementLike | null = null;
  try {
    if (typeof scope.Audio === "function") element = new scope.Audio();
    else if (scope.document && typeof scope.document.createElement === "function") element = scope.document.createElement("audio");
  } catch {
    return null;
  }
  if (!element) return null;
  element.src = src;
  return element;
}

function defaultAddUnlockListeners(unlock: () => void): void {
  const scope = globalThis as unknown as BrowserAudioScope;
  if (typeof scope.addEventListener !== "function") return;
  for (const type of UNLOCK_EVENTS) {
    try {
      scope.addEventListener(type, unlock, { capture: true, passive: true });
    } catch {
      // Missing event targets just mean the browser will retry on the next gesture.
    }
  }
}

function isThenable(value: unknown): value is Promise<void> {
  return typeof value === "object" && value !== null && typeof (value as { then?: unknown }).then === "function";
}

/**
 * Browser adapter: real HTMLAudio playback (BGM loop + combat SFX) on top of the
 * local platform's storage/haptics/lifecycle. Browsers may block audio until the
 * first user gesture, so BGM retries on the next pointer/touch/key gesture.
 */
export function createWebPlatform(options: WebPlatformOptions = {}): LocalPlatform {
  const base = createLocalPlatform(options);
  const createAudio = options.createAudio ?? defaultCreateAudio;
  const addUnlockListeners = options.addUnlockListeners ?? defaultAddUnlockListeners;
  const activeSfx = new Set<WebAudioElementLike>();
  const sfxLastPlayedAt = new Map<string, number>();
  let soundEnabled = true;
  let bgmWanted = false;
  let bgmPlaying = false;
  let bgmPendingUnlock = false;
  let bgmElement: WebAudioElementLike | null = null;
  let bgmAttemptToken = 0;
  let lastUnlockAttemptAt = 0;
  let unlockListenersBound = false;

  const stopSfx = (): void => {
    for (const element of Array.from(activeSfx)) {
      try {
        element.pause?.();
      } catch {
        // A finished or detached audio element can be ignored.
      }
    }
    activeSfx.clear();
    sfxLastPlayedAt.clear();
  };

  const stopBgm = (): void => {
    bgmAttemptToken += 1;
    bgmPendingUnlock = false;
    bgmPlaying = false;
    if (!bgmElement) return;
    try {
      bgmElement.pause?.();
    } catch {
      // Ignore pause failures while sound is being switched off.
    }
    if (typeof bgmElement.currentTime === "number") {
      try {
        bgmElement.currentTime = 0;
      } catch {
        // Some browsers disallow seeking before metadata is ready.
      }
    }
  };

  const attemptBgm = (recreateInsideGesture: boolean): void => {
    if (!soundEnabled || !bgmWanted || bgmPlaying) return;
    if (recreateInsideGesture && bgmElement) {
      // Re-create the media element inside the user gesture for strict mobile autoplay rules.
      try {
        bgmElement.pause?.();
      } catch {
        // Best-effort cleanup of the blocked element.
      }
      bgmElement = null;
    }
    if (!bgmElement) {
      const src = AUDIO_PATHS[BGM_ASSET_ID];
      if (!src) return;
      bgmElement = createAudio(src);
      if (!bgmElement) return;
      bgmElement.src = src;
      bgmElement.loop = true;
      bgmElement.volume = BGM_VOLUME;
      try {
        bgmElement.preload = "auto";
      } catch {
        // Preload is a hint only.
      }
    }
    const element = bgmElement;
    const token = ++bgmAttemptToken;
    bgmPendingUnlock = true;
    let result: Promise<void> | void;
    try {
      result = element.play?.();
    } catch {
      bgmPlaying = false;
      bgmPendingUnlock = true;
      return;
    }
    if (isThenable(result)) {
      result.then(() => {
        if (token !== bgmAttemptToken || element !== bgmElement || !bgmWanted) return;
        bgmPlaying = true;
        bgmPendingUnlock = false;
      }, () => {
        if (token !== bgmAttemptToken || element !== bgmElement) return;
        bgmPlaying = false;
        bgmPendingUnlock = true;
      });
      return;
    }
    bgmPlaying = true;
    bgmPendingUnlock = false;
  };

  const bindUnlockListeners = (): void => {
    if (unlockListenersBound) return;
    unlockListenersBound = true;
    addUnlockListeners(() => {
      if (!bgmWanted || bgmPlaying) return;
      const now = Date.now();
      if (now - lastUnlockAttemptAt < UNLOCK_RETRY_GAP_MS) return;
      lastUnlockAttemptAt = now;
      attemptBgm(true);
    });
  };

  const audio: AudioPort = {
    playSfx(id: string): void {
      if (!soundEnabled) return;
      const assetId = SFX_ASSET_IDS.get(id);
      if (!assetId) return;
      const now = Date.now();
      const lastPlayedAt = sfxLastPlayedAt.get(id);
      if (lastPlayedAt !== undefined && now - lastPlayedAt < SFX_THROTTLE_MS) return;
      const src = AUDIO_PATHS[assetId];
      if (!src) return;
      sfxLastPlayedAt.set(id, now);
      base.audio.playSfx(id);
      const element = createAudio(src);
      if (!element) return;
      element.src = src;
      element.loop = false;
      element.volume = SFX_VOLUME;
      activeSfx.add(element);
      element.addEventListener?.("ended", () => {
        activeSfx.delete(element);
      });
      try {
        const result = element.play?.();
        if (isThenable(result)) result.catch(() => {});
      } catch {
        activeSfx.delete(element);
      }
    },
    setBgmEnabled(enabled: boolean): void {
      base.audio.setBgmEnabled(enabled);
      soundEnabled = enabled;
      bgmWanted = enabled;
      if (!enabled) {
        stopBgm();
        stopSfx();
        return;
      }
      bindUnlockListeners();
      attemptBgm(false);
    },
  };

  return { ...base, audio };
}
