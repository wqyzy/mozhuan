# 雪地石路像素场景样张

- 风格：16-bit / 32-bit 中国古代像素风；
- 参考：用户提供的第二张雪景图，仅借鉴构图、配色和像素语言；
- 生图模型：sensenova-u1.6-lite；
- 种子：20261202；
- 后处理：360×480 原生网格、64 色、最近邻放大至 1080×1440。

## 文件

- `source/generated-raster.png`：生图原始结果；
- `source/prompt-en.txt`：实际生图提示词；
- `source/negative-en.txt`：负面提示词；
- `source/pixel-snow-scene-native.png`：360×480 原生像素图；
- `exports/pixel-snow-scene.png`：1080×1440 放大图；
- `exports/pixel-snow-scene.jpg`：引擎可用 JPG；
- `previews/reference-vs-generated.png`：参考与生成对比；
- `manifest.json`：尺寸、哈希、模型与复现记录。

完整提示词与制作说明见 [雪地石路场景像素生图提示词与制作方案](../../../../docs/design/2026-12-02-pixel-snow-scene-prompt.md)。
