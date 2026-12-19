---
title: 2026-12-19 电脑网页版手机竖屏外框与缩放工具条验证（含 TRAE 站点重新部署）
status: active
owner: AI
created: 2026-12-19
updated: 2026-12-19
source: 用户反馈电脑网页版铺满整个网页导致排版怪异，希望以手机范围显示（与抖音开发者工具模拟器一致）并可放大缩小；本地浏览器实测与 TRAE 部署 CLI 结果
tags: [validation, deployment, traesite, web, release, phone-frame]
---

# 2026-12-19 电脑网页版手机竖屏外框与缩放工具条验证

## 1. 结论

- 已把电脑网页版改为“手机竖屏外框”呈现：桌面浏览器打开时，游戏固定运行在 **390×844 竖屏视口**（与抖音开发者工具模拟器比例一致），居中显示在深色背景中，**不再铺满整个网页**；手机等窄屏设备打开时自动全屏竖屏显示。
- 新增底部常驻缩放工具条：**－ / 当前百分比 / ＋ / 重置**，可调范围 **50%–150%**。默认 100% 按窗口自适应（桌面 1280×900 下无滚动条）；放大超出窗口后可滚动查看，工具条始终固定可见；点“重置”或双击百分比回到 100%。窄屏自动隐藏工具条。
- 已重新部署到 TRAE 站点 **<https://37qo0bbqp0e1jgzbvdr.traesite.cn/>**（站点名“炉火不熄电脑网页版”，站点 ID `37qo0bbqp0e1jgzbvdr`，部署 ID `dep_6b26389f1c2e864da26dc5dc`，终态**已成功、已上线**，访问权限**所有人可见**）。
- GitHub Pages 备用入口（<https://wqyzy.github.io/mozhuan/>）已同步更新为同一手机外框版本（`gh-pages` 分支 `52b7783`）；本地预览脚本 `scripts/启动电脑网页预览.cmd`（`http://127.0.0.1:8787/`）已指向新版归档并实测返回 200。

## 2. 问题与方案

- 问题（事实）：旧版直接把 Cocos Web 横屏自适应页面铺满浏览器窗口，宽屏下界面被拉宽、排版错位；用户明确要求进入后保持手机范围、可放大缩小，效果与抖音开发者工具模拟器一致。
- 方案（已实现）：
  - 原游戏页面保留为 `play.html`（含中文标题、favicon、事件驱动加载提示、已裁剪测试入口/自动化）。
  - 新 `index.html` 为手机外框壳：内嵌同源 `<iframe id="game-frame" src="./play.html">`，iframe 固定 390×844 CSS 像素，游戏内部视口恒定，排版与模拟器一致；外层只对整机外框做等比 `transform: scale()` 缩放，不改变游戏内部分辨率。
  - 桌面底部固定工具条：缩放按钮每次 ±10%，范围 50%–150%，中间显示当前百分比，右侧“重置”；窄屏（≤600px）自动切换为全屏竖屏并隐藏工具条。
  - `scripts/postprocess-web-release.mjs` 可重复执行：首次会生成 `play.html` + 外框壳 `index.html`，再次执行只重写外框壳，保证构建后处理可复现。

## 3. 本地验证（1280×900 桌面 + 390×844 手机视口）

证据：`docs/validation/evidence/2026-12-19-web-phone-frame/verify.log`、`probe.json` 与 4 张截图。结果 `pass=true`：

| 检查项 | 实测结果 |
| --- | --- |
| 桌面默认（100%） | 手机外框居中显示 377×816（适配窗口后的 390×844），页面无横向/纵向滚动条（scroll 与 client 均 1280×900）；iframe 内 canvas 390×844；加载提示已隐藏 |
| 放大（点击 ＋ 两次） | 显示 120%，外框 452×979，页面可滚动查看，底部工具条仍固定可见 |
| 缩小（点击 －） | 显示 80%，外框 302×653，居中显示，无滚动条 |
| 重置 | 回到 100%，外框 377×816，与初始一致 |
| 手机视口 390×844 | 自动全屏竖屏（外框 390×844、位置 0,0），工具条隐藏，游戏正常加载 |
| 控制台 | error 0 条、warning 0 条、`asset unavailable` 0 条 |

截图人工复核结论：

