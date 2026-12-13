import test from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";

// Cocos 源码使用无扩展名导入；Node 22 测试运行时在测试内补 .ts 解析，不改游戏源码。
registerHooks({
  resolve(specifier, context, nextResolve) {
    try {
      return nextResolve(specifier, context);
    } catch (error) {
      if (specifier.startsWith(".") && !specifier.endsWith(".ts")) {
        return nextResolve(specifier + ".ts", context);
      }
      throw error;
    }
  },
});

const { FURNACE_CITY_PALETTE, PIXEL_PALETTE, PIXEL_SPACE, PIXEL_FONT, PIXEL_RADIUS, PIXEL_STROKE } =
  await import("../game/assets/scripts/presentation/theme/tokens.ts");
const { SEMANTIC_COLOR, V3_SEMANTIC_COLOR } =
  await import("../game/assets/scripts/presentation/theme/semantic.ts");
const { BUTTON_SIZE_SPEC, COMPONENT_SPEC, resolveUiSliceInsets } =
  await import("../game/assets/scripts/presentation/theme/components.ts");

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

test("v3 palette preserves legacy colors and exposes the 23 documented required colors", () => {
  // 主库 5.3 实际只有 20 个唯一界面色 + 3 个新增场景色；不得补造方案计数缺口。
  const requiredV3 = {
    paper: "#F3E6C8", paperShade: "#E2D2AE", paperDeep: "#C9B48A",
    wood: "#8A6244", woodDark: "#5C3F2A", woodDeepest: "#3A281C",
    ink: "#383846", inkSoft: "#5E5A58", inkOnDark: "#FFF7E8",
    ember: "#D97836", emberLight: "#F2A33A", emberGlow: "#FFE2A3", emberDark: "#A8522A",
    cinnabar: "#C46B4E", jade: "#4E8E8D", jadeLight: "#5AB6B3", moss: "#76B46D",
    locked: "#9A9488", lockedBg: "#C4BFAE", shadow: "#2A2018",
    sceneTemple: "#4D6D8A", sceneFarm: "#60AB63", sceneDock: "#47ABA9",
  };
  assert.equal(Object.keys(requiredV3).length, 23);
  assert.equal(Object.keys(FURNACE_CITY_PALETTE).length, 23);
  for (const [key, value] of Object.entries(requiredV3)) {
    assert.equal(FURNACE_CITY_PALETTE[key], value, 'v3 palette mismatch: ' + key);
  }
  assert.equal(PIXEL_PALETTE.canvas, "#0E2226");
  assert.equal(PIXEL_PALETTE.panel, "#102428");
  assert.equal(PIXEL_PALETTE.copper, "#B9532B");
  assert.equal(SEMANTIC_COLOR["bg.canvas"], PIXEL_PALETTE.canvas);
});

test("v3 semantic keys map the documented UI roles without replacing legacy keys", () => {
  const required = [
    "v3.surface.paper", "v3.frame.woodDark", "v3.text.primary", "v3.text.onDark",
    "v3.action.primary", "v3.action.primaryHighlight", "v3.action.primaryShadow",
    "v3.state.danger", "v3.state.success", "v3.state.complete", "v3.state.disabledSurface",
    "v3.fx.shadow", "v3.scene.temple", "v3.scene.farm", "v3.scene.dock",
  ];
  for (const key of required) {
    assert.equal(typeof V3_SEMANTIC_COLOR[key], "string", 'missing semantic ' + key);
    assert.ok(Object.values(FURNACE_CITY_PALETTE).includes(V3_SEMANTIC_COLOR[key]));
  }
  assert.equal(V3_SEMANTIC_COLOR["v3.surface.paper"], FURNACE_CITY_PALETTE.paper);
  assert.equal(V3_SEMANTIC_COLOR["v3.action.primary"], FURNACE_CITY_PALETTE.ember);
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
  assert.equal(COMPONENT_SPEC.screen.minTouchTarget, 40);
  assert.equal(COMPONENT_SPEC.screen.minTouchTargetScreen, 80);
  assert.equal(COMPONENT_SPEC.screen.minTouchTargetScreen, COMPONENT_SPEC.screen.minTouchTarget * 2);
  assert.equal(COMPONENT_SPEC.screen.iconTouchTargetScreen, 96);
  assert.equal(COMPONENT_SPEC.screen.iconTouchTarget, 48);
});

test("button size variants keep icon, text and gap proportional", () => {
  assert.equal(BUTTON_SIZE_SPEC.md.fontSize, 24);
  assert.equal(BUTTON_SIZE_SPEC.md.iconSize, 48);
  assert.equal(BUTTON_SIZE_SPEC.md.gap, 12);
  assert.ok(BUTTON_SIZE_SPEC.lg.iconSize >= BUTTON_SIZE_SPEC.md.iconSize);
  assert.ok(BUTTON_SIZE_SPEC.md.iconSize > BUTTON_SIZE_SPEC.dock.iconSize);
  assert.ok(BUTTON_SIZE_SPEC.lg.fontSize >= BUTTON_SIZE_SPEC.dock.fontSize);
  assert.equal(BUTTON_SIZE_SPEC.dock.fontSize, 24);
  assert.ok(BUTTON_SIZE_SPEC.lg.gap > BUTTON_SIZE_SPEC.dock.gap);
  assert.ok(BUTTON_SIZE_SPEC.dock.paddingX < BUTTON_SIZE_SPEC.lg.paddingX);
});

test("UI slice insets preserve panels, buttons and legacy nine-patch assets", () => {
  assert.deepEqual(resolveUiSliceInsets("v05.ui.card"), [24, 24, 24, 24]);
  assert.deepEqual(resolveUiSliceInsets("v05.ui.button.primary"), [12, 16, 12, 16]);
  assert.deepEqual(resolveUiSliceInsets("v05.ui.badge.nameplate"), [12, 16, 12, 16]);
  assert.ok(resolveUiSliceInsets("v05.ui.panel.main").every((value) => value > 0));
  assert.deepEqual(resolveUiSliceInsets("v05.ui.panel.main.compact"), [12, 16, 12, 16]);
  assert.ok(resolveUiSliceInsets("v05.ui.panel.combat-hud").every((value) => value > 0));
  assert.equal(resolveUiSliceInsets("v05.ware.denggou"), null);
});

test("A direction text and actions meet contrast thresholds", () => {
  assert.ok(contrast(SEMANTIC_COLOR["text.primary"], SEMANTIC_COLOR["surface.panel"]) >= 4.5);
  assert.ok(contrast(SEMANTIC_COLOR["text.secondary"], SEMANTIC_COLOR["surface.panel"]) >= 4.5);
  assert.ok(contrast(SEMANTIC_COLOR["action.primaryText"], SEMANTIC_COLOR["action.primary"]) >= 4.5);
  assert.ok(contrast(SEMANTIC_COLOR["state.danger"], SEMANTIC_COLOR["surface.panel"]) >= 3);
});
