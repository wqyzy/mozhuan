---
title: 2026-12-19 基线测试修复与“加载但未使用”素材盘点验证记录（含最新构建重跑取证）
status: active
owner: AI
created: 2026-12-19
updated: 2026-12-19
source: 用户 2026-12-19 提问（12 项既有基线测试失败原因与处理；基于最新构建实跑整理当前加载但不使用的素材并判断是否清理）
tags: [validation, tests, assets, cleanup, runtime-trace, furnace-fire]
---

# 2026-12-19 基线测试修复与“加载但未使用”素材盘点

> **后续进展（2026-12-19）**：本文是清理前的盘点快照。用户随后上传《素材清理反馈-2026-12-19.json》并确认执行清理，已先备份再删除 878 张图片及其 meta；另新增皮肤大图预览卡。清理与预览卡的最终状态、证据与影响见 [2026-12-19 反馈清理与皮肤大图预览卡验证记录](2026-12-19-cleanup-feedback-and-skin-preview-validation.md)。

## 结论

1. **12 项基线失败不是游戏缺陷，而是测试仍在读取 2026-12-14 已按用户确认删除的过程产物**：`processed/b02`、`processed/b15`、`processed/b17` 切割副本与 `_temp/*-report.json`、`_temp/ui-v3-palette/palette.json` 已不存在。已把 4 个测试文件改为直接核对**当前游戏侧正式素材、TS 映射、保留批次的 manifest 哈希、像素/尺寸/最近邻 meta**，并移除测试在 `_temp` 写报告的副作用；`palette-freeze` 保留 80 色与色卡哈希校验，去掉对已清理候选文件的依赖。**全量自动测试现为 407 项全部通过（407/407，0 失败）**。
2. **已按用户要求重建当前最新 Web 调试包并重跑素材实跑取证（2026-12-19）**，不再沿用 12-15 旧快照：构建 `platform=web-mobile;debug=true` 成功（14 秒），在 390×844@2x 无头 Chrome 中实跑 61 个检查点、29 场战斗、57 张截图、0 报错/0 异常。取证文件见 [2026-12-19 运行时素材取证](evidence/2026-12-19-runtime-asset-trace/README.md)。
3. **“加载但未使用”盘点结果（以 12-19 实跑为准）**：按当前 `V05_RESOURCE_PATHS` 启动加载口径（483 个资源 id、391 个非动画帧 id、**372 张唯一图片、7.76 MB**）对账：**实跑确认在用 153 张 / 4.28 MB**；**实跑未见但仍加载 219 张 / 3.48 MB**。分四级（本轮未删除任何文件，需用户确认后执行；`fx-paddle-perfect` 已按用户核对结果由“在用”改为第三类保留，见下）：
   - 第一类·明确冗余、建议清理（高置信）：**116 张 / 2,052,313 B（约 1.96 MB）**，以旧 B02 面板 1.38 MB、旧 B01 场景卡横幅 0.22 MB、旧选砖阵/新手提示图 0.09 MB、旧 UI 九宫格/试装版、B03/B06/B12 旧贴图、旧 d02 战斗背景、停用爆闪星为主。
   - 第二类·很可能冗余、建议实跑复核后清理：**68 张 / 1,034,663 B（约 0.99 MB）**，以 B01 四张旧背景 0.70 MB、16 张未调用的核心动画雪碧图、B13 特效、B15 图鉴/皮肤、B16 通用界面、B11 旧整组装备图标等为主。
   - 第三类·暂不清理：**34 张 / 170,768 B**，含真实状态图（user-full pressed/disabled、宝箱打开态）、B17/B18 特定技能/旧皮肤特效、B11 落物、B14 横幅/结算底图、A03 旧挡板皮肤帧，以及 **`v05.fx.paddle-perfect`（代码有引用但节点从未激活、游戏内不显示，属待修复缺陷，保留素材待修）**。
   - 第四类·保留：**1 张 / 221,271 B**（第二十七轮新增 A12 新挡板皮肤帧，自动实跑未装备新皮肤所以未见；其余 37 张 12-15 后新增素材本次均已实跑观察到）。
