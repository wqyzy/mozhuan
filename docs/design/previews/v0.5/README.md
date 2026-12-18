---
title: v0.5 全页面效果预览
status: active
owner: AI
created: 2026-12-02
updated: 2026-12-02
source: game-design v0.5 定稿口径与现有 P0 素材
tags: [preview, ui, v0.5, furnace-fire]
---

# v0.5 全页面效果预览

> 本套预览使用现有 P0 素材 + HTML/CSS 绘制新增核心/回弹砖/面板，用于确认信息层级、明亮度、流程与素材需求；不是最终 Cocos 运行截图。实现后仍需按 AGENTS.md 导出真实运行截图复验。

## 总览

- [全部页面接触表](<renders/contact-sheet.png>)
- [每日三选一](<renders/daily-orders.png>)
- [接单确认](<renders/order-intro.png>)
- [置办炉具（明亮版）](<renders/tool-select.png>)
- [官模选阵](<renders/layout-select.png>)
- [战斗开局](<renders/battle-start.png>)
- [260 砖密集战斗](<renders/battle-dense.png>)
- [手动改炉](<renders/boost-choice.png>)
- [Boss 护盾](<renders/boss-shield.png>)
- [Boss 核心](<renders/boss-core.png>)
- [终结慢镜](<renders/core-finish.png>)
- [成功结算](<renders/settlement-success.png>)
- [失败结算](<renders/settlement-fail.png>)
- [器物图鉴](<renders/codex.png>)
- [图鉴套装奖励](<renders/codex-reward.png>)
- [设置](<renders/settings.png>)
- [炉具铺](<renders/shop.png>)

## 视觉检查结论

- 工具选择页已改为浅米白信息面板，收益/代价同权，文字与复杂背景分离。
- 每日三单同屏，主 CTA 唯一，订单等级与奖励可比较。
- 战斗页同时显示核心 HP、料砖数量、炉热与余火；260 块砖下核心、回弹砖、余火珠和老火钳仍可追踪。
- 手动改炉页明确“无倒计时、不自动选择”。
- Boss 护盾与核心阶段形状、颜色和 HUD 主次清楚。
- 结算页成功/失败都明确价格、图鉴进度与进入第二天。
- 图鉴 25 格、套装奖励与挡板皮肤入口可见。

## 后续素材清单

- [素材 Agent 生成清单](../../asset-requests/v0.5-asset-request.md)
- [机器可读 JSON](../../asset-requests/v0.5-asset-request.json)
