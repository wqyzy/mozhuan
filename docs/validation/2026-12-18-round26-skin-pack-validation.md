---
title: 2026-12-18 新皮肤包接入验证记录（余火球 / 挡板 / 砖块 / 核心，第二十六轮）
status: active
owner: AI
created: 2026-12-18
updated: 2026-12-18
source: 用户提供 4 个透明 WebP 素材（余火球/挡板/砖块/核心）并要求提取 10 个球皮与 10 个挡板皮肤按普通到神话分档、替换 4 类砖块、替换核心并保留订单器物与添加流转光晕；本地处理、测试、Web 实跑与抖音 Release 本地构建
tags: [validation, skins, balls, paddles, bricks, core]
---

# 2026-12-18 第二十六轮验证记录（新皮肤包接入）

## 结论

用户提供的 4 个 WebP 均为真实透明底，可直接高质量提取。已完成全部素材处理与游戏接入：

- **余火球 10 款**：5 款独立皮肤按稀有度对应宝箱球（粗朴青石→普通、铜鎏暖玉→精良、朱砂祥云→稀有、玄铁星火→史诗、混沌太极→神话）；沧海流云、麒麟瑞炎对应原五彩流光/回响宝箱球；竹韵凡尘/红铜炉火/苍龙乾坤 3 款套装球在未装备宝箱球时随已选套装皮肤自动切换。
- **挡板 10 款**：A03 扩为 10 帧；5 款独立皮肤对应宝箱挡板（粗木简石→普通、青铜兽纹→精良、瑞云朱漆→稀有、玄铁天雷→史诗、太极乾坤→神话）；3 款套装皮肤对应三个套装奖励（竹韵凡尘→上元灯器、红铜炉火→流金器坯、苍龙乾坤→不熄炉心）；沧海流云/麒麟瑞炎对应原五彩流光/回响挡板。新增独立外观 id `paddle-heart`（太极乾坤），与套装不熄炉心拆开，旧存档自动迁移。
- **4 类砖块**：橙砖→普通、红火焰金珠→火眼（含旧 rule）、灰石回纹→重型（护盾砖用同贴图染蓝）、青绿箭头→回弹，改为贴图精灵渲染（33×22），保留旧代码绘制兜底与命中闪白/裂纹/放大反馈。
- **核心**：改用新熔岩火球贴图（94×94，轻微脉动），中央放回订单器物图标（46×46，带淡暗底圆），外圈两层柔光 + 3 条反向缓慢旋转弧光 + 3 颗环绕火星；保留受击裂纹覆盖层（2~5 条）与击破碎裂演出。

TypeScript、架构、UI 规格、Cocos 兼容检查通过；新增专项 5/5，全量 398 项测试 383 通过（12 项既有素材基线失败 + 3 项本机 Python 缺 PIL 的种子测试）；Web 调试包实跑 7 张截图 0 报错；抖音 Release 本地重建通过发布包与包体门禁。**未上传测试通道、未生成新预览二维码、未提审、未上线、未提交 Git。**

## 素材处理与接入

- 生成脚本：`_temp/round26/build-assets.mjs`、`_temp/round26/install-assets.mjs`（从透明 WebP 直接 4×4 超采样缩放，无需抠图）。
- 球皮：`game/assets/v05/formal/b17/ball-{bluestone,ember,gold,starfire,undying,bamboo,copper,prism,echo,dragon}-{128,64,32}.png`（球体统一占 128 画布 110px）。
- 挡板帧：`game/assets/v05/core/A03/frames/frame_00_竹韵凡尘.png` ~ `frame_09_太极乾坤.png`（256×128，杆体对齐 x=28..227、y=44..73），`frames.json` 10 帧，`sprite-sheet.png` 2560×128；B18 图标 128/64/32 同步替换并新增 `paddle-heart-*`。
- 砖块与核心：`game/assets/v05/formal/skin-pack/brick-{normal,eye,heavy,rebound}-{128,64}.png`、`core-fireball-{256,128}.png`。
- 代码：`asset-manifest.ts`（A03 10 帧 + 新路径）、`GrayboxView.ts`（球/挡板映射与名称、砖块精灵、核心贴图+器物+光晕+裂纹覆盖层、套装球皮）、`save.ts`（`paddle-heart` 外观与旧存档迁移）、`chests.ts`（新名称与说明）、`PixelUI.ts`（导出裂纹覆盖层）。

