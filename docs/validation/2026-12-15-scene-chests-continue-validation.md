---
title: 三档宝箱素材接入与订单结算“继续 / 返回首页”验证
status: active
owner: AI
created: 2026-12-15
updated: 2026-12-15
source: 用户 2026-12-15 要求生成青铜/白银/黄金关闭与打开六张宝箱素材并接入订单页，同时把订单结算选项改为“继续 / 返回首页”；Cocos Creator 3.8.8 Web/抖音 Release 构建与真实触摸实跑
tags: [validation, chest, assets, settlement, navigation, ui, release]
---

# 三档宝箱素材接入与订单结算“继续 / 返回首页”验证

## 结论

**已完成并接入游戏。** 订单页原来的三个同款圆形宝箱图标，换成青铜、白银、黄金三档各“关闭 / 打开”两张的像素宝箱，共六张；三档阈值仍为 375 / 450 / 500 场景总分。场景订单结算页（成功与失败）底部操作改为 **继续 / 返回首页**；点“继续”回到本场景订单列表，可点其他订单，也可再点刚完成的订单重玩本单；点“返回首页”保持原有首页。

- 真实触摸实跑 **12 / 12 通过**，console error 0、exception 0，12 张 390×844 DPR2 截图已逐张人工检查。
- 专项测试 **45 / 45 通过**；TypeScript、架构、Cocos 兼容、UI 规格均通过。
- 全量测试 **287 / 300 通过**；13 项失败与改前基线逐项一致，均为已有素材 fixture、旧 `palette-freeze` 快照或旧 P16 UI 断言，不是本轮引入。
- 抖音小游戏 Release 已重建并校验通过，归档为 `v0.1.0-rc.30-scene-chests`；主包 2,118,042 B、总包 20,631,943 B，余量约 340 KB。

## 1. 六张宝箱素材

素材由新增脚本 `scripts/generate-scene-chest-assets.py` 以 72×60 逻辑像素网格手工绘制，4 倍最近邻放大到 **288×240 RGBA 透明 PNG**；统一深色外轮廓、木纹面板、金属包边、铆钉、把手、锁孔与宝石。三档的金属与木质配色分别区分，打开态为抬起的箱盖、暖色宝箱内光与金币／宝石，关闭态为合盖加锁。

| 档位 | 解锁分数 | 关闭态 | 打开态 |
|---|---:|---|---|
| 青铜（暖棕铜件、深木、青绿宝石） | 375 | `scene-chest-bronze-closed.png` | `scene-chest-bronze-open.png` |
| 白银（冷银蓝金属、靛蓝木、冰蓝宝石） | 450 | `scene-chest-silver-closed.png` | `scene-chest-silver-open.png` |
| 黄金（亮金金属、绛红木、红宝石） | 500 | `scene-chest-gold-closed.png` | `scene-chest-gold-open.png` |

- 游戏资源：`game/assets/v05/formal/chests-b19/`，6 张 PNG（合计 16,797 字节）与 6 个 `.meta`，并新增 `chests-b19.meta` 目录元数据；纹理为 nearest、clamp、启用 Alpha，贴图 UUID 引用与图像 UUID 一致。
- 原始母版与来源：`assets-source/furnace-fire/ui/scene-chests-20261215/`，含六张同哈希母版、`contact-sheet.png`（三行×两列六图总览）、`manifest.json`（逻辑网格、倍率、字节与像素 SHA-256）。
- 资源表：`game/assets/scripts/data/asset-manifest.ts` 注册 `v05.ui.chest.{bronze|silver|gold}.{closed|open}` 六个 ID。
- 自动校验：`tests/scene-chest-assets.test.mjs` 解码 PNG，校验 RGBA、透明四角、Alpha 覆盖、4×4 块严格同色（无抗锯齿）、关闭/打开差异、三档色相差异、母版与游戏副本逐字节一致及 `.meta` 纹理 UUID。
- [六张素材总览](evidence/2026-12-15-scene-chests-continue/contact-sheet.png)

## 2. 订单页展示与状态

`GrayboxView.ts` 的 P05 订单页现在直接显示三张大宝箱（每档 86×72 设计像素），对应下方 104×26 设计像素状态牌：

| 状态 | 宝箱图 | 明暗 | 状态牌 | 可点区域 |
|---|---|---|---|---|
| 未解锁 | 关闭态 | 0.6 透明度压暗 | 棕色牌：`375 分解锁` / `450 分解锁` / `500 分解锁` | 无 |
| 已解锁未打开 | 关闭态 | 原色 | 亮铜色牌：`点击打开` | 宝箱本体与状态牌都可点 |
| 已打开 | 打开态 | 原色 | 纸色牌：`已打开` | 无（不可重复领取） |

