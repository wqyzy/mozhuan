---
title: 技术栈与版本锁定
status: active
owner: AI
created: 2026-11-29
updated: 2026-12-01
source: 本机环境实测、Cocos 临时项目冒烟与 game-design v0.4
tags: [tech-stack, version, cocos, typescript]
---

# 技术栈与版本锁定

## 主栈

| 项目 | 选择 | 版本 | 状态 |
|---|---|---|---|
| 游戏引擎 | Cocos Creator | 3.8.8 正式版 | 已安装、已登录、编辑器冒烟通过 |
| 安装路径 | Windows | `D:\Cocos\CocosCreator-v3.8.8` | exe 版本实测 3.8.8 |
| 官方下载入口 | Cocos Dashboard | https://www.cocos.com/creator-download | 已记录 |
| 脚本语言 | TypeScript | 跟随 Cocos Creator 3.8.8 | 正式工程 strict=true；构建时确认编译器版本 |
| 脚本工具链 | Node.js / npm | 22.19.0 / 10.9.3 | 已安装 |
| 目标平台 | 抖音小游戏 | bytedance-mini-game | 构建、CLI、模拟器编译与预览通过；真机待验证 |
| 版本控制 | Git | 本机版本待记录 | main；检查点 2bf0308；远程待配置 |
| 物理 | Cocos 2D 内置物理 | 跟随引擎 | 待正式工程确认 |
| UI | Cocos UI | 跟随引擎 | 允许编辑器配置 |
| 后端/云 | 不使用抖音云 | 不适用 | MVP 本地单机 |
| 抖音原生项目 | 空白模板 | 工具版本待记录 | 已创建于 `魔砖/`，AppID 已配置，竖屏 |

## MVP 构建实测（2026-12-01）

- 工作树：`D:/ccproject/douyin-minigame-competition-mvp`，分支 `feature/mvp-framework`。
- 引擎模块：仅保留 2D、Graphics、UI、RichText、动画与自定义渲染管线；关闭 3D、物理、Spine、视频、WebView、TiledMap 等未使用模块。
- Release 主包：1,852,441 字节（约 1.77MiB），总包同值，满足主包 ≤4MiB、总包 ≤20MiB。
- 音频：抖音适配器使用 Web Audio 合成短音，不依赖外部 mp3；BGM 后置。
- 验证记录：[MVP 候选版验证记录](../validation/2026-12-01-mvp-candidate-validation.md)、[核心规则修复验证记录](../validation/2026-12-01-core-rules-repair-validation.md)。

## 辅助栈

- 抖音官方 JavaScript/Canvas：平台基线理解。
- Phaser 3：仅 Web/H5 玩法实验。
- Godot 4：仅 PC/Web 对照。

## 创作方式

- 玩法逻辑：TypeScript，与渲染层解耦。
- 场景、UI、动画：允许 Cocos Creator 编辑器配置。
- 编辑器资产同一时刻单写入者。
- MCP 可选，不作为唯一依赖。

## 版本记录规则

- 安装前记录版本、下载 URL、OS 和选择理由。
- 升级前记录差异并回归。
- 官方文档对应当前版本。

## 本机启动注意事项

- DSH 会话带有 `ELECTRON_RUN_AS_NODE=1`，启动 Cocos 前需仅在子进程中移除。
- 直接运行 Creator 首次会提示 Dashboard；使用 `--project <路径>` 打开项目。
- 当前本机有多个 Cocos 进程，正式构建前需关闭占用项目日志的编辑器窗口。