## 验证

| 检查 | 结果 |
| --- | --- |
| TypeScript `tsc --noEmit -p game/tsconfig.json` | 通过（退出码 0） |
| 架构 / UI 规格 / Cocos 兼容 | ok / PASS / ok |
| 全量自动测试 | **398 项 383 通过**；12 项既有素材基线失败 + 3 项本机 Python 缺 PIL 的种子测试 |
| 新增专项测试 | `tests/round26-skin-pack.test.mjs` 5/5 通过 |
| Web 调试构建 + 实跑 | `scripts/capture-round26-skin-pack.mjs` 7 张截图，console error 0、exception 0 |
| 抖音 Release 本地重建 | AppID `tt92ade4100cde33e202` → 分包 → 自动化接口裁剪 → 发布校验 **2358 文件、总包 19,553,772 B、主包 2,210,275 B、v05 分包 14,053,736 B、主 JS SHA-256 `70E8CF3CE5E9694CAABDB4D8F5A1C9C12DE19B1CB190B23BDC827A3D739AE2CC`** → 包体门禁通过 |

### 实跑探针（`docs/validation/evidence/2026-12-18-round26-skin-pack/probe.json`）

- 默认战斗：新砖墙 + 新核心（完好）→ `01-battle-default-new-bricks-core.png`。
- 神话球/挡板：`ball-undying + paddle-heart` → `02-battle-mythic-ball-paddle.png`。
- 核心受击：`coreHp=10/11`、`6/11` → `03-core-cracked-1.png`、`04-core-cracked-half.png`；击破 `coreHp=0` → `05-core-shattered.png`。
- 套装皮肤：`ember-pattern` 且无宝箱球 → 竹韵凡尘挡板 + 配套球 → `06-battle-set-skin-bamboo.png`。
- 宝箱装备页：新图标与新名称正常显示 → `07-scene-inventory.png`。

## 边界

- 保留现有玩法数值、稀有度池、套装解锁条件与存档兼容；宝箱「五彩流光/回响」两个史诗槽位改用沧海流云/麒麟瑞炎外观与名称，道具 id 未改。
- 未上传测试通道、未生成新预览二维码、未提审、未上线、未提交 Git；抖音开发者工具需重新导入或点击「编译」本地 `game/build/bytedance-mini-game`。

## 补充：砖块配色修订（同日）

用户反馈上一版四类砖块色差太小、难以分辨，重新提供 `砖块改.webp` 后已替换：

- 新配色：普通砖改**金黄**（原橙色）、火眼砖改**正红**、重型砖改**深灰铁石**、回弹砖改**亮青绿**；四类在 33×22 游戏显示尺寸下一眼可分。
- 贴图改为 **132×88**（与 33×22 同比例 1.5:1，不再纵向拉伸变形），旧 128×64 砖块贴图已移除；`asset-manifest.ts` 路径更新为 `brick-*-132`。
- 护盾砖改用**紫蓝**染色（186,150,240），避免与青绿回弹砖混淆。
- 复跑：新增专项 5/5、全量 398 项 383 通过；Web 7 张截图 0 报错（`01`/`06` 可核对四色砖墙）；抖音 Release 重建 **2358 文件、总包 19,601,655 B、主包 2,210,275 B、主 JS SHA-256 `EEA1BDB1A3F00455CFE08BBC3E6A4F1CB522ED94AE1A082A4C8252542AA60A05`**，包体门禁通过（总包距 20,971,520 B 上限约 1.37 MB）。
