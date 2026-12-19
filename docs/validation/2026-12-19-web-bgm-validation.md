---
title: 2026-12-19 电脑网页版背景音乐与音效修复验证（含 TRAE 站点重新部署）
status: active
owner: AI
created: 2026-12-19
updated: 2026-12-19
source: 用户反馈“网页链接进游戏以后没有背景音乐”；本地浏览器实测（含浏览器自动播放限制）与 TRAE 部署 CLI 结果
tags: [validation, deployment, traesite, web, audio, bgm, release]
---

# 2026-12-19 电脑网页版背景音乐与音效修复验证

## 1. 结论

- **原因（事实）**：旧 Web 版进入游戏时，浏览器里没有抖音的 `tt` 接口，代码走了测试用的本地占位适配器；这个适配器只记录“该播放什么”，**不会真的发出声音**，所以网页版既没有背景音乐也没有战斗音效。另外浏览器默认禁止“用户还没点过页面就自动出声”，即便接了真实音频，也要在第一次点击/触摸后才能开始播放。
- **已修复**：新增浏览器音频适配器，使用浏览器原生音频播放循环背景音乐（`F10`，音量 0.35）并按与抖音端一致的映射播放战斗音效（音量 0.8）；第一次点击/触摸/按键时自动在用户手势内重新尝试播放背景音乐，之后持续循环；设置里关闭声音仍然会同时静音背景音乐和音效。
- **本地实测（无头 Chrome，强制“必须用户手势才能出声”策略）**：
  - 进入首页后、未点击前：背景音乐播放被浏览器拦截（`NotAllowedError`），符合浏览器规则；
  - 在游戏画面内点击一次后：新的背景音乐元素播放成功（同一首 `F10` 音频、循环、音量 0.35、未暂停），播放进度从 1.62 秒推进到 3.12 秒，确认真的在播；
  - 全程控制台 0 报错、0 警告、0 异常。
- 已重新部署到 TRAE 站点 **<https://37qo0bbqp0e1jgzbvdr.traesite.cn/>**（站点名“炉火不熄电脑网页版”，站点 ID `37qo0bbqp0e1jgzbvdr`，部署 ID `dep_6b263ec5117041e54cb7b1ea`，终态**已成功、已上线**，访问权限**所有人可见**）。
- GitHub Pages 备用入口已同步更新为同一版本（`gh-pages` 分支 `c10903e`）；本地预览脚本 `scripts/启动电脑网页预览.cmd` 优先使用新版归档 `builds/v0.1.3-web`。

## 2. 改动文件

- `game/assets/scripts/services/web-platform.ts`（新增）：浏览器适配器。保留本地适配器的存储/震动/生命周期行为，替换音频端口：
  - 背景音乐：`HTMLAudioElement` 播放 `F10`（`assets/v05/native/b4/b4383a17-a132-41fe-89ab-8359311f3835.mp3`），`loop=true`、音量 0.35；首次播放被浏览器拦截时，在 `pointerdown`/`touchstart`/`keydown`/`click` 的捕获阶段于用户手势内重建音频元素并重试；关闭声音时暂停并归零，重新打开时恢复。
  - 音效：按共享映射创建短音频元素播放（音量 0.8、40 毫秒节流），静音时停止正在播放的音效且不再创建新音频。
- `game/assets/scripts/data/audio-cues.ts`（新增）：抽出背景音乐编号 `F10` 与 18 条战斗音效映射，抖音适配器与浏览器适配器共用，避免两端映射不一致。
- `game/assets/scripts/services/douyin-platform.ts`：改为从共享文件导入 `BGM_ASSET_ID`、`SFX_ASSET_IDS`，抖音端行为不变。
- `game/assets/scripts/runtime/GrayboxGame.ts`：平台选择改为“有 `tt` 用抖音适配器；有 `window` + `document` 用浏览器适配器；其余（测试环境）用本地占位适配器”。
- `scripts/serve-web-preview.ps1`：本地预览优先目录更新为 `builds/v0.1.3-web`。
- `tests/web-audio.test.mjs`（新增，3 项）：覆盖背景音乐被拦截后在手势内重试、音效映射与节流、静音停止，以及网页端选用浏览器适配器的源码门禁。

## 3. 验证结果

