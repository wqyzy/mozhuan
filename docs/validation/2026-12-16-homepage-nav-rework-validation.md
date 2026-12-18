---
title: 2026-12-16 四处界面改动验证（删侧边栏入口 / 玩法说明搬家 / 标题回主页）
status: active
owner: AI
created: 2026-12-16
updated: 2026-12-16
source: 用户四张截图提出的四处界面调整
tags: [validation, ui, navigation, douyin-minigame]
---

# 2026-12-16 四处界面改动验证

## 1. 本次改动

按用户四张截图的要求，在 MVP 工作树 `feature/mvp-framework` 完成四处调整：

1. 设置页删除「去抖音首页侧边栏」按钮（图1）。
2. 场景大厅删除「玩法说明」按钮（图2）。
3. 场景大厅「炉火不熄」标题牌匾可点击回主页（图3）。
4. 主页「开始营业」下方新增「玩法说明」按钮（图4）。

## 2. 代码落点

- `game/assets/scripts/presentation/GrayboxView.ts`
  - `showSettings()`：移除侧边栏按钮绘制，保留宿主复访能力的运行时接线。
  - `P02_HOMEPAGE_LAYOUT`：删除 `guide` 布局常量。
  - `showSceneHub()`：删除玩法说明按钮；标题牌匾增加透明触摸层 `TitleHomeButton`，点击发送 `BACK_TO_HOME`。
  - `renderIntroScene()`：主页模式下在「开始营业」下方绘制玩法说明按钮（y=-390，同宽 420）。
- `game/assets/scripts/presentation/ViewCommand.ts`：新增 `BACK_TO_HOME` 命令。
- `game/assets/scripts/runtime/GrayboxGame.ts`
  - `handleViewCommand()`：`BACK_TO_HOME` 回到主页。
  - `returnFromGuide()`：从主页进入玩法说明后，点「知道了」回到主页而非场景大厅。
- 测试：更新 `sidebar-capability`、`shop-guide-temple-layout`、`p02-homepage-layout` 三个既有测试文件，新增 `homepage-navigation.test.mjs`。
- 取证脚本：`scripts/capture-homepage-nav-rework.mjs`。

## 3. 验证结果

| 项目 | 结果 |
|---|---|
| 相关专项测试 | PASS，46/46 |
| 全量测试 | 305/318，13 项失败与既有基线一致（均为素材/旧断言，与本次无关） |
| 架构检查 | PASS |
| Cocos 兼容检查 | PASS |
| UI 规格检查 | PASS（23 色） |
| Cocos Web Debug 构建 | PASS，`build Task (web-mobile) Finished in (45 s)` |
| 无头 Chrome 实跑 | PASS，12/12 检查项，console error 0、exception 0 |
| 逐屏视觉检查 | PASS，4 张截图人工确认无重叠/错位 |

实跑检查项：主页保留开始营业、主页出现玩法说明、玩法说明位于开始营业下方且同宽、玩法说明可进入、玩法说明返回主页、场景大厅不再显示玩法说明、场景大厅保留炉火不熄标题、标题触摸层存在、点击标题回到主页、设置页不显示侧边栏入口、设置页保留返回按钮。

## 4. 证据

- 实跑数据：[runtime-evidence.json](evidence/2026-12-16-homepage-nav-rework/runtime-evidence.json)
- 截图：[01-home.png](evidence/2026-12-16-homepage-nav-rework/pages/01-home.png)、[02-guide.png](evidence/2026-12-16-homepage-nav-rework/pages/02-guide.png)、[03-scene-hub.png](evidence/2026-12-16-homepage-nav-rework/pages/03-scene-hub.png)、[04-settings.png](evidence/2026-12-16-homepage-nav-rework/pages/04-settings.png)

## 5. 边界与后续

- 本次仅重建 Web 调试包用于验证，未生成新真机预览二维码、未上传抖音测试通道、未提交 Git。
- 侧边栏复访能力仍保留在平台层与运行时（宿主检测、来源识别、跳转命令），只是设置页不再放入口按钮；如平台预检提出异议，需另行评估是否恢复入口。
- 图片素材与资源检查的 13 项既有失败未在本次处理。
