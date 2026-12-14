---
title: A、B 类 UI 返工验证（用户 UI 全量换肤）
status: active
owner: AI
created: 2026-12-14
updated: 2026-12-14
source: A、B 类 UI 返工任务卡；Cocos Creator 3.8.8 Web / 抖音 Release 构建；24 张实跑截图；定向/全量测试与独立视觉复核
tags: [ui, validation, rework, full-rollout, furnace-fire]
---

# A、B 类 UI 返工验证

- **任务范围**：[A、B 类 UI 返工任务卡](../design/2026-12-14-AB类UI返工任务卡.md)、[用户 UI 全量换肤修改问题卡](../design/2026-12-14-用户UI全量换肤-修改问题卡.md) 的 A01–A13、B01–B03。
- **当前状态**：代码、构建、自动测试与 AI 逐屏复核已完成；**等待用户看新截图作最终视觉确认**。C01 与 L01/L02 按约定未修。
- **看结果入口**：[修改前 / 修改后代表页面对照板](<evidence/2026-12-14-user-ui-full/rework/before-after-key-pages.png>)、[返工后 21 张接触表](<evidence/2026-12-14-user-ui-full/rework/all-pages-rework-contact-sheet.png>)。
- **独立复核**：见 [独立复核记录](<evidence/2026-12-14-user-ui-full/rework/independent-review.md>)（由独立复核席只读检查新截图后写入）。复核席第一轮指出 P03/P15 商品行贴框、P06/P17 标题上下留白不足；返工后第二轮复验 **A01–A13、B01–B03 共 16 项全部 pass，0 fail / 0 not-verifiable，整体 pass=true**，无新遮挡/裁切/失读。

## 1. 实际改动

### 1.1 代码

| 文件 | 改了什么 |
|---|---|
| `game/assets/scripts/presentation/components/PixelUI.ts` | 新增 `drawCompactFrame` 紧凑像素小框，只组合既有 v3 语义色；按钮布局新增可选 `iconSize` 覆写，便于小嵌入按钮在有限宽度内放下图标+四字标签。 |
| `game/assets/scripts/presentation/GrayboxView.ts` | 通用按钮作画：深色按钮用米白字/浅色图标，浅底票券仍用深字；新增紧凑控件、商品行改浅底卡、P15 独立单条提示、P06 安全区重排、P08 空状态独立布局、P09 选项重排、P12 标题/留白、P16 真实器物与底栏间距、P17 标题/页签/详情、P07 语义断行、P04 居中内容面板。 |

未修改：用户原始 UI PNG、背景、人物、器物资产、玩法逻辑、存档结构、命令接口与原有可点高度。P02 底栏四格保持 104 世界像素高，P16 分享按钮高 76 世界像素（约 41 逻辑像素），P17 页签沿用原有 64 世界像素高、未再缩小；紧凑静态小标签不增加假热区。

### 1.2 测试

- 更新旧布局断言：`p02-homepage-layout`、`p05-scene-orders-layout`、`p06-scene-inventory-layout`、`p07-order-intro-layout`、`p08-tool-select-layout`、`p17-codex-layout`、`ui-issue-pages`、`user-ui-full`、`homepage-routing`。
- 新增 `tests/ab-ui-rework.test.mjs`：覆盖紧凑控件只用登记色、深底亮字/图标、P03 商品行内边距、P15 单条独立提示、P06 安全区、P04 居中、P09 图文不越界、P12 标题与四卡布局、P16 真实器物/五条原因/底部间距、P17 标题与底注、P07 断行与规则框上下 18px 世界像素等量留白、C01/L 类范围保护。

### 1.3 实跑截图

- 新截图目录：[rework/pages](<evidence/2026-12-14-user-ui-full/rework/pages>)。
- 21 张主状态与旧证据同状态、同视口；另补 3 张本轮新增验证状态：
  - `variant-p08-tool-select-with-tools.png`：4 件炉具已解锁时的列表、“不带炉具”和按钮堆叠；
  - `variant-p12-choice-four-with-hint.png`：四卡改炉面板；
  - `variant-p17-codex-sets.png`：图鉴“套装奖励”页签，验证浅底票券上的文字颜色。
- 截图脚本副本：[capture-rework.mjs](<evidence/2026-12-14-user-ui-full/rework/capture-rework.mjs>)。相对原脚本只改输出目录，并去掉人为重复触发 `showNotice` 的注入，P15 走真实“置办成功 → 单条提示”流程。
- 运行探针：[runtime-after-evidence.json](<evidence/2026-12-14-user-ui-full/rework/pages/runtime-after-evidence.json>)，24 个动作全部通过，console error 0、exception 0；`index.html` 修改时间与 Web 构建一致。

## 2. A/B 逐项验收

