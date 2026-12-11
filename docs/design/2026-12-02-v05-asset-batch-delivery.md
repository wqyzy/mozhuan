---
title: 《炉火不熄》v0.5 像素素材批量交付
status: active
owner: AI
created: 2026-12-02
updated: 2026-12-02
source: 最新 MVP v0.5 素材清单、统一像素风规范与分区生成/验收结果
tags: [assets, delivery, v0.5, pixel-art, furnace-fire]
---

# 《炉火不熄》v0.5 像素素材批量交付

## 结论

已按最新 MVP v0.5 素材清单逐项生成并保存 **45 项、95 个素材单位**，统一采用“炉城·明亮田园像素风”。专项验收通过：**0 错误、0 警告**。

![v0.5 素材总览](<../../assets-source/furnace-fire/assets/v0.5/previews/v05-asset-overview.png>)

## 交付范围

| 类别 | 清单 | 实际产出 |
|---|---|---|
| 核心玩法与反馈 | A01–A11、B01–B07 | 18 个 ID、77 帧、18 张精灵表；含余火珠、老火钳与三套皮肤、五类砖块、炼器核心、Boss 护盾、器坯、粒子、拖尾、闪白、慢镜与白热光效 |
| 明亮 UI | C01–C09 | 9 个 ID、37 个逻辑 PNG；含面板、按钮三态、HUD、进度条、五级订单标签、8 个图标、订单/改炉/图鉴卡框 |
| 场景背景 | D01–D03 | 4 张背景：明亮战斗工坊、炉心大厅、店铺、城镇；原生 540×960、96 色，导出 720×1280 |
| 内容素材 | E01–E04 | 21 个精灵：五器物、八顾客头像、四炉具、四改炉卡图标；透明底 |
| 音频 | F01–F10 | 9 个音效 + 40 秒循环 BGM；WAV 源文件与 MP3 |
| 字体 | G01 | Noto Sans SC Regular、Noto Serif SC Bold 两套子集，各覆盖 1375 字符，无缺字 |

A11 器坯虽标为 P1，也按用户“逐个生成”的要求完成。五件器物已统一为灯钩、灯架、灯罩托、犁铧、小铜钟。

弹球板已按用户反馈修订为 v2：只保留一条黄铜碰撞边，三套皮肤通过碰撞线下方的装饰区分；A02/A03 均附带 collision.json。旧版 U 形火钳保留在 core/legacy-v1/，不进入当前压缩包。

## 保存位置

- 素材根目录：`assets-source/furnace-fire/assets/v0.5/`
- [总清单](<../../assets-source/furnace-fire/assets/v0.5/manifest.json>)：45 项、260 个登记文件、13,484,415 字节。
- [导入候选清单](<../../assets-source/furnace-fire/assets/v0.5/engine-ready-manifest.json>)：202 个 PNG/JPG/MP3/OTF 文件、9,588,423 字节。
- [剧本—素材覆盖矩阵](<../../assets-source/furnace-fire/assets/v0.5/script-asset-coverage.md>)：45 项全部 ready，延后 0 项。
- [素材包说明](<../../assets-source/furnace-fire/assets/v0.5/README.md>)。
- [完整压缩包](<../../builds/asset-packages/furnace-fire-v05-assets-2026-12-02.zip>)：27,999,391 字节，SHA-256 `2c28c14472d734247f779c89025f427e1515b4b3e21e6f38159bd1a1be040221`。

## 制作与验收

- 核心、UI、内容与音频使用确定性程序绘制/合成，固定 seed，可重复生成。
- D01/D02 使用 sensenova-u1.6-lite 栅格生图，再统一为 540×960、96 色；D03 复用已验收店铺/城镇图并重采样。
- 字体使用 fontTools 从项目原始 Noto CJK 字体生成，保留 SIL OFL 1.1 许可。
- [专项验收报告](<../validation/2026-12-02-v05-assets-validation.md>)确认：ID 覆盖、文件存在、尺寸、透明底、色板、哈希、音频时长/格式、BGM 循环边界与字体缺字全部通过。
- 核心素材另做 48px 与灰度接触表检查；UI 检查文字对比、按钮高度、三卡同屏与 32px 图标可辨性；背景检查明亮度、中心低噪声和最近邻导出。

## 限制与下一步

1. **尚未导入 Cocos**。接入时需重新验证压缩、图集、锚点、包体和真机帧率。
2. 导入候选清单同时保留精灵表与逐帧文件，集成时应按动画方案选用，不能把候选体积直接当主包体积。
3. BGM MP3 带 Xing/LAME gapless 元数据，播放端需支持编码器延时与填充信息。
4. A11 器坯保持约 9.4%–18% 可见透明度，实际战场叠放需在 Cocos 中复核。
5. A11 早期错误命名的三张图片已标记 deprecated/unreferenced 并保留，未自动删除。
6. 工作区级校验仍有既有的 `.agents` 根目录提示；本批素材专项验收不受影响。
7. A02/A03 接入时必须按 collision.json 设置碰撞体；装饰不参与碰撞，真机反弹角度仍需复验。

下一步按 v0.5 实现顺序接入：核心战斗三件套与砖块 → 明亮 UI → 战斗/Boss 背景 → 音频与字体，然后导出真实运行截图逐页复验。
