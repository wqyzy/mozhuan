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
  assert.ok(start >= 0 && end > start, "missing P05 layout block");
  const block = source.slice(start, end);
  const executable = stripTypeScriptTypes(block + "\n;globalThis.__p05 = { layout: P05_SCENE_ORDERS_LAYOUT, screenRect: p05ScreenRect };");
  const context = {};
  vm.runInNewContext(executable, context);
  return context.__p05;
}

const p05 = loadLayout();

test("P05 layout matches the approved one-screen ticket skeleton", () => {
  assert.deepEqual(JSON.parse(JSON.stringify(p05.layout)), {
    back: { x: 21, y: 34, width: 40, height: 40 },
    plaque: { x: 73, y: 34, width: 266, height: 40 },
    request: { x: 21, y: 80, width: 318, height: 30 },
    progressY: 122,
    orders: { x: 21, y: 144, width: 318, height: 60, stepY: 64, count: 5 },
    chests: { x: 25, y: 466, width: 86, height: 72, stepX: 112 },
    actions: { leftX: 21, rightX: 189, y: 570, width: 150, height: 40 },
  });
});

test("P05 screen rectangles stay inside the 720x1280 safe area", () => {
  const rect = (value) => JSON.parse(JSON.stringify(p05.screenRect(value)));
  assert.deepEqual(rect(p05.layout.back), { x: -278, y: 532, width: 80, height: 80 });
  assert.deepEqual(rect(p05.layout.plaque), { x: 52, y: 532, width: 532, height: 80 });
  assert.deepEqual(rect(p05.layout.orders), { x: 0, y: 292, width: 636, height: 120 });
  const action = rect({ x: p05.layout.actions.leftX, y: p05.layout.actions.y, width: p05.layout.actions.width, height: p05.layout.actions.height });
  assert.equal(action.y, -540);
  assert.equal(action.y - action.height / 2, -580);
  assert.ok(action.y - action.height / 2 >= -600);
  const scoreRow = 640 - p05.layout.progressY * 2;
  const firstTicketTop = rect(p05.layout.orders).y + rect(p05.layout.orders).height / 2;
  assert.ok(scoreRow - 16 > firstTicketTop, "score row must sit above the first ticket");
  const chestCenter = p05.layout.chests.x + p05.layout.chests.width / 2;
  const lastChestCenter = chestCenter + p05.layout.chests.stepX * 2;
  assert.equal((chestCenter + lastChestCenter) / 2, 180, "three chest entries must be horizontally centered");
  const ordersRect = rect(p05.layout.orders);
  const ordersBottom = ordersRect.y - ordersRect.height / 2;
  const chestsRect = rect({ x: p05.layout.chests.x, y: p05.layout.chests.y, width: p05.layout.chests.width, height: p05.layout.chests.height });
  const chestTop = chestsRect.y + chestsRect.height / 2;
  assert.ok(ordersBottom - chestTop >= 4, "large chest art clears the fifth order ticket");
  const tagTop = chestsRect.y - chestsRect.height / 2 - 52;
  assert.ok(tagTop - (action.y + action.height / 2) >= 12, "chest caption clears the footer actions");
  assert.ok(action.y - action.height / 2 >= -600, "enlarged chest row leaves a bottom safe margin");
});

test("P05 uses v3 tickets and never uses the C03 inventory sheet as a page background", () => {
  const orders = methodSource("showSceneOrders");
  const card = methodSource("makeSceneOrderCard");
  assert.match(card, /v05\.ui\.v3\.ticket/);
  assert.doesNotMatch(orders, /v05\.ui\.card/);
  assert.doesNotMatch(orders, /返回场景大厅/);
  assert.match(orders, /P05_SCENE_ORDERS_LAYOUT\.back/);
  assert.match(card, /v05\.ui\.v3\.ticket\.normal/);
  assert.doesNotMatch(card, /ticket\.selected/);
});