4. **用户核对时发现并纠正 1 项误判**：`v05.fx.paddle-perfect` 在取样中只进入 `frames`（`Sprite.spriteFrame` setter）而从未进入 `visible`；检查代码（`GrayboxView.ts` 第 1212/4884 行）与运行时探针确认 `paddlePerfectSprite` 创建后一直 `active=false`，**游戏内从不显示**。因此该图不是“在用”，已改为第三类保留（待修复缺陷），并补充 4 件炉具图标在铺子列表中的实机截图（[确认截图目录](evidence/2026-12-19-asset-confirm-shots/README.md)）。
5. **与 12-15 旧快照相比**：12-19 实跑**首次看见 51 张**（37 张为 12-15 后新增：标题/书法、新皮肤包球/挡板图标、砖块/核心贴图、新炉具、茶吊等；14 张为旧素材：旧 B17 球 6、旧 B18 挡板皮肤图标 4、帮工卡、按下态按钮、老阚与织坊师傅头像）；**12-15 曾出现但 12-19 未出现 11 张 / 122,588 B**（旧选砖阵 3、旧新手提示 3、旧整组装备图 2、护盾特效 1、旧票券选中态 1、`fx-paddle-perfect` 1）。其中旧选砖阵页已移除、新手提示已改纯文字，因此这 6 张转入第一类建议清理；旧球/挡板皮肤图标在 12-19 的宝箱装备页被观察到，**避免了按 12-15 快照误删旧皮肤**；`fx-paddle-perfect` 经核对是被隐藏节点的旧误报（见结论第 4 条），已转入第三类保留。
5. **执行边界**：删除素材会同时影响 `asset-manifest.ts`/`asset-bundles-*.ts` 登记、Cocos 分包体积和多个资产测试，必须“先改登记与测试 → 删游戏文件与 `.meta` → 重建 Web/抖音包 → 重新实跑与包体门禁”。本轮只交付清单与判断，不改 `V05_RESOURCE_PATHS`、不删除素材、不重建发布包、未上传/提审、未提交 Git。

**证据边界**：本轮实跑是 **web-mobile 调试包在无头 Chrome 中的真实运行采样**，**不是物理手机真机**；自动路线未进入选砖阵（官方模具已移除）、未装备新挡板皮肤（A12 未实跑显示）、成功结算在 180 秒内未打完。若清理涉及第三类或上线前复核，仍需真机自测。另取样器对 `Texture2D` 手工构造的 `SpriteFrame` 存在 `visible` 纹理 uuid 映射漏报：`skin-pack` 4 张砖块贴图与 `core-fireball-256` 已由代码路径（`drawBrick`/`drawV05Core`）、战斗 `activeAssetIds` 与运行时探针（[probe-sprites.json](evidence/2026-12-19-runtime-asset-trace/probe-sprites.json)，0 加载失败）确认在用，已计入“在用”。

## 一、12 项基线失败根因与修复

| 失败测试文件 | 失败项（改前） | 直接原因 | 处理方式（本轮） |
| --- | --- | --- | --- |
| [b01-b06-assets.test.mjs](../../tests/b01-b06-assets.test.mjs) | B02 两项 + 全局计数 | 读取 `processed/b02/manifest.json`；该切割副本已于 2026-12-14 按用户确认清理（仅保留原始批次样张） | B01/B03/B06 保留原 manifest 全量校验；B02 改为直接核对游戏侧 10 个面板 × 4 尺寸 = 40 张 PNG 的尺寸/色数/alpha/最近邻 meta/uuid 唯一，并断言原始 `B02-batch-sheet.png` 仍在；移除测试向 `_temp` 写报告 |
| [b11-b16-assets.test.mjs](../../tests/b11-b16-assets.test.mjs) | 模块加载即失败 | 顶部读取已随 `_temp` 清理的 `_temp/b11-b16-report.json`；且 `processed/b15` 也已在 12-14 清理 | 去掉 `_temp` 报告依赖；由 `B11_B16_RESOURCE_PATHS` 推导 55 个 id / 168 张 PNG，逐张核对尺寸（按保留 manifest 宽高）、最近邻 meta、唯一 uuid；保留批次（b11/b13/b14/b16）继续核对 manifest 哈希/源副本/裁剪框；b15 改为核对原始样张并记录清理状态 |
| [b17-b18-assets.test.mjs](../../tests/b17-b18-assets.test.mjs) | 7 个子项 + 退出钩子 | 依赖 `processed/b17/manifest.json`、`processed/b18/manifest.json`（b18 已无完整 manifest）、`_temp/b17-b18-report.json`；`process.on("exit")` 还会回写该临时报告 | 由 TS 模块与游戏侧文件核对 20 个 id / 60 张 32/64/128 PNG 的尺寸、透明通道、色数 ≤96、最近邻 meta 与唯一 uuid；补充 12-14 清理状态断言；删除临时报告与退出回写钩子 |
| [palette-freeze.test.mjs](../../tests/palette-freeze.test.mjs) | 模块加载即失败 | 顶部与第 2 用例读取已随 `_temp` 清理的 `_temp/ui-v3-palette/palette.json` | 保留 80 色/23 个必需色冻结校验、色板脚本固定色板校验、`--check-palette` 与量化器行为校验；第 2 用例改为校验冻结记录中的候选哈希格式与 `palette-80.png` 色卡哈希 |

