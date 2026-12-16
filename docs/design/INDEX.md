---
title: 游戏设计与剧情总索引
status: active
owner: AI
created: 2026-11-30
updated: 2026-12-15
source: 项目内部设计与剧情版本管理
tags: [design, story, index, versioning, furnace-fire]
---

# 游戏设计与剧情总索引

> 本索引是游戏设计与剧情版本的查询入口。版本管理规则见 [version-management.md](<version-management.md>)。

## 当前版本

| 类型 | ID | 当前版本 | 状态 | 入口 |
|---|---|---|---|---|
| 游戏设计 | game-design | v0.4 | active | [游戏设计 v0.4](<game-design/versions/v0.4/meta.md>) |
| 剧情 | furnace-fire | v0.1 | active | [炉火不熄 v0.1](<stories/furnace-fire/versions/v0.1/meta.md>) |

> 当前基线为《炉火不熄》active；核心契约已经用户确认。v0.1–v0.3 与 shadow-puppet-apprentice 仅保留追溯。

## 兼容矩阵

| 游戏设计版本 | 剧情版本 | 兼容状态 | 说明 |
|---|---|---|---|
| game-design v0.4 | furnace-fire v0.1 | active | 当前 active：订单经营 + 打砖块 + 质量定价经济闭环 |
| game-design v0.3 | shadow-puppet-apprentice v0.2 | superseded | 旧皮影/改戏扩展方案，不再执行 |
| game-design v0.2 | shadow-puppet-apprentice v0.2 | archived | 历史 draft：单集 + 改戏三选一 |
| game-design v0.1 | shadow-puppet-apprentice v0.1 | archived | 历史草稿：老虎机 + 修机关 |

## 游戏设计版本线

- [game-design/README.md](<game-design/README.md>)
- [v0.4/meta.md](<game-design/versions/v0.4/meta.md>)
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
- [《炉火不熄》文本资产卷二（P0 成品与扩展素材）](<2026-12-01-furnace-fire-text-assets-vol2.md>)
- [《炉火不熄》P0 素材批量交付](<2026-12-01-p0-asset-batch-delivery.md>)
- [《炉火不熄》v0.5 像素素材批量交付](<2026-12-02-v05-asset-batch-delivery.md>)
- [MVP 正式像素素材批次规格](<2026-12-03-mvp-formal-asset-batch-spec.md>)
- [《炉火不熄》MVP 正式像素素材批量交付](<2026-12-03-mvp-formal-asset-batch-delivery.md>)
- [运行时素材使用清单（实跑确认版 · 带图 · 2026-12-15）](<2026-12-15-运行时素材使用清单.html>)：唯一现行素材统计；在真实运行的 Web 构建里逐屏/逐单/逐状态取样，1009 张运行包图片逐张判定“实跑在用 / 实跑未见 / 未打包”
- [三类重点素材生成说明（HTML）](<2026-12-13-三类重点素材生成说明.html>)
- [原图像素复刻标准](<2026-12-14-原图像素复刻标准.md>)
- [像素按钮边框规范](<2026-12-14-像素按钮边框规范.md>)
- [标题界面框与按钮的代码复刻](<2026-12-14-框与按钮代码复刻.md>)
- [雪地石路场景像素生图提示词与制作方案](<2026-12-02-pixel-snow-scene-prompt.md>)
- [《炉火不熄》明亮繁华田园城镇生图提示词](<2026-12-02-prosperous-town-prompt.md>)
- [《炉火不熄》半间炉店铺周边与门面提示词](<2026-12-02-ban-jian-lu-shop-prompts.md>)
- [炉城·明亮田园像素风素材复用规范](<2026-12-02-furnace-city-pixel-style-guide.md>)
- [文本资产 JSON 与事件映射](../../game/content/text-assets/text-assets.zh-CN.json)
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
