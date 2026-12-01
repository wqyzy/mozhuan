---
title: 游戏设计版本线
status: active
owner: AI
created: 2026-11-30
updated: 2026-11-30
source: 项目内部游戏设计版本管理
tags: [game-design, index, versioning]
---

# 游戏设计版本线

本目录只保存游戏设计版本，不保存具体剧情文本。

## 当前版本

- [v0.3](<versions/v0.3/meta.md>)：draft，5 关 + Boss + 每日种子关 + 无尽模式，当前扩展 MVP 基线。
- [v0.2](<versions/v0.2/meta.md>)：历史 draft，单集 + 改戏三选一 + 影子观众。
- [v0.1](<versions/v0.1/meta.md>)：历史草稿，老虎机 + 修机关版本，不再作为开发基线。

## 包含内容

- 核心循环与设计支柱；
- 打砖块规则、道具、改戏三选一与 Boss；
- UI/UX、输入、反馈与可访问性；
- 美术与音频方向；
- 验收标准；
- 审查与变更记录。

## 与剧情的关系

游戏设计版本通过 compatible_with 与剧情版本配套。故事替换时，优先保持游戏设计版本不变；只有核心玩法变化才提升游戏设计主版本。