---
title: 战斗表现回退旧版验证
status: active
owner: AI
created: 2026-12-13
updated: 2026-12-13
source: 用户要求回退战斗表现；问题卡 round-01 旧截图；代码、构建与 IDE 核对
tags: [ui, combat, rollback, validation]
---

# 战斗表现回退旧版验证

## 用户决定

用户反馈当前挡板、球、掉落道具、砖块和背景“太奇形怪状”，要求改回之前的旧版。

## 回退范围

- 挡板：恢复 `v05.paddle.wooden-tongs` 旧素材与横向旋转方式。
- 砖块：恢复 `brick-normal/heavy/eye/rebound/shield-128` 旧素材；官模砖恢复沿用火眼砖映射。
- 背景：恢复旧版深青战斗底色、网格和边界描边。
- 掉落物：恢复旧版渲染位置与重叠表现，不再做边界收拢和避让。
- 球：映射未改动，确认仍为旧版 `ball-ember-128`。
- 保留：核心血量修复、HUD 信息层级、操作提示、UI 面板与九宫格系统。

## 验证

- 全量测试：218/218 通过。
- TypeScript 严格检查：通过。
- Web 实际运行截图：31 个动作，console error 0，exception 0。
- 回退后战斗截图与问题卡 round-01 旧截图对比：背景、砖块、挡板、球和掉落物均为旧版造型。
- Release：主包 2,089,089 字节，总包 15,970,463 字节；AppID 正确；自动化 API 已裁剪。
- 抖音 IDE：编译触发成功；日志 319 条，error 0，最终 `P0 assets ready; failures=0`。

## 证据

- Web 截图：`docs/validation/evidence/2026-12-13-combat-rollback/web/`
- IDE 截图与日志：`docs/validation/evidence/2026-12-13-combat-rollback/ide/`
- 新真机二维码：`docs/validation/evidence/2026-12-13-combat-rollback/ide/preview-qrcode.png`
- 预览链接：<https://t.zijieimg.com/i4Ft65HY/>

## 边界

- 本次按用户要求回退观感，旧版已知的“重型砖空心、挡板辨识度低、背景偏暗、掉落物可能贴边”等问题会重新出现。
- 新二维码仍需用户真机确认。
