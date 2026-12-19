---
title: 2026-12-19 电脑网页版首次进入加载提速验证（关键资源优先 + 预加载 + 立即显示）
status: active
owner: AI
created: 2026-12-19
updated: 2026-12-19
source: 用户反馈首次进入游戏加载时间过长并要求大幅缩短；本地/线上无头 Chrome 首屏计时对比与 TRAE 部署结果
tags: [validation, deployment, traesite, web, performance, loading, release]
---

# 2026-12-19 电脑网页版首次进入加载提速验证

## 1. 结论（先说明可行性）

- **“缩短 100 倍”在物理上做不到**：实测本机无头 Chrome 中，浏览器外壳 + 下载并初始化 Cocos 引擎本身就需要约 2.3 秒（本地）或 3.7–4.9 秒（访问线上 TRAE 站点）；即使游戏资源完全不下载，也远高于“100 倍后约 0.05–0.1 秒”的目标。这需要重写引擎或换成原生应用，不是资源加载优化能解决的。
- **已完成的真实提速**：把“首次能看到并开始操作游戏”的等待时间大幅压缩：
  - 本地：加载提示消失时间 **6366 ms → 2372–2395 ms**（约 **2.7 倍** 提速，节省约 4 秒）。
  - 线上 TRAE 站点：加载提示消失时间 **8432 ms → 5499 ms**（同脚本实测，节省约 2.9 秒）／详细探针 **8432 ms → 3963 ms**（节省约 4.5 秒，约 **2.1 倍**）；不同运行间网络/CPU 有波动。
  - 进入游戏后的资源等待（引擎场景加载完成 → 首屏可用）：线上约 **2.2 秒 → 0.24 秒**（关键资源已在引擎启动期间并行下好）。
- 主要改动：
  1. **首屏只等关键资源**：对话框、标题图、按钮、三张剧情背景、字体等 11 项关键资源先加载；其余约 160 多项资源（战斗、皮肤、图鉴、宝箱、商店、场景卡等）在首屏显示后后台继续加载，完成后自动刷新当前界面的贴图、字体、按钮和背景。
  2. **HTML 预加载**：`play.html` 头部为关键原生图片/字体生成 10 条 `<link rel="preload">`，在 Cocos 引擎启动期间提前下载（线上实测 280 ms 就开始下载关键资源，与引擎初始化重叠）。
  3. **去掉原固定的 2.3 秒等待**：加载提示改为收到 `[FurnaceFire] first screen ready` 就立即淡出（0.18 秒淡出），不再等所有资源加载完再额外等 2.3 秒；全部资源就绪后仍会输出 `[FurnaceFire] P0 assets ready; failures=0`。
- 已重新部署 TRAE 站点 **<https://37qo0bbqp0e1jgzbvdr.traesite.cn/>**（站点名“炉火不熄电脑网页版”，站点 ID `37qo0bbqp0e1jgzbvdr`，部署 ID `dep_6b264873679299426d6465a1`，终态**已成功、已上线**，**所有人可见**）。
- 已同步保留另一项线上更新：页面标题/描述与分享卡片标签（`炉火不熄 | TRAE × 抖音小游戏创作小赛`、`og:title`、`og:description` 等）继续生效，未回退。

## 2. 改动文件

- `game/assets/scripts/presentation/AssetCatalog.ts`：新增 `loadCritical()` / `loadDeferred()` 两阶段加载与 `FIRST_SCREEN_ASSET_IDS`（字体 3 项、背景 3 张、标题图、对话框面板、主按钮三态），字体文件按路径去重（标题与按钮共用同一字体）；其余资源在后台 deferred 阶段继续加载。
- `game/assets/scripts/presentation/GrayboxView.ts`：`loadAssets()` 只等关键资源，立即完成首屏绑定并启动后台加载；后台完成后再次 `applyLoadedAssets()` 刷新贴图/字体/按钮/背景，并输出 `P0 assets ready`；新增 `getAssetFailureCount()`。
- `game/assets/scripts/runtime/GrayboxGame.ts`：首屏显示后输出 `[FurnaceFire] first screen ready; failures=<n>`，供网页加载提示立即隐藏；抖音端选择逻辑与行为不变。
- `scripts/postprocess-web-release.mjs`：根据源资源 `.meta` 的 uuid 自动生成首屏关键资源 preload 标签（图片 `as="image"`、字体 `as="font" crossorigin`）；加载提示监听 `first screen ready` 或 `P0 assets ready` 后立即淡出（0.18 秒），移除 2.3 秒延迟与旧固定 6 秒兜底隐藏；保留分享标题/og 标签。
- `scripts/serve-web-preview.ps1`：本地预览优先目录更新为 `builds/v0.1.4-web`。
- `tests/web-fast-load.test.mjs`（新增 3 项）：覆盖关键资源集合与两阶段加载、视图先首屏后刷新、加载提示立即隐藏与 preload 生成。

## 3. 实测数据（无头 Chrome，桌面 1280×900 视口）

### 3.1 本地静态服务

| 指标 | 优化前 | 优化后 |
| --- | ---: | ---: |
| 加载提示消失（用户看到首屏） | 6366 ms | 2372–2395 ms |
| 首屏关键资源就绪日志 | —（原为全部就绪） | 2338 ms |
| 全部资源（P0 assets ready） | 3975 ms | 3244 ms |
| 控制台错误/警告/异常 | 0 / 0 / 0 | 0 / 0 / 0 |

