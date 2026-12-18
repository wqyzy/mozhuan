---
title: B05 星星素材重处理与精品/神品统一改用普通星验证
status: active
owner: AI
created: 2026-12-15
updated: 2026-12-15
source: B05 批量样张星星格、process-b05-stars.py、GrayboxView 星级样式修改、Cocos web-mobile 实跑与 Release 打包
tags: [validation, assets, stars, b05, runtime, release]
---

# B05 星星素材重处理与精品/神品统一改用普通星验证

## 结论

用户反馈“星星素材也需要重新处理，不要精品/神品点亮星，全部替换成普通星星点亮或者未点亮。普通星星素材有问题，要重新处理”。截图对应 B05 星星格（普通点亮星 + 普通未点亮星）与运行时素材清单中的“精品/神品点亮星”“普通未点亮星”卡片。已完成：

- **UI 统一普通星**：`GrayboxView.makeStarRating` 去掉 `premium` 样式分支，P16 场景结算与旧结算页（两处调用）无论粗品/良品/精品/神品全部使用 `v05.ui.badge.star.standard.filled` / `.empty`，不再引用 `star.premium.*`；发布包主 JS 中 `star.premium` 仅剩资源清单路径字符串，无样式调用；
- **普通星重处理**：从 B05 卡片内缘重新提取普通点亮星（金色五角星）与普通未点亮星（白色填充 + 深色描边），修复旧版白星右侧被切、白色填充被漫水删除只剩残缺描边与白边的问题；剥离深色描边外侧浅色抗锯齿/投影残留（903 / 773 px），两颗星统一归一为最长边 96px 居中到 128×128 方形画布；
- **精品/神品爆闪星退役**：`stars-premium`、`star-premium-filled`、`star-premium-empty` 文件替换为普通星别名（与普通星逐字节相同），清单标签标注“沿用普通星”，不再保留爆闪星图案；原有资源 ID 与 `.meta` uuid 保持不变，兼容现有清单与测试；
- 主仓库 B05 focus 展示包（18 个星星 PNG、清单、总览、脚本、`focus-assets.json`、展示页内嵌数据）同步更新；
- 重建 `web-mobile` 与抖音 Release 并归档为 `v0.1.0-rc.33-stars`；实跑 P16 结算全部为普通星节点，console error 0、exception 0。

## 问题与根因

| 现象 | 根因 |
|---|---|
| 普通未点亮星只剩残缺深色描边，带白色锯齿/白边；深色底上出现白圈 | 旧 `process-b05-badges.py` 按格 16% 边距裁剪（右界 x=420），而白星实际延伸到 x≈450，右侧被切；再用四角平均 + 容差 82 漫水，白色填充与纸色接近（色距约 15.6）被一起删掉，只剩不完整描边与混色边 |
| 普通点亮星边缘带米白边 | 四角平均取色与容差 82 留下纸色/投影混色像素；未按最长边统一归一，且旧 `fit_asset` 只缩不放（星组素材只有 37×18 内容） |
| 精品/神品显示爆闪星 | `GrayboxView.ts` 两处 `makeStarRating` 在 `grade === "fine" || "divine"` 时传 `"premium"` 样式，加载 `star-premium-filled` 爆闪星 |

## 处理方案

### 1. UI（`game/assets/scripts/presentation/GrayboxView.ts`）

- 删除 `makeStarRating` 的 `style: "standard" | "premium"` 参数，`assetIds` 固定为 `"v05.ui.badge.star.standard." + (index < safeCount ? "filled" : "empty")`；
- P16 场景结算（y=174）与旧结算（y=505）两处调用去掉 premium 三元表达式，全部使用普通星。

### 2. 素材（新增 `scripts/process-b05-stars.py`，支持 `--out-dir` 预览）

