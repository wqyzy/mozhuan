---
title: 用户提供 UI 素材·两页试接入验证
status: active
owner: AI
created: 2026-12-14
updated: 2026-12-14
source: 用户提供的首页大页 v3 与订单小页素材包；Cocos Web 实跑截图、专项测试与构建日志
tags: [ui, asset-integration, validation, p01, p07, pilot]
---

# 用户提供 UI 素材·两页试接入验证

- 状态：**技术验收通过，等待用户查看两页效果并决定是否推广。**
- 范围：P01 首页第一幕使用首页大页 v3；P07 订单说明小页使用订单小页原版。其他页面未改。
- 任务卡：[用户提供 UI 素材·两页试接入任务卡](../design/2026-12-14-user-ui-two-page-pilot-task-card.md)。

## 1. 实际接入

| 页面 | 对话框 | 按钮 | 运行资源 ID |
|---|---|---|---|
| P01 首页第一幕 | 首页大页 v3 回纹宣纸框 | 首页大页 v3 陶土鎏金钮 | `v05.ui.pilot.home.panel.dialog` / `v05.ui.pilot.home.button.primary` |
| P07 订单说明 | 订单小页原版回纹宣纸框 | 订单小页原版陶土鎏金钮 | `v05.ui.pilot.order.panel.dialog` / `v05.ui.pilot.order.button.primary` |

- 新增 8 个页面级运行资源：两套对话框 + 两套按钮的正常、按压、禁用状态。
- 没有全局替换现有 `v05.ui.v3.*` 按钮、面板、票券或 HUD。
- P01/P07 的文案、字号、布局坐标和点击热区保持不变。

## 2. 素材处理与来源

- 两个原始素材包已完整归档到 `assets-source/furnace-fire/ui/user-provided-20261214/`，原始文件未覆盖、未删除。
- 首页 v3 直接使用原始 PNG；按压态降低亮度，禁用态降低饱和度并与锁定灰混合。
- 订单小页从 trimmed PNG 的可见透明区域裁切，最近邻归一化为按钮 68×15、对话框 104×38 逻辑像素，再 4 倍放大；原始高清 PNG 保持不变。
- 全部运行 PNG 为 RGBA 且 Alpha 仅 0/255；九宫格四角在原始、540×192、720×288 三种目标尺寸下像素一致。
- 归档时产生了 `assets/assets/` 与 `code/code/` 重复副本，未擅自删除，已列为清理候选。

## 3. 逐项验收

| 验收项 | 结论 | 证据 |
|---|---|---|
| P01 使用首页大页 v3 | 通过 | 运行时探针记录 `asset:v05.ui.pilot.home.panel.dialog` 与 `asset:v05.ui.pilot.home.button.primary` |
| P07 使用订单小页原版 | 通过 | 运行时探针记录两个订单对话框节点与订单按钮节点 |
| 四角回纹不变形 | 通过 | 导入脚本三尺寸角区像素校验；实际截图四角完整 |
| 按钮按压有反馈 | 通过 | 正常/按压截图在按钮区域存在像素差；P01、P07 释放后均进入下一正确页面 |
| 文字可读、不压线 | 通过 | P01 两行说明完整；P07 委托语、器物、基价、目标、打法、三行规则均完整显示 |
| 同组边界一致 | 通过 | P07 委托框与信息框同宽；按钮外框与内容安全区正常 |
| 其他页面不受影响 | 通过 | 页面级 ID 隔离；P08 及共享九宫格回归测试通过 |
| 运行稳定性 | 通过 | console error 0、exception 0 |

## 4. 自动检查与构建

- 专项回归：**26/26 通过**。
- 全量回归：**252/264 通过**；12 项失败均为既有已清理素材/临时清单缺失（B02、B11–B18、palette-freeze），与本轮两页接入无关。
- TypeScript：通过。
- UI 规格、架构、Cocos 兼容：通过。
- 工作区 validator：通过（42 目录 / 116 必需文件 / 14 个允许根目录）。
- Cocos Web 构建：`build Task (web-mobile) Finished`；退出码 36 与项目既有默认参数警告一致，以构建完成、产物更新和实跑截图共同判定通过。

## 5. 证据

- [P01 前后对照](evidence/2026-12-14-user-ui-pilot/pages/p01-compare.png)
- [P07 前后对照](evidence/2026-12-14-user-ui-pilot/pages/p07-compare.png)
- [P01 当前版本](evidence/2026-12-14-user-ui-pilot/pages/p01-after.png)
- [P07 当前版本](evidence/2026-12-14-user-ui-pilot/pages/p07-after.png)
- [运行状态与资源 ID](evidence/2026-12-14-user-ui-pilot/pages/runtime-after-evidence.json)
- [图像差异指标](evidence/2026-12-14-user-ui-pilot/pages/image-metrics.json)
- [素材来源与哈希](<../../assets-source/furnace-fire/ui/user-provided-20261214/manifest.json>)
- [素材导入与角区校验日志](evidence/2026-12-14-user-ui-pilot/logs/asset-import.log)
- [专项测试日志](evidence/2026-12-14-user-ui-pilot/logs/focused-tests.log)
- [全量测试日志](evidence/2026-12-14-user-ui-pilot/logs/full-tests.log)
- [Web 构建日志](evidence/2026-12-14-user-ui-pilot/logs/web-build.stdout.log)
- [类型检查日志](evidence/2026-12-14-user-ui-pilot/logs/typecheck.log)

## 6. 限制与下一步

- 本轮只验证 Web 运行，没有重新构建抖音原生包或生成新真机二维码。
- 两页效果尚待用户确认；确认后再决定是否推广到场景大厅、其他订单页与全站按钮。
- 用户提供素材的原始文件已保留；正式提交前仍需按比赛要求确认授权声明与素材权利边界。
