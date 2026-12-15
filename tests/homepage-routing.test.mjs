import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const runtimePath = new URL("../game/assets/scripts/runtime/GrayboxGame.ts", import.meta.url);
const viewPath = new URL("../game/assets/scripts/presentation/GrayboxView.ts", import.meta.url);
const runtimeSource = fs.readFileSync(runtimePath, "utf8").replace(/\r\n/g, "\n");
const viewSource = fs.readFileSync(viewPath, "utf8").replace(/\r\n/g, "\n");

function methodSource(source, name) {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const signature = new RegExp("^  (?:private |public )?(?:async )?" + escaped + "\\([^;\\n]*\\)[^;\\n]*\\{", "m");
  const match = signature.exec(source);
  assert.ok(match, "missing method " + name);
  const start = match.index;
  const end = source.indexOf("\n  }", start);
  assert.notEqual(end, -1, "missing method end for " + name);
  return source.slice(start, end + 4);
}

test("runtime exposes Home as a distinct screen", () => {
  assert.match(runtimeSource, /export type RuntimeScreen =[\s\S]*?\| "Home"/);
});

test("initialization routes new players to intro and returning players to homepage", () => {
  const source = methodSource(runtimeSource, "initialize");
  assert.match(source, /if \(this\.saveData\.pendingSettlement\) this\.showPendingSettlement\(this\.saveData\.pendingSettlement\);\s*else this\.showStartupScreen\(\);/);

  const startup = methodSource(runtimeSource, "showStartupScreen");
  assert.match(startup, /if \(!this\.saveData\.introSeen\) this\.showIntro\(\);\s*else this\.showHome\(\);/);
  const intro = methodSource(runtimeSource, "showIntro");
  assert.match(intro, /this\.screen = "Intro";/);
  assert.match(intro, /this\.grayboxView\.showIntro\(\(skipped\) => this\.completeIntro\(skipped\)\);/);
});

test("showHome clears round navigation and renders the dedicated homepage", () => {
  const source = methodSource(runtimeSource, "showHome");
  assert.match(source, /this\.simulation = null;/);
  assert.match(source, /this\.currentOrder = null;/);
  assert.match(source, /this\.screen = "Home";/);
  assert.match(source, /this\.grayboxView\.showHome\(\(\) => this\.showSceneHub\(\)\);/);
});

test("storefront and default back-to-shop routes resolve to the title homepage", () => {
  assert.match(methodSource(runtimeSource, "showStorefront"), /this\.showHome\(\);/);
  const back = methodSource(runtimeSource, "backToShop");
  assert.match(back, /this\.showStorefront\(\);/);
  assert.doesNotMatch(back, /this\.showSceneHub\(\);\s*\}\s*$/);
});

test("checkout returns to the title homepage with or without a pending settlement", () => {
  const source = methodSource(runtimeSource, "checkout");
  assert.match(source, /if \(!pending\) \{\s*this\.showStorefront\(\);/);
  assert.match(source, /this\.saveData = checkout\(this\.saveData, pending\.roundId\);[\s\S]*?this\.showStorefront\(\);/);
});

test("reset and automation save loading honor the first-run intro flag", () => {
  const expose = methodSource(runtimeSource, "exposeAutomation");
  assert.match(expose, /loadSaveDataForAutomation:[\s\S]*?if \(this\.saveData\.pendingSettlement\) this\.showPendingSettlement\(this\.saveData\.pendingSettlement\);\s*else this\.showStartupScreen\(\);/);
  assert.match(expose, /resetSave:[\s\S]*?this\.showStartupScreen\(\);/);
});

test("title homepage reuses P01 scene zero with a single start-business action", () => {
  const home = methodSource(viewSource, "showHome");
  assert.match(home, /this\.introActive = true;/);
  assert.match(home, /this\.introOnDone = onStart;/);
  assert.match(home, /this\.renderIntroScene\(0, true\);/);

  const scene = methodSource(viewSource, "renderIntroScene");
  assert.match(scene, /private renderIntroScene\(scene: number, home = false\)/);
  assert.match(scene, /if \(home\) this\.makeButton\("开始营业"[\s\S]*?this\.finishIntro\(false\)/);
  assert.doesNotMatch(scene, /跳过过场/);
  assert.doesNotMatch(scene, /v05\.ware\.denggou/);
});

test("first-run intro is mandatory and completion enters the scene hub", () => {
  const intro = methodSource(viewSource, "showIntro");
  assert.match(intro, /this\.renderIntroScene\(0\);/);
  const complete = methodSource(runtimeSource, "completeIntro");
  assert.match(complete, /introSeen: true/);
  assert.match(complete, /this\.showSceneHub\(\);/);
});

test("scene settlement success and failure both continue to orders and provide a direct homepage action", () => {
  const source = methodSource(viewSource, "showSettlement");
  const scene = source.slice(source.indexOf("if (order.sceneId) {"), source.indexOf("\n      return;"));
  assert.equal((scene.match(/this\.makeButton\("继续"/g) ?? []).length, 1);
  assert.equal((scene.match(/this\.makeButton\("返回首页"/g) ?? []).length, 1);
  assert.match(scene, /type: "OPEN_SCENE_ORDERS", sceneId: continueSceneId/);
  assert.match(scene, /type: "BACK_TO_SHOP"/);
  assert.doesNotMatch(scene, /重玩本单|立即重打|RETRY_SCENE_ORDER/);
});
