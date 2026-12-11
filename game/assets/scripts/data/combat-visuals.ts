export const COMBAT_BALL_VISUAL_RADIUS = 12;

export const COMBAT_PALETTE = {
  background: "#0E2226",
  grid: "#213A3E",
  ball: "#FFFFFF",
  ballOutline: "#07181B",
  ballRing: "#58B7AA",
  ballHotRing: "#F0C568",
  bricks: {
    normal: { body: "#D89B4A", highlight: "#F2C46D", edge: "#5A351F" },
    heavy: { body: "#B7C0C4", highlight: "#E0E6E8", edge: "#4A545A" },
    eye: { body: "#E76F51", highlight: "#FFB38A", edge: "#7A2E24" },
    rebound: { body: "#2AA7A0", highlight: "#7FE3DC", edge: "#164E55" },
    shield: { body: "#5F82A3", highlight: "#8FB6D9", edge: "#243A4D" },
    core: { body: "#FFD166", highlight: "#FFF3C4", edge: "#8A4B16" },
  },
} as const;

export interface CombatFeedbackPreset {
  shakeEnabled: boolean;
  maxShakePx: number;
  maxShakeMs: number;
  hitStop: "core-heavy";
  particleCap: number;
  brickParticles: number;
  trailNodes: number;
  trailMaxWidth: number;
  trailMaxAlpha: number;
  brickFlashAlpha: number;
}

export type CombatFeedbackEvent = "BRICK_HIT" | "BRICK_DESTROYED" | "CORE_HIT" | "BUMPER_HIT" | "OVERDRIVE_START" | "BOSS";

export function combatUsesHitStop(event: CombatFeedbackEvent, brickType: string | undefined, preset: CombatFeedbackPreset): boolean {
  return preset.hitStop === "core-heavy" && (event === "CORE_HIT" || event === "BRICK_HIT" && brickType === "heavy");
}

export function combatUsesShake(event: CombatFeedbackEvent, brickType: string | undefined, preset: CombatFeedbackPreset): boolean {
  return preset.shakeEnabled && (
    event === "CORE_HIT"
    || event === "BRICK_DESTROYED" && brickType === "core"
    || event === "OVERDRIVE_START"
    || event === "BOSS"
  );
}

export const COMBAT_FEEDBACK_PRESETS: Readonly<Record<"comfort" | "strong", CombatFeedbackPreset>> = {
  comfort: {
    shakeEnabled: false,
    maxShakePx: 0,
    maxShakeMs: 0,
    hitStop: "core-heavy",
    particleCap: 80,
    brickParticles: 3,
    trailNodes: 3,
    trailMaxWidth: 4,
    trailMaxAlpha: 0.25,
    brickFlashAlpha: 0.35,
  },
  strong: {
    shakeEnabled: true,
    maxShakePx: 2,
    maxShakeMs: 80,
    hitStop: "core-heavy",
    particleCap: 80,
    brickParticles: 3,
    trailNodes: 3,
    trailMaxWidth: 4,
    trailMaxAlpha: 0.25,
    brickFlashAlpha: 0.5,
  },
};
