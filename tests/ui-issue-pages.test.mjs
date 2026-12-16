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

function loadLayouts() {
  const start = source.indexOf("const P07_ORDER_INTRO_LAYOUT");
  const end = source.indexOf("const UI_COLOR", start);
  assert.ok(start >= 0 && end > start, "missing layout block");
  const executable = stripTypeScriptTypes(source.slice(start, end) + "\n;globalThis.__layouts = { p07: P07_ORDER_INTRO_LAYOUT, p08: P08_TOOL_SELECT_LAYOUT, p17: P17_CODEX_LAYOUT, p05: P05_SCENE_ORDERS_LAYOUT, screenRect: p05ScreenRect };");
  const context = {};
  vm.runInNewContext(executable, context);
  return context.__layouts;
}

const layouts = loadLayouts();

test("shared sprite buttons tint icons light on dark frames while paper cards keep original icon colors", () => {
  const paint = methodSource("paintButton");
  assert.match(paint, /icon\.color = disabled[\s\S]*?style === "compact"[\s\S]*?compactTone === "paper" \? new Color\(255, 255, 255, 255\) : UI_COLOR\.primaryText/);
  assert.match(paint, /style === "button" && useSprite[\s\S]*?paperBackedButton \? new Color\(255, 255, 255, 255\) : UI_COLOR\.primaryText/);
  assert.match(paint, /useSprite[\s\S]{0,80}paperBackedButton \? UI_COLOR\.text : UI_COLOR\.primaryText/);
});

test("P03 shop uses a clean plaque, readable resources, sorted tools and visible effects", () => {
  const shop = methodSource("showShop");
  assert.match(shop, /v05\.ui\.v3\.plaque/);
  assert.doesNotMatch(shop, /v05\.ui\.header\.furnace/);
  assert.match(shop, /UI_COLOR\.text/);
  assert.match(shop, /sortedTools = \[\.\.\.tools\]\.sort/);
  assert.match(shop, /toolSummary\[tool\.id\] \?\? tool\.description/);
  assert.doesNotMatch(shop, /sys\.shop\.settings|SHOW_SETTINGS/);
  assert.match(shop, /sys\.shop\.codex[^\n]+0, -350, 460, 78/);
  assert.match(shop, /sys\.shop\.next[^\n]+0, -450, 460, 82/);
  assert.match(shop, /makeAssetSprite\(V05_TOOL_ASSETS\[tool\.id\], row, -220, 0, 48, 48\)/);
  assert.doesNotMatch(shop, /line\.out\.ajin\.idle\.01/);
});

