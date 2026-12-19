---
title: 2026-12-19 Web 正式版部署到 TRAE 站点（traesite.cn）验证
status: active
owner: AI
created: 2026-12-19
updated: 2026-12-19
source: 用户反馈 GitHub Pages 加载很久并指定使用 TRAE 站点（traesite.cn）部署电脑网页版；TRAE 部署 CLI 执行结果
tags: [validation, deployment, traesite, web, release]
---

# 2026-12-19 Web 正式版部署到 TRAE 站点（traesite.cn）

## 1. 结论

- 已使用 TRAE 内置站点部署能力，将电脑网页版（Web 正式版 `game/build/web-mobile`，523 文件、原 11,841,392 B，已裁测试入口/自动化、含加载优化与加载提示）部署到 TRAE 站点，替代加载缓慢的 GitHub Pages 作为**国内可访问的主预览入口**：
  - **网址：<https://37qo0bbqp0e1jgzbvdr.traesite.cn/>**
  - 站点名：**炉火不熄电脑网页版**；站点 ID：`37qo0bbqp0e1jgzbvdr`
  - 部署 ID：`dep_6b26360bba015b9dc9b2922d`；终态：**已成功、已上线**（耗时 31 秒）
  - 访问权限：**所有人可见**（部署后已核实 online / public）
- 原 GitHub Pages（<https://wqyzy.github.io/mozhuan/>）保留为备用海外入口；本地一键预览脚本 `scripts/启动电脑网页预览.cmd`（`http://127.0.0.1:8787/`）继续可用。

## 2. 上传大小与限额（1024 进制换算）

| 上传类别 | 实际大小 | 限额 |
| --- | ---: | ---: |
| 服务器包（ZIP） | 7.38 KB | 250 MB |
| 静态资源 | 11.28 MB | 1 GB |

（原始字节：服务器包 7,552 B、限额 262,144,000 B；静态资源 11,830,604 B、限额 1,073,741,824 B。）

## 3. 文件放置

| 部署部分 | 包含的文件 |
| --- | --- |
| 静态资源 | `/assets/`（游戏图片、音频、字体、关卡与资源清单）、`/cocos-js/`（Cocos 引擎脚本）、`/src/`（SystemJS 与启动脚本） |
| 服务器包（ZIP） | 页面入口 `index.html` 与根启动文件（`application.js`、`index.js`、`style.css`、`html/` 等）及最小 Node.js 静态服务运行文件（`server.mjs`、`package.json`、`build.sh`、`run.sh` 等） |

## 4. 说明与后续

- 本次按部署工具流程执行，未额外在自动化环境中做公网测速；平台状态为部署成功并已上线，请直接打开新网址体验。
- 首次打开仍需下载约 11.8 MB 游戏资源（523 个文件）；页面加载提示会一直显示到游戏输出 `P0 assets ready` 再淡出，网络较慢时 60 秒后会提示耐心等待或刷新，不会黑屏。
- 如果在新网址上仍觉得首次加载偏慢，下一步可做首屏资源懒加载/合并请求继续提速；Web 版素材授权/合规与 AI 生成内容标识仍需确认。
- 相关：GitHub Pages 部署记录见 `docs/validation/2026-12-19-web-loading-pages-validation.md`；本地预览脚本 `scripts/serve-web-preview.ps1` 与 `scripts/启动电脑网页预览.cmd`。
