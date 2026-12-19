---
title: 2026-12-19 上线前抖音开发者工具检查与电脑端可玩性分析
status: active
owner: AI
created: 2026-12-19
updated: 2026-12-19
source: 用户要求用 douyin-ide 插件再做一遍上线前检查（是否符合抖音小游戏技术要求）并分析电脑端打开游玩方式；抖音开发者工具实测、官方文档检索与 Web 鼠标实测
tags: [validation, pre-launch, douyin-ide, compliance, pc, web, h5]
---

# 2026-12-19 上线前检查与电脑端可玩性分析

## 1. 结论摘要

- **技术检查总体通过，未发现阻断运行的 error**：正式版 `v0.1.0`（平台测试通道版本号 0.1.6）在抖音开发者工具中重新编译成功；冷启动后依次验证首页、玩法说明、场景大厅、订单页、战斗画面、设置页，素材完整、可交互、0 error/0 exception；设置页确认无“测试：解锁全部内容”按钮；包体、AppID、分包、自动化裁剪与测试入口清理均符合门禁。
- **上线前建议优化的两项发现（非阻断，P1）**：
  1. 模拟器 console 出现 **174 条 `[FurnaceFire] asset unavailable … (Bundle v05 doesn't contain …)` warning**，随后 `P0 assets ready; failures=0`。根因是 `AssetCatalog` 对图片先以 SpriteFrame 裸路径请求失败，再回退 `path/texture` 以 Texture2D 成功；画面完整，但日志噪声大、每次失败尝试拖慢加载。
  2. **模拟器冷启动首屏约 8–11 秒**（`simulator-refresh` 后 6 秒仍是米色等待画面，约 11 秒后首页完整显示）。建议优化资源加载顺序、降低回退日志、增加加载提示，并在真机实测。
- **上线前仍需人工/平台完成的独立门禁**：抖音开放平台正式提审（本次未提审/未上线）、真机扫码复验（本次仅模拟器）、备案/资质/隐私协议、用户协议/未成年人保护、软著/版号（如需）、素材授权与 AI 生成内容标识；平台预检遗留 4 条非阻断警告（内购、添加到桌面、订阅消息、插屏/激励广告）；`fx-paddle-perfect` 未激活（R71）仍开放。
- **电脑上玩的分析结论**：
  - 当前短链在电脑浏览器**不能直接玩**（实测跳转到抖音开放平台下载/打开抖音 App 引导页）。
  - 官方路径：**Windows 抖音客户端（≥6.8.0）的 PC 小游戏**支持 Cocos 普通小游戏直接运行线上包（Mac 暂不支持）；官方文档（2025-12-04）说明仍在灰度测试、命中灰度的小游戏会自动上线到 PC 抖音，玩家可从 Windows 抖音侧导航“小游戏”或搜索入口进入；需在开放平台用“调试设备白名单 + IDE 推送预览 → PC 端预览”验证鼠标适配等。
  - 最快让电脑浏览器直接玩的路径：**用同一 Cocos 工程导出 Web 正式版并部署 HTTPS 静态网页（H5）**。已用现有 Web 构建实测：鼠标点击设置/返回成功，**鼠标拖动挡板从 x=0 到 x=-177.23（约 1.2 倍灵敏度），局面从 RoundStart 到 Playing，0 报错** → 鼠标可直接游玩。对外发布前需另出正式 Web 包（`debug=false`、无自动化接口）并确认素材授权与托管方式。

## 2. 检查环境（runtimeContext）

- 工具：`douyinide` CLI（`-c Trae`），IDE 在线且已登录；`check-ide-status` 在线。
- 项目窗口：`windowId=2`，`projectPath = D:/ccproject/douyin-minigame-competition/game/build/bytedance-mini-game`，`projectType = microgame`（`project.config.json` appid `tt92ade4100cde33e202`）。
- 构建身份：正式版 `v0.1.0` 归档（`builds/v0.1.0/`，528 文件，主包 2,246,237 B，总包 11,717,235 B，主 JS SHA-256 `3C47C3F8…3B1981`，上传版本号 0.1.6）；本项目构建目录当前与归档一致。
- 最近编译动作：`simulator-compile --window-id 2` → `ok:true, code:0`；最近刷新：`simulator-refresh --window-id 2`；最新锚点画面：场景大厅（`15-after-settings-back2.png`）。
- 模拟器：iPhone 6.6.3，393×852 CSS（截图 786×1704，scale=2）；小游戏仅 Canvas，正式包无自动化接口（`runtime-probe.json` 确认 `__furnaceFireAutomation__` 不存在），交互验证采用“截图 + CSS 坐标换算 + miniapp-tap + 操作后截图 + console 增量”，无运行时状态探针。

## 3. 发现的问题与风险（按严重度）

### 3.1 非阻断但有影响（建议上线前处理或真机确认）

