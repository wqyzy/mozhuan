---
title: 外部工作树登记
status: active
owner: AI
created: 2026-12-01
updated: 2026-12-01
source: 用户确认的外部工作树合规化处理与 Git worktree 实测
tags: [project-management, worktree, backup, integration]
---

# 外部工作树登记

> 外部 worktree/clone 不是独立项目，也不是第二事实源。所有正式结论必须回到主项目 `D:/ccproject/douyin-minigame-competition` 的 `main` 分支集成。

## 1. 已登记工作树

| 路径 | 分支 | 用途 | 负责人 | 状态 | 清理条件 |
|---|---|---|---|---|---|
| `D:/ccproject/douyin-minigame-competition` | `main` | 唯一稳定基线与最终集成 | 主集成者 | active | 不清理 |
| `D:/ccproject/douyin-minigame-competition/.agents/worktrees/dsh-4d93b361-a6e5` | `docs/mvp-research-20261201` | MVP 前期调研文档与证据 | 调研会话 | active | 合并 docs 分支并验证后，经用户确认移除 |
| `D:/ccproject/douyin-minigame-competition-mvp` | `feature/mvp-framework` | MVP 框架、P0 内容与验证开发 | MVP 会话 | active | MVP 收口、合并 main、全量门禁与备份完成后，经用户确认移除 |

## 2. 强制规则

1. 新外部工作树创建前，先在本文件登记路径、分支、用途、负责人和清理条件。
2. 外部工作树必须使用 feature 或 docs 分支，禁止直接写 main。
3. Cocos 场景、Prefab、动画和 .meta 资产同一时刻只能有一个写入者。
4. 主项目 `main` 保持唯一事实源；外部工作树成果通过分支合并回 main。
5. 重要节点必须提交并推送远程，不能只留在外部文件夹。
6. 移除工作树前必须确认：分支已合并、证据已归档、备份已验证、用户已同意。

## 3. 备份覆盖

- `scripts/backup-workspace.ps1` 自动发现 `git worktree list` 中的所有关联工作树。
- 主项目内容保存在备份根目录；外部工作树保存在 `_external_worktrees/<分支名>/`。
- 每个工作树分别记录路径、分支、提交和 Robocopy 结果到 `backup-manifest.txt`。
- 生成目录 `build/`、`library/`、`temp/` 等仍不进入本地第二备份；正式发布包必须另行归档到 `builds/`。

## 4. MVP 工作树当前检查点

- 分支：`feature/mvp-framework`
- 最新提交：`83418ab docs: record overdrive remediation and release candidate`
- 标签：`mvp-vertical-slice-v0.1`
- 远程：已推送 `origin`
- 集成方式：MVP 收口后由主集成者合并 `main`，运行 validator、测试、Cocos 构建、抖音编译与真机门禁。
