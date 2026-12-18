---
title: P08 选炉具页重排、改炉卡固定列对齐与渡口茶吊同风格素材验证
status: active
owner: AI
created: 2026-12-15
updated: 2026-12-15
source: 用户三张截图反馈、GrayboxView/text.ts/asset-manifest.ts 改动、process-tea-lift.py 生成、Cocos web-mobile 重建与无头 Chrome 实跑、抖音 Release 打包
tags: [validation, ui, p08, p12, p05, tea-lift, assets, release]
---

# P08 选炉具页重排、改炉卡固定列对齐与渡口茶吊同风格素材验证

## 结论

按用户三张截图反馈完成三处修正，并重建 Web 调试包与抖音 Release 包：

1. **P08 选炉具页重排（图 1）**：订单框下面直接是“开炉”主按钮，再下面是一个包住全部选项的炉具选择大框（“不带炉具” + 已解锁炉具）。订单框、开炉按钮、炉具大框三者同宽（636px）居中对齐；默认不选炉具 = 直接开炉，按钮只写“开炉”；点选某件炉具后按钮显示“开炉 · 炉具名”，选中行加铜橙描边与“已选”角标。
2. **改炉卡固定列对齐（图 2）**：三选一、四选一卡片都改为固定列——素材图统一在按钮本地 x=-222（距卡片左边 64px，左边缘 -246），文字统一从 x=-176 开始（距卡片左边 134px，左对齐）；第 4 张长文案只在固定列内自动缩到 19px，不再移动图标或文字起点。实测所有卡片素材列与文字列各自完全对齐。
3. **渡口“茶吊”同风格素材（图 3）**：原 `scene-order-tea-lift` 是平面深灰茶壶，与 B09 像素器物不同系列。按 B09 样张风格生成新像素茶吊（提梁、吊环、铜箍、青灰壶身、米白高光、深色描边），走 B09 同一去底/清洗/96px 归一管线输出 32/48/64/128 四档与 `.meta`，并把 `v05.ware.scene-order-tea-lift` 指向 `v05/formal/b09-scene-wares/tea-lift-128`。

实跑取证 21/21 项通过、console error 0、exception 0；专项 55/55、全量 293/309（16 项既有失败，与 rc.33 基线 292/308 一致）；抖音 Release 归档 `builds/v0.1.0-rc.34-p08-layout-tea-lift/`（2,252 文件、20,497,926 B；主包 2,119,977 B、总包余量 473,594 B）。

## 问题与根因

| 截图 | 现象 | 根因 |
|---|---|---|
| 图 1 | 开炉按钮（270 逻辑宽）比“不带炉具”行（318 逻辑宽）窄，不对称；炉具列表紧贴订单框；开炉按钮看不到选了哪件炉具 | 旧布局把炉具行放在订单框与“不带炉具”之间，主按钮最后单独居中；按钮文案固定为“开炉” |
| 图 2 | 三/四选一卡片图标与文字起点各不相同 | 旧版按钮把“图标 + 文案”作为整体居中，图标位置随文案长度漂移；且 `order-original` 的 `ticket-normal.png` 与 `ticket-selected.png` 逐像素相同，选中态无视觉区分 |
| 图 3 | 茶吊是平面灰茶壶，与壶钩/缆环/锚链/锚钩的像素器物不是同一系列 | 12-10 缺口账本已登记“茶吊仍用原场景器物资源”；12-11 删除旧 B09 误映射后一直沿用 `v05/formal/wares/scene-order-tea-lift` |

## 改动明细

### 1. P08 选炉具页（`game/assets/scripts/presentation/GrayboxView.ts`、`data/text.ts`）

