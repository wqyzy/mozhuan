---
title: B10/B11 角色与卡牌/落物/道具图标重处理验证（去白边、去残留、等大居中）
status: active
owner: AI
created: 2026-12-15
updated: 2026-12-15
source: B10/B11 批量样张、process-b10/b11 脚本重写、Cocos web-mobile 重建、无头 Chrome 实跑与 Release 打包
tags: [validation, assets, icons, b10, b11, runtime, release]
---

# B10/B11 角色与卡牌/落物/道具图标重处理验证（去白边、去残留、等大居中）

## 结论

用户贴出两张素材清单来源分组的样张截图并反馈“存在同样问题”。经与运行时素材使用清单的分组原图逐一比对：截图 1 是 **B10 角色与顾客**（10 个角色），截图 2 是 **B11 改炉卡、落物与装备道具**（4 张改炉卡 + 2 组落物 + 2 组装备道具，共 14 个逻辑素材）。已重写 B10 脚本并新增 B11 专用脚本，按与 B04/B07–B09 相同的规范重处理：

- **B10（10 个）**：崔掌柜、铁匠学徒、守寺人、阿露、童伯、织坊师傅、老侃、丁九、苏儿、柳仙子；
- **B11（14 个）**：添炭卡、换水卡、封炉卡、请帮手卡、多球落物组、缓时落物、护盾落物、宽板落物、余火球道具组/核心/环绕火星、老火钳道具组/左钳/右钳；
- 全部素材 128px 画布上 alpha 包围盒最长边统一为 **96px**，中心为 (64,64) 或 (63.5,64)；B11 卡牌不再是非方形画布（旧 128×227~241 在 48px 方形图标位被压扁），统一为 128×128 方形画布；
- 旧 B10 v2 按“格内 24px 安全边距”裁剪切掉了 7/10 个角色的道具（崔掌柜右侧炉灶被切约 43px、织坊师傅织机约 42px、学徒锤子约 27px 等），新流程整张样张连通域提取，角色与炉灶/织机/香炉/烟点/流苏均完整保留；
- 旧 B11 残留的卡片边框碎片、圆角角块与纸色白边已清除，火球/黑球/球体上的高光完整保留；
- 32/64/128px 三档全部重出，`processed` 与 `game` 目录逐字节一致，所有 `.meta` uuid 保持不变；
- 重建 `web-mobile` 与抖音 `bytedance-mini-game` Release 并归档为 `v0.1.0-rc.32-b10-b11-icons`；实跑 console error 0、exception 0。

## 问题与根因

| 批次 | 现象 | 根因 |
|---|---|---|
| B10 | 角色被裁切（崔掌柜右侧炉灶、织坊师傅织机、学徒锤子等）；尺寸 116px 与 B04/B07–B09 的 96px 规范不一致 | B10 样张卡片比 5×2 单元格更宽（第 1 张卡片横跨 x≈4..536，超过 499 格宽），旧 v2 脚本按格内 24px 安全边距裁剪（右侧只到 x=475），切掉角色道具；卡片边框线残留的 1–8px 碎点未清洗 |
| B11 | 卡牌素材为 128×227~241 非方形画布，在 48px 方形按钮图标位被拉伸变形；落物/道具保留 112px 高度且带纸色白边、卡片边框碎片与圆角角块；尺寸与中心不统一 | 旧脚本按格 16% 边距裁剪、四角平均去背景（容差 42），未按卡片内缘取框、未清洗圆角角块/边框残留，且直接保留裁切尺寸（只缩不放） |

## 处理方案

### B10（`scripts/process-b10-characters.py` 重写）

1. 整张样张主色作纸色 `(254,249,247)`，从四边 4 邻域漫水，容差 **90**：近白纸底与浅桃色卡片边框（与纸色距离约 70）一并去除；
2. 8 连通域分析：10 个角色各为一个大连通域（≥20000px）；按角色包围盒收集同区域内的小部件（崔掌柜炉火烟点 112px/135px/22px 等）；丢弃卡片边框线上的 46 个 1–8px 碎点；
3. 每个角色按 alpha 包围盒最长边缩放到 96px（最近邻）居中到 128×128 画布，96 色量化；
4. 输出 32/64/128px 到 `processed/b10` 与 `game/assets/v05/formal/b10-characters/`；`.meta` 保留 uuid；更新 `contact-sheet.png` 与 `manifest.json`（v3，新增 `canvasPx/contentTargetPx/paperColor/cleaning/normalization/sourceBox/contentSize/canvasAlphaBox`）；支持 `--out-dir` 预览。

### B11（新增 `scripts/process-b11-assets.py`）

