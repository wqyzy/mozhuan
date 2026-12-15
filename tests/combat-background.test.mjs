import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { V05_FALLBACK_SPRITES, V05_RESOURCE_PATHS } from "../game/assets/scripts/data/asset-manifest.ts";

const ROOT = new URL("../", import.meta.url);
const viewSource = fs.readFileSync(new URL("game/assets/scripts/presentation/GrayboxView.ts", ROOT), "utf8");

function methodSource(name) {
  const privateStart = viewSource.indexOf(`  private ${name}(`);
  const publicStart = viewSource.indexOf(`  ${name}(`);
  const start = privateStart >= 0 ? privateStart : publicStart;
  assert.notEqual(start, -1, `missing method ${name}`);
  let depth = 0;
  for (let index = viewSource.indexOf("{", start); index < viewSource.length; index++) {
    if (viewSource[index] === "{") depth++;
    else if (viewSource[index] === "}" && --depth === 0) return viewSource.slice(start, index + 1);
  }
  throw new Error(`unclosed method ${name}`);
}

function methodText(name) {
  return methodSource(name);
}

test("combat background is back on the pure-color grid and the generated night backdrop is not registered", () => {
  assert.equal(V05_RESOURCE_PATHS["v05.bg.battle"], "v0.5/backgrounds/d02-720x1280");
  assert.equal(V05_RESOURCE_PATHS["v05.bg.battle.forgeNight"], undefined);
  assert.equal(V05_FALLBACK_SPRITES["v05.bg.battle.forgeNight"], undefined);
});

test("battle rendering uses only the pure-color code-drawn backdrop again", () => {
  const render = methodText("render");
  assert.match(render, /this\.currentBackgroundId = "v05\.bg\.battle"/);
  assert.doesNotMatch(render, /forgeNight/);
  const draw = methodText("drawBackground");
  assert.doesNotMatch(draw, /forgeNight/);
  assert.match(draw, /if \(this\.currentBackgroundId === "v05\.bg\.battle"\)/);
  assert.match(draw, /this\.backgroundSprite\.node\.active = false/);
  assert.match(draw, /this\.whitehotSprite\.node\.active = false/);
  assert.match(draw, /g\.fillColor = colorFromHex\(COMBAT_PALETTE\.background\)/);
  assert.match(draw, /g\.fillRect\(-360, -640, 720, 1280\)/);
});
