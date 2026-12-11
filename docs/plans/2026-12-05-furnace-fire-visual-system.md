---
title: 《炉火不熄》视觉系统与组件实施计划
status: draft
owner: AI
created: 2026-12-05
updated: 2026-12-06
source: 系统升级决策包、UI系统清单与视觉QA量表
tags: [plan, furnace-fire, ui, visual-system, design-tokens, components]
---

# 《炉火不熄》视觉系统与组件实施计划

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.
> **执行前置：** 用户已确认先制作 A/B/E 三套真实尺寸样张——精致像素、故事书插画+像素UI、现代扁平+东方纹样——再收敛视觉主方向。本计划当前为 `draft`，不是已批准实施需求。

**Goal:** 用统一设计token、组件库、页面模板与视觉回归，系统性解决布局不合理、颜色语义冲突、文字溢出、页面全文字、素材与UI割裂等问题。

**Architecture:** Runtime继续负责导航与状态；Presentation层拆为主题token、基础组件、页面模板和业务页面。所有颜色、字号、间距、圆角、描边、动效与组件状态从单一token源读取，业务页面不再散落魔法值。

**Tech Stack:** Cocos Creator 3.8.8、TypeScript strict、Node测试、Python/Pillow截图对比、抖音IDE实际运行截图。

---

## 0. 执行边界

### 必做

- 先做真实尺寸样张，再规模化改页面；
- token、组件、页面模板逐层建立，不在业务页面直接硬编码新颜色；
- 关键文本禁止无限缩字；
- 主CTA、次CTA、危险、选中、警告在颜色和形状上可区分；
- 每个组件覆盖 default/selected/disabled/loading/empty/error 状态；
- 改后运行104项以上测试、架构门禁、Cocos兼容门禁；
- 实际运行截图覆盖首屏、订单、炉具、战斗、Boss、结算、设置、图鉴；
- 真机视觉与性能单独验收，模拟器通过不等于真机通过。

### 不做

- 不在方向未确认前批量生成美术；
- 不把HTML预览当作Cocos实际运行证据；
- 不为所有页面套同一块大面板；
- 不用增加边框、纹样和装饰替代信息层级；
- 不在本计划中自动提交Git。

## 1. 现状与目标

### 1.1 当前问题

- `GrayboxView.ts` 超过2000行，页面布局、按钮、文本、素材映射与战斗表现耦合；
- 20+颜色常量散落，红色同时用于主CTA、警告、Boss和超载；
- 文本统一 `Overflow.SHRINK`，避免溢出但破坏字号层级；
- 间距、圆角、描边、图标尺寸混用；
- 页面状态与视觉回归基线缺失；
- 正式素材技术验收通过，但场景、精灵、UI与结果画面的艺术语言不统一。

### 1.2 目标状态

- 一个新页面可在30分钟内用现有组件搭出，不需要复制绘制代码；
- 修改一个语义色即可全页面同步，且不会误改危险/警告色；
- 任何关键文字截断或小于阈值都能被自动报告；
- 关键页面升级前后可自动截图diff；
- 素材替换只改资产ID与规格，不改页面逻辑。

## 2. Task 0：建立视觉基线证据

**Files:**
- Create: `docs/validation/evidence/2026-12-05-visual-system-baseline/README.md`
- Create: `docs/validation/evidence/2026-12-05-visual-system-baseline/screenshots/`
- Create: `docs/validation/evidence/2026-12-05-visual-system-baseline/issues.json`

**Steps:**
1. 用当前v0.5实际运行版本导出首屏、过场、门面、铺子、每日订单、接单、炉具、官模、战斗开局、战斗峰值、改炉卡、Boss、成功/失败结算、图鉴、设置、分享预览。
2. 每页记录：视图尺寸、安全区、文字块边界、按钮热区、主CTA、颜色语义、素材ID、问题等级。
3. 输出问题JSON，至少覆盖：文字溢出、按钮重叠、对比度、主次混淆、素材映射、留白、信息密度。
4. 保存升级前截图，后续视觉回归必须与同状态基线比较。

