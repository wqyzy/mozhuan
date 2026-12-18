# 2026-12-18 第二十七轮实跑证据（旧皮肤保留 + 追加 10 套新皮肤 + 新球光晕拖尾 + 去除挡板线圈）

- 取证脚本：`scripts/capture-round27-new-skin-sets.mjs`
- 原始记录：`probe.json`（console error 0、exception 0）
- 环境：Web 调试包 `game/build/web-mobile`，390×844 @2x，无头 Chrome CDP

## 截图

| 文件 | 内容 |
| --- | --- |
| `01-old-skins-preserved.png` | 旧皮肤保留：旧「炉心挡板」熔岩火焰外观 + 旧「不熄余火球」 |
| `02-new-mythic-taiji.png` | 新皮肤：混沌太极球 + 太极乾坤挡板 |
| `03-new-set-dragon.png` | 新皮肤：苍龙乾坤球 + 苍龙乾坤挡板（金色光晕与金色飘带、云卷、菱形星屑） |
| `04-new-epic-thunder.png` | 新皮肤：玄铁星火球 + 玄铁天雷挡板（紫色光晕与紫电折线、玄铁碎屑） |
| `05-new-set-sea.png` | 新皮肤：沧海流云球 + 沧海流云挡板（青色光晕、蓝色水波飘带与水滴） |
| `06-new-set-bamboo.png` | 新皮肤：竹韵凡尘球 + 竹韵凡尘挡板（绿色光晕、竹叶飘带） |
| `07-inventory-top-old-skins.png` | 宝箱装备页：原有球/挡板皮肤仍在列表最前 |
| `08-inventory-bottom-new-skins.png` | 宝箱装备页向下滚动：10 套新皮肤（粗朴青石/粗木简石、竹韵凡尘、铜鎏暖玉/青铜兽纹、红铜炉火等）追加显示，图标与名称正常 |

## 关键记录

- `01-old-skins-preserved`：`paddleLook=undying-heart, ballItemId=ball-undying, paddleItemId=paddle-heart`。
- `02`~`06`：新挡板 `paddleLook` 分别等于 `paddle-taiji-heaven / paddle-azure-dragon / paddle-iron-thunder / paddle-sea-cloud / paddle-bamboo-dust`，球对应 `ball-chaos-taiji / ball-azure-dragon / ball-iron-starfire / ball-sea-cloud / ball-bamboo-dust`。
- 全部截图 0 报错；挡板外侧浅色轮廓线圈与常驻半圆线圈均已消失，仅保留少量火星/星屑。
- 首轮实跑发现拖尾索引在极短拖尾时越界，已在 `at()` 中夹紧索引并复跑通过。
