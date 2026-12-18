import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { stripTypeScriptTypes } from "node:module";

const source = fs.readFileSync(new URL("../game/assets/scripts/presentation/GrayboxView.ts", import.meta.url), "utf8").replace(/\r\n/g, "\n");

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
  const start = source.indexOf("const P07_ORDER_INTRO_LAYOUT");
  const end = source.indexOf("const UI_COLOR", start);
  assert.ok(start >= 0 && end > start, "missing P07 layout block");
  const executable = stripTypeScriptTypes(source.slice(start, end) + "\n;globalThis.__p07 = { layout: P07_ORDER_INTRO_LAYOUT, screenRect: p05ScreenRect };");
  const context = {};
  vm.runInNewContext(executable, context);
  return context.__p07;
}

const p07 = loadLayout();
const rect = (value) => JSON.parse(JSON.stringify(p07.screenRect(value)));

test("P07 layout keeps the approved skeleton without the removed rules box and gives the back button a 48dp hit area", () => {
  assert.deepEqual(JSON.parse(JSON.stringify(p07.layout)), {
    back: { x: 21, y: 30, width: 48, height: 48 },
    plaque: { x: 73, y: 34, width: 266, height: 40 },
    commission: { x: 21, y: 88, width: 318, height: 248 },
    info: { x: 21, y: 352, width: 318, height: 136 },
    primary: { x: 45, y: 520, width: 270, height: 48 },
  });
});

test("P07 screen rectangles stay inside the safe area and do not overlap", () => {
  const L = p07.layout;
  const back = rect(L.back);
  const plaque = rect(L.plaque);
  assert.deepEqual(back, { x: -270, y: 532, width: 96, height: 96 });
  assert.ok(back.x - back.width / 2 >= -360 + 42, "back button inside safe X");
  assert.ok(back.y + back.height / 2 <= 1280 - 58, "back button inside safe top");
  const commission = rect(L.commission);
  const info = rect(L.info);
  const primary = rect(L.primary);
  assert.ok(back.y - back.height / 2 >= commission.y + commission.height / 2, "header above commission");
  assert.ok(commission.y - commission.height / 2 >= info.y + info.height / 2, "commission above info");
  assert.ok(info.y - info.height / 2 >= primary.y + primary.height / 2, "info above primary");
  assert.ok(primary.y - primary.height / 2 >= -1280 + 66, "primary inside safe bottom");
});

test("P07 request, price, goal and playstyle all use the approved body size", () => {
  const intro = methodSource("showOrderIntro");
  assert.match(intro, /this\.breakOrderRequest\(order\.requestText \?\? orderText\(order, "reason"\)\), 0, 0, 24, UI_COLOR\.text, 420, 120/);
  assert.match(intro, /sys\.order\.intro\.base[\s\S]*?, 24, UI_COLOR\.muted, 560, 32/);
  assert.match(intro, /sys\.order\.intro\.goal[\s\S]*?, 24, UI_COLOR\.text, 560, 32/);
  assert.match(intro, /RARITY_NAMES\[order\.rarity \?\? "normal"\] \+ "订单", 0, 0, 24, UI_COLOR\.muted, 560, 32/);
  assert.doesNotMatch(intro, /交货规则|rulesText|makeTicketPanel/);
});

