# 2026-12-18 第十八轮实跑证据（砖块数量修正与神话熔岩挡板）

- 取证脚本：`scripts/capture-round18-paddle.mjs`
- 原始记录：`probe.json`（console error 0、exception 0）
- 环境：Web 调试包 `game/build/web-mobile`，390×844 @2x，无头 Chrome CDP

## 截图

| 文件 | 内容 |
| --- | --- |
| `01-normal-default-paddle.png` | 普通品级首单：默认木铜挡板，HUD 清砖 260/260 |
| `02-inventory-mythic-paddle.png` | 宝箱装备页：装备「炉心挡板」后顶部显示「挡板 · 炉心挡板 / 外观 · 不熄炉心」 |
| `03-mythic-lava-paddle-battle.png` | 神话品级首单：熔岩风神话挡板局内实跑（黑曜杆身 + 四层烈焰 + 火光徽章） |
| `04-mythic-lava-paddle-moving.png` | 移动中的熔岩挡板（残焰与火星） |

## 关键记录

- `orderBrickAudit`：普通 `bricksRemaining=260, bumpers=5`；神话 `bricksRemaining=260, bumpers=18`（可击碎砖块不变，只有无法打碎的铁块递减）。
- `afterEquipMythicPaddle`：`paddleLook="undying-heart"`, `selectedSkin="default"`, `paddleItemId="paddle-heart"`。
- `mythicPaddleBattleState`：`paddleLook="undying-heart"`, `paddleItemId="paddle-heart"`, `bricksRemaining=260`, `bumpers=18`。
- 外观素材预览：`_temp/paddle-rework/mythic-lava-paddle-preview.png`（A03 frame 02 放大图与 128/64/32 图标）。
