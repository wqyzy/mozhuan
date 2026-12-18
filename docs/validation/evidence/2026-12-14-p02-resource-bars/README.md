---
title: P02 炉钱与碎片资源栏统一验证
status: active
owner: AI
created: 2026-12-14
updated: 2026-12-14
source: 用户截图反馈、当前 Web 构建实跑、节点测量与自动检查
tags: [ui, p02, validation, resource-bar]
---

# P02 炉钱与碎片资源栏统一验证

- 状态：**技术验证通过，等待用户查看当前画面确认**。
- 范围：只改 P02 场景大厅的“炉钱”和“碎片”两条资源栏；其他页面、背景、按钮、玩法、文案与跳转未改。
- 任务卡：[2026-12-14 P02 资源栏统一任务卡](../../../design/2026-12-14-p02-resource-bars-task-card.md)。

## 根因与修复

- 原外框在实际代码中均为 136×48 设计像素，中心间距 144 设计像素；用户截图实测两个外框都为 97×33 像素，外框本身一致。
- 不一致主要来自图标透明留白：32px 版本中，炉钱图标可见范围约 27×28，碎片图标约 18×22，碎片图标看起来明显更小。
- 两段资源栏原本分别手写，缺少统一组件约束。现改为同一个 `makeP02ResourceBar` 组件，共用外框、图标位、标签框、数值框与字号。
- 运行时按 128px 原图的 alpha 边界归一化图标可见高度，并补偿透明留白造成的垂直偏移；不修改原始素材。

## 逐项验收

| 验收项 | 结论 | 证据 |
|---|---|---|
| 外框同宽同高同间距 | 通过：均为 136×48，中心 x=106/250 | `resource-bars-evidence.json` |
| 图标位一致 | 通过：均为 32×32 | `resource-bars-evidence.json` |
| 图标可见高度一致 | 通过：归一化后均为 28 设计像素；碎片图标 scale=1.2727 并上移补偿 3.8182 | `resource-bars-evidence.json` |
| 标签同规格 | 通过：均为 18 号字、40×28 文本框 | `resource-bars-evidence.json` |
| 数值同规格 | 通过：均为 24 号字、48×32 文本框 | `resource-bars-evidence.json` |
| 0/两位数/三位数不溢出 | 通过：0/0、12/999、123/888 三态字号均未缩小 | 三态截图与节点测量 |
| 运行稳定性 | 通过：console error 0、exception 0 | `resource-bars-evidence.json` |

## 自动验证

- P02 聚焦测试：18/18 通过。
- 全量测试：245/257 通过；12 项失败均为既有已清理素材/临时清单缺失，涉及 `b01-b06-assets`、`b11-b16-assets`、`b17-b18-assets`、`palette-freeze` 四个测试文件，与本改动无关。
- UI 规格：通过，未发现表外颜色。
- 架构与 Cocos 兼容：通过。
- 工作区 validator：通过。
- Web 构建：`build Task (web-mobile) Finished`；退出码 36 与项目既有 `mainBundleCompressionType`/`debug` 参数警告一致，以构建完成、产物更新和实跑截图共同判定通过。
- 本轮未构建抖音原生包、未生成新真机二维码。

## 证据

- [用户反馈原图](resource-bars-before-user.png)
- [修复前后对照](resource-bars-compare.png)
- [0/0 资源栏](resource-bars-0-0.png)
- [12/999 资源栏](resource-bars-12-999.png)
- [123/888 资源栏](resource-bars-123-888.png)
- [0/0 整页](p02-0-0.png)
- [节点测量与三态结果](resource-bars-evidence.json)
- [机器可读复核](review.json)
- [Web 构建日志](logs/web-build.log)
- [全量测试日志](logs/full-tests-loader.log)
- [运行截图日志](logs/capture.log)
