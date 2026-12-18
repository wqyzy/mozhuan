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

正式 Cocos 3.8.8 工程已初始化于 `game/`。2026-12-01 在 `feature/mvp-framework` 完成首个垂直切片：纯 TS 模拟内核、Cocos 表现层、平台服务、配置与存档已分层；39 项测试、架构门禁、Cocos Debug/Release 构建、抖音编译、真实坐标点击与完整订单探针通过。真机矩阵与稳定性待验证。

## 分层

- `core/`：纯 TypeScript；模型、几何、随机、状态机、固定 tick 模拟、结算、配置校验、存档迁移。
- `data/`：订单、炉具、改炉卡、布局与文本配置。
- `services/`：PlatformPort、本地实现、抖音实现；唯一允许接触 tt/game 的层。
- `presentation/`：Cocos Graphics、UI、触摸适配；只消费 snapshot/renderState。
- `runtime/`：组装模拟、View、平台与存档；处理生命周期和自动化探针。
- `tests/`：引擎外契约测试、架构门禁与包体门禁。

## 硬约束

- gameplay、UI、场景脚本不得直接调用 tt API。
- 平台能力统一通过 `PlatformPort`。
- 配置数据与代码分离。
- 事件监听/解绑成对，资源加载/释放成对。
- 不在 update 中频繁创建对象。
- 存档带 `schemaVersion` 与 `contentVersion`。

## 核心契约

类型与事件定义见 [game-design v0.4/data-contracts.md](../design/game-design/versions/v0.4/data-contracts.md)。

当前实现与验证证据见 [MVP 开发记录](mvp-implementation-log.md) 与 [MVP 垂直切片验证记录](../validation/2026-12-01-mvp-vertical-slice-validation.md)。

## 云开发适配边界

MVP 不使用云；存储、身份、排行榜、配置、分析通过 service 接口隔离。未来云实现新增 adapter，不改 gameplay。
