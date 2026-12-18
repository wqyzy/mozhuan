import fs from 'node:fs/promises';
import path from 'node:path';

if (!process.argv.includes('--force')) {
  console.error('Deprecated: use migrate-v05-asset-bundles.mjs after user approval. This stripper can invalidate Cocos bundle config.');
  process.exit(1);
}

const root = process.cwd();
const p0Root = path.join(root, 'game/assets/resources/p0');
const buildRoot = path.join(root, 'game/build/bytedance-mini-game/assets/resources');
const configPath = path.join(buildRoot, 'config.json');
const uuids = new Set();

async function collect(dir) {
  for (const ent of await fs.readdir(dir, { withFileTypes: true })) {
    const file = path.join(dir, ent.name);
    if (ent.isDirectory()) await collect(file);
    else if (ent.name.endsWith('.meta')) {
      const meta = JSON.parse(await fs.readFile(file, 'utf8'));
      if (meta.uuid) uuids.add(meta.uuid);
      for (const sub of Object.values(meta.subMetas || {})) if (sub.uuid) uuids.add(sub.uuid);
    }
  }
}
await collect(p0Root);

const v05Root = path.join(root, 'game/assets/resources/v0.5');
for (const ent of await fs.readdir(path.join(v05Root, 'fonts'))) {
  if (!ent.endsWith('.otf.meta')) continue;
  const meta = JSON.parse(await fs.readFile(path.join(v05Root, 'fonts', ent), 'utf8'));
  if (meta.uuid) uuids.add(meta.uuid);
}
for (const ent of await fs.readdir(path.join(v05Root, 'core'))) {
  const metaPath = path.join(v05Root, 'core', ent, 'sprite-sheet.png.meta');
  if (await fs.stat(metaPath).then(() => true).catch(() => false)) {
    const meta = JSON.parse(await fs.readFile(metaPath, 'utf8'));
    if (meta.uuid) uuids.add(meta.uuid);
    for (const sub of Object.values(meta.subMetas || {})) if (sub.uuid) uuids.add(sub.uuid);
  }
}

await fs.rm(path.join(root, 'game/build/bytedance-mini-game/assets/p0'), { recursive: true, force: true });

for (const base of ['native', 'import']) {
  const dir = path.join(buildRoot, base);
  for (const ent of await fs.readdir(dir, { withFileTypes: true })) {
    if (!ent.isDirectory()) continue;
    const sub = path.join(dir, ent.name);
    for (const file of await fs.readdir(sub)) {
      const id = file.split('.')[0];
      if (uuids.has(id)) await fs.rm(path.join(sub, file), { recursive: true, force: true });
    }
  }
}

const config = JSON.parse(await fs.readFile(configPath, 'utf8'));
config.uuids = (config.uuids || []).filter((id) => !uuids.has(id));
for (const id of uuids) {
  if (config.paths) delete config.paths[id];
  if (config.redirect) delete config.redirect[id];
  if (config.types) delete config.types[id];
  if (config.dependencyRelationships) delete config.dependencyRelationships[id];
}
for (const key of ['import', 'native']) {
  if (config.versions?.[key]) config.versions[key] = config.versions[key].filter((id) => !uuids.has(id));
}
if (config.extensionMap) {
  for (const key of Object.keys(config.extensionMap)) config.extensionMap[key] = config.extensionMap[key].filter((id) => !uuids.has(id));
}
await fs.writeFile(configPath, JSON.stringify(config));
console.log(JSON.stringify({ ok: true, removedUuids: uuids.size, config: configPath }, null, 2));