1. 由像素扫描得到卡片边框线以内 3px 的内缘矩形：列 `(43,479)/(530,969)/(1022,1469)/(1521,1960)/(2013,2448)`，行 `(60,805)/(854,1635)`；
2. 样张主色作纸色 `(254,244,232)`，边缘漫水容差 48；
3. 8 连通域清洗：每格固定丢弃 4 个圆角角块（同时贴横竖边且 ≤64px）、噪点与细长贴边残留；每格仅保留主体连通域；
4. **不做纸色空洞透明化**：B11 亮面高光（黑球/火球/球体上的白色亮点）与纸色接近，避免误挖高光；
5. 第 9 格按连通域拆为余火球道具组（全部）、核心（最大连通域 133536px）、环绕火星（其余 2 个连通域）；第 10 格按连通域质心 x 拆为道具组、左钳（51135px）、右钳（55302px）；
6. 每个素材按 alpha 包围盒最长边缩放到 96px 居中到 128×128 方形画布，96 色量化；
7. 输出 32/64/128px 到 `processed/b11` 与 `game/assets/v05/formal/b11/`；`.meta` 保留 uuid；`manifest.json` 保留原 14 个逻辑素材的 `id/label/shape/fallback/derivation/suggestedIntegration/knownGap/mappingCalibration`，更新 `sourceBox`、`files` 的 `width/height/bytes/sha256`，新增清洗与归一字段；支持 `--out-dir` 预览。

## 结果数据

128px 画布 alpha 可见边界（x,y 宽×高）：

| 批次 | 素材 | 源内容尺寸 | 128px alpha 边界 |
|---|---|---|---|
| B10 | 崔掌柜 cui | 499×705 | (30,16) 68×96 |
| B10 | 铁匠学徒 apprentice | 441×714 | (34,16) 59×96 |
| B10 | 守寺人 monastery | 428×697 | (34,16) 59×96 |
| B10 | 阿露 alu | 429×705 | (35,16) 58×96 |
| B10 | 童伯 tongbo | 384×707 | (38,16) 52×96 |
| B10 | 织坊师傅 weaver | 482×721 | (32,16) 64×96 |
| B10 | 老侃 lao-kan | 413×733 | (37,16) 54×96 |
| B10 | 丁九 ding-jiu | 391×737 | (38,16) 51×96 |
| B10 | 苏儿 su-er | 440×722 | (34,16) 59×96 |
| B10 | 柳仙子 liu-xianzi | 439×743 | (35,16) 57×96 |
| B11 | 添炭卡 card-coal | 364×591 | (34,16) 59×96 |
| B11 | 换水卡 card-water | 365×622 | (36,16) 56×96 |
| B11 | 封炉卡 card-seal | 388×627 | (34,16) 59×96 |
| B11 | 请帮手卡 card-helper | 365×622 | (36,16) 56×96 |
| B11 | 多球落物组 drop-multiball | 285×617 | (42,16) 44×96 |
| B11 | 缓时落物 drop-delay | 288×588 | (40,16) 47×96 |
| B11 | 护盾落物 drop-shield | 393×601 | (32,16) 63×96 |
| B11 | 宽板落物 drop-wide | 387×599 | (33,16) 62×96 |
| B11 | 余火球道具组 item-ember-group | 404×523 | (27,16) 74×96 |
| B11 | 余火球道具核心 item-ember-core | 386×505 | (27,16) 73×96 |
| B11 | 余火球环绕火星 item-ember-sparks | 404×169 | (16,44) 96×40 |
| B11 | 老火钳道具组 item-tongs-group | 371×636 | (36,16) 56×96 |
| B11 | 老火钳左钳 item-tongs-left | 210×611 | (47,16) 33×96 |
| B11 | 老火钳右钳 item-tongs-right | 273×617 | (43,16) 42×96 |

新旧对照见 [before-after-b10.png](evidence/2026-12-15-b10-b11-icon-rework/before-after-b10.png) 与 [before-after-b11.png](evidence/2026-12-15-b10-b11-icon-rework/before-after-b11.png)。

## 验证结果

