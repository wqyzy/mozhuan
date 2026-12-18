---
title: 新手首次三幕引导与后续直达主页任务卡
status: active
owner: AI
created: 2026-12-14
updated: 2026-12-14
source: 用户 2026-12-14 新手流程反馈与任务卡确认
tags: [ui, intro, homepage, routing, task-card]
---

# 新手首次三幕引导与后续直达主页

## 用户需求与确认

- 新玩家首次进入游戏必须完整经过三幕故事，不能直接跳到主页。
- 用户已确认：首次三幕**去掉“跳过过场”按钮**，必须按顺序看完。
- 三幕完成后写入现有 `introSeen` 标记；后续启动直接进入“炉火不熄”主页。
- 游戏内结算返回、返回铺子等入口仍直接回主页，不重复播放三幕。

## 事实源

- `game/assets/scripts/runtime/GrayboxGame.ts`
- `game/assets/scripts/presentation/GrayboxView.ts`
- `game/assets/scripts/core/save.ts` 的现有 `introSeen` 字段
- `docs/design/2026-12-14-homepage-title-task-card.md`
- `docs/design/2026-12-11-ui-spec-lock.md`

## 允许改动

- 启动、重置存档、自动化载档的首屏路由。
- 首次三幕流程的跳过按钮显示规则。
- 首页路由回归测试与首次引导运行截图。
- 本任务卡、验证证据、项目状态、决策记录与相关索引。

## 禁止改动

- 不改三幕画面、文案、背景、字体、颜色、字号、间距、圆角。
- 不改玩法、经济、存档结构或其他页面布局。
- 不提交或推送 Git，不删除或迁移文件。

## 验收标准

1. 新档启动进入三幕第一幕，不直接进入主页。
2. 第一幕、第二幕均只显示“点击继续”，不显示“跳过过场”。
3. 第三幕显示“开始营业”，点击后进入场景大厅。
4. 三幕完成后 `introSeen=true`；再次载入该存档直接进入主页。
5. 游戏内返回首页仍直接进入主页，不播放三幕。
6. 聚焦测试、Web 构建、运行截图与静态检查通过；截图无控制台错误与异常。

## 停止条件

完成上述六项后停止，不扩展重温剧情入口或其他页面。

## 2026-12-14 修复与验证结果

- 已新增 `showStartupScreen`，初始化、重置存档与自动化载档统一按 `introSeen` 分流。
- 新档三幕顺序、按钮与无跳过规则已通过实跑；第三幕完成后 `introSeen=true` 并进入场景大厅。
- 老档载入直接进入主页；重置存档重新进入三幕。
- 聚焦测试 17/17；全量 252/264，12 项失败均为既有已清理素材/临时清单缺失。
- UI 规格、架构、Cocos 兼容与 Web 构建通过；运行 console error 0、exception 0。
- 证据见 [首次三幕验证](../validation/evidence/2026-12-14-first-run-intro/README.md)。
