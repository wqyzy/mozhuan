# 2026-12-18 第二十二轮实跑证据（砖阵/球/挡板整体下移 + 最后 5 块砖微量智能偏转）

- 取证脚本：`scripts/capture-round22-playfield.mjs`
- 原始记录：`probe.json`（console error 0、exception 0）
- 环境：Web 调试包 `game/build/web-mobile`，390×844 @2x，无头 Chrome CDP

## 截图

| 文件 | 内容 |
| --- | --- |
| `01-battle-initial.png` | 开局：顶部主 HUD → 炉热/连击指标栏 → 40px 空隙 → 砖阵顶边，砖块不再被指标栏遮挡；挡板、操作提示同步下移 |
| `02-battle-progress.png` | 实战 4 秒后：炉热 10%、连击 1，砖阵/挡板/球位置稳定 |
| `03-battle-last5-before.png` | 人为压到只剩 5 块可破坏砖时的画面 |
| `04-battle-last5-after20s.png` | 微量智能偏转生效自动打 20 秒后：剩余砖块 5 → 1，炉热 80%、连击 3，无报错 |

## 关键记录

- `initial`：`paddleY=-520, coreY=90, highestBrickTop=401, bricksRemaining=260`。
- `after4s`：`state=Playing, heat=10, combo=1, bricksRemaining=259, balls=1`。
- `last5-before`：`bricksRemaining=5, heat=10, combo=1, balls=2`。
- `last5-after20s`：`bricksRemaining=1, heat=80, combo=3, balls=2, state=Playing`。
- 截图人工检查：指标栏与砖阵顶边之间空隙明显（40px），砖块、核心、挡板、操作提示整体下移 30px 后相对位置与改前一致，挡板距屏幕底部仍有余量，无重叠/截断。
