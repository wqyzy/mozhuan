# B05 原图勋章高清复刻

## 来源

- 原图：`assets-source/furnace-fire/assets/current-20261213/focus/batches/B05/source/batch-sheet.png`
- 本目录没有使用 `processed/` 中的任何切割成品。
- 五枚勋章直接从原图上排五个格子中提取。

## 方法

1. 按原图格子边界裁切普通、精良、稀有、史诗、神话五枚勋章。
2. 在 Lab 色彩空间估计格子背景色，分离勋章轮廓。
3. 保留勋章内部原始 RGB 像素，不重绘、不改色、不简化。
4. 输出原生分辨率透明 PNG，并额外输出 2x 最近邻版本。

## 文件

- `assets/badge-*-source.png`：原图原生分辨率透明 PNG。
- `assets/badge-*-source-2x.png`：2x 最近邻放大透明 PNG。
- `source-badge-contact-sheet.png`：五枚勋章透明底总览。
- `source-vs-extracted.png`：原图裁切与透明提取对照。
- `fidelity-report.json`：裁切坐标、尺寸、透明比例、SHA-256 和保真度记录。
- `extract_source_badges.py`：可复现提取脚本。

## 保真度

- 五枚勋章的不透明区域 RGB 平均绝对误差均为 0。
- Alpha 仅包含 0 和 255，没有半透明毛边。
- 2x 版本使用最近邻放大，保持原图像素块形状。
