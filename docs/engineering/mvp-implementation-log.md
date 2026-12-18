---
title: MVP 开发记录与文件管理约定
status: active
owner: AI
created: 2026-12-01
updated: 2026-12-08
source: MVP 开发蓝图、feature/mvp-framework 工作树与当前实施进度
tags: [engineering, mvp, implementation, workflow, file-management]
---

# MVP 开发记录与文件管理约定

## 1. 独立工作树

- MVP 代码工作树：`D:/ccproject/douyin-minigame-competition-mvp`
- MVP 分支：`feature/mvp-framework`
- 起点：`feature/graybox-wip` 的 `c0329c5`
- 调研文档分支：`docs/mvp-research-20261201`，提交 `9f27b1c`
- MVP 检查点：`feature/mvp-framework` 提交 `9348f2e`，标签 `mvp-vertical-slice-v0.1`，已推送 origin
- 调研文档与 MVP 代码分开保存，后续合并由主集成者按顺序处理。

## 2. 文件所有权

| 路径 | 职责 | 写入规则 |
|---|---|---|
| `game/assets/scripts/core` | 纯 TypeScript 规则、模拟、存档 | 不依赖 Cocos/tt |
| `game/assets/scripts/data` | 订单、炉具、卡牌、文本配置 | 只放数据与 schema |
| `game/assets/scripts/services` | 平台端口与抖音/本地实现 | 唯一允许接触 tt/game 的层 |
| `game/assets/scripts/presentation` | Cocos 绘制、UI、输入适配 | 只消费 snapshot/renderState |
| `game/assets/scripts/runtime` | 组装与生命周期 | 保持薄，不写玩法规则 |
| `tests` | 引擎外自动测试 | 每个契约必须有反例 |
| `docs/engineering` | 架构与开发记录 | 不改写历史决策 |
| `docs/validation` | 验证证据 | 记录环境、步骤、结果、路径 |
| `builds` | 可提交构建 | 只存里程碑产物 |
| `_temp` | 临时文件 | 不进入正式交付 |

## 3. 当前实现策略

- 保留 `model.ts`、`geometry.ts`、`random.ts` 的纯 TS 内核。
- 将 657 行 `GrayboxGame.ts` 拆为模拟内核、Cocos View、平台服务、配置与存档。
- 首个垂直切片已验证灯钩订单；本轮补齐 5 个 P0 订单的完整 UI 流程、4 炉具购买与选择、章节进度、图鉴、羁绊第四卡和两阶段 Boss 展示。
- 运行时屏幕固定为 Shop / OrderSelect / OrderIntro / ToolSelect / LayoutSelect / Round / Settlement / Codex；结算后统一回铺子。
- 继续使用代码绘制与程序化音频，不新增 Prefab、场景或外部素材，保持单写入者。
- 剧本未完成部分不阻塞：文本使用稳定 ID 和占位符，后续只替换 `data/text.ts`。

## 4. 验收门禁

1. Node 核心测试与契约测试通过。
2. core 不导入 cc/tt，services 不反向依赖 presentation。
3. 失败必为粗品；NaN/负基价被拒绝或清洗。
4. 90/120 秒、Choice 3 秒、2.5 秒发球有测试。
5. 2HP 砖碰撞去重，同 seed 同输入结果一致。
6. 存档损坏可回退、旧 schema 可迁移、roundId 幂等。
7. Cocos 构建、抖音编译、预览与真机冒烟有证据。
8. 主包/总包按真实产物重新测量。
9. 5 个 P0 订单按序解锁、已清订单可重玩；未解锁订单与未购买炉具必须被运行时拒绝。
10. 接单铺垫、工具选择、官模布局、战斗、结算归因与一句交付/失败余韵均为必经流程。
11. 三灯器集齐后结算提示羁绊解锁，下一局 START_ROUND 必须携带 `extraCardIds: ["ask-help"]`。
12. BossIntro/Boss 必须读取 `bossPhase`、`bossHp`、`bossMaxHp`，阶段 1 护盾与阶段 2 核心 HP 可读。
13. 素材未就绪时由 `data/asset-manifest.ts` 记录稳定 ID、代码/程序占位和未来路径，不得阻塞 Node 测试或运行。

