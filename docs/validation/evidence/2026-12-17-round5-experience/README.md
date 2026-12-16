# 2026-12-17 第五轮体验修改实跑证据

- 取证脚本：`scripts/capture-round5-experience.mjs`
- 原始记录：`runtime-evidence.json`（console error 0、exception 0）
- 环境：Web 调试包 `game/build/web-mobile`，390×844 @2x，无头 Chrome CDP

## 截图

| 文件 | 内容 |
| --- | --- |
| `01-scene-orders.png` | 场景订单列表，卡片显示当前刷出的品级与炉钱 |
| `02-order-intro-reroll.png` | 订单说明页：品级徽章、基价 5 炉钱与“刷新品级”按钮 |
| `03-order-intro-mythic-variant.png` | 连续换品刷到神话品级后的订单说明页 |
| `04-battle-margin-probe.png` | 挡板宽容区实跑后的战斗页 |
| `05-codex-grid-glows.png` | 图鉴列表：稀有蓝、史诗紫、神话金三格光效，普通/精良格无光效 |
| `06-codex-rare-blue.png` | 图鉴详情：稀有（蓝）详情大图光晕 + 稀有品级槽光效 |
| `07-codex-epic-purple.png` | 图鉴详情：史诗（紫）详情大图光晕 + 史诗品级槽光效 |
| `08-codex-mythic-gold.png` | 图鉴详情：神话（金）详情大图光晕 + 神话品级槽光效 |
| `09-codex-normal-fine-plain.png` | 图鉴详情：普通+精良无任何光效，与改前一致 |

## 关键记录

- 换品：初始普通（砖 195、核心 11、基价 5）；连续 8 次点击“刷新品级”依次得到普通→神话→稀有→史诗→精良（五个品级全部出现），每次品级都与上一次不同；对应砖块 195 / 213 / 231 / 247 / 260，基价 5 / 5 / 6 / 7 / 8。
- 同订单不同品级实跑：普通球速 350、砖块 195、核心 11；神话球速 500、砖块 260、核心 15。
- 挡板宽容区：可见宽度 140 不变；球心在可见右边缘外 16px 能接住（`catchAtPlus16=true`），外 30px 接不到（`catchAtPlus30=false`）。
- 图鉴光效：三个未解锁/已收集状态混合时，格子只对稀有/史诗/神话各生成一个 `cell` 光效；详情分别生成对应品级的 `detail` 与 `slot` 光效；普通/精良选中时没有任何光效节点。
