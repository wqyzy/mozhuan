import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const viewSource = fs.readFileSync(new URL("../game/assets/scripts/presentation/GrayboxView.ts", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const gameSource = fs.readFileSync(new URL("../game/assets/scripts/runtime/GrayboxGame.ts", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const textSource = fs.readFileSync(new URL("../game/assets/scripts/data/text.ts", import.meta.url), "utf8").replace(/\r\n/g, "\n");

function methodSource(source, name) {
  const candidates = ["  " + name + "(", "  private " + name + "("]
    .map((signature) => source.indexOf(signature))
    .filter((index) => index >= 0);
  assert.ok(candidates.length > 0, "missing method " + name);
  const start = Math.min(...candidates);
  const end = source.indexOf("\n  }", start);
  assert.notEqual(end, -1, "missing method end " + name);
  return source.slice(start, end + 4);
}

test("pause overlay keeps resume and adds exit game button routing back to home", () => {
  assert.match(textSource, /"sys\.pause\.resume": "继续游戏"/);
  assert.match(textSource, /"sys\.pause\.exit": "退出游戏"/);
  const paused = methodSource(viewSource, "setPaused");
  assert.match(paused, /sys\.pause\.resume[\s\S]*?TOGGLE_PAUSE/);
  assert.match(paused, /sys\.pause\.exit[\s\S]*?BACK_TO_HOME/);
  assert.match(gameSource, /case "BACK_TO_HOME": this\.showHome\(\); return;/);
  const showHome = methodSource(gameSource, "showHome");
  assert.match(showHome, /this\.simulation = null;/);
  assert.match(showHome, /this\.userPaused = false;/);
  assert.match(showHome, /this\.grayboxView\.setPaused\(false\);/);
});

test("pause panel is tall enough for title, hint and two 96-high buttons without overlap", () => {
  const paused = methodSource(viewSource, "setPaused");
  const panel = paused.match(/this\.makePanel\(overlay,\s*0,\s*0,\s*(\d+),\s*(\d+)\)/);
  assert.ok(panel, "pause panel missing");
  const panelHeight = Number(panel[2]);
  const buttonYs = [...paused.matchAll(/this\.makeButton\([^\n]*?,\s*0,\s*(-?\d+),\s*420,\s*96,/g)].map((m) => Number(m[1]));
  assert.equal(buttonYs.length, 2, "expected resume + exit buttons");
  const [resumeY, exitY] = buttonYs;
  assert.ok(resumeY > exitY, "resume sits above exit");
  assert.ok((resumeY - 48) - (exitY + 48) >= 16, "buttons must not touch each other");
  const topY = Math.max(resumeY, exitY) + 48;
  const bottomY = Math.min(resumeY, exitY) - 48;
  assert.ok(topY <= panelHeight / 2 - 8, "top button stays inside panel");
  assert.ok(bottomY >= -panelHeight / 2 + 8, "bottom button stays inside panel");
});

test("pause overlay buttons both sit on the overlay and overlay is removed on unpause", () => {
  const paused = methodSource(viewSource, "setPaused");
  assert.match(paused, /resume\.parent = overlay/);
  assert.match(paused, /exit\.parent = overlay/);
  assert.match(paused, /if \(this\.pauseOverlay\)[\s\S]*?this\.pauseOverlay\.removeFromParent\(\)/);
});
