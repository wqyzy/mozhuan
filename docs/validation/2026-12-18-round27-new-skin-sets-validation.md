---
title: 2026-12-18 旧皮肤保留与 10 套新皮肤/新球光晕拖尾/去挡板线圈验证记录（第二十七轮）
status: active
owner: AI
created: 2026-12-18
updated: 2026-12-18
source: 用户要求①原有球与挡板皮肤全部保留、在宝物页继续往下追加 10 套新皮肤；②去掉挡板外侧浅色轮廓线圈与常驻半圆线圈（仅接到道具时保留半圆时间条）；③按《新球光晕与拖尾效果》参考图复刻 10 款新球光晕与拖尾
tags: [validation, skins, balls, paddles, effects]
---

# 2026-12-18 第二十七轮验证记录（旧皮肤保留 + 10 套新皮肤 + 球特效）

## 结论

1. **旧皮肤全部恢复保留**：从备份与生成脚本恢复原 A03 8 帧（余火纹/流金/不熄炉心/听火/玄铁/余火纹挡板/五彩流光/回响，含重做的熔岩炉心挡板）、原 b17 7 款球皮、原 b18 图标；旧 14 件宝箱道具的名称、稀有度、外观映射、存档逻辑（炉心挡板与不熄炉心共用 undying-heart）均恢复原状。
2. **追加 10 套新皮肤（20 件道具）**：在宝箱装备页列表末尾新增 10 个球 + 10 个挡板（5 档独立 + 5 档套装，均按普通/精良/稀有/史诗/神话分档，纯外观不改变玩法数值）。新挡板帧放入独立 A12 分组（10 帧、256×128、2560×128 精灵表），旧 A03 不动；新球皮与新挡板图标放在 `formal/skin-pack/`。
3. **去掉挡板线圈**：删除 `drawPaddleEmbers` 中常驻的圆角矩形描边/底色光框（挡板形状浅色线圈）与 tier≥3 的双弧线（半圆线圈）；`drawBuffTimerArc` 保留，只在接到缓时/宽板道具且剩余时间 > 0 时显示半圆时间条。旧皮肤专属的熔岩/流光覆盖层逻辑恢复，不受影响。
4. **10 款新球光晕与拖尾**：为每个新球皮增加 `style` 专属效果——青石岩雾、暖玉双色飘带、朱砂祥云卷云、玄铁紫电、混沌水墨太极、竹韵竹叶、炉火火焰、沧海海浪、麒麟炎火、苍龙金云；均由代码绘制多层飘带 + 特征粒子 + 球体三层光晕与环绕元素，按参考图尽力复刻。

TypeScript、架构、UI 规格、Cocos 兼容检查通过；专项测试 6/6，全量 399 项 384 通过（12 项既有素材基线失败 + 3 项本机 Python 缺 PIL 的种子测试）；Web 实跑 8 张截图 0 报错；抖音 Release 本地重建通过发布包与包体门禁。**未上传测试通道、未生成新预览二维码、未提审、未上线、未提交 Git。**

## 新皮肤分档与资源

| 档位 | 独立·球 / 挡板 | 套装·球 / 挡板 | 新资源 slug |
| --- | --- | --- | --- |
| 普通 | 粗朴青石球 / 粗木简石挡板 | 竹韵凡尘球 / 竹韵凡尘挡板 | ball-rough-stone / paddle-rough-stone；ball-bamboo-dust / paddle-bamboo-dust |
| 精良 | 铜鎏暖玉球 / 青铜兽纹挡板 | 红铜炉火球 / 红铜炉火挡板 | ball-bronze-jade / paddle-bronze-beast；ball-copper-furnace / paddle-copper-furnace |
| 稀有 | 朱砂祥云球 / 瑞云朱漆挡板 | 沧海流云球 / 沧海流云挡板 | ball-cinnabar-cloud / paddle-vermilion-cloud；ball-sea-cloud / paddle-sea-cloud |
| 史诗 | 玄铁星火球 / 玄铁天雷挡板 | 麒麟瑞炎球 / 麒麟瑞炎挡板 | ball-iron-starfire / paddle-iron-thunder；ball-qilin-flame / paddle-qilin-flame |
| 神话 | 混沌太极球 / 太极乾坤挡板 | 苍龙乾坤球 / 苍龙乾坤挡板 | ball-chaos-taiji / paddle-taiji-heaven；ball-azure-dragon / paddle-azure-dragon |

- 新球皮：`game/assets/v05/formal/skin-pack/ball-<slug>-{128,64,32}.png`，路径 `v05.ball.skin.<slug>`。
- 新挡板帧：`game/assets/v05/core/A12/frames/frame_00_粗木简石.png` ~ `frame_09_苍龙乾坤.png` + `sprite-sheet.png`（2560×128）+ `frames.json`，路径组 `v05.A12.0..9`；新挡板图标 `formal/skin-pack/paddle-<slug>-{128,64,32}.png`。
- 代码：`asset-manifest.ts`（A03 恢复 8 帧、新增 A12 与 skin-pack 路径）、`chests.ts`（旧 14 件 + 新 20 件）、`save.ts`（新增 10 个挡板外观 id，恢复炉心挡板/不熄炉心共用）、`GrayboxView.ts`（球/挡板映射、A12 渲染分支、去线圈、新球光晕与拖尾 `drawNewBallAura`/`drawNewSkinTrails`）。
- 测试：`tests/round26-skin-pack.test.mjs` 重写为 6 项（旧皮肤保留、20 件新道具与资源、A12 与外观独立、10 种球特效、去线圈保留计时弧、砖块/核心仍为新素材）；`scene-orders.test.mjs` 重复宝箱测试适配扩充后的神话池。

## 验证

| 检查 | 结果 |
| --- | --- |
| TypeScript `tsc --noEmit -p game/tsconfig.json` | 通过（退出码 0） |
| 架构 / UI 规格 / Cocos 兼容 | ok / PASS / ok |
| 全量自动测试 | **399 项 384 通过**；12 项既有素材基线失败 + 3 项本机 Python 缺 PIL 的种子测试 |
| 专项测试 | `tests/round26-skin-pack.test.mjs` 6/6 通过 |
| Web 调试构建 + 实跑 | `scripts/capture-round27-new-skin-sets.mjs` 8 张截图，console error 0、exception 0 |
| 抖音 Release 本地重建 | AppID `tt92ade4100cde33e202` → 分包 → 自动化接口裁剪 → 发布校验 **2497 文件、总包 19,903,306 B、主包 2,228,686 B、v05 分包 14,384,859 B、主 JS SHA-256 `5F1AA6A7EE33BD8F8DE2E736011E6BFA5E202D161BA63DFEEF66830A9719D5F9`** → 包体门禁通过（距 20,971,520 B 上限约 1.07 MB） |

## 边界

- 新皮肤全部为纯外观道具（`effectId: cosmetic`），不改变碰撞、得分、掉落与旧皮肤解锁条件；旧皮肤原有玩法特效保持不变。
- 新球拖尾为代码绘制的近似复刻（多层飘带 + 特征粒子 + 光晕），并非逐像素临摹参考图；受游戏内球体尺寸（约 24 世界像素）限制，观感以清晰可辨、风格一致为主。
- 未上传测试通道、未生成新预览二维码、未提审、未上线、未提交 Git；抖音开发者工具需重新导入或点击「编译」本地 `game/build/bytedance-mini-game`。
