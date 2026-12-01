---
title: 游戏设计版本线
status: active
owner: AI
created: 2026-11-30
updated: 2026-12-01
source: 项目内部游戏设计版本管理
tags: [game-design, index, versioning, furnace-fire]
---

# 游戏设计版本线

本目录只保存游戏设计版本，不保存具体剧情文本。

## 当前版本

- [v0.4](<versions/v0.4/meta.md>)：active，《炉火不熄》订单经营 + 打砖块 + 质量定价经济闭环。
- [v0.3](<versions/v0.3/meta.md>)：superseded，旧皮影/改戏扩展方案。
- [v0.2](<versions/v0.2/meta.md>)：历史 draft。
- [v0.1](<versions/v0.1/meta.md>)：历史草稿。

## v0.4 包含

- 核心契约与 P0/P1/P2 范围；
- 5 个订单、Boss、4 炉具、3 改炉卡、1 羁绊；
- 质量、定价、失败结算与每日种子口径；
- TypeScript 数据契约；
- UI/UX、美术音频、验收与审查。

## 与剧情的关系

v0.4 兼容 [furnace-fire v0.1](../stories/furnace-fire/versions/v0.1/meta.md)。故事替换时优先保持玩法骨架稳定；核心玩法变化才提升游戏设计主版本。