## 5. 当前进度

- [x] 建立独立工作树与分支。
- [x] 保存调研文档到独立分支。
- [x] 读完 WIP 代码与当前剧情/文本基线。
- [x] 运行现有 6 项核心测试，全部通过。
- [x] 完成纯 TS 模拟内核与契约测试。
- [x] 完成配置校验、存档与平台适配。
- [x] 完成 Cocos 表现层与运行时集成。
- [x] 首个垂直切片 Node 统一测试 39/39 通过，架构门禁通过。
- [x] 完整 MVP 集成后 Node 统一测试 55/55 通过，架构、Cocos 兼容与 TypeScript 门禁通过。
- [x] Cocos Debug/Release 构建与抖音编译通过。
- [x] 真实坐标点击完成铺子→订单→战斗流程。
- [x] 灯钩订单固定种子 2026-12-01，83.617 秒清完，神品 18 炉钱。
- [x] Release 主包 1,851,273 字节，低于 4MiB。
- [x] 修复挡板触摸：Cocos input 单例 + 手动坐标换算；Release 滑动后挡板 X 0→280。
- [x] 归档证据并更新验证记录。
- [x] 补齐铺子→订单选择→接单铺垫→工具选择→官模布局→战斗→结算→铺子完整流程。
- [x] 接入 campaign v3、炉钱购买、章节进度、图鉴与上元灯器自动解锁。
- [x] 接入 Boss 阶段快照、核心 HP 与羁绊第四张“请帮手”。
- [x] 自动化 API 扩展为 getScreen/getSaveData/selectOrder/confirmOrder/selectTool/unlockTool/showCodex/backToShop/startOrder/chooseCard/returnToShop/simulate。
- [x] 内存 Cocos 桩流程探针 12/12 通过：屏幕顺序、锁定拒绝、结算、章节、炉钱、图鉴返回。
- [x] 内存 Cocos 桩集成探针 7/7 通过：购买官模、布局开战、羁绊结算提示、ask-help 注入、BossIntro/Boss/核心击破结算。
- [x] 全项目 TypeScript strict noEmit 通过；core/services 类型基线已修正。
- [x] Cocos Release 构建、抖音编译与新增 `.meta` 生成完成。
- [x] 固定种子全章节探针完成：5 订单全部 clear，章节完成，上元灯器解锁，后续改炉 4 选 1。
- [x] 修复 Cocos Set 展开编译问题，并新增 `scripts/check-cocos-compat.mjs` 回归门禁。
- [x] 核心规则修复：多球末球才扣血、0.8 秒重生、炭屏 12 秒、掉落 6 砖保底/上限 2/10 秒寿命、增益暂停与 activeBuffs 快照；65/65 测试通过。
- [x] 白热超载：炉热积攒、8 秒穿透/提速/双倍分数/双倍掉落；砖阵扩容至 40–50 块；75/75 测试通过。
- [x] 评审整改：竖直死循环、Boss 阶段/计时、炉具矩阵、卡牌代价、QuickStart、HUD/砖型、触控/安全区、质量文案、重开/设置/分享、账本上限；82/82 测试通过。
- [x] Release 硬化：真实 AppID、自动化 API 缺席、构建 SHA-256 与 v0.1.0-rc.1 归档。
- [x] 场景订单制：5 场景 25 单、场景轮播、失败重打、完成重玩、场景解锁与 v6 存档。
- [x] 场景宝箱与道具：375/450/500 阈值、概率、5/15 保底、碎片兑换、双装备槽与练习模式。
- [x] 战斗降噪：深色工作台、静态砖块、18px 余火球、3 节点拖尾、80 粒子上限与舒适/强烈反馈。
- [x] 短引导、首单交互提示、25 件器物图鉴与 25 组场景订单素材。
- [x] 121/121 Node 测试、TypeScript、架构、Cocos 兼容、Debug/Release 构建、包体与 26 张 Web 截图。
- [x] Release 归档 `v0.1.0-rc.10-scene-orders-final`，主包 2,038,208 字节、总包 7,332,368 字节。
- [ ] 抖音 IDE QA 复测、iOS/Android 真机矩阵、30 分钟稳定性、20 次前后台切换与 5 人盲测。

