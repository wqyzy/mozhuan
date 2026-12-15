---
title: B07/B08/B09 器物与炉具图标重处理验证（去白边、去残留、等大居中）
status: active
owner: AI
created: 2026-12-15
updated: 2026-12-15
source: B07/B08/B09 批量样张、process-b07/b08/b09 脚本重写、Cocos web-mobile 重建与无头 Chrome 实跑
tags: [validation, assets, icons, b07, b08, b09, runtime]
---

# B07/B08/B09 器物与炉具图标重处理验证（去白边、去残留、等大居中）

## 结论

用户反馈素材清单里 9 个“游戏实跑在用”图标（错金錾、风箱、分光锤、官模、灯钩、灯架、灯罩托、犁铧、小铜钟）同样存在白边、残留线、大小不一、位置偏移与内容被裁的问题，要求修复并优化素材提取与大小位置设计。已重写 B07 批处理脚本，并顺带审计全部 `game/assets/v05/formal/*` 图标，发现同一 5×2 圆角卡片样张规则下的 B08、B09 两批问题更严重（旧 16% 边距裁剪直接切掉物体并带入卡片边框线），一并重处理：

- **B07**（10 个：五件核心器物、四件炉具、炼器核心）、**B08**（10 个场景器物：提灯环、走马灯架、钟舌、磬槌、香炉、佛前灯台、锄头、镰刀、耙子、水关钩）、**B09**（10 个场景器物：线剪、花剪、手镜、发簪环、双喜镜、茶壶钩、钢索环、锚链、锚钩、器物通用器坯）共 30 个素材全部重处理；
- 128px 画布上所有素材的 alpha 包围盒最长边统一为 **96px**，中心均为 (64,64) 或 (63.5,64)（1px 取整误差），无白边、无边框线残留、无噪点碎片、无裁切；
- 被物体包围的纸色空洞（提环孔、吊环孔、剪刀握孔、链环孔、风箱提手开口、灯罩托底部镂空等）改为透明，同时保留火焰/发光核心等偏黄近白高光（佛前灯台灯芯完整）；
- 32/48/64/128px 四档全部重出，`processed` 与 `game` 目录逐字节一致，所有 `.meta` uuid 保持不变；`game/assets/v05/asset-manifest.json` 中 30 个 48px 物料的哈希/字节数已同步更新；
- 重建 `web-mobile` 后无头 Chrome 实跑：炉具铺与选炉具页 4 个炉具图标（48×48 节点）运行时可见高度均为 36px、中心偏移 0（官模 -0.19px 取整）；五个场景订单页共 25 个场景器物图标（96×96 节点、48px `.medium` 贴图）可见高度均为 72px（花剪 70px 为 35/48 取整），中心偏移 ≤1px；订单说明页与选炉具页的 128 贴图大图可见高度 144px / 72px；console error 0、exception 0；
- 目标测试 6/6 通过；全量 284/300（16 项既有失败，与本次无关）；架构、Cocos 兼容、UI 规格通过；v05 资源校验无 SHA-256 失配（仅剩既有的 96 条 UI 缺文件与总字节差异）。
- 已用新素材替换旧素材并重新打包：主仓库 `focus` 展示包的 B07/B08/B09 旧 PNG、清单、脚本、`focus-assets.json` 与展示页内嵌数据已同步为新素材；抖音 Release 重建并归档为 `v0.1.0-rc.31-b07-b09-icons`（2,244 个文件、20,598,810 B；主包 2,117,877 B、总包余量 372,710 B），包内 120 张 B07/B08/B09 native PNG 与新素材逐像素一致；zip 17,155,955 B，SHA-256 `F81C1412DE3E6F1D01DD7B1392FCEEF0003B6D900FE4ACC96F0647D69A6E62B9`。

## 问题与根因

