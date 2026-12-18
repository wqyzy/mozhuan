import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const { DISPLAY_SIZE_SPEC } = await import("../game/assets/scripts/presentation/theme/components.ts");
const { BALL_RADIUS, V05_GRID_LAYOUT } = await import("../game/assets/scripts/core/simulation.ts");
const { COMBAT_BALL_VISUAL_RADIUS } = await import("../game/assets/scripts/data/combat-visuals.ts");

const viewPath = new URL("../game/assets/scripts/presentation/GrayboxView.ts", import.meta.url);
const viewSource = readFileSync(viewPath, "utf8").replace(/\r\n/g, "\n");

function methodSource(name) {
  const candidates = ["  " + name + "(", "  private " + name + "("]
    .map((signature) => viewSource.indexOf(signature))
    .filter((index) => index >= 0);
  assert.ok(candidates.length > 0, "missing GrayboxView method " + name);
  const start = Math.min(...candidates);
  const end = viewSource.indexOf("\n  }", start);
  assert.notEqual(end, -1, "missing method end for " + name);
  return viewSource.slice(start, end + 4);
}

function count(text, needle) {
  return text.split(needle).length - 1;
}

test("display spec provides the four ware and two customer production-aligned sizes", () => {
  assert.deepEqual(Object.values(DISPLAY_SIZE_SPEC.ware), [64, 96, 128, 192]);
  assert.deepEqual(Object.values(DISPLAY_SIZE_SPEC.customer), [96, 112]);
  for (const value of [...Object.values(DISPLAY_SIZE_SPEC.ware), ...Object.values(DISPLAY_SIZE_SPEC.customer)]) {
    assert.equal(value % 2, 0, "display size must be even");
    assert.ok(Number.isInteger(value / 2), "production size must be integral");
  }
});

test("brick display is 32x22 and centered inside the unchanged 33x22 collision box", () => {
  const brick = DISPLAY_SIZE_SPEC.brick;
  assert.equal(brick.displayWidth, 32);
  assert.equal(brick.displayHeight, 22);
  assert.equal(brick.collisionWidth, V05_GRID_LAYOUT.width);
  assert.equal(brick.collisionHeight, V05_GRID_LAYOUT.height);
  assert.equal(brick.collisionWidth, 33);
  assert.equal(brick.collisionHeight, 22);
  assert.equal((brick.collisionWidth - brick.displayWidth) / 2, 0.5);
  assert.equal((brick.collisionHeight - brick.displayHeight) / 2, 0);
});

test("both ball states display 18x18 so the ball stays smaller than a brick", () => {
  assert.deepEqual(DISPLAY_SIZE_SPEC.ball, { displayWidth: 18, displayHeight: 18 });
  assert.equal(COMBAT_BALL_VISUAL_RADIUS, 9);
  assert.equal(BALL_RADIUS, 9);
});

test("page mapping matches the approved P07 P08 P16 P17 sizes", () => {
  assert.deepEqual(DISPLAY_SIZE_SPEC.pages.P07, { customer: 112, ware: 192 });
  assert.deepEqual(DISPLAY_SIZE_SPEC.pages.P08, { customer: 96, ware: 96, emptyWare: 128 });
  assert.deepEqual(DISPLAY_SIZE_SPEC.pages.P16, { customer: 112, ware: 192 });
  assert.deepEqual(DISPLAY_SIZE_SPEC.pages.P17, { ware: 96 });
});

test("GrayboxView imports the centralized display spec", () => {
  assert.match(viewSource, /import \{[^}]*DISPLAY_SIZE_SPEC[^}]*\} from "\.\/theme\/components";/);
});

test("P07 order intro uses 112 customer and 192 ware for asset and fallback paths", () => {
  const source = methodSource("showOrderIntro");
  assert.equal(count(source, "DISPLAY_SIZE_SPEC.pages.P07.customer"), 2);
  assert.equal(count(source, "DISPLAY_SIZE_SPEC.pages.P07.ware"), 3);
  assert.doesNotMatch(source, /, 120, 120\)/);
});

test("P08 tool selection uses 96 customer, 96 ware and 128 empty-state ware", () => {
  const source = methodSource("showToolSelect");
  assert.equal(count(source, "DISPLAY_SIZE_SPEC.pages.P08.customer"), 2);
  assert.equal(count(source, "DISPLAY_SIZE_SPEC.pages.P08.ware"), 2);
  assert.equal(count(source, "DISPLAY_SIZE_SPEC.pages.P08.emptyWare"), 2);
  assert.doesNotMatch(source, /, 74, 74\)|, 140, 140\)/);
});

