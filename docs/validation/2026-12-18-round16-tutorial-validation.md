---
title: 2026-12-18 第十六轮体验修改验证记录（铁块再分档、新人打击提示、炉火不熄标题概念图）
status: active
owner: AI
created: 2026-12-18
updated: 2026-12-18
source: 用户 3 项反馈；本地测试、静态门禁、Web 实跑与抖音 Release 本地构建
tags: [validation, difficulty, tutorial, title, preview]
---

# 2026-12-18 第十六轮体验修改验证记录

## 结论

按用户 3 项反馈处理：

1. **低等级订单铁块再减少**：普通订单砖块数改为神话基准的 1/4，普通→神话五档均匀递增并已通过实跑探针验证。
2. **新人打击提示取消浅色细框**：移除原来的浅色窄条底框，改为无底框的大号加粗描边提示文字 + 左右提示箭头；首单开局即触发，并修复了此前 `clearUI()` 把 `tutorialOrderActive` 清掉导致提示不触发的缺陷。
3. **「炉火不熄」国风毛笔火墨标题 + 右下角副标题「超级打砖块」**：本轮按用户「先给我个效果图看看」只输出概念效果图与透明素材，**未替换游戏内现有标题资源**，待用户确认后再正式接入。

类型检查、架构、UI 规格、Cocos 兼容、工作区门禁通过；全量 367 项测试 355 通过（12 项既有基线失败与改前一致）；Web 调试包实跑 3 张截图 0 报错；抖音 Release 本地重建通过发布包与包体门禁。**未上传测试通道、未生成新预览二维码、未提审、未上线、未提交 Git。**

## 改动

### 1. 订单砖块分档（普通 = 神话基准 1/4，均匀递增）

- `game/assets/scripts/core/content.ts`：`RARITY_CONFIG.sceneBrickRatio` 由 `0.6 / 0.7 / 0.8 / 0.9 / 1.0` 改为 **`0.25 / 0.4375 / 0.625 / 0.8125 / 1.0`**（每档 +0.1875，普通正好是神话的 1/4）；球速、核心血量、炉钱倍率等其余分档参数不变。
- `game/assets/scripts/data/scenes.ts`：`buildSceneOrderVariant` 中砖块保底由 `Math.max(80, ...)` 下调为 `Math.max(40, ...)`，避免普通低关被 80 保底抬高、破坏 1/4 比例。
- `tests/round13-experience.test.mjs`：砖块分档测试改为断言五档比例、普通 = 神话 1/4、相邻档差值最大最小差 ≤1。

### 2. 新人进入首单的打击提示

- `game/assets/scripts/presentation/GrayboxView.ts`：
  - 删除 `hudTutorialSprite` 字段及全部引用，移除原先垫在文字下方的浅色 `compact` 窄条底框。
  - 新增 `TUTORIAL_HINT_Y = -282` 与 `TUTORIAL_HINT_COLORS`（按提示类型区分色相），`tutorialHintLabel` 改为 26 号加粗、深棕 6px 描边、暖黄主色（`255, 242, 170`），普通文本也加深色描边。
  - 新增 `drawTutorialHintArrows()`：在提示文字两侧画深色描边 + 金色三角箭头；拖板提示会左右轻摆，其余提示静止。
  - `showRound`：进入战斗时先计算 `tutorialActive`（首单 `scene-lantern-street-1-*`），在 `clearUI()` 之后再设置 `tutorialOrderActive`，并在 `ensureHud` 后立即调用 `showTutorialHint("drag")`，保证新玩家第一单开局就能看到提示；`tick` 每帧刷新箭头并在 4.2 秒后自动隐藏，`clearUI` 同步清理箭头状态。
  - `hudHintLabel` 颜色提亮到 `238, 224, 190` 并加 3px 深色描边，底部常驻操作提示更清晰。
- `game/assets/scripts/data/text.ts`：新手提示文案缩短为更直观的短语、去掉句号：拖板「左右拖动挡板，接住余火球」、核心「清空砖块并击破核心才能交货」、选卡「进度过半了，选一张改炉卡继续」、夹灰「双横杠的夹灰器坯要多打几下」、火眼「火眼器坯一击就碎，还会掉道具」、回弹「回弹砖打不碎，会弹开球」、掉落「接住掉落道具，本局立刻生效」。

