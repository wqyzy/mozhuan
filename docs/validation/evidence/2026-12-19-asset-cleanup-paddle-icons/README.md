# 2026-12-19 素材清理与挡板缩略图统一实跑证据

## 1. 宝箱与装备页实跑截图（挡板缩略图统一为斜向 32°）

环境：清理后重建的 `game/build/web-mobile`（12-19 12s 构建），本地静态服务 8766 + 无头 Chrome CDP 9333，390×844@2x。

| 文件 | 内容 |
| --- | --- |
| `01-inventory-top.jpg` | 宝箱与装备页顶部：旧皮肤（旧木挡板 / 余火纹挡板 / 听火挡板）与新皮肤（粗木简石挡板 / 竹韵凡尘挡板 / 青铜兽纹挡板 / 红铜炉火挡板）同为右上斜向 |
| `03-inventory-middle.jpg` | 列表中段：沧海流云挡板、玄铁挡板、五彩流光挡板、回响挡板、玄铁天雷挡板、麒麟瑞炎挡板等新旧混排，方向一致 |
| `02-inventory-bottom.jpg` | 列表底部：太极乾坤挡板、苍龙乾坤挡板、炉心挡板等全部斜向，方向/大小与旧皮肤一致 |
| `capture.json` | 探针：screen=SceneInventory、failures=[]、A03=8 帧、A12=10 帧、A02=8 帧（单帧文件删除后由雪碧图切帧仍正常）、console/exception 0 |

## 2. 动画单帧清理后的登记与运行时核对

- 单帧文件：`game/assets/v05/core/*/frames/*.png` 92 张、对应 `.png.meta` 92 个、`frames.meta` 19 个已删除；`frames.json` 与 `sprite-sheet.png` 保留。
- 备份：`D:/ccproject/douyin-minigame-competition-backups/2026-12-19-asset-cleanup/v05-animation-frames-92.zip`（203 条目，约 380 KB）；清单副本见本目录 `backup-manifest-20261219.json`。
- 运行时探针：`A03=8 / A12=10 / A02=8`，`failures=[]`，证明雪碧图 `buildSheetFrames` 切帧路径完整，删除单帧不影响动画。
- 新挡板图标原图备份：`.../skin-pack-paddle-icons-original.zip`（60 条目：10 套 × 32/64/128 png + meta，旋转前横版）。
