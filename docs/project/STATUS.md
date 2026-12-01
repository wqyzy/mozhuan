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

**四大问题已全部闭环，项目进入开发执行期。** 当前基线为 furnace-fire v0.1 + game-design v0.4 active；Cocos 正式工程、构建、抖音 CLI/编译/预览与首次真机启动均通过。后续工作按开发 Backlog 推进，不再作为准备度阻塞。

Mnemon Native CLI 与项目 Store 已建在 D 盘，并写入 10 条长期 Insight；DSH 已配置 cliPath，重启后应自动发现该 Store。

每日固定触发语已配置：“开始今天的游戏开发”自动开工检查，“结束今天的开发工作”自动收尾与清理候选审查。

## 四大核心问题

| 问题 | 状态 | 说明 |
|---|---|---|
| Q1 技术框架与并行模型 | 已闭环 | Cocos 3.8.8 + TypeScript；正式工程、构建与抖音编译通过；接口契约、MCP 回退与集成频率已文档化 |
| Q2 开发准备度 | 已闭环 | 七项准备度已按当前基线重审；工程、构建、CLI、预览与首次真机启动通过；实测、样张与 TRAE 采集移入开发 Backlog |
| Q3 MVP 定义 | 已闭环 | furnace-fire v0.1 + game-design v0.4 active；核心契约、P0/P1/P2 与降级线已经用户确认 |
| Q4 跨会话治理 | 已闭环 | GitHub 远程、标签、干净克隆、D 盘备份、每日自动备份与真实恢复演练均通过 |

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

1. 从 feature/graybox-wip 恢复灰盒开发，完成 1 个手工订单 + 1 个程序变体。
2. 做 3 张首屏样张与 5 人盲测。
3. 优化主包包体至 ≤4MB、总包 ≤20MB。
4. 完成 iOS/Android 真机矩阵、30 分钟稳定性与性能实测。
5. TRAE 插件授权与证据留痕从开发第一天开始。
6. 时间不足按先无尽、再每日种子降级，不压缩真机、盲测和提交门禁。

## Git 检查点

- 基线提交：`80d5316 feat: establish furnace-fire executable baseline`
- 记录提交：`29aba3a docs: record GitHub remote and successful push`
- 标签：`baseline-2026-12-01`、`furnace-fire-baseline-v0.1`
- 干净克隆 validator：通过（42 目录 / 127 文件 / 13 根目录）。
- 远程：`origin -> https://github.com/wqyzy/mozhuan.git`；main、WIP 分支与全部标签已推送，本地与远程同步。
- D 盘备份恢复演练：通过（恢复提交 ce39b15，validator 42/120/13）。

## 阻塞与风险

- 主包包体约 5.62MB，需优化至 ≤4MB。
- 真机稳定性、性能与完整设备矩阵待实测。
- TRAE 参赛证据链尚未开始采集。
- 经济闭环、B 方案留存与失败结算仍需灰盒和盲测验证。