- 改前全量 403 项 391 通过、12 项失败；改后测试结构有调整（合并重复断言、移除报告回写），全量 **407 项全部通过**。业务断言范围未缩减：游戏侧 PNG 尺寸/色数/alpha/meta/哈希、TS 映射与回退、色板冻结与量化器行为均有覆盖。
- 这些失败属于 R69；已同步更新风险登记表状态（见 `docs/project/risk-register.md`）。

## 二、“加载但未使用”素材盘点（2026-12-19 实跑）

### 2.1 口径与总数

- **加载口径**：`AssetCatalog.loadResources()` 遍历 `V05_RESOURCE_PATHS`，跳过 `v05.A01.0` 这类动画单帧 id（`/^v05\.[AB]\d+\.\d+$/`），其余 id 全部在启动时用 `bundle.load` 预载。盘点时登记 483 个 id → 391 个非单帧 id（含 3 个字体 id）→ **372 张唯一图片**（约 7.76 MB）；2026-12-19 已按用户确认清理 92 个动画单帧 id/文件，现登记 391 个 id，逐帧 SpriteFrame 由雪碧图在运行时切出。`P0_RESOURCE_PATHS` 不参与 `AssetCatalog` 启动加载。
- **实跑口径**：2026-12-19 最新构建在无头 Chrome（390×844@2x）实跑：61 检查点、29 场战斗、57 张截图、0 报错；`observed` 以屏显贴图/`activeAssetIds`/探针为准。取样器 `frames` 里的 `Sprite.spriteFrame` setter 对隐藏节点也会记录，不能直接当作“可见”；`v05.fx.paddle-perfect` 已按此纠正（见结论第 4 条）。
- **对账结果**：

| 分类 | 图片数 | 磁盘字节 | 说明 |
| --- | ---: | ---: | --- |
| 12-19 实跑确认在用 | 153 | 4,280,400 B（4.28 MB） | 含 12-19 首次观察到的标题/书法、新皮肤图标、新炉具、茶吊、旧皮肤图标等 |
| 12-19 实跑未见 · 仍登记启动加载 | 219 | 3,478,015 B（3.48 MB） | 本轮重点：启动会加载但不显示；下分四类（含修正后的 `fx-paddle-perfect`） |
| **合计** | **372** | **7,759,415 B（7.76 MB）** | — |

- 另有 **直接不加载（仅进包）678 张 / 4,591,548 B（约 4.38 MB）**（按 12-19 重建包 `assets/v05`、`p0`、`resources`、`main` 的 bundle 配置与当前登记表对账；原 770 张 / 4.70 MB 中的 92 张动画单帧已按用户确认清理，备份与验证见 [清理与挡板缩略图验证记录](2026-12-19-asset-cleanup-paddle-icons-validation.md)）：
  - v05 仅进包未登记 607 张 / 3,531,977 B（含旧版素材、未登记 32/64 等尺寸变体、旧背景等）；
  - 旧 p0 回退包 71 张 / 1,059,571 B。
  这些不计入“加载但未使用”，已在交互式判断清单中单独成类供用户勾选（默认“待定”），清理可减包体但需同步测试/分包配置。

### 2.2 第一类：明确冗余，建议清理（高置信）— 116 张 / 2,052,313 B