- `P08_TOOL_SELECT_LAYOUT` 重写：`summary`（x21 y94 318×56）→ `primary`（x21 y158 318×48，与订单框同宽、间距 12 逻辑）→ `box`（x21 y216 318×370，与开炉间距 10 逻辑）；`rows`（x31 y260 298×60，步距 64，共 5 行）收在大框内，行内固定列 `rowIconX=-242`、`rowLabelLeftX=-198`、`rowLabelWidth=476`，三行文字在 y=+30/0/-30。
- `showToolSelect` 重写：先画订单摘要与“开炉”主按钮，再画炉具大框与框标题；空态（无炉具）保持“空态面板 + 开炉 + 返回”同尺寸两按钮并提前返回。
- 新增 `markSelectedToolRow`：选中行描 6px 铜橙边（`UI_COLOR.primary`）并在右上角加“已选”角标（`UI_COLOR.price`，20px）。原因：`order-original` 票券选中/未选中底图完全相同，`UI_COLOR.selected`（#FFE2A3）在纸底上几乎不可见。
- 新增文案键：`sys.tool.boxTitle`（选一件炉具（不选就直接开炉））、`sys.tool.selected`（已选）、`sys.tool.primary`（开炉）、`sys.tool.primaryWith`（开炉 · {tool}）；`sys.tool.select` 改为“开工前可带 1 件炉具”，与“不选就直接开炉”一致。

### 2. 改炉卡固定列（`GrayboxView.ts` 的 `CHOICE_CARD_COLUMNS` 与 `showChoice`，由同轮排版修复落地，本次实测确认）

- `CHOICE_CARD_COLUMNS = { iconX: -222, labelLeftX: -176, iconSize: 48, gap: 22, paddingX: 20, fontSize: 24 }`；`showChoice` 把该列配置传给共享按钮工厂，`PixelUI.resolveButtonLayout` 在固定列模式下只缩字号、不移动列。

### 3. 茶吊素材（`scripts/process-tea-lift.py`、`asset-manifest.ts`、`asset-manifest.json`）

- 新源图 `assets-source/furnace-fire/assets/asset-batch-20261209/tea-lift-source.png`：以 B09 批量样张为风格参考生成单只像素茶吊（1024×1024，平涂纸色 #FDEDD7）。
- `scripts/process-tea-lift.py` 复用 B09 管线函数：纸色漫水去底（容差 40）→ 8 连通域清洗 → 封闭纸色空洞透明化（种子容差 20、面积≥50、外扩容差 40；清掉提梁内 39,462px 与吊环孔 382px，共 41,574px）→ 最长边 96px 居中 128px 画布 → 96 色量化；输出 32/48/64/128 PNG 到 `processed/b09/` 与 `game/assets/v05/formal/b09-scene-wares/`，`.meta` 保留 nearest 过滤。
- `asset-manifest.ts`：把 `tea-lift` 并入 B09 路径循环，`v05.ware.scene-order-tea-lift` → `v0.5/formal/b09-scene-wares/tea-lift-128`，删除旧 `v05/formal/wares/scene-order-tea-lift` 特例。
- 运行 `scripts/generate-ware-medium-assets.py` 重生成 32 个 48px 中号器物并登记 `game/assets/v05/asset-manifest.json`（新增 `formal/b09-scene-wares/tea-lift-48.png`）。
- 主仓库展示包同步：`focus/batches/B09/processed/tea-lift-{32,48,64,128}.png`、`focus/source/scripts/process-tea-lift.py`、`B09/source/processed-manifest.json`、`focus-assets.json`、`docs/design/2026-12-13-三类重点素材生成说明.html` 内嵌 DATA（B09 由 10 组增至 11 组）。

## 结果数据

### P08 运行时节点（390×844@2x 视口，设计坐标 720×1280）

| 元素 | 位置/尺寸（屏幕像素） | 说明 |
|---|---|---|
| 订单摘要面板 | (0, 396) 636×112 | 与旧版一致 |
| 开炉主按钮 | (0, 276) 636×96 | 与订单框同宽、中心对齐；默认文案“开炉”，选炉具后“开炉 · 分光锤 / 错金錾” |
| 炉具选择大框 | (0, -162) 636×740 | 含标题“选一件炉具（不选就直接开炉）” |
| 5 个选项行 | 596×120，y=60 / -68 / -196 / -324 / -452 | 依次为不带炉具、分光锤、错金錾、官模、风箱；图标均在行内 x=-242，文字左边界均在 -198 |
| 选中标记 | 描边 6px + “已选”@(246, 30 或 0) | 默认在不带炉具行；选炉具后移到对应行，任意时刻仅 1 行带标记 |