1. 取 B05 第 6 格卡片内缘 `(60, 898, 474, 1552)`（旧 16% 框右侧只到 420，切到白星）；
2. 样张主色 `(254,247,245)` 作纸色，边缘 4 邻域漫水，容差 **16**（纸色与白星填充色距约 12.8–15.6，但白星被深色描边封闭，填充不会被误删）；
3. 8 连通域清洗：丢弃 `<64px` 噪点与圆角角块，保留 2 个星形连通域（金色点亮星 16432px、白星 13046px）；
4. `strip_light_fringe`：迭代剥离与透明相邻且亮度 `>110` 的浅色边缘像素（点亮星 903px、未点亮星 773px、星组 1676px），去掉深色底上的白圈；
5. 每个素材按 alpha 包围盒最长边缩放到 96px 居中到 128×128 方形画布，96 色量化；
6. 输出 32/64/128px 到 `processed/b05` 与 `game/assets/v05/formal/badges-b05/`；`.meta` 已存在则保留 uuid；
7. 精品/神品资源 ID 写成普通星别名：
   - `star-standard-filled` = 普通点亮星；`star-standard-empty` = 普通未点亮星；`stars-standard` = 两颗普通星组合；
   - `star-premium-filled` / `star-premium-empty` / `stars-premium` 与对应普通星逐字节一致；
8. 更新 `processed/b05/manifest.json`（保留其他 8 个素材条目，更新 18 个星星条目的尺寸/字节/来源/派生说明，新增 `starsReprocess` 说明）与 `contact-sheet.png`。

## 结果数据

| 素材 | 128px alpha 边界 (x,y 宽×高) | 说明 |
|---|---|---|
| star-standard-filled | (16,17) 96×93 | 普通点亮星（金色五角星，深色描边，无浅色边） |
| star-standard-empty | (16,19) 96×90 | 普通未点亮星（白色填充 + 深色描边，完整无缺口） |
| stars-standard | (16,43) 96×42 | 两颗普通星组合，等大并排 |
| star-premium-filled | (16,17) 96×93 | 普通点亮星别名（爆闪星退役） |
| star-premium-empty | (16,19) 96×90 | 普通未点亮星别名 |
| stars-premium | (16,43) 96×42 | 普通星组别名 |

新旧对照见 [before-after-stars.png](evidence/2026-12-15-b05-stars-rework/before-after-stars.png)，新总览见 [b05-contact-sheet.png](evidence/2026-12-15-b05-stars-rework/b05-contact-sheet.png)。

## 验证结果

