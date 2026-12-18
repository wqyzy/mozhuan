# 2026-12-18 第二十六轮实跑证据（新皮肤包：余火球 / 挡板 / 砖块 / 核心）

- 取证脚本：`scripts/capture-round26-skin-pack.mjs`
- 原始记录：`probe.json`（console error 0、exception 0）；素材处理报告：`asset-report.json`
- 来源素材：用户提供的 4 个透明 WebP（`余火球.webp`、`档板.webp`、`砖块.webp`、`核心.webp`），带真实 Alpha 通道，处理时无需抠白底
- 环境：Web 调试包 `game/build/web-mobile`，390×844 @2x，无头 Chrome CDP

## 截图

| 文件 | 内容 |
| --- | --- |
| `01-battle-default-new-bricks-core.png` | 默认挡板/球 + 新砖墙（橙/红/灰/青四类）+ 新熔岩火球核心（中央灯钩器物图标 + 外圈淡光晕） |
| `02-battle-mythic-ball-paddle.png` | 神话混沌太极球 + 太极乾坤挡板 + 新砖块与核心 |
| `03-core-cracked-1.png` | 核心受击 1 次（10/11）：新火球上出现熔岩裂纹覆盖层 |
| `04-core-cracked-half.png` | 核心半血（6/11）：裂纹增多，器物图标保留 |
| `05-core-shattered.png` | 核心击破：贴图与器物图标隐藏，原位播放碎裂演出 |
| `06-battle-set-skin-bamboo.png` | 选择套装皮肤「竹韵凡尘」且未装备宝箱球：挡板变为绿色竹节挡板，球同步变为竹韵凡尘球 |
| `07-scene-inventory.png` | 宝箱与装备页：新图标与新名称（粗朴青石球/铜鎏暖玉球/朱砂祥云球/玄铁星火球/麒麟瑞炎球/沧海流云球/混沌太极球；粗木简石/青铜兽纹/瑞云朱漆/玄铁天雷/沧海流云/麒麟瑞炎/太极乾坤挡板） |

## 关键记录

- `defaultBattle`：`paddleLook=default, skinId=default, coreHp=11/11, bricksRemaining=260`。
- `mythicBattle`：`ballItemId=ball-undying, paddleItemId=paddle-heart, paddleLook=paddle-heart`。
- `coreCracked1`：`coreHp=10/11, coreHits=1`；`coreCrackedHalf`：`coreHp=6/11, coreHits=5`。
- `coreShattered`：`coreHp=0, coreHits=11, state=Playing`（砖未清完继续游戏）。
- `setSkinBattle`：`paddleLook=ember-pattern, skinId=ember-pattern, ballItemId=null`（球自动使用套装球皮）。
- 首轮截图发现 A03 精灵表拼装按连续内存拷贝导致贴图错位，已改为逐行写入并重建复跑，挡板贴图显示正常。

## 砖块配色修订（同日）

- `01`、`06` 等截图已用新砖块重拍：普通金黄、火眼正红、重型深灰、回弹亮青绿，四类一眼可分；贴图 132×88 与 33×22 同比例不再变形。
- 新砖块源文件：`_temp/round26/砖块改.webp`；处理脚本：`_temp/round26/build-bricks-v2.mjs`。
