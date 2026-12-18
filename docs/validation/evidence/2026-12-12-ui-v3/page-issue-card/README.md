---
title: 页面问题卡证据
status: active
owner: AI
created: 2026-12-12
updated: 2026-12-13
source: 用户提供截图 + AI 裁切放大与素材核对
tags: [ui, issues, evidence, real-device, furnace-fire]
---

# 页面问题卡证据

对应的问题卡：[页面问题卡（真机截图核对）](<../../../../design/2026-12-12-ui-page-issue-card.md>)。2026-12-13 起的修改后复核记在续篇 [页面问题卡 · 第 2 轮（修改后复核）](<../../../../design/2026-12-13-ui-page-issue-card.md>)。

每一批截图放一个子目录 `round-NN`。原图由用户提供，原样保存，不改内容；`zoom-*.png` 是从原图裁切后整数倍放大的核对图；`check-*.png` 是对游戏素材文件的核对图，不是游戏截图。

## 第 1 批：round-01（2026-12-12 晚）

| 文件 | 内容 | 对应问题卡 |
|---|---|---|
| [01-p10-battle.png](<round-01/01-p10-battle.png>) | 图1，战斗页原图，544×968 | 第 3、4、7、9、12、13、14 条 |
| [02-p07-order-popup.png](<round-01/02-p07-order-popup.png>) | 图2，接单弹窗原图，766×1450 | 第 1、2、4、5、8、9、15 条 |
| [03-p05-scene-orders.png](<round-01/03-p05-scene-orders.png>) | 图3，场景订单页原图，692×1460 | 第 1、4、5、6、8、9、14、15 条 |
| [04-p08-tool-select.png](<round-01/04-p08-tool-select.png>) | 图4，开工前选炉具页原图，710×1454 | 第 1、4、5、8、9、15 条 |
| [05-p02-home.png](<round-01/05-p02-home.png>) | 图5，场景大厅原图，536×1158 | 第 3、4、5、8、10、11、14、15 条 |
| [zoom-battle.png](<round-01/zoom-battle.png>) | 图1 顶部信息条放大 3 倍 | 第 3、4、7、14 条 |
| [zoom-detail.png](<round-01/zoom-detail.png>) | 图2 的标题放大 3 倍、「交货规则」一块放大 2 倍 | 第 1、2、4 条 |
| [zoom-list.png](<round-01/zoom-list.png>) | 图3 的标题框、三个宝箱小框、五个价格放大 2 倍 | 第 1、4、6、15 条 |
| [zoom-lobby.png](<round-01/zoom-lobby.png>) | 图5 的场景卡文字和全部按钮放大 3 倍 | 第 3、5、14、15 条 |
| [check-white-bg-sprites-4x.png](<round-01/check-white-bg-sprites-4x.png>) | 8 个素材文件放大 4 倍，放在深青底上（#0d1f24）。带白板的 7 个：`carousel-lamp-rack`、`qing-striker`、`sickle`、`buddhist-lamp-stand`、`ware-xiaotongzhong`、`cable-ring`、`core-furnace`（B07 目录）；不带白板的对照：`ware-denggou` | 第 8 条 |

机器可读记录：[validation.json](<round-01/validation.json>)。

## 第 2 批：round-02（2026-12-12 23:00）

用户这次发的 5 张里，前 4 张与 round-01 的 01–04 逐像素完全相同（差异像素 0），不重复存；只有第 5 张是新的。

| 文件 | 内容 | 对应问题卡 |
|---|---|---|
| [01-p10-battle-alt.png](<round-02/01-p10-battle-alt.png>) | 图6，战斗页原图，790×1452，按用户原图逐字节保存 | 第 3、4、7、9、12、13、14、17、18 条 |
| [zoom-battle-alt-bricks.png](<round-02/zoom-battle-alt-bricks.png>)、[zoom-battle-alt-hud.png](<round-02/zoom-battle-alt-hud.png>)、[zoom-battle-alt-paddle.png](<round-02/zoom-battle-alt-paddle.png>)、[zoom-battle-alt-left.png](<round-02/zoom-battle-alt-left.png>) | 图6 的砖块区、顶部信息条、底部挡板、左边缘掉落物放大图 | 第 7、13、17 条 |
| [check-ui-assets.png](<round-02/check-ui-assets.png>) | 四张素材文件放在深青底上：`panel-main-720w.png`、`ticket-tall-720w.png`、`c03.png`、`brick-heavy-128.png` | 第 2、4、13 条、第 16 条 |

