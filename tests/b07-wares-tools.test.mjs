import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { V05_RESOURCE_PATHS, resolveOrderAssetId } from "../game/assets/scripts/data/asset-manifest.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const WARES = ["denggou", "dengjia", "dengzhaotuo", "lihua", "xiaotongzhong"];
const OLD_TOOLS = ["fengxiang", "cuojinzhan", "guanmo", "fenguangchui"];
const NEW_TOOLS = ["tongjing", "tanjiang", "changmingdeng", "pohezhu"];

test("B07 保留器物资材与炉具映射，旧核心/图鉴图已清理", () => {
  for (const ware of WARES) {
    assert.equal(V05_RESOURCE_PATHS["v05.ware." + ware], "v0.5/formal/b07-wares-tools/ware-" + ware + "-128");
    assert.equal(V05_RESOURCE_PATHS["v05.codex.ware." + ware], undefined, "codex ware removed: " + ware);
  }
  for (const tool of [...OLD_TOOLS, ...NEW_TOOLS]) {
    assert.equal(V05_RESOURCE_PATHS["v05.tool." + tool], "v0.5/formal/b07-wares-tools/tool-" + tool + "-128");
  }
  assert.equal(V05_RESOURCE_PATHS["v05.core.furnace"], undefined, "old core icon removed");
  assert.equal(resolveOrderAssetId("light-hook-normal"), "v05.ware.denggou");
});

test("B07 保留的 128px 图标与 Cocos 元数据配对，32/64 变体已清理", () => {
  const slugs = [...WARES.map((w) => "ware-" + w), ...OLD_TOOLS.map((t) => "tool-" + t), ...NEW_TOOLS.map((t) => "tool-" + t)];
  for (const slug of slugs) {
    const relative = "game/assets/v05/formal/b07-wares-tools/" + slug + "-128.png";
    const pngPath = path.join(ROOT, relative);
    assert.ok(fs.existsSync(pngPath), relative);
    assert.ok(fs.existsSync(pngPath + ".meta"), relative + ".meta");
    const png = fs.readFileSync(pngPath);
    assert.equal(png.readUInt32BE(16), 128, relative + " width");
    assert.equal(png.readUInt32BE(20), 128, relative + " height");
    for (const size of [32, 64]) assert.ok(!fs.existsSync(path.join(ROOT, "game/assets/v05/formal/b07-wares-tools/" + slug + "-" + size + ".png")), slug + "-" + size + " cleaned");
  }
});