## 6. 验证证据

- [MVP 垂直切片验证记录](../validation/2026-12-01-mvp-vertical-slice-validation.md)
- [MVP 候选版验证记录](../validation/2026-12-01-mvp-candidate-validation.md)
- [候选版证据目录](../validation/evidence/2026-12-01-mvp-candidate/)
- [核心规则修复验证记录](../validation/2026-12-01-core-rules-repair-validation.md)
- [规则修复证据目录](../validation/evidence/2026-12-01-core-rules-repair/)
- [体验升级验证记录](../validation/2026-12-02-mvp-experience-upgrade-validation.md)
- [评审整改验证记录](../validation/2026-12-02-mvp-remediation-validation.md)
- [整改证据目录](../validation/evidence/2026-12-02-mvp-remediation/)
- [场景订单制验证](../validation/2026-12-08-scene-orders-validation.md)
- [场景订单制证据目录](../validation/evidence/2026-12-08-scene-orders/)

## 7. 已知边界

- 本轮不宣称已完成真机性能或完整设备矩阵。
- 不把 Node 自动探针结果替代真人试玩。
- 不直接复制无明确许可证的 GitHub 代码或素材。
- 构建产物只保留里程碑版本，临时日志放 `_temp`。

## 8. 剧情与素材使用现状

### 剧情

- 已使用：作品名《炉火不熄》、首章订单“灯钩”、顾客“崔上元”的 ID、图鉴 ID `denggou`、羁绊 ID `shangyuan-lamps`。
- 已使用文本：首屏标题、今日目标、余火 HUD、结算标题/价格/归因、铺子日常台词等稳定文本 ID。
- 尚未使用：完整章节剧情、角色小传、地点、器物志长文本；当前只使用首章 5 个 P0 订单的来由、目标、交付与失败余韵。
- 接单铺垫与工具选择已成为必经界面；文本全部通过 `data/text.ts` 稳定 ID 引用。
- 图鉴展示 5 件器物的完整火纹/浅纹计数与上元灯器状态；Boss 使用独立阶段与核心 HP 文案。

### 素材

- `assets-source/asset-register.md` 仍为 TBD，没有登记真实外部素材。
- `game/assets/resources` 为空，没有导入图片、字体或音频文件。
- 当前画面全部为代码绘制占位；音效为 Web Audio 程序合成，BGM 尚未接入。
- `game/assets/scripts/data/asset-manifest.ts` 已建立 18 项 P0 资产 ID：背景、5 件器物、4 件炉具、4 个音效、2 个 BGM 与字体；每项记录当前 placeholder 和未来资源路径。
- 所有资产状态保持 `placeholder`；运行时不会因未来文件缺失而阻塞。接入真实素材时必须同步登记来源、许可、作者并更新清单状态。
- 用户正在设计的新素材尚未进入 MVP；后续需按资产台账登记来源、许可、作者和使用位置。

## 9. 2026-12-03 真机体验反馈修复

- 球半径 14→9，v0.5 砖块 28×18→30×19，挡板 Y -370→-455。
- 基础/最高球速 620/900→500/680，白热倍率 1.15→1.08；清砖/卡牌提速收敛，增加反弹最小水平速度与震屏冷却。
- 修复 v0.5 订单稀有度后缀导致器物素材映射失败；新增票券式订单页、五档品级纹章与图鉴套装纹章。
- 102/102 测试、TypeScript、架构、Cocos 兼容、Release 构建与包体门禁通过；主包 1,963,130 字节、总包 6,667,619 字节。
- 抖音 IDE 逐页截图覆盖 14 个页面/状态，生成 contact sheet 与 P0/P1/P2 素材清单。
- 证据：[真机反馈修复验证](../validation/2026-12-03-real-device-feedback-repair-validation.md)、[待补充素材清单](../design/analysis/2026-12-03-mvp-asset-gap-list.md)。