| 检查 | 结果 | 证据 |
|---|---|---|
| 脚本预览（6 个星星资源） | PASS：保留 2 个星形连通域，丢弃 9 个噪点与 2 个圆角角块；浅色边缘剥离 903/773px；三组资源 alpha 边界均 96px 居中 | 脚本统计、[b05-contact-sheet.png](evidence/2026-12-15-b05-stars-rework/b05-contact-sheet.png) |
| 资源与源文件一致 / `.meta` uuid 稳定 | PASS：processed 与 game 目录 6×3 档 PNG 逐字节一致，32/64/128 均为方形，6 个素材 3 档 `.meta` uuid 与重处理前一致 | 备份 `_temp/b07-rework/backup/game-b05/` 对比 |
| Cocos web-mobile 重建 | PASS：`build Task (web-mobile) Finished in (50 s)`；构建产物 18 张星星 native PNG 与源文件逐像素一致（mismatch 0、missing 0） | [web-build.stdout.log](evidence/2026-12-15-b05-stars-rework/logs/web-build.stdout.log) |
| 实跑 P16 结算（自然对局） | PASS：4 颗星均为 `asset:v05.ui.badge.star.standard.filled`，无 premium 节点；节点 24×24，可见 18×17.44px，中心偏移 (0,-0.09) | [p16-settlement-natural.png](evidence/2026-12-15-b05-stars-rework/p16-settlement-natural.png)、[runtime-evidence.json](evidence/2026-12-15-b05-stars-rework/runtime-evidence.json) |
| 实跑 P16 结算（神品/精品） | PASS：divine 4 颗普通点亮星、fine 3 亮 1 未亮，均为 `star.standard.*`，0 个 premium 节点 | [p16-settlement-divine.png](evidence/2026-12-15-b05-stars-rework/p16-settlement-divine.png)、[p16-settlement-fine.png](evidence/2026-12-15-b05-stars-rework/p16-settlement-fine.png) |
| 实跑 P16 结算（良品/粗品失败） | PASS：good 2 亮 2 未亮、coarse 1 亮 3 未亮；未点亮星为完整白星 + 深色描边，可见 18×16.88px，中心偏移 0 | [p16-settlement-good.png](evidence/2026-12-15-b05-stars-rework/p16-settlement-good.png)、[p16-settlement-coarse.png](evidence/2026-12-15-b05-stars-rework/p16-settlement-coarse.png) |
| console error / exception | PASS：0 / 0 | [runtime-evidence.json](evidence/2026-12-15-b05-stars-rework/runtime-evidence.json) |
| 专项测试 | B05 3/3 通过、ui-issue-pages 通过；P16 布局旧断言为既有失败 | [targeted-tests.log](evidence/2026-12-15-b05-stars-rework/logs/targeted-tests.log) |
| 全量测试 | 292/308；16 项既有失败（B01–B03/B06、B11–B18 素材 fixture/清单、P16 旧断言、palette-freeze、角色/器物 dry-run），与本次无关 | [full-tests.log](evidence/2026-12-15-b05-stars-rework/logs/full-tests.log) |
| 架构 / Cocos 兼容 / UI 规格 | PASS | [check-architecture.log](evidence/2026-12-15-b05-stars-rework/logs/check-architecture.log)、[check-cocos-compat.log](evidence/2026-12-15-b05-stars-rework/logs/check-cocos-compat.log)、[check-ui-spec.log](evidence/2026-12-15-b05-stars-rework/logs/check-ui-spec.log) |
| v05 资源校验 | 无 SHA-256 失配；仅剩既有 96 条 UI 缺文件与总字节差异 | [validate-v05-assets.log](evidence/2026-12-15-b05-stars-rework/logs/validate-v05-assets.log) |
| 工作区 validator | MVP 通过；主仓库仅 4 条既有未跟踪魔砖原生文件提示 | [mvp-workspace.log](evidence/2026-12-15-b05-stars-rework/logs/mvp-workspace.log)、[main-workspace.log](evidence/2026-12-15-b05-stars-rework/logs/main-workspace.log) |
| 运行时素材使用清单同步 | 重跑 06/07：`star-premium-filled-128` 变为 unseen-registered，`star-standard-filled-128` observed（P16 失败/成功），`star-standard-empty-128` observed（P16 失败）；observed 116→115（因精品/神品不再使用爆闪星，普通星原本已 observed）；trace 中 51 处 premium 星键按实跑证据重映射为普通点亮星并写入 `meta.starStyleRemap` 说明 | `docs/validation/2026-12-15-runtime-asset-usage-report.json` |
| 主仓库展示包同步 | PASS：`focus/batches/B05/processed` 18 个星星 PNG、`source/processed-manifest.json`、`source/contact-sheet.png`、`source/scripts/process-b05-stars.py`、`focus-assets.json` 与展示页内嵌 DATA 已同步 | 核对脚本 |

## 发布打包（v0.1.0-rc.33-stars）

