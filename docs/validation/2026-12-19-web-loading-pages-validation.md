---
title: 2026-12-19 启动加载优化与 Web 正式版 GitHub Pages 部署验证
status: active
owner: AI
created: 2026-12-19
updated: 2026-12-19
source: 用户要求按上线前检查方案优化启动加载逻辑并打包 Web 网页版部署到 GitHub Pages；本地/线上实测与 GitHub Pages 部署记录
tags: [validation, web, github-pages, loading, optimization, release]
---

# 2026-12-19 启动加载优化与 Web 正式版 GitHub Pages 部署验证

## 1. 结论

- **启动加载逻辑已优化**：
  1. `AssetCatalog` 对 v05 图片资源改为直接加载 `/texture`（`Texture2D`）再转 `SpriteFrame`；此前对每张图先请求裸路径 `SpriteFrame` 必然失败再回退，产生 174 条 `asset unavailable` warning 与额外启动开销。本地 Web 回归确认 **asset unavailable 警告 0 条、console error 0、warning 0**。
  2. Web 页面新增古风加载提示（中文标题、favicon、深色底），改为**事件驱动**：监听游戏日志 `[FurnaceFire] P0 assets ready` 后等待 2.3 秒（覆盖引擎启动画面）再淡出，并带资源稳定兜底与慢网提示，不再固定秒数提前隐藏造成黑屏。
- **Web 正式版已构建并部署 GitHub Pages**：公开地址 **<https://wqyzy.github.io/mozhuan/>**（部署分支 `gh-pages`，最新部署提交 `f833b3b`，Pages status `built`，站点 HTTP 200）；页面去测试入口、去自动化接口（`__furnaceFireAutomation__` 等 6 类标记均为 0）。
- **验证**：全量测试 **406/406**（新增 `tests/asset-catalog-loading.test.mjs` 2 项）、tsc/架构/UI 规格/Cocos 兼容通过；Web Release 构建为 `debug=false`，523 文件、11,841,392 B；本地子路径（模拟 Pages `/mozhuan/`）验证 0 error/0 warning/0 404，加载提示 6.99 秒隐藏，截图显示首页正常；线上文件与本地一致（SHA-256 对比），桌面/手机无头 Chrome 打开 0 error/0 warning/0 failed。
- **重要限制（如实说明）**：在本次自动化网络环境中访问 GitHub Pages **极慢**——首次加载 180 秒仍未完成（340 个响应、250 个资源，均 200、无报错），导致初版页面长时间黑屏；已改为加载提示常驻到 `P0 assets ready`，并截图确认约 5 秒时显示“炉火不熄 / 正在生火…”。本地同一构建约 7 秒显示首页。GitHub Pages 适合作为入口，但如果面向国内玩家追求“即点即玩”，建议把归档 `builds/v0.1.1-web/` 同步部署到国内可访问的静态托管/CDN（腾讯云 COS、阿里云 OSS、Cloudflare Pages 等）。
- **边界**：本轮只改加载逻辑与 Web 部署；**抖音小游戏端未重新打包/上传**（0.1.6 仍为优化前构建，源码中已含优化，需重新构建上传 0.1.7 才能同步到抖音）。Web 版素材授权/合规、AI 生成内容标识仍需确认；R71 仍开放。

## 2. 改动与部署明细

| 项 | 内容 |
|---|---|
| 资源加载 | `game/assets/scripts/presentation/AssetCatalog.ts`：`loadResource<Texture2D>(activeBundle, path + "/texture", Texture2D)` → `toSpriteFrame`；仅缺失时回退裸路径 SpriteFrame |
| 回归测试 | `tests/asset-catalog-loading.test.mjs`：断言直接 `/texture` 加载、旧顺序不再出现、真实失败告警保留、字体/九宫格不变、Web 裁剪脚本存在 |
| Web 裁剪 | `scripts/strip-web-release.mjs`：移除 `exposeAutomation`/`removeAutomation` 与调用点，并校验无测试入口/自动化标记 |
| 页面后处理 | `scripts/postprocess-web-release.mjs`：中文标题/描述/favicon/加载提示；监听 `P0 assets ready` 后 2.3 秒淡出；6 秒且资源数稳定 2.5 秒兜底；60 秒后提示网络较慢；不再超时隐藏 |
| Web 构建 | Cocos Creator 3.8.8 `platform=web-mobile;debug=false`（耗时 2 分钟），输出 523 文件、11,841,392 B |
| GitHub Pages | `gh-pages` 分支推送静态产物（含 `.nojekyll`，最新提交 `f833b3b`）；`gh api` 配置 Pages source `gh-pages` / `/`；地址 <https://wqyzy.github.io/mozhuan/> |
| 归档 | `builds/v0.1.1-web/`（523 站点文件 + `.nojekyll` + manifest + SHA256SUMS，共 526 文件）；`builds/v0.1.1-web.zip`：9,099,789 B、SHA-256 `6703666ceea9d4f628ce613c821634305e2f06e6fe588da23ed9adeb7f006e04`、536 条目、完整性通过 |

