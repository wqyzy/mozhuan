# 抖音小游戏比赛项目

> 状态：**《炉火不熄》furnace-fire v0.1 + game-design v0.6-scene-orders active，v0.1.0-rc.27-asset-runtime-audit 全素材候选已归档。** 独立工作树 `feature/mvp-framework` 已完成 5 场景 25 单、场景轮播、失败重打、完成重玩、场景宝箱、道具装备、低噪声战斗、短引导与 25 件器物图鉴，并完成 A·精致像素视觉系统与全部 18 组素材正式适配；162 项测试、Cocos 兼容、TypeScript、Web/Release 构建、包体、35 张 Web 截图与工作区 validator 通过。Release 使用真实 AppID 且无自动化 API，主包 2.07MB、总包 14.26MB；真机矩阵、稳定性、盲测与合规待完成。
> 目标：从零基础开始，由 AI 执行，完成一款可参加抖音小游戏比赛的可运行、可验证、可提交作品。
>
> **2026-12-11 清理：** 已删除 MVP 的 Chrome 临时配置、Cocos 生成缓存、Python 字节码、重复素材包和 6 个未引用茶吊文件；主项目与 MVP 合计释放 1.639 GiB。162/162 自动测试、架构、Cocos 兼容和两个工作区 validator 通过。Cocos 缓存会在下次打开编辑器或构建时重新生成。

## 当前阶段

- [x] 建立项目目录与文档体系
- [x] 建立项目级 AI 工作规则
- [x] 完成前期资料作者归属与证据等级治理
- [x] 建立流量与传播设计基线
- [x] 核实官方比赛信息并提取完整 9 个创作方向
- [x] 完成前期调研与设计汇总
- [x] 完成留存与重复可玩性深度调研
- [x] 完成《炉火不熄》系统性体验升级研究与决策包
- [x] 完成完整 P0 每日排期、降级触发与实施准备收尾
- [x] 完成剧情玩法深度设计与调研（story v0.2 / game-design v0.2）
- [x] 完成剧情玩法细节审查与《炉火不熄》方向定稿
- [x] 按版本规则创建 furnace-fire v0.1、migration-map 与 game-design v0.4 active
- [x] 展开 GDD 级细节（订单、质量、定价、炉具、羁绊、失败结算、数据契约）
- [x] 锁定并安装 Cocos Creator 3.8.8，完成编辑器冒烟
- [x] 用户确认 v0.4 核心默认值
- [x] 初始化正式 Cocos 工程并完成抖音空构建
- [x] 完成首个 Cocos 可玩垂直切片（灯钩订单）
- [x] 完成 MVP 候选版（5 订单 + Boss、经济、羁绊、完整流程）
- [x] 完成 v0.5 定稿设计与全页面预览
- [ ] 抖音构建、真机与合规验证
- [ ] 提交材料与最终打包

