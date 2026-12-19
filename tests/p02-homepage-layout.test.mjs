import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { stripTypeScriptTypes } from "node:module";

const viewPath = new URL("../game/assets/scripts/presentation/GrayboxView.ts", import.meta.url);
const taskCardPath = new URL("../docs/design/2026-12-12-p02-homepage-task-card.md", import.meta.url);
const iconDir = new URL("../game/assets/v05/formal/icons-b04/", import.meta.url);
const manifestSource = fs.readFileSync(new URL("../game/assets/scripts/data/asset-manifest.ts", import.meta.url), "utf8");
const viewSource = fs.readFileSync(viewPath, "utf8").replace(/\r\n/g, "\n");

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

function loadLayoutHelpers() {
  const start = viewSource.indexOf("const P02_HOMEPAGE_LAYOUT");
  const end = viewSource.indexOf("const UI_COLOR", start);
  assert.ok(start >= 0 && end > start, "missing P02 layout helper block");
  const block = viewSource.slice(start, end);
  const executable = stripTypeScriptTypes("const PIXEL_FONT = { caption: 18, body: 24 };\n" + block + "\n;globalThis.__p02 = { layout: P02_HOMEPAGE_LAYOUT, resourceBar: P02_RESOURCE_BAR_SPEC, resourceIconBounds: P02_RESOURCE_ICON_BOUNDS, screenRect: p02ScreenRect, cardHit: p02CardHit, arrowHit: p02ArrowHit };");
  const context = {};
  vm.runInNewContext(executable, context);
  return context.__p02;
}

const p02 = loadLayoutHelpers();

test("P02 arrow medallion sprites are registered transparent 128px pixel PNGs with meta pairs", () => {
  for (const [side, id] of [["left", "v05.ui.icon.arrowLeft"], ["right", "v05.ui.icon.arrowRight"]]) {
    assert.ok(manifestSource.includes(`"${id}": "v0.5/formal/icons-b04/icon-arrow-${side}-128"`), "manifest entry for " + id);
    const file = new URL("icon-arrow-" + side + "-128.png", iconDir);
    const meta = new URL("icon-arrow-" + side + "-128.png.meta", iconDir);
    assert.ok(fs.existsSync(file), "missing arrow png " + file);
    assert.ok(fs.existsSync(meta), "missing arrow meta " + meta);
    const png = fs.readFileSync(file);
    assert.equal(png.toString("ascii", 1, 4), "PNG");
    assert.equal(png.readUInt32BE(16), 128);
    assert.equal(png.readUInt32BE(20), 128);
    assert.equal(png[25], 6, "RGBA color type expected");
    const parsed = JSON.parse(fs.readFileSync(meta, "utf8"));
    assert.equal(parsed.importer, "image");
    assert.equal(parsed.userData.hasAlpha, true);
  }
});

