# 2026-12-19 启动加载优化与 Web 正式版 / GitHub Pages 证据

## 一、改动与归档

- 加载优化：`game/assets/scripts/presentation/AssetCatalog.ts` 图片资源改为直接加载 `/texture` 的 `Texture2D` 再转 `SpriteFrame`（v05 bundle 图片资源只有 ImageAsset + /texture 子资源，此前先请求裸路径 SpriteFrame 会对 174 个资源逐一失败并打 warning 再回退）。
- Web 正式构建：Cocos Creator 3.8.8 `platform=web-mobile;debug=false`（耗时 2 分钟），产物 523 文件、11.29 MB；`scripts/strip-web-release.mjs` 裁剪 `exposeAutomation`/`removeAutomation`（`__furnaceFireAutomation__`、`exposeAutomation`、`测试：解锁全部内容`、`TEST_UNLOCK_ALL`、`unlockAllForTesting`、`applyTestFullUnlock` 均为 0）；`scripts/postprocess-web-release.mjs` 写入中文标题、favicon、古风加载提示（等待 `[FurnaceFire] P0 assets ready` 后 2.3 秒淡出；资源数稳定兜底；60 秒后提示网络较慢；不再固定秒数提前隐藏）。
- 部署：`gh-pages` 分支（最终部署 commit `f833b3b`，源 `game/build/web-mobile`），GitHub Pages source = `gh-pages` / `/`，站点 <https://wqyzy.github.io/mozhuan/>（HTTP 200，status built）。
- 归档：`builds/v0.1.1-web/` + `builds/v0.1.1-web.zip`。

## 二、文件

| 文件 | 内容 |
|---|---|
| `local-load-probe.json` / `local-load.log` | 本地子路径（`http://127.0.0.1:8801/mozhuan/index.html`，模拟 GitHub Pages 子路径）验证：标题中文、`lang=zh-CN`、`automation=undefined`、canvas 780×1688、加载提示隐藏耗时 6989 ms（P0 ready ~3.1 s + 2.3 s 等待 + 淡出）、console error 0、warning 0、asset unavailable 0、exception 0、failedRequests 0、badResponses 0 |
| `local-web-logs.json` / `local-web-logs.log` | 本地 Web 全部 console 日志：`LoadScene db://assets/main.scene` @2059 ms、`[FurnaceFire] P0 assets ready; failures=0` @3083 ms、无 asset unavailable 警告 |
| `01-local-subpath-home.png` / `02-local-subpath-home-later.png` | 本地子路径加载完成后的首页截图（素材完整、首次引导“点击继续”） |
| `03-ghpages-desktop-home.png`、`04-ghpages-mobile-home.png`、`05-ghpages-desktop-late.png` | 初版（固定 5 秒隐藏提示）线上 GitHub Pages 验证截图：因当前验证网络访问 GitHub Pages 很慢，页面长时间仍黑屏（资源未下载完） |
| `ghpages-load-probe.json` / `ghpages-load.log`、`ghpages-mobile-home-probe.json`、`ghpages-desktop-late-probe.json`、`ghpages-mobile.log`、`ghpages-desktop-late.log` | 线上初版加载探测：页面/JS/资源请求均 200、console 0 error/0 warning，但加载完成时间远超预期 |
| `06-diag-20s.png`、`07-diag-40s.png`、`ghpages-diagnose.json` / `.log` | 线上慢加载诊断：40 秒时仅 92 个请求完成（83 个响应）仍在下载，`LoadScene` @27077 ms，无报错；证明是资源多（523 文件）+ GitHub Pages 当前网络环境慢 |
| `08b-ghpages-timeout.png`、`ghpages-final-probe.json` / `.log` | 线上 180 秒长等待验证：仍在加载（340 响应/250 资源、0 error/warning/failed），P0 ready 未出现（当时 120 秒兜底已隐藏提示 → 黑屏） |
| `09-ghpages-loading-visible.png`、`ghpages-loading-visible-probe.json` / `.log` | 更新后线上验证（约 5 秒截图）：页面显示“炉火不熄 / 正在生火，首次加载需要下载资源，请稍候…”加载提示，不再黑屏；console 0 error/warning |
| `local-load-probe.json` 等 | 见上 |

## 三、线上文件一致性

- 线上 `https://wqyzy.github.io/mozhuan/` 返回 200，title `炉火不熄 · 超级打砖块`；`index.js`、`application.js`、`assets/main/index.js`、`assets/v05/config.json`、`src/settings.json` 与本地 Web 正式包 SHA-256 一致；`index.html` 按行 diff 一致（仅行尾换行符差异）。
- GitHub Pages 站点已更新为事件驱动加载提示版本（线上页面包含 `web-loading-tip` 与 `P0 assets ready` 门控逻辑）。

## 四、备注

- 本地测试使用本地静态服务，耗时约 7 秒展示首页；线上 GitHub Pages 在本次自动化网络环境中极慢（180 秒未完成加载，无错误），属于网络环境/托管可达性导致。若面向国内玩家追求即开即玩，建议把 `builds/v0.1.1-web/` 同步部署到国内可访问的静态托管/CDN（腾讯云 COS、阿里云 OSS、Cloudflare Pages 等）作主入口，GitHub Pages 保留为备用/海外入口。
