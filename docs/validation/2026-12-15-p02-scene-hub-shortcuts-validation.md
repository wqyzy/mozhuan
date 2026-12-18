---
title: P02 首页恢复三个入口验证（场景宝箱 / 炉具铺 / 设置 + 唯一图鉴）
status: active
owner: AI
created: 2026-12-15
updated: 2026-12-15
source: 用户 2026-12-15 更正“场景宝箱、炉具铺、设置不能删，加回去”；P02 首页任务卡 2026-12-15 更正；Cocos Creator 3.8.8 Web / 抖音 Release 实测
tags: [ui, p02, homepage, validation, shortcuts, navigation]
---

# P02 首页恢复三个入口验证

- **状态**：已按用户更正完成；Web 实跑、抖音 Release 构建、静态检查与工作区校验通过，**等待用户看新截图确认**。
- **用户更正**：撤回上一轮“首页底部只保留图鉴”的过度精简；场景宝箱、炉具铺、设置三个独立入口必须保留。仍只保留一个图鉴，重玩纪录与纪录继续移除。
- **结果入口**：[修改前 / 最终版对照板](evidence/2026-12-15-p02-scene-hub-shortcuts/p02-before-after.png)。
- **前一轮记录**：[P02 场景大厅三项优化验证](2026-12-14-p02-scene-hub-polish-validation.md)（保留纸点底纹与箭头成果；底部入口以本轮为准）。

## 1. 最终首页底部

首页底部共 4 个等宽快捷按钮，排成 2×2；均为深棕紧凑控件，带图标与亮字：

| 位置 | 按钮 | 点击去向 |
|---|---|---|
| 第一行左 | 炉具铺 | 铺子（`Shop`） |
| 第一行右 | 场景宝箱 | 宝箱与装备（`SceneInventory`） |
| 第二行左 | 图鉴 | 器物图鉴（`Codex`）；唯一一个 |
| 第二行右 | 设置 | 设置（`Settings`） |

- 由 `P02_HOMEPAGE_LAYOUT.shortcuts` 统一排布：起点 (21, 505)，每格 153×48，列距 165、行距 54，底边与旧底栏一致为 607。
- **继续移除**：重玩纪录、纪录。它们与图鉴一样都触发 `SHOW_CODEX`，是同页重复入口。
- 上一轮错误移除的场景宝箱、炉具铺、设置已重新加回；之前验证过的纸点底纹、两枚铜木像素翻页箭头与点击翻页均保留。

## 2. 实际改动

| 文件 | 改动 |
|---|---|
| `game/assets/scripts/presentation/GrayboxView.ts` | `P02_HOMEPAGE_LAYOUT` 用 `shortcuts` 两行网格替换 `codex` 单按钮；`showSceneHub` 生成四项等宽快捷按钮（炉具铺 / 场景宝箱 / 图鉴 / 设置），保留原 4 个路由命令与唯一 `SHOW_CODEX` |
| `tests/p02-homepage-layout.test.mjs` | 更新布局与入口断言：2×2 网格坐标、四项顺序、三个独立命令各 1 次、只有 1 个图鉴、重玩纪录/纪录不出现；任务卡新增 2026-12-15 更正断言 |
| `scripts/capture-p02-homepage-polish.mjs` | 实跑改为检查 5 个首页按钮（主按钮 + 4 个快捷按钮），用真实触摸逐个点开场宝箱、炉具铺、图鉴与设置并核对页面；输出到本轮证据目录 |
| `docs/design/2026-12-12-p02-homepage-task-card.md` | 记录 2026-12-15 用户更正与 2×2 布局参数 |

未改动：箭头素材、纸点底纹、场景卡数据、主按钮、战斗/订单/图鉴等页面内部布局与玩法逻辑。

## 3. 验证结果

### 3.1 自动检查

| 检查 | 结果 | 证据 |
|---|---|---|
| P02 专项测试 | **20 / 20 通过** | [p02-tests.log](evidence/2026-12-15-p02-scene-hub-shortcuts/logs/p02-tests.log) |
| 全量测试 | **121 / 142 通过，21 项失败与基线逐项一致**（既有 TS 导入/旧素材问题，非本轮引入）；[改前基线](evidence/2026-12-15-p02-scene-hub-shortcuts/logs/baseline-full-tests.log)为 119/140、21 项失败 | [full-tests.log](evidence/2026-12-15-p02-scene-hub-shortcuts/logs/full-tests.log) |
| TypeScript（Cocos 同版本，`--noEmit`） | 通过 | [typecheck.log](evidence/2026-12-15-p02-scene-hub-shortcuts/logs/typecheck.log) |
| UI 规格扫描 | 通过：23 个必需 v3 色，6 个文件，无表外颜色 | [ui-spec.log](evidence/2026-12-15-p02-scene-hub-shortcuts/logs/ui-spec.log) |
| 架构 / Cocos 兼容 | 均通过 | [architecture.log](evidence/2026-12-15-p02-scene-hub-shortcuts/logs/architecture.log)、[cocos-compat.log](evidence/2026-12-15-p02-scene-hub-shortcuts/logs/cocos-compat.log) |
| 工作区 validator | 通过（42 目录、116 文件、14 个允许根目录） | [workspace.log](evidence/2026-12-15-p02-scene-hub-shortcuts/logs/workspace.log) |

