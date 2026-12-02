import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";

const root = path.resolve("game/assets/resources/p0");
const manifest = JSON.parse(await fs.readFile(path.join(root, "asset-manifest.json"), "utf8"));
const errors = [];
let totalBytes = 0;
for (const item of manifest.files) {
  const file = path.join(root, item.path);
  try {
    const data = await fs.readFile(file);
    totalBytes += data.length;
    const sha256 = crypto.createHash("sha256").update(data).digest("hex");
    if (sha256 !== item.sha256) errors.push(item.id + ": SHA-256 mismatch");
    if (data.length !== item.bytes) errors.push(item.id + ": byte size mismatch");
  } catch {
    errors.push(item.id + ": missing file " + item.path);
  }
}
if (manifest.files.length !== 81) errors.push("Expected 81 P0 assets, got " + manifest.files.length);
if (totalBytes !== manifest.totalBytes) errors.push("Total byte mismatch: " + totalBytes + " != " + manifest.totalBytes);
if (errors.length) {
  console.error(JSON.stringify({ ok: false, errors }, null, 2));
  process.exitCode = 1;
} else {
  console.log(JSON.stringify({ ok: true, fileCount: manifest.files.length, totalBytes }, null, 2));
}
