---
title: 目录与文件归属规范
status: active
owner: AI
created: 2026-11-29
updated: 2026-12-11
source: 项目内部
tags: [directory, standard]
---

# 目录与文件归属规范

## 根目录

只允许以下全局文件和功能目录：

- 文件：AGENTS.md、README.md、CLAUDE.md、GEMINI.md、.gitignore
- 目录：.agents/、.workbuddy/、.trae/、docs/、deep-research-reports/、game/、魔砖/、assets-source/、builds/、scripts/、tests/、tools/、_temp/、_archive/、log/

## 外部工作树

- 外部 worktree/clone 不属于项目根目录，也不是第二项目；必须先登记到 [外部工作树登记](external-worktrees.md)。
- 主项目 `main` 仍是唯一事实源；外部工作树仅用于隔离开发，成果通过 feature/docs 分支合并回 main。
- 外部工作树不得绕开项目的目录、文档、备份和验收规则。

## 外部工作树

- 外部 worktree/clone 不属于项目根目录，也不是第二项目；必须先登记到 [外部工作树登记](external-worktrees.md)。
- 主项目 `main` 仍是唯一事实源；外部工作树仅用于隔离开发，成果通过 feature/docs 分支合并回 main。
- 外部工作树不得绕开项目的目录、文档、备份和验收规则。

## 目录职责

| 目录 | 存放内容 | 禁止存放 |
|---|---|---|
| docs/project | 比赛、流程、技术栈、路线、决策、风险、项目评审 | 原始大文件、构建产物 |
| .agents | 已登记的工具工作树与隔离开发目录 | 未登记工作树、正式交付物 |
| log | 运行日志与诊断输出 | 正式验收证据、提交材料 |
| docs/project/reviews | 项目级评审计划、独立审查与裁决 | 临时截图、未归档草稿 |
| docs/design | GDD、玩法、关卡、经济、UI/UX | 未授权素材、临时截图 |
| docs/design/game-design | 核心玩法与体验的版本包 | 具体剧情文本 |
| docs/design/stories | 独立故事 ID 与剧情版本包 | 核心玩法规则 |
| docs/design/analysis | 针对具体版本的审查、试玩和比较 | 未注明版本的分析 |
| docs/design/templates | 版本、Episode、审查和变更模板 | 正式版本内容 |
| docs/engineering | 架构、规范、构建、性能 | 游戏运行时代码 |
| docs/validation | 测试计划、验收、试玩证据索引 | 无说明的截图堆 |
| docs/research/competitor | 开源项目、竞品、工具链评估 | 无来源的项目宣传 |
| docs/research/tech-stack | Cocos/Phaser/Godot/官方小游戏技术选型、AI 学习方法 | 混用版本的 API 结论 |
| docs/research/platform | 抖音平台能力、运行时、审核、合规 | 未核实平台规则 |
| docs/research/market | 用户、市场、趋势、选题调研 | 无样本的市场结论 |
| docs/research/competition | 比赛规则、评分、提交物研究 | 未经官方确认的规则 |
| deep-research-reports | 深度研究过程、evidence、review、终稿与引用 | 临时下载、缓存、无关脚本 |
| docs/operations | 提交、发布、比赛运营 | 代码和原始素材 |
| docs/templates | 可复用文档模板 | 一次性任务文档 |
| .trae/specs | 多阶段交付规范、任务和验收清单 | 与当前交付无关的临时草稿 |
| game | Cocos Creator 工程与引擎内资源 | 外部授权原件、比赛材料 |
| 魔砖 | 抖音原生空白项目与平台冒烟基线 | Cocos 正式工程、临时文件、云资源 |
| assets-source | 外部原始素材、授权证明、资产台账 | 引擎可直接导入的散落文件 |
| builds | 导出包、提交版本、校验和 | 临时编译缓存 |
| scripts | 工作区校验、构建辅助、自动化 | 一次性脚本 |
| tests | 引擎外自动测试与验收脚本 | 临时日志 |
| tools | 第三方工具、本地工具说明 | 项目业务代码 |
| _temp | 临时抓取、转换、调试文件 | 正式交付物 |
| _archive | 用户确认后的归档内容 | 未确认迁移的文件 |

## 调研子目录规范

- 每份调研必须能回答一个具体问题，并标明研究范围、来源层级、抓取时间、版本和结论强度。
- 开源项目和竞品评估进入 docs/research/competitor；引擎与技术路线进入 docs/research/tech-stack；抖音平台与合规进入 docs/research/platform；用户和市场进入 docs/research/market；比赛规则和评分进入 docs/research/competition。
- 外部完整报告复制到对应子目录，原始文件保留原路径，不移动、不删除。
- 复制归档必须在 docs/research/source-manifest.md 登记原始路径、归档路径、日期和 SHA-256。
- 总结文档与完整报告分开保存：总结用于决策，完整报告、引用和审查记录用于追溯。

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
- 来源后缀：历史日期型文档保留 `-by-trae`、`-QD-`、`-WB-` 等后缀用于追溯；新文档不再用工具名代替作者，统一在 frontmatter 的 source 和文首说明中记录真实来源与作者归属。
- 长期文档：稳定英文短名，如 tech-stack.md
- 素材：类型_主题_来源_日期，如 sfx_jump_self_20261129.wav
- 构建：v版本号_日期_平台，如 v0.1.0_20261129_bytedance-minigame
- 禁止使用“最终版”“最终版2”“new”“tmp”作为正式文件名。
