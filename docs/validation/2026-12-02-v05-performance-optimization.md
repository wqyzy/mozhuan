---
title: v0.5 白热超载卡顿优化记录
status: active
owner: AI
created: 2026-12-02
updated: 2026-12-02
source: 用户真机卡顿反馈、GrayboxView/AssetCatalog 逐帧热点审查与 Release 构建
tags: [validation, performance, v0.5, overdrive]
---

# v0.5 白热超载卡顿优化记录

## 1. 问题

用户真机反馈整体卡顿，白热超载时明显。判定为 P0 性能问题，优先修复渲染热点，不通过单纯关闭特效掩盖。

## 2. 已定位热点

- 260–420 个砖块精灵每帧重复写入 spriteFrame、位置、尺寸和颜色。
- AssetCatalog 每次获取动画帧都创建新数组。
- HUD 9 个 Label 每帧重设 string，触发不必要的文本重建。
- 白热超载可同时压入 240 个矢量粒子，叠加拖尾、震屏与 Graphics 重绘。
- 动态精灵剪枝每帧创建 420 元素键数组。
- 碎片粒子每帧创建角点数组并闭包遍历。

## 3. 优化内容

- 新增 Sprite 状态缓存，只在帧、位置、尺寸、颜色实际变化时写入。
- 动画帧数组按 group 缓存，避免每帧分配。
- HUD 文本按内容缓存，未变化不触发 Label 更新。
- 粒子池上限 240 → 160，并加入自动性能档。
- 自动性能档：平均渲染 >20ms 持续 120 帧后，粒子降至 35%、拖尾缩短、震屏减弱、顿帧 4→2。
- 动态精灵剪枝改为直接遍历 Map，删除键数组分配。
- 碎片粒子改为直接计算四个顶点，移除角点数组与闭包。
- 背景精灵只在变化时更新。
- Release 自动化剔除改为括号匹配移除方法，兼容新的 Debug API 结构。

## 4. 验证

- Node 96/96 通过。
- TypeScript strict、架构、Cocos 兼容通过。
- Release 构建通过，主包 1,956,050 字节，总包 6,660,539 字节。
- Release 语法、AppID、自动化 API 缺席门禁通过。
- 真机 FPS 与白热稳定性需用户扫码复测；当前未宣称真机性能已达标。

## 5. 复测产物

- 预览链接：https://t.zijieimg.com/i4Rg7bsm/
- [优化版预览二维码](<evidence/2026-12-02-v05-integration/v05-performance-preview-qr.png>)
