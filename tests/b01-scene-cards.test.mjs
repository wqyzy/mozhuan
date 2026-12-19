import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { V05_RESOURCE_PATHS } from "../game/assets/scripts/data/asset-manifest.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

// 2026-12-19 用户确认清理旧 B01 场景卡（880x280）；场景选择/大厅继续使用 5 张 720x1280 场景背景。
test("B01 旧场景卡已清理，场景背景继续使用 720x1280 B01 图", () => {
  for (const scene of ["lantern-street", "ancient-temple", "farmstead", "embroidery-workshop", "ferry-crossing"]) {
    assert.equal(V05_RESOURCE_PATHS["v05.scene." + scene], undefined, "v05.scene." + scene + " removed");
    const cardPath = path.join(ROOT, "game/assets/v05/formal/b01/scene-card-" + scene + "-880x280.png");
    assert.ok(!fs.existsSync(cardPath), "scene card png cleaned: " + scene);
  }
  const backgrounds = {
    "v05.bg.scene.lantern-street.night": "lantern-street-night-720x1280",
    "v05.bg.scene.ancient-temple": "ancient-temple-720x1280",
    "v05.bg.scene.farmstead": "farmstead-720x1280",
    "v05.bg.scene.embroidery-workshop": "embroidery-workshop-720x1280",
    "v05.bg.scene.ferry-crossing": "ferry-crossing-720x1280",
  };
  for (const [id, file] of Object.entries(backgrounds)) {
    assert.equal(V05_RESOURCE_PATHS[id], "v0.5/formal/b01/" + file, id);
    const png = fs.readFileSync(path.join(ROOT, "game/assets/v05/formal/b01", file + ".png"));
    assert.equal(png.readUInt32BE(16), 720);
    assert.equal(png.readUInt32BE(20), 1280);
    const meta = JSON.parse(fs.readFileSync(path.join(ROOT, "game/assets/v05/formal/b01", file + ".png.meta"), "utf8"));
    assert.equal(meta.subMetas["6c48a"].userData.minfilter, "nearest");
    assert.equal(meta.subMetas["6c48a"].userData.magfilter, "nearest");
  }
});