- 右上进度文案由“宝箱 x/3”改为“已打开 x/3”，与“解锁”和“已领取”区分开。
- 真实触摸验证：点数 400 的青铜状态牌“点击打开”成功打开青铜箱，存档写入 `lantern-street:375`，画面切到青铜打开态，进度变为“已打开 1/3”；点数 500 时依次点开三个宝箱，切换为青铜/白银/黄金三张打开态，进度“已打开 3/3”。
- 宝箱奖励文字改到底部按钮下方，不再遮住宝箱图案；失败结算说明同步改为“场景进度未推进，可继续选择订单。”，订单说明与新手引导的失败提示也同步为“再试一次”，不再说“立即重打”。
- 布局：宝箱区 `x=25, y=466, w=86, h=72, stepX=112`；下方操作按钮 `y=570, h=40`，最后一张订单卡与宝箱、状态牌与按钮之间均留有空隙。P05 布局与热区回归测试通过。
- [三档全部未解锁](evidence/2026-12-15-scene-chests-continue/pages/01-orders-all-locked.png) · [青铜可打开](evidence/2026-12-15-scene-chests-continue/pages/02-orders-bronze-ready.png) · [青铜已打开](evidence/2026-12-15-scene-chests-continue/pages/03-orders-bronze-open.png) · [三档关闭待开](evidence/2026-12-15-scene-chests-continue/pages/04-orders-all-unlocked-closed.png) · [三档全部打开](evidence/2026-12-15-scene-chests-continue/pages/05-orders-all-open.png)

## 3. 订单结算改为“继续 / 返回首页”

`showSettlement` 的场景订单分支（成功与失败）不再出现“重玩本单”“立即重打”或“返回首页作为主按钮”：

- 主按钮 **继续**（`OPEN_SCENE_ORDERS`，sceneId 取当前 `order.sceneId`）回到本场景订单页。即使通关最后一单后场景进度已指向下一场景，也仍回到刚刚完成的场景订单页，能继续选其他单或重玩本单。
- 次按钮 **返回首页**（`BACK_TO_SHOP`）保持原有行为，回到“开始营业”首页。
- 顶部“分享成绩”保留，未改分享逻辑。

真实触摸验收覆盖：

1. 第一单成功后结算按钮为“分享成绩 / 继续 / 返回首页”，点“继续”进入灯市街订单页，第一单显示“已交货”、第二单显示“当前可接”。[成功结算](evidence/2026-12-15-scene-chests-continue/pages/06-settlement-success.png) · [继续后订单页](evidence/2026-12-15-scene-chests-continue/pages/07-orders-after-continue.png)
2. 在订单页真实点第二张票券进入第 2 单说明（灯架）；再回订单页真实点已交货的第 1 单，进入灯钩说明页，并显示“已完成订单可重玩刷新纪录”。[选其他订单](evidence/2026-12-15-scene-chests-continue/pages/08-order-intro-other.png) · [重玩已交货订单](evidence/2026-12-15-scene-chests-continue/pages/09-order-intro-replay.png)
3. 成功结算点“返回首页”回到原有首页“开始营业”。[返回首页](evidence/2026-12-15-scene-chests-continue/pages/10-home-after-return.png)
4. 失败结算同样只有“分享成绩 / 继续 / 返回首页”，说明文案已更新；点“继续”回到订单页，第 1 单仍“当前可接”。[失败结算](evidence/2026-12-15-scene-chests-continue/pages/11-settlement-fail.png) · [失败后继续](evidence/2026-12-15-scene-chests-continue/pages/12-orders-after-fail-continue.png)

## 4. 验证结果

| 检查 | 结果 | 证据 |
|---|---|---|
| 宝箱素材解码 / 透明 / 4× 像素 / 元数据 | **4 / 4 新增测试通过** | [专项与相关测试日志](evidence/2026-12-15-scene-chests-continue/logs/targeted-tests.log) |
| 宝箱/结算/资源相关专项 | **45 / 45 通过** | [targeted-tests.log](evidence/2026-12-15-scene-chests-continue/logs/targeted-tests.log) |
| 全量测试 | **287 / 300 通过**；13 项为改前既有失败 | [full-tests.log](evidence/2026-12-15-scene-chests-continue/logs/full-tests.log) |
| TypeScript 严格检查 | 通过（空错误输出） | [typecheck.log](evidence/2026-12-15-scene-chests-continue/logs/typecheck.log) |
| 架构 / Cocos 兼容 / UI 规格 | 均通过 | [architecture.log](evidence/2026-12-15-scene-chests-continue/logs/architecture.log)、[cocos-compat.log](evidence/2026-12-15-scene-chests-continue/logs/cocos-compat.log)、[ui-spec.log](evidence/2026-12-15-scene-chests-continue/logs/ui-spec.log) |
| 真实页面触摸验收 | **12 / 12 通过**，console error 0、exception 0 | [runtime-capture.log](evidence/2026-12-15-scene-chests-continue/logs/runtime-capture.log)、[runtime-evidence.json](evidence/2026-12-15-scene-chests-continue/runtime-evidence.json) |
| 工作区 validator | 主仓库与 MVP 工作树均通过 | [main-workspace.log](evidence/2026-12-15-scene-chests-continue/logs/main-workspace.log)、[mvp-workspace.log](evidence/2026-12-15-scene-chests-continue/logs/mvp-workspace.log) |
| 人工逐屏视觉检查 | 通过：三档可区分、锁定压暗、状态牌可读、奖励不遮宝箱、按钮不重叠、失败文案与按钮一致 | [12 张截图索引](evidence/2026-12-15-scene-chests-continue/README.md) |

