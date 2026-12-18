---
title: 2026-12-18 砖块数量规则修正、挡板皮肤逻辑排查与神话熔岩挡板验证记录（第十八轮）
status: active
owner: AI
created: 2026-12-18
updated: 2026-12-18
source: 用户 3 项反馈；本地测试、静态门禁、Web 实跑与抖音 Release 本地构建
tags: [validation, difficulty, paddle, skin, mythic, audit]
---

# 2026-12-18 第十八轮验证记录

## 结论

1. **标题按上一版定稿**：首页与首幕继续使用「炉火不熄」火焰战徽 + 右下角「超级打砖块」副标题与上移/留白版式，本轮不改。
2. **砖块规则修正**：此前误把可击碎砖块按品级缩放；现修正为**可击碎砖块（普通/夹灰/火眼）数量各品级一致**，仅**无法打碎的铁块（回弹砖）**按品级递减：普通 = 神话基准 1/4，普通→神话均匀递增。实跑首单：普通/神话可击碎砖块均为 **260**，无法打碎铁块从 **5 → 18**。
3. **挡板皮肤逻辑排查与神话熔岩皮肤**：
   - 排查默认皮肤、宝箱装备、套装皮肤、图鉴外观、局内显示整条链路，修复两处存档状态不一致：选宝箱挡板或卸下挡板时 `selectedSkin` 未同步清回默认；选套装皮肤时 `selectedSkin` 未同步为对应套装。
   - 神话级挡板「不熄炉心 / 炉心挡板」重做为火焰熔岩风：A03 frame 02 重画黑曜岩杆身 + 熔岩裂纹 + 炽金顶缘 + 烈焰火冠 + 两侧火翼 + 熔岩风口/吊坠；局内新增专属动态特效（四层烈焰、流动熔金高光、炉心脉动、火星、移动残焰）；B18 图标同步重生成。

TypeScript、架构、UI 规格、Cocos 兼容、工作区门禁通过；全量 371 项测试 359 通过（12 项既有基线失败与改前一致）；Web 调试包实跑 4 张截图 0 报错；抖音 Release 本地重建通过发布包与包体门禁。**未上传测试通道、未生成新预览二维码、未提审、未上线、未提交 Git。**

## 改动

### 1. 砖块数量规则修正（只减无法打碎的铁块）

- `game/assets/scripts/core/content.ts`：字段 `sceneBrickRatio` 更名为 **`sceneBumperRatio`**，数值保持 0.25 / 0.4375 / 0.625 / 0.8125 / 1.0（普通为神话 1/4，每档 +0.1875），注释明确其作用于回弹砖。
- `game/assets/scripts/data/scenes.ts` `buildSceneOrderVariant`：
  - `brickCount = order.brickCount ?? 260`（各品级一致，不再乘倍率，也不再取 `max(40, ...)`）；
  - `bumperCount = Math.max(4, Math.round((order.bumperCount ?? 8) * config.sceneBumperRatio))`（无法打碎回弹砖按品级缩放）。
- 测试：`tests/round13-experience.test.mjs`、`tests/round5-experience.test.mjs` 改为断言五档可击碎砖块相等、回弹砖普通 = 1/4 且均匀递增、局内 `bricksRemaining` 相等而 `bumpers` 随品级递增。

### 2. 挡板皮肤逻辑排查与修正

完整链路核对结果（`core/save.ts` → `runtime/GrayboxGame.ts` → `core/simulation.ts` → `presentation/GrayboxView.ts`）：

- **默认皮肤**：初始 `paddleLook="default"`、`selectedSkin="default"`、`equipment.paddleItemId=null`；局内 `resolvePaddleLook` 返回 `"default"` → 使用 A02 默认动画帧、不染色；图鉴预览同为 A02.0；宝箱页显示「外观 · 默认」。
- **宝箱装备**：`equipChestItem` 对挡板道具同时写 `equipment.paddleItemId` 与 `paddleLook`（`paddle-heart → undying-heart`）；`unequipChestItem("paddle")` 清空道具位、外观与套装皮肤记录。
- **图鉴外观**：`setPaddleLook` 校验解锁后写 `paddleLook`，并通过 `syncPaddleEquipment` 保持「当前外观 ↔ 装备中的宝箱挡板」一致；套装奖励页只展示 `default / ember-pattern / liquid-gold / undying-heart`。
- **局内显示**：`startSelectedRound` 将 `saveData.paddleLook` 与装备道具传入模拟层快照；`drawPaddle` 按 `PADDLE_LOOK_FRAME` 选择 A03 帧、`resolvePaddleLook` 兜底旧数据、A02/A03 分组与碰撞杆体几何一致。
- **排查修复**：
  - `setPaddleLook` 现在同步 `selectedSkin`：选套装皮肤时写对应值（且通过 `isSkinUnlocked` 校验），选宝箱外观或默认时写回 `"default"`；
  - `equipChestItem`（挡板）/`unequipChestItem` 同步把 `selectedSkin` 置回 `"default"`，避免存档里旧套装字段与当前外观打架。