test("P01 uses dark text on paper, a full third-scene background and no third-scene skip", () => {
  const intro = methodSource("renderIntroScene");
  assert.match(intro, /scene === 1 \? "v05\.bg\.shopInterior" : "v05\.bg\.shop"/);
  assert.doesNotMatch(intro, /"v05\.bg\.battle"/);
  assert.doesNotMatch(intro, /new Color\(255, 246, 224\)/);
  assert.match(intro, /UI_COLOR\.text/);
  assert.doesNotMatch(intro, /跳过过场/);
  assert.match(intro, /"开始营业"/);
  assert.match(intro, /this\.beginScreen\(background, 0, false\)/);
  assert.doesNotMatch(intro, /makePanel\(this\.uiRoot, 0, 430/);
  assert.match(intro, /P01_INTRO_LAYOUT\.buttonWidth, P01_INTRO_LAYOUT\.buttonHeight/);
  assert.match(intro, /P01_INTRO_LAYOUT\.panelWidth, 96/);
  assert.match(intro, /P01_INTRO_LAYOUT\.panelWidth, 200/);
});

test("P07 layout separates commission, information, rules and the only primary action", () => {
  assert.deepEqual(JSON.parse(JSON.stringify(layouts.p07)), {
    back: { x: 21, y: 30, width: 48, height: 48 },
    plaque: { x: 73, y: 34, width: 266, height: 40 },
    commission: { x: 21, y: 96, width: 318, height: 204 },
    info: { x: 21, y: 308, width: 318, height: 112 },
    rules: { x: 21, y: 432, width: 318, height: 86 },
    primary: { x: 45, y: 528, width: 270, height: 48 },
  });
  const intro = methodSource("showOrderIntro");
  assert.doesNotMatch(intro, /makeStarRating/);
  assert.equal((intro.match(/this\.makeButton\(/g) || []).length, 1);
  assert.match(intro, /sys\.order\.intro\.confirm/);
  assert.match(intro, /makeRoundIconButton\("back"/);
});

test("P08 layout keeps tool tradeoffs readable and makes 开炉 the only primary action", () => {
  assert.deepEqual(JSON.parse(JSON.stringify(layouts.p08)), {
    back: { x: 21, y: 30, width: 48, height: 48 },
    plaque: { x: 73, y: 34, width: 266, height: 40 },
    summary: { x: 21, y: 94, width: 318, height: 56 },
    primary: { x: 21, y: 158, width: 318, height: 48 },
    box: { x: 21, y: 216, width: 318, height: 370 },
    boxTitleY: 160,
    rows: { x: 31, y: 260, width: 298, height: 60, stepY: 64, count: 5 },
    rowIconX: -242,
    rowLabelLeftX: -198,
    rowLabelWidth: 476,
  });
  const tools = methodSource("showToolSelect");
  assert.doesNotMatch(tools, /换张订单/);
  assert.match(tools, /得：/);
  assert.match(tools, /失：/);
  assert.match(tools, /MVP_TEXT\["sys\.tool\.primaryWith"\]/);
  assert.match(tools, /tools\.length === 0/);
  assert.doesNotMatch(tools, /去铺子/);
  assert.match(tools, /this\.makeButton\("返回", shop\.x, shop\.y, shop\.width, shop\.height,[\s\S]*?OPEN_SCENE_ORDERS/);
});

test("P10 keeps the approved code-drawn combat visuals and uses the compact decisive-factors HUD", () => {
  const hud = methodSource("updateHud");
  const ensure = methodSource("ensureHud");
  assert.match(hud, /timeRemainingMs/);
  assert.match(hud, /snapshot\.fireLeft/);
  assert.match(hud, /snapshot\.bricksRemaining/);
  assert.match(hud, /snapshot\.coreHitTarget/);
  assert.match(hud, /sys\.hud\.winEither/);
  assert.match(hud, /hudLabels\[1\]\.color = urgentTime/);
  assert.match(hud, /hudLabels\[3\]\.color = fireLeft <= 1/);
  assert.doesNotMatch(hud, /scoreCombo|elapsedMs|overdriveRemainingMs/);
  assert.match(ensure, /BATTLE_HUD_LAYOUT/);
  assert.match(ensure, /hudHintLabel\.node\.active = true|hudHintLabel = this\.makeLabel/);
  assert.doesNotMatch(ensure, /makePanel\(this\.uiRoot, -80, 390/);
  assert.doesNotMatch(methodSource("render"), /drawHudBars/);
  const background = methodSource("drawBackground");
  assert.match(background, /this\.backgroundSprite\.node\.active = false/);
  assert.match(background, /COMBAT_PALETTE\.background/);
  const brick = methodSource("drawV05Brick");
  assert.doesNotMatch(brick, /B12_BRICK_ASSETS/);
  assert.match(brick, /this\.drawBrickBacking/);
  assert.match(brick, /this\.drawBrick/);
  const core = methodSource("drawV05Core");
  assert.match(core, /drawPixelCore/);
  assert.doesNotMatch(core, /v05\.combat\.core/);
  const paddle = methodSource("drawPaddle");
  assert.doesNotMatch(paddle, /v05\.paddle\.wooden-tongs|v05\.combat\.paddle\.tongs/);
  assert.match(paddle, /v05\.skin\.heart/);
  assert.match(paddle, /setAnimationSprite/);
  const ball = methodSource("drawBall");
  assert.match(ball, /COMBAT_BALL_VISUAL_RADIUS/);
  assert.doesNotMatch(ball, /B17_BALL_ASSETS/);
  const render = methodSource("render");
  assert.doesNotMatch(render, /dropPositions|B11_DROP_ASSETS/);
  assert.match(render, /this\.drawDrop\(drop\)/);
});

test("P17 uses image cells, tabs, a bounded detail panel and no C03 page background", () => {
  const codex = methodSource("renderCodex");
  assert.doesNotMatch(codex, /v05\.ui\.card/);
  assert.match(codex, /codexTab/);
  assert.match(codex, /makeButton\("器物"/);
  assert.match(codex, /makeButton\("套装奖励"/);
  assert.match(codex, /112, 112/);
  assert.match(codex, /detail\.y - 116/);
  assert.match(codex, /makeRoundIconButton\("back"/);
  assert.match(codex, /selected\.seen \? selected\.name : "未发现"/);
  assert.match(codex, /尚未发现 · 暂无收集记录/);
  assert.doesNotMatch(codex, /else this\.makeLabel\("？"/);
});

test("P04 settings removes broken decorative art and keeps the saved notice as plain text", () => {
  const settings = methodSource("showSettings");
  assert.doesNotMatch(settings, /v05\.ui\.title\.stamp/);
  assert.doesNotMatch(settings, /v05\.ui\.notice\.warning/);
  assert.match(settings, /this\.makeLabel\(MVP_TEXT\["sys\.settings\.saved"\], 0, 260, 22, UI_COLOR\.muted\)/);
  assert.match(settings, /v05\.ui\.icon\.settings/);
});
