# 《炉火不熄》明亮繁华田园城镇素材

- 风格：明亮中国古代田园风 + 大城市繁华感；
- 技术：sensenova-u1.6-lite 栅格生图 + 像素后处理；
- 原生像素网格：540×720；
- 色板：96 色；
- 输出尺寸：3240×4320；
- 主背景种子：20261202；
- 模块表种子：20261203。

## 文件

- `source/generated-main-raster.png`：城镇主背景生图原图；
- `source/generated-kit-raster.png`：城镇模块表生图原图；
- `source/town-prosperous-native.png`：540×720 主背景原生像素图；
- `source/town-kit-native.png`：540×720 模块表原生像素图；
- `source/prompt-main-en.txt`：主背景提示词；
- `source/prompt-kit-en.txt`：模块表提示词；
- `source/negative-en.txt`：负面提示词；
- `exports/town-prosperous.png/.jpg`：3240×4320 城镇主背景；
- `exports/town-kit.png/.jpg`：3240×4320 城镇模块素材表；
- `previews/town-overview.png`：主背景与模块表总览；
- `manifest.json`：尺寸、哈希、模型、种子和提示词记录。

完整提示词与制作说明见 [明亮繁华田园城镇生图提示词](../../../../docs/design/2026-12-02-prosperous-town-prompt.md)。

## 使用边界

- 本包为项目内部生成样张，未导入 Cocos；
- 模块表是整张预览，正式接入前仍需切图、统一锚点并做真机验收；
- 3240×4320 为评审清晰度，不代表主包直接使用该尺寸；
- 动态部分如旗帜、烟、水、行人和灯光需在运行时实现。
