---
title: MVP 素材占位与替换状态
status: active
owner: AI
created: 2026-12-01
updated: 2026-12-03
source: 用户素材生成会话 session-f4c35204-792f-49e2-b6d8-ffc600b81a41 与 MVP 开发需求
tags: [assets, placeholder, mvp, furnace-fire]
---

# MVP 素材占位与替换状态

## 当前状态

- 2026-12-03：主项目已完成“炉城·明亮田园像素风”MVP 正式素材批次，并同步同哈希副本到本工作树 `assets-source/furnace-fire/assets/mvp-formal-20261203/`。
- 批次包含 92 个逻辑单位、103 个登记文件、94 个引擎候选文件；专项验收 0 错误、0 警告。
- 当前 Cocos 工程仍使用既有 v0.5 素材；正式批次尚未导入，不修改场景、Prefab、动画或 `.meta`。
- 接入顺序仍按下方契约执行，导入后重新跑包体、构建、抖音编译和真机帧率门禁。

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