test("P05 order cards show 96px ware, status and price without overflow", () => {
  const card = methodSource("makeSceneOrderCard");
  assert.match(card, /DISPLAY_SIZE_SPEC\.ware\.medium/);
  assert.match(card, /order\.basePrice/);
  assert.match(card, /sys\.scene\.orderLocked|sys\.scene\.orderCurrent|sys\.scene\.orderCompleted/);
  assert.doesNotMatch(card, /, 84, 84\)/);
  assert.match(card, /statusKind/);
  assert.match(card, /UI_COLOR\.price/);
  assert.match(card, /makeTicketCurrentFrame/);
  assert.match(card, /, 208, 24, 150, statusColor\)/);
  assert.match(card, /setPosition\(208, -10, 0\)/);
});

test("P05 chest entries own the threshold copy and the title does not repeat it", () => {
  const orders = methodSource("showSceneOrders");
  assert.match(orders, /chest\.threshold/);
  assert.doesNotMatch(orders, /sys\.scene\.chestProgress[^\n]*threshold/);
  assert.match(orders, /OrderRequestStrip/);
  assert.match(orders, /drawCompactFrame\(requestStrip\.addComponent\(Graphics\), request\.width, request\.height, "paper"\)/);
  assert.match(source, /const P05_SCENE_CHEST_TIERS = \["bronze", "silver", "gold"\] as const/);
  assert.match(orders, /this\.makeSceneChestButton\(tier, chest\.claimed \? "open" : "closed"/);
  assert.match(orders, /locked \? 0\.6 : 1/);
  assert.match(orders, /const text = chest\.claimed \? "已打开" : chest\.unlocked \? "点击打开" : chest\.threshold \+ " 分解锁"/);
  assert.match(orders, /const tone: CompactControlTone = chest\.claimed \? "paper" : chest\.unlocked \? "accent" : "brown"/);
  assert.match(orders, /const tag = this\.makeCompactTag\(text, rect\.x, plateY, 208, 52, PIXEL_FONT\.body, tone\)/);
  assert.match(orders, /plate\.name = "SceneChestTagButton:" \+ tier/);
  assert.match(orders, /if \(plate && chest\.unlocked && !chest\.claimed\)/);
  assert.match(orders, /plate\.on\(Input\.EventType\.TOUCH_END, \(\) => this\.command\(\{ type: "CLAIM_SCENE_CHEST", sceneId: view\.sceneId, threshold: chest\.threshold \}\), this\)/);
  assert.doesNotMatch(orders, /v05\.ui\.v3\.nameplate/);
});

test("P05 chest buttons load all six tier-state sprites and disable finished or locked chests", () => {
  const button = methodSource("makeSceneChestButton");
  assert.match(button, /this\.makeAssetSprite\("v05\.ui\.chest\." \+ tier \+ "\." \+ state/);
  assert.match(button, /sprite\.node\.setPosition\(0, pressed \? -4 : 0, 0\)/);
  assert.match(button, /if \(!disabled\) \{/);
  assert.match(button, /node\.on\(Input\.EventType\.TOUCH_END, \(\) => \{ pressed = false; paint\(\); onClick\(\); \}, this\)/);
  assert.match(button, /node\.setPosition\(x, y, 0\)/);
  assert.match(button, /node\.addComponent\(UITransform\)\.contentSize = new Size\(width, height\)/);
  assert.doesNotMatch(button, /roundRect|g\.circle/);
});

test("P05 progress row sits above the ticket list instead of behind it", () => {
  const orders = methodSource("showSceneOrders");
  assert.match(orders, /const progressY = 640 - P05_SCENE_ORDERS_LAYOUT\.progressY \* 2/);
  assert.match(orders, /sys\.scene\.totalScore/);
  assert.match(orders, /已打开 .*\/3/);
  assert.match(orders, /horizontalAlign = Label\.HorizontalAlign\.LEFT/);
  assert.match(orders, /UI_COLOR\.price, 300, 32/);
});

test("P05 playstyle tags use plain-language copy", () => {
  const text = fs.readFileSync(new URL("../game/assets/scripts/data/text.ts", import.meta.url), "utf8");
  assert.match(text, /"sys\.scene\.build\.multi-ball": "多球齐发"/);
  assert.match(text, /"sys\.scene\.build\.chain": "打墙反弹"/);
  assert.match(text, /"sys\.scene\.build\.precision": "瞄准核心"/);
});