说明见 [round-02/README.md](<round-02/README.md>)，机器可读记录见 [round-02/validation.json](<round-02/validation.json>)。

## 第 3 批：round-03（2026-12-13）

用户 2026-12-13 发来 10 张截图，说这是把第 1、2 批的问题清单交给工人修改之后的版本。对应的问题卡是续篇 [页面问题卡 · 第 2 轮（修改后复核）](<../../../../design/2026-12-13-ui-page-issue-card.md>)（图7–图16）。

| 文件 | 内容 | 对应问题卡 |
|---|---|---|
| [01-p03-shop.png](<round-03/01-p03-shop.png>)、[02-p05-scene-orders.png](<round-03/02-p05-scene-orders.png>)、[03-p02-home.png](<round-03/03-p02-home.png>)、[04-p01-story-1.png](<round-03/04-p01-story-1.png>)、[05-p01-story-2.png](<round-03/05-p01-story-2.png>)、[06-p01-story-3.png](<round-03/06-p01-story-3.png>)、[07-p17-codex.png](<round-03/07-p17-codex.png>)、[08-p06-chest-equipment.png](<round-03/08-p06-chest-equipment.png>)、[09-p07-order-intro.png](<round-03/09-p07-order-intro.png>)、[10-p08-tool-select.png](<round-03/10-p08-tool-select.png>) | 图7–图16 原图，按用户发来的文件逐字节复制；校验值见 validation.json | 续篇第 2 节 |
| [zoom-01](<round-03/zoom-01-p03-shop.png>)、[zoom-02](<round-03/zoom-02-p05-scene-orders.png>)、[zoom-03](<round-03/zoom-03-p02-home.png>)、[zoom-04](<round-03/zoom-04-p01-story-1.png>)、[zoom-05](<round-03/zoom-05-p01-story-2.png>)、[zoom-06](<round-03/zoom-06-p01-story-3.png>)、[zoom-07](<round-03/zoom-07-p17-codex.png>)、[zoom-08](<round-03/zoom-08-p06-chest-equipment.png>)、[zoom-09](<round-03/zoom-09-p07-order-intro.png>)、[zoom-10](<round-03/zoom-10-p08-tool-select.png>) | 每张截图一张核对图：左边是原图并标出红框，右边是编号对应的放大细节（整数倍放大，深灰底） | 续篇第 2 节 |
| [check-rack-icon.png](<round-03/check-rack-icon.png>) | 走马灯架图标在游戏里的样子（5 倍），和它的四档素材文件（4 倍，放在锁定票面的灰色上） | 续篇第 3 节第 8 条①、第 6 节 |
| [check-workers-web-vs-user.png](<round-03/check-workers-web-vs-user.png>) | 工人 12-13 02:21 自己存的四张网页截图，和用户同页面的截图并排 | 续篇第 6 节 |

机器可读记录：[round-03/validation.json](<round-03/validation.json>)。

这一批的边界：

- 十张原图都是 PNG 文件，逐字节复制，没有转存。
- 这一批没有战斗页截图。
- 截图带着手机外框，来源是真机还是模拟器没有记录。
- 只看了画面，这一轮没有读游戏代码。

## 这批证据的边界

- 截图对应的构建版本、手机型号和系统版本没有记录；判断它是「2026-12-12 下午首页对齐之后的版本」是推断，依据是大厅画面和 P02 验证记录的首页截图一致。
- 只看了画面。触摸热区、帧率、音效没有验证，也没有录屏。
