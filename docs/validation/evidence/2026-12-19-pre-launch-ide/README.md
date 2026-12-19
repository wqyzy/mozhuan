# 2026-12-19 上线前抖音开发者工具检查与电脑端可玩性实测证据

工具：抖音开发者工具 `douyinide` CLI（`-c Trae`），窗口 `windowId=2`，项目 `D:/ccproject/douyin-minigame-competition/game/build/bytedance-mini-game`（正式版 v0.1.0 / 平台测试通道版本号 0.1.6，2026-12-19 14:39 构建）。
模拟器：iPhone 6.6.3 模拟视口 393×852 CSS（截图 786×1704，scale=2），小游戏模拟器仅 Canvas，无页面元素 backendId；正式包已裁掉自动化接口，因此交互验证采用“截图 + 坐标换算 + 点击 + 操作后截图 + console 增量”的证据链，缺少运行时状态探针（`runtime-probe.json` 证实 `__furnaceFireAutomation__` 不存在，`tt` 存在）。

## 一、操作与页面证据

| 文件 | 内容 |
|---|---|
| `compile.json` | `simulator-compile` 重新编译正式包，`{"ok":true,"result":{"code":0}}` |
| `01-home-after-compile.png` | 编译后 4 秒截图：Cocos 启动页（引擎启动中） |
| `02-home-loaded.png` | 加载后回到模拟器上次停留的「灯市街·订单」页面，背景/图标/宝箱等素材完整（文件名与内容不一致，以此说明为准） |
| `03-after-back.png` | 点击返回后画面进入进行中的战斗（清砖 247/260、余时 03:36、连击 10×3 档、绿色宽板计时弧），战斗 HUD、砖阵、核心、挡板、提示文字均正常显示 |
| `04-paused.png` | 战斗持续进行（03:08、208/260、连击 49×5 上限、紫色护盾弧、护盾充能菱形），未成功暂停（点击未命中暂停按钮） |
| `05-cold-start.png` | `simulator-refresh` 冷刷新后 6 秒：纯米色等待画面（资源尚在加载） |
| `06-after-more-wait.png` | 冷刷新后约 11 秒：首页完整显示（标题“炉火不熄 超级打砖块”、剧情框、开始营业、玩法说明），素材完整 |
| `07-scenehub.png` | 点击首页按钮却进入「玩法说明」页（坐标落点偏下；页面标题、四页签、说明文本、知道了按钮显示正常） |
| `08-after-guide-close.png` | 点击“知道了”(196,643) 未响应，仍在玩法说明 |
| `09-after-tab.png` | 点击“砖块与落物”页签成功切换高亮与正文，证明触摸点击坐标有效 |
| `10-after-close2.png` | 点击“知道了”(160,646) 仍未响应，仍在玩法说明 |
| `11-after-close3.png` | 点击“知道了”(196,620) 成功返回首页（按钮实际命中点略偏上；功能正常） |
| `12-after-start-business.png` | 点击“开始营业”(196,568) 进入场景大厅：标题、炉钱/碎片条、灯市街场景卡、查看场景订单、底部 炉具/宝箱/图鉴/设置 四个按钮显示正常 |
| `13-settings.png` | 点击“设置”(307,713) 进入设置页：只有 声音：开 / 震动：开 / 反馈：舒适 / 返回 四个按钮，**无“测试：解锁全部内容”按钮**（正式版关键验证通过） |
| `14-after-settings-back.png` | 点击返回 (196,626) 未命中，仍在设置页 |
| `15-after-settings-back2.png` | 点击返回 (196,652) 成功回到场景大厅，触摸交互正常 |
| `15-tap-back-settings2.json` 等 `*-tap-*.json` / `*-shot.json` | 每次 `miniapp-tap` 与 `miniapp-image-screenshot` 的原始命令返回 |
| `console-baseline.json` | 编译后 console 基线（6 条引擎日志） |
| `console-cold-start.json` 等 `console-after-*.json` | 冷启动及后续各操作后的 console：**0 条 error、0 条 exception**；174 条 `[FurnaceFire] asset unavailable` warning（详见验证记录第 3 节）、最后 `[FurnaceFire] P0 assets ready; failures=0` |
| `runtime-probe.json` | 运行时全局探测：`automation` 不存在（正式包已裁自动化接口）、`tt` 存在 |

## 二、电脑浏览器鼠标可玩性实测

对象：`game/build/web-mobile`（2026-12-19 14:38 构建，已移除测试入口，与正式版同内容；调试构建含自动化接口用于铺路）。无头 Chrome 视口 390×844@2x。

| 文件 | 内容 |
|---|---|
| `web-mouse-test.log` / `web-mouse-probe.json` | `mouseClickOpensSettings=true`、`mouseClickBackReturns=true`、挡板 `paddleX: 0 → -177.230769…`（拖拽 -80 CSS 像素，约 1.2 倍灵敏度）、局面 `RoundStart → Playing`、`mouseDragMovesPaddle=true`、`pass=true`、0 error/exception |
| `web-mouse-01-settings-click.png` | 鼠标点击设置按钮后进入设置页的截图 |
| `web-mouse-02-battle-before.png` | 战斗开始、鼠标拖动前的挡板位置（居中） |
| `web-mouse-03-battle-after-drag.png` | 鼠标向左拖动 80 CSS 像素后的挡板位置（明显左移） |

## 三、电脑浏览器打开当前抖音短链的实测

- 用桌面 Chrome 打开 `https://t.zijieimg.com/i4j11Nt9/`：302 跳转 `developer.toutiao.com/redirect`，最终为抖音开放平台引导页（页面文字含“点击打开小程序”“抖音极速版”“Android 版抖音 App”“请安装23.8.0版本以上抖音App”），**无法在桌面浏览器内直接运行小游戏**；原始页面与含 `dev_token` 的跳转地址未留存入库。
