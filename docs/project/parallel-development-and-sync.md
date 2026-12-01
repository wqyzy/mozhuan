---
title: 多窗口并行开发与项目级同步规范
status: active
owner: AI
created: 2026-12-01
updated: 2026-12-01
source: AGENTS.md、文档管理制度、版本管理、协作规范与当前自动化现状
tags: [parallel, multi-window, sync, conflict, workflow]
---

# 多窗口并行开发与项目级同步规范

> 外部 worktree/clone 必须先登记到 [外部工作树登记](external-worktrees.md)，并满足本文的写入、备份、集成与清理规则。

## 1. 推荐的三窗口模式

| 窗口 | 职责 | 建议分支 | 可写范围 |
|---|---|---|---|
| A | 剧情/文本修改 | `feature/story-*` | `docs/design/stories/`、文本资产、剧情分析 |
| B | 游戏逻辑/功能开发 | `feature/gameplay-*` | `game/` 逻辑代码、`tests/`、工程/验证文档 |
| C | 技术深度调研 | `feature/research-*` | `docs/research/`、`deep-research-reports/`、source-manifest |

- 三个窗口应使用**独立 worktree 或独立 clone**，各自切到不同 feature 分支。
- Cocos 场景、Prefab、动画、.meta 仍必须串行，由主集成者统一写入。
- 主集成者负责合并到 main、跑全量门禁、更新 STATUS/INDEX/任务板。
- 如果三个窗口共用同一个工作目录，则只能串行写文件，不能视为安全并行。

## 2. 一天会生成哪些结果

### 剧情窗口

- 新故事版本包：`docs/design/stories/furnace-fire/versions/v0.x/`
- 版本内容：meta、story-bible、episode、characters、props、locations、changelog、review。
- 重大修改：diff 或 migration-map。
- 剧情分析：`docs/design/analysis/YYYY-MM-DD-主题.md`。
- 文本资产变化：对应内容层文档或配置。
- 同步入口：INDEX、stories/README、design/README、STATUS、decision-log、risk-register、任务板。

### 游戏窗口

- 代码与引擎资源：`game/`。
- 自动测试：`tests/`。
- 工程文档：`docs/engineering/`。
- 验证证据：`docs/validation/`。
- 临时构建：`game/build/`（生成目录，不提交）。
- 正式发布包：`builds/`（按版本归档；当前 .gitignore 默认忽略，需按发布流程显式处理）。
- 如果改变玩法规则：新建 GDD 版本，不直接覆盖 active/accepted。
- 同步入口：INDEX、STATUS、decision-log、risk-register、任务板。

### 深度调研窗口

- 原始下载、脚本、中间产物：`_temp/`。
- 完整报告、evidence、citations、review：`deep-research-reports/<日期>-<主题>-<ID>/`。
- 决策用摘要：`docs/research/tech-stack/` 或 platform/competitor/market/competition。
- 来源登记：`docs/research/source-manifest.md`。
- 如果结论改变项目决策：追加 decision-log、更新风险、修订受影响技术文档。

### 主集成者当天收尾

- 合并 feature 分支到 main。
- 运行 validator、测试、Cocos 构建、抖音编译/预览。
- 更新 STATUS、INDEX、任务板、决策、风险、验证记录。
- 提交、推送、重要节点打标签。
- 触发或等待每日自动备份。

## 3. 文件存储规则

- 正式结论进 `docs/`。
- 完整外部报告进 `deep-research-reports/`。
- 原始素材与授权进 `assets-source/`。
- 临时抓取与调试进 `_temp/`。
- 生成构建进 `game/build/`；发布归档进 `builds/`。
- 证据索引进 `docs/validation/`，不要把无说明截图堆进正式目录。

## 4. 与旧文档冲突时怎么处理

### 剧情/GDD

1. 不覆盖 active/accepted 版本。
2. 新建修订号或次版本。
3. 写 changelog；重大变化写 diff/migration-map。
4. 旧版本标 superseded/archived，保留追溯。
5. 更新 INDEX 与兼容矩阵。

### 调研/技术文档

1. 原始完整报告保持字节一致，不改写。
2. 新增日期型调研摘要，写明研究问题、来源、版本、结论强度与限制。
3. 在 source-manifest 登记新文档与旧文档关系。
4. 在 decision-log 记录“冲突点、证据、最终决策”。
5. 更新受影响技术文档，并在文首标注“已被哪份新文档的哪一节取代”。
6. 新增风险或更新风险状态。
7. 不静默删除旧文档，不把新调研直接写成既成事实。

### 代码与文档冲突

- 同一提交或同一集成批次修正文档。
- 无法同批修正时，创建明确任务并在 STATUS 标记。
- validator 能查链接、frontmatter、Git 跟踪和当前指针，**不能自动判断语义矛盾**。

## 5. 同步自动化现状

| 工作 | 当前是否自动 | 说明 |
|---|---|---|
| 每日 D 盘备份 | 是 | Windows 计划任务每天 23:30 |
| Git fetch/pull/push | 否 | 由 Agent 或用户执行 |
| STATUS/INDEX/任务板更新 | 否 | 由 Agent 按规则执行 |
| validator 运行 | 否 | 无 Git hook / CI，需手动或 Agent 调用 |
| 语义冲突发现 | 否 | 需人工或 Agent 审查 |
| 新窗口读取最新进展 | 半自动 | AGENTS 由 Harness 注入，但 STATUS/任务板需窗口主动读取 |

## 6. 新窗口如何保证知道最新进展

1. 每个会话第一步运行 `scripts/start-session.ps1`。
2. 脚本执行 git fetch、main 干净时 pull、validator，并打印 STATUS、未完成任务和最近提交。
3. Agent 再读 INDEX、当前版本 meta 和任务板。
4. 每个会话结束必须更新 STATUS 并推送。
5. 主集成者合并后最后更新 STATUS，确保“现在时”唯一。

## 7. 强制规则

- 不在 main 直接开发。
- 不并行写同一文件或同一 Cocos 资产。
- 不把聊天记录当唯一记录。
- 不在未验证时标记完成。
- 不自动删除或迁移旧文档。
- 不把备份、Git 同步或 validator 描述为全自动。