> 2026-12-02 进展：白热超载体验升级、R01–R18 评审整改、终评剩余项加固与 P0 素材接入已完成，v0.1.0-rc.4 已归档。开发与文件管理约定见 [MVP 开发记录](<docs/engineering/mvp-implementation-log.md>)；证据见 [体验升级验证记录](<docs/validation/2026-12-02-mvp-experience-upgrade-validation.md>) 与 [评审整改验证记录](<docs/validation/2026-12-02-mvp-remediation-validation.md>)。
>
> 2026-12-03 进展：完成快速卡顿修复与布局收紧，砖块下沿限制为屏高 59.84%，战斗 HUD 压缩为顶部 4 行；100/100 测试、Release 构建与抖音模拟器截图通过。真机预览：https://t.zijieimg.com/i4R7DEnC/ ；证据见 [快速修复验证记录](<docs/validation/2026-12-03-v05-quick-fix-validation.md>)。
>
> 2026-12-03 真机反馈修复：缩小余火珠、略放大砖块、挡板下移，收敛后期/白热球速与震屏；修复订单器物素材映射，新增票券式订单页与五档品级纹章；完成抖音 IDE 逐页截图审计。102/102 测试、TypeScript、Release 构建与包体门禁通过，主包 1.96MB、总包 6.67MB；已归档 `v0.1.0-rc.5`。证据见 [真机反馈修复验证](<docs/validation/2026-12-03-real-device-feedback-repair-validation.md>) 与 [待补充素材清单](<docs/design/analysis/2026-12-03-mvp-asset-gap-list.md>)。
>
> 2026-12-03 正式素材：MVP 正式像素素材批次已查验通过并接入 Cocos；92 个逻辑单位、103 个登记文件、94 个引擎候选文件，专项验收 0 错误、0 警告；60 文件 / 520,672 字节已导入，抖音 IDE 15 个页面/状态回归通过，Release 已归档 `v0.1.0-rc.7`。入口见 [素材说明](<assets-source/furnace-fire/assets/mvp-formal-20261203/README.md>) 与 [接入验证](<docs/validation/2026-12-03-formal-assets-integration-validation.md>)。
>
> 2026-12-03 第三轮整改：票券稀有度签与可读选中态、神话炫彩流光与 5 日保底、图鉴收集逻辑、首次过场与铁匠店铺首页已接入；存档 schema v5，103/103 测试与抖音 IDE 8 个页面/状态回归通过，Release 已归档 `v0.1.0-rc.8`。证据见 [第三轮修复验证](<docs/validation/2026-12-03-third-round-fixes-validation.md>)。
>
> 2026-12-03 第四轮整改：过场改为点击推进并增加古风故事框，门面首页使用完整铁匠铺外立面与点击热区，铺内改用当前游戏背景，战斗背景回退旧版；球增加描边/光环，砖块增加深色底衬与金边，边界增加暗角。104/104 测试、Release 构建与抖音 IDE 13 个页面/状态回归通过，Release 已归档 `v0.1.0-rc.9`。证据见 [第四轮修复验证](<docs/validation/2026-12-03-fourth-round-fixes-validation.md>)。
>
> 2026-12-03 素材试验：完成代码绘制 Q 版农场石头、草地、木牌、水桶预览，4 个 256×256 透明 PNG 与组合图已生成；技术检查通过，尚未接入 Cocos 或真机。入口见 [农场素材代码生成预览](<_temp/farm-code-assets-preview-20261203/README.md>)。
>
> 2026-12-08 场景订单制：5 场景 25 单、横向场景大厅、失败立即重打、完成订单重玩、375/450/500 宝箱、碎片兑换、双装备槽、低噪声战斗、3 张短引导与 25 件器物图鉴已接入；121/121 测试、Debug/Release 构建、包体、26 张 Web 截图、抖音 IDE 核心链路与工作区 validator 通过，Release 归档 `v0.1.0-rc.10-scene-orders-final`。真机与盲测未完成。证据见 [场景订单制验证](<docs/validation/2026-12-08-scene-orders-validation.md>)。
>
> 2026-12-09 视觉系统重构：用户确认内容暂时过关并批准启动视觉改造。已完成视觉审计与 A/B/E 三套方向各四页、共 12 张 1440×2560 真实尺寸样张，覆盖首屏、订单、战斗峰值与结算交付；战斗样张已加入小球、大砖块与圆形炉心核心比例研究。用户选择 A·精致像素后，第一轮 token、组件与关键页面迁移已完成，产出 `v0.1.0-rc.15-pause-scene-orders`：126/126 测试、TypeScript、架构、Cocos 兼容、Release 构建、包体、30 张 Web 截图与工作区 validator 通过。iQOO 12 两轮真机视觉反馈已修复；旧每日订单入口已切断，战斗新增暂停/继续。整体素材优化清单已建立，共 88 个逻辑项；进一步完成逐页/逐场景审计，共 160 个可见素材与组件，分为 16 组、每组 10 项；另补充余火球/挡板专项 20 项，形成 B17/B18 两组，合计 180 项、18 组，并已按统一炉城像素风格生成 18 张批量样张。逐组审查结论：12 组可直接保留、6 组保留但需清理/简化；B03/B06/B15 已按审查意见重生成并通过复核，当前无待重生成组。真机复测预览：<https://t.zijieimg.com/i4NPrx9w/>。入口见 [A 方向实施验证](<docs/validation/2026-12-09-a-direction-implementation-validation.md>)、[真机自测清单](<docs/validation/2026-12-09-a-direction-real-device-self-test.md>)、[素材优化清单](<docs/design/2026-12-09-asset-optimization-checklist.md>)、[16 组批量样张总览](<docs/design/previews/2026-12-09-asset-batches/contact-sheet.png>) 与 [样张审查](<docs/validation/2026-12-09-asset-batch-sheets-review.md>)；B04 图标组已完成正式适配：11 个图标生成 32/64/128px 透明版本与 33 个配对 `.meta`，已接入 Cocos 并通过 Web/Release 构建、30 张截图和包体检查；重玩记录与纪录改用独立纪录图标，场景宝箱补齐宝箱图标，图标按钮改为自适应横向布局。进一步建立 lg/md/sm/dock 四档按钮变体，统一图标尺寸、字号、间距与内边距，文字按实际宽度测量并与图标整体居中。产出 `v0.1.0-rc.18-button-system`。真机预览：<https://t.zijieimg.com/i4NHBEnM/>。入口见 [B04 适配验证](<docs/validation/2026-12-09-b04-icon-pilot-validation.md>)。当前待真机清晰度与按钮规则复测、其余素材组适配与盲测。
>
> 2026-12-09 B05 标签/纹章：完成 10 个批量对象切片与 4 个派生星级，共 42 个透明 PNG 与 42 个配对 `.meta`；五档品级纹章、两套星级、未解锁/完成状态签和打法名牌已接入场景订单、订单说明、结算、宝箱装备与图鉴。129/129 测试、TypeScript、架构、Cocos 兼容、Web/Release 构建、30 张截图和工作区 validator 通过，产出 `v0.1.0-rc.19-b05-badges`。详见 [B05 适配验证](<docs/validation/2026-12-09-b05-badge-assets-validation.md>)。
>
> 2026-12-10 B07 核心器物与炉具：按实际对象边界校准切片，完成灯钩、灯架、灯罩托、犁铧、小铜钟、分光锤、错金錾、官模、风箱与炼器核心共 30 个透明 PNG 和 30 个配对 `.meta`；五件器物接入订单/图鉴，四件炉具接入炉具铺，圆形炼器核心接入战斗。131/131 测试、TypeScript、架构、Cocos 兼容、Web/Release 构建、30 张截图与工作区 validator 通过，产出 `v0.1.0-rc.20-b07-wares-tools`。真机预览：<https://t.zijieimg.com/i4NxPbBd/>。详见 [B07 适配验证](<docs/validation/2026-12-10-b07-wares-tools-validation.md>)。
>
> 2026-12-10 B08 场景器物 A：提灯环、走马灯架、钟舌、磬槌、香炉、佛前灯台、锄头、镰刀、耙齿与水关钩已完成正式适配，共 30 个透明 PNG 与 30 个配对 `.meta`；灯市街、古寺、农庄订单与订单说明已接入。133/133 测试、TypeScript、架构、Cocos 兼容、Web/Release 构建、32 张截图与工作区 validator 通过，产出 `v0.1.0-rc.21-b08-scene-wares`。真机预览：<https://t.zijieimg.com/i4NCprQ6/>。用户指出的钟舌、走马灯架等覆盖缺口已登记到 [素材覆盖缺口账本](<docs/design/2026-12-10-asset-coverage-gaps.md>)，最终整体补材时统一复核。
>
> 2026-12-10 B09 场景器物 B：线剪、花剪、手镜、发簪环、双喜镜、茶壶钩、钢索环、锚链、锚钩与器物通用器坯已完成正式适配，共 30 个透明 PNG 与 30 个配对 `.meta`；绣坊、渡口订单与订单说明已接入，通用器坯接入未知器物回退。135/135 测试、TypeScript、架构、Cocos 兼容、Web/Release 构建、34 张截图与工作区 validator 通过，产出 `v0.1.0-rc.22-b09-scene-wares`。真机预览：<https://t.zijieimg.com/i4Nqp5Qq/>。详见 [B09 适配验证](<docs/validation/2026-12-10-b09-scene-wares-validation.md>)。
>
> 2026-12-10 B10 角色与顾客：崔掌柜、铁匠学徒、守寺人、阿露、童伯、织坊师傅、老侃、丁九、苏儿、柳仙子已完成正式适配，共 30 个透明 PNG 与 30 个配对 `.meta`；五场景顾客已接入，四位扩展顾客完成资源登记。137/137 测试、TypeScript、架构、Cocos 兼容、Web/Release 构建、36 张截图与工作区 validator 通过，产出 `v0.1.0-rc.23-b10-characters`。真机预览：<https://t.zijieimg.com/i4NbdyK2/>。详见 [B10 适配验证](<docs/validation/2026-12-10-b10-characters-validation.md>)。
>
> 2026-12-10 B12 战斗核心元素：余火球、老火钳挡板、五类砖块、炼器核心、小铜钟 Boss 与 Boss 护盾已完成正式适配，共 30 个透明 PNG 与 30 个配对 `.meta`；修复砖块跨格重叠与 Boss 精灵被战斗背景遮盖问题。139/139 测试、TypeScript、架构、Cocos 兼容、Web/Release 构建、30 张截图与工作区 validator 通过，产出 `v0.1.0-rc.24-b12-combat`。真机预览：<https://t.zijieimg.com/i4NntPhc/>。详见 [B12 适配验证](<docs/validation/2026-12-10-b12-combat-validation.md>)。
>
> 2026-12-10 剩余 11 组统一整合：B01/B02/B03/B06、B11/B13/B14/B15/B16、B17/B18 三路并行处理并统一接入，新增 115 个逻辑素材、348 个正式 PNG；背景、面板、按钮、HUD、卡牌装备、特效、结算引导、图鉴皮肤、通用界面、球种与挡板均已接入。159/159 测试、TypeScript、架构、Cocos 兼容、Web/Release 构建、30 张截图与工作区 validator 通过，产出 `v0.1.0-rc.25-remaining-assets`。真机预览：<https://t.zijieimg.com/i4N3sWc5/>。样张固有缺口已进入 [最终补材账本](<docs/design/2026-12-10-asset-coverage-gaps.md>)。
>
> 2026-12-05 系统升级研究：完成项目现状审计与 2025-12 至 2026-12 国内外 AI 生成/辅助游戏项目 heavy 研究，形成 [完整研究报告](<deep-research-reports/2026-12-05-ai-game-upgrade-78b3/report.md>) 与 [升级决策包](<deep-research-reports/2026-12-05-ai-game-upgrade-78b3/decision-pack.md>)。用户已确认保留订单+打砖块骨架，做“爽感重构 + 打法命题 + 轻量交付叙事 + 视觉系统”升级，并确认完整 P0、A/B/E 样张标准、12 月 7—20 日每日排期与降级触发。已准备 [总实施计划](<docs/plans/2026-12-05-furnace-fire-system-upgrade.md>) 与玩法灰盒、视觉系统、素材管线三份专项计划；终稿审查建议已关闭，素材脚本旧 token 路径已修复并验证。用户已授权完整 P0，但要求暂停并换项目窗口；当前不修改游戏代码、正式设计或原始素材，未生成图片。换窗口后说 **“继续执行炉火计划”** 即从 A0 恢复。