### 改炉卡运行时节点

| 场景 | 卡片 | 图标 x（左边缘） | 文字左边缘 | 字号 |
|---|---|---|---|---|
| 三选一（真实核心半血触发） | 620×154，y=163 / -19 / -201 | 三张均 -222（-246） | 三张均 -176 | 24 / 24 / 24 |
| 四选一（上元灯器羁绊） | 620×120，y=196 / 64 / -68 / -200 | 四张均 -222（-246） | 四张均 -176 | 24 / 24 / 24 / 19 |

### 茶吊素材

| 档位 | 字节 | 128px 画布 alpha 边界 | 说明 |
|---|---:|---|---|
| 32px | 970 | — | 与 processed 源逐字节一致 |
| 48px | 1,784 | — | 同上；由 `generate-ware-medium-assets.py` 登记 |
| 64px | 2,742 | — | 同上 |
| 128px | 7,851 | (26, 16) 75×96 | 内容源尺寸 550×703，最长边 96px 居中；96 色 |

新旧对照与同系列对比见 [compare-128.png](evidence/2026-12-15-p08-layout-tea-lift/compare-128.png)。

## 验证结果

| 检查 | 结果 | 证据 |
|---|---|---|
| 专项测试 | PASS：P08 布局 10/10、UI 页面 8/8、P08 空态返回 1/1、对齐与得分 6/6、首页布局 20/20、B09 素材 2/2、P05 布局 2/2，合计 55/55 | [targeted-tests.log](evidence/2026-12-15-p08-layout-tea-lift/logs/targeted-tests.log) |
| 全量测试 | 293/309；16 项既有失败（B01–B03/B06、B11–B18 素材清单/fixture、P16 旧断言、palette-freeze、角色/器物 dry-run），与 rc.33 基线 292/308 完全一致 | [full-tests.log](evidence/2026-12-15-p08-layout-tea-lift/logs/full-tests.log) |
| 架构 / Cocos 兼容 / UI 规格 | PASS | [check-architecture.log](evidence/2026-12-15-p08-layout-tea-lift/logs/check-architecture.log)、[check-cocos-compat.log](evidence/2026-12-15-p08-layout-tea-lift/logs/check-cocos-compat.log)、[check-ui-spec.log](evidence/2026-12-15-p08-layout-tea-lift/logs/check-ui-spec.log) |
| v05 资源校验 | 无 SHA-256 失配、无 tea-lift 报错；仅剩既有 96 条 UI 缺文件与总字节差异 | [validate-v05-assets.log](evidence/2026-12-15-p08-layout-tea-lift/logs/validate-v05-assets.log) |
| 字体覆盖 | 新文案未引入缺字（既有 26 字缺失与本轮无关） | `py -3 scripts/check-font-coverage.py` |
| Web 调试构建 | PASS：`build Task (web-mobile) Finished in (1 min 22 s)` | [web-build.stdout.log](evidence/2026-12-15-p08-layout-tea-lift/logs/web-build.stdout.log) |
| 实跑（真实触摸 + 运行时探针） | PASS：21/21 检查为 true，console error 0、exception 0；不选炉具点开炉进 Round、选分光锤点开炉进 Round、空态两按钮 540×96 | [p08-layout-tea-lift-evidence.json](evidence/2026-12-15-p08-layout-tea-lift/p08-layout-tea-lift-evidence.json)、[runtime-capture.log](evidence/2026-12-15-p08-layout-tea-lift/logs/runtime-capture.log) |
| 视觉人工复核 | PASS：P08 默认/选中分光锤/选中错金錾/空态、P05 渡口订单、P07 茶吊订单说明、P12 三选一/四选一 8 张整页截图逐张检查，无重叠、无截断、选中态清晰、茶吊与 B09 系列一致 | 见下方截图索引 |
| 工作区 validator | MVP 修复 STATUS 两处相对链接后通过；主仓库仅 4 条既有未跟踪魔砖原生文件提示 | [mvp-workspace.log](evidence/2026-12-15-p08-layout-tea-lift/logs/mvp-workspace.log)、[main-workspace.log](evidence/2026-12-15-p08-layout-tea-lift/logs/main-workspace.log) |