“视觉复核”列均指有代码/自动测试支撑，并已在 [修改前/修改后对照板](<evidence/2026-12-14-user-ui-full/rework/before-after-key-pages.png>) 或对应新原图上逐张看过。

| 条目 | 结果 | 实际改法 | 新截图里看到的结果 |
|---|---|---|---|
| A01 P02 顶部资源条 | 通过 | 加宽标题与两条资源条；资源条改 `paper` 紧凑框，重排图标/标签/数值。 | [P02 新图](<evidence/2026-12-14-user-ui-full/rework/pages/p02-scene-hub.png>)：炉火不熄、炉钱 999、碎片 0 全完整，数字不再被角饰吞。 |
| A02 P02 六个底栏入口 | 通过 | 六项统一 `compact` 风格；移走原来叠在底栏后的超大 `counter`；图标/字同用亮色；四格同宽同距。 | P02 新图：重玩纪录/场景宝箱/炉具铺/图鉴/纪录/设置首尾字完整，无角饰压字；两排层次清楚。 |
| A03 P03/P15 商品行 | 通过 | 四行改浅米色卡片 `style:"card"`，按独立复核意见从 570×104 收窄为 **532×104**，首行上移 18 世界像素、中心行距仍 108；行左右各距外框 44 世界像素，首行顶距外框 88，末行底距外框 44；图标、标题、状态、说明同步内收；禁用行仍用深字。 | [P03 新图](<evidence/2026-12-14-user-ui-full/rework/pages/p03-shop.png>)、[P15 新图](<evidence/2026-12-14-user-ui-full/rework/pages/p15-notice.png>)：说明清楚，四边不碰角饰/内框，末行与大面板底框之间有清晰纸底空隙。 |
| A04 P15 置办提示 | 通过 | 商店内 `showNotice` 改独立实底 toast，先移除旧节点再建新节点；2.4 秒后隐藏；只在商店流程使用。 | P15 新图只有一条“已置办 分光锤”，位于“继续接单”和炉具面板之间的空带，不遮任何商品名/价格/说明。 |
| A05 P06 顶部装备面板 | 通过 | 标题行下移并避开左角饰，碎片右移内收；两件装备行、开关行重新分配垂直位置；开关左移回内框；概率条改独立 `paper` 紧凑条并用深墨字。独立复核指出标题仍贴金线后，将主标题从 32 号降到规范允许的 24 号，橙色标题带内上下实测各约 6/5 物理像素留白。 | [P06 新图](<evidence/2026-12-14-user-ui-full/rework/pages/p06-inventory.png>)：当前装备/碎片 0/道具效果/开关/两行概率完整位于边框内，开关不再越界；标题全称完整、上下能看到橙色底与金线分开。 |
| A06 P06/P17/P16 小控件 | 通过 | P06 两个列标题改 176×48 `brown` 紧凑牌；P17 两个页签改 176×64 紧凑控件并加宽居中；P16 分享改 220×80 `paper` 紧凑按钮、图标 28。 | P06 列标题、P17[页签](<evidence/2026-12-14-user-ui-full/rework/pages/p17-codex.png>)、P16[成功](<evidence/2026-12-14-user-ui-full/rework/pages/p16-settlement-success.png>)/[失败](<evidence/2026-12-14-user-ui-full/rework/pages/p16-settlement-fail.png>)“分享成绩”四字均完整，无角饰夹字，未选页签有足够对比。 |
| A07 P17 标题与详情底注 | 通过 | 标题字号经独立复核由 40→32→**24（允许档位 body）**，橙色标题带内上下实测各约 6/5 物理像素留白、垂直居中；详情卡高 324→340 世界像素（下缘延展），内容保持原逻辑坐标，底注与底框已有 38 世界像素余量。 | [P17 新图](<evidence/2026-12-14-user-ui-full/rework/pages/p17-codex.png>)：器物图鉴完整、居中、上下有可见空隙；最后一行“计入收集”不贴底框，距底框约 21 物理像素。 |
| A08 P09 砖阵选项 | 通过 | 改成 680×888 居中内容面板；三张选项卡 560×156，中心 188/14/-160；预览改 220×70 放 +24，标签放 -42；选中/未选均有可读字色。 | [P09 新图](<evidence/2026-12-14-user-ui-full/rework/pages/p09-layout-select.png>)：三张预览完整在各自卡内，墙·稳/门·窄/旋·绕清楚不压线。 |
| A09 P12 改炉标题 | 通过 | 面板按提示态改 800/840 高；标题移至 y336、深墨字；副标题/提醒改深字；三卡中心 163/-19/-201，四卡另用 196/64/-68/-200。 | [P12 新图](<evidence/2026-12-14-user-ui-full/rework/pages/p12-choice.png>)：改炉三选一完整在面板上边框内；三卡与底部提醒间距均衡。 |
| A10 P16 结算两态 | 通过 | 两态都取 `order.assetId ?? resolveOrderAssetId(order.id)`；主面板 640×920；战报四项指标重排；存在第 5 条原因时顾客条从 176 加高到 204 并把下方状态/装备/分享整体下移；分数标签/数值改深色。 | P16 成功/失败新图：四项指标整字可见，失败页显示灯钩不再只有黑点；失败第 5 条“失败回炉，锁定粗品，价格×0.5”完整位于条内。 |
| A11 P05 小横签/副标题 | 通过 | 副标题条高度 26→30 逻辑像素并改 `paper` 紧凑框；宝箱进度牌改 176×52 紧凑牌（锁定棕底亮字，解锁/已领会按状态切换配色）。 | [P05 新图](<evidence/2026-12-14-user-ui-full/rework/pages/p05-scene-orders.png>)：375/450/500 分解锁三条完整、与端头有空隙且清楚；副标题上下不贴线。 |
| A12 深棕底深字/图标 | 通过 | `paintButton` 区分深色按钮底与浅色票券/纸面：`button.*` 深底用 `UI_COLOR.primaryText` 米白字并浅染图标；`.ticket.`/`.panel.` 浅底继续用深墨字与原色图标；禁用卡用深墨；普通卡不再套用深底亮字。 | P02/P03/P04/P05/P06/P08/P09/P12/P15/P16/P17 新图逐页可见：次级按钮/选项/页签亮字；P08 有工具与 P17 套装补充图中浅底票券/无炉具保持深字可读。 |
| A13 米纸底浅字 | 通过 | P04/P09/P12 标题、副标题、提醒改深墨/深灰；P16 标题/分数改深铜或深红大号、标签深墨、数值深铜；P17 详情状态改深墨；P06 概率条与灰卡按钮改深墨。 | 新图对应标题、辅助说明、数值、状态均可直读；未新增颜色，UI 规格扫描通过。 |
| B01 P07 断行与规则框 | 通过 | 新增 `breakOrderRequest`：长委托语优先在“能挂/能提/照得稳”等语义边界断行；本单在“能挂”前断为 10/8 字两行（文字原样）；规则框高 84→86，标题 y+52、正文 y-20，上下各留约 18 世界像素；标题/副标题等常规间距保持。 | [P07 新图](<evidence/2026-12-14-user-ui-full/rework/pages/p07-order-intro.png>)：“灯钩”保持整词，“交货规则”框上下留白均衡。 |
| B02 留白失衡 | 通过 | P04 改 680×1000 居中面板，内容下移 150 世界像素，上下内容距框约 53/52 世界像素；P08 空状态独立 `P08_EMPTY_LAYOUT`：面板 318×210 逻辑、中心 y10，主/次按钮跟随收拢，有炉具状态继续用旧 `P08_TOOL_SELECT_LAYOUT`；P09 改 888 高居中面板；P12 改 800/840 自适应高。 | 新图 [P04](<evidence/2026-12-14-user-ui-full/rework/pages/p04-settings.png>)、[P08](<evidence/2026-12-14-user-ui-full/rework/pages/p08-tool-select.png>)、[P09](<evidence/2026-12-14-user-ui-full/rework/pages/p09-layout-select.png>)、[P12](<evidence/2026-12-14-user-ui-full/rework/pages/p12-choice.png>)：面板按内容收紧并居中，按钮组跟随，无面板内整块无意义空档；有炉具补充图四行+不带炉具+开炉不重叠。 |
| B03 P16 底部按钮 | 通过 | 两个底栏按钮中心从 -460/-560 调整为 -456/-584，高度 96；组间净空 32 世界像素（16 逻辑像素，lg 档）；主按钮距主面板下缘 18 世界像素。 | P16 成功/失败新图：返回首页/重玩本单（或立即重打/返回首页）各有独立完整边框，视觉成组不粘连，不碰屏底。 |

