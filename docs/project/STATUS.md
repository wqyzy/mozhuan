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

《炉火不熄》已建立单一 draft 基线：**furnace-fire v0.1 + game-design v0.4**。核心契约、P0/P1/P2 范围、订单、质量、定价、炉具、羁绊、失败结算和数据契约已落盘；AI 新增默认值仍待用户确认。Cocos 3.8.8 编辑器环境已通过，正式 game/ 工程与抖音链路待完成。

## 四大核心问题

| 问题 | 状态 | 说明 |
|---|---|---|
| Q1 技术框架与并行模型 | 方向闭环，契约待工程化 | Cocos 3.8.8 + TypeScript；本地单机；逻辑/表现分离；单写入者；v0.4 已定义核心数据与平台端口，待正式工程验证 |
| Q2 开发准备度 | 部分通过 | Cocos 已安装登录并完成编辑器冒烟；正式 game/ 工程已初始化；抖音 CLI/构建/预览/真机、稳定性实测、TRAE 证据链未完成 |
| Q3 MVP 定义 | draft 基线已建立 | furnace-fire v0.1 + game-design v0.4；P0/P1/P2 与降级线已写；核心默认值待用户确认 |
| Q4 跨会话治理 | 远程检查点已建立 | main 与两个基线标签已推送 GitHub；干净克隆通过；每日自动备份、第二份备份与完整恢复演练待落实 |

## 当前版本

- GDD：game-design v0.4 / draft。
- 故事：furnace-fire v0.1 / draft。
- 核心契约：[v0.4/core-contract.md](../design/game-design/versions/v0.4/core-contract.md)。
- 范围：[v0.4/scope.md](../design/game-design/versions/v0.4/scope.md)。
- 假设：[mvp-hypotheses.md](../design/mvp-hypotheses.md)。
- 旧 game-design v0.1–v0.3 与 shadow-puppet-apprentice 均仅保留追溯。

## 待用户确认

1. v0.4 核心契约默认值：质量公式、失败粗品 ×0.5、失败仍进图鉴、90–120 秒超时、改炉卡暂停 3 秒、上元灯器 4 选 1。
2. 外显名用《炉火不熄》还是《魔砖：炉火不熄》（不阻塞开发）。

## 下一步

1. 用户确认 v0.4 核心默认值；确认后更新 decision-log 与版本状态。
2. 关闭占用 game/ 的 Cocos 窗口，重试 bytedance-minigame 空构建。
3. 修复/验证 douyinide CLI，完成抖音编译、预览和真机链路。
4. 做 1 个手工订单 + 1 个程序变体灰盒，验证 90 秒、质量定价、失败产出和炉具换解法。
5. TRAE 插件授权与证据留痕从正式开发第一天开始。
6. 时间不足按先无尽、再每日种子降级，不压缩真机、盲测和提交门禁。

## Git 检查点

- 基线提交：`80d5316 feat: establish furnace-fire executable baseline`
- 记录提交：`29aba3a docs: record GitHub remote and successful push`
- 标签：`baseline-2026-12-01`、`furnace-fire-baseline-v0.1`
- 干净克隆 validator：通过（42 目录 / 112 文件 / 13 根目录）。
- 远程：`origin -> https://github.com/wqyzy/mozhuan.git`；main 与两个基线标签已推送。

## 阻塞与风险

- v0.4 核心默认值待用户确认；未确认前保持 draft，不进入大规模功能开发。
- 正式 Cocos 工程、抖音 CLI/构建/预览/真机未通过。
- TRAE 参赛证据链尚未开始。
- 私有 Git 远程已配置并推送；每日自动备份与本机第二份备份仍待落实。
- 经济闭环、B 方案留存与失败结算仍需灰盒和盲测验证。
