import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { registerHooks } from "node:module";

registerHooks({
  resolve(specifier, context, nextResolve) {
    try {
      return nextResolve(specifier, context);
    } catch (error) {
      if (error?.code === "ERR_MODULE_NOT_FOUND" && specifier.startsWith(".") && !specifier.endsWith(".ts")) {
        return nextResolve(specifier + ".ts", context);
      }
      throw error;
    }
  },
});

const { AUDIO_PATHS } = await import("../game/assets/scripts/data/audio-paths.ts");
const { createWebPlatform } = await import("../game/assets/scripts/services/web-platform.ts");

function createFakeAudioFactory(options = {}) {
  const created = [];
  let blocked = Boolean(options.blockFirst);
  const factory = (src) => {
    const element = {
      src,
      loop: false,
      volume: 1,
      currentTime: 0,
      preload: "",
      playCalls: 0,
      pauseCalls: 0,
      listeners: new Map(),
      play() {
        this.playCalls += 1;
        if (blocked) {
          blocked = false;
          return Promise.reject(new Error("NotAllowedError"));
        }
        return Promise.resolve();
      },
      pause() {
        this.pauseCalls += 1;
      },
      addEventListener(type, listener) {
        this.listeners.set(type, listener);
      },
    };
    created.push(element);
    return element;
  };
  return { created, factory };
}

const flush = () => new Promise((resolve) => setImmediate(resolve));

test("Web platform plays looping BGM and retries after a blocked autoplay gesture", async () => {
  const { created, factory } = createFakeAudioFactory({ blockFirst: true });
  let unlock = null;
  const platform = createWebPlatform({
    createAudio: factory,
    addUnlockListeners: (callback) => { unlock = callback; },
  });

  platform.audio.setBgmEnabled(true);
  assert.equal(created.length, 1);
  assert.equal(created[0].src, AUDIO_PATHS.F10);
  assert.equal(created[0].loop, true);
  assert.equal(created[0].volume, 0.35);
  assert.equal(created[0].playCalls, 1);
  assert.equal(typeof unlock, "function");
  await flush();

  unlock();
  await flush();
  assert.equal(created.length, 2, "unlock retries by creating a fresh element inside the gesture");
  assert.equal(created[1].src, AUDIO_PATHS.F10);
  assert.equal(created[1].loop, true);
  assert.equal(created[1].playCalls, 1);
  assert.equal(platform.audioState.bgmPlayCount, 1);

  platform.audio.setBgmEnabled(false);
  assert.equal(created[1].pauseCalls, 1);
  assert.equal(platform.audioState.bgmStopCount, 1);
});

test("Web platform plays mapped SFX once per throttle window and stops them on mute", () => {
  const { created, factory } = createFakeAudioFactory();
  const platform = createWebPlatform({
    createAudio: factory,
    addUnlockListeners: () => {},
  });

  platform.audio.playSfx("brick-break");
  platform.audio.playSfx("brick-break");
  assert.equal(created.length, 1);
  assert.equal(created[0].src, AUDIO_PATHS.F02);
  assert.equal(created[0].loop, false);
  assert.equal(created[0].volume, 0.8);
  assert.equal(created[0].playCalls, 1);
  assert.deepEqual(platform.audioState.sfxIds, ["brick-break"]);

  platform.audio.playSfx("paddle-hit");
  assert.equal(created.length, 2);
  assert.equal(created[1].src, AUDIO_PATHS.F01);

  platform.audio.setBgmEnabled(false);
  assert.equal(created[0].pauseCalls, 1);
  assert.equal(created[1].pauseCalls, 1);
  platform.audio.playSfx("ui-click");
  assert.equal(created.length, 2, "muted platform does not create new audio");
});

test("Web build selects the browser platform when tt is absent", () => {
  const gameSource = fs.readFileSync(new URL("../game/assets/scripts/runtime/GrayboxGame.ts", import.meta.url), "utf8");
  assert.match(gameSource, /import \{ createWebPlatform \} from "\.\.\/services\/web-platform"/);
  assert.match(gameSource, /typeof host\.window !== "undefined" && typeof host\.document !== "undefined"\s*\?\s*createWebPlatform\(\)/);
  assert.match(gameSource, /typeof host\.tt !== "undefined"\s*\?\s*createDouyinPlatform\(\)/);
});
