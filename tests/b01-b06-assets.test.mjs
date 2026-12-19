import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { B01_B06_RESOURCE_PATHS, B01_B06_FALLBACKS } from "../game/assets/scripts/data/asset-bundles-b01-b06.ts";
import { V05_RESOURCE_PATHS } from "../game/assets/scripts/data/asset-manifest.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

// 2026-12-19 用户反馈清理：B01 场景卡/旧背景、B02 面板、B03 旧按钮、B06 HUD 条的游戏侧文件已删除；
// assets-source 原始/处理副本保留。此处只验证清理后的运行时映射不再引用已删除文件，并确认源批次仍保留。
test("B01/B02/B03/B06 清理后不再登记到 V05_RESOURCE_PATHS，源批次仍保留", () => {
  const registeredValues = new Set(Object.values(V05_RESOURCE_PATHS));
  for (const id of Object.keys(B01_B06_RESOURCE_PATHS)) {
    if (id === "v05.bg.storefront") {
      // 主视觉保留当前店面图（被后续覆盖为 v0.5/backgrounds/d03-shop-720x1280）。
      assert.equal(V05_RESOURCE_PATHS[id], "v0.5/backgrounds/d03-shop-720x1280");
      continue;
    }
    if (["v05.bg.scene.lantern-street.night", "v05.bg.scene.ancient-temple", "v05.bg.scene.farmstead", "v05.bg.scene.embroidery-workshop", "v05.bg.scene.ferry-crossing"].includes(id)) {
      // 5 张 720x1280 场景背景保留并继续登记。
      assert.equal(V05_RESOURCE_PATHS[id], B01_B06_RESOURCE_PATHS[id], id + " kept scene background");
      continue;
    }
    assert.equal(V05_RESOURCE_PATHS[id], undefined, id + " must be removed after 2026-12-19 cleanup");
    assert.ok(!registeredValues.has(B01_B06_RESOURCE_PATHS[id]), id + " path must not be registered");
    assert.ok(B01_B06_FALLBACKS[id], id + " fallback metadata kept");
  }
  for (const batch of ["b02", "b03", "b06"]) {
    const dir = path.join(ROOT, "game/assets/v05/formal", batch);
    const pngs = fs.existsSync(dir) ? fs.readdirSync(dir).filter((name) => name.endsWith(".png")) : [];
    assert.equal(pngs.length, 0, batch + " game png should be cleaned");
  }
  // B01 仍保留 5 张 720x1280 场景背景（其余旧背景/场景卡已清理）。
  const b01 = fs.readdirSync(path.join(ROOT, "game/assets/v05/formal/b01")).filter((name) => name.endsWith(".png")).sort();
  assert.equal(b01.length, 5);
  for (const scene of ["lantern-street-night", "ancient-temple", "farmstead", "embroidery-workshop", "ferry-crossing"]) {
    assert.ok(b01.includes(scene + "-720x1280.png"), scene + " scene background retained");
  }
  for (const batch of ["B01", "B03", "B06"]) {
    const manifest = path.join(ROOT, "assets-source/furnace-fire/assets/asset-batch-20261209/processed", batch.toLowerCase(), "manifest.json");
    assert.ok(fs.existsSync(manifest), batch + " processed source manifest retained");
  }
});