## 10. 2026-12-03 正式像素素材接入

- 完成正式素材批次人工查验：127 个源文件与 MVP 副本同哈希，94 个引擎候选文件通过尺寸、模式、哈希与 9-patch 检查，无阻断性返工项。
- 新增 `scripts/import-mvp-formal-assets.mjs`，导入 60 个文件、520,672 字节到 `game/assets/v05/formal/`，保留源文件只读并生成接入清单。
- 更新 `asset-manifest.ts` 与 `GrayboxView.ts`：正式背景、票券、器物、顾客、炉具、卡牌、Boss 分层、结算插画、说明插图、砖阵缩略图、图鉴、皮肤、横幅与白热边缘光效已接入。
- 品级纹章未替换星星；分享模板与扩展顾客尚未进入当前流程。
- 103/103 测试、TypeScript、架构、Cocos 兼容、Release 构建、抖音 IDE 编译与 15 个页面/状态截图通过；主包 1,968,460 字节、总包 7,224,018 字节。
- 证据：[正式素材接入验证](../validation/2026-12-03-formal-assets-integration-validation.md)、[逐页 contact sheet](../validation/evidence/2026-12-03-formal-assets/contact-sheet.png)。

## 11. 2026-12-03 第三轮 UI 与首次体验整改

- 票券右侧星级改为内置稀有度签与刻度；选中态改为米色底深色文字、深红描边与“已选择”印章。
- 神话票券新增循环炫彩流光；神话权重提升至 6，每第 5 个游戏日保底出现。
- 图鉴重做为未发现/已发现/已收集三层逻辑，增加品级槽位、成功/失败次数、套装条件、差件与奖励进度。
- 存档 schema 升级为 v5，新增 `seenArtifactIds` 与 `introSeen`，旧存档自动迁移。
- 新玩家首次进入播放三幕过场，之后默认进入铁匠店铺首页，点击进入铺子后才到接单。
- 103/103 测试、TypeScript、架构、Cocos 兼容、Release 构建、抖音 IDE 编译与 8 个页面/状态截图通过；主包 1,978,532 字节、总包 7,234,090 字节。
- 证据：[第三轮修复验证](../validation/2026-12-03-third-round-fixes-validation.md)、[逐页 contact sheet](../validation/evidence/2026-12-03-third-round-fixes/contact-sheet.png)。

## 12. 2026-12-03 第四轮背景、过场与对比度整改

- 过场移除自动翻页，改为三幕点击推进；新增深棕半透明故事框、金色双层边框与古风角饰，第二、三幕标题也纳入故事框。
- 门面首页改用完整 `d03-shop` 外立面，中央增加可点击进入热区；铺内页面改用 `art-006-battle` 游戏背景，顶部信息与炉具区改为紧凑故事框和局部面板。
- 战斗背景回退旧版 `d02`；球增加深色外圈、青色/白热光环与高光，砖块增加深色底衬和细金边，战斗背景四周增加轻度暗角。
- 新增背景职责回归测试；104/104 测试、TypeScript、架构、Cocos 兼容、Release 构建、抖音 IDE 编译与 13 个页面/状态截图通过；主包 1,981,686 字节、总包 7,237,244 字节。
- 证据：[第四轮修复验证](../validation/2026-12-03-fourth-round-fixes-validation.md)、[逐页 contact sheet](../validation/evidence/2026-12-03-fourth-round-fixes/contact-sheet.png)。

## 13. 2026-12-09 A 方向像素视觉系统

