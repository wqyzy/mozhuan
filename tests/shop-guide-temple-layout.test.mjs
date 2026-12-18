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

test("shop tool frame holds all eight taller tool rows in a masked, scrollable viewport", () => {
  const source = methodSource("showShop");
  const panel = source.match(/makePanel\(this\.uiRoot, 0, (\d+), 620, (\d+), 226\)/);
  assert.ok(panel, "tool frame exists");
  assert.equal(Number(panel[1]), 70);
  assert.equal(Number(panel[2]), 700);
  assert.match(source, /makeLabel\(MVP_TEXT\["sys\.shop\.tools"\], 0, 384, 30, UI_COLOR\.text, 560, 40\)/);
  assert.match(source, /new Node\("ShopToolViewport"\)/);
  assert.match(source, /const mask = viewport\.addComponent\(MaskComponent\);\n    mask\.type = MaskComponent\.Type\.GRAPHICS_RECT;/);
  assert.match(source, /const row = this\.makeButton\("", 0, 0, scrollSpec\.rowWidth, scrollSpec\.rowHeight, \(\) => this\.command\(\{ type: "UNLOCK_TOOL", toolId: tool\.id \}\), false, 18, owned \|\| !affordable, undefined, undefined, "card"\);/);
  assert.match(source, /row\.parent = content;/);
  assert.match(source, /row\.setPosition\(0, -\(scrollSpec\.rowHeight \/ 2 \+ index \* rowPitch\), 0\);/);
  assert.match(source, /this\.drawToolScrollIndicator\(indicatorGraphics, scrollSpec\.viewport\.height, contentHeight, 0\)/);
  const layout = viewSource.match(/const SHOP_TOOL_SCROLL = \{([\s\S]*?)\} as const;/)?.[1] ?? "";
  assert.match(layout, /viewport: \{ x: 0, y: 38, width: 580, height: 596 \}/);
  assert.match(layout, /rowWidth: 532,/);
  assert.match(layout, /rowHeight: 94,/);
  assert.match(layout, /rowGap: 12,/);
  const viewportTop = 38 + 596 / 2;
  const viewportBottom = 38 - 596 / 2;
  const contentHeight = 8 * 94 + 7 * 12;
  const panelBottom = 70 - 350;
  assert.ok(viewportTop <= 384 - 20 - 12, "viewport starts below the tools heading");
  assert.ok(viewportBottom >= panelBottom + 8, "viewport stays inside the dialog");
  assert.ok(contentHeight > 596, "eight taller rows overflow the viewport so the list scrolls");
  assert.ok(94 >= 90, "each tool row is noticeably taller than the old 68px row");
  assert.ok(Math.abs(viewportTop + (contentHeight - 596) - contentHeight - viewportBottom) < 0.01, "scrolled to max offset the last row bottom aligns with the viewport bottom");
});

test("shop tool list scrolls by vertical drag on the viewport, cancels row clicks and resets on screen change", () => {
  const shop = methodSource("showShop");
  assert.match(shop, /viewport\.on\(Input\.EventType\.TOUCH_START, \(event: any\) => this\.onShopScrollStart\(event\), this\);/);
  assert.match(shop, /viewport\.on\(Input\.EventType\.TOUCH_MOVE, \(event: any\) => this\.onShopScrollMove\(event\), this\);/);
  assert.match(shop, /viewport\.on\(Input\.EventType\.TOUCH_END, \(\) => this\.onShopScrollEnd\(\), this\);/);
  const start = methodSource("onShopScrollStart");
  const move = methodSource("onShopScrollMove");
  const end = methodSource("onShopScrollEnd");
  const tick = methodSource("tick");
  assert.match(start, /scroll\.dragging = true;/);
  assert.match(start, /scroll\.startY = this\.toWorldY\(event\);/);
  assert.match(start, /scroll\.startOffset = scroll\.offset;/);
  assert.match(move, /if \(!scroll \|\| !scroll\.dragging \|\| this\.paused\) return;/);
  assert.match(move, /const total = y - scroll\.startY;/);
  assert.match(move, /Math\.abs\(total\) > 8/);
  assert.match(move, /this\.resetPressedButtons\(\);/);
  assert.match(move, /this\.applyToolScroll\(next\);/);
  assert.match(end, /scroll\.dragging = false;/);
  assert.match(tick, /if \(this\.toolScroll && !this\.toolScroll\.dragging && Math\.abs\(this\.toolScroll\.velocity\) > 6\)/);
  const clear = methodSource("clearUI");
  assert.match(clear, /this\.toolScroll = null;/);
  const apply = methodSource("applyToolScroll");
  assert.match(apply, /scroll\.offset = Math\.max\(0, Math\.min\(scroll\.maxOffset, offset\)\);/);
  assert.match(apply, /scroll\.content\.setPosition\(0, scroll\.viewportHalf \+ scroll\.offset, 0\);/);
});

test("gameplay guide moves from the scene hub to the title homepage under start business", () => {
  assert.match(viewSource, /primary: \{ x: 45, y: 472, width: 270, height: 48 \}/);
  assert.doesNotMatch(viewSource, /guide: \{ x: 232, y: \d+, width: 88, height: 48 \}/);
  const hub = methodSource("showSceneHub");
  assert.doesNotMatch(hub, /sys\.guide\.title|SHOW_GUIDE/);
  const intro = methodSource("renderIntroScene");
  const start = intro.indexOf('this.makeButton("开始营业"');
  const guide = intro.indexOf('MVP_TEXT["sys.guide.title"]');
  assert.ok(start >= 0, "homepage keeps the start-business button");
  assert.ok(guide > start, "guide button is placed after the start-business button");
  assert.match(intro, /if \(home\) this\.makeButton\(MVP_TEXT\["sys\.guide\.title"\]/);
  assert.match(intro, /SHOW_GUIDE/);
  assert.match(intro, /MVP_TEXT\["sys\.guide\.title"\], 0, -390, P01_INTRO_LAYOUT\.buttonWidth, P01_INTRO_LAYOUT\.buttonHeight[\s\S]*?true, 24[\s\S]*?"v05\.ui\.pilot\.home\.button\.primary"/, "guide button uses the same gold primary style as start business");
});

test("ancient temple artwork crop moves up without changing other scenes", () => {
  const source = methodSource("makeSceneCard");
  assert.match(source, /const artworkCropY = card\.id === "ancient-temple" \? 430 : 180;/);
  assert.match(source, /makeP02CroppedFrame\(sceneFrame, 520, 480, \{ x: 0, y: artworkCropY, width: 720, height: 665 \}\)/);
  assert.match(source, /makeAssetSprite\(sceneAssetId, node, 0, 60, 520, 480\)/);
});
