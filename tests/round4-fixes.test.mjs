import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createInitialSaveData, isSkinUnlocked, sanitizeSaveData, selectSkin } from "../game/assets/scripts/core/save.ts";
import { V05_ANIMATION_FRAMES, V05_SHEET_RECTS } from "../game/assets/scripts/data/asset-manifest.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const viewSource = fs.readFileSync(path.join(ROOT, "game/assets/scripts/presentation/GrayboxView.ts"), "utf8").replace(/\r\n/g, "\n");
const gameSource = fs.readFileSync(path.join(ROOT, "game/assets/scripts/runtime/GrayboxGame.ts"), "utf8").replace(/\r\n/g, "\n");
const pixelSource = fs.readFileSync(path.join(ROOT, "game/assets/scripts/presentation/components/PixelUI.ts"), "utf8").replace(/\r\n/g, "\n");
const textSource = fs.readFileSync(path.join(ROOT, "game/assets/scripts/data/text.ts"), "utf8").replace(/\r\n/g, "\n");

function methodSource(name) {
  const candidates = ["  " + name + "(", "  private " + name + "("]
    .map((signature) => viewSource.indexOf(signature))
    .filter((index) => index >= 0);
  assert.ok(candidates.length > 0, "missing method " + name);
  const start = Math.min(...candidates);
  const end = viewSource.indexOf("\n  }", start);
  assert.notEqual(end, -1, "missing method end " + name);
  return viewSource.slice(start, end + 4);
}