## AI 第一次会话先读

1. [AGENTS.md](<AGENTS.md>)
2. [项目当前状态](<docs/project/STATUS.md>)
3. [比赛简报](<docs/project/competition-brief.md>)
4. [资料与来源清单](<docs/research/source-manifest.md>)
5. [文档管理制度](<docs/project/document-management.md>)
6. [技术栈](<docs/project/tech-stack.md>)
7. [路线图](<docs/project/roadmap.md>)
8. [AI 默认工作流](<docs/project/workflow.md>)

## 目录导航

| 目录 | 用途 |
|---|---|
| docs/project | 比赛简报、目录规范、文档管理、技术栈、路线图、决策、风险与项目评审 |
| docs/design | GDD、玩法、关卡、经济、UI/UX |
| docs/engineering | 架构、代码规范、构建发布、性能预算 |
| docs/validation | 测试计划、验收清单、试玩报告 |
| docs/research | 竞品、技术栈、平台、市场、比赛调研与来源 |
| deep-research-reports | 深度研究过程、证据包、终稿与引用 |
| docs/operations | 提交清单、发布记录、比赛运营 |
| docs/templates | 新文档模板 |
| game | Cocos Creator 游戏工程 |
| 魔砖 | 抖音原生空白项目与平台冒烟基线 |
| assets-source | 外部原始素材、授权证明与资产台账 |
| builds | 导出包与提交版本 |
| scripts | 工作区校验和自动化脚本 |
| tests | 引擎外自动测试与验收脚本 |
| tools | 第三方工具与本地工具说明 |
| _temp | 临时文件，不进入正式交付 |
| _archive | 用户确认后的归档内容 |

