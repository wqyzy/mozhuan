import test from "node:test";
import assert from "node:assert/strict";
import { COMBAT_BALL_VISUAL_RADIUS, COMBAT_FEEDBACK_PRESETS, COMBAT_PALETTE, combatUsesHitStop, combatUsesShake } from "../game/assets/scripts/data/combat-visuals.ts";
import { BALL_RADIUS } from "../game/assets/scripts/core/simulation.ts";
import { SEMANTIC_COLOR } from "../game/assets/scripts/presentation/theme/semantic.ts";

function luminance(hex) {
  const value = hex.replace("#", "");
  const channels = [0, 2, 4].map((offset) => parseInt(value.slice(offset, offset + 2), 16) / 255);
  const linear = channels.map((channel) => channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4);
  return linear[0] * 0.2126 + linear[1] * 0.7152 + linear[2] * 0.0722;
}

function contrast(a, b) {
  const first = luminance(a);
  const second = luminance(b);
  return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
}

test("combat palette keeps the ball and brick types readable on the workbench background", () => {
  assert.equal(COMBAT_PALETTE.background, SEMANTIC_COLOR["bg.canvas"]);
  assert.equal(COMBAT_PALETTE.ball, "#FFFFFF");
  assert.ok(contrast(COMBAT_PALETTE.ball, COMBAT_PALETTE.background) >= 7);
  assert.ok(contrast(COMBAT_PALETTE.ballRing, COMBAT_PALETTE.background) >= 3);
  for (const brick of Object.values(COMBAT_PALETTE.bricks)) {
    assert.ok(contrast(brick.body, COMBAT_PALETTE.background) >= 3, brick.body);
  }
  assert.ok(contrast(COMBAT_PALETTE.bricks.core.body, COMBAT_PALETTE.background) >= 4.5);
});

test("ball visual radius matches collision radius", () => {
  assert.equal(COMBAT_BALL_VISUAL_RADIUS, BALL_RADIUS);
});

test("comfort and strong feedback share hard particle and trail budgets", () => {
  for (const preset of Object.values(COMBAT_FEEDBACK_PRESETS)) {
    assert.equal(preset.particleCap, 80);
    assert.equal(preset.brickParticles, 3);
    assert.equal(preset.trailNodes, 3);
    assert.ok(preset.trailMaxWidth <= 4);
    assert.ok(preset.trailMaxAlpha <= 0.25);
    assert.equal(preset.hitStop, "core-heavy");
  }
});

test("comfort disables shake while strong feedback stays within two pixels and eighty milliseconds", () => {
  const comfort = COMBAT_FEEDBACK_PRESETS.comfort;
  const strong = COMBAT_FEEDBACK_PRESETS.strong;
  assert.equal(comfort.shakeEnabled, false);
  assert.equal(comfort.maxShakePx, 0);
  assert.equal(comfort.maxShakeMs, 0);
  assert.equal(strong.shakeEnabled, true);
  assert.ok(strong.maxShakePx <= 2);
  assert.ok(strong.maxShakeMs <= 80);
});

test("only core and heavy hits use hit-stop, and only reserved events use shake", () => {
  for (const preset of Object.values(COMBAT_FEEDBACK_PRESETS)) {
    assert.equal(combatUsesHitStop("BRICK_HIT", "normal", preset), false);
    assert.equal(combatUsesHitStop("BRICK_HIT", "eye", preset), false);
    assert.equal(combatUsesHitStop("BRICK_HIT", "rebound", preset), false);
    assert.equal(combatUsesHitStop("BRICK_HIT", "heavy", preset), true);
    assert.equal(combatUsesHitStop("CORE_HIT", undefined, preset), true);
    assert.equal(combatUsesShake("BRICK_HIT", "heavy", preset), false);
    assert.equal(combatUsesShake("BRICK_DESTROYED", "normal", preset), false);
    assert.equal(combatUsesShake("BRICK_DESTROYED", "core", preset), preset.shakeEnabled);
    assert.equal(combatUsesShake("CORE_HIT", undefined, preset), preset.shakeEnabled);
    assert.equal(combatUsesShake("OVERDRIVE_START", undefined, preset), preset.shakeEnabled);
    assert.equal(combatUsesShake("BOSS", undefined, preset), preset.shakeEnabled);
  }
});
