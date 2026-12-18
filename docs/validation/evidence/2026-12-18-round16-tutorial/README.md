# 2026-12-18 第十六轮实跑证据（砖块分档与新人打击提示）

- 取证脚本：`scripts/capture-round16-tutorial.mjs`
- 原始记录：`probe.json`（console error 0、exception 0）
- 环境：Web 调试包 `game/build/web-mobile`，390×844 @2x，无头 Chrome CDP

## 截图

| 文件 | 内容 |
| --- | --- |
| `01-scene-orders-normal-first-order.png` | 新档灯市街订单页：首单「灯钩」为普通品级，可接取 |
| `02-scene-round-tutorial-hint.png` | 首单战斗开局：无浅色底框，金色大号描边字「左右拖动挡板，接住余火球」+ 两侧金色抖动箭头，HUD 显示清砖 65/65 |
| `03-scene-round-after-hint.png` | 约 4.6 秒后提示自动消失，战斗区域无残留遮挡 |

## 关键记录

- 首单五档砖块数（`firstOrderBricksByRarity`）：普通 65 / 精良 114 / 稀有 163 / 史诗 211 / 神话 260。
- 对应比例（`firstOrderRatios`）：0.25 / 0.4385 / 0.6269 / 0.8115 / 1。
- 新手提示（`tutorialHint`）：`hintLabel = { string: "左右拖动挡板，接住余火球", fontSize: 26, isBold: true, outlineWidth: 6, outlineColor: [38,24,16], color: [255,242,170] }`，`arrowsActive = true`。
- 提示超时消失：`tutorialHintGoneAfterTimeout = true`。
