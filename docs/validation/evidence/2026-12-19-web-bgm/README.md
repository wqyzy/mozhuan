# 2026-12-19 电脑网页版背景音乐修复证据

## 一、原因与改动

- 原因：网页端没有抖音 `tt` 接口，旧代码落到本地测试占位适配器，只记录播放请求、不真正发声，因此背景音乐和音效都没有；另外浏览器禁止无用户手势自动播放。
- 修复：新增 `game/assets/scripts/services/web-platform.ts`，用浏览器原生音频播放循环背景音乐（`F10`，音量 0.35）与战斗音效（音量 0.8）；被自动播放策略拦截时，在第一次点击/触摸/按键的用户手势内重建音频并重试；设置静音仍同时关闭背景音乐与音效。`game/assets/scripts/runtime/GrayboxGame.ts` 在浏览器环境选用该适配器；共享音效映射抽到 `game/assets/scripts/data/audio-cues.ts`。
- 验证记录：`docs/validation/2026-12-19-web-bgm-validation.md`。

## 二、文件清单

| 文件 | 内容 |
|---|---|
| `01-before-gesture-blocked.png` | 进入首页、未点击前截图：浏览器拦截自动播放（背景音乐元素已创建，`play()` 返回 `NotAllowedError`，处于暂停状态） |
| `02-after-gesture-bgm-playing.png` | 在游戏画面内点击一次后截图：手势内重建的背景音乐元素播放成功并持续计时 |
| `probe.json` | 无头 Chrome 探针原始数据（`pass=true`）：加载 5124 ms；点击前 BGM 元素 `rejected=1, paused=true, currentTime=0`；点击后新元素 `resolved=1, paused=false, loop=true, volume=0.35, currentTime=1.62`；1.2 秒后 `currentTime=3.12`；控制台 error/warning/exception 均为 0 |
| `verify.log` | 探针运行日志 |
| `archive-check.log` | 归档核对：`builds/v0.1.3-web` 527 文件（525 站点文件 + manifest + SHA256SUMS），zip 9,104,016 B、SHA-256 `c1ac29e4…696418b`、537 条目，根含 `index.html`/`play.html`/`.nojekyll`，完整性通过；TRAE 部署大小 9,849 B / 11,833,528 B；gh-pages `c10903e` |

## 三、验证条件

- 浏览器：本机 Chrome 无头模式，启动参数 `--autoplay-policy=document-user-activation-required`（模拟真实浏览器的自动播放限制），通过调试协议真实派发鼠标按下/抬起点击游戏画面。
- 音频元素通过页面脚本注入包装记录（不修改游戏源码），观察 `src`、`loop`、`volume`、`paused`、`currentTime`、`play()` 成功/被拒次数。

## 四、边界

- 未在真机手机浏览器上实测；未对公网做速度测试。
- 未重新打包/上传抖音小游戏；抖音测试通道最新仍为 0.1.7。
- Web 版素材授权/合规与 AI 生成内容标识待确认；R71 仍开放。
