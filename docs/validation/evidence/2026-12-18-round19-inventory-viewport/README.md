# 2026-12-18 第十九轮实跑证据（宝箱装备页视口下延）

- 取证脚本：`scripts/capture-round19-inventory-viewport.mjs`
- 原始记录：`probe.json`（console error 0、exception 0）
- 环境：Web 调试包 `game/build/web-mobile`，无头 Chrome CDP，`deviceScaleFactor=2`

## 截图

| 文件 | 内容 |
| --- | --- |
| `01-inventory-tall-initial.png` | 390×844 高屏初始状态：显示 6 行完整卡片，第 7 行（不熄余火球 / 炉心挡板）顶部露出一截提示可下滑 |
| `02-inventory-tall-scrolled.png` | 下滑到底后：第 7 行完整显示，图标/名称/兑换按钮正常 |
| `03-inventory-9x16-initial.png` | 360×640 @2x（9:16）初始状态：显示 5 行完整卡片 + 第 6 行顶部一截 |

## 关键记录

- 高屏（390×844）：`viewportHeight=859, contentHeight=940, maxOffset=81`；拖动后 `offset: 0 → 81`。
- 9:16（360×640）：`viewportHeight=720, contentHeight=940, maxOffset=220`。
