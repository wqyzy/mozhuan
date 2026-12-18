import test, { after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { B01_B06_RESOURCE_PATHS, B01_B06_FALLBACKS } from "../game/assets/scripts/data/asset-bundles-b01-b06.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const BATCHES = ["B01", "B02", "B03", "B06"];
const EXPECTED_COUNTS = { B01: 20, B02: 40, B03: 30, B06: 30 };
const PRIMARY_SIZE = { B01: "720x1280", B02: "720w", B03: "128h", B06: "128h" };
const results = [];

function record(name, fn) {
  try {
    fn();
    results.push({ name, status: "pass" });
  } catch (error) {
    results.push({ name, status: "fail", message: String(error?.stack || error) });
    throw error;
  }
}

function readManifest(batch) {
  const relative = "assets-source/furnace-fire/assets/asset-batch-20261209/processed/" + batch.toLowerCase() + "/manifest.json";
  return JSON.parse(fs.readFileSync(path.join(ROOT, relative), "utf8"));
}

function sha256(buffer) {
  return createHash("sha256").update(buffer).digest("hex");
}

function decodePng(buffer) {
  assert.deepEqual([...buffer.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10], "PNG signature");
  let offset = 8;
  let width = 0;
  let height = 0;
  let colorType = 0;
  const idat = [];
  while (offset < buffer.length) {
    const length = buffer.readUInt32BE(offset);
    const type = buffer.toString("ascii", offset + 4, offset + 8);
    const data = buffer.subarray(offset + 8, offset + 8 + length);
    if (type === "IHDR") {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      colorType = data[9];
    } else if (type === "IDAT") {
      idat.push(data);
    }
    offset += 12 + length;
  }
  const channels = colorType === 6 ? 4 : colorType === 2 ? 3 : 0;
  assert.ok(channels > 0, "unsupported PNG color type " + colorType);
  const raw = zlib.inflateSync(Buffer.concat(idat));
  const rowBytes = width * channels;
  const pixels = Buffer.alloc(rowBytes * height);
  let source = 0;
  for (let y = 0; y < height; y++) {
    const filter = raw[source++];
    const rowStart = y * rowBytes;
    for (let x = 0; x < rowBytes; x++) {
      const value = raw[source++];
      const left = x >= channels ? pixels[rowStart + x - channels] : 0;
      const up = y > 0 ? pixels[rowStart - rowBytes + x] : 0;
      const upperLeft = y > 0 && x >= channels ? pixels[rowStart - rowBytes + x - channels] : 0;
      let predictor = 0;
      if (filter === 1) predictor = left;
      else if (filter === 2) predictor = up;
      else if (filter === 3) predictor = Math.floor((left + up) / 2);
      else if (filter === 4) {
        const p = left + up - upperLeft;
        const pa = Math.abs(p - left);
        const pb = Math.abs(p - up);
        const pc = Math.abs(p - upperLeft);
        predictor = pa <= pb && pa <= pc ? left : pb <= pc ? up : upperLeft;
      } else assert.equal(filter, 0, "PNG filter");
      pixels[rowStart + x] = (value + predictor) & 255;
    }
  }
  return { width, height, channels, pixels };
}

function walk(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? walk(full) : [full];
  });
}

