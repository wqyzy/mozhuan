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
  const start = source.indexOf("const P17_CODEX_LAYOUT");
  const end = source.indexOf("const UI_COLOR", start);
  assert.ok(start >= 0 && end > start, "missing P17 layout block");
  const executable = stripTypeScriptTypes(source.slice(start, end) + "\n;globalThis.__p17 = { layout: P17_CODEX_LAYOUT, screenRect: p05ScreenRect };");
  const context = {};
  vm.runInNewContext(executable, context);
  return context.__p17;
}

const p17 = loadLayout();
const rect = (value) => JSON.parse(JSON.stringify(p17.screenRect(value)));

test("P17 keeps a 5 by 5 grid and separates summary, tabs, grid and detail", () => {
  assert.deepEqual(JSON.parse(JSON.stringify(p17.layout)), {
    back: { x: 21, y: 30, width: 48, height: 48 },
    plaque: { x: 80, y: 34, width: 259, height: 40 },
    summary: { x: 21, y: 80, width: 318, height: 32 },
    tabs: { x: 21, y: 116, width: 318, height: 32 },
    grid: { x: 32, y: 150, cell: 56, gap: 4, columns: 5, rows: 5 },
    detail: { x: 21, y: 458, width: 318, height: 170 },
    sets: { x: 21, y: 156, width: 318, height: 88, stepY: 94, count: 3 },
    appearance: { x: 21, y: 438, width: 318, height: 184 },
  });
  const L = p17.layout;
  const summary = rect(L.summary);
  const tabs = rect(L.tabs);
  assert.ok(summary.y - summary.height / 2 >= tabs.y + tabs.height / 2, "summary above tabs");
  const gridTop = L.grid.y * 2;
  const gridBottom = (L.grid.y + L.grid.rows * L.grid.cell + (L.grid.rows - 1) * L.grid.gap) * 2;
  assert.ok(tabs.y - tabs.height / 2 >= gridTop, "tabs above grid");
  const detail = rect(L.detail);
  assert.ok(detail.y + detail.height / 2 <= gridBottom, "grid above detail");
  assert.ok(detail.y - detail.height / 2 >= -1280 + 40, "detail inside bottom safe area");
  const firstSet = rect(L.sets);
  assert.ok(firstSet.y + firstSet.height / 2 <= tabs.y - tabs.height / 2, "tabs above first set row");
  const lastSet = rect({ x: L.sets.x, y: L.sets.y + (L.sets.count - 1) * L.sets.stepY, width: L.sets.width, height: L.sets.height });
  const appearance = rect(L.appearance);
  assert.ok(lastSet.y - lastSet.height / 2 >= appearance.y + appearance.height / 2, "third set row clears the appearance panel");
  assert.ok(appearance.y - appearance.height / 2 >= -1280 + 40, "appearance panel stays inside the bottom safe area");
  for (let index = 1; index < L.sets.count; index++) {
    const upper = rect({ x: L.sets.x, y: L.sets.y + (index - 1) * L.sets.stepY, width: L.sets.width, height: L.sets.height });
    const lower = rect({ x: L.sets.x, y: L.sets.y + index * L.sets.stepY, width: L.sets.width, height: L.sets.height });
    assert.ok(upper.y - upper.height / 2 > lower.y + lower.height / 2, "set rows stay separated");
  }
  const backRect = rect(L.back);
  const plaqueRect = rect(L.plaque);
  assert.ok(plaqueRect.x - plaqueRect.width / 2 > backRect.x + backRect.width / 2, "back button no longer overlaps the title plaque");
});

test("P17 summary, tabs, names, details, rarity counts and set copy stay readable at 24px", () => {
  const codex = methodSource("renderCodex");
  assert.match(codex, /const back = p05ScreenRect\(P17_CODEX_LAYOUT\.back\)/);
  assert.match(codex, /const plaque = p05ScreenRect\(P17_CODEX_LAYOUT\.plaque\)/);
  assert.match(codex, /summary\.y, 24, UI_COLOR\.text, summary\.width - 24, 32/);
  assert.match(codex, /makeButton\("器物", -96, tabs\.y, 176, tabs\.height[\s\S]*?, PIXEL_FONT\.body, false, undefined, undefined, "compact", "md", true\)/);
  assert.match(codex, /makeButton\("套装奖励", 96, tabs\.y, 176, tabs\.height[\s\S]*?, PIXEL_FONT\.body, false, undefined, undefined, "compact", "md", true\)/);
  assert.match(codex, /entry\.seen \? entry\.name : "未发现", 0, -24, 24/);
  assert.match(codex, /detail\.y \+ 116, PIXEL_FONT\.body, UI_COLOR\.text/);
  assert.match(codex, /detail\.y \+ 76, PIXEL_FONT\.body, UI_COLOR\.text/);
  assert.match(codex, /detail\.y \+ 36, 24/);
  assert.match(codex, /detail\.y - 36, 24, UI_COLOR\.text/);
  assert.match(codex, /detail\.y - 72, 24, UI_COLOR\.muted/);
  assert.match(codex, /detail\.y - 116, PIXEL_FONT\.body, UI_COLOR\.muted/);
  assert.match(codex, /set\.name \+ "  " \+ set\.current[\s\S]*?, 24, textColor, 500, 32/);
  assert.match(codex, /\(locked \? "未解锁 · " : ""\) \+ "奖励：" \+ set\.reward, 0, 0, 24, textColor, 500, 32/);
  assert.match(codex, /"还差："[\s\S]*?, 24, textColor, 500, 32/);
  // 2026-12-17：已完成的行要写清收集条件，并在末尾标注（已完成）。
  assert.match(codex, /"条件：" \+ set\.description \+ "（已完成）"/);
  // 2026-12-17：未解锁套装显示灰色锁定票券且按钮禁用；点套装行只预览对应皮肤。
  assert.match(codex, /const locked = !set\.unlocked;/);
  assert.match(codex, /const textColor = locked \? UI_COLOR\.muted : UI_COLOR\.text;/);
  assert.match(codex, /!locked && rowSkin === this\.codexSelectedLook, 1, locked, undefined, locked \? "v05\.ui\.v3\.ticket\.locked" : "v05\.ui\.v3\.ticket\.selected"/);
  // 2026-12-17：外观区只列套装皮肤，点皮肤先预览，再由「装备 / 卸下」换装。
  assert.match(codex, /const currentLook = PADDLE_LOOK_OPTIONS\.find\(\(option\) => option\.id === this\.codexPaddleLook\)/);
  assert.match(codex, /"当前挡板外观：" \+ currentLook\.label, 0, appearance\.y \+ 148, 24, UI_COLOR\.text, 560, 32/);
  assert.match(codex, /const previewLook = this\.paddleLookPreview\(selectedLook\.id\)/);
  assert.match(codex, /this\.setSpriteTint\(previewSprite, previewLook\.tint\)/);
  assert.match(codex, /"来源：" \+ selectedLook\.source, 0, appearance\.y - 2, 18, UI_COLOR\.muted, 560, 24/);
  assert.match(codex, /SET_PADDLE_LOOK_OPTIONS\.forEach/);
  assert.match(codex, /const actionLabel = actionDisabled \? "已卸下" : equipped \? "卸下" : "装备";/);
  assert.match(codex, /SELECT_PADDLE_LOOK/);
  const preview = methodSource("paddleLookPreview");
  assert.match(preview, /PADDLE_LOOK_FRAME\[look\]/);
  assert.match(preview, /"v05\.A03\." \+ frame/);
  assert.match(preview, /"v05\.A02\.0"/);
});

