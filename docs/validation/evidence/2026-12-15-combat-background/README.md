---
title: 炉城夜巷战斗背景运行证据
status: archived
owner: AI
created: 2026-12-15
updated: 2026-12-15
source: 商汤 sensenova-u1.6-lite 生图、Pillow 压暗处理、Cocos Web 构建与 Chrome 无头实跑
tags: [validation, evidence, background, combat, senseTime]
---

# 炉城夜巷战斗背景运行证据

> **后续变更（2026-12-15）：** 用户要求换回纯色战斗背景，本目录只作为已回退方案的运行证据留档，不再对应当前交付版本。

## 输入与产物

- 生图模型：商汤 `sensenova-u1.6-lite`；任务 `855c4cb0-0ed8-4959-a5f2-12e593e21f9e`。
- 原始生成图：[sensenova-u1.6-lite-v1.png](../../../../assets-source/furnace-fire/assets/combat-bg-20261215/raw/sensenova-u1.6-lite-v1.png)，1440×2560，3,913,318 字节，SHA-256 `E55F9E8039F99D4D602897125907C9D779D33FED7761EFE75C0BA45429B63D5A`；提示词与元数据在 [metadata.json](../../../../assets-source/furnace-fire/assets/combat-bg-20261215/raw/metadata.json)。
- 游戏派生图：`game/assets/v05/backgrounds/combat-forge-night-720x1280.png`，720×1280，144,802 字节，SHA-256 `DFF1AF2A7DAE0431752DC75040465683D246C3420DC5B7859F07CBA400320FB1`。
- 处理脚本：[process-combat-background.py](../../../../scripts/process-combat-background.py)——缩至 360×640，分段压暗与降低局部反差，选择性降低暖色饱和度，混入少量墨青底色，量化到 48 色后以最近邻放大 2 倍。
- 量化校验：[check-combat-background.py](../../../../scripts/check-combat-background.py)；完整数值见 [background-metrics.json](background-metrics.json)。

## 对照图（左旧右新）

![旧纯色网格与新炉城夜巷对照](<before-after.png>)

左图来自上一轮 `2026-12-15-combat-rework` 的旧实跑截图，右图为本轮新背景实跑截图，均为 390×844 CSS、DPR 2。右图可见：暗色青瓦木柱、两侧灯笼、远处山城与烟囱、底部青石和炉灰；砖块、挡板、弹球、核心的亮度与轮廓没有被背景压住。

## 实跑截图（9 张，console error 0、exception 0）

- [第 1 关双灯照壁](pages/p10-level01-double-lantern.png)：顶部 HUD 完整，背景屋檐与灯笼在边缘可辨，砖阵区保持低对比。
- [第 6 关沙漏](pages/p10-level06-hourglass.png)：木构楼阁与灯笼作为远景，不改变沙漏阵的开口轮廓。
- [第 10 关 Boss 双塔](pages/p10-level10-boss-twin-towers.png)：蓝色护盾与暖色砖块仍分层清楚。
- [第 17 关城门](pages/p10-level17-gatehouse.png)：背景暖光集中画面外侧，砖阵中心区域暗且安静。
- [第 25 关终局炉阵](pages/p10-level25-final-furnace.png)：密度最高关卡中，砖块/白球/暖色挡板仍能一眼分辨。
- [危急时间与最后一条命](pages/p10-urgent-low-lives.png)：00:23 与余命红点保持高对比，背景没有削弱危急提示。
- [普通订单规则](pages/p07-order-rules.png)、[Boss 订单规则](pages/p07-boss-rules.png)、[击核获胜结算](pages/p16-win-by-core.png)：本轮只改战斗背景，既有页面回归无报错。

## 量化结果

- 砖阵区（y=209–759）平均亮度 **16.56/255**，95 分位亮度 **36.28**，平均饱和度 **0.355**；亮度 >120 的像素比例 **0**，高亮暖色像素比例 **0**。挡板带平均亮度 12.21、95 分位 23.77。判定门槛全部通过。
- 相对砖阵区 95 分位灰度的对比度：白球 **15.52**、弹球青环 **6.48**、普通砖 **6.44**、夹灰砖 **8.39**、火眼砖 **5.02**、回弹砖 **5.27**、核心 **10.77**、挡板主体 **6.83**。关键前景仍明显亮于/区别于背景。
- 画面构成以墨青、深木褐和低饱和暖铜色为主；冷色砖、暖色砖、白色弹球均未出现与背景同色同亮的冲突区域。

## 复现

1. 用商汤图像模型生成 9:16 素材并保存原图与提示词（见 `assets-source/furnace-fire/assets/combat-bg-20261215/raw/metadata.json`）。
2. 运行 `scripts/process-combat-background.py --input <原图> --output <输出png>`。
3. 将输出复制为 `game/assets/v05/backgrounds/combat-forge-night-720x1280.png`；`.meta` 使用 `clamp` + `nearest` 过滤。
4. 在 `V05_PATHS` 注册 `v05.bg.battle.forgeNight`，战斗渲染把 `currentBackgroundId` 指向它；缺图时自动回到原深色代码网格。
5. 重建 Cocos Web；启动静态服务与无头 Chrome 后，以 `EVIDENCE_DIR=docs/validation/evidence/2026-12-15-combat-background node --import ./tests/register-ts-loader.mjs scripts/capture-combat-rework.mjs` 重拍截图。

## 边界

- 与上一轮取证相同，脚本在测试存档中把场景全部解锁、订单全部完成；结算页的“场景委托全部完成”是测试存档状态。
- 本轮只完成 Web 调试构建与 390×844 实跑；未重打抖音原生 Release、未生成新真机二维码、未在真机确认最终颗粒与亮度。
- 素材来源为商汤模型生成后再程序化处理，版权/授权声明沿用项目现有 AI 素材规则；原始生成图、提示词、哈希与处理脚本均已留档。
