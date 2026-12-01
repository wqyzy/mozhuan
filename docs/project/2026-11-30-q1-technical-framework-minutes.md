---
title: 问题 1 讨论纪要：技术框架与并行协作
status: active
owner: AI
created: 2026-11-30
updated: 2026-12-01
source: 2026-11-29 至 2026-11-30 开发前讨论
tags: [meeting-minutes, q1, technical-framework, architecture]
---

# 问题 1 讨论纪要：技术框架与并行协作

## 问题定义

明确使用什么技术框架、不同框架适合做什么；结合“剧情打砖块、逻辑用代码、暂不使用生图素材”的需求，确认技术路线，并判断纯技术侧能否拆分多个方向并行推进。

## 当前状态

**方向已基本收口，执行细节待开发环境阶段验证。**

- 已确认主运行层、创作方式、平台边界和并行原则；
- 尚未锁定 Cocos/抖音开发者工具/Node/TypeScript 确切版本；
- 尚未验证账号、AppID、真机和插件授权；
- 尚未定义最终接口契约与集成频率。

## 已讨论问题与答复

| 问题 | 用户答复 | 状态 |
|---|---|---|
| “纯代码开发”的具体含义 | B：玩法逻辑用代码，场景/UI/动画允许 Cocos 编辑器配置 | 暂定，MVP 验证 |
| 首版平台能力边界 | A：完全本地单机，不接后端、账号、云存档、广告和支付 | 已确认 |
| 编辑器 UI 与代码 UI 的区别 | 已解释两种方式的产出、协作、测试、性能与适用场景 | 已形成共识 |
| AI 如何操作 Cocos 编辑器 | MCP 可辅助操作，但为第三方能力，不作为唯一依赖 | 已形成共识 |
| 人是否只参与验收 | AI 负责生产与验证；人负责方向、授权、真机验收和最终提交 | 已形成共识 |
| 技术侧能否并行 | 逻辑模块可并行；编辑器资产单写入者；先契约后集成 | 已形成原则 |

## 当前技术决策

- 主运行层：Cocos Creator 3.8.x + TypeScript + bytedance-minigame；
- 玩法逻辑：纯 TypeScript，与渲染层解耦；
- 场景、UI、动画：允许 Cocos Creator 编辑器配置；
- 编辑器自动化：MCP 可选，不作为项目唯一依赖；
- 平台边界：本地单机，仅使用触摸、生命周期、音频、本地存储等基础能力；
- 不接：后端、账号、云存档、广告、支付。

## 框架候选结论

| 方案 | 结论 |
|---|---|
| Cocos Creator 3.8.x | 主运行层 |
| Phaser 3 | 仅可做 Web 玩法实验，不作为抖音交付主路径 |
| Godot 4 | 仅作对照，不纳入主路径 |
| 纯 Canvas/TS | 用于平台基线理解，不直接承担完整项目 |

## 并行工作模型

| 工作流 | 可并行性 | 说明 |
|---|---|---|
| 玩法核心 | 可并行 | 挡板、球、砖块、碰撞、计分、状态机 |
| 剧情系统 | 可并行 | 剧情节点、条件、变量、章节推进 |
| 内容数据 | 接口定后可并行 | 对话、Episode、关卡布局 |
| UI/动画 | 部分并行 | 按场景、预制体、动画文件分配写入者 |
| 平台适配 | 部分并行 | 生命周期、触摸、音频、存储 |
| 测试工具 | 可并行 | 自动测试、模拟、截图、验收脚本 |
| 最终集成 | 串行 | 构建、真机、验收 |

## 待确认与待验证

1. Cocos Creator 3.8.x 的确切稳定版本；
2. 抖音开发者工具、Node/TypeScript、基础库版本；
3. 抖音账号、AppID、真机和插件授权；
4. 最终接口契约：GameState、GameCommand、GameEvent、StoryNode、PlatformPort；
5. MCP 在实际项目中的稳定性与回退方案；
6. 多会话集成频率、冲突处理和验收方式。

## 下一步

在 GDD v0.1 完成后进入环境验证：锁定版本、安装引擎、创建空项目、完成编辑器与抖音构建冒烟测试，并验证一条最小代码链路。

## 本问题不包含

- Episode 剧情内容、玩法细节和 MVP 范围，归问题 3；
- 开发准备度检查，归问题 2；

## 2026-12-01 收口补充

- 主栈锁定 Cocos Creator 3.8.8 + TypeScript + bytedance-minigame。
- v0.4 已定义 GameState、GameCommand、GameEvent、SaveData 与 PlatformPort 草案，见 [data-contracts.md](../design/game-design/versions/v0.4/data-contracts.md)。
- 逻辑/表现分离、编辑器资产单写入者、service 适配层保持不变。
- 正式 game/ 工程、Cocos 构建与抖音模拟器编译已验证。
- 接口契约、MCP 回退链与集成频率已写入 [interface-contract.md](../engineering/interface-contract.md) 和 [collaboration-model.md](../engineering/collaboration-model.md)。
- 结论：Q1 闭环。
- 跨会话备份、回滚和项目管理制度，归问题 4。
