---
title: 第 31 条共用面板与按钮造型修复复核
status: draft
owner: AI
created: 2026-12-14
updated: 2026-12-14
source: 用户选择修第 31 条；v3 主库；UI 规格锁定表；Web 实际运行截图与自动检查
tags: [ui, issue-31, validation, shared-components, wooden-sign]
---

# 第 31 条共用面板与按钮造型修复复核

> **2026-12-14 用户否决并回退：** 用户认为效果不好，要求整体返回修复前。本轮第 31 条改动已全部撤销，本记录仅保留为追溯证据，不能作为验收通过依据。

- 状态：**待用户确认**。问题卡尚未更新。
- 范围：只修共用面板与按钮的阶梯切角、牌头、钉帽、底部厚度与投影；没有修第 10、18 条。
- 事实源：`docs/design/2026-12-13-ui-page-issue-card.md` 第 31 条、`docs/design/furnace-city-ui-prompt-kit.md` 第 4.2/6.1/6.7 节、`docs/design/2026-12-11-ui-spec-lock.md`。

## 实际改动

1. 重做 22 套 v3 九宫格中的按钮与面板造型：主/次按钮增加左右牌头和更清楚的钉帽，正常态保留可见底部厚度与投影，按下态下移且去投影。
2. 面板补齐可见木框层次、内线与投影；大面板四角钉帽保持在装饰区，不进入内容安全区。
3. 同步修改代码绘制回退组件，素材缺失时仍保持同一造型语言。
4. 修正导入脚本：共用资源重新导入时同步更新资源清单中的字节数与 SHA-256，避免清单仍记录旧文件。
5. 新增形状检查：验证按钮牌头、底部投影和面板投影没有被画布裁掉。

## 逐项验收

| 验收项 | 结论 | 证据 |
|---|---|---|
| 按钮不是普通矩形 | 通过：两级阶梯切角在运行截图中可辨 | [组件前后对照](component-shape-compare.png) |
| 左右牌头与钉帽 | 通过：主/次按钮均有明确牌头，钉帽落在牌头内 | [组件前后对照](component-shape-compare.png)、[P02 对照](p02-compare.png) |
| 厚度与投影 | 通过：正常态底部厚度和投影可见；按下态去投影 | [P02 按下态](pages/p02-after-primary-pressed.png)、[形状检查](ninepatch-check.json) |
| 面板木框层次 | 通过：外框、木框、内线层次清楚，投影未被裁切 | [设置页对照](p04-compare.png) |
| 不挤压内容与热区 | 通过：文字、图标、按钮位置与点击范围未改；主按钮实际点击进入订单页 | [额外交互证据](pages/extra-after-evidence.json) |
| 颜色与规格 | 通过：23 个必需 v3 色全部合法，无表外颜色 | [UI 规格日志](logs/ui-spec.log) |
| 九宫格角区 | 通过：22/22 资源在三种尺寸下角区不变形 | [形状检查](ninepatch-check.json) |
| 关键页面回归 | 通过：首屏、订单、炉具、战斗、Boss、结算、设置、图鉴均导出实际截图并逐张复核 | [回归接触表](component-shape-regression-contact.png) |
| 运行稳定性 | 通过：31 个核心动作 + 按下/设置追加动作，console error 0、exception 0 | [核心动作证据](pages/evidence.json)、[追加动作证据](pages/extra-after-evidence.json) |

## 自动检查

- 专项测试：14/14 通过。
- 全量测试：242/245 通过；3 个失败均为既有旧素材测试依赖已清理的 `_temp` 清单，与本次共用组件改动无关。日志见 [full-tests.log](logs/full-tests.log)。
- TypeScript strict：通过，见 [typescript.log](logs/typescript.log)。
- 架构、Cocos 兼容、UI 规格、工作区校验：通过。
- Web 构建：`build Task (web-mobile) Finished`，产物时间 2026-12-14 11:18:52。退出码 36 与 `build-script` 的 SIGTERM 提示和既有 P02 构建记录一致，属于项目已知默认参数/worker 收尾现象；以 Finished、产物更新和实际运行截图共同判定通过。
- 抖音 IDE 与真机：本轮未做。

## 证据

- [组件前后对照](component-shape-compare.png)
- [P02 首页前后对照](p02-compare.png)
- [P05 订单前后对照](p05-compare.png)
- [P08 选炉具前后对照](p08-compare.png)
- [P04 设置前后对照](p04-compare.png)
- [P17 图鉴前后对照](p17-compare.png)
- [关键页面回归接触表](component-shape-regression-contact.png)
- [修复前页面](pages-before/)
- [修复后页面](pages/)
- [机器可读复核](review.json)

## 限制与下一步

1. 第 31 条中“图鉴格灰粗框、宝箱卡片硬阴影、面板内容偏小”等其余观感子项不在本轮选定范围，未顺手修改。
2. 第 10、18 条仍待用户决定；战斗页旧问题仍待用户补截图。
3. 请用户确认本轮前后对照。用户确认无误后，才更新问题卡第 31 条状态、阶段记录与项目状态。