| 检查 | 结果 | 证据 |
|---|---|---|
| 抖音 Release 构建 | PASS：`build Task (bytedance-mini-game) Finished in (1 min 10 s)`；退出码 36（既有 Electron 提示） | [bytedance-build.stdout.log](evidence/2026-12-15-b05-stars-rework/logs/bytedance-build.stdout.log) |
| AppID / 分包 / 裁剪 | PASS：AppID `tt92ade4100cde33e202`；分包 `assets/v05/`、`assets/p0/`；自动化接口裁剪成功 | [release-prepare.log](evidence/2026-12-15-b05-stars-rework/logs/release-prepare.log)、[release-configure.log](evidence/2026-12-15-b05-stars-rework/logs/release-configure.log)、[release-strip.log](evidence/2026-12-15-b05-stars-rework/logs/release-strip.log) |
| Release 校验 | PASS：2,244 个文件、20,482,786 字节；AppID 正确、主 JS 语法通过、无自动化标记；主 JS SHA-256 `025190B29594A464D3DB8FA74D49376508C5F35174EF5D7AD73297AC8BE85A2C` | [release-validate.log](evidence/2026-12-15-b05-stars-rework/logs/release-validate.log) |
| 新素材进包核对 | PASS：Release 包内 18 张星星 native PNG 与 game 新素材逐像素一致（mismatch 0、missing 0） | 脚本核对 |
| 包体门禁 | PASS：主包 **2,119,557 B** / 限 4,194,304；总包 **20,482,786 B** / 限 20,971,520，余量 488,734 B；`assets/v05` 13,126,818 B、`assets/p0` 5,236,411 B | [package-size.log](evidence/2026-12-15-b05-stars-rework/logs/package-size.log) |
| 归档 | 目录 `builds/v0.1.0-rc.33-stars/`（2,244 个游戏文件 + manifest + SHA256SUMS）；压缩包 `builds/v0.1.0-rc.33-stars.zip`，**17,037,928 B**，SHA-256 `E5BDDE56432864D6F5F24A7D101BA214522B473C8EC764DFF78E249E95CE0B47`；zip 完整性测试通过，根目录直接含 `game.js` | [manifest.json](../../builds/v0.1.0-rc.33-stars/manifest.json) |

## 影响范围与边界

- 改动文件：`scripts/process-b05-stars.py`（新增）；`game/assets/scripts/presentation/GrayboxView.ts`（星级样式，3 处）；`assets-source/.../processed/b05/` 与 `game/assets/v05/formal/badges-b05/` 的 6 个星星素材 ×3 档 PNG（`.meta` 仅保留未重写）、`processed/b05/manifest.json`、`contact-sheet.png`；重建的 `game/build/web-mobile/`、`game/build/bytedance-mini-game/`；归档 `builds/v0.1.0-rc.33-stars/` 与 `.zip`；主仓库 `focus/batches/B05/`、`focus/source/scripts/process-b05-stars.py`、`focus-assets.json`、`docs/design/2026-12-13-三类重点素材生成说明.html`；运行时素材使用清单 trace 的星键重映射与重生成的报告。
- 未改动：`asset-manifest.ts`（保留 premium 资源 ID 与别名映射）、`tests/b05-badges.test.mjs`（仍验证 14 个资源存在）、其他 B05 徽章/状态签/名牌素材、其他批次素材。
- 并发说明：本次操作期间工作树出现另一并发任务的茶吊（`tea-lift`）与 UI 对齐取证改动（约 21:57 之后），不属于本次星星任务；`v0.1.0-rc.33-stars` 于 21:56 构建，不包含 21:57 之后出现的茶吊新文件。
- 未做：未生成新抖音原生预览二维码，未在抖音 IDE 重新编译与真机复验。

## 复现

1. 预览：`py -3 scripts/process-b05-stars.py --out-dir <临时目录>`；
2. 正式生成：`py -3 scripts/process-b05-stars.py`；
3. 重建 Web 调试包：`env -u ELECTRON_RUN_AS_NODE CocosCreator.exe --project game --build "platform=web-mobile;debug=true"`；
4. 启动 `http.server` 指向 `game/build/web-mobile`（8781）与无头 Chrome（CDP 9333），运行 `_temp/b07-rework/capture-b05-stars.mjs` 复核 P16 结算星级节点与截图；
5. 重新打包：`env -u ELECTRON_RUN_AS_NODE CocosCreator.exe --project game --build "platform=bytedance-mini-game;debug=false"` → `scripts/prepare-bytedance-build.ps1` → `node scripts/configure-v05-subpackages.mjs` → `node scripts/strip-release-automation.mjs` → `scripts/validate-release-build.ps1` → `node scripts/check-package-size.mjs` → 归档 `builds/v0.1.0-rc.33-stars/`、写 `manifest.json`、`py -3 scripts/write-build-checksums.py builds/v0.1.0-rc.33-stars`、压缩 zip 并生成 `.sha256`。
