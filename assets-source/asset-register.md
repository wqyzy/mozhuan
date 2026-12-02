---
title: 资产台账
status: active
owner: AI
created: 2026-11-29
updated: 2026-12-02
source: furnace-fire P0 引擎可用素材包与字体子集清单
tags: [assets, register, p0, furnace-fire]
---

# 资产台账

## P0 引擎可用素材

| ID | 名称 | 类型 | 来源 | 作者/权利方 | 许可 | 授权证明 | 使用位置 | 状态 |
|---|---|---|---|---|---|---|---|---|
| P0-BG | 店铺/战斗/Boss/地点背景 | 图像 10 项 | 项目原创程序化 SVG → JPG | 项目 | LicenseRef-FurnaceFire-Original | P0 manifest | game/assets/resources/p0/backgrounds | 已导入 |
| P0-GAMEPLAY | 砖块/挡板/走珠/落物/Boss/粒子 | 图像 15 项 | 项目原创程序化 SVG → PNG | 项目 | LicenseRef-FurnaceFire-Original | P0 manifest | game/assets/resources/p0/gameplay | 已导入 |
| P0-UI | 面板/按钮/HUD/图标/品级/羁绊 | 图像 22 项 | 项目原创程序化 SVG → PNG | 项目 | LicenseRef-FurnaceFire-Original | P0 manifest | game/assets/resources/p0/ui | 已导入 |
| P0-CONTENT | 炉具/改炉卡/器物/顾客 | 图像 22 项 | 项目原创程序化 SVG → PNG | 项目 | LicenseRef-FurnaceFire-Original | P0 manifest | game/assets/resources/p0/content | 已导入 |
| P0-AUDIO | 9 音效 + 1 BGM | 音频 10 项 | 项目原创确定性合成 WAV → MP3 | 项目 | project-original | audio manifest | game/assets/resources/p0/audio | 已导入 |
| P0-FONT | Noto Sans/Serif SC 子集 | 字体 2 项 | Noto CJK 官方仓库 | Noto 项目 | SIL Open Font License 1.1 | fonts/LICENSE-*.txt | game/assets/resources/p0/fonts | OTF 源 + TTF 引擎副本已导入 |
| P0-BG-BRIGHT | 明亮店铺/城镇背景 | 派生图像 2 项 | 已验收像素场景最近邻裁切 | 项目 | LicenseRef-FurnaceFire-Original | 场景 manifest | game/assets/resources/p0/backgrounds | 已导入 |
| V05-CORE | 余火珠/老火钳/皮肤/砖块/核心/护盾/器坯/粒子 | v0.5 核心与反馈 | 项目原创程序绘制 | 项目 | 项目原创 | v0.5 manifest | game/assets/resources/v0.5/core | 已导入 |
| V05-UI | 明亮面板/按钮/HUD/标签/图标/卡框 | v0.5 UI | 项目原创程序绘制 | 项目 | 项目原创 | v0.5 manifest | game/assets/resources/v0.5/ui | 已导入 |
| V05-BG | 战斗/Boss/店铺/城镇背景 | v0.5 背景 | 项目原创；D01/D02 栅格生图后像素化 | 项目 | 项目原创 | v0.5 manifest | game/assets/resources/v0.5/backgrounds | 已导入并压缩 |
| V05-CONTENT | 器物/顾客/炉具/改炉卡 | v0.5 内容 | 项目原创程序绘制 | 项目 | 项目原创 | v0.5 manifest | game/assets/resources/v0.5/content | 已导入 |
| V05-AUDIO | 9 SFX + 40s BGM | v0.5 音频 | 项目原创确定性合成 | 项目 | 项目原创 | v0.5 manifest | game/assets/resources/v0.5/audio | 已导入 |
| V05-FONT | Noto Sans/Serif SC 引擎子集 | v0.5 字体 | Noto CJK 官方仓库 | Noto 项目 | SIL OFL 1.1 | fonts/LICENSE-*.txt | game/assets/resources/v0.5/fonts | 已导入并按当前文本子集化 |

## 源文件与校验

- 素材会话：session-f4c35204-792f-49e2-b6d8-ffc600b81a41。
- 源目录：主项目 assets-source/furnace-fire/assets/p0/。
- 引擎导入清单：game/assets/resources/p0/asset-manifest.json。
- 导入脚本：scripts/import-p0-assets.mjs。
- 源引擎包：81 文件；总字节：1,306,142。
- 引擎追加：2 张明亮派生背景、2 个 TTF 字体副本；原 OTF 保留不覆盖。
- 正式素材仍须在真机确认解码、帧率、音频中断与包体表现。
- v0.5 源目录：主项目 assets-source/furnace-fire/assets/v0.5/。
- v0.5 引擎清单：game/assets/resources/v0.5/asset-manifest.json。
- v0.5 导入/校验：scripts/import-v05-assets.mjs、scripts/validate-v05-assets.mjs。
- v0.5 引擎选择：213 文件；背景 JPEG q75 与字体按当前文本子集化后 2,751,895 字节。