| 现象 | 根因 |
|---|---|
| B07 风箱/官模/错金錾/小铜钟/炼器核心留下竖线残留、错金錾 900+ 浅白噪点 | 旧脚本用裁剪框四角平均取背景色，裁剪框压在卡片橙色边框线上被污染，漫水阈值失准；孤立噪点与边框线连通域未清洗 |
| B07 灯钩/分光锤/错金錾/小铜钟按钮上偏小（可见 57–74px），灯架/灯罩托/犁铧/官模/风箱偏大（106–112px） | 旧 `fit_asset` 用 `thumbnail(112,112)` 只缩不放，小图标不放大；bbox 含残留碎片导致视觉中心偏移 |
| B07 犁铧左手柄末端被切 | 旧框 `(100,950,430,1570)` 左侧切到犁刃、右侧切到手柄末端 |
| B08 走马灯架右柱被切、香炉双耳被切、佛前灯台顶沿/锄头/镰刀/耙子/水关钩末端被切；图上残留米白底块 | 旧脚本按每格 16% 边距裁剪（499×848 格 → 341×578 框），远小于卡片内缘（约 455×738），既切物体又把卡片深棕边框线与圆角带进裁剪区；四角平均取色压在边框上 |
| B09 锚链顶环、锚钩顶环、钢索环右侧、双喜镜两侧、花剪右侧、发簪环左侧、茶壶钩左侧被切；剪刀握孔/链环孔/环孔残留白纸 | 同上 16% 边距裁剪；且旧脚本只从裁剪框边缘漫水去背景，被物体包围的封闭孔洞无法去除 |
| 全部 30 个素材在按钮/订单列表中大小不一、中心偏移 | 旧 `fit_asset` 只缩不放；去背景后 bbox 含残留/裁切差异 |

## 处理方案

`scripts/process-b07-wares-tools.py`、`scripts/process-b08-scene-wares.py`、`scripts/process-b09-scene-wares.py` 统一为同一管线（均支持 `--out-dir` 预览模式，输出 128px 图标、`contact-sheet.png`、`button-preview-48.png` 与逐图标统计，不写项目资源）：

1. **裁剪框**：B08/B09 由像素扫描卡片边框线得到“边框线以内 1px”的卡片内缘矩形（B08 竖线 x 58-65/523-530/554-561/1007-1014/1040-1047/1470-1477/1504-1511/1927-1934/1961-1968/2432-2439，横线 y 69-77/818-825/871-878/1625-1631；B09 竖线 x 41-46/506-512/531-537/997-1002/1024-1030/1471-1477/1499-1505/1941-1947/1966-1972/2450-2457，横线 y 60-66/799-805/825-831/1595-1600）；B07 沿用逐对象手工框，犁铧框修正为 `(50,960,438,1520)`（右缘停在卡片边框线前一列，允许内容贴右缘）；
2. **背景色**：取整张样张主色（暖纸色：B07 `(253,245,241)`、B08 `(254,245,240)`、B09 `(254,245,238)`），不再用裁剪框四角平均；
3. **去背景**：从裁剪框四边 4 邻域漫水，容差 48；
4. **连通域清洗**：丢弃面积 `<64px` 的噪点；丢弃卡片圆角留下的角块（同时贴横边与竖边、bbox 宽高均 `<=64px`，每格固定 4 个）；丢弃最短边 `<=16px` 且贯穿裁剪框或距裁剪边 `<=8px` 的细长残留（边框线/碎片）；
5. **纸色空洞透明化**：先用近乎纯纸色（容差 6）的 8 连通域找空洞种子，要求种子面积 `>=10px` 且种子平均 `B-G >= -7.5`（火焰/发光核心等偏黄近白高光 `B-G <= -8` 会被排除，佛前灯台灯芯 84px 种子因此保留），再从种子按背景容差 48 扩张清除孔洞边缘的抗锯齿亮边；实际清除量：提灯环 38014px、水关钩 1918px、线剪 16400px、发簪环 49850px、钢索环 118079px、锚链 8992px、锚钩 1543px、风箱 6186px、小铜钟 1457px、灯罩托 471px；
6. **尺寸归一**：取 alpha 包围盒，最长边统一缩放到 96px（最近邻，保持像素硬边），居中贴到 128×128 透明画布；96 色量化（FASTOCTREE）；
7. **输出**：32 / 48 / 64 / 128px 四档写入 `assets-source/.../processed/b07|b08|b09/` 与 `game/assets/v05/formal/b07-wares-tools|b08-scene-wares|b09-scene-wares/`；`.meta` 已存在则保留原 uuid；
8. **清单与总览**：同步更新 `contact-sheet.png`（系统字体标签）与 `manifest.json`（新增 `canvasPx`、`contentTargetPx`、`paperColor`、`cardColumns/cardRows`、`cleaning`、`normalization`，逐文件新增 `reprocessed`、`sourceBox`、`contentSize`、`canvasAlphaBox`；B07 另保留 `mappingNote`）。

