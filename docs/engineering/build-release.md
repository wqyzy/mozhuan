---
title: 构建与发布流程
status: draft
owner: AI
created: 2026-11-29
updated: 2026-11-29
source: 项目内部
tags: [engineering, release]
---

# 构建与发布流程

## 当前状态

待 Cocos 工程初始化后补充实际命令和输出目录。

## 最低流程

1. 确认引擎版本和目标平台。
2. 运行静态检查和自动测试。
3. 编辑器内完成核心玩法回归。
4. 构建 bytedance-minigame。
5. 检查 game.js、game.json、project.config.json。
6. 检查主包/总包体积和资源完整性。
7. 导入抖音开发者工具。
8. 真机验证触摸、生命周期、音频、安全区和性能。
9. 归档构建、校验和与验证记录到 builds/。