## 下一步建议

A 方向第一轮代码迁移与 Web 验收已完成，当前进入真机与盲测门禁：

1. 用 rc.27 真机预览 <https://t.zijieimg.com/i4NTuewH/> 复核全部 18 组素材的小尺寸清晰度、层级和触摸热区；
2. 按 [最终补材账本](<docs/design/2026-12-10-asset-coverage-gaps.md>) 做一次整体补材，优先处理战斗背景、9-patch、底部坞按钮、落物语义与结算顾客情节；
3. 完成 iOS/Android 真机矩阵、30 分钟稳定性、20 次前后台切换、性能与 5 人盲测；
4. 补齐授权、TRAE 证据链与提交材料，比赛版优先“好玩 + 好看 + 可提交”。

- 方向定稿：[《炉火不熄》玩法设计方向定稿（讨论结论）](<docs/design/analysis/2026-11-30-furnace-fire-direction.md>)
- 世界观设定集：[《炉火不熄》世界观与设定集](<docs/design/2026-11-30-furnace-fire-worldbuilding.md>)
- 文本资产规格：[《炉火不熄》游戏文本资产规格（开发用）](<docs/design/2026-11-30-furnace-fire-text-assets-spec.md>)
- 文本资产卷一：[《炉火不熄》游戏文本资产 · 卷一（实物素材）](<docs/design/2026-11-30-furnace-fire-text-assets-vol1.md>)
- [MVP 正式像素素材说明](<assets-source/furnace-fire/assets/mvp-formal-20261203/README.md>)
- 剧情决策与依据：[剧情玩法深度设计与剧情决策分析](<docs/design/analysis/2026-11-30-story-gameplay-deep-design.md>)
- 细节审查：[剧情玩法细节审查与优化建议](<docs/design/analysis/2026-11-30-story-gameplay-detail-review.md>)
- 调研综合：[剧情玩法社区调研与上瘾机制综合](<docs/research/2026-11-30-community-ideas-and-addiction-research.md>)
- 汇总视图：[前期调研与设计汇总](<docs/research/2026-11-29-research-and-design-synthesis-by-trae.md>)
