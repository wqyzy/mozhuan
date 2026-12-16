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
  const start = source.indexOf("const P08_TOOL_SELECT_LAYOUT");
  const end = source.indexOf("const UI_COLOR", start);
  assert.ok(start >= 0 && end > start, "missing P08 layout block");
  const executable = stripTypeScriptTypes(source.slice(start, end) + "\n;globalThis.__p08 = { layout: P08_TOOL_SELECT_LAYOUT, emptyLayout: P08_EMPTY_LAYOUT, screenRect: p05ScreenRect };");
  const context = {};
  vm.runInNewContext(executable, context);
  return context.__p08;
}

const p08 = loadLayout();
const rect = (value) => JSON.parse(JSON.stringify(p08.screenRect(value)));

test("P08 puts 开炉 directly under the order panel and a full-width tool box below it", () => {
  assert.deepEqual(JSON.parse(JSON.stringify(p08.layout)), {
    back: { x: 21, y: 30, width: 48, height: 48 },
    plaque: { x: 73, y: 34, width: 266, height: 40 },
    summary: { x: 21, y: 94, width: 318, height: 56 },
    primary: { x: 21, y: 158, width: 318, height: 48 },
    box: { x: 21, y: 216, width: 318, height: 404 },
    boxTitleY: 164,
    grid: { x: 31, y: 256, columns: 3, rows: 3, cellWidth: 94, cellHeight: 78, gapX: 8, gapY: 8 },
    detail: { x: 31, y: 516, width: 298, height: 92 },
    cellIconY: 22,
    cellLabelY: -40,
  });
});

test("P08 开炉, order panel and tool box share the same width and centre", () => {
  const { summary, primary, box } = p08.layout;
  assert.equal(primary.width, summary.width);
  assert.equal(box.width, summary.width);
  assert.equal(primary.x, summary.x);
  assert.equal(box.x, summary.x);
});

function cellRect(index) {
  const L = p08.layout;
  const column = index % L.grid.columns;
  const row = Math.floor(index / L.grid.columns);
  return rect({
    x: L.grid.x + column * (L.grid.cellWidth + L.grid.gapX),
    y: L.grid.y + row * (L.grid.cellHeight + L.grid.gapY),
    width: L.grid.cellWidth,
    height: L.grid.cellHeight,
  });
}

test("P08 3x3 grid holds 不带炉具 + all eight tools without overlap and above the detail panel", () => {
  const L = p08.layout;
  const box = rect(L.box);
  const titleTopEdge = L.boxTitleY + 14;
  const titleBottomEdge = L.boxTitleY - 14;
  assert.ok(box.y + box.height / 2 >= titleTopEdge, "box title inside the box top");
  const firstCell = cellRect(0);
  assert.ok(titleBottomEdge >= firstCell.y + firstCell.height / 2, "box title clears the first cell");
  const cells = Array.from({ length: L.grid.columns * L.grid.rows }, (_, index) => cellRect(index));
  for (const cell of cells) {
    assert.ok(cell.x - cell.width / 2 >= box.x - box.width / 2, "cell keeps a visible left inset inside the box");
    assert.ok(cell.x + cell.width / 2 <= box.x + box.width / 2, "cell keeps a visible right inset inside the box");
    assert.ok(cell.y - cell.height / 2 >= box.y - box.height / 2, "cell stays inside the box bottom");
  }
  for (let row = 0; row < L.grid.rows; row++) {
    for (let column = 1; column < L.grid.columns; column++) {
      const left = cells[row * L.grid.columns + column - 1];
      const right = cells[row * L.grid.columns + column];
      assert.ok(left.x + left.width / 2 < right.x - right.width / 2, "columns stay separated");
    }
  }
  for (let row = 1; row < L.grid.rows; row++) {
    for (let column = 0; column < L.grid.columns; column++) {
      const upper = cells[(row - 1) * L.grid.columns + column];
      const lower = cells[row * L.grid.columns + column];
      assert.ok(upper.y - upper.height / 2 > lower.y + lower.height / 2, "rows stay separated");
    }
  }
  const lastCell = cells[cells.length - 1];
  const detail = rect(L.detail);
  assert.ok(detail.y + detail.height / 2 <= lastCell.y - lastCell.height / 2, "detail panel sits below the grid");
  assert.ok(detail.y - detail.height / 2 >= box.y - box.height / 2, "detail panel stays inside the box bottom");
  assert.ok(box.y - box.height / 2 >= -1280 + 40, "tool box stays inside the safe bottom");
});

