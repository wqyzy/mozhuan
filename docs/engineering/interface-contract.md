---
title: 工程接口与集成契约
status: active
owner: AI
created: 2026-12-01
updated: 2026-12-01
source: game-design v0.4 data-contracts 与正式 Cocos/抖音链路验证
tags: [engineering, interface, contract, integration]
---

# 工程接口与集成契约

## 基线

- 故事：furnace-fire v0.1 / active。
- GDD：game-design v0.4 / active。
- 数据契约来源：[v0.4/data-contracts.md](../design/game-design/versions/v0.4/data-contracts.md)。

## 分层依赖

- `bootstrap`：启动、平台检测、全局配置。
- `scenes`：场景切换与生命周期。
- `gameplay`：订单、状态机、碰撞、质量、定价、炉具、羁绊。
- `ui`：HUD、铺子、结算、图鉴、改炉卡。
- `services`：音频、存储、平台 API、生命周期。
- `data`：订单、关卡、炉具、卡牌、文本、经济参数。
- `common`：事件、工具、对象池。

## 硬规则

1. `gameplay` 核心逻辑不依赖 Cocos 节点与 tt API。
2. `ui` 不直接调用平台 API，统一接收 gameplay 事件。
3. `services` 实现 `PlatformPort`，本地实现为默认。
4. 配置数据与代码分离，所有配置带 `id` 与 `version`。
5. 存档带 `schemaVersion` 与 `contentVersion`，变更提供 migration。
6. 事件监听/解绑、资源加载/释放成对。

## 集成单元

- `GameState`：唯一运行时状态枚举。
- `GameCommand`：输入与 UI 命令。
- `GameEvent`：玩法向 UI/服务抛出的事件。
- `SaveData`：唯一存档结构。
- `PlatformPort`：唯一平台边界。

## 集成频率

- 逻辑模块：每个可测试增量提交一次，至少每日集成到 main。
- 编辑器资产：串行写入，资产变更后立即提交。
- 平台链路：每次平台适配或构建配置变化后重新跑抖音编译/预览。
- 里程碑：灰盒、P0、RC 三个节点必须干净克隆复验。

## 验收

- 纯 TypeScript 核心可独立测试。
- Cocos 与抖音构建通过。
- 接口变更同步 data-contracts、测试与 changelog。