### 截图索引（`docs/validation/evidence/2026-12-15-p08-layout-tea-lift/`）

- `01-ferry-orders-tea-lift.png`：渡口订单列表，茶吊新素材与壶钩/缆环/锚链/锚钩同系列。
- `02-ferry-order-intro-tea-lift.png`：茶吊订单说明页大图。
- `03-p08-tool-select-none.png`：P08 默认态——订单框 → 开炉 → 炉具选择大框，不带炉具行带描边与“已选”。
- `04-p08-tool-select-split-hammer.png`：真实触摸选分光锤，主按钮“开炉 · 分光锤”，分光锤行带描边与“已选”。
- `05-p08-tool-select-gold-chisel.png`：改选错金錾，主按钮“开炉 · 错金錾”。
- `06-p08-tool-select-empty.png`：无炉具空态回归（开炉 + 返回同尺寸）。
- `07-p12-choice-three-cards.png`、`08-p12-choice-four-cards.png`：真实打到核心半血的三选一与羁绊四选一，素材列与文字列对齐。

## 发布打包（v0.1.0-rc.34-p08-layout-tea-lift）

| 检查 | 结果 | 证据 |
|---|---|---|
| 抖音 Release 构建 | PASS：`build Task (bytedance-mini-game) Finished in (2 min 3 s)`；退出码 36（既有 Electron 提示） | [bytedance-build.stdout.log](evidence/2026-12-15-p08-layout-tea-lift/logs/bytedance-build.stdout.log) |
| AppID / 分包 / 裁剪 | PASS：AppID `tt92ade4100cde33e202`；分包 `assets/v05/`、`assets/p0/`；自动化接口裁剪成功（包内 `furnaceFireAutomation` 0 处） | [release-prepare.log](evidence/2026-12-15-p08-layout-tea-lift/logs/release-prepare.log)、[release-configure.log](evidence/2026-12-15-p08-layout-tea-lift/logs/release-configure.log)、[release-strip.log](evidence/2026-12-15-p08-layout-tea-lift/logs/release-strip.log) |
| Release 校验 | PASS：2,252 个文件、20,497,926 字节，AppID 正确、主 JS 语法通过、无自动化标记；主 JS SHA-256 `CF662EE95D37211ACC65361B7EA20CB421B69CEE14E6D1A92385967A53942DE6` | [release-validate.log](evidence/2026-12-15-p08-layout-tea-lift/logs/release-validate.log) |
| 新素材进包核对 | PASS：包内 `tea-lift-32/48/64/128` 四张 native PNG 与 `game/assets/v05/formal/b09-scene-wares/` 逐字节一致；主 JS 含 `ToolSelectedFrame` 与 `sys.tool.boxTitle` | 脚本核对 |
| 包体门禁 | PASS：主包 **2,119,977 B** / 限 4,194,304；总包 **20,497,926 B** / 限 20,971,520，余量 473,594 B；`assets/v05` 13,141,538 B、`assets/p0` 5,236,411 B | [package-size.log](evidence/2026-12-15-p08-layout-tea-lift/logs/package-size.log) |
| 归档 | 目录 `builds/v0.1.0-rc.34-p08-layout-tea-lift/`（2,252 个游戏文件 + `manifest.json` + `SHA256SUMS.json`）；压缩包 `builds/v0.1.0-rc.34-p08-layout-tea-lift.zip`，**17,053,743 B**，SHA-256 `793B991A6B66CD0202B8EDD7FA12D73550612B2DAD2CD0B07305F2AB715BFAC3`；zip 完整性测试通过，根目录直接含 `game.js` | [manifest.json](../../builds/v0.1.0-rc.34-p08-layout-tea-lift/manifest.json) |

