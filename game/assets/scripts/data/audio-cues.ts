// Shared audio cue mapping for the Douyin inner-audio adapter and the Web HTMLAudio adapter.
export const BGM_ASSET_ID = "F10";

export const SFX_ASSET_IDS: ReadonlyMap<string, string> = new Map([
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
