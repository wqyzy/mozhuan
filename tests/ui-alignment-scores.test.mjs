import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { stripTypeScriptTypes } from "node:module";

const viewSource = fs.readFileSync(new URL("../game/assets/scripts/presentation/GrayboxView.ts", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const pixelSource = fs.readFileSync(new URL("../game/assets/scripts/presentation/components/PixelUI.ts", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const textSource = fs.readFileSync(new URL("../game/assets/scripts/data/text.ts", import.meta.url), "utf8").replace(/\r\n/g, "\n");

function methodSource(name) {
  const candidates = ["  " + name + "(", "  private " + name + "("]
    .map((signature) => viewSource.indexOf(signature))
    .filter((index) => index >= 0);
  assert.ok(candidates.length > 0, "missing " + name);
  const start = Math.min(...candidates);
  const end = viewSource.indexOf("\n  }", start);
  assert.notEqual(end, -1, "missing end of " + name);
  return viewSource.slice(start, end + 4);
}

const layoutStart = pixelSource.indexOf("export interface ButtonLayoutOverrides");
const layoutEnd = pixelSource.indexOf("export type PixelTone", layoutStart);
assert.ok(layoutStart >= 0 && layoutEnd > layoutStart, "missing button layout block");
const layoutContext = {};
vm.createContext(layoutContext);
vm.runInContext(stripTypeScriptTypes([
  "const BUTTON_SIZE_SPEC = { lg: { iconSize: 48, gap: 12, paddingX: 20, fontSize: 24 }, md: { iconSize: 48, gap: 12, paddingX: 16, fontSize: 24 }, sm: { iconSize: 32, gap: 8, paddingX: 16, fontSize: 18 }, dock: { iconSize: 32, gap: 8, paddingX: 14, fontSize: 24 } };",
  "const COMPONENT_SPEC = { label: { minFontSize: 10 } };",
  pixelSource.slice(layoutStart, layoutEnd).replace(/\bexport\s+/g, ""),
  "globalThis.__buttonLayout = { measurePixelTextWidth, resolveButtonLayout };",
].join("\n")), layoutContext);
const { measurePixelTextWidth, resolveButtonLayout } = layoutContext.__buttonLayout;

const textContext = {};
vm.createContext(textContext);
vm.runInContext(stripTypeScriptTypes(textSource.replace(/\bexport\s+/g, "") + "\nglobalThis.__text = { MVP_TEXT, formatText };"), textContext);
const { MVP_TEXT, formatText } = textContext.__text;

const scoreStart = viewSource.indexOf("const SCENE_ORDER_MAX_SCORE = 100;");
const scoreEnd = viewSource.indexOf("const HUD_TEXT_COLOR", scoreStart);
assert.ok(scoreStart >= 0 && scoreEnd > scoreStart, "missing scene score helper");
const scoreContext = { MVP_TEXT, formatText };
vm.createContext(scoreContext);
vm.runInContext(stripTypeScriptTypes(viewSource.slice(scoreStart, scoreEnd) + "\nglobalThis.__describeSceneOrderScore = describeSceneOrderScore;"), scoreContext);
const describeSceneOrderScore = scoreContext.__describeSceneOrderScore;

const CHOICE_OVERRIDES = { iconX: -222, labelLeftX: -176, iconSize: 48, gap: 22, paddingX: 20, fontSize: 24 };

test("multiline width is measured by the widest line, not by newline glyphs", () => {
  assert.equal(measurePixelTextWidth("添一把炭", 24), 96);
  assert.equal(measurePixelTextWidth("添一把炭\n+1 球｜球速 +5%", 24), 191);
  assert.equal(measurePixelTextWidth("封这一炉\n挡板 +20% 到终局｜连击倍率上限 -1", 24), 409);
});

test("four single-row homepage dock buttons keep the same centred icon and 24px text layout", () => {
  const labels = ["炉具", "宝箱", "图鉴", "设置"];
  const layouts = labels.map((label) => resolveButtonLayout(150, 96, label, 24, true, "md"));
  for (const layout of layouts) {
    assert.equal(layout.iconSize, 48);
    assert.equal(layout.gap, 12);
    assert.equal(layout.fontSize, 24, "two-character labels keep 24px font");
    assert.equal(layout.textWidth, 48);
    assert.equal(layout.totalWidth, 108);
    assert.equal(layout.iconX, -30);
    assert.equal(layout.labelX, 30);
    assert.equal(layout.labelWidth, 52);
    assert.ok(layout.textWidth <= layout.labelWidth, "label fits the narrow dock button");
  }
  assert.equal(new Set(layouts.map((layout) => layout.iconX)).size, 1);
  assert.equal(new Set(layouts.map((layout) => layout.labelX)).size, 1);
});

test("choice cards keep fixed icon and text columns for three and four cards", () => {
  const cards = [
    ["添一把炭", "+1 球｜球速 +5%"],
    ["换一勺水", "破碎范围 +1 砖｜显形变慢 1.5 秒"],
    ["封这一炉", "挡板 +20% 到终局｜连击倍率上限 -1"],
    ["请帮手", "+1 球；连击窗口 +1 秒｜球速 +5%；挡板宽度 -10%"],
  ];
  for (const height of [154, 120]) {
    const layouts = cards.map(([name, detail]) => resolveButtonLayout(620, height, name + "\n" + detail, 24, true, undefined, CHOICE_OVERRIDES));
    for (const layout of layouts) {
      assert.equal(layout.iconSize, 48);
      assert.equal(layout.iconX, -222);
      assert.equal(layout.labelWidth, 466);
      assert.equal(layout.labelX - layout.labelWidth / 2, -176);
      assert.ok(layout.textWidth <= layout.labelWidth, "copy must fit the fixed text column");
    }
    assert.deepEqual(layouts.slice(0, 3).map((layout) => layout.fontSize), [24, 24, 24]);
    assert.equal(layouts[3].fontSize, 19, "long fourth card copy shrinks without moving either column");
  }
});

test("choice cards render every card with the same title and description font size", () => {
  const choice = methodSource("showChoice");
  // 2026-12-17：四张卡拆成独立标题/说明标签并统一字号，长说明换行而不是把个别卡的字缩小。
  assert.match(choice, /const titleFont = fourCards \? 24 : 28;/);
  assert.match(choice, /const descFont = fourCards \? 17 : 20;/);
  assert.match(choice, /createPixelLabel\(cardNode, card\.name, 54, fourCards \? 29 : 40, \{ fontSize: titleFont/);
  assert.match(choice, /createPixelLabel\(cardNode, card\.benefit \+ "｜" \+ card\.cost, 54, fourCards \? -20 : -28, \{ fontSize: descFont/);
  assert.match(choice, /overflow: "wrap"/);
  assert.doesNotMatch(choice, /card\.name \+ "\\n" \+ card\.benefit/, "no single shrunk multiline label per card");
});

test("homepage dock buttons use the shared centred layout while choice cards keep fixed column overrides", () => {
  assert.doesNotMatch(viewSource, /SHORTCUT_COLUMNS/, "single-row dock buttons no longer need fixed column overrides");
  assert.match(viewSource, /const CHOICE_CARD_COLUMNS: ButtonLayoutOverrides = \{ iconX: -222, labelLeftX: -176, iconSize: 48, gap: 22, paddingX: 20, fontSize: PIXEL_FONT\.body \};/);
  const hub = methodSource("showSceneHub");
  assert.match(hub, /makeButton\(item\.label[^\n]*"compact", "md", true\);/);
  const choice = methodSource("showChoice");
  assert.match(choice, /V05_CARD_ASSETS\[card\.id\][\s\S]{0,120}CHOICE_CARD_COLUMNS/);
  assert.match(methodSource("makeButton"), /label\.horizontalAlign = iconId \? Label\.HorizontalAlign\.LEFT : Label\.HorizontalAlign\.CENTER/);
  assert.match(methodSource("makeButton"), /labelNode\.setPosition\(layout\.labelX, 0, 0\)/);
});

test("every order explains its own score, full marks, gap or unscored state", () => {
  assert.deepEqual({ ...describeSceneOrderScore({ unlocked: true, completed: true, bestScore: 100 }) }, { text: "100/100 分 · 满分", tone: "full" });
  assert.deepEqual({ ...describeSceneOrderScore({ unlocked: true, completed: true, bestScore: 92 }) }, { text: "92/100 分 · 还差 8 分", tone: "partial" });
  assert.deepEqual({ ...describeSceneOrderScore({ unlocked: true, completed: true, bestScore: 96 }) }, { text: "96/100 分 · 还差 4 分", tone: "partial" });
  assert.deepEqual({ ...describeSceneOrderScore({ unlocked: true, completed: true, bestScore: 0 }) }, { text: "0/100 分 · 还差 100 分", tone: "partial" });
  assert.deepEqual({ ...describeSceneOrderScore({ unlocked: true, completed: false, bestScore: 0 }) }, { text: "尚未得分 · 满分 100 分", tone: "unstarted" });
  assert.deepEqual({ ...describeSceneOrderScore({ unlocked: false, completed: false, bestScore: 0 }) }, { text: "满分 100 分 · 未解锁", tone: "locked" });
  assert.deepEqual({ ...describeSceneOrderScore({ unlocked: true, completed: true, bestScore: 120 }) }, { text: "100/100 分 · 满分", tone: "full" });
  assert.deepEqual({ ...describeSceneOrderScore({ unlocked: true, completed: true, bestScore: Number.NaN }) }, { text: "0/100 分 · 还差 100 分", tone: "partial" });
});

test("order tickets place the score in a third aligned row without colliding with the right column", () => {
  const card = methodSource("makeSceneOrderCard");
  assert.match(card, /const scoreInfo = describeSceneOrderScore\(order\);/);
  assert.match(card, /scoreInfo\.tone === "full" \? UI_COLOR\.success : scoreInfo\.tone === "partial" \? UI_COLOR\.price : UI_COLOR\.muted/);
  assert.match(card, /title\.node\.setPosition\(-30, 32, 0\); title\.horizontalAlign = Label\.HorizontalAlign\.LEFT/);
  assert.match(card, /meta\.node\.setPosition\(-30, 0, 0\); meta\.horizontalAlign = Label\.HorizontalAlign\.LEFT/);
  assert.match(card, /score\.node\.setPosition\(-30, -33, 0\); score\.horizontalAlign = Label\.HorizontalAlign\.LEFT/);
  const rows = [{ y: 32, h: 30 }, { y: 0, h: 28 }, { y: -33, h: 28 }];
  const ticketTop = 60;
  const ticketBottom = -60;
  for (const row of rows) {
    assert.ok(row.y + row.h / 2 <= ticketTop - 12, "row keeps top inset");
    assert.ok(row.y - row.h / 2 >= ticketBottom + 10, "row keeps bottom inset");
  }
  for (let i = 1; i < rows.length; i++) {
    const upperBottom = rows[i - 1].y - rows[i - 1].h / 2;
    const lowerTop = rows[i].y + rows[i].h / 2;
    assert.ok(upperBottom - lowerTop >= 3, "rows have a visible gap");
  }
  const leftColumnRight = -30 + 280 / 2;
  const rightColumnLeft = 208 - 150 / 2;
  assert.ok(rightColumnLeft - leftColumnRight >= 20, "score row clears the right-hand status/price column");
});