B07 之前未输出 48px（旧 48px 由 `generate-ware-medium-assets.py` 从旧 128 生成），本次脚本一并输出 48px，并用同一规则重出 B07/B08/B09 的 30 个 48px 物料与更新 `game/assets/v05/asset-manifest.json`（`transform: nearest-48-production`、`bytes`、`sha256`、`sourceSha256`、`totalBytes`）。

## 结果数据

128px 画布 alpha 可见边界（x,y 宽×高），全部最长边 96 且居中：

| 批次 | 素材 | 源内容尺寸 | 128px alpha 边界 | sourceBox |
|---|---|---|---|---|
| B07 | 灯钩 ware-denggou | 391×663 | (35,16) 57×96 | 110,110,540,820 |
| B07 | 灯架 ware-dengjia | 472×632 | (28,16) 72×96 | 690,140,1195,825 |
| B07 | 灯罩托 ware-dengzhaotuo | 464×681 | (31,16) 65×96 | 1300,95,1800,825 |
| B07 | 犁铧 ware-lihua | 378×463 | (25,16) 78×96 | 50,960,438,1520 |
| B07 | 小铜钟 ware-xiaotongzhong | 277×474 | (36,16) 56×96 | 440,980,750,1495 |
| B07 | 分光锤 tool-fengxiang | 265×577 | (42,16) 44×96 | 745,950,1050,1570 |
| B07 | 错金錾 tool-cuojinzhan | 253×603 | (44,16) 40×96 | 1055,935,1350,1580 |
| B07 | 官模 tool-guanmo | 313×490 | (33,16) 61×96 | 1360,995,1705,1525 |
| B07 | 风箱 tool-fenguangchui | 331×527 | (34,16) 60×96 | 1695,955,2060,1525 |
| B07 | 炼器核心 core-furnace | 386×434 | (21,16) 85×96 | 2035,1010,2465,1490 |
| B08 | 提灯环 carry-lantern-ring | 339×493 | (31,16) 66×96 | 67,79,522,817 |
| B08 | 走马灯架 carousel-lamp-rack | 427×550 | (26,16) 75×96 | 563,79,1006,817 |
| B08 | 钟舌 bell-clapper | 332×526 | (33,16) 61×96 | 1049,79,1469,817 |
| B08 | 磬槌 qing-striker | 257×619 | (44,16) 40×96 | 1513,79,1926,817 |
| B08 | 香炉 incense-burner | 439×441 | (16,16) 96×96 | 1970,79,2431,817 |
| B08 | 佛前灯台 buddhist-lamp-stand | 330×606 | (38,16) 52×96 | 67,880,522,1624 |
| B08 | 锄头 hoe | 363×637 | (36,16) 55×96 | 563,880,1006,1624 |
| B08 | 镰刀 sickle | 354×598 | (35,16) 57×96 | 1049,880,1469,1624 |
| B08 | 耙子 rake | 361×621 | (36,16) 56×96 | 1513,880,1926,1624 |
| B08 | 水关钩 sluice-hook | 347×579 | (35,16) 58×96 | 1970,880,2431,1624 |
| B09 | 线剪 thread-scissors | 335×582 | (36,16) 55×96 | 48,68,505,798 |
| B09 | 花剪 flower-scissors | 340×612 | (37,16) 53×96 | 539,68,996,798 |
| B09 | 手镜 hand-mirror | 364×591 | (34,16) 59×96 | 1032,68,1470,798 |
| B09 | 发簪环 hairpin-ring | 283×478 | (35,16) 57×96 | 1507,68,1940,798 |
| B09 | 双喜镜 double-happiness-mirror | 419×517 | (25,16) 78×96 | 1974,68,2449,798 |
| B09 | 茶壶钩 kettle-hook | 233×479 | (40,16) 47×96 | 48,833,505,1594 |
| B09 | 钢索环 cable-ring | 396×451 | (22,16) 84×96 | 539,833,996,1594 |
| B09 | 锚链 anchor-chain | 161×671 | (52,16) 23×96 | 1032,833,1470,1594 |
| B09 | 锚钩 anchor-hook | 334×548 | (34,16) 59×96 | 1507,833,1940,1594 |
| B09 | 器物通用器坯 ware-blank | 422×382 | (16,20) 96×87 | 1974,833,2449,1594 |