| 检查 | 结果 | 证据 |
|---|---|---|
| 脚本预览（B10 10 个 / B11 14 个） | PASS：B10 58 个连通域中 10 个主体 + 3 个随体部件保留、46 个边框碎点丢弃；B11 每格仅保留主体连通域，圆角角块 4 个/格丢弃，第 9/10 格拆分正确 | [b10-contact-sheet.png](evidence/2026-12-15-b10-b11-icon-rework/b10-contact-sheet.png)、[b11-contact-sheet.png](evidence/2026-12-15-b10-b11-icon-rework/b11-contact-sheet.png) |
| 资源与源文件一致 | PASS：processed 与 game 目录 24×3 档 PNG 逐字节一致，32/64/128 均为方形，`.meta` 配对 | 脚本核对 |
| `.meta` uuid 稳定 | PASS：24 个素材 32/64/128 `.meta` uuid 与重处理前备份一致 | 备份 `_temp/b07-rework/backup/` 对比 |
| Cocos web-mobile 重建 | PASS：`build Task (web-mobile) Finished in (1 min 6 s)`；构建产物 72 张 B10/B11 native PNG 与源文件逐像素一致（mismatch 0、missing 0） | [web-build.stdout.log](evidence/2026-12-15-b10-b11-icon-rework/logs/web-build.stdout.log) |
| 实跑订单说明页 | PASS：崔掌柜 112×112 节点、128 贴图 alpha 68×96，可见 59.5×84px，中心偏移 0，角色与道具完整 | [p07-order-intro-b10.png](evidence/2026-12-15-b10-b11-icon-rework/p07-order-intro-b10.png) |
| 实跑选炉具页 | PASS：崔掌柜 96×96 节点，可见 51×72px，中心偏移 0 | [p08-tool-select-b10.png](evidence/2026-12-15-b10-b11-icon-rework/p08-tool-select-b10.png) |
| 实跑宝箱装备页 | PASS：余火球道具组/老火钳道具组 40×40 节点，可见 23.13×30 / 17.5×30px，中心偏移 0，方形画布保持长宽比不拉伸 | [p06-inventory-b11.png](evidence/2026-12-15-b10-b11-icon-rework/p06-inventory-b11.png) |
| 实跑战斗改炉卡选择页 | PASS：添炭卡/换水卡/封炉卡 48×48 节点，可见 22.13×36 / 21×36 / 22.13×36px，中心偏移 0（封炉/添炭 -0.19px 取整），卡牌保持竖长比例 | [p08-card-choice-b11.png](evidence/2026-12-15-b10-b11-icon-rework/p08-card-choice-b11.png) |
| console error / exception | PASS：0 / 0 | [runtime-evidence.json](evidence/2026-12-15-b10-b11-icon-rework/runtime-evidence.json) |
| 专项测试 | B10 3/3 通过；B07/B08/B09 相关通过；B11-B16 测试与 P16 断言为既有失败（缺 `_temp/b11-b16-report.json` 与旧 P16 断言） | [targeted-tests.log](evidence/2026-12-15-b10-b11-icon-rework/logs/targeted-tests.log) |
| 全量测试 | 285/301；16 项既有失败（B01–B03/B06、B11–B18 素材清单/fixture、P16、palette-freeze、角色/器物 dry-run），与本次无关 | [full-tests.log](evidence/2026-12-15-b10-b11-icon-rework/logs/full-tests.log) |
| 架构 / Cocos 兼容 / UI 规格 | PASS | [check-architecture.log](evidence/2026-12-15-b10-b11-icon-rework/logs/check-architecture.log)、[check-cocos-compat.log](evidence/2026-12-15-b10-b11-icon-rework/logs/check-cocos-compat.log)、[check-ui-spec.log](evidence/2026-12-15-b10-b11-icon-rework/logs/check-ui-spec.log) |
| v05 资源校验 | 无 SHA-256 失配；仅剩既有 96 条 UI 缺文件与总字节差异 | [validate-v05-assets.log](evidence/2026-12-15-b10-b11-icon-rework/logs/validate-v05-assets.log) |
| 工作区 validator | MVP 通过；主仓库仅 4 条既有未跟踪魔砖原生文件提示 | [mvp-workspace.log](evidence/2026-12-15-b10-b11-icon-rework/logs/mvp-workspace.log)、[main-workspace.log](evidence/2026-12-15-b10-b11-icon-rework/logs/main-workspace.log) |
| 运行时素材使用清单同步 | PASS：重跑 06/07 后 1009 张、observed 116 / unseen-registered 297 / unseen-bundled 596 不变，B10/B11 缩略图更新 | `docs/validation/2026-12-15-runtime-asset-usage-report.json` |
| 主仓库展示包同步 | PASS：`current-20261213/focus/batches/B10/processed`（30 个 PNG）、`source/processed-manifest.json`、`source/contact-sheet.png`、`source/scripts/process-b10-characters.py`、`characters/b10-characters/`（30 PNG + manifest + contact-sheet）、`focus-assets.json` 与 `docs/design/2026-12-13-三类重点素材生成说明.html` 内嵌 DATA 已同步；B11 不在主仓库 focus 展示包内 | 核对脚本 |

## 发布打包（v0.1.0-rc.32-b10-b11-icons）

