import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";

const sourceRoot = path.resolve(process.argv[2] ?? "D:/ccproject/douyin-minigame-competition");
const destRoot = path.resolve(process.argv[3] ?? "D:/ccproject/douyin-minigame-competition-mvp/game/assets/resources/p0");
const manifestPath = path.join(sourceRoot, "assets-source/furnace-fire/assets/p0/engine-ready-manifest.json");
const manifest = JSON.parse(await fs.readFile(manifestPath, "utf8"));

const categoryDir = {
  gameplay: "gameplay",
  ui: "ui",
  content: "content",
  backgrounds: "backgrounds",
  audio: "audio",
  fonts: "fonts",
};
const extension = { gameplay: ".png", ui: ".png", content: ".png", backgrounds: ".jpg", audio: ".mp3", fonts: ".otf" };

const out = [];
for (const item of manifest.files) {
  const src = path.resolve(sourceRoot, item.path);
  const dir = categoryDir[item.category];
  if (!dir || !extension[item.category]) throw new Error("Unknown asset category: " + item.category);
  const name = item.id.endsWith(extension[item.category]) ? item.id : item.id + extension[item.category];
  const rel = path.join(dir, name);
  const dest = path.join(destRoot, rel);
  await fs.mkdir(path.dirname(dest), { recursive: true });
  await fs.copyFile(src, dest);
  const bytes = (await fs.stat(dest)).size;
  const sha256 = crypto.createHash("sha256").update(await fs.readFile(dest)).digest("hex");
  out.push({ id: item.id, category: item.category, path: rel.replaceAll("\\", "/"), bytes, sha256, source: item.path.replaceAll("\\", "/") });
}

for (const license of ["LICENSE-NotoSansCJK.txt", "LICENSE-NotoSerifCJK.txt"]) {
  const src = path.join(sourceRoot, "assets-source/furnace-fire/assets/p0/fonts", license);
  if (await fs.stat(src).then(() => true).catch(() => false)) {
    await fs.copyFile(src, path.join(destRoot, "fonts", license));
  }
}

await fs.writeFile(path.join(destRoot, "asset-manifest.json"), JSON.stringify({ schemaVersion: 1, source: "furnace-fire P0 engine-ready manifest", fileCount: out.length, totalBytes: out.reduce((sum, item) => sum + item.bytes, 0), files: out }, null, 2));
console.log(JSON.stringify({ ok: true, destRoot, fileCount: out.length, totalBytes: out.reduce((sum, item) => sum + item.bytes, 0) }, null, 2));