| 分组 | 张数 | 字节 | 清理理由 |
| --- | ---: | ---: | --- |
| 旧 B02 面板（`b02/panel-*`、`ticket-*` 720w 等） | 11 | 1,383,843 | `makePanel` 默认用 `v05.ui.v3.*` 并重定向到 user-full 页面包；B02 面板两轮实跑 0 使用，单张 720w 达 92–204 KB |
| 旧 B01 场景卡横幅 880×280 | 5 | 216,578 | 场景大厅实跑用 `v05.bg.scene.*` 720×1280 场景图裁切，880×280 横幅无渲染引用 |
| B14 旧选砖阵/新手提示图（layout-* / tutorial-*） | 6 | 90,145 | 2026-12-16 已移除官方模具选砖阵页，新手提示改为纯文字；12-19 实跑未见 |
| B06 HUD 条贴图（10）与 B03 旧按钮（10） | 20 | 148,537 | HUD 由 Graphics 代码绘制；按钮统一经 `v05.ui.v3.button.*` → user-full 按钮包，两轮实跑未见 |
| B12 战斗贴图（ball/paddle/brick/core/boss） | 10 | 60,975 | 砖/球/核心为代码绘制 + 第二十六轮 `skin-pack` 贴图，两轮实跑未见 |
| 旧 `v05.bg.battle` 背景 d02 | 1 | 57,571 | `drawBackground` 对战斗背景走代码绘制并提前返回，该精灵不会显示 |
| 旧基础 UI / 九宫格（`ui/c0*` 24 张 + `ui/v3` 22 张） | 46 | 45,504 | 被页面级 user-full 体系替换；`resolveUserUiAssetId` 把 v3 id 固定重定向到 user-full，原图只加载不显示 |
| 用户 UI user-pilot 试装版 | 8 | 26,420 | `resolveUserUiAssetId` 把 `v05.ui.pilot.*` 固定映射到 user-full，试装版原图不再渲染 |
| 旧票券底图 `formal/ui/art-001_ticket-*` | 6 | 11,534 | `ticket.wide.*` 已重定向到 user-full 票券，`ticket.tall.*` 实跑未见 |
| 已停用精品/神品爆闪星（`star-premium-*`、`stars-premium-128`） | 3 | 11,206 | 2026-12-15 确认统一改用普通星，爆闪星停用 |
| **合计** | **116** | **2,052,313** | 约 1.96 MB；多为 UI 包切换、皮肤替换、页面移除后的旧底图 |

### 2.3 第二类：很可能冗余，建议一轮实跑复核后清理 — 68 张 / 1,034,663 B

| 分组 | 张数 | 字节 | 说明与需确认点 |
| --- | ---: | ---: | --- |
| B01 四张旧背景（`shop-interior`、`town-atlas`、`lantern-street-day`、`chapter-transition`） | 4 | 701,669 | 两轮实跑均未见；当前剧情/商店用 `storefront`、`art-005/006`，场景大厅用夜景+其他场景图；确认无旧剧情分支后清理 |
| 未调用核心动画雪碧图（A01、A04–A11、B01–B07；A02/A03/A12 除外） | 16 | 81,133 | 当前战斗只用 A02/A03/A12 与代码绘制；确认无动画调用后清理（A09 24.9 KB、B06 23.7 KB） |
| B13 粒子/特效贴图 | 10 | 72,942 | 两轮实跑未见；当前打击/白热/超载等特效以代码绘制为主 |
| B15 图鉴/皮肤贴图 | 10 | 64,975 | 图鉴全解锁实跑未见（现图鉴走 B07/B10/skin-pack） |
| B16 设置/标题/分享/通用界面 | 11 | 52,037 | 设置图标已重定向 user-full 按钮；分享卡/标题章/空态图需确认分享与异常态是否使用 |
| B11 旧整组/拆分装备图标（`item-*`） | 6 | 23,442 | 现宝箱装备页使用独立皮肤图标（12-19 已观察到独立图标），旧整组/左右拆分图两轮未见 |
| badges-b05 旧状态/星组/名牌 | 4 | 13,601 | `status-locked/complete`、`stars-standard`、`nameplate`：两轮实跑未见 |
| B07 `core-furnace-128`、icons `calendar/record/map`、B10 丁九头像、B09 `ware-blank` 128/48 | 8 | 29,864 | 旧炼器核心、旧入口图标、未出现在当前 25 单的顾客、器物空槽图；确认无分支页面使用后清理 |
| **合计** | **68** | **1,034,663** | 约 0.99 MB；建议下一轮构建实跑（或真机自测）确认后清理 |

### 2.4 第三类：暂不清理（状态资源 / 旧皮肤 / 未覆盖流程 / 待修复缺陷）— 34 张 / 170,768 B