新旧对照见 [before-after-b07.png](evidence/2026-12-15-b07-b09-icon-rework/before-after-b07.png)、[before-after-b08.png](evidence/2026-12-15-b07-b09-icon-rework/before-after-b08.png)、[before-after-b09.png](evidence/2026-12-15-b07-b09-icon-rework/before-after-b09.png)。

## 验证结果

| 检查 | 结果 | 证据 |
|---|---|---|
| 脚本预览模式（30 个图标） | PASS：每个图标仅保留 1 个主体连通域，圆角角块 4 个/格、噪点与细长残留全部丢弃；佛前灯台灯芯高光保留（clearedHolePx=0） | `manifest.json`、[b07-contact-sheet.png](evidence/2026-12-15-b07-b09-icon-rework/b07-contact-sheet.png)、[b08-contact-sheet.png](evidence/2026-12-15-b07-b09-icon-rework/b08-contact-sheet.png)、[b09-contact-sheet.png](evidence/2026-12-15-b07-b09-icon-rework/b09-contact-sheet.png) |
| 资源与源文件一致 | PASS：processed 与 game 目录 30×4 档 PNG 逐字节一致，32/48/64/128 尺寸正确，`.meta` 配对 | 脚本核对 |
| `.meta` uuid 稳定 | PASS：30 个素材的 32/48/64/128 `.meta` uuid 与重处理前备份一致 | 备份 `_temp/b07-rework/backup/` 对比 |
| v05 资源清单同步 | PASS：`game/assets/v05/asset-manifest.json` 更新 30 个 48px 物料哈希/字节；`validate-v05-assets.mjs` 无 SHA-256 失配（仅剩既有 96 条 UI 缺文件与总字节差异） | [validate-v05-assets.log](evidence/2026-12-15-b07-b09-icon-rework/logs/validate-v05-assets.log) |
| Cocos web-mobile 重建 | PASS：`build Task (web-mobile) Finished in (46 s)`；构建产物 120 张 native PNG（30×4 档）与源文件逐像素一致（mismatch 0、missing 0） | [web-build.stdout.log](evidence/2026-12-15-b07-b09-icon-rework/logs/web-build.stdout.log) |
| 实跑 B07 炉具铺 / 选炉具页 | PASS：4 个炉具图标节点 48×48，运行时贴图 alpha 96×…，可见高度均 36px，中心偏移 0（官模 -0.19px），无白边/残留 | [p03-shop-b07.png](evidence/2026-12-15-b07-b09-icon-rework/p03-shop-b07.png)、[p03-shop-tools-closeup.png](evidence/2026-12-15-b07-b09-icon-rework/p03-shop-tools-closeup.png)、[p08-tool-select-b07.png](evidence/2026-12-15-b07-b09-icon-rework/p08-tool-select-b07.png) |
| 实跑 B08/B09 五个场景订单页 | PASS：25 个场景器物图标节点 96×96、48px `.medium` 贴图 alpha 高 36（花剪 35），可见高度 72px（花剪 70px），中心偏移 ≤1px，无白块/无裁切 | [p05-lantern-street-b0809.png](evidence/2026-12-15-b07-b09-icon-rework/p05-lantern-street-b0809.png)、[p05-ancient-temple-b0809.png](evidence/2026-12-15-b07-b09-icon-rework/p05-ancient-temple-b0809.png)、[p05-farmstead-b0809.png](evidence/2026-12-15-b07-b09-icon-rework/p05-farmstead-b0809.png)、[p05-embroidery-workshop-b0809.png](evidence/2026-12-15-b07-b09-icon-rework/p05-embroidery-workshop-b0809.png)、[p05-ferry-crossing-b0809.png](evidence/2026-12-15-b07-b09-icon-rework/p05-ferry-crossing-b0809.png) |
| 实跑订单说明页大图 | PASS：灯钩 192×192 节点、128 贴图 alpha 57×96，可见 85.5×144px，中心偏移 -0.75px，图标完整 | [p07-order-intro-b07.png](evidence/2026-12-15-b07-b09-icon-rework/p07-order-intro-b07.png) |
| console error / exception | PASS：0 / 0 | [runtime-evidence.json](evidence/2026-12-15-b07-b09-icon-rework/runtime-evidence.json) |
| 专项测试 | PASS：B07/B08/B09 测试 6/6 | [targeted-tests.log](evidence/2026-12-15-b07-b09-icon-rework/logs/targeted-tests.log) |
| 全量测试 | 284/300；16 项既有失败（B01–B03/B06、B11–B18 素材清单 ENOENT、P16、palette-freeze、角色/器物 dry-run），与本次无关 | [full-tests.log](evidence/2026-12-15-b07-b09-icon-rework/logs/full-tests.log) |
| 架构 / Cocos 兼容 / UI 规格 | PASS | [architecture.log](evidence/2026-12-15-b07-b09-icon-rework/logs/architecture.log)、[cocos-compat.log](evidence/2026-12-15-b07-b09-icon-rework/logs/cocos-compat.log)、[ui-spec.log](evidence/2026-12-15-b07-b09-icon-rework/logs/ui-spec.log) |
| 运行时素材使用清单同步 | PASS：重跑 06/07 后 1009 张、observed 116 / unseen-registered 297 / unseen-bundled 596 不变 | `docs/validation/2026-12-15-runtime-asset-usage-report.json` |
| 主仓库展示包同步 | PASS：`current-20261213/focus/batches/B07|B08|B09/processed` 40/40/40 个 PNG 全部替换为新素材（B09 旧 `tea-lift-32/64/128` 3 个不属于本批的旧副本已移除），`source/processed-manifest.json`、`source/scripts/process-b0x-*.py`、`focus-assets.json` 与 `docs/design/2026-12-13-三类重点素材生成说明.html` 内嵌 DATA 同步（每批 40 个 variant，含 48px，附重处理对照入口） | 核对脚本 |