## 3. 范围保护

- **C01 未修**：P06 仍按 `item.slot === "ball"` 与 `"paddle"` 分组排序，没有合并/重排两列；[新 P06](<evidence/2026-12-14-user-ui-full/rework/pages/p06-inventory.png>) 仍是左列 5 张、右列 3 张。颜色可读性属 A/B，已修；列不等高属 C，保持。
- **L01/L02 未动**：`showRound`、`ensureHud`/HUD、暂停圆形按钮、`showBossIntro`、`showTutorialHint` 的战斗浮层坐标与教学条样式未改；P10/P11/P13/P14 新图只随构建产生动画/采样时帧差，没有对战斗 HUD 做压缩或教学条改造。P14 暂停主面板按钮本来就用主按钮亮字，未受 A12 误伤。

## 4. 验证结果

### 4.1 自动检查

| 检查 | 结果 | 证据 |
|---|---|---|
| 本轮相关定向测试 | **103/103 通过**（含新增 A/B 专项 12 项与更新后的既有专项断言） | [targeted-tests.log](<evidence/2026-12-14-user-ui-full/rework/logs/targeted-tests.log>) |
| TypeScript（Cocos 同版本编译器，`--noEmit`） | 通过，`TSC_EXIT=0` | [typecheck.log](<evidence/2026-12-14-user-ui-full/rework/logs/typecheck.log>) |
| UI 规格 / 表外颜色扫描 | 通过，23 个必需 v3 色、6 个展示代码文件无表外值 | [ui-spec.log](<evidence/2026-12-14-user-ui-full/rework/logs/ui-spec.log>) |
| 架构 / Cocos 兼容 | 通过 | [architecture.log](<evidence/2026-12-14-user-ui-full/rework/logs/architecture.log>)、[cocos-compat.log](<evidence/2026-12-14-user-ui-full/rework/logs/cocos-compat.log>) |
| 工作区 validator | 通过（42 必需目录、116 必需文件） | [workspace.log](<evidence/2026-12-14-user-ui-full/rework/logs/workspace.log>) |
| 全量测试 | **119/140 通过，21 项失败与修改前基线完全相同**（修改前 105/126、21 项失败；基线为既有已清理 B 组素材/旧临时清单/Palette 冻结等缺失，不在本轮范围）；新增 14 项（A/B 专项 12 项＋布局回归 2 项）及本轮更新断言全部通过 | [full-tests.log](<evidence/2026-12-14-user-ui-full/rework/logs/full-tests.log>) |

