# 2026-12-18 宝箱保底与重玩碎片实跑证据

- 取证脚本：`scripts/capture-round15-gacha.mjs`
- 原始记录：`probe.json`（console error 0、exception 0）
- 环境：Web 调试包 `game/build/web-mobile`，390×844 @2x，无头 Chrome CDP

## 截图

| 文件 | 内容 |
| --- | --- |
| `01-inventory-odds-and-pity.png` | 宝箱页：说明改为「神话概率：青铜1% · 白银3% · 黄金8% / 5 箱保底史诗 · 15 箱必出未拥有神话 · 重复转碎片」 |
| `02-replay-epic-settlement-fragments.png` | 重玩史诗订单拿到 100 分的结算页：明细框下方显示「重玩高分奖励 · 碎片 +2」 |

## 关键记录

- 宝箱页文本：`神话概率：青铜1% · 白银3% · 黄金8%` + `5 箱保底史诗 · 15 箱必出未拥有神话 · 重复转碎片`。
- 重玩史诗订单：`fragmentsAfter = 7`（结算前 5，+2）；`rewardLines = ["重玩高分奖励 · 碎片 +2"]`。
