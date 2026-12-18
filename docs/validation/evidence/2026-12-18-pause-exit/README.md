# 2026-12-18 暂停页新增退出游戏按钮实跑证据

- 取证脚本：`scripts/capture-pause-exit.mjs`
- 原始记录：`probe.json`（console error 0、exception 0）
- 环境：Web 调试包 `game/build/web-mobile`，390×844 @2x，无头 Chrome CDP

## 截图

| 文件 | 内容 |
| --- | --- |
| `01-pause-overlay-with-exit.png` | 暂停浮层：面板 560×500，「继续游戏」在上、「退出游戏」在下，两按钮 420×96 不重叠 |
| `02-resumed-after-continue.png` | 点「继续游戏」后回到战斗中，浮层消失 |
| `03-pause-before-exit.png` | 再次暂停，定位「退出游戏」按钮 |
| `04-home-after-exit.png` | 点「退出游戏」后回到标题主页（开始营业 / 玩法说明） |
| `05-restart-round-after-exit.png` | 退出后重新开炉进入战斗，可正常继续游戏 |

## 关键记录

- 暂停探针：`active=true`、`pausedFlag=true`、面板 `560×500`；按钮 `继续游戏 y=-14`、`退出游戏 y=-134`（均 420×96）。
- 继续：`screen=Round`、`overlay.active=false`、`state=Playing`。
- 退出：`screen=Home`、`overlay.active=false`、`state=null`、`pendingSettlement=null`、`coins=500` 未变、`completedOrders=[]`。
- 重开：`openSceneHub → startOrder` 后 `screen=Round`、`state=RoundStart`。
