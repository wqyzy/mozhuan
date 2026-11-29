---
title: 关键决策记录
status: active
owner: AI
created: 2026-11-29
updated: 2026-11-29
source: 项目内部
tags: [decision, log]
---

# 关键决策记录

## 2026-11-29：初始化比赛项目工作区

- 背景：用户准备从零基础参加抖音小游戏比赛，默认由 AI 执行。
- 决策：建立独立项目目录、文档体系、AI 工作规则和校验脚本。
- 主栈：Cocos Creator 3.8.x + TypeScript + bytedance-minigame。
- 辅助：Phaser 3 仅做 Web 原型，Godot 4 仅做对照。
- 原因：抖音主路径优先，减少引擎上下文混乱。
- 影响：后续所有设计和实现必须遵循版本锁定、证据验证和提交清单。
