import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { getCoreVisualState } from "../game/assets/scripts/core/simulation.ts";

const viewSource = readFileSync(new URL("../game/assets/scripts/presentation/GrayboxView.ts", import.meta.url), "utf8");
const pixelUiSource = readFileSync(new URL("../game/assets/scripts/presentation/components/PixelUI.ts", import.meta.url), "utf8");

function method(source, name) {
  const start = source.indexOf("  private " + name + "(");
  assert.ok(start >= 0, "missing method " + name);
  const bodyStart = source.indexOf("{", source.indexOf("): void {", start));
  let depth = 0;
  for (let i = bodyStart; i < source.length; i++) {
    if (source[i] === "{") depth++;
    else if (source[i] === "}") {
      depth--;
      if (depth === 0) return source.slice(start, i + 1);
    }
  }
  throw new Error("unterminated method " + name);
}

test("core visual state has exactly three stages: intact, cracked and shattered", () => {
  const intact = getCoreVisualState(11, 11, false);
  assert.deepEqual(intact, { stage: "intact", hits: 0, maxHp: 11, damage: 0 });
  const firstHit = getCoreVisualState(10, 11, false);
  assert.equal(firstHit.stage, "cracked");
  assert.equal(firstHit.hits, 1);
  assert.ok(Math.abs(firstHit.damage - 1 / 11) < 1e-9);
  const half = getCoreVisualState(5, 10, false);
  assert.equal(half.stage, "cracked");
  assert.equal(half.hits, 5);
  assert.equal(half.damage, 0.5);
  const lastPoint = getCoreVisualState(1, 11, false);
  assert.equal(lastPoint.stage, "cracked");
  const shattered = getCoreVisualState(0, 11, false);
  assert.equal(shattered.stage, "shattered");
  assert.equal(shattered.hits, 11);
  assert.equal(shattered.damage, 1);
  assert.equal(getCoreVisualState(3, 11, true).stage, "shattered", "defeated flag forces shattered state");
  assert.equal(getCoreVisualState(0, 0, false).stage, "intact", "legacy orders without core stay intact");
  assert.equal(getCoreVisualState(-5, 10, false).stage, "shattered");
  assert.equal(getCoreVisualState(Number.NaN, 10, false).stage, "intact");
});

test("core is drawn as a title-style lava fireball with flame ring, rock plates and swirl", () => {
  assert.match(pixelUiSource, /export interface CoreDrawOptions/);
  assert.match(pixelUiSource, /stage\?: "intact" \| "cracked" \| "shattered"/);
  assert.match(pixelUiSource, /CORE_CRACK_PATHS/);
  assert.match(pixelUiSource, /function drawCoreFlameRing/);
  assert.match(pixelUiSource, /function drawLavaCoreBody/);
  assert.match(pixelUiSource, /function drawShatteredCore/);
  assert.match(pixelUiSource, /const plateCount = 7/);
  assert.match(pixelUiSource, /const layerTongues = \[10, 9, 7\] as const/);
  assert.match(pixelUiSource, /visibleCracks = Math\.min\(CORE_CRACK_PATHS\.length, 2 \+ Math\.floor\(clampCoreUnit\(damage\) \* 3\.4\)\)/);
});

test("combat view draws the new core fireball sprite with ware icon, rotating halo and crack overlay", () => {
  const drawCore = method(viewSource, "drawV05Core");
  assert.match(drawCore, /getCoreVisualState\(coreHp, coreMaxHp, defeated\)/);
  assert.match(drawCore, /this\.assets\.getSprite\("v05\.core\.fireball"\)/);
  assert.match(drawCore, /this\.applySpriteState\(this\.coreFireballSprite, coreFrame, core\.x, core\.y, 94 \* pulse, 94 \* pulse, 1\)/);
  assert.match(drawCore, /this\.drawCoreHalo\(g, core\.x, core\.y, visual\.stage === "cracked" \? 0\.82 : 1\)/);
  assert.match(drawCore, /this\.currentCoreAssetId/);
  assert.match(drawCore, /this\.applySpriteState\(this\.coreWareSprite, wareFrame, core\.x, core\.y, 46, 46, 1\)/);
  assert.match(drawCore, /drawCoreCrackOverlay\(fg, core\.x, core\.y, 39, visual\.damage, this\.visualTime\)/);
  assert.match(drawCore, /stage: "shattered"/);
  assert.match(drawCore, /shatter: clamp01\(this\.coreShatterMs \/ CORE_SHATTER_MS\)/);
  const halo = method(viewSource, "drawCoreHalo");
  assert.match(halo, /g\.arc\(x, y, arc\.radius/, "halo arcs rotate around the core");
  assert.match(halo, /t \* arc\.speed/, "halo rotation follows visual time");
  assert.match(viewSource, /const CORE_SHATTER_MS = 1100;/);
  const destroyHandler = viewSource.slice(viewSource.indexOf('case "BRICK_DESTROYED":'), viewSource.indexOf('case "PADDLE_HIT":'));
  assert.match(destroyHandler, /event\.brickType === "core"/);
  assert.match(destroyHandler, /this\.coreShatterMs = CORE_SHATTER_MS/);
  assert.match(viewSource, /this\.coreShatterMs = Math\.max\(0, this\.coreShatterMs - step \* 1000\)/);
});