| 编号 | 发现 | 依据 | 建议 |
|---|---|---|---|
| F1（P1） | 模拟器 console 有 174 条 `asset unavailable` warning（每个 v05 图片资源一条），最终 `P0 assets ready; failures=0`、0 error，画面完整 | `console-cold-start.json`；`AssetCatalog.ts` 先尝试裸路径 SpriteFrame 失败后回退 `path/texture` Texture2D | 优化 `AssetCatalog` 加载顺序（优先 `path/spriteFrame` 或直接 `path/texture` 再 `SpriteFrame`）；把预期回退日志降级为 debug 或不打印；预计可减少首屏耗时与日志噪声。改动小，但要重新回归/打包 |
| F2（P1） | 模拟器冷启动到首页约 8–11 秒（6 秒时仍米色等待画面） | `05-cold-start.png`、`06-after-more-wait.png` | 与 F1 一起优化；加启动进度/倒计时提示；真机实测首屏时长（模拟器含大量 warn 构造与调试宿主，真机可能更快，须实测） |
| F3（P2） | 仅验证了抖音开发者工具 iOS 模拟器环境；真机（Android/iOS）与 PC 抖音均未实测 | 本次检查范围 | 提审前真机扫码完整走一遍（首次引导、下单、战斗、结算、图鉴、宝箱、设置、音频、震动、锁屏/切后台），并按官方 PC 端预览验证鼠标操作 |
| F4（P2） | 模拟器触屏坐标落点比视觉按钮中心略偏上（“知道了”需点 y≈620、返回需点 y≈652；最终功能均命中） | 07–15 截图与操作记录 | 可能为我的视觉估位误差或模拟器坐标偏移；真机复核按钮热区，确保点击/拖动容错足够 |
| F5（P2） | `fx-paddle-perfect` 金色光环节点尚未激活（R71） | 既有风险登记 | 上线前决定修复或接受为已知限制 |

### 3.2 通过项

- **包体与配置**：`game.json` 含 `subPackages`（assets/v05、assets/p0）及 `subpackages` 空列表；主包 2,246,237 B（≤4 MB）、总包 11,717,235 B（≤20 MB）；`deviceOrientation: portrait`、`showStatusBar: false`、`networkTimeout` 已配置；无自动化接口/测试入口（包内 4 类字符串均 false）。
- **平台能力接入（静态核查）**：存在 `checkScene`、`navigateToScene`、`onShow`、`onHide`、`createInnerAudioContext`、`vibrateShort`、存储与分享相关平台封装；未发现用户信息、地理位置、剪贴板等敏感权限业务调用；`tt` API 调用统一在平台适配层并做可用性判断/捕获，PC 端不支持的能力（侧边栏、震动、分享等）不会阻断。
- **运行时**：编译成功；模拟器页面流程可交互（首页按钮、玩法说明页签切换与“知道了”返回、场景大厅、设置页与返回、订单页/战斗画面显示完整）；console 0 error、0 exception。
- **正式版清理**：设置页仅 声音/震动/反馈/返回 四个按钮，无测试解锁入口；正式包无自动化接口。
- **Web 可玩性实测**：桌面浏览器鼠标点击与拖动挡板有效，见 `web-mouse-probe.json`。

## 4. 电脑上打开游玩的方式分析

### 4.1 当前链接在电脑浏览器（实测）

- 访问 `https://t.zijieimg.com/i4j11Nt9/`（桌面 Chrome）：302 → `developer.toutiao.com/redirect` → 抖音开放平台引导页，提示打开/下载抖音 App（含“点击打开小程序”“抖音极速版”“Android 版抖音 App”“请安装23.8.0版本以上抖音App”）；**不会在浏览器里直接运行游戏**。小游戏运行依赖抖音宿主与 `tt` API，纯浏览器打开短链不可玩。

### 4.2 官方路径：Windows 抖音客户端的 PC 小游戏