test("P08 empty state shrinks its panel and moves the action group together without overlap", () => {
  const E = p08.emptyLayout;
  assert.deepEqual(JSON.parse(JSON.stringify(E)), {
    empty: { x: 21, y: 210, width: 318, height: 210 },
    primary: { x: 45, y: 445, width: 270, height: 48 },
    shop: { x: 45, y: 505, width: 270, height: 48 },
  });
  const summary = rect(p08.layout.summary);
  const empty = rect(E.empty);
  const primary = rect(E.primary);
  const shop = rect(E.shop);
  assert.ok(summary.y - summary.height / 2 >= empty.y + empty.height / 2, "summary above empty panel");
  assert.ok(empty.y - empty.height / 2 >= primary.y + primary.height / 2, "empty panel above primary");
  assert.ok(primary.y - primary.height / 2 >= shop.y + shop.height / 2, "primary above shop");
});

test("P08 summary panel leaves visible padding around the 96px customer avatar", () => {
  const summary = rect(p08.layout.summary);
  assert.ok(summary.height >= 112, "summary must hold a 96px avatar with at least 8px padding");
  assert.equal(summary.height - 96, 16);
});

test("P08 cells show icon plus name and include 不带炉具 without any pagination", () => {
  const tools = methodSource("showToolSelect");
  assert.match(tools, /const box = p05ScreenRect\(P08_TOOL_SELECT_LAYOUT\.box\)/);
  assert.match(tools, /makePanel\(this\.uiRoot, box\.x, box\.y, box\.width, box\.height\)/);
  assert.match(tools, /MVP_TEXT\["sys\.tool\.boxTitle"\], 0, P08_TOOL_SELECT_LAYOUT\.boxTitleY, 20/);
  assert.match(tools, /const cellTools: Array<FurnaceToolDefinition \| null> = \[null, \.\.\.tools\]\.slice\(0, cellCount\)/);
  assert.match(tools, /makeAssetSprite\(V05_TOOL_ASSETS\[tool\.id\], node, 0, L\.cellIconY, 48, 48\)/);
  assert.match(tools, /name\.node\.setPosition\(0, L\.cellLabelY, 0\)/);
  assert.match(tools, /makePanel\(this\.uiRoot, detail\.x, detail\.y, detail\.width, detail\.height\)/);
  assert.match(tools, /"得：" \+ resolveText\("tool\." \+ selectedTool\.id \+ "\.benefit"\), 0, detail\.y \+ 8, 18/);
  assert.match(tools, /"失：" \+ resolveText\("tool\." \+ selectedTool\.id \+ "\.cost"\), 0, detail\.y - 40, 18/);
  assert.doesNotMatch(tools, /翻页/);
  assert.doesNotMatch(tools, /toolSelectPage/);
  const L = p08.layout;
  const cellHeight = L.grid.cellHeight * 2;
  const half = cellHeight / 2;
  assert.ok(L.cellIconY + 24 <= half, "cell icon fits inside the cell");
  assert.ok(L.cellLabelY - 15 >= -half, "cell name fits inside the cell");
  assert.ok(L.cellIconY - 24 - (L.cellLabelY + 15) >= 12, "cell icon and name keep separate bands");
});