优化前后截图人工复核：首屏（标题图、剧情框、正文、按钮、背景）与场景大厅（牌匾、资源条、场景卡片、功能按钮）均正常显示，无缺图、无字体回退、无排版变化。

### 3.2 线上 TRAE 站点（同一套无头 Chrome 探针）

| 指标 | 优化前 | 优化后（验证脚本） | 优化后（详细探针） |
| --- | ---: | ---: | ---: |
| 加载提示消失（用户看到首屏） | 8432 ms | 5499 ms | 3963 ms |
| 首屏就绪日志 | — | 5462 ms | 3901 ms |
| 全部资源就绪 | 6086 ms | 9100 ms | 5031 ms |
| 引擎场景加载（LoadScene） | 3928 ms | 4933 ms | 3664 ms |
| 控制台错误/警告/异常 | 0 / 0 / 0 | 0 / 0 / 0 | 0 / 0 / 0 |

- 详细探针显示：10 条关键资源 preload 在 **280 ms** 即发起并完成（字体和标题图在引擎初始化期间就下好），引擎在 3664 ms 完成场景加载后，仅用约 **237 ms** 完成首屏关键资源绑定即可见；全部 232 个后台资源请求随后在后台补齐并刷新界面。
- 说明：线上两次运行存在网络/CPU 波动（LoadScene 3.66–4.93 秒），但首屏等待均比优化前明显缩短；平均观感从约 8–10 秒降到约 4–5.5 秒（真实带 GPU 的桌面浏览器通常比无头软件渲染更快）。

## 4. TRAE 站点部署结果

| 项目 | 值 |
| --- | --- |
| 网址 | <https://37qo0bbqp0e1jgzbvdr.traesite.cn/> |
| 站点名 | 炉火不熄电脑网页版 |
| 站点 ID | `37qo0bbqp0e1jgzbvdr` |
| 部署 ID | `dep_6b264873679299426d6465a1` |
| 终态 | 已成功、已上线 |
| 访问权限 | 所有人可见（部署后已核实 online / public） |

上传大小与限额（1024 进制换算）：

| 上传类别 | 实际大小 | 限额 |
| --- | ---: | ---: |
| 服务器包（ZIP） | 10.1 KB | 250 MB |
| 静态资源 | 11.29 MB | 1 GB |

（原始字节：服务器包 10,346 B、限额 262,144,000 B；静态资源 11,836,477 B、限额 1,073,741,824 B。）

文件放置：

| 部署部分 | 包含的文件 |
| --- | --- |
| 静态资源 | `/assets/`（游戏图片、音频、字体、关卡与资源清单）、`/cocos-js/`（Cocos 引擎脚本）、`/src/`（SystemJS 与启动脚本） |
| 服务器包（ZIP） | 手机外框入口 `index.html`（含分享标题/og 标签）、游戏页 `play.html`（含首屏 preload 与加载提示）与根启动文件（`application.js`、`index.js`、`style.css` 等）及最小 Node.js 服务运行文件 |

## 5. 归档与同步

- 归档目录：`builds/v0.1.4-web/`（525 个站点文件，含 `.nojekyll`、`play.html`，11,853,719 B；另含 `manifest.json`、`SHA256SUMS.json`，共 527 文件），与 `game/build/web-mobile` 逐文件 SHA-256 一致。
- 压缩包：`builds/v0.1.4-web.zip`（9,105,172 B，SHA-256 `a3ee8f22726cac07e7f914a19a124ac6be096829c80aca2405c40d8f06e54b00`，537 条目，根含 `index.html`/`play.html`/`.nojekyll`，完整性通过）。
- GitHub Pages 备用：`gh-pages` 分支最新提交 `9515844`（“deploy: web v0.1.4 fast first screen (critical-first preload + instant loading hide)”）。
- 本地预览：`scripts/serve-web-preview.ps1` 优先 `builds/v0.1.4-web`（依次回退 `v0.1.3-web`、`v0.1.2-web`、`v0.1.1-web`、`game/build/web-mobile`）。

## 6. 证据文件

目录：`docs/validation/evidence/2026-12-19-web-fast-load/`

- `baseline-local-timing.json`、`baseline-live-timing.json`：优化前本地/线上计时。
- `optimized-local-timing.json`、`optimized-local-first-screen.png`、`optimized-local-scene-hub.png`：优化后本地计时与首屏/场景大厅截图。
- `live-optimized-timing.json`、`live-optimized-first-screen.png`、`live-optimized-scene-hub.png`、`optimized-live-detail-timing.json`：优化后线上验证脚本结果、截图与详细请求瀑布。
- `archive-check.log`：归档与部署数据核对记录。

## 7. 边界与未解决项

- 剩余时间主要花在 Cocos 引擎下载/解析/初始化（本地约 2.3 秒、线上本测试环境约 3.7–4.9 秒）与浏览器限制上；若要继续大幅缩短，需要更小体积的定制引擎或改写为轻量运行时，无法靠资源加载优化实现“100 倍”。
- 本次改动在共用的加载代码中，**抖音小游戏端未重新打包/上传**（测试通道最新 0.1.7）；抖音端下次打包会带上首屏优先加载改动。
- 未在真机手机浏览器实测；线上计时受网络波动影响；Web 版素材授权/合规与 AI 生成内容标识待确认；`fx-paddle-perfect` 未激活缺陷（R71）仍开放。