依据：[PC 抖音小游戏接入指南（partner.open-douyin.com，页面更新时间 2025-12-04，抓取 2026-12-19）](https://partner.open-douyin.com/docs/resource/zh-CN/mini-game/develop/guide/open-ability/pc-game/game-tutorial)

- 官方说明：**抖音小游戏已支持在 PC 端游玩体验，游戏的线上包可直接运行在 PC 抖音客户端上**；支持范围：**Windows 抖音 ≥ 6.8.0**；**Mac 抖音暂不支持**；支持普通小游戏（cocos/laya/egret/原生，本作符合）。
- 进入方式：官方文档说明当前仍为**灰度测试**，命中灰度的小游戏会自动上线到 PC 抖音；命中灰度的用户在 Windows 抖音有**侧导航“小游戏”**与**搜索入口**，点击后用与移动端一致的小游戏版本启动。即普通玩家需要在 Windows 抖音内搜索/进入小游戏（不能用手机扫码链接在 PC 浏览器打开）。
- 调试/验证方式：在开放平台测试管理添加调试设备白名单，在开发者工具最新版使用“预览 → 推送预览 → 使用 PC 端预览”，会自动打开 PC 抖音并打开当前小游戏。
- PC 端能力差异（官方表格）：不支持广告、分享/转发、侧边栏跳转、震动、收藏、订阅消息（建设中）、群聊、日历、扫码、陀螺仪/罗盘、麦克风/相机/人脸/手势识别、录屏分享等；支持键盘/鼠标/滚轮事件 API（`tt.onKeyDown/Up`、`onMouseDown/Up/Move`、`onWheel`、`setCursor` 等）；支付与 Android 一致（仅钻石支付）；音频在 PC 端需注意编码（文档提示 m4a/mp3 不支持，wav 可用；本项目音频具体格式与 PC 表现需 PC 端实测）。
- 对本作的适配判断：游戏为竖屏、触摸拖动挡板为主，PC 端侧边栏/震动等失效会被现有检测/捕获安全降级；**鼠标拖动挡板是否在 PC 抖音宿主内直接生效需用 PC 端预览/白名单实测**（Cocos Web 运行时通常把鼠标映射为触摸，本次已在桌面浏览器验证鼠标拖动有效，但 PC 抖音宿主仍以实测为准）；如不生效，可监听 `tt.onMouseMove/Move` 或键盘方向键作为 PC 补充输入。
- 另一份文档[PC 端小游戏接入指南（developer.open-douyin.com，抓取 2026-12-19）](https://developer.open-douyin.com/docs/resource/zh-CN/mini-game/develop/guide/open-ability/pc-game/)说明的是 **Windows 直播伴侣主播场景**（直播伴侣 ≥8.2.0，发布发行人直播任务的小游戏必接），不是面向普通玩家的主路径；同时要求 PC 端代码在严格模式下运行。

### 4.3 独立 Web（H5）网页版：电脑浏览器直接打开玩

- 本作是 Cocos Creator 3.8.8 项目，已具备 Web 构建与近期页面实跑；GAME 现有调试 Web 构建在桌面 Chrome 的实测结果：
  - 鼠标点击“设置”可进入设置页、点击“返回”可回场景大厅（`mouseClickOpensSettings=true`、`mouseClickBackReturns=true`）；
  - 鼠标按住并拖动挡板：挡板世界坐标从 `0` 变为 `-177.23`（CSS 拖动 -80 像素，约 1.2 倍灵敏度），局面从 `RoundStart` 进入 `Playing`（`mouseDragMovesPaddle=true`），0 error/exception。
- 因此**在电脑浏览器上直接玩是可行的**，无需安装抖音/模拟器；手机浏览器同样可打开。
- 落地步骤（若决定做，我可以继续执行）：
  1. 构建对外 Web 正式版：`platform=web-mobile;debug=false`，去除/禁用自动化接口与调试入口（使用与抖音版相同的已去测试入口源码）；检查输出无敏感信息；
  2. 部署到 HTTPS 静态托管（如 GitHub Pages、Cloudflare Pages 或自有服务器/短链），生成公开可访问网址（例如 `https://<账号>.github.io/<仓库>/`）；
  3. 页面适配：竖屏画布在电脑宽屏居中显示（可加背景与提示“手机竖屏或鼠标拖动挡板”）；触控与鼠标都可用；
  4. 回归：Web 正式包再走一遍首屏、订单、战斗、结算、图鉴、宝箱、设置，并做桌面/手机浏览器兼容检查；
  5. 合规：Web 版属于独立发布渠道（非抖音小游戏包），需同步确认素材授权/AI 生成内容标识/隐私说明；与抖音赛题/平台规则不冲突，可作为更多玩家体验的额外入口。
- 其他替代方式：在安卓模拟器里安装抖音 App 打开小游戏（体验重、不推荐）；投屏/录屏演示（非交互方式）。

## 5. 建议的上线行动顺序

1. 决定是否先处理 F1/F2（优化资源加载路径与日志、首屏等待），并真机验证；若处理，重新构建正式包、回归、上传并归档。
2. 抖音开放平台后台：补齐备案/资质/隐私/未成年人保护等材料，用测试通道真机走完整流程后提交正式审核；上线后关注 PC 小游戏灰度（Windows 抖音侧导/搜索），用 PC 端预览验证鼠标与音频。
3. 如需电脑浏览器直接体验或扩大传播，按 4.3 出 Web 正式版并部署静态站点（我可以继续代做）。
4. 已知遗留：R71（fx-paddle-perfect）、素材授权与 AI 标识、`.screenshots` 既有未授权根目录与 `_temp` 临时文件清理（需用户确认）。

## 6. 证据

- 开发者工具检查与鼠标实测证据：[`docs/validation/evidence/2026-12-19-pre-launch-ide/README.md`](evidence/2026-12-19-pre-launch-ide/README.md)（含 15 张流程截图、console JSON、`web-mouse-probe.json` 与 3 张 Web 鼠标截图）。
- 官方文档：见 4.2 中链接（核验日期 2026-12-19，页面更新时间 2025-12-04）。
