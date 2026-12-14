import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const sourceManifest = JSON.parse(fs.readFileSync(path.join(root, "assets-source/furnace-fire/ui/v3-ninepatch/manifest.json"), "utf8"));
const runtimeManifest = fs.readFileSync(path.join(root, "game/assets/scripts/data/ui-ninepatch-manifest.ts"), "utf8");
const catalogSource = fs.readFileSync(path.join(root, "game/assets/scripts/presentation/AssetCatalog.ts"), "utf8");
const viewSource = fs.readFileSync(path.join(root, "game/assets/scripts/presentation/GrayboxView.ts"), "utf8");

test("every generated nine-patch asset has PNG, sidecar and runtime path", () => {
  assert.equal(sourceManifest.assets.length, 22);
  for (const asset of sourceManifest.assets) {
    const stem = path.parse(asset.image).name;
    assert.ok(fs.existsSync(path.join(root, "assets-source/furnace-fire/ui/v3-ninepatch", asset.image)), asset.image);
    assert.ok(fs.existsSync(path.join(root, "assets-source/furnace-fire/ui/v3-ninepatch", stem + ".nine-patch.json")), asset.id);
    assert.ok(fs.existsSync(path.join(root, "game/assets/v05/ui/v3", asset.image)), asset.id);
    assert.ok(fs.existsSync(path.join(root, "game/assets/v05/ui/v3", asset.image + ".meta")), asset.id);
    assert.ok(fs.existsSync(path.join(root, "game/assets/v05/ui/v3", stem + ".nine-patch.json.meta")), asset.id);
    assert.ok(runtimeManifest.includes('"' + asset.id + '": "v0.5/ui/v3/' + stem + '"'), asset.id);
  }
});

test("sidecars use explicit even insets and matching stretch rectangles", () => {
  for (const asset of sourceManifest.assets) {
    const stem = path.parse(asset.image).name;
    const sidecar = JSON.parse(fs.readFileSync(path.join(root, "assets-source/furnace-fire/ui/v3-ninepatch", stem + ".nine-patch.json"), "utf8"));
    assert.equal(sidecar.id, asset.id);
    assert.equal(sidecar.width, asset.width);
    assert.equal(sidecar.height, asset.height);
    assert.equal(sidecar.insets.length, 4);
    for (const value of sidecar.insets) {
      assert.ok(Number.isInteger(value) && value >= 0 && value % 2 === 0, asset.id + " inset");
    }
    const [l, t, r, b] = sidecar.insets;
    assert.deepEqual(sidecar.stretch, [l, t, sidecar.width - r, sidecar.height - b]);
    assert.equal(sidecar.textureFilter, "nearest");
  }
});

test("AssetCatalog loads JsonAsset sidecars and exposes resolved insets", () => {
  assert.match(catalogSource, /JsonAsset/);
  assert.match(catalogSource, /UI_NINEPATCH_IDS/);
  assert.match(catalogSource, /storeNinePatch/);
  assert.match(catalogSource, /getUiSliceInsets/);
  assert.match(catalogSource, /\.nine-patch/);
});

test("GrayboxView only slices assets with resolved nine-patch metadata", () => {
  assert.match(viewSource, /const sliced = Boolean\(id && this\.assets\.getUiSliceInsets\(id\)\);/);
  assert.doesNotMatch(viewSource, /id\.includes\("button"\).*id\.includes\("panel"\)/);
});

test("target shared components use v3 nine-patch IDs instead of B02 and C03", () => {
  assert.match(viewSource, /v05\.ui\.v3\.panel\.hud/);
  assert.match(viewSource, /v05\.ui\.v3\.panel\.card/);
  assert.match(viewSource, /v05\.ui\.v3\.panel\.dialog/);
  assert.match(viewSource, /v05\.ui\.v3\.ticket\.normal/);
  assert.match(viewSource, /v05\.ui\.v3\.button\.primary/);
  assert.match(viewSource, /v05\.ui\.v3\.button\.secondary/);
});
