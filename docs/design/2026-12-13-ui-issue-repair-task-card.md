---
title: UI 问题卡与九宫格系统修复总任务卡
status: active
owner: AI
created: 2026-12-13
updated: 2026-12-13
source: 用户批准执行；页面问题卡第 1–19 项；v3 主库与页面卡
tags: [ui, ninepatch, task-card, furnace-fire]
---

# UI 问题卡与九宫格系统修复总任务卡

## 目标

修复页面问题卡第 1–19 项，并先建立真实读取元数据的九宫格系统。九宫格是本次第一优先级硬门禁。

## 事实源

- docs/design/2026-12-11-ui-spec-lock.md
- docs/design/furnace-city-ui-prompt-kit.md
- docs/design/furnace-city-ui-prompt-pages.md
- docs/design/2026-12-12-final-execution-plan.md
- game/assets/scripts/presentation/theme/tokens.ts
- game/assets/scripts/presentation/theme/components.ts

## 允许改动

- 新增 v3 九宫格 PNG、sidecar JSON、Cocos meta 与生成/校验脚本。
- presentation 层代码、字体子集脚本、问题素材 processed/正式副本。
- P02、P05、P07、P08、P10、P17 目标页。
- 对应测试、任务卡、证据和项目记录。

## 禁止改动

- 玩法、碰撞、经济、订单数据、存档 schema、平台 API。
- P02 按钮数量、入口路由、场景卡配图来源。
- 自动删除、迁移、提交或推送。

## 验收标准

1. 所有可拉伸 UI 部件使用干净九宫格，sidecar 被运行时真实读取。
2. 四角、钉帽、撕口、厚度、投影在最小/默认/最大尺寸下不变形。
3. 目标页不再使用 B02 面板或 C03 整页底板。
4. 字体覆盖全部现行文案，无缺字方格。
5. 第 1–19 项逐项有证据；待用户决定项不冒充已修复。
6. 自动测试、静态检查、Web/Release 构建、抖音 IDE 编译通过。
7. 每个页面停手点生成新真机二维码，用户真机确认后才标记已验收。

## 停止条件

灰盒、组件样板、素材样张未确认时不批量；九宫格非法、缺字、构建失败时停止交付；真机未确认时最多标记待真机复验。
