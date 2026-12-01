---
title: 工程架构
status: active
owner: AI
created: 2026-11-29
updated: 2026-12-01
source: game-design v0.4 数据契约与正式 Cocos 工程
tags: [engineering, architecture, typescript, cocos]
---

# 工程架构

## 当前状态

正式 Cocos 3.8.8 工程已初始化于 `game/`，包含 Main 2D 场景、项目设置与 strict TypeScript 配置。编辑器、bytedance-mini-game 构建、抖音 CLI/模拟器编译/预览与首次真机启动均已通过；完整真机矩阵与稳定性待验证。

## 分层

- bootstrap：启动、平台检测、全局配置。
- scenes：场景切换与生命周期。
- gameplay：碰撞、状态机、订单、质量、定价、炉具、羁绊。
- ui：HUD、铺子、结算、图鉴、改炉卡。
- services：音频、存储、平台 API、生命周期。
- data：订单、关卡、炉具、卡牌、文本、经济参数。
- common：事件、工具、对象池。

## 硬约束

- gameplay、UI、场景脚本不得直接调用 tt API。
- 平台能力统一通过 `PlatformPort`。
- 配置数据与代码分离。
- 事件监听/解绑成对，资源加载/释放成对。
- 不在 update 中频繁创建对象。
- 存档带 `schemaVersion` 与 `contentVersion`。

## 核心契约

类型与事件定义见 [game-design v0.4/data-contracts.md](../design/game-design/versions/v0.4/data-contracts.md)。

## 接口与协作

- [工程接口与集成契约](<interface-contract.md>)
- [多会话协作与 MCP 回退规范](<collaboration-model.md>)

## 云开发适配边界

MVP 不使用云；存储、身份、排行榜、配置、分析通过 service 接口隔离。未来云实现新增 adapter，不改 gameplay。