test("P02 arrow buttons use the new medallions and flip the carousel from their own touch end", () => {
  const source = methodSource("makeP02ArrowButton");
  assert.match(source, /v05\.ui\.icon\.arrowLeft/);
  assert.match(source, /v05\.ui\.icon\.arrowRight/);
  assert.match(source, /direction < 0 \? "v05\.ui\.icon\.arrowLeft" : "v05\.ui\.icon\.arrowRight"/);
  assert.match(source, /node\.on\(Input\.EventType\.TOUCH_END[\s\S]*?if \(view\.enabled\) this\.focusScene\(direction\);/);
  assert.match(source, /this\.sceneArrowViews\.push\(view\)/);
  assert.doesNotMatch(source, /this\.makeButton\(/);
  assert.doesNotMatch(source, /arrowNode/);
});

test("P02 arrow buttons dim at the carousel boundary and stay pressable when enabled", () => {
  const source = methodSource("updateSceneCarousel");
  // 2026-12-19：最后一张场景卡之后还有「敬请期待」预告卡，所以右箭头在最后一张场景卡上仍可翻。
  assert.match(source, /arrow\.enabled = arrow\.direction < 0 \? this\.sceneFocusIndex > 0 : this\.sceneFocusIndex < this\.sceneCardViews\.length/);
  assert.match(source, /arrow\.paint\(\)/);
  const arrow = methodSource("makeP02ArrowButton");
  assert.match(arrow, /view\.enabled \? \(view\.pressed \? 228 : 255\) : 112/);
  assert.match(arrow, /this\.focusScene\(direction\)/);
});

test("P02 touch hit testing uses UI coordinates shared with visible size and a positive world Y", () => {
  assert.match(viewSource, /typeof event\?\.getUILocation === "function" \? event\.getUILocation\(\)/);
  assert.match(methodSource("toWorldX"), /location\.x - visible\.width \/ 2/);
  assert.match(methodSource("toWorldY"), /location\.y - visible\.height \/ 2/);
  assert.doesNotMatch(methodSource("toWorldY"), /visible\.height \/ 2 - location\.y/);
  assert.match(methodSource("onTouchEnd"), /arrowDirection === 0 && card\?\.unlocked && p02CardHit\(x, y\)/);
  assert.doesNotMatch(methodSource("onTouchEnd"), /if \(arrowDirection !== 0\) this\.focusScene/);
});

test("P02 layout constants carry the larger arrow medallions and the single-row four-button dock", () => {
  assert.deepEqual(JSON.parse(JSON.stringify(p02.layout)), {
    title: { x: 21, y: 29, width: 128, height: 34 },
    coins: { x: 163, y: 33, width: 84, height: 24 },
    fragments: { x: 255, y: 33, width: 84, height: 24 },
    card: { x: 21, y: 100, width: 318, height: 349 },
    arrowLeft: { x: 19, y: 208, width: 44, height: 44 },
    arrowRight: { x: 297, y: 208, width: 44, height: 44 },
    primary: { x: 45, y: 472, width: 270, height: 48 },
    shortcuts: { x: 21, y: 546, width: 75, height: 48, stepX: 81, count: 4 },
    backgroundCrop: { x: 90, y: 160, width: 360, height: 640 },
  });
});

test("P02 logical rectangles convert to the expected 720x1280 design coordinates", () => {
  const rect = (value) => JSON.parse(JSON.stringify(value));
  assert.deepEqual(rect(p02.screenRect(p02.layout.title)), { x: -190, y: 548, width: 256, height: 68 });
  assert.deepEqual(rect(p02.screenRect(p02.layout.coins)), { x: 50, y: 550, width: 168, height: 48 });
  assert.deepEqual(rect(p02.screenRect(p02.layout.fragments)), { x: 234, y: 550, width: 168, height: 48 });
  assert.deepEqual(rect(p02.screenRect(p02.layout.card)), { x: 0, y: 91, width: 636, height: 698 });
  assert.deepEqual(rect(p02.screenRect(p02.layout.arrowLeft)), { x: -278, y: 180, width: 88, height: 88 });
  assert.deepEqual(rect(p02.screenRect(p02.layout.arrowRight)), { x: 278, y: 180, width: 88, height: 88 });
  assert.deepEqual(rect(p02.screenRect(p02.layout.primary)), { x: 0, y: -352, width: 540, height: 96 });
  // 2026-12-18：四个快捷按钮排成底部一行（每格 150×96，间距 12），不再有第二行；主按钮与四按钮整体再下移。
  assert.deepEqual(rect(p02.screenRect({ x: 21, y: 546, width: 75, height: 48 })), { x: -243, y: -500, width: 150, height: 96 });
  assert.deepEqual(rect(p02.screenRect({ x: 102, y: 546, width: 75, height: 48 })), { x: -81, y: -500, width: 150, height: 96 });
  assert.deepEqual(rect(p02.screenRect({ x: 183, y: 546, width: 75, height: 48 })), { x: 81, y: -500, width: 150, height: 96 });
  assert.deepEqual(rect(p02.screenRect({ x: 264, y: 546, width: 75, height: 48 })), { x: 243, y: -500, width: 150, height: 96 });
  assert.equal(21 + 3 * 81 + 75, 339, "single row stays within the 360 logical width");
  assert.ok(-352 - 48 > -500 + 48, "primary button stays above the bottom dock with a gap");
});

test("P02 card click region matches the visible card boundaries", () => {
  assert.equal(p02.cardHit(180, 91), true);
  assert.equal(p02.cardHit(-318, 440), true);
  assert.equal(p02.cardHit(318, -258), true);
  assert.equal(p02.cardHit(-319, 91), false);
  assert.equal(p02.cardHit(180, 441), false);
  assert.equal(p02.cardHit(180, -259), false);
});

test("P02 arrow hit areas keep a 96x96 screen-pixel target around the larger medallions", () => {
  assert.equal(p02.arrowHit(-278, 180), -1);
  assert.equal(p02.arrowHit(-318, 140), -1);
  assert.equal(p02.arrowHit(-327, 140), 0);
  assert.equal(p02.arrowHit(278, 180), 1);
  assert.equal(p02.arrowHit(318, 220), 1);
  assert.equal(p02.arrowHit(327, 220), 0);
  assert.equal(p02.arrowHit(0, 180), 0);
});

test("P02 resource bars name both currencies and use compact drawn surfaces instead of the oversized counter", () => {
  const source = methodSource("showSceneHub");
  assert.match(source, /makeP02ResourceBar\(coinBar, "coins", "v05\.ui\.icon\.coin", "炉钱", coins\)/);
  assert.match(source, /makeP02ResourceBar\(fragmentBar, "fragments", "v05\.ui\.icon\.fire", "碎片", fragments\)/);
  assert.doesNotMatch(source, /v05\.ui\.v3\.counter/);
  assert.match(methodSource("makeP02ResourceBar"), /drawCompactFrame\(node\.addComponent\(Graphics\), rect\.width, rect\.height, "paper"\)/);
  assert.doesNotMatch(source, /label: "图鉴"[^\n]*accent: true/);
});

test("P02 resource bars use one shared component spec", () => {
  assert.deepEqual(JSON.parse(JSON.stringify(p02.resourceBar)), {
    iconSize: 32,
    iconOffsetX: -62,
    labelOffsetX: -22,
    labelWidth: 36,
    labelHeight: 28,
    labelFontSize: 18,
    valueOffsetX: 48,
    valueWidth: 54,
    valueHeight: 32,
    valueFontSize: 24,
  });
  const source = methodSource("showSceneHub");
  assert.equal((source.match(/this\.makeP02ResourceBar\(/g) || []).length, 2);
  assert.match(source, /makeP02ResourceBar\(coinBar, "coins", "v05\.ui\.icon\.coin", "炉钱", coins\)/);
  assert.match(source, /makeP02ResourceBar\(fragmentBar, "fragments", "v05\.ui\.icon\.fire", "碎片", fragments\)/);
});

test("P02 resource icons normalize visible height and center their alpha bounds", () => {
  const bounds = p02.resourceIconBounds;
  const targetHeight = bounds["v05.ui.icon.coin"].height;
  assert.equal(targetHeight / bounds["v05.ui.icon.coin"].height, 1);
  assert.ok(Math.abs(targetHeight / bounds["v05.ui.icon.fire"].height - 1.2727272727) < 1e-9);
  const source = methodSource("makeP02ResourceBar");
  assert.match(source, /P02_RESOURCE_ICON_TARGET_HEIGHT \/ bounds\.height/);
  assert.match(source, /sourceCenterY = bounds\.y \+ bounds\.height \/ 2/);
  assert.match(source, /icon\.node\.setScale\(scale, scale, 1\)/);
});

test("P02 scene artwork shows the complete scene inside the floating label", () => {
  const source = methodSource("makeSceneCard");
  assert.match(source, /v05\.bg\.scene\.lantern-street\.night/);
  assert.match(source, /makePanel\(node, 0, 60, 520, 480, 220\)/);
  assert.match(source, /makeAssetSprite\(sceneAssetId, node, 0, 60, 520, 480\)/);
  assert.match(source, /const artworkCropY = card\.id === "ancient-temple" \? 430 : 180;/);
  assert.match(source, /makeP02CroppedFrame\(sceneFrame, 520, 480, \{ x: 0, y: artworkCropY, width: 720, height: 665 \}\)/);
  assert.match(source, /g\.rect\(-260, -180, 520, 480\)/);
});

test("P02 scene card paper background gets deterministic pale pixel dust behind the content", () => {
  const card = methodSource("makeSceneCard");
  assert.match(card, /this\.drawP02SceneCardPaperDots\(g, rect\.width, rect\.height\)/);
  const dustCall = card.indexOf("this.drawP02SceneCardPaperDots");
  const panelCall = card.indexOf("this.makePanel(node, 0, 60, 520, 480, 220)");
  assert.ok(dustCall >= 0 && panelCall > dustCall, "dust must draw before artwork and labels");
  const dust = methodSource("drawP02SceneCardPaperDots");
  assert.match(dust, /let seed = 0x5eed1214/);
  assert.match(dust, /Math\.imul\(seed, 1664525\) \+ 1013904223/);
  assert.doesNotMatch(dust, /Math\.random|Date\.now/);
  for (const key of ["v3.surface.paperShade", "v3.surface.paperDeep", "v3.text.onDark"]) assert.ok(dust.includes(key), key);
  assert.doesNotMatch(dust, /#[0-9a-fA-F]{6}/, "dust may only use registered v3 palette colors");
});

test("P02 homepage restores the frozen title, resource bars, and component positions", () => {
  const source = methodSource("showSceneHub");
  assert.match(source, /this\.makeLabel\("炉火不熄"/);
  assert.doesNotMatch(source, /sys\.scene\.hubTitle|场景大厅/);
  for (const key of ["title", "coins", "fragments", "card", "primary"]) {
    assert.match(source, new RegExp("p02ScreenRect\\(P02_HOMEPAGE_LAYOUT\\." + key + "\\)"));
  }
  assert.match(source, /P02_HOMEPAGE_LAYOUT\.shortcuts/);
  assert.match(source, /carousel\.setPosition\(0, cardRect\.y, 0\)/);
  assert.doesNotMatch(source, /this\.makePanel\(this\.uiRoot, 0, -430/);
});

test("P02 restores the approved background crop and uses full scene art", () => {
  assert.match(methodSource("showSceneHub"), /this\.applyP02BackgroundCrop\(\)/);
  assert.doesNotMatch(methodSource("showSceneHub"), /this\.backgroundContainEnabled = true/);
  assert.match(methodSource("showSceneHub"), /this\.graphics\.clear\(\)/);
  const card = methodSource("makeSceneCard");
  assert.match(card, /sceneAssetId = card\.id === "lantern-street"/);
  assert.match(card, /new Size\(rect\.width, rect\.height\)/);
  assert.match(card, /0, -205, 32/);
  assert.match(card, /0, -250, 24/);
  assert.doesNotMatch(card, /点击场景查看订单|场景已完成 · 可重玩/);
});

test("P02 carousel no longer scales or fades adjacent cards", () => {
  const source = methodSource("updateSceneCarousel");
  assert.doesNotMatch(source, /setScale|opacity|\.color\s*=/);
  assert.match(viewSource, /private sceneCardSpacing = 1100;/);
});

test("P02 carousel animation and swipe preserve the approved card vertical position", () => {
  const moves = viewSource.split("\n").filter((line) => line.includes("sceneCarousel.setPosition"));
  assert.equal(moves.length, 4);
  for (const move of moves) {
    assert.match(move, /p02ScreenRect\(P02_HOMEPAGE_LAYOUT\.card\)\.y/, move);
  }
});

test("P02 bottom dock lists 炉具/宝箱/图鉴/设置 in one row and keeps the replay button font at 24", () => {
  const source = methodSource("showSceneHub");
  assert.match(methodSource("makeButton"), /style === "compact" \? Math\.max\(56, height\) : allowCompactHeight \? height : Math\.max\(MIN_BUTTON_HEIGHT, height\)/);
  assert.match(source, /P02_HOMEPAGE_LAYOUT\.shortcuts/);
  assert.match(source, /shortcut\.x \+ index \* shortcut\.stepX/);
  assert.doesNotMatch(source, /shortcut\.y \+ row \* shortcut\.stepY|const column = index % 2|const row = Math\.floor\(index \/ 2\)/, "no 2×2 grid rows remain");
  // 2026-12-18 用户要求：重玩场景（主按钮）字号与底部四个按钮一致，均为 24 号。
  assert.match(source, /\}, true, 24, false, undefined, undefined, "button", "lg"\);/);
  assert.match(source, /this\.makeButton\(item\.label, rect\.x, rect\.y, rect\.width, rect\.height, item\.command, false, 24, false, item\.icon, undefined, "compact", "md", true\);/);
  assert.equal((source.match(/this\.makeButton\(/g) || []).length, 2, "primary and one looped shortcut factory");
  assert.match(source, /shortcuts\.forEach\(\(item, index\) => \{/);
  assert.match(source, /\] as const;/);
  assert.equal((source.match(/this\.command\(\{ type: "SHOW_CODEX" \}\)/g) || []).length, 1);
  const order = ["炉具", "宝箱", "图鉴", "设置"].map((label) => source.indexOf(`label: "${label}"`));
  assert.ok(order.every((index) => index >= 0), "all four distinct shortcut labels must exist");
  assert.deepEqual([...order].sort((a, b) => a - b), order, "single row order: 炉具 / 宝箱 / 图鉴 / 设置");
  for (const oldLabel of ["炉具铺", "场景宝箱", "重玩纪录", "纪录"]) {
    assert.doesNotMatch(source, new RegExp("\"" + oldLabel + "\""), oldLabel + " must not remain on the homepage");
  }
  assert.equal((source.match(/type: "ENTER_SHOP"/g) || []).length, 1);
  assert.equal((source.match(/type: "OPEN_SCENE_INVENTORY"/g) || []).length, 1);
  assert.equal((source.match(/type: "SHOW_SETTINGS"/g) || []).length, 1);
  assert.doesNotMatch(source, /SHOW_RECORDS|OPEN_RECORDS/);
  assert.match(methodSource("paintButton"), /compactTone === "paper" \? UI_COLOR\.text : UI_COLOR\.primaryText/);
});

test("P02 preserves two arrow buttons and one deduplicated codex shortcut among the four", () => {
  const source = methodSource("showSceneHub");
  assert.equal((source.match(/this\.makeP02ArrowButton/g) || []).length, 2);
  assert.equal((source.match(/this\.command\(\{ type: "SHOW_CODEX" \}\)/g) || []).length, 1);
  assert.doesNotMatch(source, /SHOW_RECORDS|OPEN_RECORDS/);
  assert.match(source, /"图鉴", icon: "v05\.ui\.icon\.codex", command: \(\) => this\.command\(\{ type: "SHOW_CODEX" \}\)/);
});

test("P02 task card records the updated user decision and active status", () => {
  const source = fs.readFileSync(taskCardPath, "utf8");
  assert.match(source, /^status: active$/m);
  assert.match(source, /用户决定|用户已确认/);
  assert.match(source, /A-3[^\n]*不改编|不改编[^\n]*A-3/);
  assert.match(source, /2026-12-14[^\n]*三项优化|三项优化[^\n]*2026-12-14/);
  assert.match(source, /2026-12-15[^\n]*保留[^\n]*场景宝箱|保留[^\n]*场景宝箱[^\n]*2026-12-15/);
});

test("P02 carousel adds a coming-soon card after the last scene card and can page onto it", () => {
  const hub = methodSource("showSceneHub");
  assert.match(hub, /this\.sceneCards\.push\(this\.makeSceneComingSoonCard\(cards\.length, carousel\)\)/);
  const focus = methodSource("focusScene");
  // 2026-12-19：预告卡索引等于场景卡数量，允许翻到场景卡之后再往后一页。
  assert.match(focus, /Math\.min\(this\.sceneCardViews\.length, this\.sceneFocusIndex \+ delta\)/);
  const update = methodSource("updateSceneCarousel");
  assert.match(update, /this\.sceneFocusIndex >= this\.sceneCardViews\.length/);
  assert.match(update, /MVP_TEXT\["sys\.scene\.comingSoonButton"\]/);
  const touch = methodSource("onTouchEnd");
  assert.match(touch, /this\.updateSceneCarousel\(false\)/, "partial swipes snap back to the nearest card");
});

test("P02 coming-soon card uses classical fonts and deterministic decorative texture", () => {
  const text = fs.readFileSync(new URL("../game/assets/scripts/data/text.ts", import.meta.url), "utf8");
  assert.match(text, /"sys\.scene\.comingSoonLead": "更多场景和玩法，"/);
  // 2026-12-19 用户要求：主文案去掉句号；去掉右下角「炉」字印章与右上角太阳。
  assert.match(text, /"sys\.scene\.comingSoonMain": "敬请期待"/);
  assert.match(text, /"sys\.scene\.comingSoonButton": "敬请期待"/);
  const card = methodSource("makeSceneComingSoonCard");
  assert.match(card, /new Node\("SceneCard:coming-soon"\)/);
  assert.match(card, /node\.setPosition\(index \* this\.sceneCardSpacing, 0, 0\)/);
  assert.match(card, /drawPixelCard\(g, rect\.width, rect\.height, false, false\)/);
  assert.match(card, /this\.drawP02ComingSoonCardTexture\(g, rect\.width, rect\.height\)/);
  assert.match(card, /MVP_TEXT\["sys\.scene\.comingSoonLead"\], 0, 98, 32/);
  assert.match(card, /MVP_TEXT\["sys\.scene\.comingSoonMain"\], 0, -10, 64/);
  assert.doesNotMatch(card, /seal\.font/);
  const texture = methodSource("drawP02ComingSoonCardTexture");
  assert.match(texture, /let seed = 0x5eed1219/);
  assert.match(texture, /Math\.imul\(seed, 1664525\) \+ 1013904223/);
  assert.doesNotMatch(texture, /Math\.random|Date\.now/);
  assert.doesNotMatch(texture, /#[0-9a-fA-F]{6}/, "texture may only use registered v3 palette colors");
  assert.doesNotMatch(texture, /pixelDisc\(/, "no sun disc on the coming-soon card");
  assert.doesNotMatch(texture, /g\.rect\(210, -280, 52, 52\)/, "no cinnabar seal block on the coming-soon card");
  for (const key of ["v3.surface.paperShade", "v3.surface.paperDeep", "v3.frame.woodDark"]) {
    assert.ok(texture.includes(key), key);
  }
});

test("P02 coming-soon card places the user calligraphy as a landscape inscription", () => {
  const card = methodSource("makeSceneComingSoonCard");
  assert.match(card, /this\.makeOptionalAssetSprite\("v05\.ui\.title\.calligraphy", node, -16, -216, 292, 128\)/);
  assert.match(manifestSource, /V05_PATHS\["v05\.ui\.title\.calligraphy"\] = "v0\.5\/formal\/title\/fire-calligraphy-ink-592x260"/);
  const pngPath = new URL("../game/assets/v05/formal/title/fire-calligraphy-ink-592x260.png", import.meta.url);
  const metaPath = new URL("../game/assets/v05/formal/title/fire-calligraphy-ink-592x260.png.meta", import.meta.url);
  assert.ok(fs.existsSync(pngPath), "calligraphy png exists");
  assert.ok(fs.existsSync(metaPath), "calligraphy meta exists");
  const png = fs.readFileSync(pngPath);
  assert.equal(png.toString("ascii", 1, 4), "PNG");
  assert.equal(png.readUInt32BE(16), 592);
  assert.equal(png.readUInt32BE(20), 260);
  assert.equal(png[25], 6, "RGBA color type expected");
  const meta = JSON.parse(fs.readFileSync(metaPath, "utf8"));
  assert.equal(meta.importer, "image");
  assert.equal(meta.userData.hasAlpha, true);
  const v05Manifest = JSON.parse(fs.readFileSync(new URL("../game/assets/v05/asset-manifest.json", import.meta.url), "utf8"));
  const entry = v05Manifest.files.find((f) => f.path === "formal/title/fire-calligraphy-ink-592x260.png");
  assert.ok(entry, "v05 manifest lists the calligraphy asset");
  assert.equal(entry.bytes, png.length);
});
