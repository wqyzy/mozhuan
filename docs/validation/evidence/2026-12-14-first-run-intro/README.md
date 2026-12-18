---
title: 新手首次三幕引导与后续直达主页验证
status: active
owner: AI
created: 2026-12-14
updated: 2026-12-14
source: 当前 Web 构建实跑、路由测试、运行截图与静态检查
tags: [ui, intro, homepage, routing, validation]
---

# 新手首次三幕引导与后续直达主页

- 状态：**技术验证通过，等待用户查看当前流程确认**。
- 任务卡：[新手首次三幕引导任务卡](../../../design/2026-12-14-first-run-intro-task-card.md)。
- 用户确认：新玩家首次必须完整看完三幕，去掉“跳过过场”；看完后后续启动直接进入主页。

## 根因与修复

- 之前“固定标题页为首页”的启动路由被写成所有玩家都直接调用 `showHome`，原三幕引导代码虽保留，但正常启动不再触发。
- 现新增统一启动路由 `showStartupScreen`：`introSeen=false` 进入三幕，`introSeen=true` 进入主页。
- 初始化、重置存档、自动化载档都使用该路由；游戏内返回首页仍直接调用 `showHome`，不会重复播放三幕。
- 首次三幕移除“跳过过场”按钮；第三幕“开始营业”完成后写入现有 `introSeen=true` 并进入场景大厅。

## 逐项验收

| 验收项 | 结论 | 证据 |
|---|---|---|
| 新档启动进入三幕第一幕 | 通过：`Intro`，`introSeen=false`，仅“点击继续” | [第一幕](pages/01-intro-scene-0.png) |
| 第一幕无跳过按钮 | 通过：标签列表无“跳过过场” | 运行探针 |
| 第二幕顺序与按钮正确 | 通过：显示“天生奇宝 · 余火球”，仅“点击继续” | [第二幕](pages/02-intro-scene-1.png) |
| 第三幕顺序与按钮正确 | 通过：显示“第一处委托 · 灯市街”，仅“开始营业” | [第三幕](pages/03-intro-scene-2.png) |
| 三幕完成进入大厅并写标记 | 通过：`SceneHub`，`introSeen=true` | [完成后的场景大厅](pages/04-after-intro-scene-hub.png) |
| 老玩家直达主页 | 通过：载入 `introSeen=true` 存档后为 `Home`，仅“开始营业” | [老玩家主页](pages/05-returning-player-home.png) |
| 重置存档重新要求三幕 | 通过：`resetSave` 后为 `Intro`，`introSeen=false` | [重置后的第一幕](pages/06-reset-save-intro.png) |
| 运行稳定性 | 通过：console error 0、exception 0 | `runtime-evidence.json` |

## 自动验证

- 聚焦测试：17/17 通过。
- 全量测试：252/264 通过；12 项失败均为既有已清理素材/临时清单缺失，涉及 `b01-b06-assets`、`b11-b16-assets`、`b17-b18-assets`、`palette-freeze` 四个测试文件，与本改动无关。
- UI 规格：通过，未发现表外颜色。
- 架构与 Cocos 兼容：通过。
- Web 构建：`build Task (web-mobile) Finished`；退出码 36 与项目既有构建参数警告一致，以构建完成、产物更新和实跑截图共同判定通过。
- 本轮未构建抖音原生包、未生成新真机二维码。

## 证据

- [首次三幕与老玩家主页对照](intro-flow-compare.png)
- [第一幕](pages/01-intro-scene-0.png)
- [第二幕](pages/02-intro-scene-1.png)
- [第三幕](pages/03-intro-scene-2.png)
- [三幕完成后的场景大厅](pages/04-after-intro-scene-hub.png)
- [老玩家主页](pages/05-returning-player-home.png)
- [重置存档后的第一幕](pages/06-reset-save-intro.png)
- [运行状态与按钮探针](runtime-evidence.json)
- [Web 构建日志](logs/web-build.log)
- [聚焦测试](logs/focused-tests.log)
- [全量测试](logs/full-tests-final.log)
- [运行截图日志](logs/capture.log)
- [工作区校验](logs/workspace-validation.log)
