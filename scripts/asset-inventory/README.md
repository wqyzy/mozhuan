# 运行时素材使用清单生成器（实跑确认版）

生成唯一现行素材统计：`docs/design/2026-12-15-运行时素材使用清单.html`（单文件、带图），并写出：
- `docs/validation/2026-12-15-runtime-asset-usage-report.md`（生成记录）
- `docs/validation/2026-12-15-runtime-asset-usage-report.json`（数据，主树）
- `MVP/docs/validation/2026-12-15-runtime-asset-usage-report.json`（数据，MVP 副本）

报告包含：① 每张卡片左上角明确标注实跑结论（游戏实跑在用 / 未见·已登记 / 未见·仅打包 / 未进包），弹窗内附实跑画面截图与出现位置；② 顶部“来源分类筛选”与“来源分组总览”（48 组），同一份原图/同一批生成来源分组展示原图、提示词、处理方式与切割处理结果；③ 顶部“战斗画面元素实测对照”表：逐项说明截图里的砖块/弹珠/挡板/炉核来自哪里（砖块/弹珠/炉核为 `GrayboxView` 用 `Graphics` 代码绘制，对应贴图实跑未见；挡板用 `v05/core/A02/sprite-sheet.png` 雪碧图，实跑在用，卡片已改名“战斗挡板 · 老火钳动画雪碧图（A02）”）；卡片搜索支持“挡板 / 砖块 / 弹珠 / 炉核”等画面关键词。

口径：`observed`＝本次实跑屏幕上见过或该步被绘制过；`unseen-registered`＝登记在 `V05_RESOURCE_PATHS`（启动会整包加载）但实跑未见；`unseen-bundled`＝在运行包内但未登记、默认不加载；`not-bundled`＝只在磁盘、不在构建产物。注意 `p0` 旧包的 `P0_RESOURCE_PATHS` 虽仍导出，但 `AssetCatalog` 没拿它加载，故 p0 图片算 `unseen-bundled`。

## 流程

```powershell
# 1) 构建快照 + 独立静态服务器 8766 + 独立无头 Chrome（CDP 9333）
# 2) 实跑取证（约 7 分钟，脚本在 MVP 工作树）
node douyin-minigame-competition-mvp/scripts/trace-runtime-assets-v2.mjs
# 3) 对账（Node）
node scripts/asset-inventory/06-analyze-runtime-usage.mjs
# 4) 渲染 HTML 与生成记录（Python + PIL）
python scripts/asset-inventory/07-render-runtime-usage-report.py
```

## 文件

| 文件 | 作用 |
|---|---|
| `dump-manifest.mjs` | 把 MVP 的 5 个数据 `.ts` 复制到 `_temp/manifest-probe/`、补 `.ts` 后缀后用 Node 类型擦除直接 import，导出 `V05_RESOURCE_PATHS` 与 `p0` 路径快照（432 个 id / 415 条路径）写入 `registered-paths.json`；需要 `--experimental-strip-types`（Node 22.6+） |
| `registered-paths.json` | 游戏资源表快照，判定「有没有登记、会不会被加载」 |
| `inventory-by-screen-map.json` | 旧版《按界面分类素材清单》(2026-12-14) 的 226 项归属映射快照，仅供 06 脚本还原“12-14 标注”；原清单 HTML 已删除 |
| `source-groups.json` | 48 个来源分组元数据：标题/类别/处理方式/脚本/提示词原文/原图路径（B01–B18 批次样张、B19 宝箱、砖块 v3、P02 箭头、MVP 正式批次、用户 UI 三版、v0.5 基础 UI/核心动画 18 组/背景/旧内容、p0、其他） |
| `06-analyze-runtime-usage.mjs` | 原始取证 JSON × 构建产物 bundle 配置 × 登记表快照 × 旧清单映射 → 逐文件写入 `sourceGroup` 与 `sourceGroups` 汇总 → `_temp/asset-trace-v2/usage-analysis.json`（并写主树与 MVP 报告 JSON） |
| `07-render-runtime-usage-report.py` | 渲染单文件带图报告 `docs/design/2026-12-15-运行时素材使用清单.html`（缩略图/实跑截图/批次原图全部内嵌）+ 生成记录 MD；用 `py -3` 运行（需 Pillow） |

取证脚本：`douyin-minigame-competition-mvp/scripts/trace-runtime-assets-v2.mjs`。在真实运行的 Web 构建里逐屏、逐单、逐状态采样：active 精灵屏显贴图 + `Sprite.spriteFrame` setter 绘制贴图 + `asset:` 命名节点；含 25 单战斗全程、Boss、暂停、改炉、新手提示、轻提示、宝箱领取、图鉴全解锁、炉具、成功/失败结算，并存实跑截图。

刷新登记表快照（改了资源表或表现层代码之后）：

```powershell
node --experimental-strip-types scripts/asset-inventory/dump-manifest.mjs
```

## 依赖

- 素材图来自 MVP 工作树的运行资源与 `_temp/asset-trace-v2/` 的取证缓存；最终 HTML 为单文件，图片全部内嵌，可单独拷走/分享。
- 只用 Node 标准库 + Python PIL，不需要装包。
- 旧的按界面清单流水线（`01-items.mjs`～`05-render-trace-report.mjs`、`08-embed-inventory-images.py`、`meta.mjs`、`build.mjs` 等）已于 2026-12-15 按用户确认删除。
