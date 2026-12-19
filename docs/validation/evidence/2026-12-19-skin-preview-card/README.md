# 2026-12-19 皮肤大图预览卡实跑证据

环境：清理后重建的 `game/build/web-mobile`（11 s），本地静态服务 8766 + 无头 Chrome CDP 9333，390×844@2x，无头模拟点击 P06 卡片预览热区。

| 文件 | 内容 |
| --- | --- |
| `01-preview-ball-click.jpg` | 通过 `InventoryCard:ball-clean-stone` 的 `InventoryPreviewHit` 触发点击：球大图 256×256、名称“青石余火球”古风宋体、全屏均匀压暗 |
| `02-preview-paddle-new.jpg` | 新挡板“太极乾坤挡板”：横版 A12.4 432×216，名称字体 `NotoSerifSC-Subset-Bold-cocos` |
| `03-preview-paddle-old-wood.jpg` | 旧木挡板：横版 A02.0 + 旧木着色 |
| `04-preview-paddle-old-ember.jpg` | 余火纹挡板（宝箱独立款）：横版 A03 第 5 帧 |
| `05-preview-ball-dragon.jpg` | 苍龙乾坤球：新皮肤图标 256×256 |
| `preview-capture.json` | 探针：点击打开=true、labels=[名称,×]、stage 子节点 asset/尺寸、点遮罩关闭=true、failures=[]、errors=0 |

人工复核：卡片木框/金线/四角金钉/暗漆展台/暖光/菱形分隔纹完整；文字与边框留足间距；顶部、中部、底部压暗比例一致（初版遮罩仅 720×1280 导致底部按钮透亮，已改为按 `ccView.getVisibleSize()` 盖满全屏并复测）。
