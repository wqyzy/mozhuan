---
title: 游戏设计
status: active
owner: AI
created: 2026-11-29
updated: 2026-12-01
source: 项目内部设计与剧情版本管理
tags: [design, index, versioning, furnace-fire]
---

# 游戏设计

本目录保存长期设计结论、版本化游戏设计、版本化剧情和独立分析。

## 入口

- [总索引](<INDEX.md>)
- [版本管理规范](<version-management.md>)
- [设计迭代与 MVP 假设管理规范](<iteration-management.md>)
- [MVP 假设清单](<mvp-hypotheses.md>)
- [游戏设计主入口](<game-design-document.md>)

## 当前版本

- game-design v0.4：active，《炉火不熄》可执行基线。
- furnace-fire v0.1：active，炉城订单故事。
- 旧皮影 v0.1–v0.3 仅保留追溯。

## 目录

- game-design/：核心玩法与体验版本；
- stories/：独立故事版本；
- analysis/：针对具体版本的审查、试玩和比较；
- templates/：版本、Episode、审查和变更模板。

## 使用规则

- 先读 INDEX.md 和对应 meta.md；
- 新增章节创建故事新次版本；
- 修改内容创建新版本并写 changelog；
- 整体换故事创建新故事 ID 和 migration-map；
- 不物理删除已归档版本。
