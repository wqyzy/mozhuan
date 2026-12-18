---
title: 战斗关卡、胜利规则与 HUD 重做验证
status: active
owner: AI
created: 2026-12-15
updated: 2026-12-15
source: 本机 Cocos 3.8.8 Web 构建、自动测试与 Chrome 无头实跑
tags: [validation, combat, bricks, victory, hud, evidence]
---

# 战斗关卡、胜利规则与 HUD 重做验证

## 结论

**已落地并通过本轮自动与 Web 实跑验证。** 25 关各有独立砖阵，密度、夹灰砖比例和核心击打目标随进度增加；胜利改为“清空全部可破坏砖块”或“击核达到约减半后的目标次数”任一达成；顶部信息栏重新设计为 712×96 紧凑状态条，突出余时、余命与两条胜利进度，和砖阵保持 71 逻辑像素间距。

本轮未构建抖音原生 Release、未生成真机二维码，需用户看实际画面并做最终真机复验。

## 改动清单

- 规则与数据：`game/assets/scripts/core/brick-layouts.ts`（新）、`core/model.ts`、`core/content.ts`、`core/simulation.ts`、`data/scenes.ts`、`data/text.ts`。
- 界面：`game/assets/scripts/data/combat-hud-layout.ts`（新）、`presentation/GrayboxView.ts`。
- 测试：`tests/combat-rework.test.mjs`（新）；同步更新 `tests/simulation.test.mjs`、`tests/scene-orders.test.mjs`、`tests/p07-order-intro-layout.test.mjs`、`tests/ui-issue-pages.test.mjs`。
- 取证：`scripts/capture-combat-rework.mjs`、`docs/validation/evidence/2026-12-15-combat-rework/`。
- 设计：`docs/design/2026-12-15-combat-layout-victory-hud.md`。

## 自动检查

| 检查 | 结果 | 证据 |
|---|---|---|
| TypeScript 严格类型检查 | 通过（0 错误） | [typecheck.log](evidence/2026-12-15-combat-rework/logs/typecheck.log) |
| 架构检查 | 通过；core 9 / services 3 / data 14 | [architecture.log](evidence/2026-12-15-combat-rework/logs/architecture.log) |
| Cocos 兼容检查 | 通过 | [cocos-compat.log](evidence/2026-12-15-combat-rework/logs/cocos-compat.log) |
| UI 规格/色板检查 | 通过（v3 23 色，无表外色） | [ui-spec.log](evidence/2026-12-15-combat-rework/logs/ui-spec.log) |
| 本次聚焦测试 | **87/87 通过** | [focused-tests.log](evidence/2026-12-15-combat-rework/logs/focused-tests.log) |
| 25 关自动策略可通性 | **25/25 clear**，用时 39.9–137.3 秒，均无失命（自动挡板、自动选首张改炉卡） | [campaign-autoplay.log](evidence/2026-12-15-combat-rework/logs/campaign-autoplay.log) |
| 全量测试 | 280/293 通过；13 项失败均属本轮未修改的既有资产/旧断言问题（详见下） | [all-tests.log](evidence/2026-12-15-combat-rework/logs/all-tests.log) |

新增 `combat-rework.test.mjs` 的 7 项断言覆盖：25 个阵型 ID 与 25 个占位签名均唯一、砖数逐关不减、夹灰/火眼率上升及核心目标 10–21；击核获胜保留砖块；清空全部破坏砖块时核心未触碰也可获胜；Boss 12 护盾计入清砖目标；快照暴露余时/余命/目标；UI 状态条与提示不进入砖阵。

### 全量测试中的既有失败

全量 293 项中 13 项失败，均不在本轮改动的规则、HUD 或测试范围内：B01/B02/B03/B06/B11–B18 的素材清单/PNG 元数据检查（依赖此前按用户确认清理过的 `_temp` 或源素材），`palette-freeze.test.mjs` 的既有失败，以及 `display-sizes.test.mjs` 的 P16 旧 UI 断言。本次未修改这些页面或素材，也未以“顺手修复”为由改动它们；聚焦 87 项全部通过。

