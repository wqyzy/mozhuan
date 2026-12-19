import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");

test("AssetCatalog loads first-screen critical assets before the deferred background batch", () => {
  const catalog = read("game/assets/scripts/presentation/AssetCatalog.ts");
  assert.match(catalog, /export const FIRST_SCREEN_ASSET_IDS: readonly string\[\] = \[/);
  for (const id of ["v05.font.body", "v05.font.title", "v05.font.button", "v05.bg.storefront", "v05.ui.title.ink", "v05.ui.user.homepage-v3.panel.dialog", "v05.ui.user.homepage-v3.button.primary"]) {
    assert.ok(catalog.includes(`"${id}"`), `critical set must include ${id}`);
  }
  assert.match(catalog, /async loadCritical\(\): Promise<void>/);
  assert.match(catalog, /async loadDeferred\(\): Promise<void>/);
  assert.match(catalog, /if \(critical !== FIRST_SCREEN_ID_SET\.has\(id\)\) continue;/);
  assert.match(catalog, /if \(critical !== FIRST_SCREEN_NINEPATCH_IDS\.has\(id\)\) continue;/);
});

test("View and game show the first screen before deferred assets finish and refresh when they do", () => {
  const view = read("game/assets/scripts/presentation/GrayboxView.ts");
  const game = read("game/assets/scripts/runtime/GrayboxGame.ts");
  assert.match(view, /await this\.assets\.loadCritical\(\);/);
  assert.match(view, /void this\.assets\.loadDeferred\(\)\.then\(\(\) => \{[\s\S]*?this\.applyLoadedAssets\(\);[\s\S]*?\[FurnaceFire\] P0 assets ready; failures=/);
  assert.match(view, /getAssetFailureCount\(\): number/);
  assert.match(game, /console\.log\("\[FurnaceFire\] first screen ready; failures=" \+ this\.grayboxView\.getAssetFailureCount\(\)\);/);
});

test("Web page immediately hides loading after first screen ready and preloads critical assets", () => {
  const postprocess = read("scripts/postprocess-web-release.mjs");
  assert.match(postprocess, /text\.indexOf\('first screen ready'\) >= 0 \|\| text\.indexOf\('P0 assets ready'\) >= 0/);
  assert.doesNotMatch(postprocess, /setTimeout\(hide, 2300\)/);
  assert.match(postprocess, /<link rel="preload" as="font"/);
  assert.match(postprocess, /<link rel="preload" as="image"/);
  for (const pathKey of ["backgrounds/d03-shop-720x1280", "formal/title/fire-emblem-title-1280x720", "fonts/LXGWWenKaiSC-Subset-Regular-cocos", "fonts/NotoSerifSC-Subset-Bold-cocos"]) {
    assert.ok(postprocess.includes(`"${pathKey}"`), `preload list must include ${pathKey}`);
  }
});
