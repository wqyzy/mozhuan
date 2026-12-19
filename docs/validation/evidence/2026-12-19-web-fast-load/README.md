# 2026-12-19 电脑网页版首次进入加载提速证据

## 一、优化内容

- **关键资源优先**：`AssetCatalog` 先只加载首屏 11 项关键资源（字体、3 张剧情背景、标题图、对话框面板、主按钮三态），其余资源在首屏显示后后台加载；`GrayboxView` 在后台加载完成后刷新当前界面的贴图、字体、按钮和背景。
- **HTML 预加载**：`postprocess-web-release.mjs` 在 `play.html` 生成 10 条 `<link rel="preload">`（字体 + 图片），与 Cocos 引擎初始化和 `LoadScene` 并行下载。
- **立即显示**：去掉原固定的 2.3 秒等待，收到 `[FurnaceFire] first screen ready` 后立即淡出加载提示（0.18 秒）；全部资源就绪后仍输出 `P0 assets ready; failures=0`。
- 相关验证记录：`docs/validation/2026-12-19-web-fast-load-validation.md`。

## 二、文件清单

| 文件 | 内容 |
|---|---|
| `baseline-local-timing.json` | 优化前本地计时：加载提示 6366 ms 消失，全部资源 3975 ms 就绪 |
| `baseline-live-timing.json` | 优化前线上计时：加载提示 8432 ms 消失，全部资源 6086 ms 就绪，LoadScene 3928 ms |
| `optimized-local-timing.json` | 优化后本地计时（`pass=true`）：首屏就绪 2338 ms、加载提示 2395 ms 消失、后台全部资源 3244 ms 就绪；0 error/0 warning/0 exception |
| `optimized-local-first-screen.png` | 优化后本地首屏截图：标题图、剧情框、正文、按钮、背景完整显示 |
| `optimized-local-scene-hub.png` | 本地连续点击三次进入场景大厅截图：卡片、图标、文字、按钮在后台刷新后完整显示 |
| `live-optimized-timing.json` | 优化后线上验证脚本结果（`pass=true`）：加载提示 5499 ms 消失，首屏就绪 5462 ms，全部资源 9100 ms 就绪；0 error/0 warning/0 exception |
| `live-optimized-first-screen.png`、`live-optimized-scene-hub.png` | 优化后线上首屏与场景大厅截图 |
| `optimized-live-detail-timing.json` | 优化后线上详细探针：LoadScene 3664 ms，首屏就绪 3901 ms，加载提示 3963 ms 消失，全部资源 5031 ms 就绪；10 条关键资源 preload 在 280 ms 发起并下载 |
| `archive-check.log` | 归档核对：源构建 524 文件与 `builds/v0.1.4-web` 哈希一致；归档 527 文件、zip 9,105,172 B、SHA-256 `a3ee8f22…6e54b00`、537 条目；TRAE 大小 10,346 B / 11,836,477 B；gh-pages `9515844` |

## 三、对比与结论

- 本地：加载提示消失 **6366 ms → 2395 ms**（约 2.7 倍提速）。
- 线上：加载提示消失 **8432 ms → 5499 ms**（同脚本）／**3963 ms**（详细探针）；首屏后的资源等待由约 2.2 秒降到约 0.24 秒。
- **100 倍不可实现**：即使完全不加载游戏资源，浏览器外壳与 Cocos 引擎下载/初始化就要约 2.3 秒（本地）或 3.7–4.9 秒（线上本测试环境）；100 倍意味着 0.05–0.1 秒以内，低于引擎启动本身，只能通过更小的定制引擎或改写运行时实现。

## 四、边界

- 线上数据来自无头 Chrome 与本次网络环境，不同时间会有波动；未在真机手机浏览器上实测。
- 改动位于共用加载代码，抖音小游戏端未重新打包/上传（测试通道最新 0.1.7）。
- 页面分享标题/og 标签沿用同期线上更新并保留；Web 版素材授权/合规与 AI 标识待确认；R71 仍开放。
