---
title: 《炉火不熄》可执行基线落地实施计划
status: active
owner: AI
created: 2026-12-01
updated: 2026-12-01
source: 2026-12-01 整体审查与四问题对账结论
tags: [plan, baseline, furnace-fire, implementation]
---

# 《炉火不熄》可执行基线落地实施计划

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** 将《炉火不熄》从方向文档收口为单一、可执行、可验收的设计基线，并同步工程、验证、治理与任务入口。

**Architecture:** 新建 `furnace-fire` 故事 v0.1 与 `game-design v0.4`，旧版本保留追溯；用一页核心契约、数据契约、MVP 假设和验收标准固定当前执行口径；同步 INDEX/STATUS/决策/风险/来源/任务板；最后初始化正式 Cocos 工程并做平台冒烟。

**Tech Stack:** Cocos Creator 3.8.8 + TypeScript + bytedance-minigame；本地单机；Git baseline `baseline-2026-12-01`。

---

## Task 1: 建立核心契约与范围分层

**Files:**
- Create: `docs/design/game-design/versions/v0.4/core-contract.md`
- Create: `docs/design/game-design/versions/v0.4/scope.md`

**Steps:**
1. 写清单局状态机、进度分母、成功/失败、质量、定价、炉具互斥、羁绊、每日种子、局内 UI 口径。
2. 将范围分为 P0 必交、P1 目标、P2 后置；P0 优先保 5 关 + Boss + 最小经济闭环 + 本地纪录。
3. 将所有 AI 新增默认值标注“待用户确认”，不写成已确认事实。

## Task 2: 创建 furnace-fire 故事 v0.1

**Files:**
- Create: `docs/design/stories/furnace-fire/README.md`
- Create: `docs/design/stories/furnace-fire/versions/v0.1/meta.md`
- Create: `docs/design/stories/furnace-fire/versions/v0.1/story-bible.md`
- Create: `docs/design/stories/furnace-fire/versions/v0.1/characters.md`
- Create: `docs/design/stories/furnace-fire/versions/v0.1/props.md`
- Create: `docs/design/stories/furnace-fire/versions/v0.1/locations.md`
- Create: `docs/design/stories/furnace-fire/versions/v0.1/migration-map.md`
- Create: `docs/design/stories/furnace-fire/versions/v0.1/changelog.md`
- Create: `docs/design/stories/furnace-fire/versions/v0.1/review.md`

**Steps:**
1. 以现有世界观与文本资产为内容层引用，不复制长文。
2. 明确“故事不进单局”，只保留目标、命名、结果。
3. 写 migration-map，映射旧皮影故事到炉城故事。
4. 旧故事标记 superseded，保留历史。

## Task 3: 创建 game-design v0.4

**Files:**
- Create: `docs/design/game-design/versions/v0.4/meta.md`
- Create: `docs/design/game-design/versions/v0.4/design.md`
- Create: `docs/design/game-design/versions/v0.4/mechanics.md`
- Create: `docs/design/game-design/versions/v0.4/ui-ux.md`
- Create: `docs/design/game-design/versions/v0.4/art-audio.md`
- Create: `docs/design/game-design/versions/v0.4/data-contracts.md`
- Create: `docs/design/game-design/versions/v0.4/acceptance.md`
- Create: `docs/design/game-design/versions/v0.4/changelog.md`
- Create: `docs/design/game-design/versions/v0.4/review.md`

**Steps:**
1. 写 5 个主线订单、Boss、4 件 MVP 炉具、3 张改炉卡、1 个羁绊。
2. 固定质量公式、价格公式、失败结算和每日种子口径。
3. 写 TypeScript 数据契约与状态机。
4. 将旧 v0.3 标为历史 draft/superseded，不覆盖。

## Task 4: 重写 MVP 假设与验收

**Files:**
- Modify: `docs/design/mvp-hypotheses.md`
- Modify: `docs/validation/acceptance-checklist.md`
- Modify: `docs/validation/test-plan.md`

**Steps:**
1. 删除旧皮影/改词/影子假设，替换为炉火订单、质量定价、失败产出、炉具换解法、订单差异、每日复访。
2. 将验收标准与 v0.4 core-contract 对齐。
3. 保留旧假设 ID 映射，避免历史引用断裂。

## Task 5: 同步治理与任务入口

**Files:**
- Modify: `docs/design/INDEX.md`
- Modify: `docs/design/README.md`
- Modify: `docs/design/game-design/README.md`
- Modify: `docs/design/game-design-document.md`
- Modify: `docs/design/stories/README.md`
- Modify: `docs/project/STATUS.md`
- Modify: `docs/project/decision-log.md`
- Modify: `docs/project/risk-register.md`
- Modify: `docs/research/source-manifest.md`
- Modify: `.trae/specs/bootstrap-douyin-minigame-competition-entry/tasks.md`
- Modify: `docs/project/2026-11-30-q1-technical-framework-minutes.md`
- Modify: `docs/project/2026-11-30-q2-development-readiness-minutes.md`
- Modify: `docs/project/2026-11-30-q3-mvp-definition-minutes.md`
- Modify: `docs/project/2026-11-30-q4-cross-session-governance-minutes.md`

**Steps:**
1. 所有当前入口指向 furnace-fire v0.1 + game-design v0.4。
2. 决策日志追加本轮决策与待确认项。
3. 风险状态关闭/替代旧项。
4. source-manifest 登记新文档。
5. 任务板重建为当前 Backlog，环境与设计并行。

## Task 6: 初始化正式 Cocos 工程

**Files:**
- Create: `game/package.json`
- Create: `game/project.json`
- Create: `game/tsconfig.json`
- Create: `game/assets/README.md`
- Modify: `game/README.md`
- Modify: `docs/project/tech-stack.md`
- Modify: `docs/engineering/architecture.md`
- Modify: `docs/engineering/build-release.md`

**Steps:**
1. 以临时冒烟项目为模板创建正式 2D 工程，排除 library/temp/profiles 生成物。
2. 用 Cocos 3.8.8 打开正式工程，确认场景、层级管理器、TypeScript 配置正常。
3. 记录实际版本、路径、启动命令和截图/日志。
4. 尝试 bytedance-minigame 空构建；失败则记录阻断项，不伪造通过。

## Task 7: 文档门禁与干净克隆复验

**Files:**
- Modify: `scripts/validate-workspace.ps1`
- Create: `docs/validation/2026-12-01-furnace-fire-baseline-validation.md`

**Steps:**
1. 增加 frontmatter、相对链接、Git 跟踪和当前版本指向检查。
2. 运行 validator、链接检查、frontmatter 检查。
3. 提交本轮改动，打 `furnace-fire-baseline-v0.1` 标签。
4. 干净克隆复验并记录结果。

## Acceptance

- 当前入口只指向一套故事/GDD。
- v0.4 核心契约无互相矛盾，AI 新增默认值明确标注待确认。
- 旧假设和验收不再作为当前基线。
- Git checkpoint、标签和干净克隆可复现。
- 正式 Cocos 工程存在并至少完成编辑器冒烟；抖音链路如实记录状态。