- 用户选择 A·精致像素为主方向，B·故事书插画+像素UI保留为备选。
- 新增 `presentation/theme/tokens.ts`、`semantic.ts`、`components.ts` 与 `presentation/components/PixelUI.ts`，统一颜色、字号、间距、面板、按钮、卡片、进度、标签、核心与余火球绘制。
- 迁移主页、场景订单、图鉴、战斗 HUD、圆形核心、24px 余火球、33×22 砖阵与场景结算页；遗留页面颜色常量统一映射到 A 方向语义色。
- 砖阵改为 20×23，下沿屏高比 59.30%；碰撞半径保持 9px，所有可解性测试通过。
- 125/125 测试、TypeScript、架构、Cocos 兼容、Debug/Release 构建、包体、26 张 Web 截图与工作区 validator 通过；Release 主包 2,046,264 字节、总包 7,340,424 字节。
- 归档：`v0.1.0-rc.11-a-direction`；证据：[A 方向实施验证](../validation/2026-12-09-a-direction-implementation-validation.md)。
- 2026-12-09 追加宝箱与装备页模板迁移：标题、道具效果状态、两列道具卡、稀有度、持有数量、装备/兑换按钮分区；消除旧版文字重叠。
- 最新归档：`v0.1.0-rc.12-a-direction-inventory`，Release 主包 2,047,117 字节、总包 7,341,277 字节；真机预览 <https://t.zijieimg.com/i4NUD69f/>。
- 2026-12-09 iQOO 12 真机反馈：按钮圆角化、修正订单/图鉴/套装/库存文字坐标、图鉴字号 18px、关键标签禁止缩字、库存卡移除长描述；余火球碰撞半径 9→12、物理子步 2→3、世界上边界 370→444。
- 最新归档：`v0.1.0-rc.13-a-direction-realdevice-fixes`，126/126 测试通过，Release 主包 2,047,251 字节、总包 7,341,411 字节；真机复测预览 <https://t.zijieimg.com/i4NyQMBU/>。
- 2026-12-09 第二轮真机反馈：主页场景卡上移 150px、主/二级按钮上移 130px、底部模块坞上移 75px；按钮图标按状态高对比着色；过场标题与店铺入口热区增加深色底衬，修复白底白字。
- 最新归档：`v0.1.0-rc.14-a-direction-contrast-layout`，126/126 测试通过，Release 主包 2,047,363 字节、总包 7,341,523 字节；真机第三轮复测预览 <https://t.zijieimg.com/i4Nff8Fq/>。
- 2026-12-09 功能收尾：旧每日订单入口统一重定向到场景大厅，炉具铺“继续接单”进入当前场景订单；战斗 HUD 新增暂停/继续覆盖层，暂停时物理、计时、触摸与发球停止。
- 建立 [整体素材优化清单](../design/2026-12-09-asset-optimization-checklist.md) 与 CSV，共 88 个逻辑优化项，按 P0/P1/P2 分级。
- 最新归档：`v0.1.0-rc.15-pause-scene-orders`，126/126 测试、30 张 Web 截图通过，Release 主包 2,048,641 字节、总包 7,342,801 字节；真机复测预览 <https://t.zijieimg.com/i4NPrx9w/>。
- 2026-12-09 素材审计：逐页/逐场景统计 160 个可见素材与组件，分为 16 组、每组 10 项；使用无文字炉城像素参考图生成 16 张 5×2 批量样张，B01/B13/B15 已按审查问题重生成。
- 产物：[160 项审计 CSV](../design/2026-12-09-asset-visual-audit.csv)、[16 组批量计划](../design/2026-12-09-asset-batch-plan.md)、[批量样张总览](../design/previews/2026-12-09-asset-batches/contact-sheet.png)。样张仍需切片、去背景、清理伪文字并导入 Cocos。
- 2026-12-09 专项补充：新增 B17 余火球类型与特效、B18 挡板类型与特效，各 10 项，合计 180 项、18 组；[专项清单](../design/2026-12-09-ball-paddle-asset-supplement.md)。B17/B18 样张已生成并纳入总览。
- 2026-12-09 样张复核：B03 使用十态按钮参考、B06 使用真实 HUD 槽位、B15 使用精确物品参考重新生成，三组均通过复核；18 组最终结论为 12 组直接保留、6 组清理后保留。
- 2026-12-09 B04 正式适配：10 个图标生成 32/64/128px 透明版本与 30 个 `.meta`，接入 Cocos 并通过 Web/Release 构建、30 张截图和包体检查；归档 `v0.1.0-rc.16-b04-icons`，主包 2,048,867 字节、总包 7,420,486 字节。
- 2026-12-09 B04 按钮修复：新增独立纪录图标，重玩记录/纪录/场景宝箱补齐正确图标，图标按钮改为自适应横向布局；归档 `v0.1.0-rc.17-b04-button-layout`，主包 2,049,032 字节、总包 7,423,598 字节。
- 2026-12-09 按钮规则化：建立 lg/md/sm/dock 四档变体与文字宽度测量，图标+文字整体居中；127/127 测试通过，归档 `v0.1.0-rc.18-button-system`，主包 2,050,229 字节、总包 7,424,795 字节。
- 2026-12-09 B05 标签/纹章：10 个批量对象加 4 个派生星级，生成 42 个透明 PNG 与 42 个 `.meta`；五档品级纹章、两套星级、状态签与打法名牌接入场景订单、订单说明、结算、宝箱装备与图鉴；129/129 测试、Web/Release 构建、30 张截图与包体检查通过，归档 `v0.1.0-rc.19-b05-badges`，主包 2,052,802 字节、总包 7,531,124 字节。
- 2026-12-10 B07 核心器物/炉具：按实际对象边界校准切片，生成 30 个透明 PNG 与 30 个 `.meta`；五件器物接入订单/图鉴，四件炉具接入炉具铺，炼器核心接入战斗；131/131 测试、Web/Release 构建、30 张截图与包体检查通过，归档 `v0.1.0-rc.20-b07-wares-tools`，主包 2,053,334 字节、总包 7,654,826 字节。
- 2026-12-10 B08 场景器物 A：10 件场景器物生成 30 个透明 PNG 与 30 个 `.meta`，接入灯市街、古寺、农庄订单与订单说明；133/133 测试、Web/Release 构建、32 张截图与包体检查通过，归档 `v0.1.0-rc.21-b08-scene-wares`，主包 2,053,455 字节、总包 7,727,689 字节。
- 2026-12-10 B09 场景器物 B：10 件场景器物生成 30 个透明 PNG 与 30 个 `.meta`，接入绣坊、渡口订单与订单说明，通用器坯接入未知器物回退；135/135 测试、Web/Release 构建、34 张截图与包体检查通过，归档 `v0.1.0-rc.22-b09-scene-wares`，主包 2,053,717 字节、总包 7,816,706 字节。
- 2026-12-10 B10 角色顾客：10 个角色生成 30 个透明 PNG 与 30 个 `.meta`，五场景顾客接入现有 ID，四位扩展顾客完成登记；137/137 测试、Web/Release 构建、36 张截图与包体检查通过，归档 `v0.1.0-rc.23-b10-characters`，主包 2,054,196 字节、总包 7,959,982 字节。
- 2026-12-10 B12 战斗核心：10 项战斗元素生成 30 个透明 PNG 与 30 个 `.meta`，砖块、挡板、余火球、核心与 Boss 接入；修复砖块重叠和 Boss 层级，139/139 测试、Web/Release 构建、30 张截图与包体检查通过，归档 `v0.1.0-rc.24-b12-combat`，主包 2,056,711 字节、总包 8,069,467 字节。
- 2026-12-10 剩余 11 组：三路并行处理 115 个逻辑素材、348 个正式 PNG，统一接入背景、面板、按钮、HUD、卡牌装备、特效、结算引导、图鉴皮肤、通用界面、球种与挡板；159/159 测试、Web/Release 构建、30 张截图与包体检查通过，归档 `v0.1.0-rc.25-remaining-assets`，主包 2,074,444 字节、总包 14,045,426 字节。
