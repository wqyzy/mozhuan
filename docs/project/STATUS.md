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

《炉火不熄》已建立单一 active 基线：**furnace-fire v0.1 + game-design v0.4**。核心契约、P0/P1/P2 范围、订单、质量、定价、炉具、羁绊、失败结算和数据契约已于 2026-12-01 经用户确认。Cocos 3.8.8 编辑器环境、正式 game/ 工程、抖音 debug/release 空构建、抖音模拟器编译与预览二维码均已通过；主包包体、真机稳定性实测与 TRAE 证据链待完成；首次真机启动已通过。

## 四大核心问题

| 问题 | 状态 | 说明 |
|---|---|---|
| Q1 技术框架与并行模型 | 已闭环 | Cocos 3.8.8 + TypeScript；正式工程、构建与抖音编译通过；接口契约、MCP 回退与集成频率已文档化 |
| Q2 开发准备度 | 已闭环 | 七项准备度已按当前基线重审；工程、构建、CLI、预览与首次真机启动通过；实测、样张与 TRAE 采集移入开发 Backlog |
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

1. 用户扫描预览二维码，完成首次真机验证。
2. 优化主包包体至 ≤4MB、总包 ≤20MB。
3. 做 1 个手工订单 + 1 个程序变体灰盒，验证 90 秒、质量定价、失败产出和炉具换解法。
4. TRAE 插件授权与证据留痕从正式开发第一天开始。
5. 时间不足按先无尽、再每日种子降级，不压缩真机、盲测和提交门禁。

## Git 检查点

- 基线提交：`80d5316 feat: establish furnace-fire executable baseline`
- 记录提交：`29aba3a docs: record GitHub remote and successful push`
- 标签：`baseline-2026-12-01`、`furnace-fire-baseline-v0.1`
- 干净克隆 validator：通过（42 目录 / 116 文件 / 13 根目录）。
- 远程：`origin -> https://github.com/wqyzy/mozhuan.git`；main 与两个基线标签已推送，最新 main 为 `58f4d7f`。

## 阻塞与风险

- v0.4 核心默认值已确认，基线已转 active。
- 正式 Cocos 工程、抖音构建、CLI、模拟器编译与预览已通过；主包包体与真机未通过。
- TRAE 参赛证据链尚未开始。
- 私有 Git 远程、D 盘第二份备份与每日自动备份已建立；完整恢复演练待首个可玩版本后。
- 经济闭环、B 方案留存与失败结算仍需灰盒和盲测验证。
