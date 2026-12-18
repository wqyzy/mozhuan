import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const palettePath = "assets-source/furnace-fire/palette/palette-80.json";
const palette = JSON.parse(readFileSync(new URL("../" + palettePath, import.meta.url), "utf8"));
const candidate = JSON.parse(readFileSync(new URL("../_temp/ui-v3-palette/palette.json", import.meta.url), "utf8"));
const script = readFileSync(new URL("../scripts/sn-sprite-batch.py", import.meta.url), "utf8");
const required = {
  paper: "#F3E6C8", paperShade: "#E2D2AE", paperDeep: "#C9B48A",
  wood: "#8A6244", woodDark: "#5C3F2A", woodDeepest: "#3A281C",
  ink: "#383846", inkSoft: "#5E5A58", inkOnDark: "#FFF7E8",
  ember: "#D97836", emberLight: "#F2A33A", emberGlow: "#FFE2A3", emberDark: "#A8522A",
  cinnabar: "#C46B4E", jade: "#4E8E8D", jadeLight: "#5AB6B3", moss: "#76B46D",
  locked: "#9A9488", lockedBg: "#C4BFAE", shadow: "#2A2018",
  sceneTemple: "#4D6D8A", sceneFarm: "#60AB63", sceneDock: "#47ABA9",
};

function python(args) {
  const result = spawnSync("python", ["-B", "-X", "utf8", ...args], {
    cwd: root,
    encoding: "utf8",
    env: { ...process.env, PYTHONUTF8: "1" },
    timeout: 30_000,
  });
  assert.equal(result.error, undefined, "python should start");
  return result;
}

test("frozen palette contains exactly 80 unique consistent colors and all 23 required colors", () => {
  assert.equal(palette.metadata.status, "frozen-user-approved");
  assert.equal(palette.metadata.totalColors, 80);
  assert.equal(palette.colors.length, 80);
  assert.equal(new Set(palette.colors.map((color) => color.hex)).size, 80);
  assert.equal(new Set(palette.colors.map((color) => color.rgb.join(","))).size, 80);
  for (const color of palette.colors) {
    const expectedHex = "#" + color.rgb.map((value) => value.toString(16).padStart(2, "0")).join("").toUpperCase();
    assert.equal(color.hex, expectedHex);
    assert.ok(color.rgb.every((value) => Number.isInteger(value) && value >= 0 && value <= 255));
  }
  const requiredEntries = palette.colors.filter((color) => color.required);
  assert.equal(requiredEntries.length, 23);
  for (const [token, hex] of Object.entries(required)) {
    assert.ok(requiredEntries.some((color) => color.token === token && color.hex === hex), "missing required " + token);
  }
  assert.equal(palette.metadata.declaredRequiredCount, 27);
  assert.equal(palette.metadata.actualRequiredUnique, 23);
  assert.equal(palette.metadata.requiredCountDiscrepancy, true);
});

test("frozen color values match the user-approved candidate and swatch hash is valid", () => {
  assert.deepEqual(palette.colors, candidate.colors);
  const sourceBytes = readFileSync(new URL("../_temp/ui-v3-palette/palette.json", import.meta.url));
  assert.equal(palette.metadata.sourceCandidateSha256, createHash("sha256").update(sourceBytes).digest("hex"));
  const swatch = readFileSync(new URL("../assets-source/furnace-fire/palette/palette-80.png", import.meta.url));
  assert.equal(palette.metadata.swatchSha256, createHash("sha256").update(swatch).digest("hex"));
});

test("batch script references the fixed palette and never performs per-image color extraction", () => {
  assert.ok(script.includes('PALETTE_PATH = ROOT / "assets-source" / "furnace-fire" / "palette" / "palette-80.json"'));
  assert.ok(script.includes("def rgb_to_lab("));
  assert.ok(script.includes("def quantize_opaque("));
  assert.ok(script.includes("--check-palette"));
  assert.ok(!script.includes("MEDIANCUT"));
  assert.ok(!script.includes(".quantize("));
});

test("--check-palette validates without a batch and quantizer preserves alpha and fixed color identity", () => {
  const checked = python(["scripts/sn-sprite-batch.py", "--check-palette"]);
  assert.equal(checked.status, 0, checked.stderr || checked.stdout);
  const report = JSON.parse(checked.stdout);
  assert.equal(report.passed, true);
  assert.equal(report.totalColors, 80);
  assert.equal(report.requiredColors, 23);
  assert.equal(report.perImageQuantization, false);

  const code = [
    "import importlib.util, json",
    "spec = importlib.util.spec_from_file_location('batch', 'scripts/sn-sprite-batch.py')",
    "m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)",
    "from PIL import Image",
    "entries = m.load_palette()",
    "colors = [entry[0] for entry in entries]",
    "im = Image.new('RGB', (81, 1)); im.putdata(colors + [(1, 2, 3)])",
    "a = Image.new('L', (81, 1), 255); a.putpixel((80, 0), 0)",
    "out = m.quantize_opaque(im, a)",
    "assert list(out.get_flattened_data())[:80] == colors",
    "assert out.getpixel((80, 0)) == (1, 2, 3)",
    "rgba = out.convert('RGBA'); rgba.putalpha(a)",
    "ok, rep = m.verify(rgba, (81, 1))",
    "assert ok and rep['outOfPaletteColorCount'] == 0 and rep['semiTransparentPixels'] == 0",
    "bad = rgba.copy(); bad.putpixel((80, 0), (1, 2, 3, 255))",
    "ok2, rep2 = m.verify(bad, (81, 1))",
    "assert not ok2 and rep2['outOfPaletteColorCount'] == 1",
    "bad2 = rgba.copy(); bad2.putpixel((80, 0), (1, 2, 3, 128))",
    "ok3, rep3 = m.verify(bad2, (81, 1))",
    "assert not ok3 and rep3['semiTransparentPixels'] == 1",
    "print(json.dumps({'identityColors': 80, 'transparentRgbPreserved': True, 'alphaBinary': True, 'outOfPaletteRejected': True}))",
  ].join(";");
  const behavior = python(["-c", code]);
  assert.equal(behavior.status, 0, behavior.stderr || behavior.stdout);
  assert.deepEqual(JSON.parse(behavior.stdout), {
    identityColors: 80,
    transparentRgbPreserved: true,
    alphaBinary: true,
    outOfPaletteRejected: true,
  });
});
