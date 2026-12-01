---
title: MVP 素材占位与替换状态
status: active
owner: AI
created: 2026-12-01
updated: 2026-12-01
source: 用户素材生成会话 session-f4c35204-792f-49e2-b6d8-ffc600b81a41 与 MVP 开发需求
tags: [assets, placeholder, mvp, furnace-fire]
---

# MVP 素材占位与替换状态

## 当前状态

- 用户正在生成 C · 写实工笔铁器方向素材，会话 ID：session-f4c35204-792f-49e2-b6d8-ffc600b81a41。
- 截至 2026-12-01，本 MVP 工作树尚未收到可导入的图片、字体或音频文件。
- MVP 运行继续使用代码绘制占位和 Web Audio 合成短音，不阻塞流程开发。

## 替换契约

1. 所有正式素材先进入 assets-source/furnace-fire/，登记 ID、尺寸、来源、许可、SHA-256 和状态。
2. 引擎导入副本进入 game/assets/，资源与 .meta 成对提交。
3. game/assets/scripts/data/asset-manifest.ts 统一维护资产 ID、占位绘制 key 和未来资源路径。
4. 替换素材时只改 manifest 和资源，不改核心玩法、碰撞或状态机。
5. 每批素材导入后重新运行包体、Cocos 构建、抖音编译和真机帧率门禁。

## 优先接入顺序

1. 铺子背景与基础 UI；
2. 第一炉玩法素材：4 类砖、老钳、走珠、落物；
3. 5 件器物与炉具图标；
4. 改炉卡与羁绊提示；
5. Boss 铜钟、护盾、钟心；
6. 音频与字体子集。
