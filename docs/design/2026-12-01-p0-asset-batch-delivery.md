---
title: 《炉火不熄》P0 素材批量交付
status: draft
owner: AI
created: 2026-12-01
updated: 2026-12-01
source: 整体剧本与 game-design v0.4 对账；C 方向视觉规范；四路并行素材生产
tags: [furnace-fire, p0, assets, delivery, visual, audio, fonts, coverage]
---

# 《炉火不熄》P0 素材批量交付

## 1. 本次回答什么

按当前正式基线 **furnace-fire v0.1 + game-design v0.4** 查验整体剧本，并把 P0 所需视觉、音频与字体素材批量制作、保存和验收。

本批不改变玩法、剧情、经济或存档契约；P1/P2 内容只登记缺口，不提前制作。

## 2. 剧本查验结论

P0 必交内容包括：

- 5 个订单与 5 件产物：灯钩、灯架、灯罩托、犁铧、小铜钟；
- 4 件炉具：分光锤、错金錾、官模、风箱；
- 4 种落物：火星、淬水、炭屏、长钳；
- 3 张固定改炉卡，以及羁绊触发后的第 4 张“请帮手”；
- 1 个羁绊：上元灯器；
- 7 个 P0 地点：半间炉、炉行公所、錾作、炭市、废器冢、灯市街、钟楼；
- 6 名 P0 NPC 与 4 名 P0 顾客形象；
- 局内 HUD、铺子、结算、图鉴、Boss 与基础 UI 组件；
- 锤击、碎砖、接珠、淬火、炉钱、入库、失败、UI、钟声与循环 BGM；
- 中文标题与正文字体。

完整逐项映射见 [剧本—素材覆盖矩阵](<../../assets-source/furnace-fire/assets/p0/script-asset-coverage.md>)。

## 3. 批量产出

| 类别 | 数量 | 主要内容 |
|---|---:|---|
| 玩法素材 | 15 | 4 类砖、老钳、走珠、4 落物、Boss 铜钟/护盾/钟心、火星/白汽粒子 |
| UI 套件 | 22 | 面板、按钮、HUD、页签、火焰/炉钱/设置/灯笼、品级印、羁绊印、火纹、炉谱页 |
| 内容素材 | 22 | 4 炉具、4 改炉卡、5 器物、9 人物头像 |
| 音频 | 10 | 9 音效 + 1 段 12 秒循环 BGM；WAV 源文件 + MP3 引擎版 |
| 背景与地点 | 10 | 3 张全屏背景 + 7 张 P0 地点建立图 |
| 字体 | 2 | Noto Serif SC Bold 显示子集 + Noto Sans SC Regular 正文字集 |
| **合计** | **81** | 均有源文件、导出文件、哈希与许可记录 |

## 4. 保存位置

- 素材总目录：`assets-source/furnace-fire/assets/p0/`
- 总清单：[manifest.json](<../../assets-source/furnace-fire/assets/p0/manifest.json>)
- 引擎可用清单：[engine-ready-manifest.json](<../../assets-source/furnace-fire/assets/p0/engine-ready-manifest.json>)
- 剧情覆盖矩阵：[script-asset-coverage.json](<../../assets-source/furnace-fire/assets/p0/script-asset-coverage.json>)
- 素材总览：[p0-asset-overview.png](<../../assets-source/furnace-fire/assets/p0/previews/p0-asset-overview.png>)
- 移交压缩包：[furnace-fire-p0-assets-2026-12-01.zip](<../../builds/asset-packages/furnace-fire-p0-assets-2026-12-01.zip>)

源文件与引擎导出分开保存：SVG/原始 PNG/WAV 作为可编辑源，JPG/优化 PNG/MP3/字体子集作为导入版本。

## 5. 包体与优化

- 引擎可用文件共 81 个，合计约 **1.31MB**。
- 背景使用 JPG，合计约 155KB。
- 玩法 PNG 提供原始版与 256 色优化版，并附图集。
- UI 与内容 PNG 已做透明度保留的颜色量化。
- 音频保留 WAV 源文件，引擎版使用 96kbps 单声道 MP3。
- 字体按 P0 实际用字子集化：正文 666 字符，显示 218 字符，合计约 314KB。
- 未把素材导入 Cocos 工程；导入后仍需结合引擎包体与真机帧率复测。

## 6. 验收

自动验收脚本：[validate-p0-assets.py](<../../scripts/validate-p0-assets.py>)。

验收结果：**通过**。

- 81 项资产 ID 齐全；
- SVG/PNG/JPG/WAV/MP3/字体文件存在且哈希一致；
- 图片尺寸符合设计规格；
- 音频格式统一；
- 字体覆盖 P0 文本；
- 64 项 P0 剧情/玩法内容均有素材映射；
- 105 项 P1 扩展内容明确标记为延后；
- 无第三方图片、采样或未知来源素材。

验收报告：[2026-12-01-p0-assets-validation.md](<../validation/2026-12-01-p0-assets-validation.md>)。

## 7. 已知限制

1. 这是 C 方向首批正式素材，不代表最终画面已经锁定；仍需真机与盲测确认小屏可读性。
2. 人物为原创架空头像，不使用真实人物肖像。
3. 音频为程序化合成，不是真人录音或外部采样。
4. 字体子集只覆盖 P0；新增 P1/P2 文本时必须重新子集化。
5. 素材尚未导入 Cocos，因此尚未验证引擎内压缩、图集和真机包体。

## 8. 下一步

1. 按引擎可用清单导入 Cocos，保持资源与 .meta 成对提交。
2. 在灰盒中替换铺子、第一炉和 Boss 素材，检查布局与碰撞边界。
3. 做 5 人盲测与真机性能测试。
4. 根据证据决定是否修订 GDD 美术章节或进入 P1 素材制作。