| 分组 | 张数 | 字节 | 不清理理由 |
| --- | ---: | ---: | --- |
| user-full 按钮/票券的 pressed/disabled/locked 状态 | 12 | 37,132 | 真实交互状态；自动化点击未停留采样，不能按“未见”判无用 |
| B17 技能特效图（split/echo-combo/first-shield/ball-trail-aura） | 4 | 35,714 | 特定技能/特效状态可能使用，12-19 自动路线未触发 |
| B14 章节/灯会横幅与成功/失败结算底图 | 4 | 27,550 | 可能只在章节通关、旧结算或特殊横幅路径出现；12-19 成功结算 180 秒未打完，未覆盖该后段 |
| B18 旧挡板皮肤图标 2 张 + 宽板/回弹/护盾特效 3 张 + `fx-paddle-perfect` | 6 | 29,638 | 旧皮肤图标/特效在特定装备或战斗事件可能使用；`fx-paddle-perfect` 代码有引用但 `paddlePerfectSprite.node.active` 从未设为 true，游戏内不显示，属待修复缺陷（保留素材，修复后即用） |
| B11 落物图标 `drop-*` | 4 | 21,054 | 掉落道具状态在自动实跑未触发（代码有引用），暂保留待复测 |
| 核心动画 A03 旧挡板皮肤帧 | 1 | 10,617 | 当前代码对旧挡板皮肤仍在使用（第二十七轮保留 8 帧）；自动实跑用默认外观未触发 |
| 宝箱打开态 3 张（bronze/silver/gold open） | 3 | 9,063 | 已领取宝箱切换 open 态，属真实状态资源（实跑未回订单页复查） |
| **合计** | **34** | **170,768** | 约 0.17 MB；删除风险高于收益，保留 |

### 2.5 第四类：保留 — 1 张 / 221,271 B

| 分组 | 张数 | 字节 | 状态 |
| --- | ---: | ---: | --- |
| A12 新挡板皮肤帧雪碧图（`v05/core/A12/sprite-sheet.png`） | 1 | 221,271 | 第二十七轮新增 10 帧新挡板皮肤；装备新挡板时使用，自动路线未装备新皮肤所以未见，保留 |

> 其余 37 张 12-15 后新增素材（标题/书法 2、新皮肤包 25、茶吊 2、新炉具 4、新球/挡板图标 4）在 12-19 实跑中均已观察到，计入“在用”。

### 2.6 清理执行建议（待用户确认后另行开工）

1. **先确认范围**：建议只先执行第一类 116 张（1.96 MB）；第二类待一轮最新构建实跑/真机确认后再动；第三/四类不动。
2. **改登记**：逐项从 `game/assets/scripts/data/asset-manifest.ts`、`asset-bundles-b01-b06.ts`、`asset-bundles-b11-b16.ts`、`asset-bundles-b17-b18.ts`、`ui-*-manifest.ts` 移除对应 id 与回退映射；同步清理仍引用这些 id 的死代码（如 `showLayoutSelect`）。
3. **同步测试**：更新 `tests/b01-b06-assets.test.mjs`、`tests/b11-b16-assets.test.mjs`、`tests/ui-ninepatch.test.mjs`、`tests/user-ui-*.test.mjs` 等仍断言旧图存在/数量的用例；补一条“登记 id 均有磁盘文件、磁盘正式素材均有登记”的双向检查。
4. **删文件与证据**：删除 `game/assets/v05/...` 对应 PNG 与 `.meta`（不删 `assets-source` 原始素材与台账），同步 `assets-source/asset-register.md`、相关交付清单/构建校验和。
5. **重建与验收**：重建 `web-mobile` 与 `bytedance-mini-game`，跑全量测试 + 静态门禁 + 新一轮 390×844 实跑截图/console 0，核对主包/总包体积与 `validate-release-build.ps1`；不自动上传或提审。

## 三、本轮验证结果

| 检查 | 结果 | 说明 |
| --- | --- | --- |
| 全量自动测试 | **407 项 407 通过、0 失败** | `node --import ./tests/register-ts-loader.mjs --test tests/*.test.mjs`；改前 403 项 391 通过/12 失败 |
| 架构检查 | ok | `node scripts/check-architecture.mjs`，errors 0 |
| UI 规格检查 | PASS | `node scripts/check-ui-spec.mjs`，23 个必需 v3 色，6 个文件无表外色 |
| Cocos 兼容检查 | ok | `node scripts/check-cocos-compat.mjs`，ok=true |
| 工作区校验 | 通过 | `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/validate-workspace.ps1`：`ok=true`（42 个必需目录、127 个必需文件、15 个允许根目录，`checked_at 2026-12-19T10:31:58+08:00`） |
| Web 调试构建（本轮重跑） | 通过 | `CocosCreator.exe --project game --build "platform=web-mobile;debug=true"`，`build Task (web-mobile) Finished in (14 s)`；exit 36 为已知默认参数提示 |
| 运行时素材实跑（本轮重跑） | 通过 | 61 检查点、29 场战斗、57 截图、console error 0、exception 0；见 [trace README](evidence/2026-12-19-runtime-asset-trace/README.md) |
| TypeScript 检查 | 未重跑（本轮未改游戏 TS 代码） | 上一轮同代码树检查 exit 0 |

