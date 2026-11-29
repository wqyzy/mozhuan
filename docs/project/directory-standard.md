---
title: 目录与文件归属规范
status: active
owner: AI
created: 2026-11-29
updated: 2026-11-29
source: 项目内部
tags: [directory, standard]
---

# 目录与文件归属规范

## 根目录

只允许以下全局文件和功能目录：

- 文件：AGENTS.md、README.md、CLAUDE.md、GEMINI.md、.gitignore
- 目录：.workbuddy/、docs/、game/、assets-source/、builds/、scripts/、tests/、tools/、_temp/、_archive/

## 目录职责

| 目录 | 存放内容 | 禁止存放 |
|---|---|---|
| docs/project | 比赛、流程、技术栈、路线、决策、风险 | 原始大文件、构建产物 |
| docs/design | GDD、玩法、关卡、经济、UI/UX | 未授权素材、临时截图 |
| docs/engineering | 架构、规范、构建、性能 | 游戏运行时代码 |
| docs/validation | 测试计划、验收、试玩证据索引 | 无说明的截图堆 |
| docs/research | 调研、来源、竞品、技术笔记 | 未标注来源的结论 |
| docs/operations | 提交、发布、比赛运营 | 代码和原始素材 |
| docs/templates | 可复用文档模板 | 一次性任务文档 |
| game | Cocos Creator 工程与引擎内资源 | 外部授权原件、比赛材料 |
| assets-source | 外部原始素材、授权证明、资产台账 | 引擎可直接导入的散落文件 |
| builds | 导出包、提交版本、校验和 | 临时编译缓存 |
| scripts | 工作区校验、构建辅助、自动化 | 一次性脚本 |
| tests | 引擎外自动测试与验收脚本 | 临时日志 |
| tools | 第三方工具、本地工具说明 | 项目业务代码 |
| _temp | 临时抓取、转换、调试文件 | 正式交付物 |
| _archive | 用户确认后的归档内容 | 未确认迁移的文件 |

## 文件归属判断

1. 是否为用户原始素材？是 → assets-source，并登记来源和许可。
2. 是否是长期设计结论？是 → docs/design。
3. 是否是技术调研或外部资料？是 → docs/research。
4. 是否是可运行代码或引擎资源？是 → game。
5. 是否是可提交构建？是 → builds。
6. 是否是一次性中间产物？是 → _temp。
7. 拿不准时先放 _temp，并在任务结束时询问归属。

## 命名规范

- 日期型文档：YYYY-MM-DD-主题.md
- 长期文档：稳定英文短名，如 tech-stack.md
- 素材：类型_主题_来源_日期，如 sfx_jump_self_20261129.wav
- 构建：v版本号_日期_平台，如 v0.1.0_20261129_bytedance-minigame
- 禁止使用“最终版”“最终版2”“new”“tmp”作为正式文件名。
