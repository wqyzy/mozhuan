---
title: 工作区干净基线与回滚演练验收
status: accepted
owner: AI
created: 2026-11-30
updated: 2026-11-30
source: 实际 Git 克隆、validator 与 revert 演练
tags: [validation, git, baseline, rollback]
---

# 工作区干净基线与回滚演练验收

## 验收范围

- 根目录治理与忽略规则；
- 主题分批提交；
- 干净克隆后的 validator；
- revert 与恢复后的 validator。

## 提交基线

| 提交 | 内容 |
|---|---|
| 77af005 | chore: harden workspace governance and status tracking |
| 3e7e77f | docs: record retention research and compliance evidence |
| 258bfd5 | docs: finalize versioned design and pre-development decisions |
| ea4c652 | docs: align engineering validation and operations baseline |

## 验收结果

| 检查 | 结果 |
|---|---|
| 工作区 validator | 通过：35 个必需目录、72 个必需文件、12 个授权根目录 |
| gitignore | deep-research-reports/**/repos/ 已忽略 |
| 嵌入仓库告警 | git add dry-run 无 embedded git repository 告警 |
| 干净克隆 | 通过：首轮 clone 后 validator 为 35/71/12 |
| 最终复验 | 通过：更新到 e4f019b 后 validator 为 35/72/12 |
| revert 演练 | 通过：revert ea4c652 后 validator 通过 |
| 恢复提交 | 通过：reapply 后 validator 通过，工作树干净 |

## 结论

当前提交构成可克隆、可校验、可回滚的干净基线。研究目录中的 9 个嵌入仓库未进入 Git；终稿、证据子集和引用保持可追踪。
