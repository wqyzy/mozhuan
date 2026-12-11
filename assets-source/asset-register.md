---
title: 资产台账
status: active
owner: AI
created: 2026-11-29
updated: 2026-12-08
source: furnace-fire P0 引擎可用素材包与字体子集清单
tags: [assets, register, p0, furnace-fire]
---

# 资产台账

## P0 引擎可用素材

| ID | 名称 | 类型 | 来源 | 作者/权利方 | 许可 | 授权证明 | 使用位置 | 状态 |
|---|---|---|---|---|---|---|---|---|
| P0-BG | 店铺/战斗/Boss/地点背景 | 图像 10 项 | 项目原创程序化 SVG → JPG | 项目 | LicenseRef-FurnaceFire-Original | P0 manifest | game/assets/p0/backgrounds | 已导入 |
| P0-GAMEPLAY | 砖块/挡板/走珠/落物/Boss/粒子 | 图像 15 项 | 项目原创程序化 SVG → PNG | 项目 | LicenseRef-FurnaceFire-Original | P0 manifest | game/assets/p0/gameplay | 已导入 |
| P0-UI | 面板/按钮/HUD/图标/品级/羁绊 | 图像 22 项 | 项目原创程序化 SVG → PNG | 项目 | LicenseRef-FurnaceFire-Original | P0 manifest | game/assets/p0/ui | 已导入 |
| P0-CONTENT | 炉具/改炉卡/器物/顾客 | 图像 22 项 | 项目原创程序化 SVG → PNG | 项目 | LicenseRef-FurnaceFire-Original | P0 manifest | game/assets/p0/content | 已导入 |
| P0-AUDIO | 9 音效 + 1 BGM | 音频 10 项 | 项目原创确定性合成 WAV → MP3 | 项目 | project-original | audio manifest | game/assets/p0/audio | 已导入 |
| P0-FONT | Noto Sans/Serif SC 子集 | 字体 2 项 | Noto CJK 官方仓库 | Noto 项目 | SIL Open Font License 1.1 | fonts/LICENSE-*.txt | game/assets/p0/fonts | OTF 源 + TTF 引擎副本已导入 |
| P0-BG-BRIGHT | 明亮店铺/城镇背景 | 派生图像 2 项 | 已验收像素场景最近邻裁切 | 项目 | LicenseRef-FurnaceFire-Original | 场景 manifest | game/assets/p0/backgrounds | 已导入 |
| V05-CORE | 余火珠/老火钳/皮肤/砖块/核心/护盾/器坯/粒子 | v0.5 核心与反馈 | 项目原创程序绘制 | 项目 | 项目原创 | v0.5 manifest | game/assets/v05/core | 已导入 |
| V05-UI | 明亮面板/按钮/HUD/标签/图标/卡框 | v0.5 UI | 项目原创程序绘制 | 项目 | 项目原创 | v0.5 manifest | game/assets/v05/ui | 已导入 |
| V05-BG | 战斗/Boss/店铺/城镇背景 | v0.5 背景 | 项目原创；D01/D02 栅格生图后像素化 | 项目 | 项目原创 | v0.5 manifest | game/assets/v05/backgrounds | 已导入并压缩 |
| V05-CONTENT | 器物/顾客/炉具/改炉卡 | v0.5 内容 | 项目原创程序绘制 | 项目 | 项目原创 | v0.5 manifest | game/assets/v05/content | 已导入 |
| V05-AUDIO | 9 SFX + 40s BGM | v0.5 音频 | 项目原创确定性合成 | 项目 | 项目原创 | v0.5 manifest | game/assets/v05/audio | 已导入 |
| V05-FONT | Noto Sans/Serif SC 引擎子集 | v0.5 字体 | Noto CJK 官方仓库 | Noto 项目 | SIL OFL 1.1 | fonts/LICENSE-*.txt | game/assets/v05/fonts | 已导入并按当前文本子集化 |
| V05-ORDER-TICKET | 票券式订单页与交货规则面板 | v0.5 UI 修复 | 项目原创 Graphics 程序绘制 | 项目 | 项目原创 | 源码与逐页截图 | 每日订单、接单页 | 已接入 |
| V05-RARITY-BADGES | 普通/精良/稀有/史诗/神话纹章 | v0.5 UI 修复 | 项目原创 Graphics 程序绘制 | 项目 | 项目原创 | 源码与逐页截图 | 每日订单、接单、图鉴套装 | 已接入 |
| V05-ASSET-MAPPING | 订单稀有度后缀与图鉴 ID 素材解析 | v0.5 资源映射修复 | 项目原创代码 | 项目 | 项目原创 | asset-manifest.ts 与回归测试 | 全页面器物素材 | 已修复 |
| MVP-FORMAL | MVP 正式像素素材批次 | 图像 92 单位 / 103 文件 | 项目原创；场景 sensenova-u1.6-lite + Pillow | 项目 / SenseNova | LicenseRef-FurnaceFire-Original | `furnace-fire/assets/mvp-formal-20261203/manifest.json` | assets-source/furnace-fire/assets/mvp-formal-20261203 | 已验收；60 文件 / 520,672 字节已导入 Cocos |
| MVP-FORMAL-ENGINE | Cocos 正式素材接入子集 | 60 文件 | 已验收正式批次同哈希副本 | 项目 / SenseNova | LicenseRef-FurnaceFire-Original | `game/assets/v05/formal/asset-manifest.json` | game/assets/v05/formal | 已接入并完成抖音 IDE 逐页回归 |
| V05-TICKET-RARITY | 票券稀有度签、选中态与神话流光 | 程序绘制 UI | 项目原创 Graphics | 项目 | 项目原创 | GrayboxView.ts 与截图 | 每日订单 | 已接入 |
| V05-CODEX-LOGIC | 图鉴发现/收集/品级/套装进度 | 程序绘制 UI | 项目原创 Graphics | 项目 | 项目原创 | GrayboxView.ts 与 schema v5 | 器物图鉴 | 已接入 |
| V05-ONBOARDING | 首次过场与铁匠店铺首页 | 程序绘制 UI | 项目原创 Graphics | 项目 | 项目原创 | GrayboxView.ts 与 introSeen | 首次启动、店铺首页 | 已接入 |
| SCENE-ORDERS-20261208 | 20 件场景器物图标 + 5 张场景横幅 | PNG 25 项 / 22,948 字节 | 项目原创确定性 Pillow 像素绘制 | 项目 | LicenseRef-FurnaceFire-Original | `assets-source/furnace-fire/assets/scene-orders-20261208/manifest.json` | assets-source/furnace-fire/assets/scene-orders-20261208 与 game/assets/v05/formal | 已生成并接入；前两场景细节 2 级，后三场景细节 1 级 |

