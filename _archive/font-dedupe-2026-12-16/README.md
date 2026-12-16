# 字体去重归档（2026-12-16）

## 为什么移走

game/assets/p0/fonts 与 game/assets/v05/fonts 各存一套字体，每套同时有 .otf 与 -cocos.ttf 两个字节完全相同的文件（同尺寸、同内容）。运行时只引用 -cocos.ttf（见 data/asset-manifest.ts 的 P0_FONT_MAP 与 V05_RESOURCE_PATHS），.otf 从未被加载，却被打进包里。

## 移走了什么

两个目录下的 6 个 .otf 与其 .meta，合计 3,900,896 字节（约 3.72MB）：

- LXGWWenKaiSC-Subset-Regular.otf
- NotoSansSC-Subset-Regular.otf
- NotoSerifSC-Subset-Bold.otf

## 影响

运行时字体仍是原来的 -cocos.ttf，字形与字重不变；许可文件（LICENSE-*.txt、OFL-LXGWWenKai.txt）保留在 assets 内。

## 怎么回滚

把 p0/、v05/ 两个子目录里的文件原样拷回对应 game/assets/<bundle>/fonts/ 即可，Cocos 会重新生成 .meta。
