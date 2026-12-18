---
title: 像素风八原则借鉴评估（Mopan 文章 → 炉火不熄项目）
status: active
owner: AI
created: 2026-12-11
updated: 2026-12-11
source: https://mopan.ai/blog/how-to-make-real-pixel-art-games-with-ai （@kalasoo 推文 2131305734633841081）
tags: [pixel-art, research, adoption, ui, asset-pipeline]
---

# 像素风八原则借鉴评估

> 来源：@kalasoo 2026-12-11 推文推荐的文章《How to Make Real Pixel Art Games with AI》（Mopan Team），8 条原则 + 每条 agent prompt。
> 方法：逐条对照本项目现状（风格指南、`tokens.ts`、`components.ts`、`scripts/generate-pixel-scene.py`），标注「已做到 / 空白 / 需决策」，只把能落地的写进规范，**不擅自改动字体与描边**。

## 0. 一句话结论

文章的方法论核心——**用数字和固定流程约束 AI，而不是用形容词**——和本项目这两天建立的"规格锁定 + 闸门"完全同频。8 条里有 **3 条我们已做到、3 条是明确空白可直接补、2 条需要你拍板**（字体与描边，影响面大）。

## 1. 八条原则总对照

| # | 原则 | 项目现状 | 判定 |
|---|---|---|---|
| 1 | 一张统一网格 | 540×720 原生网格已固化；但**字体是 Noto 子集，非像素字体** | 部分做到，字体待决策 |
| 2 | 清晰缩放，平滑相机 | 脚本用 `NEAREST` 整数倍放大 | 已做到 |
| 3 | 统一调色板 | 96 色、`dither=NONE`、MEDIANCUT 量化 | 已做到 |
| 4 | 统一光源 + 选择性描边 | 有"深色轮廓 #383846"统一描边；**未明确统一光向与选择性描边** | 空白 + 待决策 |
| 5 | 图层构建深度（视差） | 场景有前中后景概念；**未明确视差与"前景不遮可交互物"规则** | 空白 |
| 6 | 逐帧动画、不旋转拉伸 sprite | **未见明确规定** | 空白 |
| 7 | 生成图处理到真实网格 | 540×720 → 96 色 → 最近邻放大 → manifest 记录 | 已做到 |
| 8 | 把规则写成数字 + 让 agent 看截图测量 | 已有规格锁定表与截图验收 | 已部分做到，可补量化检查 |

## 2. 已做到（3 条）—— 无需改动，只需在提示词里点明

我们的生成管线（`scripts/generate-pixel-scene.py`）已经实现了文章原则 2/3/7 的技术核心：

- 原生网格 540×720（`--native-width/height`）
- 96 色收敛（`--colors 96`，`MEDIANCUT`，`dither=NONE`）
- `NEAREST` 整数倍放大（第 110-111 行）
- manifest 记录 seed / prompt / 哈希

**借鉴动作**：在 `furnace-city-ui-prompts.md` 总纲里已写明"像素硬边、无抗锯齿"，可再加一句明确"所有素材必须走 540×720 → 96 色 → NEAREST 管线"，让 AI 知道这不是建议而是硬约束。

## 3. 明确空白（3 条）—— 可直接补进提示词

### 3.1 原则 4 · 统一光源（painted light）

文章 prompt（可直接用）：

```text
Light comes from the top left in every asset. Shade with a few clean, flat patches
of color: no gradients, and no "pillow" that darkens in rings from the middle.
Don't trace characters in solid black: make the outline lighter on the lit side
and darker on the shadow side. Draw the glow of torches and lamps as two or three
rings of color, each darker than the last, not a see-through yellow circle.
Then look at a grayscale screenshot: the hero, enemies and dangers must stand out
by lightness alone.
```

**对本项目为什么重要**：风格指南第 2.4 节写"炉火和灯笼是小面积暖色焦点"，但没规定光从哪来。如果不同素材光向不一致，拼在一起就会"看着怪但说不出哪怪"——这正是文章说的破一条规则就 rough。

**采纳建议**：加入风格指南新章节"统一光源：所有素材光来自左上；火焰/灯笼用 2-3 层平涂色环，不用半透明黄圈；阴影用平涂色块，不用渐变"。**注意**：其中"选择性描边"部分属于第 4 节需决策项，此处先只采纳光向与火焰画法。

### 3.2 原则 5 · 图层与视差

文章 prompt：

```text
Split the scene into layers. The sky stays still. Distant mountains move slowest
and are the palest; the nearer forest moves a little faster; the hero's layer is
the clearest, with the strongest contrast. In front, a few dark leaves or pillars
can drift past, but never over a platform, a ladder or an enemy. The health bar
and score stay fixed on screen and don't shake with the camera.
```

**对本项目为什么重要**：你项目已有前中后景概念（风格指南第 4 节），但没有"玩法层对比度最高、前景不得遮挡可交互物"的硬规则。而 12-11 真机截图里"文字被装饰遮挡"本质上就是这条规则的 UI 版本。