| 检查 | 结果 |
| --- | --- |
| 全量自动测试 | **409/409** 通过（含新增 3 项） |
| 类型检查 | `tsc --noEmit` 退出码 0 |
| 架构门禁 | 通过（core 9 / services 4 / data 15，0 错误） |
| Cocos 兼容 / UI 规格 | 通过 / 通过（23 个规范色，无表外颜色） |
| Web 正式构建 | Cocos Creator 3.8.8 `platform=web-mobile;debug=false`，19 秒，524 文件、11,849,569 B；裁剪自动化/测试入口后包内标记均为 0；后处理生成手机外框壳 + `play.html` |
| 浏览器音频实测 | 见上文结论；证据 `docs/validation/evidence/2026-12-19-web-bgm/`（`probe.json`、`verify.log`、2 张截图） |
| 归档核对 | `builds/v0.1.3-web/` 共 527 文件（525 站点文件 + manifest + 校验），与构建源 524 文件逐文件 SHA-256 一致；zip 9,104,016 B、SHA-256 `c1ac29e4…696418b`、537 条目，根含 `index.html`/`play.html`/`.nojekyll`，完整性检查通过 |

## 4. TRAE 站点部署结果

| 项目 | 值 |
| --- | --- |
| 网址 | <https://37qo0bbqp0e1jgzbvdr.traesite.cn/> |
| 站点名 | 炉火不熄电脑网页版 |
| 站点 ID | `37qo0bbqp0e1jgzbvdr` |
| 部署 ID | `dep_6b263ec5117041e54cb7b1ea` |
| 终态 | 已成功、已上线 |
| 访问权限 | 所有人可见（部署后已核实 online / public） |

上传大小与限额（1024 进制换算）：

| 上传类别 | 实际大小 | 限额 |
| --- | ---: | ---: |
| 服务器包（ZIP） | 9.62 KB | 250 MB |
| 静态资源 | 11.29 MB | 1 GB |

（原始字节：服务器包 9,849 B、限额 262,144,000 B；静态资源 11,833,528 B、限额 1,073,741,824 B。）

文件放置：

| 部署部分 | 包含的文件 |
| --- | --- |
| 静态资源 | `/assets/`（游戏图片、音频、字体、关卡与资源清单，含背景音乐与音效 mp3）、`/cocos-js/`（Cocos 引擎脚本）、`/src/`（SystemJS 与启动脚本） |
| 服务器包（ZIP） | 手机外框入口 `index.html`、游戏页 `play.html` 与根启动文件（`application.js`、`index.js`、`style.css` 等）及最小 Node.js 服务运行文件 |

## 5. 归档与同步

- 归档目录：`builds/v0.1.3-web/`（525 个站点文件，含 `.nojekyll`、`play.html`，11,849,569 B；另含 `manifest.json`、`SHA256SUMS.json`，共 527 文件），与 `game/build/web-mobile` 逐文件 SHA-256 一致。
- 压缩包：`builds/v0.1.3-web.zip`（9,104,016 B，SHA-256 `c1ac29e42a0e540d2d03a959ef3f26651d1258673def20e8ddd41810b696418b`，537 条目）。
- GitHub Pages 备用：`gh-pages` 分支最新提交 `c10903e`（“deploy: web v0.1.3 web audio (BGM/SFX) with autoplay unlock”）。
- 本地预览：`scripts/serve-web-preview.ps1` 优先 `builds/v0.1.3-web`（依次回退 `v0.1.2-web`、`v0.1.1-web`、`game/build/web-mobile`）。

## 6. 边界与未解决项

- 受浏览器规则限制，页面在用户第一次点击/触摸/按键之前不能自动出声；点击进入游戏后会立即开始播放背景音乐，这不是故障。
- 本次只改 Web 端平台选择与浏览器音频实现，**未重新打包/上传抖音小游戏**（抖音测试通道最新仍为 0.1.7；共享映射抽取不改变抖音端行为）。
- 浏览器实测为桌面无头 Chrome 自动化环境；未在真机手机浏览器（iOS Safari / 安卓浏览器）上实测，也未做公网测速。
- 首次打开仍需下载约 11.8 MB 资源；Web 版素材授权/合规与 AI 生成内容标识待确认；`fx-paddle-perfect` 未激活缺陷（R71）仍开放。