### 3.2 真实触摸实跑

- 环境：Cocos Creator 3.8.8 重建 `web-mobile`（debug），Chrome 158 无头，390×844、DPR 2；5 个场景已解锁；真实 `Input.dispatchTouchEvent`；console error 0、exception 0。
- **16 / 16 断言通过**（[运行证据 JSON](evidence/2026-12-15-p02-scene-hub-shortcuts/runtime-evidence.json)、[运行日志](evidence/2026-12-15-p02-scene-hub-shortcuts/logs/runtime-capture.log)）：
  - 首页按钮集合恰为「查看场景订单 + 炉具铺 + 场景宝箱 + 图鉴 + 设置」，其中图鉴只有 1 个，重玩纪录与纪录不在首页。
  - 首张时点左箭头不动；点右箭头从灯市街翻到古寺，再右到第三张，再左回古寺。
  - 点击卡片进入场景订单页。
  - 在首页真实触摸「炉具铺」→ `Shop`；「场景宝箱」→ `SceneInventory`；「图鉴」→ `Codex`；「设置」→ `Settings`。四个入口全部可用。
- 截图：[最终首页](evidence/2026-12-15-p02-scene-hub-shortcuts/p02-home-5-scenes.png)、[底部四入口细节](evidence/2026-12-15-p02-scene-hub-shortcuts/p02-shortcuts-detail.png)、[铺子](evidence/2026-12-15-p02-scene-hub-shortcuts/p03-shop-from-shortcut.png)、[场景宝箱](evidence/2026-12-15-p02-scene-hub-shortcuts/p06-chest-from-shortcut.png)、[图鉴](evidence/2026-12-15-p02-scene-hub-shortcuts/p17-codex-from-shortcut.png)、[设置](evidence/2026-12-15-p02-scene-hub-shortcuts/p04-settings-from-shortcut.png)。

### 3.3 构建与包体

| 检查 | 结果 | 证据 |
|---|---|---|
| Web Mobile Debug 重建 | `build Task (web-mobile) Finished`（27 秒） | [web-build.stdout.log](evidence/2026-12-15-p02-scene-hub-shortcuts/logs/web-build.stdout.log) |
| 抖音 Release 重建 | `build Task (bytedance-mini-game) Finished`（35 秒） | [bytedance-build.stdout.log](evidence/2026-12-15-p02-scene-hub-shortcuts/logs/bytedance-build.stdout.log) |
| 发布后处理 | 真实 AppID、v05/p0 分包、自动化 API 裁剪均通过 | [release-prepare.log](evidence/2026-12-15-p02-scene-hub-shortcuts/logs/release-prepare.log)、[release-configure.log](evidence/2026-12-15-p02-scene-hub-shortcuts/logs/release-configure.log)、[release-strip.log](evidence/2026-12-15-p02-scene-hub-shortcuts/logs/release-strip.log) |
| 发布校验 | 通过：AppID `tt92ade4100cde33e202`，2230 个文件，主 JS 语法通过、无自动化 API 标记 | [release-validate.log](evidence/2026-12-15-p02-scene-hub-shortcuts/logs/release-validate.log) |
| 包体 | 主包 **2,108,370 B**（限 4,194,304）；总包 **20,458,539 B**（限 20,971,520，余量约 513 KB / 2.45%） | [package-size.log](evidence/2026-12-15-p02-scene-hub-shortcuts/logs/package-size.log) |

## 4. 边界与未解决问题

- 仍是 Cocos Web 无头实跑（Chrome 158，390×844、DPR 2），**没有生成新的抖音真机预览二维码**；真机触摸、清晰度、异形屏与性能仍需复验。
- 抖音 Release 已验证构建产物、AppID、语法、自动化裁剪与包体，不等同于真机体验验收。
- 全量测试 21 项失败为改前既有问题，与基线一致。
- 本轮只调整 P02 首页底部入口与相关测试/证据，不改其它页面。

## 5. 索引

- [P02 首页任务卡（2026-12-15 更正）](../design/2026-12-12-p02-homepage-task-card.md)
- [本轮证据目录说明](evidence/2026-12-15-p02-scene-hub-shortcuts/README.md)
- [P02 场景大厅三项优化验证（2026-12-14）](2026-12-14-p02-scene-hub-polish-validation.md)
- [项目状态](../project/STATUS.md) · [决策记录](../project/decision-log.md)
