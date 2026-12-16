---
title: 2026-12-16 两处按钮样式调整验证（玩法说明同款 / 查看场景订单居中长条）
status: active
owner: AI
created: 2026-12-16
updated: 2026-12-16
source: 用户两张截图提出的按钮样式微调
tags: [validation, ui, button-style, douyin-minigame]
---

# 2026-12-16 两处按钮样式调整验证

## 1. 本次改动

在上一轮四处界面改动基础上，按用户两张截图做两处按钮样式微调：

1. 主页「玩法说明」从棕色 compact 小按钮改为与「开始营业」同款金框大按钮（图1）。
2. 场景大厅「查看场景订单」从偏左窄按钮恢复成上一版居中长条（图2）。

## 2. 代码落点

- `game/assets/scripts/presentation/GrayboxView.ts`
  - `renderIntroScene()`：玩法说明按钮改为 `P01_INTRO_LAYOUT.buttonWidth × buttonHeight`（420×96），`primary=true`、字号 24、素材 `v05.ui.pilot.home.button.primary`，与开始营业同款。
  - `P02_HOMEPAGE_LAYOUT.primary`：`{ x: 40, y: 453, width: 184, height: 48 }` → `{ x: 45, y: 453, width: 270, height: 48 }`，屏幕坐标由偏左 368 宽恢复为居中 540×96 长条。
- 测试：`p02-homepage-layout.test.mjs`、`shop-guide-temple-layout.test.mjs` 同步更新尺寸断言；后者新增玩法说明同款的断言。
- 取证脚本：`scripts/capture-homepage-nav-rework.mjs` 新增两条检查（两按钮同宽同高、查看场景订单居中长条坐标）。

## 3. 验证结果

| 项目 | 结果 |
|---|---|
| 相关专项测试 | PASS，35/35 |
| Cocos Web Debug 构建 | PASS，`build Task (web-mobile) Finished in (24 s)`（退出码 36 为项目既有默认参数警告，以 Finished 与产物更新判定通过） |
| 无头 Chrome 实跑 | PASS，14/14 检查项，console error 0、exception 0 |
| 逐屏视觉检查 | PASS，主页与场景大厅两张截图人工确认同款金框、居中长条 |

实跑新增检查：开始营业与玩法说明同为 420×96 金框大按钮；查看场景订单屏幕坐标 `[0, -314, 540, 96]`（居中长条）。

## 4. 证据

- 实跑数据：[runtime-evidence.json](evidence/2026-12-16-button-style-fix/runtime-evidence.json)
- 截图：[01-home.png](evidence/2026-12-16-button-style-fix/pages/01-home.png)、[03-scene-hub.png](evidence/2026-12-16-button-style-fix/pages/03-scene-hub.png)

## 5. 边界与后续

- 本次仅重建 Web 调试包用于验证，未生成新真机预览二维码、未上传抖音测试通道、未提审、未上线、未提交 Git。
- 两处均为纯视觉样式调整，未改动玩法逻辑、存档结构或命令路由。
