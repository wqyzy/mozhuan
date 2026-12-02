---
title: v0.5 Cocos 灰盒接入验证记录
status: active
owner: AI
created: 2026-12-02
updated: 2026-12-02
source: v0.5 核心/存档/View/音频接入、Debug 运行探针与截图
tags: [validation, v0.5, cocos, integration]
---

# v0.5 Cocos 灰盒接入验证记录

## 1. 已完成

- 导入 v0.5 核心、UI、背景、内容、音频与字体素材。
- 五级订单、每日三选一、幂等结账跳日。
- 260–420 块可破砖、炼器核心、不可碎回弹砖。
- 小铜钟 12 护盾 → BossIntro → 核心。
- 核心半血手动改炉，无倒计时、不自动选择。
- 4 炉具、白热超载、多球、上元灯器第 4 卡保留。
- 25 格图鉴、三套外观奖励、皮肤选择。
- 余火珠、老火钳、砖块、核心、回弹砖、护盾动画。
- 4 帧顿帧、震屏、闪白、碎片、球挤压、拖尾、400ms 终结慢镜。
- 新 MP3 音效与 40 秒 BGM，静音/后台恢复/Web Audio 回退。
- 玩家玩法说明页与外部说明文档。

## 2. 自动门禁

| 门禁 | 结果 |
|---|---|
| Node 测试 | 96/96 通过 |
| TypeScript strict | 通过 |
| 架构门禁 | 通过 |
| Cocos 兼容门禁 | 通过 |
| v0.5 素材哈希 | 通过 |
| Debug 构建 | 通过 |
| Release 构建 | 通过 |
| 抖音 Debug 编译 | 通过 |

## 3. 运行探针

- 每日三单 → 选单 → 接单 → 炉具 → 战斗 → 手动改炉 → 结算 → Checkout → 第 2 日完整跑通。
- 精良订单实测：300 料砖、22 回弹砖、核心 25 HP；168,083ms clear，神品，结算 60 炉钱。
- 手动改炉：simulate(..., autoChoose=false) 停在 Choice，未自动选择。
- 图鉴、玩法说明、Boss 护盾页面均可达。
- 老火钳按 paddleWidth × 256/200 显示，黄铜碰撞条与逻辑碰撞面对齐。

## 4. 视觉证据

- [总览](<evidence/2026-12-02-v05-integration/contact-sheet.png>)
- [每日三单](<evidence/2026-12-02-v05-integration/v05-daily-orders.png>)
- [接单确认](<evidence/2026-12-02-v05-integration/v05-order-intro.png>)
- [置办炉具](<evidence/2026-12-02-v05-integration/v05-tool-select.png>)
- [260+ 砖战斗](<evidence/2026-12-02-v05-integration/v05-battle.png>)
- [手动改炉](<evidence/2026-12-02-v05-integration/v05-choice.png>)
- [结算](<evidence/2026-12-02-v05-integration/v05-settlement.png>)
- [图鉴](<evidence/2026-12-02-v05-integration/v05-codex.png>)
- [玩法说明](<evidence/2026-12-02-v05-integration/v05-guide.png>)
- [Boss 护盾](<evidence/2026-12-02-v05-integration/v05-boss-shield.png>)

## 5. 分包与包体

- 用户批准后，P0 与 v0.5 已移到独立 Asset Bundle：game/assets/v05、game/assets/p0。
- game.json 使用官方 subPackages 驼峰字段，root 带结尾斜杠；每个分包目录补 game.js 入口。
- PlatformPort 统一加载分包，AssetCatalog 优先加载 v05 bundle。
- Release 主包 **1,953,721 字节**，v05 分包 2,739,478 字节，P0 分包 1,965,011 字节，总包 6,658,210 字节。
- 主包 ≤4MB、总包 ≤20MB；Release 运行 failures=0，自动化 API 缺席。
- 证据：[Release 分包配置](<evidence/2026-12-02-v05-integration/release-game.json>)、[包体报告](<evidence/2026-12-02-v05-integration/release-package-size.json>)、[Release 截图](<evidence/2026-12-02-v05-integration/v05-release-bundled.png>)。

## 6. 剩余门禁

- R03 真机矩阵、30 分钟稳定性、20 次前后台切换、音频中断与性能仍未完成。
- 5 人盲测仍未完成。