## 构建与实际画面

- **Web 调试构建**：Cocos Creator 3.8.8，`platform=web-mobile;debug=true`；日志 `build Task (web-mobile) Finished in (19 s)`，退出码 36（项目既有提示）。`index.html` 更新于 2026-12-15 09:20:15；主脚本 SHA-256 `2C07C5D93B96D92F3EB7971BA10ED12931D07983AB79005DB8E4E133ACABEFF8`。
- **实跑**：Chrome 158 headless、390×844 CSS、DPR 2、CDP 9333、静态服务 8766；9 张截图（首关、第 6 关、第 10 关 Boss、第 17 关、第 25 关、危急时间/最后一条命、普通与 Boss 订单规则、击核获胜结算）。
- **结果**：`consoleErrors = 0`、`exceptions = 0`；5 张常规战斗截图 `stripGap = 71`（状态条底边 502，砖阵顶边 431），提示文字 y=-172 位于砖阵之下；危急截图显示 00:23、余命 `● ○ ○`，时间与性命文字均为 `#c46b4e`；自动对局以 10/10 次击核、剩 20 块砖在 123.5 秒过关并进入胜利结算。
- 截图、探针字段和逐张观察见 [运行证据说明](evidence/2026-12-15-combat-rework/README.md) 与 [evidence.json](evidence/2026-12-15-combat-rework/evidence.json)。

## 逐项验收

| 验收点 | 判定 | 依据 |
|---|---|---|
| 25 关阵型每关不同 | PASS | 新测试断言 patternId 与砖位签名均为 25 个唯一值；实际截图可见首关双灯、第 6 关沙漏、第 10 关双塔、第 17 关城门、第 25 关终局炉阵。 |
| 随进度难度上升 | PASS | 砖数 260→360、核心目标 10→21、回弹砖 18→34、夹灰/火眼率随索引递增；新测试对末 5 关与首 5 关夹灰占比做比较。 |
| 清空全部砖块可胜 | PASS | 新测试：全部可破坏砖块摧毁后 `GradeSettlement/clear`，`coreHits=0`、`coreDefeated` 快照为 false、结算契约为 clear；未触碰核心。 |
| 击核达标可胜且目标约减半 | PASS | 稀有度目标 10/13/15/18/21；场景目标 10–21；实跑第 1 关 10/10 击核、剩 20 砖即获胜结算。 |
| 顶部信息栏不遮挡砖块 | PASS | 实跑探针：状态条底边 502、砖顶 431，间隔 71；提示无底板且位于砖阵下方；9 张截图人工查看无叠压。 |
| 余时/余命显著 | PASS | 余时 40 号、余命 24 号点阵；≤30 秒与最后一条命转朱砂红，实跑危急截图确认。 |
| 次要信息弱化 | PASS | HUD 源码与测试断言不再读取 score/combo/elapsed/overdrive；订单名和分数退出顶部；操作提示改为砖阵下方 16 号纯文字。 |
| 订单规则说明同步 | PASS | 普通/Boss 订单说明实跑截图：目标句分别显示“清空全部砖块，或击核 10 次”“破尽 12 护盾，清空砖块或击核 14 次”，三行规则完整无裁切。 |

## 已知边界与后续

- 用户要求列出两条胜利条件，本轮将其实现为两条可独立达成的过关路线，并在 HUD 与订单说明中写明“任一达成”；如果产品意图是“两项必须同时完成”，需调整 `checkClear()` 与相关文案后复核。
- 第 24、25 关密度仍较高，布局辨识度比前中段更依赖中央留空与洞口；若真机小屏辨识不足，可在后续把后段密度上限再下调 20–30 块，而不改本关母题 ID。
- 真机触摸、长时性能、抖音 IDE 编译、Release 包体、预览与最终提交门禁本轮未执行；此前 Web 独有修复不能替代真机验收。
- 用户最终视觉确认尚未给出；当前结论为“自动测试 + Web 截图通过，待确认”。
