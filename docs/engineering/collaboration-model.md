---
title: 多会话协作与 MCP 回退规范
status: active
owner: AI
created: 2026-12-01
updated: 2026-12-01
source: AGENTS.md、Q1 技术框架纪要与当前 Git/IDE 链路
tags: [engineering, collaboration, mcp, fallback, integration]
---

# 多会话协作与 MCP 回退规范

## 写入权

- Cocos 场景、Prefab、动画、.meta 同一时刻单写入者。
- 逻辑代码按模块并行，禁止同时修改同一文件。
- 子 Agent 不直接写 main，由主 Agent 集成。
- 单用户默认不使用 worktree，编辑器资产保持串行。

## 三窗口并行模式

- 剧情、游戏逻辑、技术调研分别使用独立 worktree/clone 与 feature 分支。
- 主集成者统一合并 main，Cocos 资产串行写入。
- 同一工作目录不能同时 checkout 三个分支；共用目录时只能串行写文件。
- 详细输出与冲突处理见 [多窗口并行开发与项目级同步规范](../project/parallel-development-and-sync.md)。

## 分支与集成

- main：唯一稳定基线。
- 新功能：`feature/*`。
- WIP 可提交到 feature 分支，不进入 main。
- 每个可测试增量提交一次；至少每日集成。
- 集成前运行 validator、核心测试、构建与平台编译。

## MCP 定位

MCP 是编辑器自动化辅助，不是项目唯一依赖。

## 回退链

1. MCP 不可用 → 使用 Cocos Creator 手动编辑器操作。
2. 编辑器自动化不可用 → 使用文件级 TypeScript 与场景配置。
3. Cocos CLI 构建不可用 → 使用编辑器构建面板。
4. 抖音 CLI 不可用 → 使用抖音开发者工具界面编译/预览。
5. 任何回退都必须保存截图、日志或构建产物作为证据。

## 冲突处理

- 同一资产冲突时，以最后已知良好提交为准。
- 不强制 reset 共享 main；使用 revert 保留历史。
- 冲突资产由主 Agent 单独处理，其他会话停止写入。

## 完成定义

- 代码与资产落到规定目录。
- 自动测试、构建或人工验证完成。
- 证据路径可追溯。
- INDEX、STATUS、决策、风险与任务板同步。
