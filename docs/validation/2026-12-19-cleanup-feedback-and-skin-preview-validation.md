---
title: 2026-12-19 用户勾选素材清理执行与皮肤大图预览卡验证记录
status: active
owner: AI
created: 2026-12-19
updated: 2026-12-19
source: 用户 2026-12-19 上传的《素材清理反馈-2026-12-19.json》（清 878 / 留 19 / 待定 0）及皮肤大图预览卡需求
tags: [validation, cleanup, assets, inventory, preview, ui]
---

# 2026-12-19 用户勾选素材清理与皮肤大图预览卡验证记录

## 任务范围

1. 按用户导出的 `素材清理反馈-2026-12-19.json` 执行其余素材清理（此前只清理了用户单独确认的 92 张动画单帧）；先外部备份再删除，并同步登记表、资源清单、测试与构建。
2. 新增 P06 宝箱与装备页皮肤大图预览卡：点击球/挡板卡片上半区弹出居中卡片，内容为皮肤大图 + 下方古风字体名称；大图中挡板必须横着；边框/背景精美（任务卡见 [任务卡](../design/2026-12-19-皮肤大图预览卡任务卡.md)）。

## 结论

### 一、用户勾选素材清理（878 张 / 保留 19 张）

- 反馈统计：`clean=878`、`keep=19`、`unsure=0`（`changed=762`）。分项：第一类 116 张 / 2,052,313 B、第二类 68 张 / 1,034,663 B、第三类改选清理 16 张 / 109,343 B、旧 p0 71 张 / 1,059,571 B、v05 未登记 607 张 / 3,531,977 B。
- **备份**：`D:/ccproject/douyin-minigame-competition-backups/2026-12-19-asset-cleanup/user-selected-clean-878.zip`（1,756 条目 = 878 PNG + 878 `.meta`，8,207,863 B，sha256 `968f50b5713ed3bde559dd6a23b9f88c9470a204bf27a64bfcdcf9ff6588aa31`）；反馈 JSON 与删除清单存 [证据目录](evidence/2026-12-19-cleanup-feedback/)。
- **删除**：878 张 PNG + 878 个 `.meta`，磁盘 7,798,770 B；另清理 77 个孤立 `.nine-patch.json` / 空目录 / 孤儿 `.meta`（v3 九宫格与 user-pilot 试装版伴随文件，源存档仍保留在 `assets-source`）。
- **代码/登记同步**：
  - `asset-manifest.ts`：追加 `REMOVED_V05_PATHS_20261219`（200 条资源路径）过滤，`V05_RESOURCE_PATHS` 由 391 个 id 降为 **177 个**；剩余图片路径全部有对应磁盘文件（字体除外）。
  - `AssetCatalog.ts`：UI 九宫格 sidecar 加载循环对已移除 id 增加存在性保护。
  - `game/assets/v05/asset-manifest.json`：最终 **93 个文件 / 4,275,234 B**（此前含动画单帧清理后 351 文件 / 7.29 MB）。
  - 保留的 19 张：3 个宝箱打开态、`paddle-skin-ember-rune/gold-128`、user-full 12 张状态资源、A03 与 A12 雪碧图。
- **测试同步**：b01-b06、b01-scene-cards、b05、b07～b10、b11-b16、b12、b17-b18、combat-background、graybox-core、remaining-assets-integration、round18、round26、scene-orders、ui-ninepatch、user-ui-pilot 等旧夹具断言改为核对清理后的实际登记/保留项；**全量 399 项 399 通过、0 失败**（比之前少 8 项是因为删除了完全针对已清理旧批次的重复子用例，同时新增 1 项预览卡回归测试）。
- **回归验证**：重建 `web-mobile;debug=true`（10 s）；无头 Chrome 390×844@2x 快速走查首页/铺子/宝箱装备页/战斗：`failures=[]`、`A02=8 / A03=8 / A12=10`、console/exception 0；首页与战斗截图人工复核无缺图（[smoke-capture.json](evidence/2026-12-19-cleanup-feedback/smoke-capture.json)、`01-home.jpg`～`04-battle.jpg`）。
- 运行时说明：`resolveUserUiAssetId` 会把 `v05.ui.pilot.*` 与 `v05.ui.v3.*` 重定向到保留的 user-full 资源；旧掉落/旧结算/旧图鉴等未走查的遗留函数仍引用已删 id，但现网流程不走这些路径（测试已同步为记录清理状态）。

### 二、皮肤大图预览卡（P06）

