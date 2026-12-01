---
title: MVP 核心规则修复验证记录
status: accepted
owner: AI
created: 2026-12-01
updated: 2026-12-01
source: 核心规则回归测试、Cocos Release 构建、抖音模拟器全章节探针
tags: [validation, gameplay, rules, mvp, furnace-fire]
---

# MVP 核心规则修复验证记录

## 1. 范围

本轮只修复核心打砖块规则，不修改砖块数量、球/挡板绘制、正式素材或剧情。

- 多球统一扣血与重生
- 单球损失与连击关系
- 炭屏消耗与持续时间
- 掉落保底、容量与寿命
- 增益持续时间、刷新与暂停
- activeBuffs 快照

## 2. 规则结果

| 规则 | 修复后行为 |
|---|---|
| 多球掉球 | 单球掉出只销毁该球，不扣余火、不扣连击、不发 BALL_LOST |
| 最后球丢失 | 扣 1 余火、连击降 1、发 1 次 BALL_LOST |
| 炭屏 | 只在真正失去余火时消耗；不扣血、不扣连击；持续 12 秒 |
| 重生 | 最后球丢失后 0.8 秒重生 1 球；等待期间挡板可移动 |
| 重生等待 | 比赛计时、连击衰减、限时增益与落物 TTL 暂停 |
| 火星 | 立即 +1 球；重生等待期间拾取会立即生成并取消等待 |
| 掉落保底 | 基础 12%，火眼必掉，连续 6 块未掉则第 6 块保底 |
| 掉落容量 | 场上最多 2 个；满额跳过，不覆盖旧落物 |
| 掉落寿命 | 10 秒过期；Choice/BossIntro 暂停 |
| 淬水 | 8 秒，重复拾取刷新 |
| 长钳 | 10 秒，重复拾取刷新 |
| 炭屏时长 | 12 秒，重复拾取刷新 |
| 快照 | 增加 activeBuffs，包含slow/wide/shield剩余时间与护盾次数 |

## 3. 自动门禁

| 门禁 | 结果 |
|---|---|
| Node 单元与契约测试 | 65/65 通过 |
| 架构门禁 | 通过 |
| Cocos 兼容门禁 | 通过 |
| TypeScript strict noEmit | 通过 |
| Cocos Release 构建 | 通过 |
| 抖音编译 | 通过 |
| Release 主包 | 1,852,441 字节，约 1.77MiB |

证据：

- [单元测试输出](<evidence/2026-12-01-core-rules-repair/unit-tests.out.log>)
- [架构门禁输出](<evidence/2026-12-01-core-rules-repair/architecture.out.log>)
- [Cocos 兼容门禁输出](<evidence/2026-12-01-core-rules-repair/cocos-compat.out.log>)
- [TypeScript 输出](<evidence/2026-12-01-core-rules-repair/typescript.out.log>)
- [包体门禁输出](<evidence/2026-12-01-core-rules-repair/package-size.out.log>)
- [Release 构建输出](<evidence/2026-12-01-core-rules-repair/cocos-build-release.out.log>)

## 4. 全章节模拟器回归

固定种子 2026-12-01，自动挡板追踪最低活动球：

| 订单 | 结果 | 用时 | 品级 | 价格 | 余火 |
|---|---|---:|---|---:|---:|
| 灯钩 | clear | 55,400ms | divine | 18 | 3 |
| 灯架 | clear | 57,783ms | divine | 30 | 3 |
| 灯罩托 | clear | 63,117ms | divine | 42 | 3 |
| 犁铧 | clear | 57,583ms | divine | 54 | 3 |
| 小铜钟 Boss | clear | 41,633ms | fine | 60 | 3 |

- 5 订单全部 clear，章节完成，上元灯器保持解锁。
- 规则修复后多球生存更合理，自动探针全部满余火通关。
- 既有 90/120 秒与全订单通关断言均未降低。

证据：[全章节探针 JSON](<evidence/2026-12-01-core-rules-repair/chapter-probe.json>)、[最终 Console](<evidence/2026-12-01-core-rules-repair/simulator-console.json>)。

## 5. 结论与限制

- 结论：核心规则修复通过，可进入下一轮打砖块视觉与打击感优化。
- 本轮未修改视觉、砖块数量、球/挡板造型和正式素材。
- 尚未完成真机矩阵、30 分钟稳定性、20 次前后台切换和 5 人盲测。
