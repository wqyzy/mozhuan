# P02 翻页箭头像素素材（2026-12-14）

- 来源：本项目自绘，脚本 `scripts/generate-p02-arrow-sprites.py` 生成；不是外部图片。
- 规格：128×128 PNG，RGBA 透明底，32 逻辑格 × 4 倍最近邻；左向 `arrow-left-128.png`、右向 `arrow-right-128.png`。
- 用色：只取 `game/assets/scripts/presentation/theme/tokens.ts` 中炉城 v3 色板（paper/wood/ember/inkOnDark 系）；铜木圆盘 + 暖金粗体像素箭头。
- 运行位置：`game/assets/v05/formal/icons-b04/icon-arrow-left-128.png` 与 `icon-arrow-right-128.png`，配对 `.meta`。
- `contact-sheet.png`：米纸底与深棕底各一组 4 倍放大接触表；`manifest.json`：文件哈希与字节数。
- 重生成：`python scripts/generate-p02-arrow-sprites.py`（若运行 PNG 已存在将中止，避免误覆盖；如需重建先人工确认目标文件）。
