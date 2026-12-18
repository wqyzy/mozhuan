# 2026-12-18 第十三轮体验修改实跑证据

- 取证脚本：`scripts/capture-round13-experience.mjs`
- 原始记录：`probe.json`（console error 0、exception 0）
- 环境：Web 调试包 `game/build/web-mobile`，390×844 @2x，无头 Chrome CDP

## 截图

| 文件 | 内容 |
| --- | --- |
| `01-home-ink-title.png` | 首页：墨迹大字「铁匠打砖块」（有大有小、错落排布）+ 下方小字「炉火不熄」带火花背景；剧情面板与两个按钮不变 |
| `02-scene-hub-single-row.png` | 场景页：左上牌匾「铁匠打砖块」；主按钮「查看场景订单」24 号字；底部「炉具 / 宝箱 / 图鉴 / 设置」四按钮一行排布 |
| `03-scene-orders-chests.png` | 订单页：三个宝箱阈值显示「250 分解锁 / 350 分解锁 / 450 分解锁」 |
| `04-codex-macaron-all-rarity.png` | 图鉴：普通、精良、稀有、史诗、神话五种订单均有彩铅马卡龙淡彩底（暖米 / 薄荷绿 / 雾蓝 / 薰衣草 / 杏金），文字为对应品级深色墨字 |

## 关键记录

- 首页：`inkSpriteLoaded=true`、`inkSize=[1280,520]`、`flameTitle=true`。
- 场景页按钮：`炉具/宝箱/图鉴/设置` 均 150×96 @ y=-472（x=-243/-81/81/243，字号 24）；`查看场景订单` 540×96 @ y=-326（字号 24）。
- 订单页文字：`250 分解锁`、`350 分解锁`、`450 分解锁`。
- 图鉴：normal/fine/rare/epic/mythic 五种 `CodexRarityGlow:*:cell` 均创建。
