---
title: 抖音小游戏技术门槛与三项目适配差距
status: accepted
owner: AI
created: 2026-11-29
updated: 2026-11-29
source: 项目内部 AI 综合（前序深度研究报告与官方平台文档）
tags: [research, platform, douyin, minigame]
---

> 作者说明：本文由 AI 助手基于前序深度研究报告与官方平台文档综合整理，属于项目内部衍生，证据等级 C；原始报告见 source-manifest.md。

# 抖音小游戏技术门槛与三项目适配差距

## 平台基线

- 需要 game.js、game.json、project.config.json。
- 运行于无 BOM/DOM 的 JavaScript VM，主要使用 tt API 与 GameGlobal。
- 未分包总代码包不超过 20MB；分包后整体不超过 20MB、主包不超过 4MB、单分包不超过 20MB；开通虚拟支付后上限有调整。
- 需要处理触摸、安全区、前后台生命周期、音频、网络白名单和真机性能。
- 上架前涉及主体资质、ICP 核准/备案、内容审核、版权、隐私、未成年人保护、广告与支付规则。
- 自审要求持续运行 10 分钟以上无问题，前后台切换不得黑屏、白屏或闪退。

## 三项目匹配情况

| 项目 | 默认产物 | 适配判断 |
|---|---|---|
| last30days-skill | 研究简报、JSON、本地研究库 | 不进入游戏生产链 |
| leigest519/OpenGame | Phaser/TypeScript/Vite 浏览器工程 | 需重写 DOM/tt、输入、资源路径、UI、生命周期、音频和包体 |
| nexu-io/opengame | HTML5/JS 模板与元数据 | 可导出供人工包装；抖音仍是三步人工 SOP，未自动化 |

## 主要断点

1. leigest519：index.html、Phaser DOMElement、document 事件、Tailwind UI、/assets 绝对路径与固定逻辑分辨率都需要适配。
2. nexu-io：模板 game.json 不是抖音启动配置；抖音互动空间 ZIP 不等于小游戏包；发布状态机不等于真实上传回执。
3. 两者都缺抖音真机、包体、性能、审核和成功案例证据。

## 发布自动化边界

- nexu-io 抖音路径明确标注 not automated yet。
- 微信路径更完整，但包体与 smokeTest 只在状态报告中，不是上传接口强制门槛。
- 官方 tt-minigame-ide-cli 已存在，但 nexu-io 尚未接入，且上传不等于移植、提审或发布。

## 证据边界

- 未安装抖音 DevTools、未生成或上传项目、未提审。
- 实际包体、真机帧率、10 分钟稳定性、安全区、广告/支付/实名接口联调和审核结果仍未知。
- 完整证据见 competitor/2026-11-29-three-opensource-projects-full-report.md。
