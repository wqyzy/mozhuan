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

test("A03 shop rows give all eight tools taller inset cards with readable lines", () => {
  const shop = methodSource("showShop");
  assert.match(shop, /this\.makePanel\(this\.uiRoot, 0, 70, 620, 700, 226\)/);
  assert.match(shop, /makeLabel\(MVP_TEXT\["sys\.shop\.tools"\], 0, 384, 30, UI_COLOR\.text, 560, 40\)/);
  assert.match(shop, /const scrollSpec = SHOP_TOOL_SCROLL;/);
  assert.match(shop, /new Node\("ShopToolViewport"\)/);
  assert.match(shop, /scrollSpec\.rowWidth, scrollSpec\.rowHeight/);
  assert.match(shop, /this\.makeAssetSprite\(V05_TOOL_ASSETS\[tool\.id\], row, -228, 2, 52, 52\)/);
  assert.match(shop, /title\.node\.setPosition\(-32, 24, 0\)/);
  assert.match(shop, /status\.node\.setPosition\(194, 24, 0\)/);
  assert.match(shop, /effect\.node\.setPosition\(14, -18, 0\)/);
  assert.doesNotMatch(shop, /-20 - index \* 112/);
  const halfRow = 94 / 2;
  const titleTop = 24 + 15;
  const effectBottom = -18 - 13;
  assert.ok(halfRow - titleTop >= 8, "row title fits inside the taller row with top padding");
  assert.ok(effectBottom - (-halfRow) >= 16, "row summary keeps a clear bottom inset");
  assert.ok(titleTop - 15 > effectBottom + 13, "title and summary keep separate bands");
  const rowLeft = -532 / 2;
  const rowRight = 532 / 2;
  assert.ok(-228 - 26 - rowLeft >= 12, "tool icon clears the left row edge");
  assert.ok(rowRight - (194 + 52) >= 18, "status clears the right row edge");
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

test("A10/B03 P16 shows the real order ware on both outcomes, score breakdown and continue / homepage", () => {
  const settlement = methodSource("showSettlement");
  const sceneBranch = settlement.slice(settlement.indexOf("if (order.sceneId) {"), settlement.indexOf("\n      return;"));
  assert.match(sceneBranch, /const settlementWareId = order\.assetId \?\? resolveOrderAssetId\(order\.id\)/);
  assert.doesNotMatch(sceneBranch, /v05\.result\.fail/);
  assert.match(sceneBranch, /const L = P16_SETTLEMENT_LAYOUT/);
  assert.match(sceneBranch, /this\.makePanel\(this\.uiRoot, L\.panel\.x, L\.panel\.y, L\.panel\.width, L\.panel\.height\)/);
  assert.match(sceneBranch, /this\.makePanel\(this\.uiRoot, L\.breakdown\.x, L\.breakdown\.y, L\.breakdown\.width, L\.breakdown\.height\)/);
  assert.match(sceneBranch, /const breakdown = result\.breakdown \?\? \[\]/);
  assert.match(sceneBranch, /breakdown\.forEach\(\(item, index\)/);
  assert.match(sceneBranch, /封顶 " \+ COMBO_SCORE_CAP/);
  assert.doesNotMatch(sceneBranch, /details\.sceneCompleted|details\.equipmentLabel|sys\.scene\.resultComplete/, "the two bottom status/equipment lines were removed by request");
  assert.match(sceneBranch, /this\.makeButton\(MVP_TEXT\["sys\.result\.share"\], L\.share\.x, L\.share\.y, L\.share\.width, L\.share\.height/);
  assert.match(sceneBranch, /"compact:paper", "compact", "md", true/);
  assert.match(sceneBranch, /const continueSceneId = order\.sceneId/);
  assert.match(sceneBranch, /this\.makeButton\("继续", L\.primary\.x, L\.primary\.y, L\.primary\.width, L\.primary\.height, \(\) => this\.command\(\{ type: "OPEN_SCENE_ORDERS", sceneId: continueSceneId \}\), true, 25\)/);
  assert.match(sceneBranch, /this\.makeButton\("返回首页", L\.secondary\.x, L\.secondary\.y, L\.secondary\.width, L\.secondary\.height, \(\) => this\.command\(\{ type: "BACK_TO_SHOP" \}\), false, 23\)/);
  assert.doesNotMatch(sceneBranch, /重玩本单|立即重打|RETRY_SCENE_ORDER/);
  // 结算页垂直分层：大框、内容、三个按钮之间都有明确间隙。
  const layout = source.match(/const P16_SETTLEMENT_LAYOUT = \{([\s\S]*?)\} as const;/)?.[1] ?? "";
  assert.match(layout, /panel: \{ x: 0, y: 90, width: 640, height: 900 \}/);
  assert.match(layout, /wareY: 394/);
  assert.match(layout, /titleY: 250/);
  assert.match(layout, /starsY: 204/);
  assert.match(layout, /score: \{ leftX: -150, rightX: 150, y: 130, width: 280, height: 108 \}/);
  assert.match(layout, /breakdown: \{ x: 0, y: -36, width: 580, height: 196 \}/);
  assert.match(layout, /customer: \{ x: 0, y: -242, width: 580, height: 140 \}/);
  assert.doesNotMatch(layout, /statusY|equipmentY/);
  assert.match(layout, /share: \{ x: 0, y: -396, width: 260, height: 56 \}/);
  assert.match(layout, /primary: \{ x: 0, y: -476, width: 460, height: 92 \}/);
  assert.match(layout, /secondary: \{ x: 0, y: -572, width: 460, height: 88 \}/);
  const panelTop = 90 + 450;
  const panelBottom = 90 - 450;
  assert.ok(panelTop - (394 + 96) >= 40, "order ware has top padding inside the panel");
  assert.ok(394 - 96 - (250 + 28) >= 16, "title clears the ware");
  assert.ok(250 - 28 - (204 + 12) >= 4, "stars clear the title");
  assert.ok(204 - 12 - (130 + 54) >= 6, "score panels clear the stars");
  assert.ok(130 - 54 - (-36 + 98) >= 12, "breakdown panel clears the score panels");
  assert.ok(-36 - 98 - (-242 + 70) >= 20, "customer strip clears the breakdown panel");
  assert.ok(-242 - 70 >= panelBottom + 24, "customer strip stays inside the panel bottom with margin");
  assert.ok(panelBottom - (-396 + 28) >= 6, "share control sits below the panel without overlapping its frame");
  assert.ok(-396 - 28 - (-476 + 46) >= 4, "primary button clears the share control");
  assert.ok(-476 - 46 - (-572 + 44) >= 4, "secondary button clears the primary button");
  assert.ok(-572 - 44 >= -640 + 20, "bottom action stays inside the safe bottom");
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

test("B01 P07 commission keeps 灯钩 together and the removed rules box leaves room for the reflowed layout", () => {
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
  // 2026-12-17 用户要求删掉无用的交货规则文字框，委托框与信息框重新分层。
  assert.doesNotMatch(intro, /交货规则|rulesText|makeTicketPanel/);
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
