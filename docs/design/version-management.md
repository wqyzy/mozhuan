---
title: 游戏设计与剧情版本管理规范
status: active
owner: AI
created: 2026-11-30
updated: 2026-11-30
source: 项目内部文档治理决策
tags: [design, story, versioning, archive, governance]
---

# 游戏设计与剧情版本管理规范

## 1. 目标

让游戏设计和剧情能够：

- 独立创作、独立分析、独立归档；
- 新增章节而不覆盖旧版本；
- 小改、重构、整体换故事都可追溯；
- 快速定位某版本对应的设计、剧情、分析、素材和验收资料；
- 核心玩法与故事皮肤解耦，支持低成本替换。

## 2. 目录结构

- docs/design/INDEX.md：总索引与当前版本；
- docs/design/version-management.md：本规范；
- docs/design/iteration-management.md：设计迭代、MVP 假设与证据驱动修改规范；
- docs/design/game-design/：游戏设计版本线；
- docs/design/game-design/versions/<版本号>/：游戏设计版本包；
- docs/design/stories/<故事ID>/：故事版本线；
- docs/design/stories/<故事ID>/versions/<版本号>/：故事版本包；
- docs/design/analysis/：针对具体版本的分析、审查和试玩结论；
- docs/design/templates/：新建版本、章节、审查和变更记录模板；
- docs/design/game-design-document.md：稳定主入口，只放导航，不复制版本内容。

## 3. 版本号

采用 v主版本.次版本.修订号：

- 主版本：整体故事替换、核心玩法变化、重大结构重构；
- 次版本：新增 Episode、新增角色/道具系统、明显扩展；
- 修订号：文案、数值、描述和局部修正。

示例：

- v0.1：首个可讨论版本；
- v0.2：新增第二集；
- v1.0：首个冻结版本；
- v2.0：整体替换故事或核心玩法。

## 4. 版本包元数据

每个版本包必须包含 meta.md，至少记录：

- version：版本号；
- parent：父版本；
- status：draft / active / accepted / archived / superseded；
- created / updated；
- author；
- source；
- tags；
- supersedes：被本版本取代的版本；
- compatible_with：兼容的游戏设计或剧情版本；
- summary：一句话变更摘要。

## 5. 版本状态

- draft：创作中，不作为执行基线；
- active：当前讨论或开发基线；
- accepted：已验收，可作为后续开发依据；
- archived：已归档，仅用于追溯；
- superseded：已被新版本取代，不再执行。

已 accepted 的版本不得原地覆盖；任何修改都创建新版本。

## 6. 增删改查规则

### 新增章节

1. 从 templates/episode.md 创建新章节；
2. 在故事线下创建新的次版本；
3. 更新新版本的 meta.md、changelog.md 和 INDEX.md；
4. 旧版本保持不变；
5. 如需分析，在 analysis/ 新增对应审查记录。

### 修改剧情或设计

1. 创建新修订号或次版本；
2. 在新版本中修改；
3. 编写 changelog.md，列出新增、修改、删除；
4. 对重大修改编写 diff.md 或 migration-map.md；
5. 更新 INDEX.md 的当前版本。

### 整体替换故事

1. 创建新的故事 ID 和 v0.1，不覆盖旧故事；
2. 在 stories/README.md 或 INDEX.md 将旧故事标记为 superseded；
3. 编写 migration-map.md，映射旧角色、道具、场景、章节到新故事；
4. 明确游戏设计版本是否兼容；
5. 旧故事版本全部保留。

### 查询

- 按故事 ID 查 stories/<故事ID>/versions/；
- 按游戏设计版本查 game-design/versions/；
- 按 Episode、角色、道具、标签查 INDEX.md 和各版本 meta.md；
- 按分析需求查 analysis/；
- 通过 compatible_with 确认设计与故事是否配套。

### 删除

- 不物理删除任何已归档版本；
- 需要废弃时标记为 archived 或 superseded；
- 必须由用户明确确认后，才能讨论物理删除。

## 7. 游戏设计版本包

每个游戏设计版本至少包含：

- meta.md；
- design.md：愿景、支柱、核心循环、范围；
- mechanics.md：规则、系统、数值和状态机；
- ui-ux.md：界面、输入、反馈和可访问性；
- art-audio.md：视觉、音频、素材替换规则；
- acceptance.md：验收标准；
- changelog.md；
- review.md；
- 可选：diff.md、migration-map.md、prototype-notes.md。

## 8. 故事版本包

每个故事版本至少包含：

- meta.md；
- story-bible.md：前提、世界观、主题、叙事规则；
- episode-01.md 等 Episode 文件；
- characters.md；
- props.md；
- locations.md；
- changelog.md；
- review.md；
- 可选：diff.md、migration-map.md、dialogue.md、endings.md。

## 9. 分析文档

分析文档放 docs/design/analysis/，命名：

YYYY-MM-DD-<故事ID或design>-<版本号>-<分析类型>.md

分析类型可为 review、playtest、comparison、migration。

每份分析必须注明：

- 分析对象版本；
- 分析目标；
- 证据；
- 结论；
- 风险；
- 建议；
- 是否影响版本状态。

## 10. AI 执行规则

- 修改前先读 INDEX.md 和对应 meta.md；
- 不得覆盖 accepted 版本；
- 不得把不同版本的内容混写；
- 新增版本必须同步 INDEX.md、changelog.md 和相关纪要；
- 故事替换必须提供 migration-map；
- 核心玩法与故事表现分离，故事素材不得硬编码进玩法逻辑；
- 所有分析结论回写 analysis/，不得只留在聊天中。
