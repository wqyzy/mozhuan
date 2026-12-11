import test from "node:test";
import assert from "node:assert/strict";
import { PIXEL_PALETTE, PIXEL_SPACE, PIXEL_FONT, PIXEL_RADIUS, PIXEL_STROKE } from "../game/assets/scripts/presentation/theme/tokens.ts";
import { SEMANTIC_COLOR } from "../game/assets/scripts/presentation/theme/semantic.ts";
import { BUTTON_SIZE_SPEC, COMPONENT_SPEC } from "../game/assets/scripts/presentation/theme/components.ts";

function rgb(hex) {
  const value = hex.replace("#", "");
  return [0, 2, 4].map((offset) => parseInt(value.slice(offset, offset + 2), 16));
}

function luminance(hex) {
  const channels = rgb(hex).map((value) => {
    const normalized = value / 255;
    return normalized <= 0.03928 ? normalized / 12.92 : ((normalized + 0.055) / 1.055) ** 2.4;
  });
  return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
}

function contrast(a, b) {
  const first = luminance(a);
  const second = luminance(b);
  return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
}

test("pixel theme exposes the required primitive groups", () => {
  for (const key of ["canvas", "panel", "raised", "copper", "copperDark", "gold", "teal", "ink", "muted", "danger", "disabled"]) {
    assert.equal(typeof PIXEL_PALETTE[key], "string", `missing palette ${key}`);
  }
  assert.ok(PIXEL_SPACE.xs > 0 && PIXEL_SPACE.md > PIXEL_SPACE.xs);
  assert.ok(PIXEL_FONT.minimum >= 16);
  assert.ok(PIXEL_RADIUS.panel >= 0);
  assert.ok(PIXEL_STROKE.thick >= PIXEL_STROKE.medium);
});

test("semantic colors map every UI role", () => {
  const required = [
    "bg.canvas", "surface.panel", "surface.raised", "text.primary", "text.secondary",
    "action.primary", "action.primaryText", "action.secondary", "action.secondaryText",
    "state.danger", "state.warning", "state.success", "state.selected", "state.disabled",
    "fx.overdrive", "fx.boss"
  ];
  for (const key of required) assert.equal(typeof SEMANTIC_COLOR[key], "string", `missing semantic ${key}`);
});

test("component specs stay within readable and tappable bounds", () => {
  assert.ok(COMPONENT_SPEC.button.minHeight >= 88);
  assert.ok(COMPONENT_SPEC.button.paddingX >= 24);
  assert.ok(COMPONENT_SPEC.label.minFontSize >= 16);
  assert.ok(COMPONENT_SPEC.panel.stroke >= 2);
  assert.ok(COMPONENT_SPEC.dock.itemHeight >= 80);
});

test("button size variants keep icon, text and gap proportional", () => {
  assert.ok(BUTTON_SIZE_SPEC.lg.iconSize > BUTTON_SIZE_SPEC.md.iconSize);
  assert.ok(BUTTON_SIZE_SPEC.md.iconSize > BUTTON_SIZE_SPEC.dock.iconSize);
  assert.ok(BUTTON_SIZE_SPEC.lg.fontSize > BUTTON_SIZE_SPEC.dock.fontSize);
  assert.ok(BUTTON_SIZE_SPEC.lg.gap > BUTTON_SIZE_SPEC.dock.gap);
  assert.ok(BUTTON_SIZE_SPEC.dock.paddingX < BUTTON_SIZE_SPEC.lg.paddingX);
});

test("A direction text and actions meet contrast thresholds", () => {
  assert.ok(contrast(SEMANTIC_COLOR["text.primary"], SEMANTIC_COLOR["surface.panel"]) >= 4.5);
  assert.ok(contrast(SEMANTIC_COLOR["text.secondary"], SEMANTIC_COLOR["surface.panel"]) >= 4.5);
  assert.ok(contrast(SEMANTIC_COLOR["action.primaryText"], SEMANTIC_COLOR["action.primary"]) >= 4.5);
  assert.ok(contrast(SEMANTIC_COLOR["state.danger"], SEMANTIC_COLOR["surface.panel"]) >= 3);
});