**Expected:** 每个关键页面至少1张实际运行截图；问题可定位到节点/组件/状态。

## 3. Task 1：建立三层设计token

**Files:**
- Create: `game/assets/scripts/presentation/theme/tokens.ts`
- Create: `game/assets/scripts/presentation/theme/semantic.ts`
- Create: `game/assets/scripts/presentation/theme/components.ts`
- Create: `scripts/validate-design-tokens.mjs`
- Modify: `tests/graybox-core.test.mjs`

**Steps:**
1. `tokens.ts` 只存primitive值：色板、字号、行高、字重、间距、圆角、描边、动效时长、图标尺寸。
2. `semantic.ts` 映射语义角色：`bg.canvas`、`surface.panel`、`text.primary`、`text.secondary`、`action.primary`、`action.secondary`、`action.ghost`、`state.danger`、`state.warning`、`state.success`、`state.selected`、`state.disabled`、`fx.overdrive`、`fx.boss`。
3. `components.ts` 映射组件规格：按钮高度、卡片内边距、面板圆角、标题/正文字号、HUD间距、 Dialog安全区。
4. 主CTA使用暖橙/朱红与实心形状；危险使用深红+警示图标/斜切角；警告使用琥珀+三角；选中使用描边+印章/勾选；禁用使用低对比+斜纹或灰态。颜色不是唯一编码。
5. validator检查：语义键完整、primitive引用存在、组件值不为0、颜色对比度达到阈值、业务文件不得直接 `new Color(...)`。
6. 测试：token快照稳定；修改primitive不会破坏语义映射；旧素材回退时仍有可用主题。

**Expected:** 全页面颜色与尺寸来自同一源；新增魔法色/尺寸在CI中失败。

## 4. Task 2：实现基础组件库

**Files:**
- Create: `game/assets/scripts/presentation/components/Screen.ts`
- Create: `game/assets/scripts/presentation/components/Panel.ts`
- Create: `game/assets/scripts/presentation/components/Button.ts`
- Create: `game/assets/scripts/presentation/components/Label.ts`
- Create: `game/assets/scripts/presentation/components/Card.ts`
- Create: `game/assets/scripts/presentation/components/ProgressBar.ts`
- Create: `game/assets/scripts/presentation/components/Dialog.ts`
- Create: `game/assets/scripts/presentation/components/StateBadge.ts`
- Modify: `game/assets/scripts/presentation/GrayboxView.ts`

**Steps:**
1. `Screen` 负责安全区、背景、页头、内容区、底部动作区与返回上下文。
2. `Panel` 只负责surface、圆角、描边、阴影/暗角与9-patch；不再承载页面逻辑。
3. `Button` 支持 `primary/secondary/ghost/danger` 语义和 default/pressed/disabled/selected 状态；最小点击高度96设计单位，安全区间距≥12。
4. `Label` 支持 `fit="none"|"wrap"|"shrink"`、`minFontSize`、`maxLines`、`overflowPolicy`；关键标题、价格、按钮文字禁止shrink。
5. `Card` 统一订单卡、炉具卡、改炉卡、图鉴卡的布局槽位：插画、标题、副标题、标签、收益、代价、状态。
6. `ProgressBar` 统一核心HP、炉热、套装与章节进度，支持颜色+形状双编码。
7. `Dialog` 统一过场、BossIntro、设置、错误与分享预览。
8. `GrayboxView` 逐步替换为组件组合，先迁移首屏、订单、战斗、结算四页，再迁移其余页面。

**Expected:** 四页关键业务不再复制按钮/面板/文字绘制代码；组件状态可单独截图测试。

## 5. Task 3：文本排版与溢出策略

**Files:**
- Modify: `game/assets/scripts/presentation/components/Label.ts`
- Modify: `game/assets/scripts/data/text.ts`
- Create: `tests/ui-text-layout.test.mjs`
- Create: `scripts/validate-text-layout.mjs`

