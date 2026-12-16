import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const viewSource = fs.readFileSync(new URL("../game/assets/scripts/presentation/GrayboxView.ts", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const gameSource = fs.readFileSync(new URL("../game/assets/scripts/runtime/GrayboxGame.ts", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const platformSource = fs.readFileSync(new URL("../game/assets/scripts/services/douyin-platform.ts", import.meta.url), "utf8");
const commandSource = fs.readFileSync(new URL("../game/assets/scripts/presentation/ViewCommand.ts", import.meta.url), "utf8");
const { createDouyinPlatform } = await import("../game/assets/scripts/services/douyin-platform.ts");

function fakeTt({ checkScene, navigateToScene } = {}) {
  const showListeners = new Set();
  const hideListeners = new Set();
  const calls = { checkScene: [], navigateToScene: [] };
  const tt = {
    onShow(callback) { showListeners.add(callback); return () => showListeners.delete(callback); },
    onHide(callback) { hideListeners.add(callback); return () => hideListeners.delete(callback); },
    checkScene(options) { calls.checkScene.push(options); checkScene?.(options); },
    navigateToScene(options) { calls.navigateToScene.push(options); navigateToScene?.(options); },
  };
  return { tt, calls, showListeners, hideListeners, emitShow(payload) { for (const callback of Array.from(showListeners)) callback(payload); } };
}

function methodSource(source, name) {
  const candidates = ["  " + name + "(", "  private " + name + "("].map((sig) => source.indexOf(sig)).filter((index) => index >= 0);
  assert.ok(candidates.length > 0, "missing " + name);
  const start = Math.min(...candidates);
  const end = source.indexOf("\n  }", start);
  assert.notEqual(end, -1, "missing end of " + name);
  return source.slice(start, end + 4);
}

test("Douyin platform checks the sidebar scene, reads the latest onShow launch and navigates with tt.navigateToScene", async () => {
  const fake = fakeTt({ checkScene: (options) => options.success({ isExist: true }), navigateToScene: () => {} });
  const platform = createDouyinPlatform({ tt: fake.tt });
  assert.ok(platform.sidebar, "Douyin adapter must expose the sidebar port");
  assert.equal(await platform.sidebar.isAvailable(), true);
  assert.deepEqual(fake.calls.checkScene.map((options) => options.scene), ["sidebar"]);
  assert.equal(platform.sidebar.isFromSidebar(), false);
  const seen = [];
  const unsubscribe = platform.lifecycle.onShow(() => seen.push(platform.sidebar.isFromSidebar()));
  fake.emitShow({ launch_from: "homepage", location: "sidebar_card" });
  assert.deepEqual(seen, [true]);
  assert.equal(platform.sidebar.isFromSidebar(), true);
  fake.emitShow({ launch_from: "homepage", location: "other_entry" });
  assert.deepEqual(seen, [true, false]);
  assert.equal(platform.sidebar.isFromSidebar(), false);
  assert.equal(platform.sidebar.navigate(), true);
  assert.deepEqual(fake.calls.navigateToScene.map((options) => options.scene), ["sidebar"]);
  unsubscribe();
  assert.equal(fake.showListeners.size, 0);
});

test("sidebar capability degrades safely on unsupported hosts and checkScene failures", async () => {
  const failing = createDouyinPlatform({ tt: { checkScene: (options) => options.fail({ errMsg: "checkScene:fail unsupported" }) } });
  assert.equal(await failing.sidebar.isAvailable(), false);
  assert.ok(failing.getDiagnostics().some((item) => item.operation === "sidebar.checkScene"));
  const missing = createDouyinPlatform({ tt: {} });
  assert.equal(await missing.sidebar.isAvailable(), false);
  assert.equal(missing.sidebar.navigate(), false);
});

test("sidebar capability stays wired but Settings no longer shows its entry button", () => {
  assert.match(commandSource, /\{ type: "GO_SIDEBAR" \}/);
  const settings = methodSource(viewSource, "showSettings");
  assert.doesNotMatch(settings, /sys\.settings\.sidebar|GO_SIDEBAR/);
  assert.match(settings, /this\.makeButton\(MVP_TEXT\["sys\.settings\.back"\], 0, -400, 460, 96/);
  assert.match(gameSource, /case "GO_SIDEBAR": this\.openSidebar\(\); return;/);
  assert.match(methodSource(gameSource, "openSidebar"), /this\.platform\.sidebar\?\.navigate\(\)/);
  assert.match(gameSource, /this\.\s*sidebarAvailable/);
  assert.match(platformSource, /\.navigateToScene/);
  assert.match(platformSource, /scene: "sidebar"/);
  assert.match(platformSource, /launch_from === "homepage" && record\?\.location === "sidebar_card"/);
});
