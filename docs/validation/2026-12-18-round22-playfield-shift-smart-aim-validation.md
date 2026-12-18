---
title: 2026-12-18 砖阵整体下移与最后 5 块砖微量智能偏转验证记录（第二十二轮）
status: active
owner: AI
created: 2026-12-18
updated: 2026-12-18
source: 用户要求「增加新指标栏后砖被挡住，砖球和挡板整体下移且相对间距不变」「剩最后 5 块砖时加入微量智能偏转，尽量不要让玩家感觉到」；本地测试、Web 实跑与抖音 Release 本地构建
tags: [validation, layout, playfield, smart-aim]
---

# 2026-12-18 第二十二轮验证记录（砖阵下移 + 微量智能偏转）

## 结论

1. **整体下移 30px**：顶部新增炉热/连击指标栏（底边 441）后，砖阵、核心、球、挡板、操作提示、新手指引与战斗飘字统一向下平移 30px，彼此相对间距完全不变。砖阵顶边 431→401，与指标栏底边空隙由 10px 增至 40px；砖阵底边 -119→-149，挡板 -490→-520，核心 120→90，球出生点随挡板自动下移。
2. **最后 5 块砖微量智能偏转**：当场上可破坏砖数量为 1~5 块时，每次球被挡板接回后，出球方向朝「与当前出球方向夹角最小」的那块剩余砖轻推一小步：每次最多 3°、按偏差的 50% 收敛、不改变球速、不加任何提示或特效；多于 5 块或没有目标砖时完全不生效，原有反弹物理不变。

TypeScript、架构、UI 规格、Cocos 兼容检查通过；新增专项 7/7，全量 390 项测试 375 通过（12 项既有素材基线失败 + 3 项本机 Python 缺 PIL 的种子测试，与本次无关）；Web 调试包实跑 4 张截图 0 报错；抖音 Release 本地重建通过发布包与包体门禁。**未上传测试通道、未生成新预览二维码、未提审、未上线、未提交 Git。**

## 改动

- `game/assets/scripts/core/simulation.ts`
  - 新增 `PLAYFIELD_DROP_Y = 30`；`WORLD_BOTTOM / WORLD_TOP / PADDLE_Y` 与 `V05_GRID_LAYOUT` 的 `startY / topY / bottomY / coreY` 全部按 30px 下移（`bottomScreenRatio` 更新为 0.616）；`buildV05Bricks` 核心改用 `V05_GRID_LAYOUT.coreY`。
  - 新增 `SMART_AIM_BRICK_THRESHOLD = 5`、`SMART_AIM_MAX_STEP_RAD = 3°`、`SMART_AIM_GAIN = 0.5`；新增 `remainingTargetBricks()` 与 `applySmartAim(ball)`，在 `collidePaddle` 计算出出球速度后调用。
- `game/assets/scripts/data/combat-hud-layout.ts`：`hintY` -400→-430（随挡板下移 30px）。
- `game/assets/scripts/presentation/GrayboxView.ts`：`TUTORIAL_HINT_Y` -282→-312；Boss 背景/核心/护盾贴图 y 改用 `V05_GRID_LAYOUT.coreY`；战斗飘字 y -455→-485、-330→-360。
- `tests/simulation.test.mjs`：v0.5 几何断言更新为下移后的底部比例上限 0.62 与核心 y=90。
- `tests/round22-playfield-shift-smart-aim.test.mjs`：新增 7 项用例，覆盖 30px 整体下移与相对间距不变、6 块砖不触发、5 块砖单次≤3°且收敛、目标选择最近夹角、陡直出球仍保持微量、挡板碰撞集成、旧订单兼容。

## 验证

| 检查 | 结果 |
| --- | --- |
| TypeScript `tsc --noEmit -p game/tsconfig.json` | 通过（退出码 0） |
| 架构 / UI 规格 / Cocos 兼容 | ok / PASS / ok |
| 全量自动测试 | **390 项 375 通过**；12 项既有素材基线失败 + 3 项本机 Python 缺 PIL 的种子测试 |
| 新增专项测试 | `tests/round22-playfield-shift-smart-aim.test.mjs` 7/7 通过 |
| Web 调试构建 + 实跑 | `scripts/capture-round22-playfield.mjs` 4 张截图，console error 0、exception 0 |
| 抖音 Release 本地重建 | AppID `tt92ade4100cde33e202` → 分包 → 自动化接口裁剪 → 发布校验 **2310 文件、总包 18,314,765 B、主包 2,200,412 B、主 JS SHA-256 `DA3F7CD6E41A5D7BA7EEC8F0B07C3A568738949AD16454D808174D31DCF870B3`** → 包体门禁通过 |

### 实跑探针（`docs/validation/evidence/2026-12-18-round22-playfield/probe.json`）

- 开局：`paddleY=-520, coreY=90, highestBrickTop=401, bricksRemaining=260` → 截图 `01-battle-initial.png`。
- 实战 4 秒：`heat=10, combo=1, bricksRemaining=259` → 截图 `02-battle-progress.png`。
- 只剩 5 块：`bricksRemaining=5, balls=2` → 截图 `03-battle-last5-before.png`；自动打 20 秒后 `bricksRemaining=1, heat=80, combo=3`，仍为 Playing、0 报错 → 截图 `04-battle-last5-after20s.png`。

## 边界

- 只改了砖阵/核心/球/挡板及其随动提示的整体位置与最后 5 块砖的挡板出球微偏转；砖块血量、球速、得分、白热、连击倍率、关卡布局逻辑未改。
- 未上传测试通道、未生成新预览二维码、未提审、未上线、未提交 Git；抖音开发者工具需重新导入或点击「编译」本地 `game/build/bytedance-mini-game`。
