---
title: MVP 评审整改验证记录
status: accepted
owner: AI
created: 2026-12-02
updated: 2026-12-02
source: R01-R18 整改后的自动测试、Debug/Release 构建、抖音编译与探针
tags: [validation, remediation, mvp, release-candidate]
---

# MVP 评审整改验证记录

## 1. 整改范围

- R01 竖直死循环与停滞保护
- R04/R05 Boss 阶段与计时
- R06 炉具平衡
- R07/R08 卡牌代价与优超
- R09 新玩家 QuickStart
- R10 Release 自动化 API 门禁
- R13/R14 HUD、砖型、触控与安全区
- R15/R16 质量文案、重开、设置与分享
- R17 账本上限
- R18 active 设计契约同步

## 2. 整改结果

| 编号 | 结果 |
|---|---|
| R01 | 中心反弹最小水平速度 70px/s，10 秒停滞扰动；中心追踪策略可通关 |
| R04 | 清盾进入 BossIntro 即 phase=2，核心 HP3 正确显示 |
| R05 | Playing/Boss 均计时，Boss 跨阶段执行 90/120 秒 |
| R06 | 分光锤改为 2.5 秒冷却/最多 4 球/价格 80；错金錾普通砖不掉落；25 格矩阵全 clear |
| R07 | snapshot 暴露 revealDelayMs，View 实现砖块透明/显形延迟 |
| R08 | 请帮手增加挡板 -10% 代价，version=2，不再严格优超 |
| R09 | 新玩家首屏 QuickStart 直接展示今日订单与主 CTA |
| R10 | Release 实测 __furnaceFireAutomation__ 为 undefined |
| R13 | HUD 显示清砖进度、剩余砖数与四砖型图例 |
| R14 | 按钮最小 88 设计单位、按压态、safeArea 传入 View |
| R15 | 5 订单 × 4 档质量结果文案 |
| R16 | 再来一单、声音/震动设置持久化、分享入口与降级提示 |
| R17 | roundLedger 最多 200 条；1000 局序列化 24,800B |
| R18 | 核心契约、机制、UI、验收、changelog、数据契约已同步 |

## 3. 自动门禁

| 门禁 | 结果 |
|---|---|
| Node 单元与契约测试 | 82/82 通过 |
| 架构门禁 | 通过 |
| Cocos 兼容门禁 | 通过 |
| TypeScript strict noEmit | 通过 |
| Cocos Debug/Release 构建 | 通过 |
| 抖音 Debug/Release 编译 | 通过 |
| Release 真实 AppID | tt92ade4100cde33e202 |
| Release 自动化 API | undefined |
| Release 主包 | 1,884,595 字节，约 1.80MiB |
| 主 JS SHA-256 | 30B162FF5170927D157B30E74B3EA3100C89555A627DE004364F6EFFDE2D8FD3 |
| 归档包 | builds/v0.1.0-rc.1/bytedance-mini-game.zip |
| 归档包 SHA-256 | 93650A722B647033860C9DF0380BDF29F1C5984C5A68A69D19D2CE25CF6B76E3 |

证据：

- [单元测试输出](<evidence/2026-12-02-mvp-remediation/unit-tests.out.log>)
- [架构门禁输出](<evidence/2026-12-02-mvp-remediation/architecture.out.log>)
- [Cocos 兼容门禁输出](<evidence/2026-12-02-mvp-remediation/cocos-compat.out.log>)
- [TypeScript 输出](<evidence/2026-12-02-mvp-remediation/typescript.out.log>)
- [包体门禁输出](<evidence/2026-12-02-mvp-remediation/package-size.out.log>)
- [Release 构建输出](<evidence/2026-12-02-mvp-remediation/cocos-build-release.out.log>)
- [Release 构建验证](<evidence/2026-12-02-mvp-remediation/release-build-validation.json>)
- [Release API 门禁](<evidence/2026-12-02-mvp-remediation/release-api-check.json>)
- [最终 Console](<evidence/2026-12-02-mvp-remediation/simulator-console.json>)

## 4. Debug 全章节回归

| 订单 | 结果 | 用时 | 品级 | 价格 | 余火 |
|---|---|---:|---|---:|---:|
| 灯钩 | clear | 79,133ms | divine | 18 | 3 |
| 灯架 | clear | 43,183ms | divine | 30 | 3 |
| 灯罩托 | clear | 42,800ms | divine | 42 | 3 |
| 犁铧 | clear | 74,983ms | divine | 54 | 3 |
| 小铜钟 Boss | clear | 42,033ms | fine | 60 | 3 |

- 章节完成，上元灯器解锁，Boss 阶段 2。
- 证据：[全章节探针](<evidence/2026-12-02-mvp-remediation/chapter-probe.json>)。

## 5. 视觉证据

- [新玩家 QuickStart（Debug）](<evidence/2026-12-02-mvp-remediation/quickstart-debug.png>)
- [战斗 HUD 与砖型图例](<evidence/2026-12-02-mvp-remediation/battle.png>)
- [Boss 阶段 2 与核心 HP](<evidence/2026-12-02-mvp-remediation/boss-phase2.png>)
- [Release QuickStart](<evidence/2026-12-02-mvp-remediation/quickstart-release.png>)

## 6. 剩余门禁

- R03 真机矩阵、30 分钟稳定性、20 次前后台切换、音频中断、安全区与触控实测仍未完成。
- P0 美术、音频与字体已接入；真机解码、帧率、音频中断与内存表现仍待验证。
- 5 人盲测与分享动机验证仍未完成。
- 未完成以上门禁前，不宣称“可正式对外发布测试”。

## 7. 终评后最终加固

- R06：分光锤追加球速 -50%、挡板宽度 -50%；25 格矩阵仍全 clear，但灯架与犁铧由错金錾更快，取消跨订单唯一最优。
- R08：玩家文案改为“羁绊只加组合位；第 4 张卡有独立收益与代价”。
- R10：新增 scripts/strip-release-automation.mjs，对 Release 主包做构建期剔除；静态门禁确认无 __furnaceFireAutomation__/__FURNACE_FIRE_AUTOMATION__。
- R14：按钮最小高度由 88 提升到 96 设计单位，360dp 设备理论约 48dp。
- R09：Release 清存档后 QuickStart 截图已补。
- 终评复核发现剔除脚本留下尾逗号，已修复为 `void 0` 并增加 `node --check` 语法门禁；Release 主包现可正常进入 QuickStart。
- 炉具与羁绊旧文案已同步到最终数值。
- 最终 Release：1,882,289 字节；主 JS SHA-256 A90F26B20649711685A2A991550B52158CC2219A692748103EEC3EC9EE9CC697；抖音编译与预览通过，运行时自动化 API 为 undefined。
- 最终归档：builds/v0.1.0-rc.3/bytedance-mini-game.zip；SHA-256 0B3B41D8374C8F53F0C62E52C543C59D7C2731A9A0888D889D6568AD7E119884；预览 schema https://t.zijieimg.com/i4RURNj4/。
