---
title: 战斗关卡、胜利规则与 HUD 重做运行证据
status: active
owner: AI
created: 2026-12-15
updated: 2026-12-15
source: 本机 Web 调试构建、Chrome 158 无头实跑与自动探针
tags: [validation, evidence, combat, hud, screenshots]
---

# 战斗关卡、胜利规则与 HUD 重做运行证据

## 运行环境

- 工程：`D:/ccproject/douyin-minigame-competition-mvp/game`；Cocos Creator 3.8.8，`platform=web-mobile;debug=true`。
- 构建：`build Task (web-mobile) Finished in (19 s)`，进程退出码 36（项目既有构建参数/收尾提示，以 Finished 与产物更新为准）；`index.html` 更新于 2026-12-15 09:20:15（本机时间）。
- 主脚本指纹：`game/build/web-mobile/assets/main/index.js` SHA-256 `2C07C5D93B96D92F3EB7971BA10ED12931D07983AB79005DB8E4E133ACABEFF8`。
- 浏览器：Chrome 158.0.8127.108 headless，CDP 9333；静态服务 `127.0.0.1:8766`；视口 390×844 CSS 像素、DPR 2。
- 为让截图确定可复现，取证时暂停了实时循环，由自动化探针推进模拟并刷新画面；游戏真实 tick 与暂停行为由自动测试另行覆盖。

## 截图清单（已逐张查看）

| 截图 | 验证点 | 实际观察 |
|---|---|---|
| [p10-level01-double-lantern.png](pages/p10-level01-double-lantern.png) | 第 1 关 / 首套母题 / 默认 HUD | 顶部状态条 712×96，底边 y=502，砖阵顶边 y=431；余时 02:59，余命 ● ● ●，清砖 259/260，击核 0/10；首关“双灯照壁”两侧成柱、上中留空。 |
| [p10-level06-hourglass.png](pages/p10-level06-hourglass.png) | 第 6 关 / 沙漏阵 / 中段 HUD | 沙漏两侧高、中腹收束；余时 03:08，清砖 279/280，击核 0/12；状态条不压砖。 |
| [p10-level10-boss-twin-towers.png](pages/p10-level10-boss-twin-towers.png) | 第 10 关 Boss / 双塔阵 / 护盾计数 | 12 块蓝色护盾条与核心清楚可见；清砖目标含护盾共 309，击核 0/14；余时 03:16。 |
| [p10-level17-gatehouse.png](pages/p10-level17-gatehouse.png) | 第 17 关 / 城门阵 | 中央斜向通道与外围墙体形成“城门”轮廓；余时 03:30，清砖 324/326，击核 0/17；无文字遮挡。 |
| [p10-level25-final-furnace.png](pages/p10-level25-final-furnace.png) | 第 25 关 / 终局炉阵 / 最高压力 | 密集环带与核心区留空，仍可与前 24 关区分；余时 03:38，清砖 359/360，击核 0/21；提示在砖阵下方。 |
| [p10-urgent-low-lives.png](pages/p10-urgent-low-lives.png) | 危急状态：余时 23 秒 + 最后 1 条命 | 01:00 以下按硬限时倒计时；标题与 00:23 均转朱砂红 `#c46b4e`，余命 `● ○ ○` 与“余命”标题同步转红；其余 HUD 文案保持纸白可读。 |
| [p07-order-rules.png](pages/p07-order-rules.png) | 普通订单规则说明更新 | 目标行显示“清空全部砖块，或击核 10 次”；规则卡三行完整可读，无裁切、无贴边；“应下这单”唯一主按钮保留。 |
| [p07-boss-rules.png](pages/p07-boss-rules.png) | Boss 订单规则说明更新 | 目标行显示“破尽 12 护盾，清空砖块或击核 14 次”；规则卡三行完整，保留“应下这单”主按钮与返回热区。 |
| [p16-win-by-core.png](pages/p16-win-by-core.png) | 击核路线获胜结算 | 自动对局在第 123.5 秒以 10/10 次击核过关，此时仍有 20 块砖；结算页为胜利“器物出炉”，不是失败页。 |

## 自动探针结果

- 五张常规战斗截图的 HUD 探针：`strip.bottom = 502`、`strip.height = 96`、`brickTop = 431`、`stripGap = 71`；`hint.y = -172`（在砖阵下方且低于 431 顶部，挡板位于约 -455）。
- HUD 文本均为 7 项：余时标题、`mm:ss`、余命标题、三点余命、任一达成即胜标题、清砖进度、击核进度。普通倒计时标题/数值为 v3 `emberLight`，危急时为 `cinnabar`，达标进度为 `jadeLight`；字号 16/24/40，均来自 UI 规格锁定表。
- Boss 关探针：护盾 12，`bricksTotal = bricksRemaining = 309`（297 块普通目标 + 12 护盾）。
- 结算探针：`screen = Settlement`、`result = clear`、`coreHits = 10`、`bricksRemaining = 20`、`timeRemainingMs = 56500`。
- 控制台错误 0，未捕获异常 0。完整数据见 [evidence.json](evidence.json)。

## 复现步骤

1. 在 `game` 目录以 Cocos Creator 3.8.8 构建 `platform=web-mobile;debug=true`（需清除 `ELECTRON_RUN_AS_NODE`，并用会等待子进程的启动方式）。
2. 把 `game/build/web-mobile` 作为静态站点（例如 `python -m http.server 8766 --bind 127.0.0.1 --directory game/build/web-mobile`）。
3. 用 `chrome.exe --headless=new --remote-debugging-port=9333 --user-data-dir=_temp/chrome-combat-rework http://127.0.0.1:8766/index.html` 启动无头浏览器。
4. 运行 `node --import ./tests/register-ts-loader.mjs scripts/capture-combat-rework.mjs`。脚本会依次重载页面、锁定测试存档、启动指定关卡、检查 HUD 文案与间距、截图并写入 `evidence.json`。

## 边界

- 为访问后期关卡，脚本在测试存档里把场景全部解锁、订单全部标为已完成；因此结算截图中的“场景委托全部完成！”是测试存档状态，不是正常逐关流程结果。
- 清砖获胜路线由 `tests/combat-rework.test.mjs` 与现有胜利测试中的“全部可破坏砖块摧毁且核心未触碰”用例验证；截图重点展示击核获胜与 HUD。
- 本轮只验证 Web 调试构建与 390×844 视口，未构建抖音原生 Release 包、未生成真机二维码、未做真机视觉复验。

## 证据文件

- [evidence.json](evidence.json)：9 张截图对应的页面状态、HUD 标签、颜色、间距与异常计数。
- [capture.log](logs/capture.log)：运行截图控制台输出。
- [web-build.stdout.log](logs/web-build.stdout.log) / [web-build.stderr.log](logs/web-build.stderr.log)：Web 构建日志。
