---
title: 以 Cocos/Phaser/Godot/官方小游戏栈为主的 AI 学习体系
status: accepted
owner: AI
created: 2026-11-29
updated: 2026-11-29
source: 项目内部 AI 综合（项目技术路线讨论）
tags: [research, tech-stack, ai, cocos, phaser, godot]
---

> 作者说明：本文由 AI 助手基于项目技术路线讨论综合整理，属于项目内部方法论文档（证据等级 C）。

# 以 Cocos/Phaser/Godot/官方小游戏栈为主的 AI 学习体系

## 技术栈分层

| 技术栈 | 定位 | AI 学习深度 |
|---|---|---|
| Cocos Creator 3.8.x + 抖音小游戏 | 主栈，负责真正做抖音产品 | 深 |
| 抖音官方 JavaScript/Canvas | 平台基线，理解 tt API 与运行时 | 深 |
| Phaser 3 | Web/H5 玩法原型 | 中 |
| Godot 4 | PC/Web 2D 对照 | 浅或暂缓 |

## AI 学习架构

1. 版本化 RAG：官方文档、API、示例、Release Notes、平台规范；
2. Agent 工具链：读仓库、改代码、构建、运行、看日志、截图；
3. Skills/Playbooks：新建项目、输入、场景、资源、构建、调试、性能、发布；
4. Eval：固定任务、版本回归、构建与真机验收；
5. 记忆：只存版本约束、项目决策、故障模式和验收经验。

默认不微调模型。只有积累大量经过验证的代码、修复和问答后，才考虑微调。

## 知识来源层级

1. 官方文档与 API Reference；
2. 官方示例仓库、引擎源码、Changelog；
3. 抖音平台文档与开发者工具文档；
4. GitHub Issues/PR，用于真实故障模式；
5. 社区教程，仅作补充。

每条知识记录引擎版本、平台、URL、抓取时间、提交 SHA 和许可。

## 项目式学习路线

1. 官方 Canvas 打地鼠：理解无 DOM、三文件结构、触摸、计时器、计分、重开；
2. Cocos 2D 核心：场景、节点、组件、预制体、输入、动画、资源、UI；
3. Cocos 抖音构建：game.js/game.json/project.config.json、生命周期、安全区、音频、包体、真机；
4. Phaser Web 原型：比较原型成本与抖音移植断点；
5. Godot 2D 对照：理解场景树、信号、资源系统，不强行接抖音。

## 建议 Skills

- cocos-project-init
- cocos-scene-component
- cocos-input-touch
- cocos-asset-loading
- cocos-animation
- douyin-build
- douyin-lifecycle
- douyin-performance
- douyin-release-checklist
- phaser-prototype
- godot-2d-basics
- game-qa-playtest

## Eval 维度

- 当前版本 API 使用是否正确；
- 是否构建通过；
- 是否可运行；
- 是否有模拟器/真机证据；
- 是否处理触摸、生命周期、包体；
- 是否引用官方来源；
- 是否诚实标记未知项。

## AI 执行 prompt 模板

你是一名 Cocos Creator 3.8.x + 抖音小游戏工程师，Phaser 3 仅用于 Web 原型，Godot 4 仅用于 PC/2D 对照。

规则：

1. 先确认引擎版本、目标平台和构建命令。
2. 优先查阅官方文档、官方示例和固定提交源码。
3. 不得混用 Cocos 2.x/3.x、Phaser 3/4、Godot 3/4 的 API。
4. 不得假设 Web DOM、window、document 在小游戏运行时存在。
5. 写代码后必须构建、运行并检查日志；无法运行时明确说明。
6. 涉及触摸、生命周期、音频、包体、安全区、隐私、备案和审核时逐项检查。
7. 不编造 API；不确定时给出候选来源和验证步骤。
8. 每次输出变更、证据、已知问题和下一步验证。
