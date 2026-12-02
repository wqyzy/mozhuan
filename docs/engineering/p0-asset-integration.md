---
title: P0 素材接入规范
status: active
owner: AI
created: 2026-12-02
updated: 2026-12-02
source: furnace-fire P0 引擎可用素材包与 Cocos 资源目录
tags: [engineering, assets, cocos, integration]
---

# P0 素材接入规范

## 1. 资源目录

- 源素材：主项目 assets-source/furnace-fire/assets/p0/。
- 明亮派生背景：540×960、JPEG q70，运行时等比放大到 720×1280。
- 引擎副本：game/assets/resources/p0/。
- 清单：game/assets/resources/p0/asset-manifest.json。
- 导入脚本：scripts/import-p0-assets.mjs。
- 校验脚本：scripts/validate-p0-assets.mjs。

## 2. 分类

| 目录 | 内容 | Cocos 资源类型 |
|---|---|---|
| backgrounds | 店铺、战斗、Boss、地点、明亮派生背景 | JPG |
| gameplay | 砖块、挡板、走珠、落物、Boss、粒子 | PNG |
| ui | 面板、按钮、HUD、图标、品级、羁绊 | PNG |
| content | 炉具、改炉卡、器物、顾客 | PNG |
| audio | 9 SFX + 1 BGM | MP3 |
| fonts | Noto Sans/Serif SC 子集 | OTF |

## 3. 运行时契约

- `presentation/AssetCatalog.ts` 统一 `resources.load`、SpriteFrame/Font 缓存和失败回退。
- 图像路径必须加载 `<path>/texture` 的 Texture2D，再由 SpriteFrame 包装；直接加载基础路径会得到 ImageAsset。
- OTF 在当前 Cocos 配置下按原始 Asset 导入，引擎副本使用 `.ttf` 扩展名以获得 ttf-font importer。
- 音频构建产物使用 UUID 路径，`scripts/generate-audio-paths.mjs` 从 `.meta` 生成运行时映射。
- `GrayboxView.loadAssets()` 在首屏显示前调用；资源缺失时继续使用代码绘制。
- 动态实体优先使用 Sprite；粒子、拖尾和震屏保留现有反馈层。
- 音频由平台适配器优先播放本地 MP3，失败时回退 Web Audio。
- 字体使用 Noto 子集；缺字时回退系统字体。

## 4. 验收

- 81 个文件 SHA-256 与源清单一致。
- Cocos 导入后资源与 .meta 成对提交。
- 首屏、战斗、Boss、结算、图鉴无贴图丢失。
- Release 主包 ≤4MB，总包 ≤20MB。
- 真机确认解码、帧率、音频中断与内存表现。
