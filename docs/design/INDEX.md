---
title: 游戏设计与剧情总索引
status: active
owner: AI
created: 2026-11-30
updated: 2026-12-09
source: 项目内部设计与剧情版本管理
tags: [design, story, index, versioning, furnace-fire]
---

# 游戏设计与剧情总索引

> 本索引是游戏设计与剧情版本的查询入口。版本管理规则见 [version-management.md](<version-management.md>)。

## 当前版本

| 类型 | ID | 当前版本 | 状态 | 入口 |
|---|---|---|---|---|
| 游戏设计 | game-design | v0.5 | active | [游戏设计 v0.5](<game-design/versions/v0.5/meta.md>) |
| 剧情 | furnace-fire | v0.1 | draft | [炉火不熄 v0.1](<stories/furnace-fire/versions/v0.1/meta.md>) |

> 用户已确认 v0.5，转为 active；v0.4 标记 superseded，仍作为已实现代码的迁移参照。v0.1–v0.3 与 shadow-puppet-apprentice 仅保留追溯。

## 兼容矩阵

| 游戏设计版本 | 剧情版本 | 兼容状态 | 说明 |
|---|---|---|---|
| game-design v0.5 | furnace-fire v0.1 | active | 当前设计基线：每日分级订单 + 核心战 + 图鉴奖励 + 强化手感 |
| game-design v0.4 | furnace-fire v0.1 | superseded | 已实现代码基线，待按 v0.5 迁移 |
| game-design v0.3 | shadow-puppet-apprentice v0.2 | superseded | 旧皮影/改戏扩展方案，不再执行 |
| game-design v0.2 | shadow-puppet-apprentice v0.2 | archived | 历史 draft：单集 + 改戏三选一 |
| game-design v0.1 | shadow-puppet-apprentice v0.1 | archived | 历史草稿：老虎机 + 修机关 |

## 游戏设计版本线

- [game-design/README.md](<game-design/README.md>)
- [v0.5/meta.md](<game-design/versions/v0.5/meta.md>)（active）
- [v0.5/design.md](<game-design/versions/v0.5/design.md>)
- [v0.5/mechanics.md](<game-design/versions/v0.5/mechanics.md>)
- [v0.5/ui-ux.md](<game-design/versions/v0.5/ui-ux.md>)
- [v0.5/art-audio.md](<game-design/versions/v0.5/art-audio.md>)
- [v0.5/acceptance.md](<game-design/versions/v0.5/acceptance.md>)
- [v0.5/changelog.md](<game-design/versions/v0.5/changelog.md>)
- [v0.5/migration-map.md](<game-design/versions/v0.5/migration-map.md>)
- [v0.5/review.md](<game-design/versions/v0.5/review.md>)
- [v0.4/meta.md](<game-design/versions/v0.4/meta.md>)（当前实现基线）
- [v0.4/core-contract.md](<game-design/versions/v0.4/core-contract.md>)
- [v0.4/scope.md](<game-design/versions/v0.4/scope.md>)
- [v0.4/design.md](<game-design/versions/v0.4/design.md>)
- [v0.4/mechanics.md](<game-design/versions/v0.4/mechanics.md>)
- [v0.4/data-contracts.md](<game-design/versions/v0.4/data-contracts.md>)
- [v0.4/ui-ux.md](<game-design/versions/v0.4/ui-ux.md>)
- [v0.4/art-audio.md](<game-design/versions/v0.4/art-audio.md>)
- [v0.4/acceptance.md](<game-design/versions/v0.4/acceptance.md>)
- [v0.4/changelog.md](<game-design/versions/v0.4/changelog.md>)
- [v0.4/review.md](<game-design/versions/v0.4/review.md>)
- [v0.3/meta.md](<game-design/versions/v0.3/meta.md>)（历史/superseded）
- [v0.2/meta.md](<game-design/versions/v0.2/meta.md>)（历史）
- [v0.1/meta.md](<game-design/versions/v0.1/meta.md>)（历史）

## 剧情版本线

