---
title: 2026-12-18 战斗 HUD 炉热与连击状态条验证记录（第二十轮）
status: active
owner: AI
created: 2026-12-18
updated: 2026-12-18
source: 用户要求「增加连击的数据和炉热的数据，使玩家知道什么时候进入白热、还缺多少分，并且连击数到了什么水平、什么连击等级」；本地测试、Web 实跑与抖音 Release 本地构建
tags: [validation, hud, heat, overdrive, combo]
---

# 2026-12-18 第二十轮验证记录（战斗 HUD 炉热 + 连击状态条）

## 结论

战斗主 HUD 下方新增一条与主 HUD 同宽的「炉热 + 连击」状态条，放在主 HUD 与砖阵顶边之间的空隙里，不遮挡砖阵和暂停键：

- 左半（炉热）：显示 `炉热 64%` 与 `还差 36 分进白热`，下方进度条为炉热比例；炉热 ≥80% 时文字与进度条转为高亮橙色提醒「快进白热」；进入白热后改为 `白热超载 6.8 秒` 与 `得分 ×2 · 穿透`，进度条改为白热剩余时间倒计时。
- 右半（连击）：显示 `连击 12 · ×3 档` 与 `再 3 击升 ×4 档`，下方进度条为当前档位内进度；达到倍率上限时显示 `已到上限 ×5 档`（上限被炉具/改炉卡压低时按实际上限显示，如 ×4）。
- 数据全部来自快照新增字段与纯函数：`comboCap / overdriveDurationMs / overdriveScoreMultiplier`、`getComboStatus(combo, cap)`、`getHeatStatus(heat, overdriveActive, overdriveRemainingMs, overdriveDurationMs)`。

TypeScript、架构、UI 规格、Cocos 兼容检查通过；全量 380 项测试 365 通过（12 项既有素材基线失败 + 3 项本机 Python 缺 PIL 的种子测试，与本次无关）；Web 调试包实跑 4 张截图 0 报错；抖音 Release 本地重建通过发布包与包体门禁。**未上传测试通道、未生成新预览二维码、未提审、未上线、未提交 Git。**

## 改动

- `game/assets/scripts/core/simulation.ts`
  - 新增并导出 `COMBO_TIER_THRESHOLDS = [5, 10, 15, 20]`、`COMBO_MAX_TIER = 5`、`HEAT_MAX = 100`、`HEAT_NEAR_READY_PERCENT = 80`。
  - 新增并导出 `getComboStatus(combo, cap)`：返回连击数、原始档位、受上限约束后的实际倍率、距下一档还差几击、是否已到上限、档内进度。
  - 新增并导出 `getHeatStatus(heat, overdriveActive, overdriveRemainingMs, overdriveDurationMs)`：返回显示百分比（向下取整，未进白热前最高 99%）、距白热还差多少分（向上取整）、是否临近白热、白热剩余秒数与进度条比例。
  - 快照新增 `comboCap`、`overdriveDurationMs`、`overdriveScoreMultiplier`。
- `game/assets/scripts/data/combat-hud-layout.ts`：新增 `BATTLE_STATUS_LAYOUT`（`centerY=467, width=712, height=52, bottomY=441, topY=493, paddingX=14, mainFont=19, hintFont=15, barY=-15, barHeight=8`）。
- `game/assets/scripts/data/text.ts`：新增 `sys.hud.heatNeed`、`sys.hud.overdriveBonus`、`sys.hud.combo`、`sys.hud.comboNext`、`sys.hud.comboCap`；沿用已有 `sys.hud.heat`、`sys.hud.overdrive`。
- `game/assets/scripts/presentation/GrayboxView.ts`
  - `ensureHud` 在主 HUD 下方绘制状态条底板（与主 HUD 同款木框风格 + 中间分隔线）和 4 个文本标签（索引 7–10），并创建动态进度条绘制节点 `statusBarsGraphics`。
  - `updateHud` 按快照计算炉热与连击状态，更新文字、配色与两条进度条；`makeLabel` 增加可选 `align` 参数供左右对齐。
- `tests/round20-combat-status.test.mjs`：新增 8 项用例，覆盖档位/上限/进度、炉热百分比/差值/临近白热/白热倒计时、快照字段、布局边界、文案格式与视图接线。
- `tests/ui-issue-pages.test.mjs`：原「HUD 不得出现 overdriveRemainingMs」的旧断言按新需求更新为允许炉热/连击状态，并新增 `getHeatStatus / getComboStatus / sys.hud.heatNeed / sys.hud.combo` 接线断言。

## 验证

| 检查 | 结果 |
| --- | --- |
| TypeScript `tsc --noEmit -p game/tsconfig.json` | 通过（退出码 0） |
| 架构 / UI 规格 / Cocos 兼容 | ok / PASS / ok |
| 全量自动测试 | **380 项 365 通过**；12 项既有素材基线失败 + 3 项本机 Python 缺 PIL 的种子测试 |
| 新增专项测试 | `tests/round20-combat-status.test.mjs` 8/8 通过 |
| Web 调试构建 + 实跑 | `scripts/capture-round20-hud.mjs` 4 张截图，console error 0、exception 0 |
| 抖音 Release 本地重建 | AppID `tt92ade4100cde33e202` → 分包 → 自动化接口裁剪 → 发布校验 **2310 文件、总包 18,313,533 B、主包 2,199,180 B、主 JS SHA-256 `8B6333C2B55C7EA9121B1699F3FEC91E557D9B3A9B510CEDDFB8B923481305A1`** → 包体门禁通过 |

### 实跑探针（`docs/validation/evidence/2026-12-18-round20-hud/probe.json`）

- 开局：`heat=0, combo=0, comboCap=5, overdriveDurationMs=8000, overdriveScoreMultiplier=2` → 截图 `01-battle-initial.png`。
- 击砖后：`heat=4, combo=1, bricksRemaining=259, score=100` → 截图 `02-battle-heat-combo.png` 显示「炉热 4% / 还差 96 分进白热」「连击 1 · ×1 档 / 再 4 击升 ×2 档」。
- 进入白热：`overdriveActive=true, overdriveRemainingMs=7017, combo=11` → 截图 `03-battle-overdrive.png` 显示「白热超载 6.8 秒 / 得分 ×2 · 穿透」「连击 13 · ×3 档 / 再 2 击升 ×4 档」。
- 白热持续：`overdriveRemainingMs=4650, combo=27` → 截图 `04-battle-after-overdrive.png` 显示「白热超载 4.5 秒」「连击 27 · ×5 档 / 已到上限 ×5 档」。
- 首版实跑发现 Cocos Label 左右对齐以节点内容框为基准导致文字越界，已按内容框中心重算 4 个标签的 x 坐标并复跑确认：文字与进度条左右对齐、无重叠、无截断，与主 HUD 和砖阵顶边各留约 8–10px。

## 边界

- 仅新增 HUD 数据展示，未改动炉热获取、白热时长/倍率、连击倍率与衰减等既有数值规则。
- 未上传测试通道、未生成新预览二维码、未提审、未上线、未提交 Git；抖音开发者工具需重新导入本地 `game/build/bytedance-mini-game`。
