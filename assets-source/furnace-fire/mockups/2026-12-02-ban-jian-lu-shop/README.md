# 《炉火不熄》半间炉店铺周边与门面

- 风格：明亮中国古代田园风 + 繁华城镇生活气；
- 技术：sensenova-u1.6-lite 栅格生图 + 像素后处理；
- 原生像素网格：540×720；
- 色板：96 色；
- 输出尺寸：3240×4320；
- 周边种子：20261204；
- 门面种子：20261205。

## 文件

- `source/generated-surround-raster.png`：周边生图原图；
- `source/generated-surround-clean.png`：去除店招文字后的周边图；
- `source/generated-facade-raster.png`：门面生图原图；
- `source/shop-surround-native.png`：540×720 周边原生像素图；
- `source/shop-facade-native.png`：540×720 门面原生像素图；
- `source/prompt-surround-en.txt`：周边提示词；
- `source/prompt-facade-en.txt`：门面提示词；
- `source/negative-en.txt`：负面提示词；
- `exports/shop-surround.png/.jpg`：3240×4320 店铺周边 V1；
- `exports/shop-surround-consistent.png/.jpg`：3240×4320 店铺周边 V2（店铺已按门面参考修正）；
- `exports/shop-facade.png/.jpg`：3240×4320 店铺门面；
- `previews/shop-overview.png`：V1 两张图总览；
- `previews/shop-overview-v2.png`：V2 两张图总览；
- `previews/shop-consistency-compare.png`：门面与周边店铺一致性对比；
- `manifest.json`：尺寸、哈希、模型、种子和提示词记录。

完整提示词见 [半间炉店铺周边与门面提示词](../../../../docs/design/2026-12-02-ban-jian-lu-shop-prompts.md)。

## 使用边界

- 本包为项目内部生成样张，未导入 Cocos；
- 3240×4320 为评审清晰度，不代表主包直接使用该尺寸；
- 动态烟、火光、灯笼和行人需在运行时实现。
