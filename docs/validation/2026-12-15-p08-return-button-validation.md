---
title: P08 选炉具空态返回按钮改造验证
status: active
owner: AI
created: 2026-12-15
updated: 2026-12-15
source: 用户反馈（空态“去铺子”按钮过小，要求改为同尺寸“返回”并去掉图标）
tags: [validation, p08, ui, return-button]
---

# P08 选炉具空态返回按钮改造验证

## 1. 问题与目标

- 用户指出：没有炉具时，页面底部“去铺子”按钮很小，且文案与实际返回行为不一致。
- 目标：把它改成与“开炉”一样大的“返回”按钮，去掉图标，点击后回到本场景接单页。
- 非空态（已有炉具）保持原布局，不新增返回按钮。

## 2. 改动

- 在 `GrayboxView.ts` 中为空态单独设置动作区：`开炉` 与 `返回` 均为 270×48 逻辑像素，即 540×96 屏幕像素，水平居中、垂直等距堆叠。
- 空态按钮文案由“去铺子”改为“返回”，不再传炉具图标。
- 点击动作保持与页面左上角返回一致：有场景时发送 `OPEN_SCENE_ORDERS`，否则发送 `OPEN_ORDERS`。
- 新增 P08 布局回归断言与真实触摸截图脚本，锁定同尺寸、无图标、返回接单页和开炉进战斗。

## 3. 验证结果

### 3.1 静态与自动测试

| 检查 | 结果 |
|---|---|
| P08 专项 | 8/8 通过 |
| 全量测试 | 287/300；13 项均为当前基线既有素材/旧断言失败，与本次无关 |
| UI 规格 | 通过 |
| 架构检查 | 通过 |
| Cocos 兼容检查 | 通过 |
| MVP 工作区校验 | 通过（42 目录 / 116 文件 / 14 根目录） |

全量测试使用项目加载器：`node --import ./tests/register-ts-loader.mjs --test <tests/*.test.mjs>`。

### 3.2 构建与真实运行

- Cocos Creator 3.8.8 重建 `web-mobile` debug，构建任务 26 秒完成；退出码 36 为项目既有提示，日志含 `build Task (web-mobile) Finished`。
- 浏览器视口 390×844、DPR 2，真实触摸与节点探针结果：
  - 空态只有“开炉”“返回”两个动作；两者均为 540×96，图标节点数均为 0。
  - 点击“返回”进入 `SceneOrders` 接单页。
  - 再次进入空态点击“开炉”进入 `Round` 战斗。
  - 有 4 件炉具时仍只显示原“不带炉具 / 开炉”，不出现额外返回按钮。
  - console error 0、exception 0。

## 4. 证据

- 验证数据：`evidence/2026-12-15-p08-return-button/p08-return-button-evidence.json`
- 空态整页：`evidence/2026-12-15-p08-return-button/p08-return-empty-full.png`
- 按钮特写：`evidence/2026-12-15-p08-return-button/p08-return-empty-buttons.png`
- 返回后接单页：`evidence/2026-12-15-p08-return-button/p08-return-after-tap.png`
- 有炉具回归：`evidence/2026-12-15-p08-return-button/p08-tools-full.png`
- 构建与测试日志：`evidence/2026-12-15-p08-return-button/logs/`

## 5. 边界与未决项

- 本轮只重建 Web 调试包并实跑验证，未重打抖音 Release 包、未生成新真机预览二维码。
- 未提交 Git；是否单独提交由用户决定。
- 13 项既有测试失败未在本次扩大修复范围。
