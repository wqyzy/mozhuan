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

test("P08 empty-state back action is a full-size 返回 without an icon", () => {
  const tools = methodSource("showToolSelect");
  assert.match(tools, /this\.makeButton\("返回",/);
  assert.match(tools, /540,\s*96|P08_EMPTY_LAYOUT\.shop/);
  assert.match(tools, /OPEN_SCENE_ORDERS[\s\S]*OPEN_ORDERS/);
  assert.doesNotMatch(tools, /makeButton\("返回"[^\n]*v05\.ui\.icon/);
});