## 四、未解决与边界

- 本轮实跑是 web-mobile 调试包在无头 Chrome 中采样，不是物理手机真机；若要按真机最终确认，仍需用户真机自测。
- 自动路线未进入选砖阵（已移除）、未装备新挡板皮肤（A12 未显示）、成功结算 180 秒内未打完；相关第三类素材因此保留，第二类建议下一轮实跑复核后再清理。
- 本轮未删除任何素材、未改 `V05_RESOURCE_PATHS` 与游戏代码；清理动作需用户确认后另开任务执行。
- **新发现待修缺陷**：`v05.fx.paddle-perfect` 的节点 `paddlePerfectSprite` 从未激活（`GrayboxView.ts` 约 1212 行创建为 `active=false`，约 4884 行仅设置贴图未设 `active=true`），导致完美/命中光环在游戏里不显示；已现场截图与探针记录于 [确认截图目录](evidence/2026-12-19-asset-confirm-shots/README.md)。是否修复（补一行激活并重建复验）待用户确认。
- 直接不加载的 678 张 / 4.38 MB（v05 未登记 607、旧 p0 回退包 71）已纳入交互式判断清单单独成类，默认待定；其清理属于包体瘦身专项，需同步测试/分包配置。动画单帧 92 张已清理（见 [清理验证记录](2026-12-19-asset-cleanup-paddle-icons-validation.md)）。
- 本轮改动（4 个测试文件、文档/证据、新 trace 证据目录）留在工作树，未提交 Git、未推送；构建产生的 `game/build`、`game/library` 等为忽略目录。

## 五、证据入口

- **交互式素材判断清单（单文件 3.07 MB，1050 张带缩略图，可分类勾选并导出反馈；92 张动画单帧清理后已重生成）**：[2026-12-19-素材使用与清理判断清单.html](../design/2026-12-19-素材使用与清理判断清单.html)
  - 判断数据：[asset-review-data.json](evidence/2026-12-19-unused-asset-audit/asset-review-data.json)；生成脚本：[08-render-unused-assets-review.py](../../scripts/asset-inventory/08-render-unused-assets-review.py)
- 用户核对截图（4 件炉具在铺子列表的位置、`fx-paddle-perfect` 命中瞬间无光环的现场证据）：[2026-12-19 素材核对截图说明](evidence/2026-12-19-asset-confirm-shots/README.md)
- 最新实跑取证：[2026-12-19 运行时素材取证说明](evidence/2026-12-19-runtime-asset-trace/README.md)、[runtime-asset-trace-v2.json](evidence/2026-12-19-runtime-asset-trace/runtime-asset-trace-v2.json)、[精灵探针 probe-sprites.json](evidence/2026-12-19-runtime-asset-trace/probe-sprites.json)
- 完整清单（219 条未在用文件，含分类/分组/字节/资源 id/理由）：[evidence/2026-12-19-unused-asset-audit/unused-assets.csv](evidence/2026-12-19-unused-asset-audit/unused-assets.csv)
- 汇总与新旧变化数据：[evidence/2026-12-19-unused-asset-audit/summary.json](evidence/2026-12-19-unused-asset-audit/summary.json)
- 12-15 旧快照（对比用）：[2026-12-15 运行时素材使用清单](2026-12-15-runtime-asset-usage-report.md)、[runtime-asset-usage-report.json](2026-12-15-runtime-asset-usage-report.json)
- 2026-12-14 清理依据：[b02/b15/b17/b12/b18 清理清单](2026-12-14-b02-b15-b17-b12-b18-cleanup-manifest.json)
- 项目记录：[STATUS.md](../project/STATUS.md)、[decision-log.md](../project/decision-log.md)、[risk-register.md](../project/risk-register.md)
