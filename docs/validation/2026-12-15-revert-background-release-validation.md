---
title: 纯色战斗背景回退与抖音 Release 打包验证
status: active
owner: AI
created: 2026-12-15
updated: 2026-12-15
source: 用户要求换回纯色背景并完成本次打包；Cocos Creator 3.8.8 Web/抖音 Release 构建与自动门禁
tags: [validation, release, bytedance, package, background, revert]
---

# 纯色战斗背景回退与抖音 Release 打包验证

## 结论

**已换回旧深墨青纯色网格战斗背景，并完成抖音小游戏 Release 打包。** 上一轮的 25 关砖阵、双路线胜利规则、712×96 战斗状态栏全部保留；背景生图素材不再被战斗使用，Release 包中也不含该夜间背景。成品归档在 `builds/v0.1.0-rc.29-combat-rework/`，压缩包为 `builds/v0.1.0-rc.29-combat-rework.zip`。

## 回退内容

- `GrayboxView.ts`：`currentBackgroundId` 改回 `v05.bg.battle`；`drawBackground()` 恢复为深墨青纯色 + 细网格代码绘制分支，移除 `forgeNight` 分支。
- `asset-manifest.ts`：移除 `v05.bg.battle.forgeNight` 路径注册。
- `tests/combat-background.test.mjs`：改为锁定纯色网格回退与无新背景注册的回归测试（2/2）。
- 生图素材未被删除：原始/处理后副本仍在 `assets-source/furnace-fire/assets/combat-bg-20261215/`，游戏目录中也有未引用副本；但运行时未引用且 Release 包不含它，属于清理候选，等待用户决定是否删除。

## 保留的上一轮改动

- 25 关逐关不同的砖阵、密度 260→360、夹灰/火眼率递增、核心目标 10–21。
- 胜利规则：清空全部可破坏砖块（含 Boss 护盾）或击核达到目标，任一达成即过关。
- 顶部 712×96 状态条：余时、余命、任一达成即胜、清砖/击核进度；危急时间与最后一条命转朱砂红；提示在砖阵下方。

## 自动检查

| 检查 | 结果 | 证据 |
|---|---|---|
| TypeScript 严格检查 | 通过（空错误输出） | [typecheck.log](evidence/2026-12-15-revert-background-package/logs/typecheck.log) |
| 架构 / Cocos 兼容 / UI 规格 | 均通过 | [architecture.log](evidence/2026-12-15-revert-background-package/logs/architecture.log)、[cocos-compat.log](evidence/2026-12-15-revert-background-package/logs/cocos-compat.log)、[ui-spec.log](evidence/2026-12-15-revert-background-package/logs/ui-spec.log) |
| 背景回退与战斗聚焦测试 | **25/25 通过** | [focused-tests.log](evidence/2026-12-15-revert-background-package/logs/focused-tests.log) |
| 全量测试 | **282/295 通过**；13 项为改前已有的素材 fixture / 旧断言失败，与本次回退无关 | [all-tests.log](evidence/2026-12-15-revert-background-package/logs/all-tests.log) |
| 工作区 validator | 通过 | [workspace.log](evidence/2026-12-15-revert-background-package/logs/workspace.log) |

## Web 实跑回归

- Cocos Web Debug 重建：`build Task (web-mobile) Finished in (21 s)`，退出码 36（既有提示）；产物更新于 2026-12-15 10:13:13（本机）。
- Chrome 158 headless、390×844 CSS、DPR 2；9 张实际截图，`consoleErrors=0`、`exceptions=0`。
- 逐张检查：[第 1 关](evidence/2026-12-15-revert-background-package/pages/p10-level01-double-lantern.png) 等 5 张战斗截图已恢复暗色纯网格；HUD 与砖阵间距仍为 71 逻辑像素；Boss 护盾、危急红字、订单规则、10/10 击核获胜结算（剩 20 砖）均正常。
- [新旧背景对照图（历史）](evidence/2026-12-15-combat-background/before-after.png)仍保留用于追溯；当前版本以空背景回退后的实跑截图为准。