## 3. 验证结果

| 检查 | 结果 | 证据 |
|---|---|---|
| 专项 + 全量测试 / tsc / 架构 / UI 规格 / Cocos 兼容 | 专项 21/21（含加载优化 2 项），全量 **406/406**，tsc exit 0，其余通过 | 本轮终端输出 |
| Web 正式包裁剪检查 | `__furnaceFireAutomation__`、`exposeAutomation`、`removeAutomation`、`测试：解锁全部内容`、`TEST_UNLOCK_ALL`、`unlockAllForTesting`、`applyTestFullUnlock` 全 0 | 本轮终端输出 |
| 本地子路径加载（模拟 Pages） | 标题正确、`lang=zh-CN`、`automation=undefined`、加载提示 6989 ms 隐藏、console error 0 / warning 0 / asset unavailable 0 / exception 0 / failedRequests 0 / badResponses 0；首页截图正常 | `docs/validation/evidence/2026-12-19-web-loading-pages/local-load-probe.json`、`01-local-subpath-home.png`、`02-local-subpath-home-later.png` |
| 本地 Web console 全量日志 | `LoadScene db://assets/main.scene` @2059 ms、`[FurnaceFire] P0 assets ready; failures=0` @3083 ms，无 asset unavailable | `local-web-logs.json` |
| 线上 GitHub Pages 可达与文件一致 | `https://wqyzy.github.io/mozhuan/` HTTP 200、Pages `built`；线上 `index.js`/`application.js`/`assets/main/index.js`/`assets/v05/config.json`/`src/settings.json` SHA-256 与本地一致 | 本轮 curl/gh 输出、证据 README |
| 线上浏览器验证 | 桌面/手机无头 Chrome：0 console error / 0 warning / 0 failed / 0 4xx；**但首访 180 秒仍未完成加载**（网络环境慢）；当前版本约 5 秒时显示加载提示（截图确认），不再黑屏 | `ghpages-diagnose.json`、`ghpages-final-probe.json`、`09-ghpages-loading-visible.png` |
| 归档完整性 | checksums 525 文件；zip 9,099,789 B、SHA-256 `6703666c…006e04`、根含 index.html/.nojekyll、testzip=null | `archive-check.log`、`builds/v0.1.1-web/manifest.json` |

## 4. 对比与建议

- 优化前：抖音开发者工具模拟器冷启动约 8–11 秒且有 174 条 `asset unavailable` 警告（Web 侧同为旧逻辑，每个图片一次失败请求）。
- 优化后（Web 本地）：资源就绪日志在 ~3.1 秒，加载提示约 7 秒淡出并显示首页；0 警告/0 错误/0 404。
- GitHub Pages 首访慢（本次自动化环境 180 秒未加载完；资源 523 个小文件 + 11.84 MB，且本机访问 GitHub 受限），**建议**：
  1. 面向国内玩家增加更快静态托管/CDN（同一份 `builds/v0.1.1-web/` 直接上传即可），GitHub Pages 作为海外/备用入口；
  2. 如需让抖音端同样享受加载优化，重新构建并上传抖音正式内容包（新版本号 0.1.7）——本次未做；
  3. 后续若继续压缩 Web 首屏，可考虑减少首屏必须加载的资源数量（当前首页前会加载全部 v05 资源）或将小文件打包/合并。

## 5. 证据与 Git

- 证据目录：[`docs/validation/evidence/2026-12-19-web-loading-pages/README.md`](evidence/2026-12-19-web-loading-pages/README.md)。
- 归档：`builds/v0.1.1-web/`、`builds/v0.1.1-web.zip`。
- 部署：`gh-pages` 分支提交 `f833b3bfae8dd63558d7b5bf4bd34a41ed28baa0`；访问地址 <https://wqyzy.github.io/mozhuan/>。
- 主分支提交：随本轮提交推送 GitHub（提交哈希见 Git 历史）。
