---
title: 2026-12-20 电脑网页版缩放工具条挪到右侧，不再遮挡放大后的游戏（验证与重新部署）
status: active
owner: AI
created: 2026-12-20
updated: 2026-12-20
source: 线上网页版玩家反馈截图“另外对于PC DOM，缩放放在了糟糕的位置，它本身遮挡了放大后的游戏”；本地与线上无头 Chrome 几何实测、截图复核与 TRAE 部署结果
tags: [validation, deployment, traesite, web, ui, phone-frame, toolbar]
---

# 2026-12-20 电脑网页版缩放工具条位置修复验证

## 1. 结论

- 玩家反馈：PC 上缩放工具条放在糟糕的位置，放大后的游戏会被它自己遮挡。
- 已修复：把缩放工具条从“底部固定悬浮条”改为**手机外框右侧的独立一列**（与手机画面并排，不覆盖游戏区域）；工具条在页面内采用吸顶跟随（滚动放大后的长画面时始终保持在窗口中部可见）；按钮统一 52×32 竖排，顺序为 **＋ / 当前百分比 / － / 重置**。
- 实测结果（本地与线上均通过）：在 1280×900 桌面下，100%、150%、150% 向下滚动 180 px、50%、重置回 100%，以及 700×900 窄桌面 100% / 150%，工具条与游戏外框的**重叠面积全部为 0**，且工具条始终在可视窗口内；手机竖屏 390×844 仍全屏且隐藏工具条；控制台 0 报错、0 警告、0 异常。
- 已重新部署 TRAE 站点 **<https://37qo0bbqp0e1jgzbvdr.traesite.cn/>**（站点“炉火不熄电脑网页版”，站点 ID `37qo0bbqp0e1jgzbvdr`，部署 ID `dep_6b27d181e1784f9b988fc988`，终态**已成功、已上线**，**所有人可见**）；GitHub Pages 备用入口同步到 `gh-pages` `e124281`。

## 2. 改动文件

- `scripts/postprocess-web-release.mjs`：重写手机外框壳 CSS/HTML：
  - `#stage-inner` 改为横向排列（`flex-direction: row; gap: 16px`），手机外框与工具条并排居中；
  - `#toolbar` 由 `position: fixed; left: 50%; bottom: 12px` 改为 `position: sticky; top: 50vh; transform: translateY(-50%); align-self: flex-start`，固定在手机外框右侧一列并随滚动保持可见；
  - 按钮与百分比文字统一宽 52 px，按钮高 32 px，竖排顺序改为 `zoom-in` → `zoom-label` → `zoom-out` → `zoom-reset`；
  - `body.mobile` 下继续隐藏工具条（`padding: 0; gap: 0`），不影响手机全屏竖屏。
- `scripts/serve-web-preview.ps1`：本地预览优先目录更新为 `builds/v0.1.5-web`。
- `tests/web-toolbar-side.test.mjs`（新增 2 项）：检查工具条不再使用底部固定定位、改为右侧 sticky 一列，以及按钮/百分比同规格、顺序正确。
- `game/build/web-mobile/index.html`：重新运行后处理后生成的手机外框壳（游戏页 `play.html` 与 Cocos 游戏代码本次未改）。

## 3. 实测几何数据（无头 Chrome）

| 场景 | 游戏外框 | 工具条 | 重叠面积 | 工具条规定 |
| --- | --- | --- | ---: | --- |
| 桌面 1280×900，100% | 377×816 @ (408,42) | 70×156 @ (802,372) | 0 | 窗口内可见，页面无滚动条 |
| 桌面 1280×900，150% | 566×1224 @ (307,10) | 70×156 @ (888,372) | 0 | 窗口内可见（页面可纵向滚动） |
| 150% 向下滚动 180 px | 566×1224 @ (307,-170) | 70×156 @ (888,372) | 0 | 仍在窗口中部（y 不变） |
| 点击重置 | 377×816 @ (408,42) | 70×156 @ (802,372) | 0 | 回到 100% |
| 桌面 50% | 189×408 @ (503,246) | 70×156 @ (707,372) | 0 | 窗口内可见 |
| 窄桌面 700×900，100% | 377×816 @ (118,42) | 70×156 @ (512,372) | 0 | 窗口内可见 |
| 窄桌面 700×900，150% | 566×1224 @ (17,10) | 70×156 @ (598,372) | 0 | 窗口内可见 |
| 手机 390×844 | 390×844 @ (0,0) | 隐藏 | 0 | 全屏竖屏，工具条 `display: none` |