### 4.2 构建与实跑

| 检查 | 结果 | 证据 |
|---|---|---|
| Web Mobile Debug 重建 | Cocos `build Task (web-mobile) Finished`（约 14 秒）；随后用该构建重拍 24 张截图 | [web-build.log](<evidence/2026-12-14-user-ui-full/rework/logs/web-build.log>)、[capture.log](<evidence/2026-12-14-user-ui-full/rework/logs/capture.log>) |
| 截图运行态 | 24 个动作全部 pass，console error 0、exception 0 | [runtime-after-evidence.json](<evidence/2026-12-14-user-ui-full/rework/pages/runtime-after-evidence.json>) |
| 抖音 Release 重建 | Cocos `build Task (bytedance-mini-game) Finished`（约 21 秒）；写入正式 AppID、配置 v05/p0 分包入口、裁剪自动化接口并复验 | [bytedance-build.log](<evidence/2026-12-14-user-ui-full/rework/logs/bytedance-build.log>)、[release-validation.log](<evidence/2026-12-14-user-ui-full/rework/logs/release-validation.log>) |
| 抖音包体 | 主包 **2,106,729 字节**（限 4,194,304）；总包 **20,454,297 字节**（限 20,971,520，余量 517,223 字节）；校验通过 | [package-size.log](<evidence/2026-12-14-user-ui-full/rework/logs/package-size.log>) |

> 构建进程返回码 36 是本项目 Cocos Creator CLI 的既有退出行为，以日志出现 `Finished`、产物时间更新、Release 校验与包体检查通过为准。总包余量较紧（约 2.5%），后续再加资源前要先看包体。

## 5. 边界与未验证项

- 本轮验证为 **Cocos Creator Web 实跑截图（Chrome 158，390×844、DPR 2）**；没有新生成抖音真机预览二维码，未做真机触摸、性能、弱机与异形屏矩阵。Release 包校验了构建、语法、AppID、自动化裁剪与包体，不等同于真机体验验收。
- 自动取色/对比度是设计语义和截图观感判断，没有逐文字节点跑 WCAG 审计工具；主要文字均改用实色高对比，禁用态仍保持明显灰化但可读。
- A、B 类由 AI 自检和独立视觉复核席检查；**最终是否满意仍以用户查看新截图/真机为准**。如用户确认需微调，优先沿用本轮紧凑控件与颜色分工，不回退到旧皮肤。
- 独立复核记录的非阻断边界：个别次级文字/渐变按钮取色估算约 3.8–4.4:1，原尺寸可读但不作为严格 WCAG AA 宣称；未入镜的选中/可用交互态（如 P03 已选中态、P16 可装备/可兑换态）、触控热区与真机性能未作断言，后续可按需打磨。
- C01、L01、L02 按任务卡保持；不在本轮“已完成”范围内。

## 6. 关联

- [A、B 类返工任务卡](../design/2026-12-14-AB类UI返工任务卡.md)
- [用户 UI 全量换肤修改问题卡](../design/2026-12-14-用户UI全量换肤-修改问题卡.md)
- [独立复核记录](<evidence/2026-12-14-user-ui-full/rework/independent-review.md>)