**Steps:**
1. 建立字号阶梯：display 48/44、title 36/32、body 24/22、caption 18/16；最小可读字号16，关键操作文字≥22。
2. 建立行高与最大行数：标题1行、正文2–3行、说明≤4行；超出时优先改文案或布局，不自动缩到阈值以下。
3. 按钮文字最多2行；订单卡标题1行、收益/代价各1行；结算归因最多3条。
4. validator扫描文本ID、模拟宽度与字号，报告溢出、截断、过小字号和缺失文案。
5. 所有新增文案进入 `MVP_TEXT`，禁止在页面中硬编码长文本。
6. 测试：最长顾客名、最长器物名、四档品质归因、四选一卡牌、设置页开关文案均不溢出。

**Expected:** 全页面无关键文字截断；无小于16的字号；不再用无限缩字掩盖排版错误。

## 6. Task 4：建立页面模板与状态矩阵

**Files:**
- Create: `game/assets/scripts/presentation/templates/StorefrontTemplate.ts`
- Create: `game/assets/scripts/presentation/templates/OrderTemplate.ts`
- Create: `game/assets/scripts/presentation/templates/BattleTemplate.ts`
- Create: `game/assets/scripts/presentation/templates/SettlementTemplate.ts`
- Create: `game/assets/scripts/presentation/templates/CodexTemplate.ts`
- Create: `docs/design/2026-12-05-furnace-fire-ui-state-matrix.md`
- Modify: `game/assets/scripts/presentation/GrayboxView.ts`

**Steps:**
1. 每类模板定义固定槽位、安全区、内容密度与状态，不允许业务页面随意改坐标。
2. `StorefrontTemplate`：门面热区、标题、炉钱、图鉴/设置入口；热区与可见按钮层级一致。
3. `OrderTemplate`：顾客/器物焦点、打法命题、稀有度、收益/代价、主CTA；三卡可快速比较。
4. `BattleTemplate`：HUD、砖阵、核心、挡板、峰值反馈分离；战斗信息不压过操作区。
5. `SettlementTemplate`：品质、归因、交付后果、价格、图鉴、练习重打/结账动作分层。
6. `CodexTemplate`：器物大图、人物/城市故事卡、套装进度与长期目标可视化。
7. 状态矩阵覆盖 default/selected/disabled/loading/empty/error；每个状态有截图与验收说明。
8. 先迁移四页关键模板，再迁移设置、图鉴、铺子、过场与错误页。

**Expected:** 同类页面共享布局语言；新增页面不再从空白坐标开始。

## 7. Task 5：视觉回归与截图diff

**Files:**
- Create: `scripts/capture-ui-screens.mjs`
- Create: `scripts/compare-screens.py`
- Create: `docs/validation/evidence/2026-12-05-visual-system-after/screenshots/`
- Create: `docs/validation/evidence/2026-12-05-visual-system-after/diff-report.json`
- Modify: `scripts/README.md`

**Steps:**
1. `capture-ui-screens.mjs` 只负责枚举页面/状态并调用当前可用的Cocos/抖音IDE截图入口；不把HTML预览当实际运行证据。
2. `compare-screens.py` 使用Pillow比较同状态截图：尺寸、diff像素比例、平均色差、边界变化、空白区变化。
3. 对文字与按钮区域使用ROI diff，避免背景动画导致整页误报。
4. 设定阈值：关键ROI diff>2%或文字边界变化>2px即失败；非关键背景允许小幅变化。
5. 输出JSON与contact sheet，人工复核每个失败项。
6. 将截图回归接入每次UI改动后的必跑步骤。

**Expected:** 升级前后可自动比较布局、颜色与文字边界；误报可定位到ROI。

## 8. Task 6：素材与组件语义对接

**Files:**
- Modify: `game/assets/scripts/data/asset-manifest.ts`
- Modify: `game/assets/scripts/presentation/GrayboxView.ts`
- Create: `tests/asset-semantic-map.test.mjs`

