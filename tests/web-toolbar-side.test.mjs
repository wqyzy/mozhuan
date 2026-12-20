import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const postprocess = fs.readFileSync(path.join(ROOT, "scripts/postprocess-web-release.mjs"), "utf8");

test("PC zoom toolbar sits beside the phone frame instead of overlaying the game", () => {
  assert.doesNotMatch(postprocess, /#toolbar \{ position: fixed; left: 50%; bottom: 12px;/);
  assert.match(postprocess, /#stage-inner \{[^}]*flex-direction: row;[^}]*gap: 16px;/);
  assert.match(postprocess, /#toolbar \{ position: sticky; top: 50vh; transform: translateY\(-50%\); align-self: flex-start;/);
  assert.match(postprocess, /body\.mobile #toolbar \{ display: none; \}/);
  assert.match(postprocess, /body\.mobile #stage-inner \{ padding: 0; gap: 0; \}/);
});

test("Zoom toolbar keeps the same button/label width and groups zoom-in above zoom-out", () => {
  assert.match(postprocess, /#toolbar button \{[^}]*width: 52px; height: 32px;/);
  assert.match(postprocess, /#toolbar #zoom-label \{ width: 52px;/);
  const template = postprocess.slice(postprocess.indexOf('<div id="toolbar"'), postprocess.indexOf('</div>', postprocess.indexOf('<div id="toolbar"')));
  assert.ok(template.indexOf('id="zoom-in"') < template.indexOf('id="zoom-label"'));
  assert.ok(template.indexOf('id="zoom-label"') < template.indexOf('id="zoom-out"'));
  assert.ok(template.indexOf('id="zoom-out"') < template.indexOf('id="zoom-reset"'));
});
