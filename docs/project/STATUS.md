---
title: 项目当前状态
status: active
owner: AI
created: 2026-11-30
updated: 2026-12-03
source: 项目会话收尾对账与 furnace-fire 基线收口
tags: [status, handoff, current, furnace-fire]
---

# 项目当前状态

> 本文件只记录“现在时”。历史决策见 decision-log，详细讨论见各纪要。

## 当前阶段

《炉火不熄》已建立单一 active 基线：**furnace-fire v0.1 + game-design v0.4**。核心契约、P0/P1/P2 范围、订单、质量、定价、炉具、羁绊、失败结算和数据契约已于 2026-12-01 经用户确认。

2026-12-02 在独立工作树 `D:/ccproject/douyin-minigame-competition-mvp` 的 `feature/mvp-framework` 完成 **v0.1.0-rc.4**：新增白热超载、40–50 砖阵、粒子/拖尾/震屏与炉热 HUD；完成 R01–R18 评审整改，修复竖直死循环、Boss 阶段/计时、炉具 dominance、卡牌纯收益、Release API 外露等问题；接入 81 个 P0 源文件、2 张明亮背景、2 个 TTF 副本与 10 个 MP3；82 项测试、架构、Cocos 兼容、TypeScript、Debug/Release 构建与抖音编译通过；Release 使用真实 AppID 且无自动化 API，主包 3,864,326 字节，已归档 SHA-256。

当前定位为**v0.1.0-rc.4 已归档并通过独立复核，剩余真机门禁**，尚未收口。真机矩阵、30 分钟稳定性、20 次前后台切换、5 人盲测、合规与 TRAE 证据链仍待完成。验收证据见 [评审整改验证记录](../validation/2026-12-02-mvp-remediation-validation.md)，收口门禁见 [MVP 收口标准](mvp-closure-criteria.md)。

## 四大核心问题

| 问题 | 状态 | 说明 |
|---|---|---|
| Q1 技术框架与并行模型 | 已完成工程化验证 | Cocos 3.8.8 + TypeScript；纯 TS 内核、Cocos View、平台服务、配置与存档分层；独立工作树；82 项测试、架构、Cocos 兼容与 TypeScript 门禁通过 |
| Q2 开发准备度 | v0.1.0-rc.4 已通过独立复核，真机待完成 | 白热超载、P0 全章节、R01–R18 整改、真实 AppID、Release 语法/API 静态门禁、ZIP 对账与 QuickStart 通过；真机矩阵、稳定性、盲测与 TRAE 证据链未完成 |
| Q3 MVP 定义 | 已闭环 | furnace-fire v0.1 + game-design v0.4 active；核心契约、P0/P1/P2 与降级线已经用户确认 |
| Q4 跨会话治理 | 当前阶段闭环 | GitHub 远程、标签、干净克隆、D 盘第二份备份与每日 23:30 自动备份已建立；完整恢复演练待首个可玩版本后 |

## 当前版本

- GDD 当前基线：game-design v0.5 / active（用户已确认）。
- v0.5 Cocos 灰盒：核心、存档、View、音频、运行时与玩法说明已接入；96/96 测试通过。
- 已实现代码基线：game-design v0.5 / active（Cocos 灰盒）。
- 故事：furnace-fire v0.1 / active。
- 核心契约：[v0.4/core-contract.md](../design/game-design/versions/v0.4/core-contract.md)。
- 范围：[v0.4/scope.md](../design/game-design/versions/v0.4/scope.md)。
- 假设：[mvp-hypotheses.md](../design/mvp-hypotheses.md)。
- 旧 game-design v0.1–v0.3 与 shadow-puppet-apprentice 均仅保留追溯。

## 待用户确认

1. 外显名用《炉火不熄》还是《魔砖：炉火不熄》（不阻塞开发）。

## 下一步

1. 对 v0.5 做 iOS/Android 真机触摸、安全区、音频与前后台验证。
2. 完成 30 分钟稳定性、20 次前后台切换和性能实测。
3. 做 3 张首屏样张与 5 人盲测，验证分享动机。
4. 补齐 TRAE 插件授权与证据链；时间不足时降级扩展内容，不压缩真机、盲测和提交门禁。

## Git 检查点

- MVP 分支：`feature/mvp-framework`，最新提交 `365dbc3`（快速卡顿修复与 60% 砖阵布局），Release 归档 `v0.1.0-rc.4`，已推送 origin。
- 基线提交：`80d5316 feat: establish furnace-fire executable baseline`
- 记录提交：`29aba3a docs: record GitHub remote and successful push`
- 标签：`baseline-2026-12-01`、`furnace-fire-baseline-v0.1`
- 干净克隆 validator：通过（42 目录 / 116 文件 / 13 根目录）。
- 远程：`origin -> https://github.com/wqyzy/mozhuan.git`；main 与两个基线标签已推送，最新 main 为 `58f4d7f`。

## 阻塞与风险

- v0.4 核心默认值已确认，基线已转 active。
- v0.5 灰盒自动门禁、全流程探针与真实运行截图已通过；Asset Bundle 分包完成，Release 主包 1.95MB、总包 6.66MB，资源加载 failures=0。
- 真机矩阵、稳定性、盲测与正式发布归档未完成。
- 用户反馈白热超载卡顿与排版问题；2026-12-03 已完成快速修复：顿帧冷却、白热关闭顿帧、砖块对象池、HUD 4 行、炉具空状态、双语音音效池与 22×23 砖阵。砖块下沿设计值 59.84%，100/100 测试与 Release 构建通过，真机复测待完成。证据见 [快速修复验证记录](../validation/2026-12-03-v05-quick-fix-validation.md)。
- 每日三单选择已修复：点击卡片不再提前锁定，三张订单均可进入游戏；新预览已生成。
- TRAE 参赛证据链尚未开始。
- 私有 Git 远程、D 盘第二份备份与每日自动备份已建立；完整恢复演练待首个可玩版本后。
- 经济闭环、B 方案留存与失败结算仍需灰盒和盲测验证。
