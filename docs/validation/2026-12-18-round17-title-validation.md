---
title: 2026-12-18 首页标题改版与排版调整验证记录（第十七轮）
status: active
owner: AI
created: 2026-12-18
updated: 2026-12-18
source: 用户确认图 2 风格标题并反馈「标题上移、中间框下移留间距、标题周边稍微虚一点」；本地测试、Web 实跑与抖音 Release 本地构建
tags: [validation, title, homepage, layout]
---

# 2026-12-18 首页标题改版与排版调整验证记录

## 结论

用户确认图 2 火焰战徽风格后，已完成正式接入与排版调整：

1. **大标题换成图 2 火焰战徽**：白底转透明、裁除右下角生成水印、烘焙右下角副标题「超级打砖块」，并按用户要求把标题周边做得更柔和（外圈 alpha 淡出 + 暖橙淡烟火晕），更自然地融入首页背景。
2. **标题上移、中间剧情框下移**：首页标题中心 y 从 432 上移到 445，尺寸改为 660×372；剧情框中心 y 从 80 下移到 35（内两行字同步从 115/50 调整到 70/5），标题与剧情框之间留出明显空隙；旧的火焰小字「炉火不熄」已移除，避免与大标题重复。
3. **新玩家首幕（Intro 第一幕）同步新版式**，后续页面左上角牌匾仍保持「炉火不熄」。

TypeScript、架构、UI 规格、Cocos 兼容、工作区门禁通过；全量 367 项测试 355 通过（12 项既有基线失败与改前一致）；Web 调试包实跑 2 张截图 0 报错；抖音 Release 本地重建通过发布包与包体门禁。**未上传测试通道、未生成新预览二维码、未提审、未上线、未提交 Git。**

## 改动

- 新增 `scripts/generate-fire-title-asset.py`：
  - 读取归档在 `assets-source/furnace-fire/assets/2026-12-18-title-ref2/炉火不熄-参考图2-原始.png` 的用户参考图 2；
  - 白底转透明（按 alpha 反解 RGB）、屏蔽并裁除右下角生成水印；
  - `soften_edges()` 对标题外轮廓做柔和处理：`alpha * 0.68 + blur(alpha, 4) * 0.32`，并在底层叠加 `blur(13)`、透明度 0.58、略偏暖橙的淡烟火晕；
  - 右下角烘焙副标题「超级打砖块」（行楷 84 号、暖金描边、柔和暖光）；
  - 输出 `game/assets/v05/formal/title/fire-emblem-title-1280x720.png`（1280×720 RGBA，1,236,929 B），生成 `.meta` 并更新 `game/assets/v05/asset-manifest.json`。
- `game/assets/scripts/data/asset-manifest.ts`：`v05.ui.title.ink` 改指向 `v0.5/formal/title/fire-emblem-title-1280x720`。
- `game/assets/scripts/presentation/GrayboxView.ts`：
  - 删除 `FlameTitle` 引入、`introFlameTitle` 字段及其更新/清理逻辑；
  - `renderIntroScene` 第一幕：标题精灵改为 `makeAssetSprite("v05.ui.title.ink", this.uiRoot, 0, 445, 660, 372)`（素材缺失兜底文字仍为「炉火不熄」）；
  - 第一幕剧情框 `makeStoryPanel(0, 35, ..., 220, ...)`，框内两行文字 y 改为 70 / 5。
- `assets-source/asset-register.md`：登记 `TITLE-REF2-20261218` 来源、处理方式与授权边界（原图含生成水印，已在裁切时去掉，正式提交前需确认授权/无角标源文件）。
- 测试：`tests/round13-experience.test.mjs` 标题用例改为断言火焰战徽路径/尺寸、无 `FlameTitle`、剧情框与文字新坐标；`tests/user-ui-pilot.test.mjs` 剧情框坐标同步为 y=35。

## 验证

| 检查 | 结果 |
| --- | --- |
| TypeScript `tsc --noEmit -p game/tsconfig.json` | 通过（退出码 0） |
| 架构 / UI 规格 / Cocos 兼容 | ok / PASS / ok |
| 全量自动测试 | 367 项 355 通过；12 项既有失败（B01–B06、B11–B16、B17–B18、palette-freeze）与基线一致 |
| Web 调试构建 + 实跑 | 产物写入 `game/build/web-mobile`；`scripts/capture-round17-title.mjs` 2 张截图（390×844 @2x），console error 0、exception 0 |
| 抖音 Release 本地重建 | AppID `tt92ade4100cde33e202` → v05/p0 分包 → 自动化接口已裁剪 → 发布校验 **2310 文件、总包 18,302,767 B、主包 2,192,080 B（v05 12,820,926 B、p0 3,289,761 B）、主 JS SHA-256 `3D030446A35AB077CFD2874E58429EDF38B5B835AB92ADA0AD9DD41AF26FFEB8`** → 包体门禁通过（剩余约 2.67 MB） |

### 实跑探针与视觉检查（`docs/validation/evidence/2026-12-18-round17-title/`）

- `01-home-fullpage.png`（老玩家首页整页）：
  - 标题整体上移，顶部与屏幕顶留白约 150px（390×844 @2x 截图），火焰战徽边缘柔和、与瓦房背景自然融合；
  - 副标题「超级打砖块」位于战徽右下角；
  - 标题下沿到剧情框上沿留出约 130px 间距；剧情框下移后与下方「开始营业」「玩法说明」按钮仍有充足间距；
  - 页面内不再出现旧的火焰小字（`flameTitleCount = 0`）。
- `02-intro-scene1.png`（新档第一幕）：同一套标题与剧情框位置，按钮文案为「点击继续」，0 报错。
- 最终整页效果图副本：`docs/design/2026-12-18-炉火不熄标题概念/炉火不熄-最终版-首页整页效果图.png`。

## 规则说明与边界

- 新标题素材由用户提供的参考图 2 二次处理得到；原图右下角有「豆包AI生成」水印，已在提取时屏蔽并裁掉，未进入游戏包。正式提交比赛/提审前建议确认素材授权，或改用无水印原图重新生成同款标题。
- 旧标题文件 `iron-smith-title-1280x520.png` 及其清单条目仍保留在工作树中（未自动删除）；游戏运行时不再引用。
- 未上传测试通道、未生成新预览二维码、未提审、未上线、未提交 Git；抖音开发者工具需重新导入本地 `game/build/bytedance-mini-game` 才能看到新版标题。
