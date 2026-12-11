---
title: 剩余11组素材统一整合验证
status: active
owner: AI
created: 2026-12-10
updated: 2026-12-10
source: B01/B02/B03/B06、B11/B13/B14/B15/B16、B17/B18 三路并行素材处理与根agent统一整合
tags: [validation, assets, remaining-groups, integration, rc-25]
---

# 剩余11组素材统一整合验证

## 结论

剩余 11 组已完成素材处理、Cocos 导入与页面渲染接入。至此 18 组素材均已有正式适配版本；样张固有缺口保留现有回退并进入最终补材账本。

## 并行交付计数

| 批次 | 逻辑素材 | 正式 PNG | 说明 |
|---|---:|---:|---|
| B01/B02/B03/B06 | 40 | 120 | 背景、面板、按钮、HUD |
| B11/B13/B14/B15/B16 | 55 | 168 | 卡牌装备、特效、结算引导、图鉴皮肤、通用界面 |
| B17/B18 | 20 | 60 | 余火球、挡板及专项特效 |
| 合计 | 115 | 348 | 均配对 nearest 过滤 .meta |

## 整合结果

| 检查组 | 结果 |
|---|---|
| 自动测试 | PASS，159/159 |
| TypeScript strict | PASS |
| 架构与 Cocos 兼容 | PASS |
| Web 构建 | PASS |
| Web 实际页面截图 | PASS，30 张，console error 0，异常 0 |
| 首屏黑帧 | 已通过延长大素材包渲染等待修复 |
| B01 场景背景 | PASS，店铺、铺内、图鉴、五场景与章节过渡已接入 |
| B02 面板 | PASS，主面板、票券、对话框与战斗 HUD 已接入 |
| B03 按钮 | PASS，主/次按钮默认、按下、禁用与选中态已接入 |
| B06 HUD | PASS，炉热、核心 HP、新手提示框已接入 |
| B11 卡牌/落物/装备 | PASS，四张改炉卡、四类落物、球/钳道具组已接入 |
| B13 特效 | PASS，落物光环、命中星芒、超载光环与白热边缘已接入 |
| B14 结算/引导/布局 | PASS，成功/失败结算、三引导、三布局与横幅已接入 |
| B15 图鉴/皮肤/分享 | PASS，五器物图鉴、火纹标记、三皮肤与分享卡已登记接入 |
| B16 通用界面 | PASS，场景/炉具页头、对话框与设置相关资源已接入 |
| B17/B18 球种/挡板 | PASS，6 球种、6 挡板、拖尾光环、护盾与完美命中特效已接入 |
| Release 构建 | PASS |
| Release 语法、AppID、自动化裁剪 | PASS |
| Release 主包 | 2,074,444 字节，低于 4 MiB |
| Release 总包 | 14,045,426 字节，低于 20 MiB |
| 工作区 validator | PASS |
| 真机预览 | <https://t.zijieimg.com/i4N3sWc5/> |

候选版本：`v0.1.0-rc.25-remaining-assets`。

## 已知缺口与回退

| 缺口 | 当前处理 |
|---|---|
| B01 样张缺独立战斗背景 | 保留现有代码绘制战斗背景 |
| B02 未交付 9-patch JSON | 使用缩放精灵与代码回退 |
| B03 缺底部模块坞和小动作按钮 | 保留现有代码绘制变体 |
| B11 缓时/宽板落物与样张可见对象不一致 | 保留稳定 ID，标记最终补材 |
| B14 结算缺顾客交付情节 | 保留炉具特写结算，标记最终补材 |
| B16 第十格无独立对象 | 未伪造素材，保留现有回退 |
| B17/B18 为静态样张 | 动画时序继续由运行时控制 |

完整缺口账本见 [素材覆盖缺口与最终整体补材记录](../design/2026-12-10-asset-coverage-gaps.md)。

## 证据入口

- [B01/B02/B03/B06 验证](<2026-12-10-b01-b06-assets-validation.md>)
- [B11/B13/B14/B15/B16 验证](<2026-12-10-b11-b16-assets-validation.md>)
- [B17/B18 验证](<2026-12-10-b17-b18-assets-validation.md>)
- [Web 运行证据](<../validation/evidence/2026-12-10-remaining-assets/web/evidence.json>)
- [Web 截图接触表](<../validation/evidence/2026-12-10-remaining-assets/web/contact-sheet.png>)
- [rc.25 构建清单](<../../builds/v0.1.0-rc.25-remaining-assets/manifest.json>)

## 后续门禁

真机小尺寸清晰度、触摸热区、30 分钟稳定性、20 次前后台切换、5 人盲测、合规与 TRAE 证据链仍待完成。本候选不代表可上线或可提交。