test("ball skins stay visible in white-hot overdrive and scale effects with rarity", () => {
  const ball = methodSource("drawBall");
  // 白热时不再把有皮肤的球换回白色像素球。
  assert.match(ball, /const skinAsset = itemId \? B17_BALL_ASSETS\[itemId\] : undefined;/);
  assert.doesNotMatch(ball, /!hot && itemId/);
  assert.match(ball, /this\.drawBallSkinAura\(ball, itemId \? BALL_SKIN_EFFECTS\[itemId\] : undefined, ring, hot\);/);
  assert.match(ball, /drawPixelBall\(g, ball\.x, ball\.y, COMBAT_BALL_VISUAL_RADIUS, hot, COMBAT_PALETTE\.ballRing\);/);
  const aura = methodSource("drawBallSkinAura");
  assert.match(aura, /if \(!effect\) return;/);
  assert.match(aura, /const glow = effect\.glowColor;/);
  assert.match(aura, /if \(hot\) \{/);
  assert.match(aura, /effect\.shape === "ripple"/);
  assert.match(aura, /effect\.shape === "comet" \|\| effect\.shape === "flame"/);
  const trails = methodSource("updateTrails");
  // 无皮肤初始球完全没有拖尾；每个球皮按自己的长度配置生成。
  // 2026-12-19 用户要求：史诗以下品质球皮肤不再带拖尾，仅史诗/神话保留。
  assert.match(trails, /const effect = this\.currentBallItemId \? BALL_SKIN_EFFECTS\[this\.currentBallItemId\] : undefined;/);
  assert.match(trails, /const baseLength = effect && this\.ballSkinHasTrail\(this\.currentBallItemId\) \? effect\.length : 0;/);
  assert.match(trails, /const maxSegments = baseLength <= 0 \? 0 : this\.reducedEffects \? Math\.max\(2, Math\.round\(baseLength \* 0\.6\)\) : baseLength;/);
  const drawTrails = methodSource("drawTrails");
  assert.match(drawTrails, /if \(!effect \|\| !this\.ballSkinHasTrail\(this\.currentBallItemId\)\) return;/);
  assert.match(drawTrails, /effect\.trailOuter/);
  assert.match(drawTrails, /effect\.shape === "ribbon"/);
  assert.match(drawTrails, /effect\.shape === "flame"/);
  assert.match(drawTrails, /effect\.shape === "ripple"/);
  // 7 个圆球皮肤全部统一绘制尺寸，并各自带独立炫光配置。
  assert.match(viewSource, /"ball-clean-stone": 24,[\s\S]*?"ball-undying": 24,[\s\S]*?"ball-prism": 24,/);
  assert.equal((viewSource.match(/glowColor: new Color\(/g) ?? []).length, 17);
  // 初始球普通状态不再自带柔光圈。
  assert.match(pixelSource, /if \(hot\) \{\s*g\.fillColor = new Color\(ring\.r, ring\.g, ring\.b, 28\);/);
});

test("paddle skins use tiered battle looks and effects, lowest tier stays plain", () => {
  const paddle = methodSource("drawPaddle");
  assert.match(paddle, /const look = this\.resolvePaddleLook\(paddleLook, skinId, itemId\);/);
  assert.match(paddle, /const skinTier = this\.paddleSkinTier\(look\);/);
  assert.match(paddle, /this\.drawPaddleEmbers\(state, moving, dx, look === "undying-heart" \? 0 : skinTier\);/);
  assert.match(paddle, /else if \(look === "undying-heart"\) this\.drawMythicLavaPaddle\(state, moving, dx\);/);
  const look = methodSource("resolvePaddleLook");
  assert.match(look, /if \(paddleLook && \(paddleLook === "default" \|\| paddleLook === "paddle-old-wood" \|\| PADDLE_LOOK_FRAME\[paddleLook\] !== undefined \|\| PADDLE_SKIN_FRAME\[paddleLook\] !== undefined\)\) return paddleLook;/);
  assert.match(look, /return itemId === "paddle-heart" \? "undying-heart" : itemId;/);
  assert.match(viewSource, /const PADDLE_LOOK_TIER[\s\S]*?"default": 0,[\s\S]*?"paddle-old-wood": 1,[\s\S]*?"ember-pattern": 2,[\s\S]*?"paddle-ember-pattern": 2,[\s\S]*?"liquid-gold": 3,[\s\S]*?"paddle-hear-fire": 3,[\s\S]*?"paddle-iron": 4,[\s\S]*?"undying-heart": 5/);
  const embers = methodSource("drawPaddleEmbers");
  assert.match(embers, /\[0, 0, 2, 3, 4, 6\]\[tier\]/);
  // 2026-12-18 用户要求：去掉挡板外侧的浅色轮廓线圈与常驻半圆线圈。
  assert.doesNotMatch(embers, /roundRect\(state\.paddleX - halfWidth - 6/, "no permanent outline around the paddle");
  assert.doesNotMatch(embers, /g\.arc\(state\.paddleX, state\.paddleY, radius/, "no permanent semicircle arc");
  // 2026-12-19 用户要求：去掉神话挡板上沿的小三角形火舌，保留方块星屑。
  assert.doesNotMatch(embers, /if \(tier >= 5\) \{/);
  assert.doesNotMatch(embers, /g\.moveTo\(/);
  // 听火/玄铁/宝箱余火纹挡板各自使用新增的 A03 专属皮肤帧，宝箱装备图标与战斗同源。
  assert.match(viewSource, /"paddle-ember-pattern": 5,/);
  assert.match(viewSource, /"paddle-hear-fire": 3,\s*"paddle-iron": 4,/);
  assert.match(viewSource, /"paddle-prism": 6,\s*"paddle-echo": 7,/);
  assert.equal(V05_ANIMATION_FRAMES.A03.length, 8);
  assert.equal(V05_SHEET_RECTS.A03.length, 8);
  assert.equal(V05_ANIMATION_FRAMES.A12.length, 10);
  assert.equal(V05_SHEET_RECTS.A12.length, 10);
  assert.ok(fs.existsSync(path.join(ROOT, "game/assets/v05/core/A03/sprite-sheet.png")), "A03 sprite-sheet");
  assert.ok(fs.existsSync(path.join(ROOT, "game/assets/v05/core/A12/sprite-sheet.png")), "A12 sprite-sheet");
  for (const slug of ["paddle-wooden-tongs", "paddle-ember-rune", "paddle-fire-listener", "paddle-skin-ember-rune", "paddle-skin-gold", "paddle-skin-undying-heart", "paddle-chest-ember"]) {
    const file = path.join(ROOT, "game/assets/v05/formal/b18", slug + "-128.png");
    assert.ok(fs.existsSync(file), slug);
    assert.ok(fs.existsSync(path.join(ROOT, "assets-source/furnace-fire/assets/asset-batch-20261209/processed/b18", slug + "-128.png")), slug + " source sync");
  }
});

test("locked set-reward paddle skins are grey, not clickable and rejected at runtime", () => {
  const initial = sanitizeSaveData(createInitialSaveData());
  assert.equal(isSkinUnlocked(initial, "default"), true);
  assert.equal(isSkinUnlocked(initial, "ember-pattern"), false);
  assert.equal(isSkinUnlocked(initial, "liquid-gold"), false);
  assert.equal(isSkinUnlocked(initial, "undying-heart"), false);
  assert.throws(() => selectSkin(initial, "ember-pattern"));
  const unlocked = sanitizeSaveData({ ...initial, unlockedSetIds: ["shangyuan-lamps"] });
  assert.equal(isSkinUnlocked(unlocked, "ember-pattern"), true);
  assert.equal(selectSkin(unlocked, "ember-pattern").selectedSkin, "ember-pattern");
  // 图鉴套装页：锁定行禁用并使用灰色锁定票券。
  const codex = methodSource("renderCodex");
  assert.match(codex, /const locked = !set\.unlocked;/);
  assert.match(codex, /const textColor = locked \? UI_COLOR\.muted : UI_COLOR\.text;/);
  // 2026-12-17 用户要求：点套装行只预览对应皮肤（选中行高亮），不再直接换装。
  assert.match(codex, /!locked && rowSkin === this\.codexSelectedLook, 1, locked, undefined, locked \? "v05\.ui\.v3\.ticket\.locked" : "v05\.ui\.v3\.ticket\.selected"/);
  // 套装奖励页只列套装皮肤，宝箱挡板皮肤不掺进来；真正换装走「装备 / 卸下」按钮。
  assert.match(codex, /SET_PADDLE_LOOK_OPTIONS\.forEach/);
  // SET_PADDLE_LOOK_OPTIONS 之外的完整外观列表（含旧木/听火/玄铁）不再出现在套装奖励页。
  assert.equal((viewSource.match(/(?:^|[^_A-Z])PADDLE_LOOK_OPTIONS\.forEach\(/g) ?? []).length, 0);
  assert.match(codex, /const actionLabel = actionDisabled \? "已卸下" : equipped \? "卸下" : "装备";/);
  // 2026-12-17 用户要求：套装没集齐不能借宝箱挡板提前放行套装皮肤；装备按钮也不再被 96 最小高度抬起来压住皮肤行。
  assert.match(codex, /const setLookUnlocked = \(lookId: string\) => this\.codexSets\.some\(\(set\) => set\.unlocked && SET_SKIN_IDS\[set\.id\] === lookId\);/);
  assert.match(codex, /const available = option\.id === "default" \|\| setLookUnlocked\(option\.id\);/);
  assert.match(codex, /appearance\.y - 120, 300, 60[\s\S]*?, "button", undefined, true\);/);
  // 运行时选择与开局皮肤都会再次校验解锁状态。
  const choose = gameSource.slice(gameSource.indexOf("private chooseSkin("), gameSource.indexOf("private activeSkinId("));
  assert.match(choose, /isSkinUnlocked\(this\.saveData, skinId as SkinId\)/);
  assert.match(gameSource, /return isSkinUnlocked\(this\.saveData, skin\) \? skin : "default";/);
  assert.equal((gameSource.match(/skinId: this\.activeSkinId\(\)/g) ?? []).length, 2);
});

test("time drop is wired through text, view styles and reward popup replaces the bottom hint", () => {
  assert.match(textSource, /"drop\.time\.name": "加时"/);
  assert.match(viewSource, /time: \{ color: new Color\(232, 168, 36\), textId: "drop\.time\.name" \}/);
  assert.match(methodSource("drawDrop"), /drop\.type === "time"/);
  const popup = methodSource("showChestReward");
  assert.match(popup, /ChestRewardOverlay/);
  assert.match(popup, /ChestRewardStage/);
  assert.match(popup, /INVENTORY_BALL_ICONS\[reward\.itemId\]/);
  assert.match(popup, /INVENTORY_PADDLE_ICONS\[reward\.itemId\]/);
  const claim = gameSource.slice(gameSource.indexOf("private claimSceneChest("), gameSource.indexOf("private equipChestItem("));
  assert.match(claim, /this\.grayboxView\.showChestReward\(\{/);
  assert.doesNotMatch(claim, /showNotice\(/);
  assert.match(textSource, /"sys\.scene\.chestRewardTitle": "宝箱开启"/);
  assert.match(textSource, /"sys\.scene\.chestRewardDuplicate": "重复道具 · 转化为碎片 \+{value}"/);
});
