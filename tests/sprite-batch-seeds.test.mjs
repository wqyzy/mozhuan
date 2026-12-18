import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const script = "scripts/sn-sprite-batch.py";
const manifest = JSON.parse(readFileSync(new URL("../scripts/sn-sprite-batches.json", import.meta.url), "utf8"));
const characters = manifest.batches.characters;
const wares = manifest.batches.wares;

function dry(batch, only) {
  const args = ["-X", "utf8", script, "--batch", batch, "--dry"];
  if (only !== undefined) args.push("--only", only);
  const result = spawnSync("python", args, {
    cwd: root,
    encoding: "utf8",
    env: { ...process.env, PYTHONUTF8: "1" },
    timeout: 30_000,
  });
  assert.equal(result.error, undefined, "python --dry should start");
  assert.equal(result.status, 0, result.stderr || result.stdout);
  assert.match(result.stdout, /--dry 模式，未生图/, "must use dry-run mode");
  const rows = [...result.stdout.matchAll(/^\s*\d+\.\s+(.+?)\s+seed=(\d+)$/gmu)]
    .map((match) => ({ name: match[1], seed: Number(match[2]) }));
  assert.equal(new Set(rows.map((row) => row.name)).size, rows.length, "dry output names must be unique");
  return rows;
}

function byName(rows) {
  return new Map(rows.map((row) => [row.name, row.seed]));
}

test("characters dry-run shares one seed for each of the 10 two-state characters", () => {
  const rows = dry("characters");
  assert.equal(rows.length, 20);
  assert.equal(characters.items.length, 20);
  const seeds = byName(rows);
  const groups = [];
  for (const item of characters.items) {
    const group = item.name.replace(/-[^-]+$/, "");
    let entry = groups.find((candidate) => candidate.name === group);
    if (!entry) {
      entry = { name: group, states: [] };
      groups.push(entry);
    }
    entry.states.push(item.name);
  }
  assert.equal(groups.length, 10);
  for (const [index, group] of groups.entries()) {
    assert.equal(group.states.length, 2, group.name + " must have exactly two states");
    const expected = characters.seed + index + 1;
    for (const name of group.states) {
      assert.equal(seeds.get(name), expected, name + " must use full-batch character group seed");
    }
  }
  assert.equal(new Set(groups.map((group) => seeds.get(group.states[0]))).size, 10);
});

test("characters --only filters preserve seeds from the complete batch", () => {
  const full = byName(dry("characters"));
  for (const state of ["期待", "满意"]) {
    const rows = dry("characters", state);
    assert.equal(rows.length, 10);
    for (const row of rows) assert.equal(row.seed, full.get(row.name), row.name + " changed after --only " + state);
  }
  for (const item of characters.items) {
    const rows = dry("characters", item.name);
    assert.equal(rows.length, 1, item.name + " exact filter should select one item");
    assert.equal(rows[0].name, item.name);
    assert.equal(rows[0].seed, full.get(item.name), item.name + " changed after exact --only filter");
  }
});

test("wares dry-run keeps its original unique per-item seed sequence", () => {
  const rows = dry("wares");
  assert.equal(rows.length, 25);
  assert.equal(wares.items.length, 25);
  for (const [index, row] of rows.entries()) {
    assert.equal(row.name, wares.items[index].name);
    assert.equal(row.seed, wares.seed + index + 1, row.name + " must retain base seed plus original item index");
  }
  assert.equal(new Set(rows.map((row) => row.seed)).size, rows.length);
  const filtered = dry("wares", "light-hook");
  assert.equal(filtered.length, 1);
  assert.equal(filtered[0].seed, wares.seed + 1, "wares --only must retain the original full-batch seed");
});
