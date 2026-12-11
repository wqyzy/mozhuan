# 《炉火不熄》P0 素材包

- 基线：furnace-fire v0.1 + game-design v0.4
- 视觉方向：C · 写实工笔铁器
- 资产总数：81
- 引擎可用体积：约 1.31MB

## 目录

- `gameplay/`：砖块、老钳、走珠、落物、Boss、粒子；含原始 PNG、优化 PNG 与图集。
- `ui/`：面板、按钮、HUD、页签、图标、品级印、羁绊印、火纹、炉谱页。
- `content/`：炉具、改炉卡、器物、顾客与 NPC 头像。
- `audio/`：WAV 源文件与 MP3 引擎版。
- `backgrounds/`：SVG 源稿、PNG 与 JPG；3 张全屏背景 + 7 张地点建立图。
- `fonts/`：Noto 字体子集与 SIL OFL 1.1 许可。
- `previews/`：分类预览册与 P0 素材总览。
- `manifests/`：哈希刷新与补充记录。

## 导入依据

- 总清单：`manifest.json`
- 引擎可用清单：`engine-ready-manifest.json`
- 剧情覆盖矩阵：`script-asset-coverage.md`
- 验收脚本：`scripts/validate-p0-assets.py`

## 规则

- SVG、原始 PNG、WAV 作为源文件保存，不覆盖。
- 引擎导入优先使用 JPG 背景、优化 PNG、MP3 和字体子集。
- 新增 P1/P2 文本时必须重新生成字体子集。
- 导入 Cocos 后资源与 .meta 成对提交，生成目录不进入版本控制。
