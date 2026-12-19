import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const viewPath = new URL("../game/assets/scripts/presentation/GrayboxView.ts", import.meta.url);
const source = fs.readFileSync(viewPath, "utf8").replace(/\r\n/g, "\n");

function methodSource(name) {
  const start = source.indexOf("  private " + name + "(");
  assert.ok(start >= 0, "missing method " + name);
  const end = source.indexOf("\n  }", start);
  assert.notEqual(end, -1, "missing method end " + name);
  return source.slice(start, end + 4);
}

test("heavy bricks show a bolder double-layer crack and two chips after the first hit", () => {
  const cracks = methodSource("drawCracks");
  assert.match(cracks, /if \(brick\.type === "heavy"\) \{/, "the stronger crack treatment is scoped to heavy bricks");
  assert.match(cracks, /const fissureDark = withAlpha\(new Color\(20, 25, 29\), 0\.98\);/);
  assert.match(cracks, /const fissureLight = withAlpha\(new Color\(255, 247, 228\), 0\.98\);/);
  assert.match(cracks, /g\.lineWidth = coreWidth \+ 2\.6;/, "dark fissure outline wraps the bright crack core");
  assert.match(cracks, /const halfHeight = displayHeight \* 0\.46;/, "main crack spans almost the full brick height");
  const heavyBlock = cracks.slice(cracks.indexOf('if (brick.type === "heavy") {'), cracks.indexOf("      return;"));
  const fissures = [...heavyBlock.matchAll(/strokeFissure\(\[/g)].length;
  assert.ok(fissures >= 5, "first hit draws main crack, two side branches, a damage branch and the chip fractures, got " + fissures);
  assert.match(heavyBlock, /cx - displayWidth \* 0\.4/, "left branch reaches across the brick");
  assert.match(heavyBlock, /cx \+ displayWidth \* 0\.41/, "right branch reaches across the brick");
  assert.match(heavyBlock, /if \(damage > 0\.25\)/, "an extra branch appears as damage grows");
  assert.match(heavyBlock, /x \+ displayWidth - 15, y \+ displayHeight/, "top-right chip grows to 15x11");
  assert.match(heavyBlock, /x \+ 8, y\);\s*\n\s*g\.lineTo\(x, y \+ 7\)/, "bottom-left corner also loses a chunk");
  assert.ok(heavyBlock.indexOf("damage > 0.25") > heavyBlock.indexOf("strokeFissure([\n        [cx + 5"), "the two side branches appear even on the very first hit");
});
