import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { V05_RESOURCE_PATHS } from "../game/assets/scripts/data/asset-manifest.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const B12_IDS = [
  "v05.combat.ball.ember", "v05.combat.paddle.tongs", "v05.combat.brick.normal", "v05.combat.brick.heavy",
  "v05.combat.brick.eye", "v05.combat.brick.rebound", "v05.combat.brick.shield", "v05.combat.core",
];

// 2026-12-19 用户确认清理旧 B12 战斗贴图（球/板/砖/核心全部由当前皮肤包与代码绘制替代）。
test("B12 旧战斗贴图已从运行时登记移除，文件夹无残留 PNG", () => {
  for (const id of B12_IDS) assert.equal(V05_RESOURCE_PATHS[id], undefined, id + " removed from V05_RESOURCE_PATHS");
  const dir = path.join(ROOT, "game/assets/v05/formal/b12-combat");
  const pngs = fs.existsSync(dir) ? fs.readdirSync(dir).filter((n) => n.endsWith(".png")) : [];
  assert.equal(pngs.length, 0);
});