- 本地与线上 TRAE 站点的 `probe.json` 全部检查项为 `true`；控制台 0 error / 0 warning / 0 exception。
- 截图人工复核：100% 时手机画面居中、工具条整齐位于手机右侧中部，不压任何内容；150% 时放大的游戏四边扩展，工具条仍在右侧空白区；700 px 窄桌面 150% 时工具条仍完整可见、不遮挡游戏。

## 4. TRAE 站点部署结果

| 项目 | 值 |
| --- | --- |
| 网址 | <https://37qo0bbqp0e1jgzbvdr.traesite.cn/> |
| 站点名 | 炉火不熄电脑网页版 |
| 站点 ID | `37qo0bbqp0e1jgzbvdr` |
| 部署 ID | `dep_6b27d181e1784f9b988fc988` |
| 终态 | 已成功、已上线 |
| 访问权限 | 所有人可见（部署后已核实 online / public） |

上传大小与限额（1024 进制换算）：

| 上传类别 | 实际大小 | 限额 |
| --- | ---: | ---: |
| 服务器包（ZIP） | 10.25 KB | 250 MB |
| 静态资源 | 11.29 MB | 1 GB |

（原始字节：服务器包 10,499 B、限额 262,144,000 B；静态资源 11,836,477 B、限额 1,073,741,824 B。）

文件放置：

| 部署部分 | 包含的文件 |
| --- | --- |
| 静态资源 | `/assets/`（游戏图片、音频、字体、关卡与资源清单）、`/cocos-js/`（Cocos 引擎脚本）、`/src/`（SystemJS 与启动脚本） |
| 服务器包（ZIP） | `index.html`（手机外框 + 右侧缩放工具条 + 分享标题/og 标签）、`play.html`（游戏页）与根启动文件（`application.js`、`index.js`、`style.css` 等）及最小 Node.js 服务运行文件 |

## 5. 归档与同步

- 归档目录：`builds/v0.1.5-web/`（525 个站点文件，含 `.nojekyll`、`play.html`，11,853,984 B；另含 `manifest.json`、`SHA256SUMS.json`，共 527 文件），与 `game/build/web-mobile` 逐文件 SHA-256 一致。
- 压缩包：`builds/v0.1.5-web.zip`（9,105,149 B，SHA-256 `e3feec9943ca9e8a26dd56041d70ec212c8cffc725695abdb738d93dcbe2830e`，537 条目，根含 `index.html`/`play.html`/`.nojekyll`，完整性通过）。
- GitHub Pages 备用：`gh-pages` 分支最新提交 `e124281`（“deploy: web v0.1.5 side toolbar (no overlap with zoomed game)”）。
- 本地预览：`scripts/serve-web-preview.ps1` 优先 `builds/v0.1.5-web`（依次回退 `v0.1.4-web`、`v0.1.3-web`、`v0.1.2-web`、`v0.1.1-web`、`game/build/web-mobile`）。

## 6. 证据文件

目录：`docs/validation/evidence/2026-12-20-web-toolbar-side/`

- `probe.json`、`verify.log`：本地几何与交互验证（全部通过）。
- `01-desktop-100.png`、`02-desktop-150.png`、`03-desktop-150-scrolled.png`、`04-desktop-50.png`、`05-narrow-700-150.png`、`06-mobile-fullscreen.png`：本地各场景截图。
- `live-probe.json`、`live-verify.log`、`live/` 下截图与探针：线上 TRAE 站点同样检查全部通过。
- `archive-check.log`：归档、部署与校验和记录。

## 7. 边界与未解决项

- 本次只改网页版手机外框壳的样式与工具条布局，未改游戏逻辑与素材，**未重新打包/上传抖音小游戏**（测试通道最新仍为 0.1.7）。
- 验证在无头 Chrome 桌面视口与手机视口完成，未在真机手机浏览器实测。
- Web 版素材授权/合规与 AI 生成内容标识待确认；`fx-paddle-perfect` 未激活缺陷（R71）仍开放。
