import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DISPLAY_SIZE_SPEC } from "../game/assets/scripts/presentation/theme/components.ts";

const source = readFileSync(new URL("../game/assets/scripts/presentation/GrayboxView.ts", import.meta.url), "utf8");
const layoutSource = source.match(/const P16_SETTLEMENT_LAYOUT = \{([\s\S]*?)\} as const;/)?.[1] ?? "";

function layoutNumber(key) {
  const match = layoutSource.match(new RegExp(key + ":\\s*(-?\\d+)"));
  assert.ok(match, "missing layout key " + key);
  return Number(match[1]);
}

test("P16 settlement merges short score metrics into one line and enlarges breakdown fonts", () => {
  const settlement = source.slice(source.indexOf("showSettlement("), source.indexOf("showCodex("));
  assert.match(settlement, /shortMetrics\.join\(" · "\)/, "short metrics are joined into one line");
  assert.match(settlement, /breakdown\.forEach\(\(item, index\)/, "breakdown items are still iterated dynamically");
  assert.match(settlement, /comboLine = breakdownLabels\[item\.key\] \+ " " \+ earned \+ "\/" \+ item\.max \+ suffix/);
  assert.match(settlement, /L\.breakdownRow1Y, L\.breakdownFont/);
  assert.match(settlement, /L\.breakdownRow2Y, L\.breakdownFont/);
  assert.match(settlement, /L\.breakdownHintY, L\.breakdownHintFont/);
  const font = layoutNumber("breakdownFont");
  const hintFont = layoutNumber("breakdownHintFont");
  assert.ok(font >= 24, "breakdown metrics font must be enlarged from the old 18");
  assert.ok(hintFont >= 20, "breakdown hint font must be enlarged from the old 16");
  const width = layoutNumber("breakdownWidth");
  assert.ok(width > 0 && width <= 580 - 24, "metric row keeps side padding inside the 580px breakdown panel");
});

test("P16 breakdown rows and hint stay inside the breakdown panel", () => {
  const breakdownY = Number(layoutSource.match(/breakdown:\s*\{\s*x:\s*0,\s*y:\s*(-?\d+),\s*width:\s*(\d+),\s*height:\s*(\d+)\s*\}/)?.[1]);
  const breakdownHeight = Number(layoutSource.match(/breakdown:\s*\{\s*x:\s*0,\s*y:\s*(-?\d+),\s*width:\s*(\d+),\s*height:\s*(\d+)\s*\}/)?.[3]);
  assert.ok(Number.isFinite(breakdownY) && breakdownHeight > 0);
  const top = breakdownY + breakdownHeight / 2;
  const bottom = breakdownY - breakdownHeight / 2;
  const row1 = layoutNumber("breakdownRow1Y");
  const row2 = layoutNumber("breakdownRow2Y");
  const hint = layoutNumber("breakdownHintY");
  assert.ok(row1 + 17 <= top, "row 1 stays inside panel top");
  assert.ok(row1 - 17 > row2 + 17, "row 1 and row 2 do not overlap");
  assert.ok(row2 - 17 > hint + 14, "row 2 clears the hint line");
  assert.ok(hint - 14 >= bottom, "hint line stays inside panel bottom");
});

test("P16 customer delivery line uses a large font and clears the avatar", () => {
  const settlement = source.slice(source.indexOf("showSettlement("), source.indexOf("showCodex("));
  assert.match(settlement, /L\.customerTextX, L\.customer\.y, L\.customerTextFont, UI_COLOR\.text, L\.customerTextWidth, L\.customerTextHeight/);
  const font = layoutNumber("customerTextFont");
  assert.ok(font >= 28, "customer line font must be enlarged from the old 18");
  const panelWidth = 580;
  const avatarSize = DISPLAY_SIZE_SPEC.pages.P16.customer;
  const avatarX = layoutNumber("customerAvatarX");
  const textX = layoutNumber("customerTextX");
  const textWidth = layoutNumber("customerTextWidth");
  const textHeight = layoutNumber("customerTextHeight");
  const panelHeight = 140;
  assert.ok(avatarX + avatarSize / 2 < textX - textWidth / 2, "customer text starts right of the avatar");
  assert.ok(textX + textWidth / 2 <= panelWidth / 2 - 12, "customer text keeps right padding inside the panel");
  assert.ok(textHeight <= panelHeight - 24, "customer text box keeps vertical padding inside the strip");
});