- [stories/README.md](<stories/README.md>)
- [furnace-fire/README.md](<stories/furnace-fire/README.md>)
- [furnace-fire v0.1/meta.md](<stories/furnace-fire/versions/v0.1/meta.md>)
- [furnace-fire v0.1/story-bible.md](<stories/furnace-fire/versions/v0.1/story-bible.md>)
- [furnace-fire v0.1/episode-01.md](<stories/furnace-fire/versions/v0.1/episode-01.md>)
- [furnace-fire v0.1/characters.md](<stories/furnace-fire/versions/v0.1/characters.md>)
- [furnace-fire v0.1/props.md](<stories/furnace-fire/versions/v0.1/props.md>)
- [furnace-fire v0.1/locations.md](<stories/furnace-fire/versions/v0.1/locations.md>)
- [furnace-fire v0.1/migration-map.md](<stories/furnace-fire/versions/v0.1/migration-map.md>)
- [furnace-fire v0.1/changelog.md](<stories/furnace-fire/versions/v0.1/changelog.md>)
- [furnace-fire v0.1/review.md](<stories/furnace-fire/versions/v0.1/review.md>)
- [shadow-puppet-apprentice/README.md](<stories/shadow-puppet-apprentice/README.md>)（superseded）

## 设计文档

- [设计迭代与 MVP 假设管理规范](<iteration-management.md>)
- [MVP 假设清单](<mvp-hypotheses.md>)
- [关卡内容系统](<level-content-system.md>)
- [《炉火不熄》世界观与设定集](<2026-11-30-furnace-fire-worldbuilding.md>)
- [《炉火不熄》文本资产规格](<2026-11-30-furnace-fire-text-assets-spec.md>)
- [《炉火不熄》文本资产卷一](<2026-11-30-furnace-fire-text-assets-vol1.md>)
- [2026-12-09 视觉系统重构启动计划](<../plans/2026-12-09-visual-system-activation.md>)
- [2026-12-09 A/B/E 视觉方向样张](<previews/2026-12-09-visual-direction/contact-sheet-all.png>)
- [2026-12-09 视觉方向评审](<../validation/2026-12-09-visual-direction-review.md>)
- [2026-12-09 A 方向实施验证](<../validation/2026-12-09-a-direction-implementation-validation.md>)
- [2026-12-09 整体素材优化清单](<2026-12-09-asset-optimization-checklist.md>)
- [2026-12-09 逐页素材审计 CSV](<2026-12-09-asset-visual-audit.csv>)
- [2026-12-09 素材批量生产计划](<2026-12-09-asset-batch-plan.md>)
- [2026-12-09 16 组素材批量样张总览](<previews/2026-12-09-asset-batches/contact-sheet.png>)
- [2026-12-09 批量样张审查](<../validation/2026-12-09-asset-batch-sheets-review.md>)
- [2026-12-09 批量样张审查 CSV](<../validation/2026-12-09-asset-batch-sheets-review.csv>)
- [2026-12-09 余火球与挡板专项素材清单](<2026-12-09-ball-paddle-asset-supplement.md>)
- [2026-12-09 B04 图标正式适配验证](<../validation/2026-12-09-b04-icon-pilot-validation.md>)
- [游戏设计主入口](<game-design-document.md>)

## 分析文档

- [《炉火不熄》玩法设计方向定稿](<analysis/2026-11-30-furnace-fire-direction.md>)
- [剧情玩法细节审查与优化建议](<analysis/2026-11-30-story-gameplay-detail-review.md>)（历史审查，部分结论已随方向变更消解）
- [并行会话剧情玩法设计同步](<analysis/2026-11-30-parallel-session-sync.md>)（历史）
- [历史题材候选评估](<analysis/2026-11-30-theme-alternatives.md>)（历史）

## 操作速查

- 新增章节：创建故事新次版本 → 添加 episode → 更新 meta/changelog/INDEX。
- 修改剧情：创建新修订或次版本 → 写 changelog/diff → 更新 INDEX。
- 整体换故事：创建新故事 ID 和 v0.1 → 编写 migration-map → 旧故事标记 superseded。
- 查询版本：按故事 ID、版本号、标签、compatible_with 查询。
- 删除：不物理删除，改为 archived 或 superseded。
