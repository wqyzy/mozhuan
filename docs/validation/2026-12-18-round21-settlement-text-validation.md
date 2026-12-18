---
title: 2026-12-18 结算页得分分项合并与字号放大验证记录（第二十一轮）
status: active
owner: AI
created: 2026-12-18
updated: 2026-12-18
source: 用户截图反馈「上面那个框里头的几个指标，文字少的可以合并到一行去，然后把整体字号加大，太小了；下面的框里的文字也把字号加大到大字号」；本地测试、Web 实跑与抖音 Release 本地构建
tags: [validation, settlement, typography, layout]
---

# 2026-12-18 第二十一轮验证记录（结算页分项合并与字号放大）

## 结论

按用户截图反馈调整场景订单结算页（P16）：

- 上方得分框：完成度、余火、火眼砖、用时四个短指标合并为一行（`完成度 20/20 · 余火 25/25 · 火眼砖 5/5 · 用时 25/25`）；带「最高…连击，封顶…」说明的连击单独一行；两行字号由 18 放大到 24，底部「火眼砖＝…」提示行由 16 放大到 20。
- 下方顾客评语框：评语字号由 18 放大到 30（大字号），评语区右移加宽到 420×100，最多 20 字评语可自然换两行，不与头像和边框相碰。

TypeScript、架构、UI 规格、Cocos 兼容检查通过；全量 383 项测试 368 通过（12 项既有素材基线失败 + 3 项本机 Python 缺 PIL 的种子测试，与本次无关）；Web 调试包实跑 3 张截图 0 报错；抖音 Release 本地重建通过发布包与包体门禁。**未上传测试通道、未生成新预览二维码、未提审、未上线、未提交 Git。**

## 改动

- `game/assets/scripts/presentation/GrayboxView.ts`
  - `P16_SETTLEMENT_LAYOUT` 新增 `breakdownRow1Y=12 / breakdownRow2Y=-30 / breakdownHintY=-82 / breakdownFont=24 / breakdownHintFont=20 / breakdownWidth=548 / breakdownHintWidth=540`；顾客评语改为 `customerTextX=60 / customerTextFont=30 / customerTextWidth=420 / customerTextHeight=100`。
  - `showSettlement` 场景分支：`breakdown.forEach((item, index) => …)` 将 `combo` 项保留完整说明作为连击行，其余短指标用 `" · "` 合并为一行；两行居中显示、不再逐行左对齐；提示行与顾客评语改用布局常量字号。
- `tests/round21-settlement-text.test.mjs`：新增 3 项用例，覆盖短指标合并、字号下限（分项 ≥24、提示 ≥20、评语 ≥28）、两行与提示行在框内的垂直位置、评语区避开头像且保留边距。

## 验证

| 检查 | 结果 |
| --- | --- |
| TypeScript `tsc --noEmit -p game/tsconfig.json` | 通过（退出码 0） |
| 架构 / UI 规格 / Cocos 兼容 | ok / PASS / ok |
| 全量自动测试 | **383 项 368 通过**；12 项既有素材基线失败 + 3 项本机 Python 缺 PIL 的种子测试 |
| 新增专项测试 | `tests/round21-settlement-text.test.mjs` 3/3 通过；结算相关 57 项全部通过 |
| Web 调试构建 + 实跑 | `scripts/capture-round21-settlement-text.mjs` 3 张截图，console error 0、exception 0 |
| 抖音 Release 本地重建 | AppID `tt92ade4100cde33e202` → 分包 → 自动化接口裁剪 → 发布校验 **2310 文件、总包 18,313,933 B、主包 2,199,580 B、主 JS SHA-256 `AE5F15C2A0B11075869CA90E6F6A14340B833C907185ED0347622A591B1FCFD1`** → 包体门禁通过 |

### 实跑探针（`docs/validation/evidence/2026-12-18-round21-settlement-text/probe.json`）

- 通关 · 犁铧（最长 20 字评语）：分项合并行 24 号、连击行 24 号、提示行 20 号、评语 30 号换两行 → 截图 `01-settlement-clear-plowshare.png`。
- 通关 · 耙齿（用户截图同款评语）：分项 `完成度 20/20 · 余火 17/25 · 火眼砖 5/5 · 用时 25/25`，评语 `耙齿走过，田面变得平整松软。` 30 号单行 → 截图 `02-settlement-clear-rake.png`。
- 失败 · 耙齿：分项 `完成度 0/20 · 余火 9/25 · 火眼砖 0/5 · 用时 0/25`、`连击 0/25（最高 10 连击，封顶 200）`，评语 `这一炉没成，随时可以再来。` 30 号单行 → 截图 `03-settlement-fail-rake.png`。
- 截图人工检查：合并行完整单行显示未缩字；两行分项与提示行在得分框内上下留白均衡；顾客评语与头像、边框间距充足。

## 边界

- 仅调整场景订单结算页（P16）的文字排版与字号；非场景订单的旧结算分支、计分公式、奖励与按钮位置未改。
- 未上传测试通道、未生成新预览二维码、未提审、未上线、未提交 Git；抖音开发者工具需重新导入本地 `game/build/bytedance-mini-game`。
