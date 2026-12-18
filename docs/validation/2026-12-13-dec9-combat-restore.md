---
title: 恢复 12 月 9 日 A 方向战斗版验证
status: active
owner: AI
created: 2026-12-13
updated: 2026-12-13
source: 用户确认 12 月 9 日 A 方向截图；rc15 构建归档；代码、Web/Release 与 IDE 核对
tags: [ui, combat, restore, validation]
---

# 恢复 12 月 9 日 A 方向战斗版验证

## 用户决定

用户先要求回退旧版，查看历史对照图后明确选择 12 月 9 日 A 方向版本，并要求按该版本修复。

## 恢复内容

- 砖块：恢复 rc15 的代码绘制造型，不再使用 B12 砖块图片。
- 核心：恢复代码绘制圆形炉心，不再使用 B12 核心图片。
- 挡板：恢复 A02/A03 动画与代码绘制旧火钳造型，不再使用 B18 木火钳图片。
- 余火球：恢复代码绘制旧余火球与统一视觉半径。
- 掉落物：恢复代码绘制圆形图标与旧位置表现。
- 背景：恢复深青网格战斗背景，不显示后期 Boss 图片。
- 保留：当前 HUD 信息层级、核心血量完整显示、操作提示、UI 面板与九宫格系统。

## 验证

- 全量测试：218/218 通过。
- TypeScript 严格检查：通过。
- Web 实际运行截图：31 个动作，console error 0，exception 0。
- 与用户确认的 12 月 9 日截图对比：砖块、核心、挡板、余火球、掉落物和背景均为同版造型。
- Release：主包 2,085,917 字节，总包 15,967,291 字节；AppID 正确；自动化 API 已裁剪。
- 抖音 IDE：编译触发成功；日志 318 条，error 0，最终 `P0 assets ready; failures=0`。

## 证据

- Web 截图：`docs/validation/evidence/2026-12-13-dec9-combat/web/`
- IDE 截图与日志：`docs/validation/evidence/2026-12-13-dec9-combat/ide/`
- 新真机二维码：`docs/validation/evidence/2026-12-13-dec9-combat/ide/preview-qrcode.png`
- 预览链接：<https://t.zijieimg.com/i4FtVcav/>

## 边界

- 本次只恢复用户确认的战斗表现，不恢复旧 HUD；核心血量等可读性修复保留。
- 新二维码仍需用户真机确认。
