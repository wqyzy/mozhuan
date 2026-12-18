# 2026-12-17 第四轮修改实跑证据

- 取证时间：2026-12-17
- 构建：`game/build/web-mobile`（Web 调试包）与 `game/build/bytedance-mini-game`（抖音 Release 本地包）
- 视口：390×844 CSS @2x，截图 780×1688 PNG
- 取证脚本：`scripts/capture-round4-fixes.mjs`
- 原始记录：`runtime-evidence.json`（console error 0，exception 0）
- 环境：Windows + 无头 Chrome CDP，本地静态服务 `http://127.0.0.1:8798/index.html`

## 截图

| 文件 | 检查内容 |
| --- | --- |
| `01-ancient-temple-card.png` | 古寺场景卡上移后的取景；屋檐顶部像素行约 500，画框顶部约 420，位于画框上方约 15% 处 |
| `02-choice-four-cards.png` | 上元灯器改炉四选一：四张卡标题均 24px、说明均 17px、图标均 48×48 |
| `03-chest-reward-popup-new.png` | 开宝箱中央弹窗（新道具）：标题、图标、名称、品质、说明、按钮完整居中 |
| `04-chest-reward-popup-duplicate.png` | 开宝箱中央弹窗（重复道具）：显示“重复道具 · 转化为碎片 +12” |
| `05-codex-locked-sets.png` | 图鉴套装奖励未解锁：三行均为灰色锁定票券与灰色文字 |
| `06-inventory-paddle-icons.png` | 宝箱装备页 5 个挡板皮肤图标（由 A02/A03 战斗挡板帧重新生成） |
| `07-battle-default-ball.png` | 初始无皮肤球：无拖尾、无光环、无星光 |
| `08-battle-hot-undying-skin.png` | 白热超载下不熄余火球仍保留 24×24 皮肤精灵，并叠白热金环 |
| `09-battle-paddle-paddle-old-wood.png` | 普通挡板皮肤旧木：无光效、仅朴素速度线 |
| `09-battle-paddle-paddle-hear-fire.png` | 稀有听火挡板：A03 第 4 帧（index 3）+ 声波弧线与青色火星 |
| `09-battle-paddle-paddle-iron.png` | 史诗玄铁挡板：A03 第 5 帧（index 4）+ 橙色弧线/星火 |
| `09-battle-paddle-paddle-heart.png` | 神话炉心挡板：A03 第 3 帧（index 2）+ 双弧光、金色火舌 |
| `10-battle-time-drop.png` | 吃到加时掉落后的战斗画面 |

## 关键运行记录

- 改炉四选一：4 张卡标题均 `fontSize=24`、说明均 `fontSize=17`、图标均 `asset:v05.card.*` 48×48。
- 宝箱奖励弹窗：`ChestRewardOverlay` 存在，文本为“宝箱开启 / 余火纹挡板 / 精良 / 余火纹路与轻微火星，不改变碰撞。/ 获得新道具 / 收下”，点“收下”后弹窗移除。
- 重复道具弹窗：状态行“重复道具 · 转化为碎片 +12”。
- 套装锁定：3 行背景 `ticket.locked`、`disabled=true`、文字颜色 `[94,90,88]`、带“未解锁 · 奖励：…”；点击后页签仍为 `sets`、`selectedSkin` 仍为 `default`；`selectSkin("ember-pattern")` 返回 `false`。
- 宝箱装备图标：5 个挡板图标资源分别为 `v05.paddle.wooden-tongs`、`v05.paddle.skin.ember-rune`、`v05.paddle.fire-listener`、`v05.paddle.ember-rune`、`v05.paddle.skin.undying-heart`，节点尺寸均 46×46。
- 球皮拖尾（关闭减弱特效）：无皮肤 0；青石 3、暖铜 6、鎏金 9、星火 11、回响 11、不熄 13（继续移动可达上限 16）。
- 白热不熄球：`hot=true` 时 `ballSprites` 仍有 24×24 皮肤精灵，拖尾 16 段。
- 挡板皮肤等级：默认 0、旧木 1、余火纹 2、听火 3、玄铁 4、炉心 5；对应 A03 帧 index 依次为 0 / 3 / 4 / 2，旧木为 A02 index 0；所有档位基准 `paddleWidth=140`、精灵 `179.2×89.6`。
- 加时掉落：`timeLimitMs` 245000→255000，`timeRemainingMs` 245000→255000，均 +10000ms。