## 发布打包（v0.1.0-rc.31-b07-b09-icons）

| 检查 | 结果 | 证据 |
|---|---|---|
| 抖音 Release 构建 | PASS：`build Task (bytedance-mini-game) Finished in (1 min 39 s)`；退出码 36（既有 Electron 提示） | [bytedance-build.stdout.log](evidence/2026-12-15-b07-b09-icon-rework/logs/bytedance-build.stdout.log) |
| AppID / 分包 / 裁剪 | PASS：AppID `tt92ade4100cde33e202`；分包 `assets/v05/`、`assets/p0/`；自动化接口裁剪成功 | [release-prepare.log](evidence/2026-12-15-b07-b09-icon-rework/logs/release-prepare.log)、[release-configure.log](evidence/2026-12-15-b07-b09-icon-rework/logs/release-configure.log)、[release-strip.log](evidence/2026-12-15-b07-b09-icon-rework/logs/release-strip.log) |
| Release 校验 | PASS：2,244 个文件、20,598,810 字节，AppID 正确、主 JS 语法通过、无自动化标记；主 JS SHA-256 `477FD4A753C6A10CAF38D9B9E8ACA15A3257693AE798726ADC36FA01E79EC4EB` | [release-validate.log](evidence/2026-12-15-b07-b09-icon-rework/logs/release-validate.log) |
| 新素材进包核对 | PASS：Release 包 `assets/v05/native` 中 120 张 PNG（30×4 档）与 game 新素材逐像素一致（mismatch 0、missing 0） | 脚本核对 |
| 包体门禁 | PASS：主包 **2,117,877 B** / 限 4,194,304；总包 **20,598,810 B** / 限 20,971,520，余量 372,710 B；`assets/v05` 13,244,522 B、`assets/p0` 5,236,411 B | [package-size.log](evidence/2026-12-15-b07-b09-icon-rework/logs/package-size.log) |
| 归档 | 目录 `builds/v0.1.0-rc.31-b07-b09-icons/`（2,244 个游戏文件 + manifest + SHA256SUMS）；压缩包 `builds/v0.1.0-rc.31-b07-b09-icons.zip`，**17,155,955 B**，SHA-256 `F81C1412DE3E6F1D01DD7B1392FCEEF0003B6D900FE4ACC96F0647D69A6E62B9`；zip 完整性测试通过，根目录直接含 `game.js` | [manifest.json](../../builds/v0.1.0-rc.31-b07-b09-icons/manifest.json) |

