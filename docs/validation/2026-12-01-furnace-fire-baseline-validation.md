---
title: furnace-fire 基线与工作区验收
status: active
owner: AI
created: 2026-12-01
updated: 2026-12-01
source: Git 检查点、增强 validator、Cocos 编辑器与构建实测
tags: [validation, baseline, furnace-fire, git, cocos]
---

# furnace-fire 基线与工作区验收

## Git 检查点

- 提交：`2bf0308 chore: checkpoint pre-development docs and native baseline`。
- 标签：`baseline-2026-12-01`。
- 干净克隆：通过。
- 克隆后 validator：37 目录 / 84 文件 / 13 根目录。
- 私有远程：`origin -> https://github.com/wqyzy/mozhuan.git`，已推送。
- 远程 main：`12cfd6469fe64246bc54f067ff95694eb28fa2f6`。
- 远程标签：`baseline-2026-12-01`、`furnace-fire-baseline-v0.1`。
- 基线提交：`80d5316 feat: establish furnace-fire executable baseline`。
- 基线标签：`furnace-fire-baseline-v0.1`。
- 最终干净克隆 validator：通过（42 目录 / 112 文件 / 13 根目录）。

## 设计基线

- 故事：furnace-fire v0.1 / draft。
- GDD：game-design v0.4 / draft。
- 核心契约、P0/P1/P2、订单、质量、定价、炉具、羁绊、失败结算、数据契约已落盘。
- INDEX、STATUS、README、决策、风险、来源与任务板已同步。
- 旧 v0.3 与 shadow-puppet-apprentice v0.2 标 superseded。

## 文档门禁

- validator 增加 frontmatter、相对链接、Git 跟踪和当前基线指针检查。
- 修复 9 处相对链接错误。
- 历史评审文档补 frontmatter。
- 外部字节保真归档继续豁免 frontmatter 与链接检查。
- 暂存本轮文件后，增强 validator 通过：42 个必需目录 / 112 个必需文件 / 13 个授权根目录；frontmatter、相对链接、Git 跟踪与当前基线指针均通过。

## Cocos 编辑器

- 引擎：Cocos Creator 3.8.8，exe 版本实测一致。
- 正式工程：`game/`。
- Main 2D 场景：已创建。
- 编辑器冒烟：进程保持运行，窗口标题 `Untitled - furnace-fire - Cocos Creator 3.8.8`，项目 temp 目录生成。
- 结论：编辑器环境通过。

## 抖音构建

- 首次正式工程构建：`EPERM: game/temp/logs/project.log`，本机 Cocos 进程占用项目日志。
- 隔离副本构建：未产生可验证产物。
- 结论：**未通过**。关闭占用 game/ 的 Cocos 窗口后需重试，不宣称构建成功。

## 待办

- 用户确认 v0.4 核心默认值。
- 配置 GitHub 私有远程并推送。
- 修复 douyinide CLI，完成抖音编译、预览、真机。
- 建立 TRAE 证据链。