test("P07 long commission copy breaks before its object so the ware name stays together", () => {
  const intro = methodSource("showOrderIntro");
  assert.match(intro, /this\.breakOrderRequest/);
  const breakSource = methodSource("breakOrderRequest");
  assert.match(breakSource, /preferred = \["能挂", "能提", "照得稳"/);
  assert.match(breakSource, /const index = clean\.indexOf\(token\)/);
  assert.match(breakSource, /clean\.slice\(0, index\) \+ "\\n" \+ clean\.slice\(index\)/);
});

test("P07 labels the playstyle in plain language instead of showing jargon alone", () => {
  const intro = methodSource("showOrderIntro");
  assert.match(intro, /"推荐打法：" \+ resolveText\("sys\.scene\.build\." \+ order\.buildTag\)/);
  const text = fs.readFileSync(new URL("../game/assets/scripts/data/text.ts", import.meta.url), "utf8");
  assert.match(text, /"sys\.scene\.build\.multi-ball": "多球齐发"/);
  assert.match(text, /"sys\.scene\.build\.chain": "打墙反弹"/);
  assert.match(text, /"sys\.scene\.build\.precision": "瞄准核心"/);
});

test("P07 no longer renders the redundant delivery-rules copy and reflows the commission inside its panel", () => {
  const intro = methodSource("showOrderIntro");
  assert.doesNotMatch(intro, /交货规则|rulesText|makeTicketPanel/);
  // 2026-12-19 用户反馈：器物、品级徽章与刷新按钮挤在右侧太丑，改为左器物（月洞底纹）+ 右竖列（品级在上、刷新在下）。
  assert.match(intro, /const wareX = -122;/);
  assert.match(intro, /const wareY = commission\.y - 44;/);
  assert.match(intro, /const sideX = 122;/);
  assert.match(intro, /this\.makeOrderIntroWareHalo\(wareX, wareY\);/);
  assert.match(intro, /this\.makeAssetSprite\(order\.assetId, this\.uiRoot, wareX, wareY, DISPLAY_SIZE_SPEC\.pages\.P07\.ware/);
  assert.match(intro, /else this\.drawWareGlyph\(order\.id, wareX, wareY, DISPLAY_SIZE_SPEC\.pages\.P07\.ware\)/);
  assert.match(intro, /this\.makeRarityBadge\(this\.uiRoot, order\.rarity \?\? "normal", sideX, wareY \+ 48, 56, true\)/);
  assert.match(intro, /sideX, wareY - 54, 184, 60/);
  assert.match(intro, /getSceneOrderRerollCost\(order\.sceneId\)/);
  assert.match(intro, /sys\.order\.rerollCost/);
});

test("P07 keeps one primary action, a rarity reroll control and a full-size return hit area", () => {
  const intro = methodSource("showOrderIntro");
  assert.equal((intro.match(/this\.makeButton\(/g) || []).length, 2, "one confirm button plus one scene-order rarity reroll button");
  assert.match(intro, /sys\.order\.intro\.confirm/);
  assert.match(intro, /REROLL_SCENE_ORDER_RARITY/);
  assert.match(intro, /makeRoundIconButton\("back", back\.x, back\.y, back\.width/);
  assert.ok(rect(p07.layout.primary).height >= 96, "primary hit height at least 48 logical pixels");
});

test("P07 reworked ware, rarity badge and reroll button stay separated inside the commission panel", () => {
  const commission = rect(p07.layout.commission);
  // 与 showOrderIntro 的新布局一致：commission.y=216 → wareY=172。
  const wareX = -122;
  const wareY = commission.y - 44;
  const sideX = 122;
  const wareHalf = 96;
  const badgeTop = wareY + 48 + 38;
  const badgeLabelBottom = wareY + 48 - 56 / 2 - 4 - 22;
  const buttonTop = wareY - 54 + 30;
  const buttonBottom = wareY - 54 - 30;
  const buttonLeft = sideX - 184 / 2;
  const buttonRight = sideX + 184 / 2;
  const panelInnerRight = commission.x + commission.width / 2 - 32;
  assert.ok(wareX + wareHalf < buttonLeft, "ware stays left of the reroll button");
  assert.ok(badgeLabelBottom > buttonTop + 12, "rarity badge label keeps a visible gap above the reroll button");
  assert.ok(buttonRight <= panelInnerRight, "reroll button stays inside the commission panel");
  assert.ok(buttonBottom > commission.y - commission.height / 2 + 32, "reroll button stays above the panel inner bottom");
  assert.ok(wareY + 108 < commission.y + commission.height / 2 - 120, "ware halo stays below the customer request row");
  assert.ok(badgeTop < commission.y + commission.height / 2 - 120, "rarity badge stays below the customer request row");
  const halo = methodSource("makeOrderIntroWareHalo");
  assert.match(halo, /disc\(108, withAlpha\(paperDeep, 0\.42\)\)/);
  assert.match(halo, /disc\(102, withAlpha\(paperShade, 0\.9\)\)/);
  assert.doesNotMatch(halo, /Math\.random|Date\.now|#[0-9a-fA-F]{6}/);
});
