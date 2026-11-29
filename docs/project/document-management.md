---
title: 文档分类与管理制度
status: active
owner: AI
created: 2026-11-29
updated: 2026-11-29
source: 项目内部
tags: [document, management]
---

# 文档分类与管理制度

## 文档分类

| 类别 | 目录 | 回答的问题 |
|---|---|---|
| 项目与比赛 | docs/project | 为什么做、做什么、如何协作、何时完成 |
| 游戏设计 | docs/design | 游戏如何被玩家体验 |
| 工程技术 | docs/engineering | 系统如何实现、构建和优化 |
| 验证验收 | docs/validation | 如何证明它可用、可玩、可提交 |
| 调研来源 | docs/research | 事实来自哪里、有哪些边界 |
| 比赛运营 | docs/operations | 如何提交、发布、复盘 |
| 模板 | docs/templates | 如何快速创建合规文档 |

## Frontmatter

正式文档必须包含：

---
title: 文档标题
status: draft
owner: AI
created: YYYY-MM-DD
updated: YYYY-MM-DD
source: 官方文档/项目内部/用户提供
tags: [tag1, tag2]
---

## 状态定义

- draft：草稿，尚未作为执行依据。
- active：当前有效，团队按此执行。
- accepted：已评审通过，作为基线。
- archived：已归档，仅用于追溯。

## 内容纪律

- 事实、假设、推断、待验证项分开写。
- 外部事实必须附 URL、抓取时间和版本。
- 不得把项目方宣传写成已验证效果。
- 不得把搜索摘要当正文。
- 重要决策写入 decision-log.md，重要风险写入 risk-register.md。
- 文档修改后同步更新 updated 日期和 README 索引。

## 调研文档专用要求

- 必须记录研究问题、范围、来源层级、抓取时间、版本、结论强度和限制。
- 事实、项目方宣称、推断和待验证项分开写。
- 完整外部报告归档时，同时保留引用清单和审查记录（如有）。
- 所有复制归档登记 source-manifest.md，包含原始路径、归档路径、归档日期和 SHA-256。
- 总结文档不得强于完整报告；完整报告中的 gap 和 partial 结论必须保留。
- 外部原始报告、引用和审查记录的归档副本保持字节一致，不强行添加 frontmatter；其元数据统一登记在 source-manifest.md。

## 审查与归档

- 设计文档在进入大规模开发前至少完成一次可执行性审查。
- 工程文档在架构或构建方式变化时同步更新。
- 验证文档必须记录环境、版本、步骤、结果和证据路径。
- 不自动删除或迁移文档；需要归档时先列清单并交用户确认。