test("P17 unknown cells do not show an unexplained question mark", () => {
  const codex = methodSource("renderCodex");
  assert.doesNotMatch(codex, /else this\.makeLabel\("？"/);
  assert.match(codex, /entry\.seen \? entry\.name : "未发现"/);
});

test("P17 unknown detail keeps name, image and status consistent", () => {
  const codex = methodSource("renderCodex");
  assert.match(codex, /if \(!selected\.seen\) this\.makeLabel\("？"/);
  assert.match(codex, /selected\.seen \? selected\.name : "未发现"/);
  assert.match(codex, /!selected\.seen \? "尚未发现 · 暂无收集记录"/);
  assert.doesNotMatch(codex, /尚未在场景订单中出现/);
});

test("P17 set rows leave room for three 24px lines and do not crowd the border or appearance panel", () => {
  const codex = methodSource("renderCodex");
  assert.match(codex, /P17_CODEX_LAYOUT\.sets\.height/);
  assert.match(codex, /title\.node\.setPosition\(-14, 40, 0\)/);
  assert.match(codex, /reward\.node\.setPosition\(-14, 0, 0\)/);
  assert.match(codex, /detail\.node\.setPosition\(-14, -40, 0\)/);
  const rowHeight = p17.layout.sets.height * 2;
  const half = rowHeight / 2;
  const lineHeight = 32;
  const topLine = 40 + lineHeight / 2;
  const bottomLine = -40 - lineHeight / 2;
  assert.ok(half - topLine >= 24, "first line keeps clear space from the top border");
  assert.ok(bottomLine - (-half) >= 24, "last line keeps clear space from the bottom border");
  assert.ok((40 - lineHeight / 2) - (0 + lineHeight / 2) >= 8, "title and reward lines keep a visible gap");
  assert.ok((0 - lineHeight / 2) - (-40 + lineHeight / 2) >= 8, "reward and missing lines keep a visible gap");
});

test("P17 set row progress uses the shared unlock rule instead of the old rarity criteria", () => {
  const game = fs.readFileSync(new URL("../game/assets/scripts/runtime/GrayboxGame.ts", import.meta.url), "utf8").replace(/\r\n/g, "\n");
  const showCodex = game.slice(game.indexOf("private showCodex("), game.indexOf("private chooseSkin("));
  assert.match(showCodex, /getSetProgress\(this\.saveData\.codex, this\.saveData\.sceneProgress\)/);
  assert.doesNotMatch(showCodex, /minimumRarity/);
  assert.doesNotMatch(showCodex, /四件器物达到稀有|五件器物达到史诗/);
});

test("P17 set reward refresh keeps the current tab so skin selection does not jump back to wares", () => {
  const codex = methodSource("showCodexV05");
  assert.match(codex, /keepTab = false/);
  assert.match(codex, /if \(!keepTab\) this\.codexTab = "wares";/);
  const game = fs.readFileSync(new URL("../game/assets/scripts/runtime/GrayboxGame.ts", import.meta.url), "utf8").replace(/\r\n/g, "\n");
  assert.match(game, /if \(this\.screen === "Codex"\) this\.showCodex\(true\);/);
  assert.match(game, /this\.saveData\.paddleLook, this\.availablePaddleLooks\(\)/);
});

test("P17 grid art and names keep clear space from cell borders and inner texture", () => {
  const codex = methodSource("renderCodex");
  assert.match(codex, /entry\.assetId, node, 0, 16, 40, 40/);
  assert.match(codex, /resolveCodexAssetId\(entry\.id\), node, 0, 16, 40, 40/);
  assert.match(codex, /entry\.seen \? entry\.name : "未发现", 0, -24, 24/);
  assert.match(codex, /name\.node\.setPosition\(0, -24, 0\)/);
});
