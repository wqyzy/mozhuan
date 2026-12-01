---
title: MVP 候选版验证记录
status: accepted
owner: AI
created: 2026-12-01
updated: 2026-12-01
source: feature/mvp-framework 自动测试、Cocos Release 构建、抖音模拟器全流程探针
tags: [validation, mvp, candidate, cocos, douyin, furnace-fire]
---

# MVP 候选版验证记录

## 1. 验证范围

- 工作树：D:/ccproject/douyin-minigame-competition-mvp
- 分支：feature/mvp-framework
- 引擎：Cocos Creator 3.8.8
- 平台：bytedance-mini-game，抖音开发者工具窗口 4
- 内容：5 个 P0 订单、两阶段 Boss、4 炉具、3+1 改炉卡、上元灯器羁绊、炉钱经济、图鉴、章节进度、存档迁移、接单铺垫与工具选择。
- 素材：仍为代码绘制占位，真实素材生成中。

## 2. 自动门禁

| 门禁 | 结果 |
|---|---|
| Node 单元与契约测试 | 55/55 通过 |
| 架构门禁 | 通过 |
| Cocos 兼容门禁 | 通过；禁止 Set 展开写法 |
| TypeScript strict noEmit | 通过 |
| Cocos Release 构建 | 通过 |
| 抖音编译 | 通过 |
| Release 主包 | 1,851,273 字节，约 1.77MiB，低于 4MiB |

证据：

- [单元测试输出](<evidence/2026-12-01-mvp-candidate/unit-tests.out.log>)
- [架构门禁输出](<evidence/2026-12-01-mvp-candidate/architecture.out.log>)
- [Cocos 兼容门禁输出](<evidence/2026-12-01-mvp-candidate/cocos-compat.out.log>)
- [TypeScript 输出](<evidence/2026-12-01-mvp-candidate/typescript.out.log>)
- [包体门禁输出](<evidence/2026-12-01-mvp-candidate/package-size.out.log>)
- [Release 构建输出](<evidence/2026-12-01-mvp-candidate/cocos-build-release.out.log>)

## 3. 全章节模拟器探针

固定种子 2026-12-01，自动挡板策略依次完成 5 个 P0 订单：

| 订单 | 结果 | 用时 | 品级 | 价格 | 改炉卡 |
|---|---|---:|---|---:|---|
| 灯钩 | clear | 83,617ms | divine | 18 | 3 张 |
| 灯架 | clear | 57,783ms | fine | 20 | 4 张 |
| 灯罩托 | clear | 93,567ms | fine | 28 | 3 张 |
| 犁铧 | clear | 81,667ms | fine | 36 | 4 张 |
| 小铜钟 Boss | clear | 45,250ms | good | 42 | 4 张 |

- 章节进度：currentOrderIndex=5，5 个订单全部 clear，chapterCompleted=true。
- 上元灯器：三件灯器 clear 后自动解锁 shangyuan-lamps。
- 羁绊效果：解锁后改炉卡从 3 选 1 变为 4 选 1，第 4 张为“请帮手”。
- 中位数用时约 81.7 秒，P90 约 93.6 秒，满足 MVP 候选版的节奏门槛。

证据：[全章节探针 JSON](<evidence/2026-12-01-mvp-candidate/chapter-probe.json>)。

## 4. 经济与炉具探针

- 购买分光锤：扣 60 炉钱，购买后可在工具选择页使用。
- 完成一局后购买官模：扣 260 炉钱，随后官模可进入布局选择。
- 官模选择 gate 布局后正确开战，snapshot 为 toolId=official-mold、layoutId=gate。

证据：[炉具经济探针 JSON](<evidence/2026-12-01-mvp-candidate/tool-economy-probe.json>)。

## 5. 界面流程证据

- [接单铺垫](<evidence/2026-12-01-mvp-candidate/order-intro.png>)
- [工具选择](<evidence/2026-12-01-mvp-candidate/tool-select.png>)
- [战斗画面](<evidence/2026-12-01-mvp-candidate/battle.png>)
- [成功结算](<evidence/2026-12-01-mvp-candidate/settlement-clear.png>)
- [失败结算](<evidence/2026-12-01-mvp-candidate/settlement-fail.png>)
- [最终 Console](<evidence/2026-12-01-mvp-candidate/simulator-console.json>)

最终 Console 无 error 级日志；仅有引擎 info、verbose 与触摸事件提示。

## 6. 本轮修复的关键问题

- Cocos 3.8.8 的 Babel 转换会把 Set 展开错误地编译成单元素数组，导致改炉卡列表为空。
- 修复为 Array.from(new Set(...))，并新增 scripts/check-cocos-compat.mjs 作为回归门禁。
- 灯架与灯罩托减少砖阵规模，使 5 个订单在固定种子下均可于 120 秒内完成。
- 所有 P0 运行时订单统一使用固定验证种子，避免自动探针与回归测试口径不一致。

## 7. 结论与限制

- 结论：MVP 候选版已完成，可进入真机与真人验证。
- 尚未完成：iOS/Android 真机矩阵、30 分钟稳定性、20 次前后台切换、5 人盲测、合规复核、TRAE 证据链。
- 自动挡板探针只验证逻辑、流程和时长，不替代真人触摸手感与盲测。
- 真实美术、音频与字体尚未接入，当前仍使用统一占位入口。
