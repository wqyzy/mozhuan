# 《炉火不熄》古风像素风 UI 素材与代码包

## 目录结构
- `assets/`
  - `dialog_box_transparent.png`：回纹宣纸对话框透明底原始大图（1152x864，RGBA）
  - `dialog_box_trimmed.png`：裁去外围透明留白的对话框透明底图（适合引擎直接导入/九宫格切图）
  - `button_panel_transparent.png`：陶土鎏金按钮透明底原始大图（2048x512，RGBA）
  - `button_panel_trimmed.png`：裁去外围透明留白的按钮透明底图（适合引擎直接导入/九宫格切图）
- `code/`
  - `luhuo-transparent-ui.html`：浏览器可视化预览器，支持透明底棋盘格预览、动态输入文案预览及导出 PNG
  - `luhuo-pixel-ui.js`：ES 模块源码，兼容抖音小游戏（`tt.createCanvas`）及浏览器离屏 Canvas 动态绘制
