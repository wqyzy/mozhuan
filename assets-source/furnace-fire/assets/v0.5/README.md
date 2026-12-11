# 《炉火不熄》v0.5 像素素材包

本目录按最新 MVP v0.5 素材清单逐项生成，统一风格为 **炉城·明亮田园像素风**。

## 交付结论

- 清单：45 项，95 个素材单位；其中 44 项 P0、1 项 P1（A11 器坯）也已按用户要求生成。
- 登记文件：260 个，共 13,484,415 字节；每个文件都有尺寸、字节数和 SHA-256。
- 导入候选：202 个 PNG/JPG/MP3/OTF 文件，共 9,588,423 字节；尚未经过 Cocos 压缩与图集合并。
- 自动验收：45 项全部通过，0 错误、0 警告。
- 压缩包：`builds/asset-packages/furnace-fire-v05-assets-2026-12-02.zip`。

## 目录

| 目录 | 内容 |
|---|---|
| `core/` | 余火珠、黄铜弹球条与三套皮肤、五类砖块、炼器核心、Boss 护盾、器坯、粒子与终结特效 |
| `ui/` | 明亮信息面板、按钮、HUD、进度条、五级订单标签、功能图标、订单/改炉/图鉴卡框 |
| `backgrounds/` | 明亮战斗工坊、炉心大厅、店铺与城镇背景；原生 540×960、96 色，导出 720×1280 |
| `content/` | 五器物、八顾客头像、四炉具、四改炉卡图标；透明底 |
| `audio/` | 9 个音效与 40 秒循环 BGM；WAV 源文件 + MP3 |
| `fonts/` | Noto Sans SC Regular、Noto Serif SC Bold 子集；各覆盖 1375 字符，保留 SIL OFL 1.1 |
| `previews/` | 全素材总览 |

## 关键文件

- [总清单](<manifest.json>)
- [导入候选清单](<engine-ready-manifest.json>)
- [剧本—素材覆盖矩阵](<script-asset-coverage.md>)
- [统一风格令牌](<style-tokens.json>)
- [全素材总览](<previews/v05-asset-overview.png>)
- [专项验收报告](../../../../docs/validation/2026-12-02-v05-assets-validation.md)

## 复现

```bash
python scripts/generate-v05-core-assets.py
python scripts/generate-v05-ui-assets.py
python scripts/generate-v05-scenes-content.py
python scripts/generate-v05-audio-fonts.py
python scripts/validate-v05-assets.py
python scripts/build-v05-delivery.py
```

背景 D01/D02 使用 sensenova-u1.6-lite 栅格生图后做 96 色像素归一化；D03 复用已验收的店铺/城镇图并重采样。核心、UI、内容与音频使用确定性程序绘制/合成，固定 seed，可重复生成。

## 使用边界

- 本包只保存源素材，**尚未导入 Cocos**。接入时需重新验证压缩、图集、锚点、包体和真机帧率。
- `engine-ready-manifest.json` 是导入候选，不代表最终主包体积；其中同时保留精灵表与逐帧文件，集成时应按方案选用。
- BGM MP3 带 Xing/LAME 延时与填充元数据，播放端需支持 gapless 信息才能保持循环接缝。
- A11 器坯按设计保持约 9.4%–18% 可见透明度，实际战场叠放仍需在 Cocos 中复核。
- A11 早期错误命名的三张图片已标记为 deprecated/unreferenced 并保留，未自动删除。
- A02/A03 已改为“黄铜条唯一碰撞面 + 下方不碰撞装饰”；碰撞矩形见各目录的 collision.json。旧版 U 形火钳保留在 core/legacy-v1/，不进入交付压缩包。
- 音频为原创程序化合成，无外部采样；字体许可为 SIL OFL 1.1。
