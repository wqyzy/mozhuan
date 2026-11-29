---
title: 工程架构
status: draft
owner: AI
created: 2026-11-29
updated: 2026-11-29
source: 项目内部
tags: [engineering, architecture]
---

# 工程架构

## 当前状态

Cocos 工程尚未初始化。待 game/ 目录生成后补充真实目录结构和模块边界。

## 建议分层

- bootstrap：启动、平台检测、全局配置
- scenes：场景切换与场景生命周期
- gameplay：核心玩法、状态机、规则
- ui：界面、弹窗、HUD
- services：音频、存储、平台 API、广告
- data：配置表、关卡、经济参数
- common：工具、事件、对象池

## 约束

- 场景脚本不直接堆满所有逻辑。
- 平台 API 通过 service 层隔离，便于测试和替换。
- 配置数据与代码分离。
- 不在 update 中频繁创建对象或触发 GC。