for (const batch of BATCHES) {
  test(batch + " manifest, resource mapping, PNG metadata and pixel checks", () => {
    record(batch + " manifest count", () => {
      const manifest = readManifest(batch);
      assert.equal(manifest.assets.length, 10);
      assert.equal(manifest.files.length, EXPECTED_COUNTS[batch]);
      assert.equal(new Set(manifest.assets.map((asset) => asset.id)).size, 10);
    });

    record(batch + " resource paths and fallbacks", () => {
      const manifest = readManifest(batch);
      for (const asset of manifest.assets) {
        assert.ok(B01_B06_RESOURCE_PATHS[asset.id], asset.id + " path");
        assert.ok(B01_B06_FALLBACKS[asset.id], asset.id + " fallback");
        assert.equal(B01_B06_RESOURCE_PATHS[asset.id], "v0.5/formal/" + batch.toLowerCase() + "/" + path.basename(asset.primary, ".png"));
        assert.equal(B01_B06_FALLBACKS[asset.id], asset.fallback);
      }
    });

    record(batch + " PNG, meta, hash, size and palette", () => {
      const manifest = readManifest(batch);
      const uuids = new Set();
      for (const file of manifest.files) {
        const gamePath = path.join(ROOT, file.game);
        const sourcePath = path.join(ROOT, file.source);
        assert.ok(fs.existsSync(gamePath), file.game);
        assert.ok(fs.existsSync(sourcePath), file.source);
        const png = fs.readFileSync(gamePath);
        const sourcePng = fs.readFileSync(sourcePath);
        assert.equal(sha256(png), file.sha256, file.game + " sha256");
        assert.deepEqual(png, sourcePng, file.game + " source copy");
        assert.ok(png.length < 512 * 1024, file.game + " under 512KiB");
        const decoded = decodePng(png);
        assert.equal(decoded.width, file.width, file.game + " width");
        assert.equal(decoded.height, file.height, file.game + " height");
        const colors = new Set();
        let transparent = 0;
        let opaque = 0;
        for (let i = 0; i < decoded.pixels.length; i += decoded.channels) {
          if (decoded.channels === 4) {
            const alpha = decoded.pixels[i + 3];
            if (alpha === 0) transparent++;
            if (alpha > 0) {
              opaque++;
              colors.add((decoded.pixels[i] << 24) | (decoded.pixels[i + 1] << 16) | (decoded.pixels[i + 2] << 8) | alpha);
            }
          } else {
            opaque++;
            colors.add((decoded.pixels[i] << 16) | (decoded.pixels[i + 1] << 8) | decoded.pixels[i + 2]);
          }
        }
        assert.ok(colors.size <= 96, file.game + " palette " + colors.size);
        if (file.alpha) {
          assert.ok(transparent > 0 && opaque > 0, file.game + " alpha range");
        } else {
          assert.equal(transparent, 0, file.game + " opaque background");
        }
        const meta = JSON.parse(fs.readFileSync(gamePath + ".meta", "utf8"));
        assert.equal(meta.subMetas["6c48a"].userData.minfilter, "nearest", file.game + " minfilter");
        assert.equal(meta.subMetas["6c48a"].userData.magfilter, "nearest", file.game + " magfilter");
        assert.equal(meta.userData.hasAlpha, file.alpha, file.game + " hasAlpha");
        assert.ok(!uuids.has(meta.uuid), file.game + " unique uuid");
        uuids.add(meta.uuid);
      }
    });

    record(batch + " required size matrix", () => {
      const manifest = readManifest(batch);
      for (const asset of manifest.assets) {
        const files = manifest.files.filter((file) => file.id === asset.id);
        if (batch === "B01") {
          assert.deepEqual(files.map((file) => file.sizeLabel).sort(), ["360x640", "720x1280"]);
          for (const file of files) {
            assert.equal(file.width, Number(file.sizeLabel.split("x")[0]));
            assert.equal(file.height, Number(file.sizeLabel.split("x")[1]));
          }
        } else {
          const expected = batch === "B02" ? ["128h", "32h", "64h", "720w"] : ["128h", "32h", "64h"];
          assert.deepEqual(files.map((file) => file.sizeLabel).sort(), expected.sort());
          for (const file of files) {
            if (file.sizeLabel.endsWith("h")) assert.equal(file.height, Number(file.sizeLabel.slice(0, -1)));
            if (file.sizeLabel.endsWith("w")) assert.equal(file.width, Number(file.sizeLabel.slice(0, -1)));
          }
        }
      }
    });

    record(batch + " contact sheet and folder metadata", () => {
      const manifest = readManifest(batch);
      assert.ok(fs.existsSync(path.join(ROOT, manifest.contactSheet)));
      assert.ok(fs.existsSync(path.join(ROOT, manifest.sourceCellReview)));
      const folderMeta = path.join(ROOT, "game/assets/v05/formal", batch.toLowerCase()) + ".meta";
      assert.ok(fs.existsSync(folderMeta));
      assert.equal(JSON.parse(fs.readFileSync(folderMeta, "utf8")).importer, "directory");
    });
  });
}

test("B01/B02/B03/B06 module metadata and global counts", () => {
  record("TypeScript module meta", () => {
    const metaPath = path.join(ROOT, "game/assets/scripts/data/asset-bundles-b01-b06.ts.meta");
    assert.ok(fs.existsSync(metaPath));
    assert.equal(JSON.parse(fs.readFileSync(metaPath, "utf8")).importer, "typescript");
  });
  record("global 40 ids and 120 PNG records", () => {
    assert.equal(Object.keys(B01_B06_RESOURCE_PATHS).length, 40);
    assert.equal(Object.keys(B01_B06_FALLBACKS).length, 40);
    assert.equal(BATCHES.reduce((sum, batch) => sum + readManifest(batch).files.length, 0), 120);
  });
});

