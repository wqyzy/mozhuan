---
title: 2026-12-18 宝箱保底与重玩碎片验证记录
status: active
owner: AI
created: 2026-12-18
updated: 2026-12-18
source: 用户确认「心愿保底 + 重玩高分碎片」方案；本地测试、Web 实跑与抖音 Release 本地构建
tags: [validation, chest, fragments, gacha, replay]
---

# 2026-12-18 宝箱保底与重玩碎片验证记录

## 结论

按用户拍板方案落地：① 抽到史诗/神话时优先给未拥有的皮肤；② 第 15 箱保底神话改为必出未拥有神话，两件神话都齐后才重复并转碎片；③ 重玩高分订单（重新通关已完成的史诗/神话订单且得分 ≥90）额外给少量碎片：史诗 +2、神话 +4。类型检查、架构、UI 规格、Cocos 兼容、工作区通过；全量 367 项测试 355 通过（12 项既有失败与基线一致）；Web 实跑 2 张截图 0 报错；抖音 Release 本地重建通过发布包/包体门禁。**未上传测试通道、未生成新预览二维码、未提审、未上线、未提交 Git。**

## 改动

- `game/assets/scripts/core/save.ts` `claimSceneChest`：
  - 抽到史诗或神话时，先在该品级池里筛出背包中未拥有的道具，再按 `itemRoll` 从中抽取；该品级全部拥有后才在整池重复抽取并转碎片。
  - 第 15 箱保底（`sinceMythic >= 14`）仍强制神话，但因为走上述优先未拥有逻辑，只要两件神话还有缺的就必出未拥有的那件；两件齐了才重复转 30 碎片 + 每箱 3 碎片。
- `game/assets/scripts/core/save.ts` `completeSceneOrder`：新增 `wasCompleted` 判断；重玩已通关订单时按 `replayFragmentReward(rarity, score)` 增加碎片。
- `game/assets/scripts/data/chests.ts`：新增 `REPLAY_FRAGMENT_MIN_SCORE = 90`、`REPLAY_FRAGMENT_BY_RARITY = { epic: 2, mythic: 4 }`、`replayFragmentReward()`。
- `game/assets/scripts/presentation/GrayboxView.ts`：
  - 结算页 `GrayboxSettlementDetails` 增加 `replayFragments`，有奖励时在明细框下方显示「重玩高分奖励 · 碎片 +N」。
  - 宝箱页说明改为「神话概率：青铜1% · 白银3% · 黄金8% / 5 箱保底史诗 · 15 箱必出未拥有神话 · 重复转碎片」。
- `game/assets/scripts/runtime/GrayboxGame.ts` `settleRound`：用结算前后 `fragments` 差值得到 `replayFragments` 并传给结算页。
- 测试：`tests/scene-orders.test.mjs` 更新重复转化断言并新增「15 箱必出未拥有神话」「重玩史诗/神话高分碎片」测试；`tests/p06-scene-inventory-layout.test.mjs` 更新文案断言。

## 验证

| 检查 | 结果 |
| --- | --- |
| TypeScript `tsc --noEmit` | `TSC_OK` |
| 架构 / UI 规格 / Cocos 兼容 | ok / PASS / ok |
| 全量自动测试 | 367 项 355 通过；12 项既有失败（B01–B06、B11–B16、B17–B18、palette-freeze）与基线一致 |
| Web 调试构建 | `Finished in (13 s)`；`scripts/capture-round15-gacha.mjs` 2 张截图，console error 0、exception 0 |
| 抖音 Release 本地重建 | `Finished in (14 s)` → AppID `tt92ade4100cde33e202` → v05/p0 分包 → 自动化接口已裁剪 → 发布校验 **2308 文件、总包 17,064,491 B、主包 2,191,259 B（v05 11,583,471 B、p0 3,289,761 B）、主 JS SHA-256 `298E1367F253AE664FC58E43958A117B24E4458F8B011CC2D88BFD8A9FCC6A74`** → 包体门禁通过 |

### 实跑探针摘要（`docs/validation/evidence/2026-12-18-round15-gacha/probe.json`）

- 宝箱页文案：`神话概率：青铜1% · 白银3% · 黄金8%\n5 箱保底史诗 · 15 箱必出未拥有神话 · 重复转碎片`。
- 重玩史诗订单（100 分）：结算前碎片 5 → 结算后 **7**（+2），结算页显示 `重玩高分奖励 · 碎片 +2`。
- 截图：`01-inventory-odds-and-pity.png`、`02-replay-epic-settlement-fragments.png`。

## 规则说明与边界

- 「高分」门槛为单局得分 ≥90；只有已通关订单的重玩（`wasCompleted`）才发碎片，首次通关不发。
- 重玩碎片按订单当前品级计算：只有史诗/神话给（史诗 2、神话 4），普通/精良/稀有给 0；失败不给。
- 保底计数仍沿用原逻辑：每 5 箱保底史诗或更好、第 15 箱保底神话；由于现在史诗/神话优先给未拥有，实际第 15 箱在还有未拥有神话时必定补齐。
- 未上传测试通道、未生成新预览二维码、未提审、未上线、未提交 Git；真机体验（碎片提示可读性、重玩收益手感）待用户复验。
