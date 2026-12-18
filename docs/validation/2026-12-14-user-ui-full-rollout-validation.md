---
title: 用户 UI 素材·全页面更换验证
status: active
owner: AI
created: 2026-12-14
updated: 2026-12-14
source: 用户确认两页效果后批准全页面更换；Cocos Web/抖音构建、270 项自动测试与 21 张运行截图
tags: [ui, asset-integration, rollout, validation, all-pages]
---

# 用户 UI 素材·全页面更换验证

- 状态：**技术验收通过，等待用户查看全页面效果。**
- 任务卡：[用户 UI 素材·全页面更换任务卡](../design/2026-12-14-user-ui-full-rollout-task-card.md)。
- 素材分工：大页面使用首页大页 v3；订单小页与战斗浮层使用订单小页原版。

## 1. 实际改动

- 新增 24 个页面级运行资源：两套主/次按钮正常、按压、禁用状态，两套对话框与紧凑面板，两套票券正常/选中/锁定，两套木匾。
- 新增统一资源解析，原有共享 v3 按钮、面板、票券、木匾按当前页面自动路由到对应用户素材包。
- P01/P02/P03/P04/P06/P10/P16/P17 与旧版说明/错误页使用首页大页 v3。
- P05/P07/P08/P09/P11/P12/P13/P14/P15 与旧版每日订单/快速开始/订单列表使用订单小页原版。
- 圆形返回、暂停、宝箱图标按钮保留原有形状与按压反馈；进度条、星级、徽章、人物、器物、背景与音效未替换。
- 玩法、文案、字号、布局坐标、点击热区、存档与平台接口未改。

## 2. 逐页验收

| 页面 | 素材 | 运行结果 | 证据 |
|---|---|---|---|
| P01 首页/三幕开场 | 首页大页 v3 | 对话框、按钮正确；三幕文字完整 | [首页](evidence/2026-12-14-user-ui-full/pages/p01-home.png)、[第一幕](evidence/2026-12-14-user-ui-full/pages/p01-intro-1.png)、[第二幕](evidence/2026-12-14-user-ui-full/pages/p01-intro-2.png)、[第三幕](evidence/2026-12-14-user-ui-full/pages/p01-intro-3.png) |
| P02 场景大厅 | 首页大页 v3 | 标题、资源条、主次按钮、底部导航统一 | [截图](evidence/2026-12-14-user-ui-full/pages/p02-scene-hub.png) |
| P03 铺子 | 首页大页 v3 | 木匾、资源条、炉具行、按钮完整 | [截图](evidence/2026-12-14-user-ui-full/pages/p03-shop.png) |
| P04 设置 | 首页大页 v3 | 三个设置按钮与返回按钮统一，文字可读 | [截图](evidence/2026-12-14-user-ui-full/pages/p04-settings.png) |
| P05 场景订单 | 订单小页原版 | 五张票券、锁定态、宝箱牌与底部按钮正确 | [截图](evidence/2026-12-14-user-ui-full/pages/p05-scene-orders.png) |
| P06 宝箱装备 | 首页大页 v3 | 标题、当前装备、概率说明、装备卡按钮统一 | [截图](evidence/2026-12-14-user-ui-full/pages/p06-inventory.png) |
| P07 订单说明 | 订单小页原版 | 委托框、信息框、规则票、按钮正确 | [截图](evidence/2026-12-14-user-ui-full/pages/p07-order-intro.png) |
| P08 选炉具 | 订单小页原版 | 摘要、空状态、主次按钮正确 | [截图](evidence/2026-12-14-user-ui-full/pages/p08-tool-select.png) |
| P09 选砖阵 | 订单小页原版 | 三种砖阵按钮与返回按钮统一 | [截图](evidence/2026-12-14-user-ui-full/pages/p09-layout-select.png) |
| P10 战斗 | 首页大页 v3 HUD | HUD、操作提示与战斗画面正常 | [截图](evidence/2026-12-14-user-ui-full/pages/p10-round.png) |
| P11 新手提示 | 订单小页原版 | 提示条显示完整，文字不压线 | [截图](evidence/2026-12-14-user-ui-full/pages/p11-tutorial-hint.png) |
| P12 改炉三选一 | 订单小页原版 | 三张改炉卡与说明完整 | [截图](evidence/2026-12-14-user-ui-full/pages/p12-choice.png) |
| P13 Boss 提示 | 订单小页原版 | 阶段标题、说明与 HP 完整 | [截图](evidence/2026-12-14-user-ui-full/pages/p13-boss-intro.png) |
| P14 暂停 | 订单小页原版 | 暂停面板与继续按钮正确 | [截图](evidence/2026-12-14-user-ui-full/pages/p14-pause.png) |
| P15 轻提示 | 首页大页 v3 | 铺子内“分光锤·已置办”提示正常显示 | [截图](evidence/2026-12-14-user-ui-full/pages/p15-notice.png) |
| P16 结算成功/失败 | 首页大页 v3 | 两种结算面板、指标、按钮完整 | [成功](evidence/2026-12-14-user-ui-full/pages/p16-settlement-success.png)、[失败](evidence/2026-12-14-user-ui-full/pages/p16-settlement-fail.png) |
| P17 图鉴 | 首页大页 v3 | 标题、统计、页签、格子与详情面板统一 | [截图](evidence/2026-12-14-user-ui-full/pages/p17-codex.png) |

