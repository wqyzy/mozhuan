# 2026-12-17 第六轮体验修改实跑证据

- 取证脚本：`scripts/capture-round6-experience.mjs`
- 原始记录：`runtime-evidence.json`（console error 0、exception 0）
- 环境：Web 调试包 `game/build/web-mobile`，390×844 @2x，无头 Chrome CDP

## 截图

| 文件 | 内容 |
| --- | --- |
| `01-order-intro-reflowed.png` | 订单说明页：删除交货规则后的重排，委托框内大图/品级/刷新按钮与信息框 |
| `02-codex-grid-waves.png` | 图鉴列表：稀有/史诗/神话格子的蓝/紫/金海浪渐变流光，无固定圆圈 |
| `03-codex-rare-blue-wave.png` | 稀有（蓝）详情：海浪渐变在详情框流过，品级槽微光 |
| `04-codex-epic-purple-wave.png` | 史诗（紫）详情：海浪渐变与可读文字 |
| `05-codex-mythic-gold-wave.png` | 神话（金）详情：海浪渐变与可读文字 |
| `06-codex-normal-fine-plain.png` | 普通+精良详情：无任何光效 |
| `07-codex-set-appearance-options.png` | 套装奖励页外观区：7 个外观按钮、当前外观、来源与预览（未获得浅纸灰显） |
| `08-codex-appearance-hear-fire.png` | 点“听火”后：标题/来源/预览/高亮同步，页签保持套装页 |
| `09-codex-appearance-ember-pattern.png` | 点“余火纹”后：切回套装外观并高亮 |
| `10-battle-paddle-hear-fire.png` | 选用听火外观后的战斗画面 |
| `11-battle-default-paddle-tilt.png` | 默认外观挡板在触控拖动中轻微倾斜 |

## 关键记录

- 订单说明页：可见文字无“交货规则”；“刷新品级”按钮 `x=210, y=82, 136×56`，左缘 142、右缘 278，收在 636 宽委托框内。
- 图鉴光效：混合收集状态下只生成稀有/史诗/神话 3 个 `cell` 光效；详情生成对应 `detail` 与 `slot`；普通/精良不建节点。
- 挡板外观：解锁上元灯器、流金并拥有听火/旧木时，可选 `default / ember-pattern / liquid-gold / paddle-old-wood / paddle-hear-fire`；点“听火”保存 `paddleLook=paddle-hear-fire`，点“余火纹”保存 `ember-pattern`，页签保持 `sets`；`selectPaddleLook("paddle-iron")` 返回 `false`。
- 战斗解析：`paddleLook=paddle-hear-fire, skinId=default, paddleItemId=null → resolved=paddle-hear-fire`。
- 触控微倾斜（默认外观）：拖动 6 步挡板 X 26.6→53.2→79.8→106.3→130.7→157.3，倾角 1.09°→1.59°→1.82°→1.93°→1.98°→2.00°；松手 0.5 秒后倾角回 0°。
