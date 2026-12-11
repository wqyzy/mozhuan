import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";

const root = process.cwd();
const source = path.join(root, "assets-source/furnace-fire/assets/mvp-formal-20261203");
const dest = path.join(root, "game/assets/v05/formal");
const engine = JSON.parse(await fs.readFile(path.join(source, "engine-ready-manifest.json"), "utf8"));
const byFile = new Map(engine.files.map((item) => [item.file, item]));

const selected = [
  "backgrounds/art-005-shop-720x1280.jpg",
  "backgrounds/art-006-battle-720x1280.jpg",
  "wares/art-003_ware-denggou.png",
  "wares/art-003_ware-dengjia.png",
  "wares/art-003_ware-dengzhaotuo.png",
  "wares/art-003_ware-lihua.png",
  "wares/art-003_ware-xiaotongzhong.png",
  "customers/art-004_customer-cui.png",
  "customers/art-004_customer-tie.png",
  "customers/art-004_customer-monastery.png",
  "customers/art-004_customer-alu.png",
  "customers/art-004_customer-tongbo.png",
  "customers/art-004_customer-zhishi.png",
  "boss/art-007_boss-bell-phase1.png",
  "boss/art-007_boss-core-phase1.png",
  "boss/art-007_boss-shield-phase1.png",
  "boss/art-007_boss-bell-phase2.png",
  "boss/art-007_boss-core-phase2.png",
  "boss/art-007_boss-shield-phase2.png",
  "tools/art-008_tool-fengxiang.png",
  "tools/art-008_tool-cuojinzhan.png",
  "tools/art-008_tool-guanmo.png",
  "tools/art-008_tool-fenguangchui.png",
  "cards/art-009_card-tiantan.png",
  "cards/art-009_card-huanshui.png",
  "cards/art-009_card-fenglu.png",
  "cards/art-009_card-qingbangshou.png",
  "results/art-010_result-success.png",
  "results/art-011_result-fail.png",
  "tutorial/art-012_tutorial-drag.png",
  "tutorial/art-012_tutorial-core.png",
  "tutorial/art-012_tutorial-cards.png",
  "layouts/art-013_layout-wall.png",
  "layouts/art-013_layout-gate.png",
  "layouts/art-013_layout-spiral.png",
  "codex/art-014_codex-denggou-ware.png",
  "codex/art-014_codex-denggou-fire-full.png",
  "codex/art-014_codex-denggou-fire-shallow.png",
  "codex/art-014_codex-dengjia-ware.png",
  "codex/art-014_codex-dengzhaotuo-ware.png",
  "codex/art-014_codex-lihua-ware.png",
  "codex/art-014_codex-xiaotongzhong-ware.png",
  "skins/art-018_skin-ember.png",
  "skins/art-018_skin-gold.png",
  "skins/art-018_skin-heart.png",
  "banners/art-019_banner-chapter.png",
  "banners/art-019_banner-lamps.png",
  "effects/art-016_whitehot-edge.png",
  "ui/art-001_ticket-wide-normal.png",
  "ui/art-001_ticket-wide-selected.png",
  "ui/art-001_ticket-wide-locked.png",
  "ui/art-001_ticket-tall-normal.png",
  "ui/art-001_ticket-tall-selected.png",
  "ui/art-001_ticket-tall-locked.png",
];

const files = [];
for (const rel of selected) {
  const item = byFile.get(rel);
  if (!item) throw new Error(`Formal asset is not engine-ready: ${rel}`);
  const from = path.join(source, rel);
  const to = path.join(dest, rel);
  const data = await fs.readFile(from);
  const sha256 = crypto.createHash("sha256").update(data).digest("hex");
  if (sha256 !== item.sha256 || data.length !== item.bytes) throw new Error(`Formal asset hash mismatch: ${rel}`);
  await fs.mkdir(path.dirname(to), { recursive: true });
  try {
    const existing = await fs.readFile(to);
    if (!existing.equals(data)) throw new Error(`Refusing to overwrite different formal asset: ${rel}`);
  } catch (error) {
    if (error?.code !== "ENOENT") throw error;
    await fs.writeFile(to, data);
  }
  files.push({ file: rel, bytes: data.length, sha256, source: `assets-source/furnace-fire/assets/mvp-formal-20261203/${rel}` });
  if (rel.startsWith("ui/") && rel.endsWith(".png")) {
    const jsonRel = rel.replace(/\.png$/, ".nine-patch.json");
    const jsonFrom = path.join(source, jsonRel);
    const jsonTo = path.join(dest, jsonRel);
    const jsonData = await fs.readFile(jsonFrom);
    await fs.mkdir(path.dirname(jsonTo), { recursive: true });
    try {
      const existing = await fs.readFile(jsonTo);
      if (!existing.equals(jsonData)) throw new Error(`Refusing to overwrite different 9-patch metadata: ${jsonRel}`);
    } catch (error) {
      if (error?.code !== "ENOENT") throw error;
      await fs.writeFile(jsonTo, jsonData);
    }
    files.push({ file: jsonRel, bytes: jsonData.length, sha256: crypto.createHash("sha256").update(jsonData).digest("hex"), source: `assets-source/furnace-fire/assets/mvp-formal-20261203/${jsonRel}` });
  }
}

const manifest = {
  schemaVersion: 1,
  batch: "mvp-formal-20261203",
  purpose: "Cocos-integrated subset of validated formal assets",
  fileCount: files.length,
  bytes: files.reduce((sum, item) => sum + item.bytes, 0),
  files,
};
await fs.mkdir(dest, { recursive: true });
await fs.writeFile(path.join(dest, "asset-manifest.json"), JSON.stringify(manifest, null, 2));
console.log(JSON.stringify({ ok: true, dest, fileCount: manifest.fileCount, bytes: manifest.bytes }, null, 2));