## 抖音 Release 构建与包体

| 步骤 | 结果 | 证据 |
|---|---|---|
| Cocos 抖音 Release 构建 | `build Task (bytedance-mini-game) Finished in (38 s)`；退出码 36（既有提示）；`game.js` 更新于 10:16:45 | [bytedance-build.stdout.log](evidence/2026-12-15-revert-background-package/logs/bytedance-build.stdout.log) |
| 正式 AppID | 写入 `tt92ade4100cde33e202` | [release-prepare.log](evidence/2026-12-15-revert-background-package/logs/release-prepare.log) |
| 分包配置 | `assets/v05/`、`assets/p0/` 及分包 game.js 入口 | [release-configure.log](evidence/2026-12-15-revert-background-package/logs/release-configure.log) |
| 自动化接口裁剪 | 成功，无自动化标记 | [release-strip.log](evidence/2026-12-15-revert-background-package/logs/release-strip.log) |
| Release 校验 | 通过：2232 文件、20,612,047 字节、主 JS 语法通过、AppID 正确、无自动化标记 | [release-validate.log](evidence/2026-12-15-revert-background-package/logs/release-validate.log) |
| 包体门禁 | 主包 **2,116,779 B**（限 4,194,304）；总包 **20,612,047 B**（限 20,971,520，余量 359,473 B） | [package-size.log](evidence/2026-12-15-revert-background-package/logs/package-size.log) |
| 包内背景核对 | `mainHasForgeNight=false`、`mainHasOldBattleId=true`、`forgeAssetFilesInRelease=0` | [release-content-check.log](evidence/2026-12-15-revert-background-package/logs/release-content-check.log) |

主 JS SHA-256：`40769ADBEABEFC4319A80916534DBFABA655E26269FB4E5E40BF1177C9AA0FAE`。

## 归档与压缩包

- 归档目录：`builds/v0.1.0-rc.29-combat-rework/`，2232 个游戏文件 + `manifest.json` + `SHA256SUMS.json`。
- 压缩包：`builds/v0.1.0-rc.29-combat-rework.zip`，17,182,129 字节，SHA-256 `FA8EE3367EAC0D2174C10B5ED518B718EEDAB91875D2494774083CFBC5682332`；压缩包内根目录直接有 `game.js`、`game.json`、`project.config.json`，且不含夜间背景图。
- 校验清单包含 2233 个条目（2232 个包文件 + manifest.json）；[SHA256SUMS.json](<../../builds/v0.1.0-rc.29-combat-rework/SHA256SUMS.json>)。
- 归档清单见 [manifest.json](<../../builds/v0.1.0-rc.29-combat-rework/manifest.json>)。

## 边界与未解决问题

- 抖音 IDE 命令行在本机不可用，本轮**没有**新的抖音原生预览二维码或 IDE 编译/真机记录；仅完成可导入的 Release 产物、语法、AppID、自动化裁剪、分包与包体校验。
- 真机触摸、显示清晰度、音频/生命周期、30 分钟稳定性与 5 人盲测仍待执行。
- 全量测试 13 项失败仍为原有 B01–B18 素材 fixture、`palette-freeze` 旧失败与 P16 旧 UI 断言；与本次背景回退和打包无关。
- 未采用的炉城夜景背景仍是清理候选；按项目规则未删除，若确认不再需要可从游戏目录与素材源一并清理。

## 证据入口

- [运行与打包证据说明](evidence/2026-12-15-revert-background-package/README.md)
- [打包证据 JSON](evidence/2026-12-15-revert-background-package/evidence.json)
- [上一轮背景生图设计（已回退留档）](../design/2026-12-15-forge-night-battle-background.md)
- [战斗关卡与 HUD 重做验证](2026-12-15-combat-rework-validation.md)
