---
title: B04 快捷按钮图标重处理验证（去白边与等大居中）
status: active
owner: AI
created: 2026-12-15
updated: 2026-12-15
source: B04 批量样张、process-b04-icons.py 重处理、Cocos web-mobile 重建与无头 Chrome 实跑
tags: [validation, assets, icons, b04, runtime]
---

# B04 快捷按钮图标重处理验证（去白边与等大居中）

## 结论

用户反馈 P02 首页四个快捷按钮（炉具铺 / 场景宝箱 / 图鉴 / 设置）的图标“图鉴右侧带白边、按钮上大小不一、位置有的居中有的偏下”。已重写 B04 图标处理脚本并重新生成图标：

- 8 个按钮/通用图标（炉具、宝箱、图鉴、设置、分享、返回、日历、场景地图）全部去掉白边与残留碎片，内容按最长边统一缩放到 96px 并居中放进 128px 画布；
- 实跑重建后的 `web-mobile`：四个快捷按钮图标节点均为 48×48、相对按钮垂直偏移 0、运行时读取贴图 alpha 边界得到的可见中心偏移均为 0，最长边可见尺寸均为 36px；console error 0、exception 0；
- 炉钱（coin）与炉火（fire）两个资源条图标保持原文件不动，继续由 `GrayboxView.ts` 的 `P02_RESOURCE_ICON_BOUNDS` 在运行时归一可见高度，既有测试比例断言不变；
- 所有 `.meta` 的 uuid 保持不变，场景与资源清单引用不受影响。

## 问题与根因

| 现象 | 根因 |
|---|---|
| 图鉴右侧一条白/米色竖线，炉具顶部有噪点、右侧有残留线，设置右侧有碎片 | 旧脚本每格只裁掉 6% 边后再去背景，邻格卡片边框线/噪点被一起带进裁剪区域，去背景的 4 邻域漫水只清掉连通到边缘的背景，这些孤立细条留在图内 |
| 炉具手柄被切掉一部分 | 6% 边距（约 29px）大于图标到格边的距离，手柄贴格被裁 |
| 按钮上宝箱偏大、图鉴偏小、有的偏下 | 旧 `fit_icon` 只缩不放（`thumbnail(112,112)`）：本身小于 112px 的图标不放大，内容尺寸原样保留（宝箱 112×98、图鉴 69×112、炉具 81×76、设置 74×74）；居中按裁剪后的 bbox 贴到画布，但去背景后的 bbox 含残留碎片，导致视觉中心偏移 |

## 处理方案

`scripts/process-b04-icons.py` 重写后的流程（支持 `--out-dir` 预览模式，预览不写项目资源）：

1. 每格按 1% 边距取整格（499×848 的 99%），保留贴格内容（炉具手柄完整）；
2. 四角平均取背景色，边缘 4 邻域漫水去背景（容差 62，与旧版一致）；
3. 8 连通域清洗：丢弃面积 <40px 的孤立噪点；丢弃最短边 ≤12px 且距裁剪边 ≤44px 的细长残留（邻格边框线/白边）；
4. 取清洗后的 alpha 包围盒，按最长边等比缩放到 96px（最近邻，保持像素硬边），居中贴到 128×128 透明画布；
5. 96 色量化（FASTOCTREE）后输出 32 / 64 / 128px 到 `assets-source/.../processed/b04/` 与 `game/assets/v05/formal/icons-b04/`；
6. `.meta` 仅在不存在时生成，已有 `.meta` 保留原 uuid；
7. 同步更新 `contact-sheet.png`（总览标签改用系统字体，避免子集字体缺字）与 `manifest.json`（新增 `canvasPx`、`contentTargetPx`、`cellMarginRatio`、`cleaning`、`normalization`、`keptExisting` 字段，逐文件新增 `reprocessed`）。

保持不动的图标：`coin`（炉钱）、`fire`（炉火）。它们是 P02 资源条专用图标，`GrayboxView.ts` 的 `P02_RESOURCE_ICON_BOUNDS` 与 `tests/p02-homepage-layout.test.mjs` 锁定其 alpha 边界比例（炉钱 108×112、炉火 74×88，火/钱缩放比 1.2727）；资源条在 32px 图标位按该边界归一可见高度，若随批改动需同步改源码常量与测试，超出本次用户要求范围。

## 结果数据

128px 画布的 alpha 可见边界（x, y, 宽, 高）：

| 图标 | 处理前 | 处理后 | 运行时 48px 按钮可见尺寸 | 可见中心偏移 |
|---|---|---|---|---|
| 炉具 furnace | (23,44) 81×76 | (16,21) 96×86 | 36 × 32.25 | 0, 0 |
| 宝箱 chest | (8,15) 112×98 | (16,22) 96×84 | 36 × 31.5 | 0, 0 |
| 图鉴 codex | (30,8) 69×112 | (26,16) 76×96 | 28.5 × 36 | 0, 0 |
| 设置 settings | (27,46) 74×74 | (16,16) 96×96 | 36 × 36 | 0, 0 |
| 分享 share | — | (19,16) 90×96 | — | — |
| 返回 back | — | (19,16) 89×96 | — | — |
| 日历 calendar | — | (17,16) 94×96 | — | — |
| 场景地图 map | — | (16,16) 96×95 | — | — |
| 炉钱 coin（保持） | (10,8) 108×112 | 不变 | — | — |
| 炉火 fire（保持） | (27,32) 74×88 | 不变 | — | — |

