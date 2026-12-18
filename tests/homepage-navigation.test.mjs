import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const viewSource = fs.readFileSync(new URL("../game/assets/scripts/presentation/GrayboxView.ts", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const gameSource = fs.readFileSync(new URL("../game/assets/scripts/runtime/GrayboxGame.ts", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const commandSource = fs.readFileSync(new URL("../game/assets/scripts/presentation/ViewCommand.ts", import.meta.url), "utf8").replace(/\r\n/g, "\n");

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

test("scene hub title clicks route back to the title homepage", () => {
  assert.match(commandSource, /\{ type: "BACK_TO_HOME" \}/);
  assert.match(gameSource, /case "BACK_TO_HOME": this\.showHome\(\); return;/);
  const hub = methodSource(viewSource, "showSceneHub");
  assert.match(hub, /炉火不熄/);
  assert.match(hub, /TOUCH_END/);
  assert.match(hub, /BACK_TO_HOME/);
});

test("guide opened from the title homepage returns to the title homepage", () => {
  const guideBack = methodSource(gameSource, "returnFromGuide");
  assert.match(guideBack, /this\.guideReturnScreen === "Home"\) this\.showHome\(\)/);
});