**采纳建议**：这条同时适用于场景和 UI——把它拆成两条写进规范：
- 场景：远景更淡更慢、玩法层对比最强、前景稀疏且不遮可交互物。
- UI：文字层 z 序高于所有装饰层（你已在前两天的规范中写了），且 HUD 不随相机抖动。

### 3.3 原则 6 · 逐帧动画，不旋转拉伸

文章 prompt：

```text
Animate with frames drawn one by one, never by rotating or stretching a picture
in code. Walks and runs get 6 to 8 frames, and key poses hold a little longer,
like the end of a sword swing. Flash white when hit. Sparks and particles are
small squares that move a pixel at a time and darken a step at a time, never
fading out with transparency. Characters and plants standing still still move a
little: breathing, blinking, swaying in the wind.
```

**对本项目为什么重要**：你的战斗有球、挡板、砖块、Boss，如果开发时用代码旋转/缩放 sprite 做"动感"，会产生新尺寸像素（mixels），破坏统一网格。粒子用透明度淡出也会引入调色板外颜色。

**采纳建议**：加进工程规范（不是提示词库）：动画逐帧、不用代码旋转/拉伸；粒子按调色阶逐级变暗，不用 alpha 淡出；静止物件加呼吸/眨眼/摇曳的细微动画。

### 3.4 原则 8 · 数字化验收（强化项）

文章最值得抄的 3 个习惯：**写带数字的 brief / 给 agent 一个 Skill / 让 agent 看图并测量**。测量项：

- 屏幕上颜色数不超过调色板
- 每个美术像素尺寸一致、等于你的缩放倍数
- 灰度截图下角色与危险物仍能区分
- 裁最繁忙区域 1× 和放大两版，交给没看过游戏的 agent 找问题

**采纳建议**：把这几项加进 `ai-ui-generation-protocol.md` 验收清单和 `check-ui-spec.mjs`（后者目前只查颜色字面量，可逐步扩展为查截图）。

## 4. 需你拍板（2 条）—— 我没有擅自改

### 4.1 像素字体（最重要）

**发现**：项目字体是 `NotoSansSC-Subset` 和 `NotoSerifSC-Subset`——这是**系统字体的子集，不是像素字体**。文章原则 1 明确指出：

> A smooth system font beside pixel art is the most common mixel of all.

并推荐：拉丁用 `m5x7`，中日韩用 `Fusion Pixel`。

**为什么要谨慎**：换字体影响整个 UI 的可读性、包体、所有 Text 节点。而且你项目 `tokens.ts` 的字号（16-52px）是按现有字体调的，换像素字体后字号可能需要重调。这是"改一处动全身"的决策。

**请你决定**：
- A. 保持现状（Noto 子集），在提示词里明确"字体暂不换，接受这是已知 mixel"——风险最低，比赛截止前不动。
- B. 试点：只在下一张新页面用 Fusion Pixel，截图对比后再决定是否全项目替换。
- C. 全项目替换——需要专门一轮字体迁移 + 全页面回归。

我的建议是 **B**（试点），但这是你的项目，由你拍板。

### 4.2 选择性描边

**现状**：风格指南写"深色轮廓 #383846"，是统一描边。文章建议 selective outline——受光面亮、背光面暗。

**为什么要谨慎**：这会改变所有素材的描边观感，18 组正式素材已适配完成，改动意味着重做或调整。

**请你决定**：保持统一描边 / 仅新素材试用选择性描边 / 全量调整。建议同样先试点。

## 5. 不建议照搬的部分

- **换画布到 640×360**：文章推荐它因为能整数倍适配常见屏幕。你的 540×720 是竖屏 3:4，已固化在全部脚本和素材里，改动成本极高，且你的目标平台就是抖音竖屏——**不换**。
- **Mopan 平台 / Pixel Art Skill**：文章是自家产品软文，功能（统一网格、调色板）你已用脚本实现，无需引入外部平台。
- **sprite stacking**：酷但不适用于你的打砖块+订单玩法，没有需求。

## 6. 借鉴后的落地清单

**立即可做（不需决策）**：
1. 把"统一光向左上 + 火焰灯笼 2-3 层平涂色环 + 灰度可读性检查"加入风格指南与提示词库。
2. 把"玩法层对比最高、前景不遮可交互物、UI 不随相机抖"加入 UI 生成协议。
3. 把"逐帧动画、不代码旋转拉伸、粒子调色阶变暗"加入工程规范。
4. 在 `check-ui-spec.mjs` 的验收扩展里加"截图颜色数 / 像素尺寸一致 / 灰度可读"三项。

**等你拍板**：
5. 字体是否试点 Fusion Pixel。
6. 描边是否试点 selective outline。

## 7. 来源与参考

- 原文：https://mopan.ai/blog/how-to-make-real-pixel-art-games-with-ai
- 推文：https://x.com/kalasoo/status/2131305734633841081
- 文章引用的像素画师：Pedro Medeiros（Celeste）、Derek Yu、Slynyrd、Lucas Pope
- 开源工具：Pixel Snapper、unfake.js、proper-pixel-art（MIT）、Pixelcore、Laigter、Aseprite RotSprite