- `01-desktop-100.png`：桌面居中手机竖屏画面，四周深色背景，底部工具条“－ 100% ＋ 重置”完整可见，无拉伸变形。
- `02-desktop-zoom-in-120.png`：放大到 120% 后画面更大，工具条仍固定可见。
- `03-desktop-zoom-out-80.png`：缩小到 80% 后居中显示，四周留白。
- `04-mobile-fullscreen.png`：手机宽度下全屏竖屏显示，无工具条，画面铺满视口。

## 4. TRAE 站点部署结果

| 项目 | 值 |
| --- | --- |
| 网址 | <https://37qo0bbqp0e1jgzbvdr.traesite.cn/> |
| 站点名 | 炉火不熄电脑网页版 |
| 站点 ID | `37qo0bbqp0e1jgzbvdr` |
| 部署 ID | `dep_6b26389f1c2e864da26dc5dc` |
| 终态 | 已成功、已上线 |
| 访问权限 | 所有人可见（部署后已核实 online / public） |

上传大小与限额（1024 进制换算）：

| 上传类别 | 实际大小 | 限额 |
| --- | ---: | ---: |
| 服务器包（ZIP） | 9.62 KB | 250 MB |
| 静态资源 | 11.28 MB | 1 GB |

（原始字节：服务器包 9,855 B、限额 262,144,000 B；静态资源 11,830,604 B、限额 1,073,741,824 B。）

文件放置：

| 部署部分 | 包含的文件 |
| --- | --- |
| 静态资源 | `/assets/`（游戏图片、音频、字体、关卡与资源清单）、`/cocos-js/`（Cocos 引擎脚本）、`/src/`（SystemJS 与启动脚本） |
| 服务器包（ZIP） | 外框入口 `index.html`（手机外框 + 缩放工具条）、`play.html`（游戏页面本体）与根启动文件（`application.js`、`index.js`、`style.css` 等）及最小 Node.js 服务运行文件 |

## 5. 归档与同步

- 归档目录：`builds/v0.1.2-web/`（525 个站点文件，含 `.nojekyll`、`play.html`，11,846,665 B；另含 `manifest.json` 与 `SHA256SUMS.json`，共 527 文件）。已与 `game/build/web-mobile` 524 个源文件逐文件 SHA-256 比对一致（差异 0）。
- 压缩包：`builds/v0.1.2-web.zip`（9,102,594 B，SHA-256 `0ce3fd53788095f6d5bac015c7482b99543bcf8c6678d3b9c61cc888e780f482`，537 条目，根目录含 `index.html`、`play.html`、`.nojekyll`，完整性检查通过）。
- GitHub Pages 备用：`gh-pages` 分支 `52b7783`（“deploy: web v0.1.2 phone-frame shell with zoom controls”），页面已核实包含手机外框。
- 本地预览：`scripts/serve-web-preview.ps1` 优先使用 `builds/v0.1.2-web`（其次 `builds/v0.1.1-web`、`game/build/web-mobile`）；`http://127.0.0.1:8787/index.html` 返回 200 且包含手机外框。

## 6. 改动文件

- `scripts/postprocess-web-release.mjs`：生成 `play.html` + 手机外框壳 `index.html`（含缩放工具条与窄屏全屏逻辑），支持重复执行。
- `scripts/serve-web-preview.ps1`：本地预览优先目录切换到 `builds/v0.1.2-web`。
- `game/build/web-mobile/index.html`、`game/build/web-mobile/play.html`：已运行后处理生成的新页面。
- 证据：`docs/validation/evidence/2026-12-19-web-phone-frame/`（截图、探针、验证日志、归档检查日志）。

## 7. 边界与未解决项

- 本次只改电脑网页版页面外壳，**未改游戏逻辑与素材，未重新打包或上传抖音小游戏**（抖音测试通道最新仍为 0.1.7）。
- 本次未在自动化环境中对公网做测速，需用户打开新网址确认实际加载与操作体验。
- 首次打开仍需下载约 11.8 MB 游戏资源；加载提示在资源就绪前持续显示，网络较慢时 60 秒后给出提示，不黑屏。
- Web 版素材授权/合规与 AI 生成内容标识待确认；`fx-paddle-perfect` 未激活缺陷（R71）仍开放。
