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
- 远程 main：`58f4d7fbbf4ec6e9446a3f8d45924c097db6b047`。
- 远程标签：`baseline-2026-12-01`、`furnace-fire-baseline-v0.1`。
- 基线提交：`80d5316 feat: establish furnace-fire executable baseline`。
- 基线标签：`furnace-fire-baseline-v0.1`。
- 最终干净克隆 validator：通过（42 目录 / 112 文件 / 13 根目录）。

## 设计基线

- 故事：furnace-fire v0.1 / active。
- GDD：game-design v0.4 / active。
- 用户于 2026-12-01 确认核心契约与 P0/P1/P2 分层。
- 核心契约、P0/P1/P2、订单、质量、定价、炉具、羁绊、失败结算、数据契约已落盘。
- INDEX、STATUS、README、决策、风险、来源与任务板已同步。
- 旧 v0.3 与 shadow-puppet-apprentice v0.2 标 superseded。

## 文档门禁

- validator 增加 frontmatter、相对链接、Git 跟踪和当前基线指针检查。
- 修复 9 处相对链接错误。
- 历史评审文档补 frontmatter。
- 外部字节保真归档继续豁免 frontmatter 与链接检查。
- 四大问题收口后，增强 validator 通过：42 个必需目录 / 121 个必需文件 / 13 个授权根目录；frontmatter、相对链接、Git 跟踪与当前基线指针均通过。

## Cocos 编辑器

- 引擎：Cocos Creator 3.8.8，exe 版本实测一致。
- 正式工程：`game/`。
- Main 2D 场景：已创建。
- 编辑器冒烟：进程保持运行，窗口标题 `Untitled - furnace-fire - Cocos Creator 3.8.8`，项目 temp 目录生成。
- 结论：编辑器环境通过。

## 抖音构建

- 正确 Cocos 平台 ID 为 `bytedance-mini-game`。
- Debug 空构建完成，日志显示 `build Task (bytedance-mini-game) Finished`。
- 产物：`game/build/bytedance-mini-game/`，包含 game.js、game.json、project.config.json、application.js、engine-adapter.js、web-adapter.js 与引擎/资源文件。
- Debug 包：32 个文件，5,890,245 字节（约 5.62MB）。
- 构建进程退出码为 36，但构建日志明确完成且产物齐全；stderr 仅有默认参数警告。
- Release 复验产物同为 32 个文件、约 5.62MB；若全部作为主包则超过 ≤4MB 门禁，需裁引擎模块或分子包。
- 已通过 `scripts/prepare-bytedance-build.ps1` 将原生项目的正式 AppID `tt92ade4100cde33e202` 写入构建产物。

## 自动备份

- 脚本：`scripts/backup-workspace.ps1`。
- 备份目录：`D:\ccproject\douyin-minigame-competition-backups`。
- 保留策略：30 天。
- Windows 计划任务：`DouyinMinigameCompetition-DailyBackup`，每天 23:30。
- 首次备份：成功，robocopy exit 1（有文件复制，无失败）。

## 恢复演练

- 源备份：`D:\ccproject\douyin-minigame-competition-backups\2026-12-01-125716`。
- 恢复提交：`ce39b158b4780b81deefaf106fa9138e05653398`。
- 恢复后 validator：42 目录 / 120 文件 / 13 根目录，通过。

## 待办

- 用户扫描预览二维码，完成首次真机验证。
- 主包 ≤4MB 优化（当前 debug/release 产物均约 5.62MB）。
- 替换正式 AppID，完成抖音编译、预览、真机。
- 建立 TRAE 证据链。