## 源文件与校验

- 素材会话：session-f4c35204-792f-49e2-b6d8-ffc600b81a41。
- 源目录：主项目 assets-source/furnace-fire/assets/p0/。
- 引擎导入清单：game/assets/p0/asset-manifest.json。
- 导入脚本：scripts/import-p0-assets.mjs。
- 源引擎包：81 文件；总字节：1,306,142。
- 引擎追加：2 张明亮派生背景、2 个 TTF 字体副本；原 OTF 保留不覆盖。
- 正式素材仍须在真机确认解码、帧率、音频中断与包体表现。
- v0.5 源目录：主项目 assets-source/furnace-fire/assets/v0.5/。
- v0.5 引擎清单：game/assets/v05/asset-manifest.json。
- v0.5 导入/校验：scripts/import-v05-assets.mjs、scripts/validate-v05-assets.mjs。
- v0.5 引擎选择：215 文件；背景 540×960 JPEG q70、BGM 96kbps 单声道、字体按当前文本子集化后 2,641,885 字节。
- 分包：game/assets/v05 与 game/assets/p0 为独立 Asset Bundle；Release 主包 1,953,721 字节，总包 6,658,210 字节。
- 2026-12-03 真机反馈修复后：Release 主包 1,963,130 字节，总包 6,667,619 字节；新增票券与纹章为 Graphics 程序绘制，不增加外部素材文件。
- 正式美术待补清单见 [MVP 逐页视觉审计待补充素材清单](../../docs/design/analysis/2026-12-03-mvp-asset-gap-list.md)。