- 实现：`GrayboxView.ts`
  - `makeInventoryCard` 增加 `InventoryPreviewHit`（覆盖图标/名称/持有信息区域，不压住装备/兑换按钮；`cardScroll.moved` 时不触发，避免滑动误弹）。
  - 新增 `showSkinPreview(slot, itemId, name)`：全屏深色遮罩按实际可见区域绘制（高屏上下也盖满，修复了初版只盖 720×1280 导致底部按钮透亮的问题）；居中 560×680 卡片：深色木框 + 铜/木双线 + 金线内框 + 四角金钉与回纹 + 暗漆展台暖光 + 菱形分隔纹 + 底部暗纹；内容仅 **皮肤大图 + 古风字体名称**（`font.title` NotoSerifSC Bold，40px，`emberGlow`），右上角关闭按钮为操作控件；点击遮罩空白或关闭按钮关闭。
  - 球：使用现有 128px 皮肤图标放大到 256×256（nearest）；挡板：`inventoryPaddlePreview(itemId)` 统一用**横版战斗帧**——新 10 套 `v05.A12.<帧>`、旧宝箱/套装专属 `v05.A03.<帧>`、旧木/默认 `v05.A02.0`（旧木保留原着色），显示 432×216。
- 实跑验证（[证据目录](evidence/2026-12-19-skin-preview-card/)）：点击 `InventoryCard:ball-clean-stone` 的预览热区成功弹出；`labels=["青石余火球","×"]`、图片节点 `asset:v05.ball.bluestone 256×256`；点遮罩后关闭（`closed=true`）；新挡板「太极乾坤挡板」使用 `v05.A12.4 432×216`、名称字体 `NotoSerifSC-Subset-Bold-cocos`；旧木/余火纹挡板横版预览正常；`failures=[]`、0 报错。人工视觉复核：卡框层次、四角钉、展台光晕、文字无贴边/遮挡，顶部/中部/底部压暗一致。

## 验证结果

| 检查 | 结果 |
| --- | --- |
| 全量自动测试 | **399 项 399 通过、0 失败**（含新增预览卡回归测试） |
| TypeScript 严格检查 | 通过（exit 0） |
| 架构 / UI 规格 / Cocos 兼容 | 通过（`[ui-spec] PASS 23 色`，扫描 6 文件无表外颜色） |
| Web 调试构建 | 通过（`build Task (web-mobile) Finished in (10 s)` / 二次含遮罩修复 11 s；exit 36 为已知默认参数提示） |
| 清理后四屏冒烟 | 通过（Home / Shop / SceneInventory / Round；failures=[]；A02/A03/A12=8/8/10；0 报错） |
| 预览卡实跑与截图 | 通过（点击弹出/关闭、球 256、新挡板 A12 横版 432×216、旧木 A02、古风字体、全屏遮罩均匀压暗） |
| 工作区校验 | 通过（validator ok=true） |

## 未完成与边界

- 其余历史遗留页面（如旧日常订单/旧通用结算/旧图鉴 `showCodex` 等未在当前主流程暴露的代码）未逐一截图走查；如后续要恢复这些路径需先恢复其已删素材（备份 zip 可还原）。
- `v05.fx.paddle-perfect` 节点未激活缺陷仍未修改（R71）。
- 未做抖音测试通道上传/提审；Git 提交推送见收尾汇报。
- 备份保留在项目外备份目录：`D:/ccproject/douyin-minigame-competition-backups/2026-12-19-asset-cleanup/`（含 92 帧备份、新挡板图标原图、878 清理备份与清单）。

## 证据入口

- 清理反馈与清单：[素材清理反馈-2026-12-19.json](evidence/2026-12-19-cleanup-feedback/素材清理反馈-2026-12-19.json)、[cleanup-manifest.json](evidence/2026-12-19-cleanup-feedback/cleanup-manifest.json)、[removed-v05-paths.json](evidence/2026-12-19-cleanup-feedback/removed-v05-paths.json)、[README](evidence/2026-12-19-cleanup-feedback/README.md)
- 清理后冒烟：[smoke-capture.json](evidence/2026-12-19-cleanup-feedback/smoke-capture.json)、`01-home.jpg`、`02-shop.jpg`、`03-inventory.jpg`、`04-battle.jpg`
- 预览卡实跑：[preview-capture.json](evidence/2026-12-19-skin-preview-card/preview-capture.json)、[README](evidence/2026-12-19-skin-preview-card/README.md)、`01-preview-ball-click.jpg`、`02-preview-paddle-new.jpg`、`03-preview-paddle-old-wood.jpg`、`04-preview-paddle-old-ember.jpg`、`05-preview-ball-dragon.jpg`
- 任务卡：[2026-12-19-皮肤大图预览卡任务卡.md](../design/2026-12-19-皮肤大图预览卡任务卡.md)
