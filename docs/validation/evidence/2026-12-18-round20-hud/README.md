# 2026-12-18 第二十轮实跑证据（战斗 HUD：炉热 + 连击状态条）

- 取证脚本：`scripts/capture-round20-hud.mjs`
- 原始记录：`probe.json`（console error 0、exception 0）
- 环境：Web 调试包 `game/build/web-mobile`，390×844 @2x，无头 Chrome CDP

## 截图

| 文件 | 内容 |
| --- | --- |
| `01-battle-initial.png` | 开局：`炉热 0% / 还差 100 分进白热`，`连击 0 · ×1 档 / 再 5 击升 ×2 档`，两条进度条为空 |
| `02-battle-heat-combo.png` | 实战击砖后：`炉热 4% / 还差 96 分进白热`，`连击 1 · ×1 档 / 再 4 击升 ×2 档` |
| `03-battle-overdrive.png` | 进入白热：`白热超载 6.8 秒 / 得分 ×2 · 穿透`（倒计时进度条递减），`连击 13 · ×3 档 / 再 2 击升 ×4 档` |
| `04-battle-after-overdrive.png` | 白热持续中：`白热超载 4.5 秒`，`连击 27 · ×5 档 / 已到上限 ×5 档`（连击条满格） |

## 关键记录

- `initial`：`heat=0, combo=0, comboCap=5, overdriveDurationMs=8000, overdriveScoreMultiplier=2`。
- `progress-3`：`heat=4, combo=1, bricksRemaining=259, score=100`。
- `overdrive`：`overdriveActive=true, overdriveRemainingMs=7017, combo=11, comboCap=5`。
- `after-overdrive-2s`：`overdriveActive=true, overdriveRemainingMs=4650, combo=27, bricksRemaining=229`。
- 截图人工检查：状态条位于主 HUD 下方、砖阵顶边上方，左右两栏文字与进度条对齐、无重叠、无截断，距离砖阵与主 HUD 各留约 8–10px。
