---
title: 开发者上手指南与每日工作流
status: active
owner: AI
created: 2026-12-01
updated: 2026-12-01
source: AGENTS.md、STATUS、任务板、工程契约与当前工具链
tags: [onboarding, workflow, handoff, daily, developer]
---

# 开发者上手指南与每日工作流

> 适用对象：第一次接手本项目的开发者或 AI 会话。只看本文件即可完成“开始开发”和“当天收尾”，细节规则仍以 AGENTS.md 与各专题文档为准。

## 1. 项目当前状态

- 四大问题已闭环，项目处于开发执行期。
- 当前基线：`furnace-fire v0.1 + game-design v0.4 active`。
- `main` 是唯一稳定基线。
- `feature/graybox-wip` 是未完成灰盒，不可直接合并。
- 当前 Backlog 见 [任务板](<../../.trae/specs/bootstrap-douyin-minigame-competition-entry/tasks.md>)。

## 2. 第一次接手

### 2.1 获取仓库

```powershell
git clone https://github.com/wqyzy/mozhuan.git
cd mozhuan
git switch main
git pull --ff-only
```

### 2.2 必读顺序

1. [AGENTS.md](<../../AGENTS.md>)
2. [README.md](<../../README.md>)
3. [STATUS.md](<STATUS.md>)
4. [目录规范](<directory-standard.md>)
5. [文档管理制度](<document-management.md>)
6. [设计总索引](<../design/INDEX.md>)
7. [v0.4 核心契约](<../design/game-design/versions/v0.4/core-contract.md>)
8. [P0/P1/P2 范围](<../design/game-design/versions/v0.4/scope.md>)
9. [任务板](<../../.trae/specs/bootstrap-douyin-minigame-competition-entry/tasks.md>)
10. [工程接口契约](<../engineering/interface-contract.md>)
11. [协作与 MCP 回退](<../engineering/collaboration-model.md>)

### 2.3 环境

- Cocos Creator 3.8.8：`D:\Cocos\CocosCreator-v3.8.8`
- Node.js 22.19.0 / npm 10.9.3
- 抖音开发者工具 V4.5.7：`D:\抖音开发者工具\@bytedminiprogram-ide`
- 抖音 CLI：`D:\抖音开发者工具\@bytedminiprogram-ide\resources\douyin-ide-skill\douyinide.cmd`
- Git 远程：`origin -> https://github.com/wqyzy/mozhuan.git`

### 2.4 基线检查

```powershell
& .\scripts\validate-workspace.ps1
git status --short --branch
```

期望：validator `ok: true`，工作树干净。

## 3. 每天开始

用户说“开始今天的游戏开发”或“开始今天的开发”时，自动执行开工准备。

1. **运行每日开工脚本**：`& .\scripts\start-day.ps1`；它会调用会话启动脚本，并额外检查风险、待办、构建、抖音工具和记忆状态。
2. **读现在时**：STATUS、任务板、decision-log 末尾、risk-register。
3. **确认版本**：furnace-fire v0.1 + game-design v0.4；不要把旧皮影文档当基线。
4. **检查工作树**：保留未提交改动，不覆盖他人文件。
5. **选一个任务**：写清验收标准和证据路径。
6. **建功能分支**：`git switch -c feature/<短名>`。
7. **确认写入权**：Cocos 场景/Prefab/动画/.meta 同一时刻单写入者。
8. **跑基线门禁**：validator；涉及逻辑时跑核心测试；涉及平台时跑构建/编译。

## 4. 每天开发中

- 一次只做一个可验收增量。
- 先写验收，再实现，再验证。
- 玩法逻辑与表现分离；平台 API 走 service/adapter。
- 不提交密钥、Cookie、Token、个人信息和未授权素材。
- 新想法先进入候选池，不直接扩大 P0。
- 需要删除、迁移、发布、平台授权时先问用户。
- TRAE 证据从当天开始保存，规范见 [TRAE 证据留痕](../operations/trae-evidence/README.md)。

## 5. 每天结束

用户说“结束今天的开发工作”或“结束今天开发”时，自动执行阶段收尾。

1. **运行每日收尾脚本**：`& .\scripts\end-day.ps1`；它会检查工作区、汇总今日提交、列出未跟踪文件与清理候选，但不会删除任何文件。
2. **保存证据**：日志、截图、录屏、构建产物、试玩记录。
3. **更新文档**：设计、决策、风险、验证、任务板、STATUS。
4. **提交**：一次提交只做一件语义清晰的事。
5. **推送**：`git push origin <当前分支>`。
6. **重要节点打标签**；提交包、截图、视频、文案同版本归档。
7. **备份**：每天 23:30 自动备份到 D 盘；重要节点可手动运行 `& .\scripts\backup-workspace.ps1`。
8. **汇报四件事**：实际完成、证据路径、已知限制、下一步。

## 6. 常用命令

### Cocos 构建

```powershell
$env:ELECTRON_RUN_AS_NODE = $null
& "D:\Cocos\CocosCreator-v3.8.8\CocosCreator.exe" --project "D:\ccproject\douyin-minigame-competition\game" --build "platform=bytedance-mini-game"
& .\scripts\prepare-bytedance-build.ps1
```

### 抖音编译与预览

```powershell
$ide = "D:\抖音开发者工具\@bytedminiprogram-ide\resources\douyin-ide-skill\douyinide.cmd"
& $ide check-ide-status -c DeepSeek
& $ide open-project-window -c DeepSeek --path "D:\ccproject\douyin-minigame-competition\game\build\bytedance-mini-game" --type microgame
& $ide get-project-windows-info -c DeepSeek
& $ide simulator-compile -c DeepSeek --window-id <真实窗口ID>
& $ide preview -c DeepSeek --window-id <真实窗口ID> --show-in-ide
```

### 备份与恢复

- 手动备份：`& .\scripts\backup-workspace.ps1`
- 备份目录：`D:\ccproject\douyin-minigame-competition-backups`
- 计划任务：`DouyinMinigameCompetition-DailyBackup`，每天 23:30，保留 30 天。

## 7. 交接模板

```text
当前分支：
最后良好提交：
当前任务：
验收标准：
已完成：
证据路径：
未解决问题：
下一步：
是否需要用户操作：
```

## 8. 面向用户的沟通

- 汇报进展、风险和开发建议时，先说结论，再用普通人能听懂的中文解释影响和下一步。
- 不把代码、命令、路径、字段名或报错日志直接丢给用户。
- 技术细节只在需要执行或核验时提供，并解释用途。

## 9. Mnemon 记忆使用

- Mnemon CLI 已安装到 `D:\mnemon-cli`，数据目录为 `D:\mnemon-data`，项目 store 已创建。
- DSH 已配置 `mnemon.cliPath` 指向 D 盘包装脚本；若 Provider 尚未就绪，重启 DSH 后生效。
- 现阶段仓库文档仍是最终事实源；Memory Space 就绪后再写入长期 Insight。
- 涉及项目基线、决策、风险、备份、多窗口协作时，先用 `mnemon_document_search` 查询项目文档。
- 不把密钥、临时进度、原始聊天记录或可自行推导的仓库事实写入记忆。
- 完整 Memory Space 需先安装 `mnemon` CLI 或连接可用 Provider。

## 10. 当前注意事项

- 主包当前约 5.62MB，需优化至 ≤4MB。
- 真机稳定性、性能与完整设备矩阵待实测。
- TRAE 参赛证据链尚未开始采集。
- 灰盒 WIP 在 `feature/graybox-wip`，恢复开发前先读 WIP 设计并跑核心测试。
