import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const viewSource = fs.readFileSync(new URL("../game/assets/scripts/presentation/GrayboxView.ts", import.meta.url), "utf8").replace(/\r\n/g, "\n");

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

test("shop removes the sound settings button and keeps only the two requested bottom actions", () => {
  const source = methodSource("showShop");
  assert.doesNotMatch(source, /sys\.shop\.settings|SHOW_SETTINGS/);
  assert.match(source, /sys\.shop\.codex/);
  assert.match(source, /sys\.shop\.next/);
  const codex = source.match(/sys\.shop\.codex[^\n]*?, 0, (-?\d+), 460, 78/);
  const next = source.match(/sys\.shop\.next[^\n]*?, 0, (-?\d+), 460, 82/);
  assert.ok(codex && next, "bottom actions keep their shared width and distinct heights");
  assert.ok(Number(next[1]) < Number(codex[1]), "continue orders is below codex");
});

test("shop tool frame moves up and all four tool rows stay inside it", () => {
  const source = methodSource("showShop");
  const panel = source.match(/makePanel\(this\.uiRoot, 0, (-?\d+), 620, 560/);
  assert.ok(panel, "tool frame exists");
  assert.ok(Number(panel[1]) >= 0, "tool frame moves above the old vertical center");
  assert.match(source, /makeLabel\(MVP_TEXT\["sys\.shop\.tools"\], 0, 235/);
  assert.match(source, /makeButton\("", 0, 150 - index \* 100, 532, 104/);
  const panelTop = Number(panel[1]) + 280;
  const panelBottom = Number(panel[1]) - 280;
  for (const y of [150, 50, -50, -150]) {
    assert.ok(y + 52 <= panelTop && y - 52 >= panelBottom, "tool row stays inside frame");
  }
});

test("homepage exposes the existing gameplay guide beside the primary scene action", () => {
  assert.match(viewSource, /primary: \{ x: 40, y: 453, width: 184, height: 48 \}/);
  assert.match(viewSource, /guide: \{ x: 232, y: 453, width: 88, height: 48 \}/);
  const source = methodSource("showSceneHub");
  assert.match(source, /p02ScreenRect\(P02_HOMEPAGE_LAYOUT\.guide\)/);
  assert.match(source, /makeButton\(MVP_TEXT\["sys\.guide\.title"\], guide\.x, guide\.y, guide\.width, guide\.height, \(\) => this\.command\(\{ type: "SHOW_GUIDE" \}\), false, 18\)/);
  assert.ok(source.indexOf("P02_HOMEPAGE_LAYOUT.guide") < source.indexOf("const shortcut ="), "guide is drawn before bottom shortcuts");
});

test("ancient temple artwork crop moves up without changing other scenes", () => {
  const source = methodSource("makeSceneCard");
  assert.match(source, /const artworkCropY = card\.id === "ancient-temple" \? 152 : 180;/);
  assert.match(source, /makeP02CroppedFrame\(sceneFrame, 520, 480, \{ x: 0, y: artworkCropY, width: 720, height: 665 \}\)/);
  assert.match(source, /makeAssetSprite\(sceneAssetId, node, 0, 60, 520, 480\)/);
});