**已知既有失败（与改前基线 282/295 的 13 项一致）：** B01–B06 旧素材 fixture 若干、B11–B16 资源测试、B17/B18 60 图来源与哈希检查、`palette-freeze` 缺失旧快照、`display-sizes` 中的旧 P16 断言。新增/修改的测试均通过。

## 5. Web 与抖音 Release 构建

| 检查 | 结果 | 证据 |
|---|---|---|
| Web 调试构建 | `build Task (web-mobile) Finished`；Chrome 158、390×844、DPR2 实跑通过 | [web-build.stdout.log](evidence/2026-12-15-scene-chests-continue/logs/web-build.stdout.log) |
| 抖音 Release 构建 | `build Task (bytedance-mini-game) Finished in (24 s)`；退出码 36（既有 Electron 提示） | [bytedance-build.stdout.log](evidence/2026-12-15-scene-chests-continue/logs/bytedance-build.stdout.log) |
| 正式 AppID | `tt92ade4100cde33e202` | [release-prepare.log](evidence/2026-12-15-scene-chests-continue/logs/release-prepare.log) |
| 分包配置 | `assets/v05/`、`assets/p0/` | [release-configure.log](evidence/2026-12-15-scene-chests-continue/logs/release-configure.log) |
| 自动化接口裁剪 | 成功 | [release-strip.log](evidence/2026-12-15-scene-chests-continue/logs/release-strip.log) |
| Release 校验 | 通过：2,244 个文件，20,631,943 字节，AppID 正确、主 JS 语法通过、无自动化标记 | [release-validate.log](evidence/2026-12-15-scene-chests-continue/logs/release-validate.log) |
| 包体门禁 | 通过：主包 **2,118,042 B** / 限 4,194,304；总包 **20,631,943 B** / 限 20,971,520，余量 339,577 B | [package-size.log](evidence/2026-12-15-scene-chests-continue/logs/package-size.log) |

- 主 JS SHA-256：`3D9A3E52841A9556112FD6051757E5ECD1DB6337E6630F6155853CBBC45CAEBD`。
- 分包：`assets/v05` 13,277,490 B；`assets/p0` 5,236,411 B。相较 12 月 15 日上午的 rc.29，新增 12 个文件（6 PNG + 6 `.meta`），总包增加约 19.9 KB。
- 归档目录：`builds/v0.1.0-rc.30-scene-chests/`（2,244 个游戏文件 + manifest + SHA256SUMS）；压缩包：`builds/v0.1.0-rc.30-scene-chests.zip`，**17,201,145 B**，SHA-256 `9B149B3A003587911F9767468DFE7DAA28C0B955D920CEF2639C9987EC1F24B0`。zip 完整性测试通过，根目录直接含 `game.js`。
- 归档清单：[manifest.json](../../builds/v0.1.0-rc.30-scene-chests/manifest.json)；校验清单 2,245 条（2,244 个包文件 + manifest.json）。

## 6. 边界与未解决问题

- 验证环境为 Cocos Web 无头 Chrome 158（390×844 CSS、DPR2 真实触摸事件）与 Release 产物静态校验；**没有生成新的抖音原生预览二维码**，真机触摸、清晰度、异形屏、音频/生命周期、30 分钟稳定性与 5 人盲测仍待复验。
- 三档宝箱仍按既有规则绑定 375 / 450 / 500 场景总分；奖励抽取概率、保底计数、装备和碎片逻辑未改。
- 全量测试 13 项既有失败未在本轮修复，不把它们算作通过。
- 包体总大小距抖音上限余量约 340 KB，后续继续加素材前需评估压缩或清理。

## 7. 证据入口

- [本轮证据目录说明](evidence/2026-12-15-scene-chests-continue/README.md)
- [六张素材总览](evidence/2026-12-15-scene-chests-continue/contact-sheet.png)
- [运行证据 JSON](evidence/2026-12-15-scene-chests-continue/runtime-evidence.json)
- [发布归档 manifest](../../builds/v0.1.0-rc.30-scene-chests/manifest.json)
- [项目当前状态](../project/STATUS.md)