test("P10 battle remains free of customer sprites", () => {
  assert.doesNotMatch(methodSource("showRound") + methodSource("ensureHud"), /V05_CUSTOMER_ASSETS|customer\./);
});

test("P16 scene settlement uses current order ware, 112 customer and the five-item score breakdown", () => {
  const source = methodSource("showSettlement");
  const legacyStart = source.indexOf('    this.makeLabel(result.result === "fail"');
  assert.notEqual(legacyStart, -1);
  const scene = source.slice(0, legacyStart);
  const legacy = source.slice(legacyStart);
  assert.equal(count(scene, "DISPLAY_SIZE_SPEC.pages.P16.ware"), 2);
  assert.equal(count(scene, "DISPLAY_SIZE_SPEC.pages.P16.customer"), 2);
  assert.match(scene, /const settlementWareId = order\.assetId \?\? resolveOrderAssetId\(order\.id\);/);
  assert.match(scene, /this\.makeAssetSprite\(settlementWareId/);
  assert.doesNotMatch(scene, /v05\.result\.success/);
  assert.match(scene, /breakdown\.forEach/);
  assert.match(scene, /sys\.result\.breakdown\.completion/);
  assert.match(scene, /封顶 " \+ COMBO_SCORE_CAP/);
  assert.doesNotMatch(scene, /, 190, 190\)|, 80, 80\)/);
  assert.match(legacy, /this\.drawWareGlyph\(order\.id, 0, 325, 90\)/);
  assert.match(legacy, /this\.uiRoot, -235, 135, 90, 90\)/);
  assert.doesNotMatch(legacy, /DISPLAY_SIZE_SPEC/);
});

test("P17 codex detail uses 96 ware for asset and fallback paths", () => {
  const source = methodSource("renderCodex");
  assert.equal(count(source, "DISPLAY_SIZE_SPEC.pages.P17.ware"), 3);
  assert.doesNotMatch(source, /, -220, -10, 120, 120\)|, -220, -10, 120\)/);
});

test("brick renderer uses the approved 2026-12-09 code-drawn fixed dimensions", () => {
  const source = methodSource("drawV05Brick");
  assert.doesNotMatch(source, /B12_BRICK_ASSETS|dynamicSprite|applySpriteState/);
  assert.match(source, /this\.drawBrickBacking\(brick, revealAlpha\)/);
  assert.match(source, /this\.drawBrick\(brick, revealAlpha\)/);
  for (const name of ["drawBrickBacking", "drawBrick"]) {
    const fallback = methodSource(name);
    assert.match(fallback, /DISPLAY_SIZE_SPEC\.brick/);
    assert.match(fallback, /brick\.x - displayWidth \/ 2/);
    assert.match(fallback, /brick\.y - displayHeight \/ 2/);
  }
});

test("ball renderer keeps the code-drawn radius for default/hot balls and uses B17 skin sprites for equipped balls", () => {
  const source = methodSource("drawBall");
  assert.match(source, /COMBAT_BALL_VISUAL_RADIUS/);
  assert.match(source, /drawPixelBall\(g, ball\.x, ball\.y, COMBAT_BALL_VISUAL_RADIUS/);
  assert.match(source, /B17_BALL_ASSETS\[itemId\]/, "equipped ball skins use their own B17 sprite");
  assert.match(source, /BALL_SKIN_DRAW_SIZE\[itemId \?\? ""\]/, "skin sprites are sized per artwork so the core matches the 18px ball");
  assert.doesNotMatch(source, /DISPLAY_SIZE_SPEC\.ball/);
});

test("Boss core dimensions and homepage layout are outside this size change", () => {
  assert.doesNotMatch(methodSource("drawV05Core"), /DISPLAY_SIZE_SPEC/);
  assert.doesNotMatch(methodSource("showSceneHub"), /DISPLAY_SIZE_SPEC/);
});

test("legacy quick-order lines keep their original 130 customer and default ware sizes", () => {
  const source = methodSource("showQuickStart");
  assert.match(source, /this\.makeAssetSprite\(V05_CUSTOMER_ASSETS\[order\.customerId\], this\.uiRoot, -235, 330, 130, 130\);/);
  assert.match(source, /this\.drawWareGlyph\(order\.id, 0, 330\);/);
  assert.doesNotMatch(source, /DISPLAY_SIZE_SPEC/);
});