**Steps:**
1. 建立“内容ID → 名称 → 素材ID → 状态 → 语义”单一映射表，禁止View内重复映射。
2. 修复分光锤/风箱插图互换与顾客头像回退错误，并加唯一性测试。
3. 订单卡、炉具卡、改炉卡、图鉴卡使用统一插画槽位与状态框，不再让素材自行决定布局。
4. 顾客表情按关系阶段路由：期待、满意、失望、熟悉；结算与失败必须使用对应状态。
5. 器物增加完整、磨损、火纹、使用状态槽位；缺失时回退到同语义占位图，不回退到错误角色。
6. Bundle警告区分 optional/missing/fatal，最终运行 failures=0 且无重复无效加载。

**Expected:** 名称、图标、角色与状态不再错配；素材替换不需要改页面逻辑。

## 9. Task 7：真实尺寸样张与方向收敛

> 用户已于 2026-12-06 确认：先做 A/B/E 三套真实尺寸样张——精致像素、故事书插画+像素UI、现代扁平+东方纹样——再确定主方向。

**Files:**
- Create: `docs/design/previews/2026-12-05-visual-direction/README.md`
- Create: `docs/design/previews/2026-12-05-visual-direction/*.png`
- Create: `docs/validation/2026-12-05-visual-direction-review.md`

**Steps:**
1. 使用同一套真实信息制作 A/B/E 三套样张：精致像素、故事书插画+像素UI、现代扁平+东方纹样；每套覆盖首屏、订单选择、战斗峰值、结算交付。
2. 样张必须使用真实字体、真实按钮、真实文案与安全区，不能用纯概念图代替。
3. 按视觉QA量表评分：信息层级20%、布局15%、色彩15%、字体10%、素材一致性15%、动效10%、叙事10%、完成度5%。
4. 一票否决项：文字截断、主CTA混淆、按钮重叠、安全区遮挡、核心/球/挡板不可追踪、未授权素材、真机阻断崩溃。
5. 用户选择一个主方向+一个备选后，才进入全页面迁移与素材批量生产。

**Expected:** 方向选择有真实尺寸证据，不靠口头描述。

## 10. Task 8：全页面迁移与验收

**Files:**
- Modify: `game/assets/scripts/presentation/GrayboxView.ts`
- Modify: `game/assets/scripts/runtime/GrayboxGame.ts`
- Modify: `game/assets/scripts/data/text.ts`
- Create: `docs/validation/2026-12-05-visual-system-validation.md`

**Steps:**
1. 按“首屏→订单→炉具→战斗→改炉→Boss→结算→图鉴→设置→过场/错误”顺序迁移。
2. 每迁移一页，运行文本布局检查、组件状态截图与视觉diff。
3. 运行完整测试、架构门禁、Cocos兼容门禁、TypeScript检查与Release构建。
4. 抖音IDE逐页截图，检查Console错误与资源加载。
5. iOS/Android真机复测安全区、文字、对比度、帧率、内存、解码与包体。
6. 按视觉QA量表输出每页评分、问题定位、修复人与复测日期。

**验证命令：**
```bash
node --import ./tests/register-ts-loader.mjs --test tests/*.test.mjs
node scripts/check-architecture.mjs
node scripts/check-cocos-compat.mjs
node scripts/validate-design-tokens.mjs
node scripts/validate-text-layout.mjs
python scripts/compare-screens.py --before docs/validation/evidence/2026-12-05-visual-system-baseline/screenshots --after docs/validation/evidence/2026-12-05-visual-system-after/screenshots --out docs/validation/evidence/2026-12-05-visual-system-after/diff-report.json
```

**Expected:** 所有自动门禁通过；关键页面无阻断视觉问题；真机与提交门禁不被省略。

## 11. 回滚点

- token与组件先独立落地，再迁移业务页面；
- 每页迁移保留旧实现分支或文件副本；
- 若视觉回归失败率>20%或真机出现阻断问题，暂停后续页面迁移；
- 回退到最近一个视觉基线后重新构建与冒烟。