### 3. 「炉火不熄」标题概念预览（仅效果图，未进游戏）

- 新增 `scripts/preview-title-fire-concept.py`：使用行楷字体 `STXINGKA.TTF`，生成紧凑四字火墨标题（深红外描边、火焰渐变字身、亮金火芯、竖向飞白、笔画底部弯曲火舌与火星），右下角排暖金描边副标题「超级打砖块」，再合成到真实首页背景 `d03-shop-720x1280.jpg`。
- 产出目录 `docs/design/2026-12-18-炉火不熄标题概念/`：
  - `炉火不熄-超级打砖块-首页效果图.png`（1280×760 首页效果预览）
  - `炉火不熄-火墨标题-透明素材.png`（1280×520 透明背景标题本体，与现有标题图同尺寸比例）
- 现有游戏资源 `game/assets/v05/formal/title/iron-smith-title-1280x520.png`、`asset-manifest.ts` 与 `GrayboxView.renderIntroScene` 尚未改动。

## 验证

| 检查 | 结果 |
| --- | --- |
| TypeScript `tsc --noEmit -p game/tsconfig.json` | 通过（退出码 0） |
| 架构 / UI 规格 / Cocos 兼容 | ok / PASS / ok |
| 全量自动测试 | 367 项 355 通过；12 项既有失败（B01–B06、B11–B16、B17–B18、palette-freeze）与基线一致 |
| Web 调试构建 | 产物写入 `game/build/web-mobile`（文件 2303 个）；`scripts/capture-round16-tutorial.mjs` 3 张截图，console error 0、exception 0 |
| 抖音 Release 本地重建 | Cocos 构建写入新产物 → 补 AppID `tt92ade4100cde33e202` → v05/p0 分包 → 自动化接口已裁剪 → 发布校验 **2308 文件、总包 17,065,673 B、主包 2,192,441 B（v05 11,583,471 B、p0 3,289,761 B）、主 JS SHA-256 `E2033C97C5224F30A4A8C66E36806945914C34E25BC63A3377C0B05011DF4274`** → 包体门禁通过 |

### 实跑探针摘要（`docs/validation/evidence/2026-12-18-round16-tutorial/probe.json`）

- 首单（灯市街 1 号「灯钩」，基础 260 砖）五档实跑砖块数：
  - 普通 **65**（25.0%）/ 精良 **114**（43.85%）/ 稀有 **163**（62.69%）/ 史诗 **211**（81.15%）/ 神话 **260**（100%），相邻档差 49 / 49 / 48 / 49，基本均匀。
- 新玩家进入首单战斗：
  - 可见新手提示文案 `左右拖动挡板，接住余火球`；提示节点 `fontSize=26`、`isBold=true`、`outlineWidth=6`、`outlineColor=[38,24,16]`、文字颜色 `[255,242,170]`；`TutorialHintArrows` 节点 `activeInHierarchy=true`；原浅色底框已无。
  - 截图 `02-scene-round-tutorial-hint.png` 人工查看：无底框、金色大字带深描边清晰可读，两侧金色箭头可见，不遮挡砖阵/挡板/核心。
  - 等待约 4.6 秒后提示自动消失（`tutorialHintGoneAfterTimeout=true`）。
- 截图：`01-scene-orders-normal-first-order.png`、`02-scene-round-tutorial-hint.png`、`03-scene-round-after-hint.png`。

## 规则说明与边界

- 砖块分档仅改 `sceneBrickRatio` 与保底下限；球速、核心血量、回弹砖/火眼/夹灰配比与奖励倍率沿用上一轮设定。
- 新手提示底框取消后，提示文字位于战斗区下部（y≈-282），常驻操作提示仍在最底部 y≈-400，两者不重叠；提示 4.2 秒后自动隐藏，不拦截触摸。
- 标题第 3 项本轮仅预览，未替换游戏内资源、未重新接入 `v05.ui.title.ink`；待用户确认风格与排版后再生成正式素材并重打包含新标题的包。
- 抖音开发者工具如需看本轮第 1、2 项，需要重新导入本地 `game/build/bytedance-mini-game`。
- 未上传测试通道、未生成新预览二维码、未提审、未上线、未提交 Git。