test("P08 开炉 is the only orange primary action and shows the chosen tool", () => {
  const tools = methodSource("showToolSelect");
  assert.match(tools, /const selectedTool = tools\.find\(\(tool\) => tool\.id === selectedToolId\) \?\? null;/);
  assert.match(tools, /const primaryLabel = selectedTool \? formatText\(MVP_TEXT\["sys\.tool\.primaryWith"\], \{ tool: selectedTool\.name \}\) : MVP_TEXT\["sys\.tool\.primary"\];/);
  assert.match(tools, /this\.makeButton\(primaryLabel, primary\.x, primary\.y, primary\.width, primary\.height, \(\) => this\.command\(\{ type: "CONFIRM_TOOL" \}\), true, 24\)/);
  assert.equal((tools.match(/makeButton\([^\n]*, true, 24\)/g) || []).length, 1, "only 开炉 is an accent button");
  const text = fs.readFileSync(new URL("../game/assets/scripts/data/text.ts", import.meta.url), "utf8");
  assert.match(text, /"sys\.tool\.primary": "开炉"/);
  assert.match(text, /"sys\.tool\.primaryWith": "开炉 · \{tool\}"/);
  assert.match(text, /"sys\.tool\.boxTitle": "选一件炉具（不选就直接开炉）"/);
});

test("P08 selected cell is marked with a copper-orange outline and 已选 tag", () => {
  const tools = methodSource("showToolSelect");
  const mark = methodSource("markSelectedToolRow");
  assert.match(tools, /const selected = tool \? selectedToolId === tool\.id : selectedToolId === null;/);
  assert.match(tools, /if \(selected\) this\.markSelectedToolRow\(node, rect\.width, rect\.height, rect\.height \/ 2 - 26\)/);
  assert.match(mark, /g\.strokeColor = UI_COLOR\.primary/);
  assert.match(mark, /g\.lineWidth = 6/);
  assert.match(mark, /g\.rect\(-width \/ 2 \+ 6, -height \/ 2 \+ 6, width - 12, height - 12\)/);
  assert.match(mark, /MVP_TEXT\["sys\.tool\.selected"\], 0, 0, 18, UI_COLOR\.price, 68, 26/);
  assert.match(mark, /tag\.node\.setPosition\(width \/ 2 - 40, tagY, 0\)/);
  const text = fs.readFileSync(new URL("../game/assets/scripts/data/text.ts", import.meta.url), "utf8");
  assert.match(text, /"sys\.tool\.selected": "已选"/);
  assert.match(text, /"sys\.tool\.select": "开工前可带 1 件炉具"/);
  assert.match(text, /"sys\.tool\.noneHint": "空手开炉：不带任何炉具的得与失。"/);
});

test("P08 detail panel keeps the approved tool tradeoff copy without crowding the grid", () => {
  const tools = methodSource("showToolSelect");
  assert.match(tools, /sys\.tool\.select[\s\S]*?, 24, UI_COLOR\.muted, 300, 32/);
  assert.match(tools, /summary\.y \+ 18, 24/);
  assert.match(tools, /summary\.y - 18, 24/);
  assert.match(tools, /sys\.tool\.noneHint[\s\S]*?, 18, UI_COLOR\.muted/);
  assert.match(tools, /sys\.tool\.emptyBody[\s\S]*?, 24, UI_COLOR\.text, 520, 56/);
  assert.match(tools, /sys\.tool\.emptyHint[\s\S]*?, 24, UI_COLOR\.muted, 520, 32/);
  assert.match(tools, /"推荐打法：" \+ resolveText\("sys\.scene\.build\." \+ order\.buildTag\)/);
  const text = fs.readFileSync(new URL("../game/assets/scripts/data/text.ts", import.meta.url), "utf8");
  assert.match(text, /"sys\.scene\.build\.multi-ball": "多球齐发"/);
  assert.match(text, /"sys\.scene\.build\.chain": "打墙反弹"/);
  assert.match(text, /"sys\.scene\.build\.precision": "瞄准核心"/);
  assert.match(text, /"tool\.split-hammer\.benefit": "碰挡板每 2\.5 秒分裂 1 球（自身最多 4 球）；球速 -35%"/);
});

test("P08 empty-state secondary action is a full-size 返回 that goes back to the order list", () => {
  const tools = methodSource("showToolSelect");
  assert.match(tools, /this\.makeButton\("返回", shop\.x, shop\.y, shop\.width, shop\.height,[\s\S]*?OPEN_SCENE_ORDERS[\s\S]*?OPEN_ORDERS[\s\S]*?, false, 24\)/);
  assert.doesNotMatch(tools, /去铺子/);
  assert.doesNotMatch(tools, /v05\.ui\.icon\.furnace/);
});