全页面接触表：[21 张运行截图总览](evidence/2026-12-14-user-ui-full/pages/all-pages-contact-sheet.png)。

## 3. 自动检查与构建

- 全量测试：**258/270 通过**；12 项失败均为既有已清理素材/临时清单缺失（B02、B11–B18、palette-freeze），与本轮全页面接入无关。
- 新增全页面专项：6/6 通过；两页试接入专项：6/6 通过。
- TypeScript、UI 规格、架构、Cocos 兼容：通过。
- Web 调试构建：`build Task (web-mobile) Finished`；21 张实际运行截图，console error 0、exception 0。
- 抖音 Release 构建：`build Task (bytedance-mini-game) Finished`；自动化接口已裁剪，语法、AppID 与分包校验通过。
- 包体：主包 2,103,344 字节，总包 20,450,912 字节，均低于 4MB / 20MB 门禁。
- 工作区 validator：通过。

## 4. 证据

- [全页面接触表](evidence/2026-12-14-user-ui-full/pages/all-pages-contact-sheet.png)
- [运行时资源 ID 与页面状态](evidence/2026-12-14-user-ui-full/pages/runtime-after-evidence.json)
- [全量素材来源与哈希](<../../assets-source/furnace-fire/ui/user-provided-20261214/full-manifest.json>)
- [全量测试日志](evidence/2026-12-14-user-ui-full/logs/full-tests.log)
- [Web 构建日志](evidence/2026-12-14-user-ui-full/logs/web-build.stdout.log)
- [抖音构建日志](evidence/2026-12-14-user-ui-full/logs/bytedance-build.stdout.log)
- [抖音 Release 校验](evidence/2026-12-14-user-ui-full/logs/release-validation.log)
- [包体检查](evidence/2026-12-14-user-ui-full/logs/package-size.log)
- [类型检查](evidence/2026-12-14-user-ui-full/logs/typecheck.log)

## 5. 限制与说明

- 本轮验证 Web 实跑与抖音 Release 构建，没有生成新的真机二维码；真机清晰度、触摸与性能仍需复验。
- P11/P13/P15 的瞬时浮层使用确定性视图调用定格，布局与真实流程共用同一绘制方法。
- 素材生成早期留下的少量旧命名试验文件未删除，已列为清理候选；当前运行只引用正式 24 项资源。
- 用户提供素材的原始文件保留；正式提交前仍需确认授权声明与权利边界。
