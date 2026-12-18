import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const sourceManifest = JSON.parse(fs.readFileSync(path.join(root, "assets-source/furnace-fire/ui/user-provided-20261214/full-manifest.json"), "utf8"));
const runtimeManifest = fs.readFileSync(path.join(root, "game/assets/scripts/data/ui-user-full-manifest.ts"), "utf8");
const catalogSource = fs.readFileSync(path.join(root, "game/assets/scripts/presentation/AssetCatalog.ts"), "utf8");
const assetManifestSource = fs.readFileSync(path.join(root, "game/assets/scripts/data/asset-manifest.ts"), "utf8");
const viewSource = fs.readFileSync(path.join(root, "game/assets/scripts/presentation/GrayboxView.ts"), "utf8");

test("full rollout contains 24 page-scoped assets across both user packs", () => {
  assert.equal(sourceManifest.runtimeAssets.length, 24);
  for (const pack of ["homepage-v3", "order-original"]) {
    assert.equal(sourceManifest.runtimeAssets.filter((asset) => asset.pack === pack).length, 12);
  }
  for (const asset of sourceManifest.runtimeAssets) {
    const image = path.join(root, asset.runtimePath);
    const sidecar = path.join(root, asset.sidecarPath);
    assert.ok(fs.existsSync(image), asset.id);
    assert.ok(fs.existsSync(image + ".meta"), asset.id);
    assert.ok(fs.existsSync(sidecar), asset.id);
    assert.ok(fs.existsSync(sidecar + ".meta"), asset.id);
    assert.ok(runtimeManifest.includes('"' + asset.id + '": "v0.5/ui/user-full/' + asset.pack + "/" + path.parse(asset.image).name + '"'), asset.id);
  }
});

test("full rollout sidecars keep even insets and matching stretch rectangles", () => {
  for (const asset of sourceManifest.runtimeAssets) {
    const sidecar = JSON.parse(fs.readFileSync(path.join(root, asset.sidecarPath), "utf8"));
    assert.equal(sidecar.id, asset.id);
    assert.equal(sidecar.width, asset.width);
    assert.equal(sidecar.height, asset.height);
    assert.deepEqual(sidecar.insets, asset.insets);
    assert.ok(sidecar.insets.every((value) => Number.isInteger(value) && value >= 0 && value % 2 === 0));
    const [left, top, right, bottom] = sidecar.insets;
    assert.deepEqual(sidecar.stretch, [left, top, sidecar.width - right, sidecar.height - bottom]);
    assert.equal(sidecar.textureFilter, "nearest");
  }
});

test("AssetCatalog and asset manifest load the full rollout", () => {
  assert.match(catalogSource, /UI_USER_FULL_IDS/);
  assert.match(assetManifestSource, /UI_USER_FULL_RESOURCE_PATHS/);
});

test("shared v3 UI ids route to the active page pack", () => {
  assert.match(viewSource, /private currentUiPack: "homepage-v3" \| "order-original"/);
  assert.match(viewSource, /private resolveUserUiAssetId/);
  assert.match(viewSource, /v05\.ui\.user\." \+ this\.currentUiPack/);
  assert.match(viewSource, /id\.startsWith\("v05\.ui\.pilot\."\)/);
  assert.match(viewSource, /id\.startsWith\("v05\.ui\.setting\."\)/);
  assert.match(viewSource, /id\.startsWith\("v05\.ui\.ticket\.wide\."\)/);
});

test("large pages use home pack and order pages use order pack", () => {
  assert.match(viewSource, /showSceneOrders[\s\S]*?beginScreen\("v05\.bg\.shopInterior", 0, true, "order-original"\)/);
  assert.match(viewSource, /showOrderIntro[\s\S]*?beginScreen\("v05\.bg\.shopInterior", 0, true, "order-original"\)/);
  assert.match(viewSource, /showToolSelect[\s\S]*?beginScreen\("v05\.bg\.shopInterior", 0, true, "order-original"\)/);
  assert.match(viewSource, /showLayoutSelect[\s\S]*?beginScreen\("v05\.bg\.shop", 0, true, "order-original"\)[\s\S]*?makePanel\(this\.uiRoot, 0, 0, 680, 888\)/);
  assert.match(viewSource, /showRound[\s\S]*?this\.currentUiPack = "homepage-v3"/);
  assert.match(viewSource, /showChoice[\s\S]*?this\.currentUiPack = "order-original"/);
  assert.match(viewSource, /setPaused[\s\S]*?this\.currentUiPack = "order-original"/);
});

test("circular icon buttons and non-UI game art remain unchanged", () => {
  assert.match(viewSource, /private makeRoundIconButton/);
  assert.match(viewSource, /g\.circle\(0, dy, radius - 2\)/);
  const start = viewSource.indexOf("private makeRoundIconButton");
  const end = viewSource.indexOf("\n  }", start);
  assert.ok(start >= 0 && end > start);
  assert.doesNotMatch(viewSource.slice(start, end), /v05\.ui\.user\./);
});
