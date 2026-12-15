# 框与按钮 · 代码复刻

本目录是用代码（非贴图）复刻标题界面「对话框面板」和「开始营业按钮」的成品，
原图与量取数据见 `docs/design/2026-12-14-框与按钮代码复刻.md`。

## 结构

- `source/screen-title-source.png`：唯一依据（用户提供的 941×1672 原图，只读）。
- `panel/`：面板 1x/2x/3x/4x。导出图含 10 逻辑像素透明留白，面板本体从 (10,10) 开始。
- `button/`：按钮 1x/2x/3x/4x。导出图含 6 逻辑像素留白，按钮本体从 (6,6) 开始；文字不烘焙。
- `comparison/`：原图与渲染的同位置并排图、角部 4x 放大图。
- `preview.html`：自包含对照页（A/B 拖动、透明底、角部放大、误差表）。
- `report.json`：误差统计。`manifest.json`：文件尺寸与 SHA-256。

## 复现

```bash
node tools/ui/pixel-frame/build.mjs
python tools/ui/pixel-frame/build-preview.py
```

渲染参数（逻辑尺寸、框层配色、回纹段、颗粒）都在
`tools/ui/pixel-frame/pixel-frame.mjs` 顶部，改完重跑即可。

## 使用注意

- 只做整数倍最近邻放大，禁止双线性缩放，否则像素块会糊。
- 面板按 9 宫格使用：四角各 34×34 逻辑像素固定，中段拉伸。
- 按钮当前只有常态，按下/悬停状态尚未制作。
