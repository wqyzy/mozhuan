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

2026-12-01 在独立工作树 `D:/ccproject/douyin-minigame-competition-mvp` 的 `feature/mvp-framework` 完成 **MVP 候选版**：铺子→订单选择→接单铺垫→工具选择→官模布局→战斗→结算完整流程已接通；5 个 P0 订单与两阶段 Boss 已在固定种子下全部清完；章节进度、炉钱购买、图鉴、存档迁移、上元灯器羁绊与第 4 张改炉卡已接入；65 项测试、架构、Cocos 兼容、TypeScript、Release 构建与抖音编译通过；Release 主包 1,852,441 字节。真实美术、音频与字体仍为占位，素材生成中。

当前定位为**MVP 候选版，核心规则已修复，进入打砖块视觉与打击感优化阶段**，尚未收口。真机矩阵、30 分钟稳定性、20 次前后台切换、5 人盲测、合规与 TRAE 证据链仍待完成。验收证据见 [MVP 候选版验证记录](../validation/2026-12-01-mvp-candidate-validation.md) 与 [核心规则修复验证记录](../validation/2026-12-01-core-rules-repair-validation.md)，收口门禁见 [MVP 收口标准](mvp-closure-criteria.md)。

## 四大核心问题

| 问题 | 状态 | 说明 |
|---|---|---|
| Q1 技术框架与并行模型 | 已完成工程化验证 | Cocos 3.8.8 + TypeScript；纯 TS 内核、Cocos View、平台服务、配置与存档分层；独立工作树；55 项测试、架构、Cocos 兼容与 TypeScript 门禁通过 |
| Q2 开发准备度 | MVP 候选版通过，核心规则已修复 | 5 订单 + Boss、经济、羁绊、完整流程、多球/掉落/增益规则与全章节探针通过；Release 主包 1.85MB；真机矩阵、稳定性、盲测与 TRAE 证据链未完成 |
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
4. 下一轮优先强化打砖块核心：增加砖块、优化球/挡板/砖块绘制、打击粒子、拖尾、震屏与音效；剧情和正式素材继续后置。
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
- MVP 候选版自动门禁与全章节模拟器探针已通过；Release 主包 1.85MB；真机矩阵、稳定性与盲测未完成。
- TRAE 参赛证据链尚未开始。
- 私有 Git 远程、D 盘第二份备份与每日自动备份已建立；完整恢复演练待首个可玩版本后。
- 经济闭环、B 方案留存与失败结算仍需灰盒和盲测验证。
