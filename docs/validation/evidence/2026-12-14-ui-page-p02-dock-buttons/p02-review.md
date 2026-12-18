---
title: P02 大厅底部按钮修复复核
status: accepted
owner: AI
created: 2026-12-14
updated: 2026-12-14
source: 页面问题卡第 14 条；P02 实际运行截图与节点测量；全量测试与构建日志
tags: [ui, p02, validation, dock-buttons]
---

# P02 大厅底部按钮 · 修复复核

- 状态：**用户已确认**（2026-12-14「确认通过」）。问题卡第 14 条已更新。
- 范围：只改 P02 场景大厅底部四格导航；其他页面、按钮数量、文案与跳转未改。

## 逐项验收

| 验收项 | 结论 | 证据 |
|---|---|---|
| 四钮文字统一放大 | 通过：24 号改为已登记的 32 号 | 修复后节点测量 `fontSize: 32` |
| 四钮同规格 | 通过：均为 150×104 设计像素、32 号字、32×32 图标 | `p02-after-evidence.json` |
| 图标与文字不拥挤 | 通过：间距 4、左右内边距 8；三字标签完整显示 | 实际截图与局部对照 |
| 不碰边框、不换行 | 通过：文字与图标均在按钮内框范围内 | 局部放大对照 |
| 可点高度 | 通过：104 设计像素 = 52dp，高于 44dp | 节点测量与点击冒烟 |
| 点击功能 | 通过：炉具铺、图鉴、纪录、设置分别进入预期页面 | `taps` 四项全部 pass |
| 运行稳定性 | 通过：console error 0、exception 0 | `p02-after-evidence.json` |

## 自动验证

- 全量测试：253/253 通过（`logs/p02-final-test-loader.log`）。
- UI 规格：通过（`logs/p02-ui-spec.log`）。
- 架构与 Cocos 兼容：通过（`logs/p02-architecture.log`、`logs/p02-cocos-compat.log`）。
- 工作区校验：通过（`logs/p02-workspace-validation-final.log`）。
- Web 构建：`build Task (web-mobile) Finished`；Cocos 退出码 36 为项目已知默认参数警告（`logs/p02-web-build-retry.log`、`logs/p02-web-build-retry.err.log`）。
- 抖音 IDE 编译与真机：本轮未做；用户已确认 Web 实际运行对照。

## 证据

- [修复前 / 修复后局部对照](pages/p02-dock-compare.png)
- [修复前整页](pages/p02-before.png)
- [修复后整页](pages/p02-after.png)
- [修复前节点与点击记录](pages/p02-before-evidence.json)
- [修复后节点与点击记录](pages/p02-after-evidence.json)
- [机器可读复核](p02-review.json)

## 后续

用户已于 2026-12-14 确认通过；页面问题卡第 14 条、阶段总结、项目状态与长期经验已同步更新。
