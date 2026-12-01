---
title: 项目当前状态
status: active
owner: AI
created: 2026-11-30
updated: 2026-12-01
source: 项目会话收尾对账与 furnace-fire 基线收口
tags: [status, handoff, current, furnace-fire]
---

# 项目当前状态

> 本文件只记录“现在时”。历史决策见 decision-log，详细讨论见各纪要。

## 当前阶段

《炉火不熄》已建立单一 active 基线：**furnace-fire v0.1 + game-design v0.4**。核心契约、P0/P1/P2 范围、订单、质量、定价、炉具、羁绊、失败结算和数据契约已于 2026-12-01 经用户确认。

2026-12-01 在独立工作树 `D:/ccproject/douyin-minigame-competition-mvp` 的 `feature/mvp-framework` 完成首个 MVP 垂直切片：纯 TS 模拟内核、Cocos 表现层、平台适配、配置与存档已拆分；39 项测试通过；抖音模拟器真实点击可进入战斗；挡板触摸已修复并验证（滑动后 X 0→280）；灯钩订单固定种子 83.617 秒清完；Release 主包 1,827,419 字节。剧情仅使用首章基础设定与部分文本，外部素材尚未导入。真机矩阵、30 分钟稳定性、5 人盲测与 TRAE 证据链仍待完成。

当前定位为**技术垂直切片**，不是完整 MVP。收口门禁与正式开发起点见 [MVP 收口标准](mvp-closure-criteria.md)（建议稿，待用户确认）。

## 四大核心问题

| 问题 | 状态 | 说明 |
|---|---|---|
| Q1 技术框架与并行模型 | 已完成工程化验证 | Cocos 3.8.8 + TypeScript；纯 TS 内核、Cocos View、平台服务、配置与存档分层；独立工作树；39 项测试与架构门禁通过 |
| Q2 开发准备度 | 垂直切片通过，真机门禁待完成 | Cocos 编辑器、正式工程、抖音构建、CLI、模拟器编译、真实坐标点击与完整订单探针通过；Release 主包 1.83MB；真机矩阵、稳定性与 TRAE 证据链未完成 |
| Q3 MVP 定义 | 已闭环 | furnace-fire v0.1 + game-design v0.4 active；核心契约、P0/P1/P2 与降级线已经用户确认 |
| Q4 跨会话治理 | 当前阶段闭环 | GitHub 远程、标签、干净克隆、D 盘第二份备份与每日 23:30 自动备份已建立；完整恢复演练待首个可玩版本后 |

## 当前版本

- GDD：game-design v0.4 / active。
- 故事：furnace-fire v0.1 / active。
- 核心契约：[v0.4/core-contract.md](../design/game-design/versions/v0.4/core-contract.md)。
- 范围：[v0.4/scope.md](../design/game-design/versions/v0.4/scope.md)。
- 假设：[mvp-hypotheses.md](../design/mvp-hypotheses.md)。
- 旧 game-design v0.1–v0.3 与 shadow-puppet-apprentice 均仅保留追溯。

## 待用户确认

1. 外显名用《炉火不熄》还是《魔砖：炉火不熄》（不阻塞开发）。

## 下一步

1. 对灯钩订单做 iOS/Android 真机触摸、安全区、音频与前后台验证。
2. 完成 30 分钟稳定性、20 次前后台切换和性能实测。
3. 做 3 张首屏样张与 5 人盲测，验证 90 秒节奏、失败产出和炉具换解法。
4. 逐条回归其余 5 个 P0 订单与 Boss，确认都可玩且时长达标。
5. TRAE 插件授权与证据留痕从正式开发第一天开始。
6. 时间不足按先无尽、再每日种子降级，不压缩真机、盲测和提交门禁。

## Git 检查点

- MVP 分支：`feature/mvp-framework`，提交 `9348f2e`，标签 `mvp-vertical-slice-v0.1`，已推送 origin。
- 基线提交：`80d5316 feat: establish furnace-fire executable baseline`
- 记录提交：`29aba3a docs: record GitHub remote and successful push`
- 标签：`baseline-2026-12-01`、`furnace-fire-baseline-v0.1`
- 干净克隆 validator：通过（42 目录 / 116 文件 / 13 根目录）。
- 远程：`origin -> https://github.com/wqyzy/mozhuan.git`；main 与两个基线标签已推送，最新 main 为 `58f4d7f`。

## 阻塞与风险

- v0.4 核心默认值已确认，基线已转 active。
- 正式 Cocos 工程、抖音构建、CLI、模拟器编译、真实点击与完整订单探针已通过；Release 主包 1.83MB；真机矩阵与稳定性未完成。
- TRAE 参赛证据链尚未开始。
- 私有 Git 远程、D 盘第二份备份与每日自动备份已建立；完整恢复演练待首个可玩版本后。
- 经济闭环、B 方案留存与失败结算仍需灰盒和盲测验证。
