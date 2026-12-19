import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { CHEST_ITEMS } from "../game/assets/scripts/data/chests.ts";
import { V05_ANIMATION_FRAMES, V05_RESOURCE_PATHS, V05_SHEET_RECTS } from "../game/assets/scripts/data/asset-manifest.ts";
import { PADDLE_LOOK_IDS, createInitialSaveData, equipChestItem, isPaddleLookUnlocked, sanitizeSaveData, setPaddleLook } from "../game/assets/scripts/core/save.ts";

const ROOT = path.resolve(new URL("..", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1"));
const viewSource = fs.readFileSync(path.join(ROOT, "game/assets/scripts/presentation/GrayboxView.ts"), "utf8").replace(/\r\n/g, "\n");
const pixelSource = fs.readFileSync(path.join(ROOT, "game/assets/scripts/presentation/components/PixelUI.ts"), "utf8");

function method(name) {
  const candidates = ["  " + name + "(", "  private " + name + "("].map((sig) => viewSource.indexOf(sig)).filter((i) => i >= 0);
  assert.ok(candidates.length > 0, "missing method " + name);
  const start = Math.min(...candidates);
  const end = viewSource.indexOf("\n  }", start);
  return viewSource.slice(start, end + 4);
}
function pngHeader(rel) {
  const file = path.join(ROOT, rel);
  assert.ok(fs.existsSync(file), file);
  const png = fs.readFileSync(file);
  return { png, w: png.readUInt32BE(16), h: png.readUInt32BE(20) };
}

test("original ball and paddle skins are preserved alongside the new pack", () => {
  const names = Object.fromEntries(CHEST_ITEMS.map((item) => [item.id, item.name]));
  for (const [id, name] of [
    ["ball-clean-stone", "青石余火球"], ["paddle-old-wood", "旧木挡板"], ["ball-warm-copper", "暖铜余火球"], ["paddle-ember-pattern", "余火纹挡板"],
    ["ball-liquid-gold", "鎏金余火球"], ["paddle-hear-fire", "听火挡板"], ["paddle-iron", "玄铁挡板"], ["ball-starfire", "星火余火球"],
    ["ball-echo", "回响余火球"], ["paddle-heart", "炉心挡板"], ["ball-undying", "不熄余火球"], ["ball-prism", "五彩流光球"],
    ["paddle-prism", "五彩流光挡板"], ["paddle-echo", "回响挡板"],
  ]) {
    assert.equal(names[id], name, id + " keeps its original name");
  }
  // 旧 A03 8 帧、旧球皮与图标保留。
  assert.equal(V05_ANIMATION_FRAMES.A03.length, 8);
  assert.equal(V05_SHEET_RECTS.A03.length, 8);
  const oldLabels = ["余火纹", "流金", "不熄炉心", "听火", "玄铁", "余火纹挡板", "五彩流光", "回响"];
  assert.equal(oldLabels.length, 8);
  const oldSheet = pngHeader("game/assets/v05/core/A03/sprite-sheet.png");
  assert.equal(oldSheet.w, 2048);
  assert.equal(oldSheet.h, 128);
  for (const slug of ["bluestone", "ember", "gold", "starfire", "echo", "undying", "prism"]) {
    assert.equal(pngHeader(`game/assets/v05/formal/b17/ball-${slug}-128.png`).w, 128, slug);
  }
  for (const slug of ["paddle-wooden-tongs", "paddle-chest-ember", "paddle-fire-listener", "paddle-ember-rune", "paddle-skin-ember-rune", "paddle-skin-gold", "paddle-skin-undying-heart", "paddle-prism", "paddle-echo"]) {
    assert.equal(pngHeader(`game/assets/v05/formal/b18/${slug}-128.png`).w, 128, slug);
  }
  assert.match(viewSource, /"ball-prism": \{ glowColor: new Color\(255, 214, 240\), trailOuter: new Color\(255, 128, 214\)/);
  assert.match(viewSource, /"ember-pattern", label: "余火纹", source: "上元灯器套装奖励"/);
  assert.match(viewSource, /"paddle-old-wood", label: "旧木", source: "宝箱 · 旧木挡板"/);
});

test("10 new ball + paddle sets are appended to the chest list with new assets", () => {
  assert.equal(CHEST_ITEMS.length, 34, "14 original items + 20 new items");
  const expected = [
    ["ball-rough-stone", "粗朴青石球", "normal", "ball"], ["paddle-rough-stone", "粗木简石挡板", "normal", "paddle"],
    ["ball-bronze-jade", "铜鎏暖玉球", "fine", "ball"], ["paddle-bronze-beast", "青铜兽纹挡板", "fine", "paddle"],
    ["ball-cinnabar-cloud", "朱砂祥云球", "rare", "ball"], ["paddle-vermilion-cloud", "瑞云朱漆挡板", "rare", "paddle"],
    ["ball-iron-starfire", "玄铁星火球", "epic", "ball"], ["paddle-iron-thunder", "玄铁天雷挡板", "epic", "paddle"],
    ["ball-chaos-taiji", "混沌太极球", "mythic", "ball"], ["paddle-taiji-heaven", "太极乾坤挡板", "mythic", "paddle"],
    ["ball-bamboo-dust", "竹韵凡尘球", "normal", "ball"], ["paddle-bamboo-dust", "竹韵凡尘挡板", "normal", "paddle"],
    ["ball-copper-furnace", "红铜炉火球", "fine", "ball"], ["paddle-copper-furnace", "红铜炉火挡板", "fine", "paddle"],
    ["ball-sea-cloud", "沧海流云球", "rare", "ball"], ["paddle-sea-cloud", "沧海流云挡板", "rare", "paddle"],
    ["ball-qilin-flame", "麒麟瑞炎球", "epic", "ball"], ["paddle-qilin-flame", "麒麟瑞炎挡板", "epic", "paddle"],
    ["ball-azure-dragon", "苍龙乾坤球", "mythic", "ball"], ["paddle-azure-dragon", "苍龙乾坤挡板", "mythic", "paddle"],
  ];
  const byId = Object.fromEntries(CHEST_ITEMS.map((item) => [item.id, item]));
  for (const [id, name, rarity, slot] of expected) {
    const item = byId[id];
    assert.ok(item, "missing item " + id);
    assert.equal(item.name, name);
    assert.equal(item.rarity, rarity);
    assert.equal(item.slot, slot);
    assert.equal(item.effectId, "cosmetic");
  }
  const ballSlugs = ["rough-stone", "bronze-jade", "cinnabar-cloud", "iron-starfire", "chaos-taiji", "bamboo-dust", "copper-furnace", "sea-cloud", "qilin-flame", "azure-dragon"];
  for (const slug of ballSlugs) {
    const { w, h } = pngHeader(`game/assets/v05/formal/skin-pack/ball-${slug}-128.png`);
    assert.equal(w, 128); assert.equal(h, 128);
    for (const size of [64, 32]) {
      assert.ok(!fs.existsSync(path.join(ROOT, `game/assets/v05/formal/skin-pack/ball-${slug}-${size}.png`)), `ball-${slug}-${size} cleaned`);
    }
    assert.equal(V05_RESOURCE_PATHS["v05.ball.skin." + slug], "v0.5/formal/skin-pack/ball-" + slug + "-128");
  }
  const paddleSlugs = ["rough-stone", "bronze-beast", "vermilion-cloud", "iron-thunder", "taiji-heaven", "bamboo-dust", "copper-furnace", "sea-cloud", "qilin-flame", "azure-dragon"];
  for (const slug of paddleSlugs) {
    const { w, h } = pngHeader(`game/assets/v05/formal/skin-pack/paddle-${slug}-128.png`);
    assert.equal(w, 128); assert.equal(h, 128);
    for (const size of [64, 32]) {
      assert.ok(!fs.existsSync(path.join(ROOT, `game/assets/v05/formal/skin-pack/paddle-${slug}-${size}.png`)), `paddle-${slug}-${size} cleaned`);
    }
    assert.equal(V05_RESOURCE_PATHS["v05.paddle.skin." + slug], "v0.5/formal/skin-pack/paddle-" + slug + "-128");
  }
  assert.match(viewSource, /"ball-azure-dragon": "v05\.ball\.skin\.azure-dragon",/);
  assert.match(viewSource, /"paddle-azure-dragon": "v05\.paddle\.skin\.azure-dragon",/);
});

test("new paddle frames live in A12 and new looks equip independently from old skins", () => {
  assert.equal(V05_ANIMATION_FRAMES.A12.length, 10);
  assert.equal(V05_SHEET_RECTS.A12.length, 10);
  const labels = ["粗木简石", "青铜兽纹", "瑞云朱漆", "玄铁天雷", "太极乾坤", "竹韵凡尘", "红铜炉火", "沧海流云", "麒麟瑞炎", "苍龙乾坤"];
  assert.ok(V05_SHEET_RECTS.A12.every((rect) => rect[2] === 256 && rect[3] === 128), "A12 slice rects");
  const frames = JSON.parse(fs.readFileSync(path.join(ROOT, "game/assets/v05/core/A12/frames.json"), "utf8"));
  assert.equal(frames.frameCount, 10);
  assert.deepEqual(frames.variants.map((v) => v.label), labels);
  const sheet = pngHeader("game/assets/v05/core/A12/sprite-sheet.png");
  assert.equal(sheet.w, 2560); assert.equal(sheet.h, 128);
  const skinBlock = viewSource.slice(viewSource.indexOf("const PADDLE_SKIN_FRAME"), viewSource.indexOf("const PADDLE_LOOK_TIER"));
  const lookSlugs = ["rough-stone", "bronze-beast", "vermilion-cloud", "iron-thunder", "taiji-heaven", "bamboo-dust", "copper-furnace", "sea-cloud", "qilin-flame", "azure-dragon"];
  for (let i = 0; i < labels.length; i++) {
    const lookId = "paddle-" + lookSlugs[i];
    assert.ok((PADDLE_LOOK_IDS).includes(lookId), lookId + " registered");
    assert.ok(skinBlock.includes(`"${lookId}": ${i},`), lookId + " -> A12 frame " + i);
  }
  const drawPaddle = method("drawPaddle");
  assert.match(drawPaddle, /const group = newFrame !== undefined \? "A12" : useFrameSkin \? "A03" : "A02";/);
  assert.match(method("paddleLookPreview"), /if \(newFrame !== undefined\) return \{ asset: "v05\.A12\." \+ newFrame/);

  // 新挡板道具：装备后直接使用自己的外观；旧宝箱神话挡板仍回退到套装共用的 undying-heart。
  let save = sanitizeSaveData({ ...createInitialSaveData(), inventory: { "paddle-taiji-heaven": { itemId: "paddle-taiji-heaven", rarity: "mythic", count: 1 }, "paddle-heart": { itemId: "paddle-heart", rarity: "mythic", count: 1 } } });
  assert.equal(isPaddleLookUnlocked(save, "paddle-taiji-heaven"), true);
  assert.equal(isPaddleLookUnlocked(save, "paddle-rough-stone"), false);
  save = equipChestItem(save, "paddle-taiji-heaven");
  assert.equal(save.paddleLook, "paddle-taiji-heaven");
  assert.equal(save.selectedSkin, "default");
  const oldMythic = equipChestItem(save, "paddle-heart");
  assert.equal(oldMythic.paddleLook, "undying-heart");
  assert.equal(isPaddleLookUnlocked(oldMythic, "undying-heart"), true);
  const setSave = sanitizeSaveData({ ...createInitialSaveData(), unlockedSetIds: ["buxi"] });
  assert.equal(setPaddleLook(setSave, "undying-heart").selectedSkin, "undying-heart");
});

test("10 new ball skins have dedicated glow and trail styles matching the reference sheet", () => {
  const styles = ["stone-mist", "jade-ribbon", "cloud-ribbon", "thunder", "taiji-ink", "bamboo-leaf", "furnace-flame", "sea-wave", "qilin-fire", "dragon-gold"];
  const ids = ["ball-rough-stone", "ball-bronze-jade", "ball-cinnabar-cloud", "ball-iron-starfire", "ball-chaos-taiji", "ball-bamboo-dust", "ball-copper-furnace", "ball-sea-cloud", "ball-qilin-flame", "ball-azure-dragon"];
  for (let i = 0; i < ids.length; i++) {
    assert.match(viewSource, new RegExp(`"${ids[i]}": \\{[^\\n]*style: "${styles[i]}"`), ids[i] + " style " + styles[i]);
  }
  const aura = method("drawBallSkinAura");
  assert.match(aura, /if \(effect\.style\) \{\s*\/\/ 2026-12-18：10 款新皮肤余火球使用参考图同款专属光晕与环绕粒子。\s*this\.drawNewBallAura\(ball, effect, hot, idPhase\);/);
  const trails = method("drawTrails");
  assert.match(trails, /if \(effect\.style\) \{\s*this\.drawNewSkinTrails\(g, effect, this\.reducedEffects\);/);
  const newAura = method("drawNewBallAura");
  for (const style of styles) assert.ok(newAura.includes(`case "${style}":`), "aura case " + style);
  const newTrail = method("drawNewSkinTrails");
  for (const style of styles) assert.ok(newTrail.includes(`case "${style}":`), "trail case " + style);
  assert.match(newTrail, /const ribbon = \(color: Color, baseWidth: number, alpha: number, waveAmp: number, waveFreq: number, wavePhase: number, startRatio = 0\) =>/);
});

test("paddle no longer draws a permanent light outline or semicircle arc, buff timer arc remains", () => {
  const embers = method("drawPaddleEmbers");
  assert.doesNotMatch(embers, /roundRect\(state\.paddleX - halfWidth - 6/);
  assert.doesNotMatch(embers, /g\.arc\(state\.paddleX, state\.paddleY, radius/);
  const status = method("drawPaddleStatus");
  assert.match(status, /this\.drawBuffTimerArc\(state, state\.paddleWidth \* 0\.58 \+ 16, buffs\.slowRemainingMs, buffs\.slowAnchorMs, DROP_STYLE\.slow\.color\);/);
  assert.match(status, /this\.drawBuffTimerArc\(state, state\.paddleWidth \* 0\.58 \+ 8, buffs\.wideRemainingMs, buffs\.wideAnchorMs, DROP_STYLE\.wide\.color\);/);
  const timerArc = method("drawBuffTimerArc");
  assert.match(timerArc, /if \(!\(remainingMs > 0\) \|\| !\(anchorMs > 0\)\) return;/);
});

test("four brick types and the core still use the new skin-pack sprites", () => {
  for (const [slug, w, h] of [["brick-normal", 132, 88], ["brick-eye", 132, 88], ["brick-heavy", 132, 88], ["brick-rebound", 132, 88], ["core-fireball", 256, 256]]) {
    const { w: pw, h: ph } = pngHeader(`game/assets/v05/formal/skin-pack/${slug}-${slug === "core-fireball" ? 256 : 132}.png`);
    assert.equal(pw, w); assert.equal(ph, h);
  }
  assert.equal(V05_RESOURCE_PATHS["v05.brick.skin.normal"], "v0.5/formal/skin-pack/brick-normal-132");
  assert.equal(V05_RESOURCE_PATHS["v05.core.fireball"], "v0.5/formal/skin-pack/core-fireball-256");
  const brick = method("drawBrick");
  assert.match(brick, /const skinAsset = BRICK_SKIN_ASSETS\[brick\.type\];/);
  const core = method("drawV05Core");
  assert.match(core, /const coreFrame = this\.assets\.getSprite\("v05\.core\.fireball"\);/);
  assert.match(core, /this\.applySpriteState\(this\.coreWareSprite, wareFrame, core\.x, core\.y, 46, 46, 1\);/);
  assert.match(core, /this\.drawCoreHalo\(g, core\.x, core\.y, visual\.stage === "cracked" \? 0\.82 : 1\);/);
  assert.match(pixelSource, /export function drawCoreCrackOverlay/);
});
