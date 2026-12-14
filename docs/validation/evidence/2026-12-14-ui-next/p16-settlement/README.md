---
title: P16 结算页四项反馈修复复核
status: draft
owner: AI
created: 2026-12-14
updated: 2026-12-14
source: 用户结算页截图反馈；Web 实际运行截图；抖音 Release 构建与预览
tags: [ui, p16, settlement, customer-identity, validation, pending-user-confirm]
---

# P16 结算页四项反馈修复复核

- 状态：**待用户确认**。代码、Web 构建、抖音 Release 构建与新预览已生成；问题卡尚未更新。
- 新预览：<https://t.zijieimg.com/i4Y61VGT/>
- 二维码：[furnace-fire-p16-preview.png](furnace-fire-p16-preview.png)

## 本轮修改

1. 成功结算顶部改为显示当前订单的真实器物素材，不再调用未登记的 `v05.result.success`。
2. 玩家文案中的“崔婶”统一改为“崔掌柜”；人物资源只使用当前 B10 素材，移除旧 P0 人物回退。
3. 删除“归因：”前缀。
4. 完成度、余火、最大连击、火眼清除改为交付面板右侧两行、每行两个，字号 20。

## 实际运行证据

- [修复前后对照](p16-compare.png)
- [P07 接单页：崔掌柜文案与当前人物](web/p07-order-intro.png)
- [P16 成功结算](web/p16-success.png)
- [P16 失败结算](web/p16-fail.png)
- [抖音 Release 实跑画面](native/p01-third-scene.png)
- [Web 运行状态与标签探针](web/evidence.json)

## 自动检查

- 结算与人物专项测试：36/36 通过。
- 架构、Cocos 兼容、UI 规格：通过。
- Web Release 与 Debug 构建：`Finished`。
- 抖音 Release 构建：`Finished`；真实 AppID、分包配置、自动化 API 裁剪与 Release 校验通过。
- Web 实跑 console error 0、exception 0。
- 新预览链接 HTTP 200。

## 构建身份

- 抖音主包 SHA-256：`A980B7E815DE78216421225C99F61D9A7E03B13F338B5C209DD02C4961FBFA81`
- 构建时间：2026-12-14 13:02
- 包体：2063 个文件，16,066,139 字节

## 边界

- 结算页成功/失败画面由 Web 实际运行验证；抖音 Release 已编译并生成预览，手机端最终显示以用户扫码复核为准。
- 用户确认无误后，再更新问题卡、页面卡与项目状态记录。
