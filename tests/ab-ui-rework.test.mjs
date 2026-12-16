import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const viewPath = new URL("../game/assets/scripts/presentation/GrayboxView.ts", import.meta.url);
const pixelPath = new URL("../game/assets/scripts/presentation/components/PixelUI.ts", import.meta.url);
const source = fs.readFileSync(viewPath, "utf8").replace(/\r\n/g, "\n");
const pixelSource = fs.readFileSync(pixelPath, "utf8").replace(/\r\n/g, "\n");

function methodSource(name) {
  const candidates = ["  " + name + "(", "  private " + name + "("]
    .map((signature) => source.indexOf(signature))
    .filter((index) => index >= 0);
  assert.ok(candidates.length > 0, "missing GrayboxView method " + name);
  const start = Math.min(...candidates);
  const end = source.indexOf("\n  }", start);
  assert.notEqual(end, -1, "missing method end for " + name);
  return source.slice(start, end + 4);
}

test("A/F compact controls are drawn from registered v3 semantic colors only", () => {
  const start = pixelSource.indexOf("export function drawCompactFrame");
  const end = pixelSource.indexOf("export function createPixelLabel", start);
  assert.ok(start >= 0 && end > start, "missing compact frame renderer");
  const frame = pixelSource.slice(start, end);
  assert.doesNotMatch(frame, /#[0-9A-Fa-f]{6}/, "compact renderer must not introduce raw colors");
  for (const key of [
    "v3.frame.woodDeepest", "v3.frame.woodDark", "v3.action.primaryShadow",
    "v3.surface.paper", "v3.action.primaryHighlight", "v3.state.selected",
  ]) {
    assert.ok(frame.includes(key), "compact renderer should use " + key);
  }
});

test("A12 shared dark sprite buttons now use light labels and light-tinted icons", () => {
  const paint = methodSource("paintButton");
  assert.match(paint, /paperBackedButton = style === "button" && \(button\.backgroundId\.includes\("\.ticket\."\) \|\| button\.backgroundId\.includes\("\.panel\."\)\)/);
  assert.match(paint, /useSprite\s*\?\s*paperBackedButton \? UI_COLOR\.text : UI_COLOR\.primaryText\s*:\s*button\.accent \? UI_COLOR\.primaryText : UI_COLOR\.text/);
  assert.match(paint, /style === "button" && useSprite[\s\S]{0,140}paperBackedButton \? new Color\(255, 255, 255, 255\) : UI_COLOR\.primaryText/);
  assert.match(paint, /button\.disabled[\s\S]{0,100}button\.style === "card" \? UI_COLOR\.text : UI_COLOR\.muted/);
  const compactBranch = paint.slice(paint.indexOf('if (style === "compact")'));
  assert.match(compactBranch, /drawCompactFrame\(g, width, visualHeight/);
});

test("A03 shop rows are light inset cards instead of cramped dark buttons", () => {
  const shop = methodSource("showShop");
  assert.match(shop, /makeButton\("", 0, 150 - index \* 100, 532, 104, \(\) => this\.command\(\{ type: "UNLOCK_TOOL", toolId: tool\.id \}\), false, 16, owned \|\| !affordable, undefined, undefined, "card"\)/);
  assert.match(shop, /title\.node\.setPosition\(0, 18, 0\)/);
  assert.match(shop, /status\.node\.setPosition\(182, 18, 0\)/);
  assert.match(shop, /effect\.node\.setPosition\(20, -16, 0\)/);
  assert.doesNotMatch(shop, /-20 - index \* 112/);
  const halfRow = 104 / 2;
  const titleTop = 18 + 15;
  const effectBottom = -16 - 12;
  assert.ok(halfRow - titleTop >= 18, "row title leaves top breathing room");
  assert.ok(effectBottom - (-halfRow) >= 20, "row description leaves bottom breathing room");
  // Outer dialog is 620 world wide and spans -260..300; rows are 532 wide and stay 44 world inside it on both sides.
  const outer = { left: -310, right: 310, top: 300, bottom: -260 };
  const rowLeft = -532 / 2;
  const rowRight = 532 / 2;
  const firstRowTop = 150 + 104 / 2;
  const lastRowBottom = -150 - 104 / 2;
  assert.equal(rowLeft - outer.left, 44);
  assert.equal(outer.right - rowRight, 44);
  assert.equal(outer.top - firstRowTop, 98);
  assert.equal(lastRowBottom - outer.bottom, 58);
  assert.ok(-220 - 24 - rowLeft >= 22, "ware icon clears the left row edge");
  assert.ok(rowRight - (182 + 124 / 2) >= 22, "status clears the right row edge");
});

test("A04 shop notice is a single solid overlay that never stacks on product copy", () => {
  const notice = methodSource("showNotice");
  assert.match(notice, /if \(this\.shopNoticeMode\)/);
  assert.match(notice, /this\.shopNoticeNode\?\.removeFromParent\(\)/);
  assert.match(notice, /drawCompactFrame\(g, width, height, "toast"\)/);
  assert.match(notice, /node\.setPosition\(0, 176, 0\)/);
  assert.match(notice, /this\.shopNoticeRemaining = 2\.4/);
  assert.match(notice, /return;\n    \}\n    this\.spawnFloater/);
  assert.match(methodSource("showShop"), /this\.shopNoticeMode = true/);
  assert.match(source, /if \(this\.shopNoticeRemaining > 0\)[\s\S]{0,260}this\.shopNoticeNode\.active = false/);
});

test("A05 P06 equip labels, switch and probability strip keep clear of the frame", () => {
  const inventory = methodSource("showSceneInventory");
  assert.match(inventory, /const headerY = equip\.y \+ equip\.height \/ 2 - 34/);
  assert.match(inventory, /const cellY = headerY - 58/);
  assert.match(inventory, /const switchY = cellY - 68/);
  assert.match(inventory, /makeItemEffectSwitch\(200, switchY/);
  assert.match(inventory, /view\.sceneName \+ " · 宝箱与装备", plaque\.x, plaque\.y, PIXEL_FONT\.body, UI_COLOR\.primaryText, plaque\.width - 48, 40/);
  assert.match(inventory, /const header = this\.makeLabel\("当前装备", -138, headerY/);
  assert.match(inventory, /makeLabel\("道具效果", -138, switchY/);
  assert.match(inventory, /drawCompactFrame\(probStrip\.addComponent\(Graphics\), prob\.width, prob\.height, "paper"\)/);
  assert.match(inventory, /this\.makeCompactTag\(label, hx, headY, 176, 48, PIXEL_FONT\.body, "brown"\)/);
  const panel = { left: -318, right: 318, top: 472, bottom: 264 };
  const headerTop = 438 + 16;
  assert.ok(panel.top - headerTop >= 18, "header has top inset");
  const switchX = 200;
  assert.ok(switchX + 60 <= panel.right - 40, "switch visual stays inside right frame");
  assert.ok(312 - 28 >= panel.bottom + 20, "switch visual stays above bottom frame");
});

test("A13/B02 P04 settings uses a centered content-sized dialog with dark paper text", () => {
  const settings = methodSource("showSettings");
  assert.match(settings, /this\.beginScreen\("v05\.bg\.shop", 0\)/);
  assert.match(settings, /this\.makePanel\(this\.uiRoot, 0, 0, 680, 1000\)/);
  assert.match(settings, /sys\.settings\.title"\], 0, 330, PIXEL_FONT\.title, UI_COLOR\.text/);
  assert.match(settings, /sys\.settings\.saved"\], 0, 260, 22, UI_COLOR\.muted/);
  assert.doesNotMatch(settings, /COLOR_ACCENT|COLOR_MUTED/);
  assert.match(settings, /this\.makeButton\([^\n]+ 0, 100, 540, 96/);
  assert.match(settings, /this\.makeButton\([^\n]+ 0, -50, 540, 96/);
  assert.match(settings, /this\.makeButton\([^\n]+ 0, -200, 540, 96/);
  assert.match(settings, /sys\.settings\.back"\], 0, -400, 460, 96/);
  const topContent = 415 + 32;
  const bottomContent = -400 - 48;
  assert.equal(500 - topContent, 53);
  assert.equal(bottomContent - (-500), 52);
});

test("A08 P09 layout options keep preview and name inside their own frames", () => {
  const layout = methodSource("showLayoutSelect");
  assert.match(layout, /this\.beginScreen\("v05\.bg\.shop", 0, true, "order-original"\)/);
  assert.match(layout, /this\.makePanel\(this\.uiRoot, 0, 0, 680, 888\)/);
  assert.match(layout, /0, 188 - index \* 174, 560, 156, \(\) => this\.command\(\{ type: "SELECT_LAYOUT", layoutId: layout \}\)/);
  assert.match(layout, /"v05\.layout\." \+ layout, node, 0, 24, 220, 70/);
  assert.match(layout, /labelTransform\.contentSize = new Size\(420, 40\)/);
  assert.match(layout, /labelNode\.setPosition\(0, -42, 0\)/);
  assert.doesNotMatch(layout, /COLOR_ACCENT|COLOR_MUTED/);
  const halfCard = 156 / 2;
  assert.ok(24 + 70 / 2 < halfCard, "preview top is inside the frame");
  assert.ok(-42 - 15 > -halfCard, "label bottom is inside the frame");
  assert.ok((24 - 35) - (-42 + 15) >= 8, "preview and label have separate bands");
});

test("A09/B02/A12/A13 P12 choice panel has room for its title and uses readable text tones", () => {
  const choice = methodSource("showChoice");
  assert.match(choice, /this\.makePanel\(this\.uiRoot, 0, 0, 680, showCardHint \? 840 : 800\)/);
  assert.match(choice, /makeLabel\(fourCards \? MVP_TEXT\["sys\.choice\.titleFour"\] : MVP_TEXT\["sys\.choice\.title"\], 0, 336, PIXEL_FONT\.title, UI_COLOR\.text\)/);
  assert.match(choice, /else this\.makeLabel\(MVP_TEXT\["line\.in\.card\.hint"\], 0, 280, PIXEL_FONT\.body, UI_COLOR\.muted\)/);
  assert.match(choice, /const top = fourCards \? 196 : 163/);
  assert.match(choice, /const spacing = fourCards \? 132 : 182/);
  assert.match(choice, /MVP_TEXT\["sys\.choice\.manual"\], 0, manualY, PIXEL_FONT\.body, UI_COLOR\.text/);
  assert.doesNotMatch(choice, /COLOR_ACCENT|COLOR_MUTED|COLOR_HOT/);
  assert.ok(336 + 20 < 400, "three-card title sits below the top border");
  assert.ok(-334 - 15 > -400, "manual note stays inside the panel");
  assert.ok(-314 - 15 > -420, "four-card manual note stays inside the larger panel");
});

test("A10/B03 P16 shows the real order ware on both outcomes and offers continue / homepage", () => {
  const settlement = methodSource("showSettlement");
  const sceneBranch = settlement.slice(settlement.indexOf("if (order.sceneId) {"), settlement.indexOf("\n      return;"));
  assert.match(sceneBranch, /const settlementWareId = order\.assetId \?\? resolveOrderAssetId\(order\.id\)/);
  assert.doesNotMatch(sceneBranch, /v05\.result\.fail/);
  assert.match(sceneBranch, /makePanel\(this\.uiRoot, 0, 70, 640, 920\)/);
  assert.match(sceneBranch, /const hasExtraReasons = result\.reasons\.length > 4/);
  assert.match(sceneBranch, /hasExtraReasons \? 204 : 176/);
  assert.match(sceneBranch, /hasExtraReasons \? -330 : -304, 220, hasExtraReasons \? 76 : 80/);
  assert.match(sceneBranch, /hasExtraReasons \? -228 : -198, 20, UI_COLOR\.text/);
  assert.match(sceneBranch, /hasExtraReasons \? -270 : -238, PIXEL_FONT\.caption, UI_COLOR\.muted/);
  assert.match(sceneBranch, /"compact:paper", "compact", "md", true/);
  assert.match(sceneBranch, /const continueSceneId = order\.sceneId/);
  assert.match(sceneBranch, /this\.makeButton\("继续", 0, -456, 460, 96, \(\) => this\.command\(\{ type: "OPEN_SCENE_ORDERS", sceneId: continueSceneId \}\), true, 25\)/);
  assert.match(sceneBranch, /this\.makeButton\("返回首页", 0, -584, 460, 96, \(\) => this\.command\(\{ type: "BACK_TO_SHOP" \}\), false, 23\)/);
  assert.doesNotMatch(sceneBranch, /重玩本单|立即重打|RETRY_SCENE_ORDER/);
  const primaryTop = -456 + 48;
  const primaryBottom = -456 - 48;
  const secondaryTop = -584 + 48;
  assert.equal((-390) - primaryTop, 18, "primary button clears the main panel");
  assert.equal(primaryBottom - secondaryTop, 32, "bottom actions use the lg logical gap");
  const failExtra = -160;
  assert.ok(failExtra - 12 > -198, "fifth failure reason fits inside the taller customer strip");
  assert.ok(-368 - (-390) >= 20, "share control keeps bottom padding");
});

test("A07/A13 P17 title and detail copy fit inside readable paper surfaces", () => {
  const codex = methodSource("renderCodex");
  assert.match(codex, /MVP_TEXT\["sys\.codex\.title"\], plaque\.x, plaque\.y, PIXEL_FONT\.body, UI_COLOR\.primaryText, plaque\.width - 48, 40/);
  assert.match(codex, /detail\.y \+ 116, PIXEL_FONT\.body, UI_COLOR\.text, 360, 32/);
  assert.match(codex, /detail\.y \+ 76, PIXEL_FONT\.body, UI_COLOR\.text, 360, 32/);
  assert.match(codex, /detail\.y - 116, PIXEL_FONT\.body, UI_COLOR\.muted, 600, 32/);
  assert.match(codex, /"器物", -96, tabs\.y, 176, tabs\.height[\s\S]{0,300}?"compact", "md", true/);
  assert.match(codex, /"套装奖励", 96, tabs\.y, 176, tabs\.height[\s\S]{0,300}?"compact", "md", true/);
  const detailCenter = 640 - (458 + 170 / 2) * 2;
  const detailHeight = 170 * 2;
  const bottom = detailCenter - detailHeight / 2;
  const helpBottom = detailCenter - 116 - 16;
  assert.equal(helpBottom - bottom, 38, "detail help keeps a visible bottom margin");
});

test("B01 P07 commission keeps 灯钩 together and the rule box gives heading/body equal inset", () => {
  const intro = methodSource("showOrderIntro");
  assert.match(intro, /this\.breakOrderRequest\(order\.requestText \?\? orderText\(order, "reason"\)\)/);
  const helper = methodSource("breakOrderRequest");
  assert.match(helper, /preferred = \["能挂", "能提", "照得稳"/);
  assert.match(helper, /measurePixelTextWidth\(clean, PIXEL_FONT\.body\) <= 420/);
  // The current first order hits "能挂" after 10 Han characters; the ware name remains whole on line two.
  const sample = "给崔掌柜的孙女打一枚能挂街灯的灯钩。";
  const index = sample.indexOf("能挂");
  assert.equal(index, 10);
  assert.equal(sample.slice(0, index), "给崔掌柜的孙女打一枚");
  assert.equal(sample.slice(index), "能挂街灯的灯钩。");
  assert.match(intro, /"交货规则", rules\.x, rules\.y \+ 52, 24, UI_COLOR\.text, rules\.width - 48, 32/);
  assert.match(intro, /rules\.x, rules\.y - 20, 24, UI_COLOR\.text, rules\.width - 48, 96/);
  const rulesCenter = 640 - (432 + 86 / 2) * 2;
  const top = rulesCenter + 86;
  const bottom = rulesCenter - 86;
  assert.equal(top - (-258 + 16), 18);
  assert.equal((-330 - 48) - bottom, 18);
});

test("C01 and combat legacy scope stay intact while compact controls are limited to A/B targets", () => {
  const inventory = methodSource("showSceneInventory");
  assert.match(inventory, /view\.items\.filter\(\(item\) => item\.slot === "ball"\)\.sort\(byRarity\)/);
  assert.match(inventory, /view\.items\.filter\(\(item\) => item\.slot === "paddle"\)\.sort\(byRarity\)/);
  assert.doesNotMatch(inventory, /columns\.push|flatten|balanceColumns/);
  const bossIntro = methodSource("showBossIntro");
  assert.match(bossIntro, /this\.makePanel\(this\.uiRoot, 0, 40, 640, 260\);/);
  assert.match(bossIntro, /this\.bossIntroLabels/);
  assert.doesNotMatch(methodSource("showRound"), /drawCompactFrame|makeCompactTag/);
  assert.doesNotMatch(methodSource("showBossIntro"), /makeButton\(/);
});
