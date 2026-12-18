---
title: 2026-12-18 炉心熔岩火球与三态裂纹验证记录（第二十三轮）
status: active
owner: AI
created: 2026-12-18
updated: 2026-12-18
source: 用户要求「把中间的核心在视觉风格上做成标题图案里的熔岩火球，被击打后产生裂纹，随击打次数增加分为完好、裂纹、被打碎三种状态」；本地测试、Web 实跑与抖音 Release 本地构建
tags: [validation, core, visuals, fireball]
---

# 2026-12-18 第二十三轮验证记录（炉心熔岩火球 + 三态）

## 结论

中央炉心（核心）由原来的木框铜芯徽章改为代码绘制的「熔岩火球」，视觉语言对齐标题战徽里的火球，并按击核耐久分三档：

1. **完好**（尚未被击中）：深色火山岩壳板（7 块环绕、缓慢转动，留出熔岩缝）+ 橙金渐变熔岩球体 + 白热中心旋涡（三条螺旋亮纹与熔滴）+ 外圈三层不规则火舌与柔光。
2. **裂纹**（被击中且耐久 > 0）：在完好外观上叠加 2~5 条锯齿状熔岩裂纹（深色裂口 + 橙金亮线，随伤害比例逐步从 2 条增加到 5 条并轻微闪烁），火势略收敛；每次击核仍保留短暂暖色冲击环。
3. **被打碎**（耐久归零/已击破）：1.1 秒碎裂演出——深色岩壳碎片旋转飞散并淡出、橙金火星四散、冲击环扩散、残余火光快速熄灭；碎片与火星颜色改为熔岩橙金，不再出现普通砖块的亮金/浅色碎块。

原炉心中央叠加的订单器物图标已移除，避免遮挡熔岩旋涡。TypeScript、架构、UI 规格、Cocos 兼容检查通过；新增专项 3/3，全量 393 项测试 378 通过（12 项既有素材基线失败 + 3 项本机 Python 缺 PIL 的种子测试，与本次无关）；Web 调试包实跑 5 张截图 0 报错；抖音 Release 本地重建通过发布包与包体门禁。**未上传测试通道、未生成新预览二维码、未提审、未上线、未提交 Git。**

## 改动

- `game/assets/scripts/core/simulation.ts`：新增 `getCoreVisualState(coreHp, coreMaxHp, defeated)` 与 `CoreVisualStage = "intact" | "cracked" | "shattered"`，返回阶段、已损失耐久点与伤害比例（非有限血量按满血处理，`maxHp=0` 的旧订单保持完好）。
- `game/assets/scripts/presentation/components/PixelUI.ts`：重写 `drawPixelCore`，新增 `CoreDrawOptions`、`CORE_CRACK_PATHS`、`drawCoreFlameRing`、`drawLavaCoreBody`、`drawShatteredCore`；按 `stage / damage / shatter` 绘制三态。
- `game/assets/scripts/presentation/GrayboxView.ts`
  - `drawV05Core` 改用 `getCoreVisualState` 计算三态并传给 `drawPixelCore`；移除订单器物图标叠层；核心为 null 且 `coreShatterMs > 0` 时在原位绘制碎裂演出。
  - 新增 `CORE_SHATTER_MS = 1100`、`coreShatterMs` 字段；`BRICK_DESTROYED`（core）与 `coreDefeated` 首次触发时启动碎裂演出并发出深色岩片 + 橙金火星粒子；`CORE_HIT` 粒子由浅色块改为橙金小火星；tick 中递减，重置/清场时归零。
  - 顺手把 `DROP_PICKED_UP`、`CARD_APPLIED` 两处遗留飘字 y 从 -455 统一到 -485（与上一轮整体下移 30px 对齐）。
- `tests/round23-core-fireball.test.mjs`：新增 3 项用例，覆盖三态判定边界、火球绘制要素（火舌/岩壳板/旋涡/裂纹数量公式/碎裂函数）与视图接线。

## 验证

| 检查 | 结果 |
| --- | --- |
| TypeScript `tsc --noEmit -p game/tsconfig.json` | 通过（退出码 0） |
| 架构 / UI 规格 / Cocos 兼容 | ok / PASS / ok |
| 全量自动测试 | **393 项 378 通过**；12 项既有素材基线失败 + 3 项本机 Python 缺 PIL 的种子测试 |
| 新增专项测试 | `tests/round23-core-fireball.test.mjs` 3/3 通过 |
| Web 调试构建 + 实跑 | `scripts/capture-round23-core.mjs` 5 张截图，console error 0、exception 0 |
| 抖音 Release 本地重建 | AppID `tt92ade4100cde33e202` → 分包 → 自动化接口裁剪 → 发布校验 **2310 文件、总包 18,320,068 B、主包 2,205,715 B、主 JS SHA-256 `BE8E5821A7940B59A0B52B355322A647B66BB790F0FEBAC4316660DF74E9BC09`** → 包体门禁通过 |

### 实跑探针（`docs/validation/evidence/2026-12-18-round23-core/probe.json`）

- 完好：`coreHp=11/11, coreHits=0` → `01-core-intact.png`。
- 首次受击：`coreHp=10/11, coreHits=1` → 2 条裂纹 → `02-core-cracked-first-hit.png`。
- 半血：`coreHp=6/11, coreHits=5` → 3 条裂纹 → `03-core-cracked-half.png`。
- 击破瞬间：`coreHp=0, coreHits=11, coreDefeated=true, coreShatterMs≈1001` → `04-core-shattered-fresh.png`。
- 0.35 秒后：`coreShatterMs≈411`，碎片扩散淡出 → `05-core-shattered-fading.png`。
- 两轮截图人工检查：首版火舌偏直、裂纹过粗且浅色粒子盖住炉心，已改为叶片形火舌、2~5 条细橙金裂纹、橙金火星粒子后复跑确认。

## 边界

- 仅改炉心视觉与击核/击破反馈，不改核心耐久、击核伤害、护盾、胜负判定与得分规则；Boss 背景贴图与其他资产未改。
- 未上传测试通道、未生成新预览二维码、未提审、未上线、未提交 Git；抖音开发者工具需重新导入或点击「编译」本地 `game/build/bytedance-mini-game`。
