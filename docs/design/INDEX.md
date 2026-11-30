---
title: 游戏设计与剧情总索引
status: active
owner: AI
created: 2026-11-30
updated: 2026-11-30
source: 项目内部设计与剧情版本管理
tags: [design, story, index, versioning]
---

# 游戏设计与剧情总索引

> 本索引是游戏设计与剧情版本的查询入口。版本管理规则见 version-management.md。

## 当前版本

| 类型 | ID | 当前版本 | 状态 | 入口 |
|---|---|---|---|---|
| 游戏设计 | game-design | v0.1 | draft | [游戏设计 v0.1](<game-design/versions/v0.1/meta.md>) |
| 剧情 | shadow-puppet-apprentice | v0.1 | draft | [皮影戏小学徒 v0.1](<stories/shadow-puppet-apprentice/versions/v0.1/meta.md>) |

## 兼容矩阵

| 游戏设计版本 | 剧情版本 | 兼容状态 | 说明 |
|---|---|---|---|
| game-design v0.1 | shadow-puppet-apprentice v0.1 | active | 当前配套讨论版本 |

## 游戏设计版本线

- [game-design/README.md](<game-design/README.md>)
- [game-design/versions/v0.1/meta.md](<game-design/versions/v0.1/meta.md>)
- [game-design/versions/v0.1/design.md](<game-design/versions/v0.1/design.md>)
- [game-design/versions/v0.1/mechanics.md](<game-design/versions/v0.1/mechanics.md>)
- [game-design/versions/v0.1/ui-ux.md](<game-design/versions/v0.1/ui-ux.md>)
- [game-design/versions/v0.1/art-audio.md](<game-design/versions/v0.1/art-audio.md>)
- [game-design/versions/v0.1/acceptance.md](<game-design/versions/v0.1/acceptance.md>)
- [game-design/versions/v0.1/changelog.md](<game-design/versions/v0.1/changelog.md>)
- [game-design/versions/v0.1/review.md](<game-design/versions/v0.1/review.md>)

## 剧情版本线

- [stories/README.md](<stories/README.md>)
- [stories/shadow-puppet-apprentice/README.md](<stories/shadow-puppet-apprentice/README.md>)
- [stories/shadow-puppet-apprentice/versions/v0.1/meta.md](<stories/shadow-puppet-apprentice/versions/v0.1/meta.md>)
- [stories/shadow-puppet-apprentice/versions/v0.1/story-bible.md](<stories/shadow-puppet-apprentice/versions/v0.1/story-bible.md>)
- [stories/shadow-puppet-apprentice/versions/v0.1/episode-01.md](<stories/shadow-puppet-apprentice/versions/v0.1/episode-01.md>)
- [stories/shadow-puppet-apprentice/versions/v0.1/characters.md](<stories/shadow-puppet-apprentice/versions/v0.1/characters.md>)
- [stories/shadow-puppet-apprentice/versions/v0.1/props.md](<stories/shadow-puppet-apprentice/versions/v0.1/props.md>)
- [stories/shadow-puppet-apprentice/versions/v0.1/locations.md](<stories/shadow-puppet-apprentice/versions/v0.1/locations.md>)
- [stories/shadow-puppet-apprentice/versions/v0.1/changelog.md](<stories/shadow-puppet-apprentice/versions/v0.1/changelog.md>)
- [stories/shadow-puppet-apprentice/versions/v0.1/review.md](<stories/shadow-puppet-apprentice/versions/v0.1/review.md>)

## 分析文档

- [皮影戏 v0.1 初始分析](<analysis/2026-11-30-shadow-puppet-apprentice-v0.1-review.md>)

## 模板

- [版本元数据模板](<templates/meta.md>)
- [游戏设计版本模板](<templates/game-design-version.md>)
- [故事版本模板](<templates/story-version.md>)
- [Episode 模板](<templates/episode.md>)
- [审查模板](<templates/review.md>)
- [变更记录模板](<templates/changelog.md>)

## 操作速查

- 新增章节：创建故事新次版本 → 添加 episode 文件 → 更新 meta/changelog/INDEX；
- 修改剧情：创建新修订或次版本 → 写 changelog/diff → 更新 INDEX；
- 整体换故事：创建新故事 ID 和 v0.1 → 编写 migration-map → 旧故事标记 superseded；
- 查询版本：按故事 ID、版本号、标签、compatible_with 查询；
- 删除：不物理删除，改为 archived 或 superseded。
