---
title: 炉城夜巷战斗背景验证
status: archived
owner: AI
created: 2026-12-15
updated: 2026-12-15
source: 商汤 sensenova-u1.6-lite 生图、Pillow 处理、Cocos Web 调试构建与 Chrome 158 无头实跑
tags: [validation, background, combat, senseTime, evidence]
---

# 炉城夜巷战斗背景验证

> **后续变更（2026-12-15）：** 用户要求换回纯色战斗背景，本验证仅保留为已回退方案的实测留档；当前版本改用深墨青纯色网格，最新打包与交付验证见 `docs/validation/2026-12-15-revert-background-release-validation.md`。

## 结论

**已用商汤 `sensenova-u1.6-lite` 生成 1 张炉城古风像素场景，并作为战斗背景接入游戏。** 背景保留暗色基调，增加青瓦木柱、灯笼、远山楼阁、烟囱与炉台的层次；砖阵区压到平均亮度 16.56/255，白球、金色/银灰/朱橙/青绿砖块、核心与暖木挡板仍清晰可读。Web 调试构建、自动测试与实跑截图通过。

## 生成与处理

- 模型：商汤 `sensenova-u1.6-lite`；任务 ID `855c4cb0-0ed8-4959-a5f2-12e593e21f9e`。
- 原始图：1440×2560 PNG，3,913,318 字节；`assets-source/furnace-fire/assets/combat-bg-20261215/raw/sensenova-u1.6-lite-v1.png`，SHA-256 `E55F9E8039F99D4D602897125907C9D779D33FED7761EFE75C0BA45429B63D5A`；提示词与元数据同目录 `metadata.json`。
- 游戏派生图：720×1280 PNG，144,802 字节；`game/assets/v05/backgrounds/combat-forge-night-720x1280.png`，SHA-256 `DFF1AF2A7DAE0431752DC75040465683D246C3420DC5B7859F07CBA400320FB1`。
- 处理脚本：`scripts/process-combat-background.py`（缩至 360×640 → 分区压暗/降微反差 → 选择性降暖色饱和 → 混入 10% 墨青 → 48 色量化 → 最近邻放大 2 倍）。
- 校验脚本：`scripts/check-combat-background.py`。

## 颜色与对比度结果

[background-metrics.json](evidence/2026-12-15-combat-background/background-metrics.json) 对游戏实际贴图逐像素统计（砖阵区 y=209–759）：

| 指标 | 实测 | 门槛 | 判定 |
|---|---:|---:|---|
| 砖阵区平均亮度 | 16.56 / 255 | ≤52 | PASS |
| 砖阵区 95 分位亮度 | 36.28 / 255 | ≤88 | PASS |
| 砖阵区平均饱和度 | 0.355 | ≤0.45 | PASS |
| 高亮像素（亮度>120）比例 | 0 | ≤0.03 | PASS |
| 高亮暖色像素比例 | 0 | ≤0.01 | PASS |
| 挡板带平均亮度 / p95 | 12.21 / 23.77 | 暗于前景 | PASS |

相对砖阵区 p95 灰度的对比度：白球 **15.52**、弹球青环 **6.48**、普通砖 **6.44**、夹灰砖 **8.39**、火眼砖 **5.02**、回弹砖 **5.27**、核心 **10.77**、挡板主体 **6.83**。关键前景的颜色与亮层没有被背景覆盖。

## 接入与回归

- 新资源：`v05.bg.battle.forgeNight` → `v0.5/backgrounds/combat-forge-night-720x1280`；PNG `.meta` 使用 `nearest` 最近邻过滤、`clamp` 寻址、无 mipmap。
- `GrayboxView.render()` 战斗时切换到新 ID；`drawBackground()` 优先显示新背景并隐藏旧 Boss 背景叠层。新贴图缺失时不回退到亮色 P0 图，而继续走原深墨青代码网格。
- 新增 `tests/combat-background.test.mjs`：PNG 尺寸/签名、资料注册、最近邻元数据、新 ID 被渲染使用、缺图回退仍存在。
- 相关聚焦测试 **25/25 通过**（背景专项 2 + 上一轮战斗/规则/UI/graybox 回归 23）；TypeScript、架构、Cocos 兼容、UI 规格检查通过。
- 全量 **282/295 通过**，失败 13 项与改前完全相同，均为既有 B01–B18 素材 fixture、`palette-freeze` 旧失败和 P16 旧 UI 断言，与本轮背景文件无关。
- 存档校验/场景规则/存档 schema 未改动；旧 `v05.bg.battle` 资源与路径保持可解析。

## 构建与实跑

- Cocos Creator 3.8.8 Web 调试构建：`build Task (web-mobile) Finished in (21 s)`，退出码 36（项目既有提示）；`index.html` 更新于 2026-12-15 09:50:24（本机）。
- 主脚本 SHA-256 `6D23355E09C4078EA334CD8840A4F23654FF76B8B759912E55A20276DFEB8F38`。
- Chrome 158 headless，390×844 CSS、DPR 2、CDP 9333；9 张实际截图，`consoleErrors=0`、`exceptions=0`。
- 逐张查看：第 1 关、第 6 关、第 10 关 Boss、第 17 关、第 25 关、危急时间/最后一条命均能同时看到炉城夜景层次与清晰的砖阵/挡板/弹球/核心/HUD；普通与 Boss 订单页、击核胜利结算回归正常。
- [新旧对照图](evidence/2026-12-15-combat-background/before-after.png) 左为旧纯色网格，右为炉城夜巷背景。

![旧纯色网格与新炉城夜巷对照](evidence/2026-12-15-combat-background/before-after.png)

## 证据与边界

- 运行证据索引：[evidence/2026-12-15-combat-background/README.md](evidence/2026-12-15-combat-background/README.md)（含 9 张截图、探针与日志）。
- 原始生成图、处理后图、提示词、哈希、模型/任务 ID 已留档；生成结果依项目现有 AI 素材规则记录来源，用户仍可自行决定是否采用。
- 本轮未重打抖音原生 Release 包、未生成新真机二维码；真机上的亮度/颗粒观感需后续复验。
