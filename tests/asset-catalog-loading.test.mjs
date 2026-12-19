import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");

test("2026-12-19 AssetCatalog loads v05 image textures directly to avoid failed sprite probes", () => {
  const catalog = read("game/assets/scripts/presentation/AssetCatalog.ts");
  // 图片资源优先加载 /texture 的 Texture2D 并转换为 SpriteFrame（v05 bundle 中图片只有 ImageAsset + /texture 子资源）。
  assert.match(catalog, /loadResource<Texture2D>\(activeBundle, path \+ "\/texture", Texture2D\)/);
  assert.match(catalog, /texture \? this\.storeSprite\(id, this\.toSpriteFrame\(texture\)\) : loadResource<SpriteFrame>\(activeBundle, path, SpriteFrame\)\.then\(\(frame\) => this\.storeSprite\(id, frame\)\)/);
  // 旧顺序（先裸路径 SpriteFrame，失败后再回退 /texture）必须不再出现，否则会重现 174 条 asset unavailable 警告。
  assert.doesNotMatch(catalog, /loadResource<SpriteFrame>\(activeBundle, path, SpriteFrame\)\.then\(\(frame\) => frame \? this\.storeSprite\(id, frame\) : loadResource<Texture2D>/);
  // 真正的加载失败仍然保留告警，不吞掉异常资源。
  assert.match(catalog, /console\.warn\("\[FurnaceFire\] asset unavailable: "/);
  // 字体加载与九宫格 sidecar 加载不受影响。
  assert.match(catalog, /loadResource<Font>\(activeBundle, path, Font\)/);
  assert.match(catalog, /loadResource<JsonAsset>\(activeBundle, path, JsonAsset\)/);
});

test("2026-12-19 web release build has a dedicated automation stripping script", () => {
  const script = read("scripts/strip-web-release.mjs");
  assert.match(script, /game\/build\/web-mobile\/assets\/main\/index\.js/);
  assert.match(script, /__furnaceFireAutomation__/);
  assert.match(script, /removeAutomation/);
  assert.match(script, /exposeAutomation/);
});
