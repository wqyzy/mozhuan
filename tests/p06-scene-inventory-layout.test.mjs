import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { stripTypeScriptTypes } from "node:module";

const viewPath = new URL("../game/assets/scripts/presentation/GrayboxView.ts", import.meta.url);
const source = fs.readFileSync(viewPath, "utf8").replace(/\r\n/g, "\n");

function methodSource(name) {
  const candidates = ["  " + name + "(", "  private " + name + "("]
    .map((signature) => source.indexOf(signature))
    .filter((index) => index >= 0);
  assert.ok(candidates.length > 0, "missing method " + name);
  const start = Math.min(...candidates);
  const end = source.indexOf("\n  }", start);
  assert.notEqual(end, -1, "missing method end " + name);
  return source.slice(start, end + 4);
}

function loadLayout() {
  const start = source.indexOf("const P05_SCENE_ORDERS_LAYOUT");
  const end = source.indexOf("const UI_COLOR", start);
  assert.ok(start >= 0 && end > start, "missing P06 layout block");
  const block = source.slice(start, end);
  const executable = stripTypeScriptTypes(block + "\n;globalThis.__p06 = { layout: P06_SCENE_INVENTORY_LAYOUT, screenRect: p05ScreenRect };");
  const context = {};
  vm.runInNewContext(executable, context);
  return context.__p06;
}

const p06 = loadLayout();
const rect = (value) => JSON.parse(JSON.stringify(p06.screenRect(value)));

test("P06 layout matches the approved one-screen skeleton", () => {
  assert.deepEqual(JSON.parse(JSON.stringify(p06.layout)), {
    back: { x: 21, y: 34, width: 40, height: 40 },
    plaque: { x: 73, y: 34, width: 266, height: 40 },
    equip: { x: 21, y: 84, width: 318, height: 104 },
    prob: { x: 21, y: 194, width: 318, height: 40 },
    heads: { y: 240, height: 26 },
    cards: { leftX: 21, rightX: 189, y: 268, width: 150, height: 62, stepY: 68 },
  });
});

test("P06 screen rects stack without overlap and stay inside the safe area", () => {
  const L = p06.layout;
  const back = rect(L.back);
  const plaque = rect(L.plaque);
  assert.deepEqual(back, { x: -278, y: 532, width: 80, height: 80 });
  assert.deepEqual(plaque, { x: 52, y: 532, width: 532, height: 80 });
  assert.ok(back.x - back.width / 2 >= -360 + 42, "back button inside safe X");
  const equip = rect(L.equip);
  assert.ok(back.y - back.height / 2 >= equip.y + equip.height / 2, "title row above equip panel");
  const prob = rect(L.prob);
  assert.ok(equip.y - equip.height / 2 >= prob.y + prob.height / 2, "equip panel above probability panel");
  const headY = 640 - (L.heads.y + L.heads.height / 2) * 2;
  assert.ok(prob.y - prob.height / 2 >= headY + 26, "probability panel above column heads");
  const firstCard = rect({ x: L.cards.leftX, y: L.cards.y, width: L.cards.width, height: L.cards.height });
  assert.ok(headY - 26 >= firstCard.y + firstCard.height / 2, "column heads above the first card");
  assert.equal(firstCard.x, -168);
  assert.equal(rect({ x: L.cards.rightX, y: L.cards.y, width: L.cards.width, height: L.cards.height }).x, 168);
  const fifthCardTop = firstCard.y - 4 * L.cards.stepY * 2 + firstCard.height / 2;
  assert.equal(firstCard.y, 42);
  assert.equal(fifthCardTop, -440);
  const fifthCardBottom = firstCard.y - 4 * L.cards.stepY * 2 - firstCard.height / 2;
  assert.ok(fifthCardBottom >= -568, "the fifth ball card must stay above the bottom line");
});

test("P06 inventory viewport extends downward on tall screens so more rows show and the next row peeks", () => {
  const inventory = methodSource("showSceneInventory");
  assert.doesNotMatch(inventory, /const viewportHeight = 680;/, "viewport no longer stops after exactly five rows");
  assert.match(inventory, /const visible = ccView\.getVisibleSize\(\);/);
  assert.match(inventory, /const safeBottomY = -visibleHalfHeight \+ this\.safeArea\.bottom - uiOffsetY;/);
  assert.match(inventory, /const availableViewportHeight = firstCardTop - \(safeBottomY \+ 24\);/);
  assert.match(inventory, /const viewportHeight = Math\.max\(680, Math\.min\(900, Math\.round\(availableViewportHeight\)\)\);/);
  const firstCardTop = 104;
  const rowPitch = 136;
  const sixthTop = firstCardTop - 5 * rowPitch;
  const sixthBottom = sixthTop - 124;
  const seventhTop = firstCardTop - 6 * rowPitch;
  const seventhBottom = seventhTop - 124;
  // 390×844 @2x 高屏：视口底边推到接近屏幕底部，第 6 行完整可见、第 7 行顶部露出一截。
  const tallScale = Math.min(780 / 720, 1688 / 1280);
  const tallHalf = 1688 / tallScale / 2;
  const tallHeight = Math.max(680, Math.min(900, Math.round(firstCardTop - (-tallHalf + 24))));
  assert.ok(tallHeight >= 840 && tallHeight <= 900, "tall screen gets a noticeably taller viewport, got " + tallHeight);
  const tallBottom = firstCardTop - tallHeight;
  assert.ok(tallBottom < sixthBottom, "the sixth row is fully visible on tall screens");
  assert.ok(tallBottom < seventhTop && tallBottom > seventhBottom, "the seventh row peeks in from the bottom as a scroll hint");
  // 普通 720×1280 屏：视口底边仍低过第 6 行顶部，能露出下一行一截。
  const shortHeight = Math.max(680, Math.min(900, Math.round(firstCardTop - (-640 + 24))));
  const shortBottom = firstCardTop - shortHeight;
  assert.ok(shortHeight > 680, "even 9:16 screens gain some height");
  assert.ok(shortBottom < sixthTop && shortBottom > sixthBottom, "the sixth row peeks in on 9:16 screens");
});