- 新增测试 `tests/round18-mythic-paddle.test.mjs`（4 项）：默认皮肤、装备/换皮/卸下与存档往返一致性、神话皮肤解锁与战斗快照、熔岩素材与专属特效断言。

### 3. 神话挡板火焰熔岩风（不熄炉心 / 炉心挡板）

- 新增 `scripts/rework-mythic-paddle.py`：
  - 重画 `game/assets/v05/core/A03/frames/frame_02_不熄炉心.png`（256×128 RGBA）：黑曜玄武岩杆身、炽金/熔橙顶缘、左右熔岩裂纹、中央烈焰炉心窗、火焰冠、两侧火翼与飘散火星、熔岩侧风口与火焰纹章吊坠；
  - 重建 `core/A03/sprite-sheet.png` 与 `frames.json`（仍为 8 帧、坐标不变）；
  - 重新生成 `formal/b18/paddle-skin-undying-heart-{32,64,128}.png`（裁到杆身主体轻斜 22° 的图标）并同步源副本目录；
  - 更新 `game/assets/v05/asset-manifest.json` 对应哈希与大小。
- `game/assets/scripts/presentation/GrayboxView.ts`：
  - `drawPaddle` 对 `look === "undying-heart"` 不再叠加通用金色档位特效，改调新增的 `drawMythicLavaPaddle`；
  - 新特效包含：底部熔岩热度光晕、四层跳动火舌、横扫熔金高光、炉心脉动亮斑、12 颗四色升腾火星、移动残焰；开启减少特效时自动降档。
- `game/assets/scripts/data/chests.ts`：炉心挡板说明更新为「黑曜熔岩杆身与不熄烈焰环绕，移动带熔岩残焰，不改变碰撞。」

## 验证

| 检查 | 结果 |
| --- | --- |
| TypeScript `tsc --noEmit -p game/tsconfig.json` | 通过（退出码 0） |
| 架构 / UI 规格 / Cocos 兼容 | ok / PASS / ok |
| 全量自动测试 | **371 项 359 通过**；12 项既有失败（B01–B06、B11–B16、B17–B18、palette-freeze）与基线一致 |
| Web 调试构建 + 实跑 | `game/build/web-mobile` 刷新；`scripts/capture-round18-paddle.mjs` 4 张截图，console error 0、exception 0 |
| 抖音 Release 本地重建 | AppID `tt92ade4100cde33e202` → v05/p0 分包 → 自动化接口已裁剪 → 发布校验 **2310 文件、总包 18,308,470 B、主包 2,194,117 B（v05 12,824,592 B、p0 3,289,761 B）、主 JS SHA-256 `FF797AA0F998330BB275B1F837DA93B270974F5151E95209CB0F66E3430FF1DF`** → 包体门禁通过 |

### 实跑探针摘要（`docs/validation/evidence/2026-12-18-round18-paddle/probe.json`）

- `orderBrickAudit`（灯市街首单「灯钩」）：
  - 普通：`bricksRemaining = 260`、`bumpers = 5`、`paddleLook = "default"`；
  - 神话：`bricksRemaining = 260`、`bumpers = 18`、`paddleLook = "default"`。
- 装备神话挡板「炉心挡板」后：`paddleLook = "undying-heart"`、`selectedSkin = "default"`、`paddleItemId = "paddle-heart"`；开局快照同样为 `undying-heart / paddle-heart`。
- 截图人工检查：
  - `01-normal-default-paddle.png`：普通订单默认木铜挡板，HUD 清砖 260/260；
  - `02-inventory-mythic-paddle.png`：宝箱装备页显示「挡板 · 炉心挡板 / 外观 · 不熄炉心」；
  - `03-mythic-lava-paddle-battle.png`：局内神话挡板呈黑曜熔岩杆身 + 多层烈焰 + 火光徽章，明显区别于默认与其他皮肤；
  - `04-mythic-lava-paddle-moving.png`：移动中熔岩残焰与火星正常。

## 规则说明与边界

- 可击碎砖块数量只按订单基础值（260→360）随关卡推进变化，不再随品级变化；品级差异现在体现在无法打碎的铁块数量、核心目标、球速/加速、炉钱与重玩碎片。
- 神话挡板皮肤为项目原创程序绘制（Pillow 像素帧），未引入外部素材；图标与战斗帧同源。
- 本轮未改标题与首页版式（按用户第 1 点「按这一版做」保持现状）。
- 未上传测试通道、未生成新预览二维码、未提审、未上线、未提交 Git；抖音开发者工具需重新导入本地 `game/build/bytedance-mini-game`。
