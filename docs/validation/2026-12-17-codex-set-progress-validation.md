---
title: 2026-12-17 图鉴套装进度与解锁口径统一验证记录
status: active
owner: AI
created: 2026-12-17
updated: 2026-12-17
source: 用户截图反馈 + 源码核对 + Web 实跑取证 + 抖音 Release 本地重建
tags: [validation, codex, sets, unlock, paddle-skin]
---

# 2026-12-17 图鉴套装进度与解锁口径统一验证记录

## 问题与根因

用户反馈：图鉴「套装奖励」页显示「流金器坯 1/4」「不熄炉心 2/5」尚未达标，但下方「流金」「不熄炉心」皮肤已可选且「装备」可生效。

核对源码确认两处口径不同：

- 实际解锁（`save.ts` 的 `getUnlockedSetIds`）自 2026-12-16 起使用可达条件：上元灯器＝灯钩/灯架/灯罩托各完成一单；流金器坯＝灯市街 5 单全部 ≥55 分；不熄炉心＝五个场景各有一单 ≥90 分。套装行 `unlocked` 与皮肤按钮可用性都读这一份，所以在场景条件已满足的存档里皮肤可以装备。
- 图鉴套装行的进度与「还差」仍在 `GrayboxGame.showCodex` 里按旧的稀有度口径（四件器物达到稀有 / 五件器物达到史诗）计算，与真实解锁条件脱节，才出现“显示未达标却已解锁”的错觉。

## 改动

- `game/assets/scripts/core/save.ts`：新增并导出 `getSetProgress(codex, sceneProgress)`，输出每套的 `current / target / missingIds`；`getUnlockedSetIds` 改为由它派生，解锁判定与界面进度共用同一份规则。
- `game/assets/scripts/runtime/GrayboxGame.ts`：`showCodex` 删除旧的稀有度 `criteria` 计算，改用 `getSetProgress` 填充套装行；差件名按类型显示（上元灯器列器物名，流金器坯列订单名，不熄炉心列场景名；超过 3 项时用「灯市街 N 单未达良品」「N 个场景尚未出神品」避免长文本挤压）。同时更新 `SET_DEFS` 里两条过时的条件说明。
- 测试：`tests/content-save.test.mjs` 新增「套装行进度与解锁同源」用例（逐级推进核对 current/target/missingIds 与解锁集合）；`tests/p17-codex-layout.test.mjs` 新增源码回归，禁止 `showCodex` 再出现旧稀有度口径。
- 取证脚本：新增 `scripts/capture-codex-set-progress.mjs`。

## 验证结果

| 检查 | 结果 |
| --- | --- |
| TypeScript 严格检查 | `TSC_OK`（0 错误） |
| 全量自动测试 | 342 项 330 通过、12 项既有失败与基线一致（B01–B06、B11–B16、B17–B18、palette-freeze） |
| 定向测试 | `content-save` + `p17-codex-layout` 46/46 通过；`round4-fixes`、`round5-experience`、`round6-experience` 全部通过 |
| 架构 / UI 规格 / Cocos 兼容 | 均通过（core 9 / services 3 / data 14；23 色；迭代兼容） |
| Web 构建与实跑 | 构建 22 秒；无头 Chrome 390×844@2x 实拍 3 张，console error 0、exception 0 |
| 抖音 Release 本地重建 | 2276 文件、总包 16,639,911 B、主包 2,173,310 B（v05 11,176,840 B、p0 3,289,761 B），主 JS SHA-256 `59CF18722A105ABD6618F62931DB11799E9DC9D565DD06A663CF9757F92E869D`；发布包/包体门禁通过，包内含新文案、不含自动化接口 |
| 工作区校验 | 通过（42 目录、116 必填文件、14 个允许根目录） |

## 实跑对照（截图与探针见证据目录）

1. **已满足真实解锁条件的存档**（复现用户场景：器物稀有度只到旧的 1/4、2/5，但灯市街 5 单 ≥55 且五场景各有 ≥90）：三行均显示 `5/5` 与「条件已完成」，4 个皮肤按钮全部可用，`unlockedSetIds` 为三套齐全 —— 界面与实际解锁一致。
2. **只完成灯市街前 2 单（55 分）**：流金器坯显示 `2/5`、未解锁、`还差：灯罩托、提灯环、走马灯架`；不熄炉心显示 `0/5`、未解锁、`还差：5 个场景尚未出神品`；流金与不熄炉心按钮灰显禁用。
3. **灯市街 5 单全部 ≥55 但还没有神品**：流金器坯 `5/5` 解锁且按钮可用；不熄炉心仍 `0/5` 未解锁、按钮禁用。

## 边界

- **未上传测试通道、未生成新预览二维码、未提审、未上线、未提交 Git**；抖音开发者工具需重新导入 `game/build/bytedance-mini-game`。
- 本次只统一“显示规则 = 真实解锁规则”。若后续希望改为按器物稀有度（四件稀有 / 五件史诗）解锁，需要重定规则并同步调整 `getSetProgress` 与历史存档的 `unlockedSetIds`。
- 证据：`docs/validation/evidence/2026-12-17-codex-set-progress/README.md`。
