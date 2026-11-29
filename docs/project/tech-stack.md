---
title: 技术栈与版本锁定
status: draft
owner: AI
created: 2026-11-29
updated: 2026-11-29
source: 项目内部
tags: [tech-stack, version]
---

# 技术栈与版本锁定

## 主栈

| 项目 | 选择 | 版本 | 状态 |
|---|---|---|---|
| 游戏引擎 | Cocos Creator | 3.8.x，确切版本 TBD | 待安装 |
| 脚本语言 | TypeScript | 跟随 Cocos Creator | 待确认 |
| 目标平台 | 抖音小游戏 | bytedance-minigame | 待验证 |
| 版本控制 | Git | 本机版本 TBD | 待初始化 |
| 物理 | Cocos 2D 内置物理 | 跟随引擎 | 待确认 |
| UI | Cocos UI | 跟随引擎 | 待确认 |

## 辅助栈

| 项目 | 用途 | 限制 |
|---|---|---|
| 抖音官方 JavaScript/Canvas | 理解平台运行时和最小原型 | 不作为复杂工程主栈 |
| Phaser 3 | Web/H5 玩法原型 | 不能直接视为抖音包 |
| Godot 4 | PC/Web 2D 对照 | 非抖音主路径 |

## 版本记录规则

- 安装前记录版本、下载 URL、操作系统和选择理由。
- 不得在未记录的情况下升级引擎或平台 SDK。
- 每次升级后运行回归清单，并记录不兼容项。
- 官方文档链接必须对应当前版本。

## 当前待确认

1. Cocos Creator 3.8 的具体稳定版本。
2. 抖音开发者工具版本。
3. Node/TypeScript 工具链版本。
4. 美术与音频生产工具。
5. 是否需要后端服务；默认不需要。
