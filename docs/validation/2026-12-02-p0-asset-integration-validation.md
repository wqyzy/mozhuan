---
title: P0 素材接入验证记录
status: accepted
owner: AI
created: 2026-12-02
updated: 2026-12-02
source: P0 素材导入、Cocos Debug/Release 构建、模拟器探针与包体门禁
tags: [validation, assets, p0, cocos, release]
---

# P0 素材接入验证记录

## 1. 接入范围

- 81 个引擎可用源文件：背景、玩法、UI、内容、音频、字体。
- 2 张明亮派生背景：店铺、城镇，540×960，运行时放大到 720×1280。
- 2 个 TTF 字体引擎副本；原 OTF 保留。
- 10 个 MP3 使用 Cocos UUID 打包路径，保留 Web Audio 回退。

## 2. 自动门禁

| 门禁 | 结果 |
|---|---|
| P0 源文件 SHA-256 | 81/81 一致 |
| Node 测试 | 82/82 通过 |
| 架构 / Cocos 兼容 / TypeScript | 通过 |
| Release 主包 | 3,864,326 字节，低于 4,194,304 字节 |
| Release 主 JS SHA-256 | 85297CDF968755654D18D6A171FECE62AA4E365BEA84876C85A8EE207329AF80 |
| Release AppID | tt92ade4100cde33e202 |
| Release 自动化 API | undefined；静态标记缺席 |
| Release JS 语法 | 通过 |
| 归档 | builds/v0.1.0-rc.4/bytedance-mini-game.zip |
| 归档 SHA-256 | 3B3A3E72D0A9F3F5CC0F2341918A6D3460D8A3203DEA771147BE17608C55433D |
| 预览 | https://t.zijieimg.com/i4RPqkUW/ |

## 3. 模拟器验证

- P0 资源路径：61 项；Console 报告 failures=0。
- QuickStart：真实显示“炉火不熄·开张 / 今日打：灯钩 / 接下这单”。
- 战斗：砖块、挡板、走珠、落物、Boss、HUD 使用导入素材。
- 结算：器物、顾客、品级、羁绊图标使用导入素材。
- 全章节：5 订单 + Boss 全部 clear，Boss phase=2，上元灯器解锁。
- 本地音频：未出现 MP3 加载或播放错误；真机音量和自动播放策略仍待验证。

## 4. 证据

- [P0 资产校验](<evidence/2026-12-02-mvp-remediation/p0-assets.out.log>)
- [Release 构建验证](<evidence/2026-12-02-mvp-remediation/release-build-validation.json>)
- [包体门禁](<evidence/2026-12-02-mvp-remediation/package-size.out.log>)
- [最终 Console](<evidence/2026-12-02-mvp-remediation/simulator-console.json>)
- [Release QuickStart](<evidence/2026-12-02-mvp-remediation/quickstart-release.png>)
- [战斗](<evidence/2026-12-02-mvp-remediation/battle.png>)
- [结算](<evidence/2026-12-02-mvp-remediation/settlement.png>)

## 5. 剩余门禁

- R03：iOS/Android 真机、30 分钟稳定性、20 次前后台切换、音频中断、安全区、触控、性能与崩溃记录仍未完成。
- 5 人盲测与分享动机验证仍未完成。
