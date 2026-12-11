---
title: 《炉火不熄》MVP 正式像素素材批量交付
status: active
owner: AI
created: 2026-12-03
updated: 2026-12-03
source: 2026-12-03 MVP 待补充素材清单、正式素材批次规格、生成脚本与专项验收结果
tags: [assets, delivery, pixel-art, mvp, furnace-fire]
---

# 《炉火不熄》MVP 正式像素素材批量交付

## 结论

已按 `ART-001～ART-020` 完成 MVP 正式美术补齐：19 个视觉 ID 全部产出，`ART-020` 复用既有音频与字体并完成覆盖复核。统一采用“炉城·明亮田园像素风”，专项验收 **0 错误、0 警告**。

![素材总览](<../../assets-source/furnace-fire/assets/mvp-formal-20261203/previews/contact-sheet-content.png>)

## 交付规模

| 项目 | 数量 |
|---|---:|
| 逻辑素材单位 | 92 |
| 登记文件 | 103 |
| 引擎候选文件 | 94 |
| 引擎候选字节 | 1,046,201 |
| 接触表 | 6 |
| 场景关键帧 | 2 张 720×1280 |
| 压缩包字节 | 13,396,252 |

## 交付范围

- ART-001～ART-004：订单票券与 9-patch、五档纹章、五件器物、六名 P0 顾客。
- ART-005～ART-009：铺子/战斗场景、铜钟 Boss 分层、四炉具、四改炉卡。
- ART-010～ART-016：成功/失败插画、玩法说明、官模砖阵、图鉴分层、分享模板、白热边缘光效。
- ART-017～ART-019：八人三表情扩展头像、三套炉具皮肤、两张章节横幅。
- ART-020：复核 10 WAV + 10 MP3、2 个 Noto 字体源；本批次不新增音频/字体。

## 保存位置

- 唯一素材源：`assets-source/furnace-fire/assets/mvp-formal-20261203/`
- MVP 集成副本：`D:/ccproject/douyin-minigame-competition-mvp/assets-source/furnace-fire/assets/mvp-formal-20261203/`
- [批次清单](<../../assets-source/furnace-fire/assets/mvp-formal-20261203/manifest.json>)
- [引擎候选清单](<../../assets-source/furnace-fire/assets/mvp-formal-20261203/engine-ready-manifest.json>)
- [专项验收](<../validation/2026-12-03-mvp-formal-assets-validation.md>)
- [机器验收结果](<../../assets-source/furnace-fire/assets/mvp-formal-20261203/validation.json>)
- [素材包说明](<../../assets-source/furnace-fire/assets/mvp-formal-20261203/README.md>)
- 压缩包：`builds/asset-packages/furnace-fire-mvp-formal-assets-2026-12-03.zip`
- SHA-256：`e1bf049d1133d4a986d55a02e08749a913bf6453bdfc8693836823186cb4cb33`

## 制作与验收

- 场景使用 sensenova-u1.6-lite 生成，固定 seed，360×640 原生网格、96 色、最近邻放大至 720×1280。
- 其余素材使用确定性 Pillow 像素绘制，固定 seed，可重复生成。
- 铺子原图两处伪文字已替换为无字炉纹；原始生图保留不覆盖。
- 自动验收覆盖 ID、文件、尺寸、哈希、透明底、色板、最近邻放大、9-patch、单文件大小、场景亮度与中心低噪声。
- 人工查看 6 张接触表，覆盖 32/48/64/96/128px 可辨性、灰度区分、人物稳定性、Boss 分层与场景留白。

## 限制与下一步

1. 尚未导入 Cocos，未修改场景、Prefab、动画或 `.meta`。
2. 接入时需重新验证 9-patch、图集、锚点、压缩、包体、真机帧率与触摸热区。
3. 分享模板文字与二维码由运行时填充，不能把模板当作最终分享图。
4. 新增文本后需重新子集化字体，并做真机音频中断恢复测试。
