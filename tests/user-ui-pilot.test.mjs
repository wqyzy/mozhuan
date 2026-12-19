import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const sourceRoot = path.join(root, "assets-source/furnace-fire/ui/user-provided-20261214");
const sourceManifest = JSON.parse(fs.readFileSync(path.join(sourceRoot, "manifest.json"), "utf8"));
const runtimeManifest = fs.readFileSync(path.join(root, "game/assets/scripts/data/ui-user-pilot-manifest.ts"), "utf8");
const catalogSource = fs.readFileSync(path.join(root, "game/assets/scripts/presentation/AssetCatalog.ts"), "utf8");
const assetManifestSource = fs.readFileSync(path.join(root, "game/assets/scripts/data/asset-manifest.ts"), "utf8");
const viewSource = fs.readFileSync(path.join(root, "game/assets/scripts/presentation/GrayboxView.ts"), "utf8");
const sharedNinePatchSource = fs.readFileSync(path.join(root, "game/assets/scripts/data/ui-ninepatch-manifest.ts"), "utf8");

function pngSize(file) {
  const buffer = fs.readFileSync(file);
  assert.equal(buffer.subarray(1, 4).toString(), "PNG");
  return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
}

test("both user packs are archived with their original files and hashes", () => {
  assert.ok(sourceManifest.originalFiles.length >= 11);
  for (const pack of ["homepage-v3", "order-original"]) {
    assert.ok(fs.existsSync(path.join(sourceRoot, pack, "README.md")));
    assert.ok(fs.existsSync(path.join(sourceRoot, pack, "assets")));
    assert.ok(fs.existsSync(path.join(sourceRoot, pack, "code")));
  }
  for (const file of sourceManifest.originalFiles) {
    assert.ok(fs.existsSync(path.join(root, file.path)), file.path);
  }
});

test("pilot runtime PNG/sidecar cleaned 2026-12-19; runtime manifest mappings retained (redirects to user-full)", () => {
  assert.equal(sourceManifest.runtimeAssets.length, 8);
  for (const asset of sourceManifest.runtimeAssets) {
    const imagePath = path.join(root, asset.runtimePath);
    const sidecarPath = path.join(root, asset.sidecarPath);
    assert.ok(!fs.existsSync(imagePath), asset.id + " game png cleaned");
    assert.ok(!fs.existsSync(imagePath + ".meta"), asset.id + " game meta cleaned");
    assert.ok(!fs.existsSync(sidecarPath), asset.id + " game sidecar cleaned");
    assert.ok(runtimeManifest.includes('"' + asset.id + '": "v0.5/ui/user-pilot/' + asset.pack + "/" + path.parse(asset.image).name + '"'), asset.id);
  }
});

test("pilot sidecar archive retained and uses explicit even insets with matching stretch rectangles", () => {
  for (const asset of sourceManifest.runtimeAssets) {
    const sidecarFile = fs.readdirSync(path.join(root, "assets-source/furnace-fire/ui/user-provided-20261214"), { recursive: true }).find((name) => String(name).endsWith(path.basename(asset.sidecarPath)));
    assert.ok(sidecarFile, asset.id + " source sidecar retained");
    const sidecar = JSON.parse(fs.readFileSync(path.join(root, "assets-source/furnace-fire/ui/user-provided-20261214", sidecarFile), "utf8"));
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

test("AssetCatalog loads pilot sidecars and asset paths without changing shared v3 assets", () => {
  assert.match(catalogSource, /UI_USER_PILOT_IDS/);
  assert.match(catalogSource, /\[\.\.\.UI_NINEPATCH_IDS, \.\.\.UI_USER_PILOT_IDS, \.\.\.UI_USER_FULL_IDS\]/);
  assert.match(assetManifestSource, /UI_USER_PILOT_RESOURCE_PATHS/);
  assert.doesNotMatch(sharedNinePatchSource, /v05\.ui\.pilot\./);
});

test("P01 uses homepage v3 assets and P07 uses order-original assets only", () => {
  assert.match(viewSource, /this\.makeStoryPanel\(0, 35, P01_INTRO_LAYOUT\.panelWidth, 220, "v05\.ui\.pilot\.home\.panel\.dialog"\)/);
  assert.match(viewSource, /this\.makeButton\("开始营业"[\s\S]*?"v05\.ui\.pilot\.home\.button\.primary"/);
  assert.match(viewSource, /this\.makePanel\(this\.uiRoot, commission\.x, commission\.y, commission\.width, commission\.height, 250, false, "v05\.ui\.pilot\.order\.panel\.dialog"\)/);
  assert.match(viewSource, /this\.makePanel\(this\.uiRoot, info\.x, info\.y, info\.width, info\.height, 250, false, "v05\.ui\.pilot\.order\.panel\.dialog"\)/);
  assert.match(viewSource, /sys\.order\.intro\.confirm[\s\S]*?"v05\.ui\.pilot\.order\.button\.primary"/);
  const toolStart = viewSource.indexOf("showToolSelect(");
  const layoutStart = viewSource.indexOf("showLayoutSelect(", toolStart);
  assert.ok(toolStart >= 0 && layoutStart > toolStart);
  assert.doesNotMatch(viewSource.slice(toolStart, layoutStart), /v05\.ui\.pilot\./);
});

test("engine asset manifest no longer registers cleaned pilot game files", () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(root, "game/assets/v05/asset-manifest.json"), "utf8"));
  for (const asset of sourceManifest.runtimeAssets) {
    for (const filePath of [asset.runtimePath, asset.sidecarPath]) {
      const relative = filePath.replace(/^game\/assets\//, "");
      assert.ok(!manifest.files.some((entry) => entry.path === relative), relative + " cleaned from manifest");
    }
  }
});