## 影响范围与边界

- 改动文件：`game/assets/scripts/presentation/GrayboxView.ts`（P08 布局/文案/选中标记）、`game/assets/scripts/data/text.ts`（4 个新键 + 1 处文案）、`game/assets/scripts/data/asset-manifest.ts`（茶吊映射）、`scripts/process-tea-lift.py`（新增）、`scripts/capture-p08-layout-tea-lift.mjs`（新增）；`assets-source/.../asset-batch-20261209/tea-lift-source.png`、`processed/b09/tea-lift-{32,48,64,128}.png`、`processed/b09/manifest.json`；`game/assets/v05/formal/b09-scene-wares/tea-lift-{32,48,64,128}.png` 及 `.meta`；`game/assets/v05/asset-manifest.json`；测试 `tests/p08-tool-select-layout.test.mjs`、`tests/ui-issue-pages.test.mjs`、`tests/b09-scene-wares.test.mjs`；重建的 `game/build/web-mobile/`、`game/build/bytedance-mini-game/`、`game/build/web-mobile-layout/`（本次预览用临时构建目录）；归档 `builds/v0.1.0-rc.34-p08-layout-tea-lift/` 与 `.zip`；主仓库 `focus/batches/B09/`、`focus/source/scripts/process-tea-lift.py`、`focus-assets.json`、`docs/design/2026-12-13-三类重点素材生成说明.html`。
- 未改动：`PixelUI.ts` 按钮工厂与 `CHOICE_CARD_COLUMNS`（沿用同轮已落地的固定列实现）；旧 `game/assets/v05/formal/wares/scene-order-tea-lift.png` 与 `-48.png` 保留未删（游戏已不引用，列为待用户确认的清理候选）；`scripts/generate-ware-medium-assets.py` 仍会为该旧图生成 48px 副本，不影响运行。
- 未做：未生成新抖音原生预览二维码；未在抖音 IDE 重新编译与真机复验；未做 5 人盲测；未提交 Git。`docs/validation/2026-12-15-runtime-asset-usage-report.json` 运行时素材清单为 13:05 快照，未随本轮重新生成（新茶吊与旧茶吊的清单归属待下次清单刷新时更新）。

## 复现

1. 预览茶吊处理：`py -3 scripts/process-tea-lift.py --out-dir <临时目录>`；正式生成：`py -3 scripts/process-tea-lift.py`，再运行 `py -3 scripts/generate-ware-medium-assets.py` 生成 48px 与清单登记；
2. 重建 Web 调试包：`env -u ELECTRON_RUN_AS_NODE CocosCreator.exe --project game --build "platform=web-mobile;debug=true"`；
3. 在 `game/build/web-mobile` 起静态服务（本次用 `_temp/layout-fix/serve.mjs`，端口 8792），启动无头 Chrome（CDP 9235，独立 user-data-dir）；
4. 运行 `node --import ./tests/register-ts-loader.mjs scripts/capture-p08-layout-tea-lift.mjs`，写出 8 张截图与 `p08-layout-tea-lift-evidence.json`；
5. 重新打包：`env -u ELECTRON_RUN_AS_NODE CocosCreator.exe --project game --build "platform=bytedance-mini-game;debug=false"` → `scripts/prepare-bytedance-build.ps1` → `node scripts/configure-v05-subpackages.mjs` → `node scripts/strip-release-automation.mjs` → `scripts/validate-release-build.ps1` → `node scripts/check-package-size.mjs` → 复制到 `builds/v0.1.0-rc.34-p08-layout-tea-lift/`、写 `manifest.json`、`py -3 scripts/write-build-checksums.py builds/v0.1.0-rc.34-p08-layout-tea-lift`、压缩 zip 并生成 `.sha256`。