test("P06 probability panel is tall enough for two full lines of body text", () => {
  const prob = rect(p06.layout.prob);
  assert.ok(prob.height >= 80, "panel must hold two 24px lines with padding");
  const inventory = methodSource("showSceneInventory");
  assert.match(inventory, /const probStrip = new Node\("ProbabilityStrip"\)/);
  assert.match(inventory, /drawCompactFrame\(probStrip\.addComponent\(Graphics\), prob\.width, prob\.height, "paper"\)/);
  assert.match(inventory, /5 箱保底史诗 · 15 箱必出未拥有神话 · 重复转碎片[\s\S]*?, PIXEL_FONT\.body, UI_COLOR\.text, prob\.width - 36, 64\)/);
  assert.match(inventory, /神话概率：青铜1% · 白银3% · 黄金8%/);
});

test("P06 uses the round back button and drops the big bottom button", () => {
  const inventory = methodSource("showSceneInventory");
  assert.match(inventory, /const L = P06_SCENE_INVENTORY_LAYOUT/);
  assert.match(inventory, /p05ScreenRect\(L\.back\)/);
  assert.match(inventory, /makeRoundIconButton\("back"/);
  assert.match(inventory, /OPEN_SCENE_ORDERS/);
  assert.doesNotMatch(inventory, /返回场景订单/);
  assert.doesNotMatch(inventory, /460, 96/);
});

test("P06 fragments row is dark body text inside the equip panel", () => {
  const inventory = methodSource("showSceneInventory");
  assert.match(inventory, /sys\.scene\.fragments[\s\S]*?, PIXEL_FONT\.body, UI_COLOR\.text, 180, 32/);
  assert.match(inventory, /horizontalAlign = Label\.HorizontalAlign\.RIGHT/);
});

test("P06 item effects is a small switch row, not a primary button", () => {
  const inventory = methodSource("showSceneInventory");
  assert.match(inventory, /makeItemEffectSwitch\(200, switchY, view\.itemEffectsEnabled/);
  assert.match(inventory, /SET_ITEM_EFFECTS_ENABLED/);
  assert.doesNotMatch(inventory, /makeButton\(view\.itemEffectsEnabled \? "关闭道具效果"/);
  const sw = methodSource("makeItemEffectSwitch");
  assert.match(sw, /new Size\(160, 88\)/);
});

test("P06 groups cards by slot with column heads", () => {
  const inventory = methodSource("showSceneInventory");
  assert.match(inventory, /item\.slot === "ball"\)\.sort\(byRarity\)/);
  assert.match(inventory, /item\.slot === "paddle"\)\.sort\(byRarity\)/);
  assert.match(inventory, /RARITY_TIERS\[a\.rarity\] - RARITY_TIERS\[b\.rarity\]/);
  assert.match(inventory, /\[\[headRect\.x, "余火球"\], \[-headRect\.x, "挡板"\]\]/);
  assert.match(inventory, /this\.makeCompactTag\(label, hx, headY, 176, 48, PIXEL_FONT\.body, "brown"\)/);
  assert.doesNotMatch(inventory, /v05\.ui\.v3\.nameplate/);
});

test("P06 inventory cards use distinct per-skin ball and paddle icons", () => {
  const card = methodSource("makeInventoryCard");
  assert.match(card, /INVENTORY_BALL_ICONS\[item\.id\]/);
  assert.match(card, /INVENTORY_PADDLE_ICONS\[item\.id\]/);
  assert.doesNotMatch(card, /v05\.item\.ember\.group|v05\.item\.tongs\.group/, "no shared placeholder icon for every skin");
  const block = source.slice(source.indexOf("const INVENTORY_BALL_ICONS"), source.indexOf("const PADDLE_ITEM_SKIN_FRAME"));
  for (const [itemId, asset] of [
    ["ball-clean-stone", "v05.ball.bluestone"],
    ["ball-warm-copper", "v05.ball.ember"],
    ["ball-liquid-gold", "v05.ball.gold"],
    ["ball-starfire", "v05.ball.starfire"],
    ["ball-echo", "v05.ball.echo"],
    ["ball-undying", "v05.ball.undying"],
    ["ball-prism", "v05.ball.prism"],
    ["paddle-old-wood", "v05.paddle.wooden-tongs"],
    ["paddle-ember-pattern", "v05.paddle.chest-ember"],
    ["paddle-hear-fire", "v05.paddle.fire-listener"],
    ["paddle-iron", "v05.paddle.ember-rune"],
    ["paddle-heart", "v05.paddle.skin.undying-heart"],
    ["paddle-prism", "v05.paddle.prism"],
    ["paddle-echo", "v05.paddle.echo"],
  ]) {
    assert.ok(block.includes(`"${itemId}": "${asset}"`), itemId + " maps to " + asset);
  }
  assert.equal(new Set([...block.matchAll(/"(?:ball|paddle)-[^"]+": "([^"]+)"/g)].map((match) => match[1])).size, 34, "all 34 old and new ball and paddle skins have a unique icon");
  for (const [itemId, asset] of [
    ["ball-rough-stone", "v05.ball.skin.rough-stone"],
    ["ball-azure-dragon", "v05.ball.skin.azure-dragon"],
    ["paddle-rough-stone", "v05.paddle.skin.rough-stone"],
    ["paddle-azure-dragon", "v05.paddle.skin.azure-dragon"],
  ]) {
    assert.ok(block.includes(`"${itemId}": "${asset}"`), itemId + " maps to " + asset);
  }
});

test("P06 cards keep readable text and 44dp button hit boxes", () => {
  const card = methodSource("makeInventoryCard");
  assert.match(card, /new Size\(300, 124\)/);
  assert.match(card, /drawPixelCard\(g, 300, 124, item\.equipped, item\.count <= 0\)/);
  assert.doesNotMatch(card, /0\.35/);
  assert.match(card, /RARITY_NAMES\[item\.rarity\] \+ " · 持有 " \+ item\.count, 40, 14, 18/);
  assert.match(card, /"卸下" : "装备", -72, -26, 132, 88/);
  assert.match(card, /"card", undefined, false, \{ height: 48, shadow: false \}/);
  assert.match(card, /"兑换 " \+ item\.exchangeCost, 72, -26, 132, 88/);
  assert.match(card, /fragments < item\.exchangeCost/);
});

test("card buttons render the visual height while keeping the hit height", () => {
  const make = methodSource("makeButton");
  assert.match(make, /const visualHeight = style === "card" && visual \? Math\.max\(40, Math\.min\(visual\.height \?\? height, height\)\) : height;/);
  assert.match(make, /ut\.contentSize = new Size\(width, height\);/);
  assert.match(make, /contentSize = new Size\(width, visualHeight\);/);
  const paint = methodSource("paintButton");
  assert.match(paint, /const g = button\.visual\.getComponent\(Graphics\);/);
  assert.match(paint, /drawPixelCard\(g, width, visualHeight, accent, disabled, visualShadow\)/);
  const pixelUi = fs.readFileSync(new URL("../game/assets/scripts/presentation/components/PixelUI.ts", import.meta.url), "utf8");
  assert.match(pixelUi, /export function drawPixelCard\(g: Graphics, width: number, height: number, selected: boolean, disabled: boolean, shadow = true\)/);
});

test("P06 皮肤卡点击弹出大图预览：球放大、挡板用横版帧、古风字体名称", () => {
  const card = methodSource("makeInventoryCard");
  assert.match(card, /InventoryPreviewHit/);
  assert.match(card, /this\.showSkinPreview\(item\.slot, item\.id, item\.name\)/);
  assert.match(card, /if \(this\.finaleOverlay \|\| this\.cardScroll\?\.moved\) return;/);
  const preview = methodSource("showSkinPreview");
  assert.match(preview, /const coverWidth = visibleScale > 0 \? Math\.max\(720, visible\.width \/ visibleScale\) : 720;/);
  assert.match(preview, /inventoryPaddlePreview\(itemId\)/);
  assert.match(preview, /makeOptionalAssetSprite\(asset, stage, 0, 0, 256, 256\)/);
  assert.match(preview, /makeOptionalAssetSprite\(preview\.asset, stage, 0, 4, 432, 216\)/);
  assert.match(preview, /createPixelLabel\(card, name, 0, -188, \{ fontSize: 40, color: p\.emberGlow/);
  assert.match(preview, /nameLabel\.font = this\.assets\.getFont\("font\.title"\)/);
  const helper = methodSource("inventoryPaddlePreview");
  assert.match(helper, /PADDLE_SKIN_FRAME\[itemId\][\s\S]*?"v05\.A12\." \+ newFrame/);
  assert.match(helper, /PADDLE_ITEM_SKIN_FRAME\[itemId\][\s\S]*?"v05\.A03\." \+ oldFrame/);
  assert.match(helper, /"v05\.A02\.0"/);
});