| 检查 | 结果 | 证据 |
|---|---|---|
| 抖音 Release 构建 | PASS：`build Task (bytedance-mini-game) Finished in (46 s)`；退出码 36（既有 Electron 提示） | [bytedance-build.stdout.log](evidence/2026-12-15-b10-b11-icon-rework/logs/bytedance-build.stdout.log) |
| AppID / 分包 / 裁剪 | PASS：AppID `tt92ade4100cde33e202`；分包 `assets/v05/`、`assets/p0/`；自动化接口裁剪成功 | [release-prepare.log](evidence/2026-12-15-b10-b11-icon-rework/logs/release-prepare.log)、[release-configure.log](evidence/2026-12-15-b10-b11-icon-rework/logs/release-configure.log)、[release-strip.log](evidence/2026-12-15-b10-b11-icon-rework/logs/release-strip.log) |
| Release 校验 | PASS：2,244 个文件、20,474,974 字节，AppID 正确、主 JS 语法通过、无自动化标记；主 JS SHA-256 `477FD4A753C6A10CAF38D9B9E8ACA15A3257693AE798726ADC36FA01E79EC4EB` | [release-validate.log](evidence/2026-12-15-b10-b11-icon-rework/logs/release-validate.log) |
| 新素材进包核对 | PASS：Release 包内 72 张 B10/B11 native PNG（24×3 档）与 game 新素材逐像素一致（mismatch 0、missing 0） | 脚本核对 |
| 包体门禁 | PASS：主包 **2,117,887 B** / 限 4,194,304；总包 **20,474,974 B** / 限 20,971,520，余量 496,546 B；`assets/v05` 13,120,676 B、`assets/p0` 5,236,411 B | [package-size.log](evidence/2026-12-15-b10-b11-icon-rework/logs/package-size.log) |
| 归档 | 目录 `builds/v0.1.0-rc.32-b10-b11-icons/`（2,244 个游戏文件 + manifest + SHA256SUMS）；压缩包 `builds/v0.1.0-rc.32-b10-b11-icons.zip`，**17,031,577 B**，SHA-256 `394CEE53107BCA9A4994CFBC77932D475BAB199C54C0117D07D7614B291BA02E`；zip 完整性测试通过，根目录直接含 `game.js` | [manifest.json](../../builds/v0.1.0-rc.32-b10-b11-icons/manifest.json) |

## 影响范围与边界

- 改动文件：`scripts/process-b10-characters.py`（重写）、`scripts/process-b11-assets.py`（新增）；`assets-source/.../processed/b10|b11/`；`game/assets/v05/formal/b10-characters/`、`game/assets/v05/formal/b11/`（各 3 档 PNG，`.meta` 仅保留未重写）；重建的 `game/build/web-mobile/`、`game/build/bytedance-mini-game/`；归档 `builds/v0.1.0-rc.32-b10-b11-icons/` 与 `.zip`；主仓库 `current-20261213/focus/batches/B10/`、`focus/source/scripts/process-b10-characters.py`、`focus-assets.json`、`characters/b10-characters/`、`docs/design/2026-12-13-三类重点素材生成说明.html`。
- 未改动：`GrayboxView.ts`、`asset-manifest.ts`、任何 `.meta` uuid、`formal/wares`（渡口茶吊仍为旧图）、B12/B13–B18 等其他批次素材。
- 未做：未生成新抖音原生预览二维码，未在抖音 IDE 重新编译与真机复验；B11 缓时落物（钟形样张）/宽板落物（木箱样张）的语义缺口为既有问题，本次仅修复图像质量。

## 复现

1. 预览：`py -3 scripts/process-b10-characters.py --out-dir <临时目录>`、`py -3 scripts/process-b11-assets.py --out-dir <临时目录>`；
2. 正式生成：依次运行上述两个脚本（保留已有 `.meta`）；
3. 重建 Web 调试包：`env -u ELECTRON_RUN_AS_NODE CocosCreator.exe --project game --build "platform=web-mobile;debug=true"`；
4. 启动 `http.server` 指向 `game/build/web-mobile`（8781）与无头 Chrome（CDP 9333），运行 `_temp/b07-rework/capture-b10-b11-icons.mjs` 复核 `runtime-evidence.json` 与截图；
5. 重新打包：`env -u ELECTRON_RUN_AS_NODE CocosCreator.exe --project game --build "platform=bytedance-mini-game;debug=false"` → `scripts/prepare-bytedance-build.ps1` → `node scripts/configure-v05-subpackages.mjs` → `node scripts/strip-release-automation.mjs` → `scripts/validate-release-build.ps1` → `node scripts/check-package-size.mjs` → 复制到 `builds/v0.1.0-rc.32-b10-b11-icons/`、写 `manifest.json`、`py -3 scripts/write-build-checksums.py builds/v0.1.0-rc.32-b10-b11-icons`、压缩 zip 并生成 `.sha256`。