新旧对照见 [before-after-48.png](evidence/2026-12-15-b04-icon-rework/before-after-48.png) 与 [codex-edge-compare.png](evidence/2026-12-15-b04-icon-rework/codex-edge-compare.png)。

## 验证结果

| 检查 | 结果 | 证据 |
|---|---|---|
| 脚本预览模式（10 个图标） | PASS：每个图标保留 1 个主体连通域，噪点/贴边残留全部丢弃 | [contact-sheet.png](../../assets-source/furnace-fire/assets/asset-batch-20261209/processed/b04/contact-sheet.png) |
| 资源与源文件一致 | PASS：processed/b04 与 game 目录 PNG 逐字节一致，32/64/128 尺寸正确 | `manifest.json` |
| `.meta` uuid 稳定 | PASS：8 个重处理图标的 32/64/128 `.meta` uuid 与处理前一致 | [runtime-evidence.json](evidence/2026-12-15-b04-icon-rework/runtime-evidence.json) 生成前核对 |
| Cocos web-mobile 重建 | PASS：`build Task (web-mobile) Finished in (46 s)`，构建产物 native PNG 与源文件逐像素一致 | [web-build.stdout.log](evidence/2026-12-15-b04-icon-rework/logs/web-build.stdout.log) |
| 实跑图标几何与运行时贴图 alpha | PASS：四个快捷按钮图标节点 48×48、垂直偏移 0；运行时贴图 alpha 边界与源文件一致，可见最长边均为 36px、中心偏移 0 | [runtime-evidence.json](evidence/2026-12-15-b04-icon-rework/runtime-evidence.json) |
| 实跑截图人工检查 | PASS：P02 首页四个图标等大、垂直居中、无白边；P04 设置页 64px 齿轮图标干净居中 | [p02-shortcuts-closeup.png](evidence/2026-12-15-b04-icon-rework/p02-shortcuts-closeup.png)、[p04-settings-after.png](evidence/2026-12-15-b04-icon-rework/p04-settings-after.png) |
| console error / exception | PASS：0 / 0 | [runtime-evidence.json](evidence/2026-12-15-b04-icon-rework/runtime-evidence.json) |
| P02 首页专项测试 | PASS：20/20 | [p02-tests.log](evidence/2026-12-15-b04-icon-rework/logs/p02-tests.log) |
| 全量测试 | 284/300；16 项既有失败（B01/B02/B03/B06、B11–B18 素材清单 ENOENT、P16、palette-freeze、角色/器物 dry-run），均与 B04 图标无关 | [full-tests.log](evidence/2026-12-15-b04-icon-rework/logs/full-tests.log) |
| 架构 / Cocos 兼容 / UI 规格 | PASS | [architecture.log](evidence/2026-12-15-b04-icon-rework/logs/architecture.log)、[cocos-compat.log](evidence/2026-12-15-b04-icon-rework/logs/cocos-compat.log)、[ui-spec.log](evidence/2026-12-15-b04-icon-rework/logs/ui-spec.log) |
| 运行时素材使用清单同步 | PASS：重跑分析脚本后 1009 张运行包图片、observed 116 / unseen-registered 297 / unseen-bundled 596 不变，图标哈希与缩略图更新 | `docs/validation/2026-12-15-runtime-asset-usage-report.json` |

## 影响范围与边界

- 改动文件：`scripts/process-b04-icons.py`、`assets-source/.../processed/b04/`（8 个图标 ×3 档、contact-sheet、manifest）、`game/assets/v05/formal/icons-b04/`（8 个图标 ×3 档 PNG，`.meta` 仅未重写）、重建的 `game/build/web-mobile/`（调试构建，未归档为新版本）。
- 未改动：`GrayboxView.ts`、`PixelUI.ts`、`asset-manifest.ts`、`coin`/`fire` 图标、任何 `.meta` 的 uuid。
- 未做：未重打抖音 `bytedance-mini-game` Release 包，未生成新真机预览二维码；真机小尺寸清晰度仍待复验。
- 其他 4 个图标（分享、返回、日历、场景地图）同批重处理，按钮/页面中的显示同步变为等大居中；日历图标在 P05 顶栏为 42px 独立贴图，不受按钮布局影响。

## 复现

1. 预览：`py -3 scripts/process-b04-icons.py --out-dir <临时目录>`（输出 128px 图标、`contact-sheet.png`、`button-preview-48.png` 与逐图标清洗统计）；
2. 正式生成：`py -3 scripts/process-b04-icons.py`；
3. 重建 Web 调试包：`CocosCreator.exe --project game --build "platform=web-mobile;debug=true"`（先移除环境变量 `ELECTRON_RUN_AS_NODE`）；
4. 启动 `http.server` 指向 `game/build/web-mobile` 与可调试 Chrome（CDP 9333），运行 `_temp/b04-icon-rework/capture-p02-icons.mjs` 复核 `runtime-evidence.json` 与截图。
