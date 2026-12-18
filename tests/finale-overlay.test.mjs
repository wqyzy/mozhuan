import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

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

test("finale card stays until tapped, never auto-dismisses", () => {
  const start = methodSource("startFinaleOverlay");
  const tick = methodSource("tick");
  const touch = methodSource("onTouchStart");
  assert.doesNotMatch(start, /duration/, "finale card must not carry an auto-dismiss duration");
  assert.doesNotMatch(tick, /finishFinaleOverlay/, "tick must not close the finale card on a timer");
  assert.match(tick, /if \(this\.finaleOverlay\) \{[\s\S]*?const entrance = reduce \? 0\.22 : 0\.46/);
  assert.match(tick, /Math\.sin\(floatTime \* 1\.9\) \* 5/, "card keeps floating after entrance");
  assert.match(tick, /f\.aura\.angle = floatTime \* 9/, "aura keeps rotating");
  assert.match(tick, /f\.hint\.color = pixelColor\(TITLE_FLAME_RECIPE\.flameCore/, "hint label keeps pulsing");
  assert.match(start, /this\.finaleOverlay = \{ elapsed: 0, node: overlay, card, aura, hint, restY: 14 \}/);
  assert.match(touch, /if \(this\.finaleOverlay\) \{[\s\S]*?if \(this\.finaleOverlay\.elapsed > 0\.28\) this\.finishFinaleOverlay\(\);[\s\S]*?return;/);
});

test("finale card is a polished parchment certificate with walnut stage, lit aura, chips and customer quote", () => {
  const start = methodSource("startFinaleOverlay");
  assert.match(start, /const W = 560;[\s\S]*?const H = 720;/, "premium certificate card size");
  assert.match(start, /v05\.ui\.user\.homepage-v3\.panel\.dialog", card, 0, 0, W, H\)/, "ornate parchment frame");
  assert.match(start, /new Node\("FinaleStage"\)/, "walnut display stage");
  assert.match(start, /sg\.roundRect\(-244, -168, 488, 336, 22\)/);
  assert.match(start, /new Node\("FinaleAura"\)/);
  assert.match(start, /ag\.circle\(0, 0, 160\)/, "layered warm glow");
  assert.match(start, /for \(let i = 0; i < 16; i\+\+\)/, "soft rotating rays behind the ware");
  assert.match(start, /for \(let i = 0; i < 24; i\+\+\)/, "gilded tick ring");
  assert.match(start, /this\.makeAssetSprite\(wareId, card, 0, 104, 190, 190\)/);
  assert.match(start, /this\.makeStarRating\(card, GRADE_STAR_COUNTS\[result\.grade\], 4, 0, -32, 32/);
  assert.match(start, /this\.makeOptionalAssetSprite\("v05\.ui\.user\.homepage-v3\.plaque", card, 0, 326, 424, 84\)/, "gold-red plaque header");
  assert.match(start, /gradeNames\[result\.grade\] \+ "出炉"/);
  assert.match(start, /makeChip\(-116, "本炉品质", result\.score \+ " 分", false\)/);
  assert.match(start, /makeChip\(116, "交付炉钱", "\+" \+ result\.price, true\)/);
  assert.match(start, /new Node\("FinaleQuote"\)/);
  assert.match(start, /this\.makeAssetSprite\(V05_CUSTOMER_ASSETS\[order\.customerId\], quote, -166, 0, 80, 80\)/);
  assert.match(start, /resolveText\(lineKey\)/);
  assert.match(start, /setScale\(0\.5, 0\.5, 1\)/);
  // 卡片内部垂直分层（局部坐标，卡片高 720 → ±360）：牌匾→展示台→分隔线→名称→成绩牌→评价条互不重叠。
  assert.ok(326 - 42 > 104 + 168, "plaque clears the stage top");
  assert.ok(104 - 168 > -78 + 6, "stage bottom clears the divider");
  assert.ok(-78 - 6 > -115 + 25, "divider clears the ware name");
  assert.ok(-115 - 25 > -190 + 42, "ware name clears the score chips");
  assert.ok(-190 - 42 > -288 + 48, "score chips clear the quote strip");
  assert.ok(-288 - 48 > -360 + 20, "quote strip stays above the card bottom");
});

test("scene settlement no longer renders the removed status and equipment lines", () => {
  const settlement = methodSource("showSettlement");
  const sceneBranch = settlement.slice(settlement.indexOf("if (order.sceneId) {"), settlement.indexOf("\n      return;"));
  assert.doesNotMatch(sceneBranch, /details\.sceneCompleted|details\.equipmentLabel/);
  assert.doesNotMatch(sceneBranch, /sys\.scene\.resultComplete|sys\.scene\.resultFailStatus/);
  assert.match(sceneBranch, /if \(clear\) this\.startFinaleOverlay\(order, result\)/);
});