## 审计范围说明

已对 `game/assets/v05/formal/*` 全部 128px 图标做 alpha 尺寸与纸色残留扫描：B10 角色（统一 116px）、B12 战斗（统一 116px）、B13 特效、B15 图鉴、B16 界面面板、B17/B18 余火球与挡板皮肤等批次尺寸各自成体系，扫描到的浅色区域多为角色脸部/白面板/发光高光等本体内容，不属于 B07/B08/B09 这类“16% 边距裁剪 + 边框线残留”的缺陷，本次未改动；B11 中卡牌/道具为不同展示规格，未纳入。B09 渡口场景的 `tea-lift`（茶吊）属于既有 `formal/wares/scene-order-tea-lift`，不在 B09 批次内，未改动（实跑仍显示 60×70、偏移 8,-7 的旧图）。

## 影响范围与边界

- 改动文件：`scripts/process-b07-wares-tools.py`、`scripts/process-b08-scene-wares.py`、`scripts/process-b09-scene-wares.py`；`assets-source/.../processed/b07|b08|b09/`（各 10×4 档 PNG、contact-sheet、manifest）；`game/assets/v05/formal/b07-wares-tools|b08-scene-wares|b09-scene-wares/`（各 10×4 档 PNG，`.meta` 仅保留未重写）；`game/assets/v05/asset-manifest.json`（30 个 48px 物料哈希与总字节）；重建的 `game/build/web-mobile/` 与 `game/build/bytedance-mini-game/`；归档 `builds/v0.1.0-rc.31-b07-b09-icons/` 与 `.zip`；主仓库 `assets-source/furnace-fire/assets/current-20261213/focus/batches/B07|B08|B09/`、`focus/source/scripts/process-b0x-*.py`、`focus/focus-assets.json`、`docs/design/2026-12-13-三类重点素材生成说明.html`。
- 未改动：`GrayboxView.ts`、`asset-manifest.ts`、任何 `.meta` uuid、`formal/wares`、其他批次素材。
- 未做：未生成新抖音原生预览二维码，未在抖音 IDE 重新编译与真机复验；真机小尺寸清晰度仍待复验。

## 复现

1. 预览：`py -3 scripts/process-b07-wares-tools.py --out-dir <临时目录>`（B08/B09 同理），查看 `contact-sheet.png`、`button-preview-48.png` 与统计 JSON；
2. 正式生成：依次运行 `py -3 scripts/process-b07-wares-tools.py`、`py -3 scripts/process-b08-scene-wares.py`、`py -3 scripts/process-b09-scene-wares.py`（会同时写出 32/48/64/128 档并保留已有 `.meta`），再按 `generate-ware-medium-assets.py` 同一规则核对 48px 与 `game/assets/v05/asset-manifest.json` 哈希；
3. 重建 Web 调试包：`env -u ELECTRON_RUN_AS_NODE CocosCreator.exe --project game --build "platform=web-mobile;debug=true"`；
4. 启动 `http.server` 指向 `game/build/web-mobile`（8781）与无头 Chrome（CDP 9333），运行 `_temp/b07-rework/capture-b07-b09-icons.mjs` 复核 `runtime-evidence.json` 与截图；`*closeup.png` 由整页截图裁切图标列得到；
5. 重新打包：`env -u ELECTRON_RUN_AS_NODE CocosCreator.exe --project game --build "platform=bytedance-mini-game;debug=false"` → `scripts/prepare-bytedance-build.ps1` → `node scripts/configure-v05-subpackages.mjs` → `node scripts/strip-release-automation.mjs` → `scripts/validate-release-build.ps1` → `node scripts/check-package-size.mjs` → 复制 `game/build/bytedance-mini-game/` 到 `builds/v0.1.0-rc.31-b07-b09-icons/`、写入 `manifest.json`、`py -3 scripts/write-build-checksums.py builds/v0.1.0-rc.31-b07-b09-icons`、压缩为 zip 并生成 `.sha256`。
