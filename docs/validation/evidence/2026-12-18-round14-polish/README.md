# 2026-12-18 第十四轮调整实跑证据

- 取证脚本：`scripts/capture-round14-polish.mjs`
- 原始记录：`probe.json`（console error 0、exception 0）
- 环境：Web 调试包 `game/build/web-mobile`，390×844 @2x，无头 Chrome CDP

## 截图

| 文件 | 内容 |
| --- | --- |
| `01-home-v3-title.png` | 首页：V3「中轴拱卫」墨迹大字（打正立最大、两侧向中心倾斜成拱形）+ 下方「炉火不熄」火花小字 |
| `02-scene-hub-buttons-lower.png` | 场景页：左上牌匾恢复「炉火不熄」；主按钮与底部四按钮整体下移 |
| `03-scene-orders-renamed-buttons.png` | 订单页：底部按钮改为「炉具」「宝箱」，图标与文字居中；宝箱 250/350/450 解锁文案 |
| `04-codex-tiered-mythic-gold.png` | 图鉴：普通暖米纯底色无流光、精良/稀有/史诗光效逐级增加、神话浓金色 + 金色光环/四角星 |
| `05-inventory-chest-odds.png` | 宝箱页：概率说明改为「神话概率：青铜1% · 白银3% · 黄金8%」 |

## 关键记录

- 首页：`inkLoaded=true`、`flameTitle=true`。
- 场景页：`hubTitle=炉火不熄`；`查看场景订单` 540×96 @ y=-352；四入口 150×96 @ y=-500（x=-243/-81/81/243），字号均 24。
- 订单页：`炉具` / `宝箱` 300×80 @ (±168,-540)，labelOffsetX=30、labelWidth=52，字号 24。
- 图鉴：normal/fine/rare/epic/mythic 五种 cell glow 均创建。