after(() => {
  const manifests = BATCHES.map((batch) => readManifest(batch));
  const files = manifests.flatMap((manifest) => manifest.files);
  const writtenFiles = new Set([
    "scripts/process-b01-b06-assets.py",
    "tests/b01-b06-assets.test.mjs",
    "game/assets/scripts/data/asset-bundles-b01-b06.ts",
    "game/assets/scripts/data/asset-bundles-b01-b06.ts.meta",
    "_temp/b01-b06-report.json",
    "scripts/__pycache__/process-b01-b06-assets.cpython-312.pyc",
  ]);
  for (const batch of BATCHES) {
    for (const dir of [
      "assets-source/furnace-fire/assets/asset-batch-20261209/processed/" + batch.toLowerCase(),
      "game/assets/v05/formal/" + batch.toLowerCase(),
    ]) {
      for (const full of walk(path.join(ROOT, dir))) writtenFiles.add(path.relative(ROOT, full).replaceAll(path.sep, "/"));
    }
  }
  const validationDoc = "docs/validation/2026-12-10-b01-b06-assets-validation.md";
  if (fs.existsSync(path.join(ROOT, validationDoc))) writtenFiles.add(validationDoc);
  const passed = results.filter((result) => result.status === "pass").length;
  const failed = results.filter((result) => result.status === "fail").length;
  const report = {
    schemaVersion: 1,
    generatedAt: new Date().toISOString(),
    task: "task-1",
    branch: "feature/mvp-framework",
    decision: failed === 0 ? "pass-with-known-gaps" : "fail",
    summary: {
      logicalAssets: 40,
      resourceIds: Object.keys(B01_B06_RESOURCE_PATHS).length,
      sourcePngCopies: files.length,
      gamePngFiles: files.length,
      gameTextureMetas: files.length,
      gameFolderMetas: 4,
      typescriptMetas: 1,
      tests: { total: results.length, passed, failed },
    },
    groups: manifests.map((manifest) => ({
      batch: manifest.batch,
      title: manifest.title,
      actualObjects: manifest.assets.map((asset) => ({
        label: asset.label,
        resourceId: asset.id,
        sourceIndex: asset.sourceIndex,
        sourceBox: asset.sourceBox,
        primaryDimensions: asset.dimensions,
        suggestedIntegration: asset.suggestedIntegration,
        note: asset.note,
        fallback: asset.fallback,
      })),
      sizes: manifest.sizes,
      pngFiles: manifest.files.length,
      contactSheet: manifest.contactSheet,
      sourceCellReview: manifest.sourceCellReview,
    })),
    mappingDiscrepancies: [
      "B01 第3格按可见街市场景校准为城镇图鉴背景；样张没有战斗背景。",
      "B01 第4/7格分别登记为灯市街日景/夜景两个稳定变体。",
      "B02 通用卡片实际为浅米色，不是提示词中的深青底。",
      "B02 第3/4格均为竖向票券，按可见外形映射高票券/较宽票券；运行时仍需9-patch复核。",
      "B03 第8格实际为对勾选中按钮，不是左箭头；左/右箭头顺延至第9/10格。",
      "B03 样张没有底部模块坞按钮和小动作按钮。",
    ],
    knownGaps: [
      "B01 缺少战斗背景，需后续补材或继续使用既有 v05.bg.battle 回退。",
      "B02 未交付9-patch JSON；面板拉伸参数需接入时补充。",
      "B03 缺少底部模块坞按钮与小动作按钮。",
      "B06 护盾层数样张为2×3格，需按运行时层数裁剪或复用。",
      "本任务只生成素材与映射模块，未修改 asset-manifest.ts、GrayboxView.ts 或其他禁止文件。",
      "未运行 Cocos 构建、未生成运行截图、未上传二维码；真实页面视觉与触摸热区仍待主 agent 集成后验证。",
    ],
    obstacles: [
      "图片理解技能脚本因本机缺少视觉API凭据而无法调用；已改用Pillow边界分析、逐格审视图和人工视觉核对。",
      "按任务约束未运行 Cocos 构建、未上传二维码。",
      "调试阶段导入处理脚本生成了 scripts/__pycache__/process-b01-b06-assets.cpython-312.pyc，位于任务写入范围外；受禁止删除约束未清理，需主 agent 或用户确认后处理。",
    ],
    unexpectedWrites: ["scripts/__pycache__/process-b01-b06-assets.cpython-312.pyc"],
    testResults: results,
    writtenFiles: [...writtenFiles].sort(),
  };
  fs.mkdirSync(path.join(ROOT, "_temp"), { recursive: true });
  fs.writeFileSync(path.join(ROOT, "_temp/b01-b06-report.json"), JSON.stringify(report, null, 2) + "\n", "utf8");
  console.log("B01_B06_REPORT " + JSON.stringify({ decision: report.decision, tests: report.summary.tests, writtenFiles: writtenFiles.size }));
});
