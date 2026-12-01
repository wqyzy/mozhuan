---
title: 项目开发风险与调研资料归档设计（评审对象）
status: archived
owner: AI
created: 2026-11-30
updated: 2026-12-01
source: 用户与另一 AI 的讨论
tags: [review, governance, archive, historical]
---

# 项目开发风险与调研资料归档设计（评审对象）

> 来源：用户与另一 AI 的讨论，会话 session-e668a563-16fa-4bbf-82c6-62f84cc47d6f；相关结论保存在 Mnemon Documents「抖音小游戏项目：管理体检与推进风险评估」与「调研资料冷存柜设计与协议」。

## A. 管理体检修复建议

### 写第一行代码前必须做
1. 建立 ≤100 行 STATUS.md，作为唯一“现在时”：当前阶段、四大问题状态、下一步、最后更新时间；README/roadmap/纪要改 append-only，每次会话收尾只更新它 + decision-log。
2. git 按主题分批提交固化现有改动与未跟踪工作。
3. 被取代/改造文档头部加弃用横幅；修复 tasks.md 中指向已改造文件的 Task 5.1。
4. .gitignore 增补 deep-research-reports/，至少其中 repos/。
5. 成瘾性调研显式收口，或标记“未收口，子报告不得作为结论引用”。

### 应该做
6. 升级 validate-workspace.ps1：查 frontmatter 必填字段、索引链接可达、README 状态与 INDEX 当前版本一致。
7. AGENTS.md 增加任务分级：决策/发布类走全流程，常规代码任务走轻流程。
8. 确认 Q4 治理规则：单写入者、.meta 配对、证据验收。
9. 环境冒烟与设计收口并行启动。

### 可选
10. 代码第一天建模块注册表。
11. 玩家盲玩排期表。

## B. 调研资料冷存柜设计

### 目录分层
- 热：STATUS、decision-log、收口报告、GDD、工程文档；
- 温：仍被讨论引用的调研、官方规则核验、各子目录总结；
- 冷：大篇幅调研原文、深度调研批次、被取代旧分析。

### 目录卡扩展
在 source-manifest.md 增加：
- 状态机：running → warm → cold → superseded；
- 时效性：稳定 / 易变；
- 检索问题 keywords；
- 当前路径与迁移映射。

### 进柜协议
- 触发：收口文档 status→accepted；
- AI 生成入柜清单；
- 用户一次性确认；
- git mv 到 _archive/research/<批次>/；
- frontmatter 改 archived；
- 文件顶部加冷存档横幅；
- source-manifest 更新 cold 与路径映射；
- 热层导航移除该条目；
- 每批保留 MANIFEST.md。

### 翻找协议
1. 先查热层；
2. 查 source-manifest 目录卡；
3. 章节级读取，不整篇通读；
4. 易变条目引用前复核官方现值；
5. 取到的结论以 1–3 行事实 + 信源 ID 写回热层；
6. running 子报告不得作为结论依据。

### 机器门禁
- warm/cold 条目路径必须存在；
- cold 文件必须 status=archived 且含横幅；
- docs/research/README 不得再列 cold 条目。

### 首批入柜候选
- 11-28 TRAE×抖音深度调研；
- 流量传播三件套；
- L6 打砖块考证与参考计划；
- AI 生态/学习栈调研。

### 刻意不做
- 不为每份冷文档写摘要卡；
- 不 gitignore 冷层；
- 不动 deep-research-reports 位置；
- 不删除任何东西。
