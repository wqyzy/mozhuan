# 三个开源项目对抖音小游戏新手开发的借鉴必要性评估

> **建议摘要：** 三者均非抖音小游戏新手必需品：官方/Cocos 是主路径，last30days 仅条件性用于英文社区调研，两个 OpenGame 主要借鉴 Web 原型与 QA 方法
>
> 1. 按用途分开采用：last30days 用于前期调研而非游戏工程，leigest519 仅作 Phaser Web 原型加速器，nexu-io 仅作 HTML5/JS 模板与 QA 方法库；两个 OpenGame 是独立仓库，公开元数据不支持同源分叉判断。
> 2. 采用前分别核查权利链：MIT/Apache-2.0 根许可证不能覆盖依赖、资产、第三方 IP、模型权重与生成物；leigest519 的 AGPL 依赖和 nexu-io 的混合资产许可应逐项确认。
> 3. 不要按效果宣称做预期：last30days 的证据是工程门禁与真实失效/修复记录，leigest519 是缺公开权重/脚本的论文基准，nexu-io 是缺独立复现的模板与自动 QA；本轮均未找到可支撑抖音成功的独立证据。
> 4. 若目标是直接获得可提审的抖音包，三者均不应作为基线：leigest519 需解决 DOM/tt、输入、包体与真机验证，nexu-io 仍只有未自动化的三步人工包装路径。
> 5. 新手先走官方 JavaScript/Canvas 或 Cocos Creator；只有存在明确调研、原型或 QA 需求时才引入三项目，并按第 9 节清单完成小规模验证后决定是否扩大使用。

## 目录

- [1. 三项目身份、内容构成与默认产物](#1-三项目身份-内容构成与默认产物)
- [2. 技术许可、依赖与权利链风险](#2-技术许可-依赖与权利链风险)
- [3. 工程质量、维护与安全](#3-工程质量-维护与安全)
- [4. 效果宣称、基准与独立证据强度](#4-效果宣称-基准与独立证据强度)
- [5. 抖音小游戏适配的技术差距](#5-抖音小游戏适配的技术差距)
- [6. 发布自动化、资质与商业化门槛](#6-发布自动化-资质与商业化门槛)
- [7. 新手借鉴必要性与替代路径](#7-新手借鉴必要性与替代路径)
- [8. 关键冲突、缺口与结论强度](#8-关键冲突-缺口与结论强度)
- [9. 新手采用前的最小验证清单](#9-新手采用前的最小验证清单)

## 1. 三项目身份、内容构成与默认产物

三个项目不属同一产品类别；两个 OpenGame 的公开元数据未显示直接 fork 关系，不能据此认定同源或衍生关系，不能合并评价。

| 比较项 | last30days-skill | leigest519/OpenGame | nexu-io/opengame | 证据边界 |
|---|---|---|---|---|
| 身份与技术栈 | 多语言研究工具链：截至 2026-11-29 为 v4.8.1，由 Agent Skill 规范、Python 研究引擎、Go MCP 服务和 Rust 计算核心组成，并提供多种宿主安装入口。[1][2][3] | 版本 0.6.0 的 TypeScript/Node monorepo，要求 Node.js ≥20；包含 CLI、core、SDK TypeScript、test-utils 与 agent-test 工作区，CLI 入口为 `opengame`。[4][5] | 游戏工程工作台：由 React/TypeScript Studio、Node/TypeScript 本地服务与 stdio MCP、12 个游戏工具、技能和 18 份手册、模板库、Model Gateway 及 trailer 管线组成。[6][7] | 版本与运行栈来自仓库清单、规范和目录快照；组件存在不等于已完成功能验收。 |
| 核心组件与工作流 | 多源并行检索后依次进行实体解析、日期过滤、互动与相关性评分、去重聚类，再由宿主模型综合为带逐项来源引用的近期简报；输出包括 Markdown、可选 HTML/Atom 研究库及 schema_version 1.4 的 Agent JSON。[8][1][9] | 生成链路固化为六阶段：分类与脚手架、GDD 设计、资产生成、配置与场景注册、代码实现、构建与运行验证；关键工具包括 `classify-game-type`、`generate_gdd`、`generate-game-assets` 和 `generate-tilemap`。[10][11] | 通过本地 MCP 与 Studio 覆盖创建、读取、文件编辑、元数据、验证、仿真、试玩、封面捕获、状态、本地发布和 gameplay trailer；12 个 `openmotion_game_*` 工具是主要执行面。[6][7] | 工作流描述证明设计或实现路径存在，不单独证明每步稳定成功。 |
| 数据源、玩法模块与模板内容 | Reddit、Hacker News、Polymarket 和公开 GitHub 可零配置运行；X、YouTube、TikTok、Instagram 取决于凭证、CLI、网络、opt-in 或付费服务。中文来源含请求式启用的小红书，以及默认关闭、可免费 opt-in 的掘金和 V2EX；未发现原生抖音接入证据。[8][12][13][14][15] | 模板体系由通用 core 和五类玩法模块组成：platformer、top_down、grid_logic、tower_defense、ui_heavy；默认游戏模板使用 Phaser 3.90.0、TypeScript 5.8.3 与 Vite 6。[16][17] | 目录含 277 个 `game.json`，其中 27 个有本地 `index.html`，250 个为卡片/封面驱动并通过托管包按需下载；README 的 25 款为 10 款竖屏、15 款横屏，新增 fruit-gym 与 slacking-evo 后本地入口达 27 个。[18][6][19][20][7] | 来源清单、玩法模块、模板卡和真实可玩性不是同一口径；模板数量冲突见下表。 |
| 默认输出与平台形态 | 默认交付 Markdown 简报，可选 HTML/Atom 研究库及 Agent JSON；全树、代码检索和发布资产均未见游戏工程、引擎场景、抖音 `game.json`、小游戏包体或提审产物，属于前期调研的间接连接。[8][9][2][21][14][15] | 默认交付 Phaser/TypeScript/Vite 浏览器 Web 游戏项目；main 树未发现 `game.json`、`douyin`、`wechat` 或小游戏导出适配器，公开材料未提供可直接导入抖音小游戏工程或已完成提审的证据。[17][5][22] | 模板 `game.json` 是 `entry=index.html` 的游戏元数据，不是抖音启动配置。抖音小游戏路径仍是获取 AppID、在 DevTools 手工建项目/移植/上传、手工提审三步；另一 `douyin` 目标生成互动空间单文件 ZIP，平台视频导出则只交接 MP4 制作指令，均非小游戏上传器。[23][24][25][26][27][28] | 默认产物判断不等于断言完全不能二次移植；“有发布入口”也不等于能生成可提审的抖音小游戏包。 |
| 两个 OpenGame 的关系 | 不属于本行同名仓库关系判断范围。 | 与 nexu-io/opengame 在公开元数据上不是 GitHub fork：创建于 2026-04-20，根包名为 `@opengame/opengame`。[29][4] | 创建于 2026-11-25，根包名为 `openmotion`；README 致谢表未列 leigest519/OpenGame。[30][31][6] | 公开元数据不支持同源分叉判断，但不能仅凭 fork 字段和致谢缺失绝对排除未声明的代码借鉴。 |
| 内容口径与静态可验证性 | 本单元未提供与其他项目同口径的目录数量或可玩性统计。 | 本单元未提供与其他项目同口径的目录数量或可玩性统计。 | README 宣称 25 款可直接游玩，当前目录却有 277 张模板卡（扣除 3 个 withdrawn 后为 274 张），不能把目录卡数量当成本地游戏数量。对可读取的 26/27 个本地入口的静态扫描均发现 canvas 与 script，3 个本地资源引用未发现缺失或外链；826,137 字节的 harbor-skirmish 入口未解析。[6][18][32] | 静态检查未执行浏览器，只能支持入口结构与引用存在，不能证明 27 款全部实际可玩。 |

## 2. 技术许可、依赖与权利链风险

三个根许可证均较宽松，但代码许可不能自动覆盖依赖、模板资产、第三方 IP、模型权重或生成物。

| 许可层级 | last30days-skill | leigest519/OpenGame | nexu-io/opengame | 风险与待核实项 |
|---|---|---|---|---|
| 根许可证与版权声明 | 根许可证为 MIT，版权声明为 Copyright (c) 2026 Matt Van Horn。[33] | 根许可证为 Apache-2.0；附录列有 Copyright 2025 Google LLC、Copyright 2025 Qwen 和 Copyright 2026 OpenGame contributors。[34] | 根许可证为 Apache-2.0，但附录仍保留 `Copyright [yyyy] [name of copyright owner]` 占位符，未填写具体版权人。[35] | 产品版 OpenGame 存在明显的版权声明文本缺口；根许可证宽松不等于第三方权利已被一并授权。[35] |
| MIT 与 Apache-2.0 的核心义务 | MIT 允许使用、复制、修改、合并、发布、分发、再许可和销售软件；所有副本或实质部分须保留版权声明与许可声明。其文本没有明示专利许可、商标许可或源码披露义务条款。[33] | Apache-2.0 同时授予版权许可和有限专利许可；若针对 Work 或 Contribution 提起专利侵权诉讼，该 Work 的专利许可自起诉之日起终止。再分发须提供许可证、标记修改文件、保留相关通知，并在存在 NOTICE 时传递归属声明；第 6 条不授予商标使用权。[34] | Apache-2.0 的核心义务与学术版相同：版权与专利授权、专利诉讼终止条款、再分发通知义务以及不授予商标权。[34] | MIT 与 Apache-2.0 均可支持商用，但义务不同；两者都不能被推导为覆盖第三方 IP、模型输出或供应商资产。[33][34] |
| 关键依赖许可 | `pyproject.toml` 声明空的生产运行时依赖，仅列出 pytest、pyyaml、towncrier 等开发依赖；内嵌 bird-search 采用 MIT。[36][37] | Phaser 3.90.0、@modelcontextprotocol/sdk 1.29.0、openai 5.11.0、@google/genai 1.30.0、react 19.2.5 分别为 MIT 或 Apache-2.0；但直接依赖 @imgly/background-removal-node 1.4.5，其上游 LICENSE.md 为 GNU AGPL v3。[38][39] | three 0.183.2 为 MIT，hyperframes 0.9.7 与 puppeteer-core 25.16.0 为 Apache-2.0，miniprogram-ci 2.1.31 为 MIT，gsap 3.15.0 为 Standard “no charge” license。[40] | 学术版最高风险为 AGPL 依赖：修改后再分发可能要求整个衍生作品按 AGPL 授权，远程网络交互还可能须提供对应源码；是否触发取决于集成、修改、分发/服务方式。[39] 产品版 GSAP 现行标准许可允许商用，但禁止无代码建站竞争用途、为制造竞争产品逆向工程及删除专有通知；历史 HTML 注释旧收费规则不作现行依据。[41] |
| 组件与资产许可 | 根 MIT 之外，内嵌 bird-search 另有 MIT 许可。[37] | 内嵌 ripgrep 采用 Unlicense/MIT 双许可，可按其中之一使用。[42] | 组件与素材许可混合：Higgsfield 移植手册为 MIT，HeyGen Studio/模板库为 Apache-2.0，Three.js 为 MIT，KayKit 角色包为 CC0，DiceBear Micah 封面为 CC BY 4.0，字体为 SIL OFL 1.1。[43][44][45][46][47][6][48][49] | “全栈开源”不等于所有资产统一采用 Apache-2.0；外部模型资产按各自许可管理，素材层同时包含 MIT、Apache-2.0、CC0、CC BY 4.0 和供应商条款。[6][50] 采用时须建立逐资产许可清单并履行署名等义务。 |
| 第三方 IP、模型权重与输出权利 | README 列举 Reddit、HN、Polymarket、GitHub 及可解锁的 X、YouTube、TikTok 等第三方内容源；根 LICENSE 只覆盖 software and associated documentation files，未把这些平台内容或引用片段重新授权给输出使用者。[8][33] | README 的精选 demo 展示 Marvel Avengers、Harry Potter、Star Wars、Squid Game 等第三方 IP 名称及对应 demo 链接；根 Apache-2.0 不授予商标权，当前公开材料中未见单独商业授权证明。[22][34] README 描述 GameCoder-27B，但未提供可核验的权重下载地址或独立模型许可证，根仓库 Apache-2.0 不能直接作为权重许可证明。[22] | 外部模型资产按各自许可管理；BYOK、账号订阅和 Cloud 额度的权利与计费由实际供应商或账号系统决定。[50][51] | 三者均无统一生成物所有权条款；权益取决于供应商、素材来源及用户协议，不能由根许可证推导生成物归使用者或可自由商用。[8][52][51][50] 两个游戏项目的模型服务条款独立于代码许可：OpenGame 的 Qwen/第三方 API 适用供应商条款，产品版 BYOK/Cloud 权益与计费由实际账号/供应商决定。[52][51] |
| 抖音侧版权、肖像、隐私与 AI 标识 | 研究简报中的平台内容与引用片段仍须按原来源核查版权和引用边界；MIT 代码许可不会清除这些风险。[8][33] | 含知名 IP 的 demo 名称及链接不能直接用于抖音提审，应替换、修改或补齐授权；使用真人肖像、语音或个人信息时还须核对同意与处理依据。[22][53] | 模板素材与 AI 生成内容须逐项保留来源、许可和授权证明；涉及真人肖像、个人信息或生成合成内容时，同样需核查法律与标识要求。[50][53][54] | 《著作权法》覆盖软件、美术、音乐、视听作品，使用他人作品原则上须许可，例外包括个人学习研究欣赏和适当引用。[55] 《民法典》禁止伪造等侵害肖像权，个人信息处理须合法正当必要并满足同意、公开规则、目的方式范围等条件。[53] 《人工智能生成合成内容标识办法》要求符合条件的服务提供者添加显式/隐式标识，用户发布生成合成内容须声明，应用分发平台审核须说明是否提供 AI 服务。[54] 抖音 2023-04-23 指引要求自查并替换/修改未授权知名形象，有授权须提审前上传证明，名称、简介、头像、游戏和分享素材均可能涉侵权。[56] 本单元为 2026-11-29 静态取证，未安装依赖、运行模型、下载 LFS 或提审，不构成法律意见；抖音细则提审前复核。 |

## 3. 工程质量、维护与安全

工程广度不等于发布成熟度：last30days 的 CI 与发布记录最完整，leigest519 维护放缓，nexu-io 处于高热度但 CI 仍有失败的发布冲刺期。

| 工程维度 | last30days-skill | leigest519/OpenGame | nexu-io/opengame | 结论强度 |
|---|---|---|---|---|
| **last30days 测试、CI 与安全** | 静态树有 **421 个** tests/test_*.py、150 个 lib Python 文件，覆盖率门槛 **81%**；2026-11-28 的 Validate 运行中，rust-core、tests、windows-process-tree、mcp-tests、eval 五项均成功。[21][36][57] 近期提交活跃，v4.8.1 于 2026-11-28 发布并带 10 个资产，涉及 Rust core、Juejin、保存文件名和 Retry-After 等修复。[58][2] Security 工作流配置依赖审计、依赖变更审查、TruffleHog 和 Semgrep；对应运行整体成功，但 Semgrep 为 continue-on-error 的 advisory-first，且该 push 运行未触发仅面向 PR 的 dependency-review。[59][60] | —（本行证据仅覆盖 last30days） | —（本行证据仅覆盖 last30days） | **强：测试规模、门禁配置与指定运行结果均可核验；中：实际安全水平。** CI 成功不等于零漏洞、无密钥泄露或所有安全门禁均强制阻断。 |
| **leigest519 测试、发布与上手** | —（本行证据仅覆盖 leigest519） | 静态树可识别 **377 个** TypeScript test/spec 文件；CI 覆盖 macOS/Ubuntu/Windows × Node 20/22/24，并执行 build 与 test:ci。2026-09-03 的 Qwen Code CI 成功，9 个 test job 全部通过。[5][61][62][63] 但发布未成熟：Releases 为空，README 仍建议源码安装；2026 年 5 月至少 6 次定时 Release 失败，尽管工作流已配置 nightly 与每周 preview。[64][22][63][65] 上手口径也不一致：根配置要求 Node ≥20，.nvmrc 固定 20，Quick Start 却写 ≥18；issue #41 报告按文档运行后无文件、无日志，issue #19 仍询问模型位置与硬件要求，两者均 open 且无评论。[4][66][16][67][68] Debug runner 只执行 build/test 和 dev 启动探针，不解释错误，也不做浏览器交互测试；6 个 demo 压缩包仍是 LFS 指针，抽查对象约 489.8 MB，本轮未下载，不能确认其完整可玩性。[69][70] | —（本行证据仅覆盖 leigest519） | **强：测试矩阵、空 Release、上手冲突和 open issue；弱：demo 实际可玩性。** 证据来自仓库、源码与 CI 元数据，未安装运行或下载 LFS；代码库健康不等于生成游戏在真机、长期运行或抖音容器中稳定。 |
| **nexu-io 资源、CI、安全与 QA** | —（本行证据仅覆盖 nexu-io） | —（本行证据仅覆盖 nexu-io） | 仓库约 **1.02 GB**，当前工作树建议目标为 **128 MiB**，.lfsconfig 默认排除 LFS；106 个媒体路径呈指针大小，抽样确认 LFS pointer，克隆与素材获取成本不低。[30][71][18][72] package.json 仍为 0.0.1，要求 Node ≥22.18.0，Releases 为空。[31][73] 快照对应的 10 个 CI jobs 中 transcript、export、standalone 三项失败，七项通过，且模板 playtests 已暂停；四天内至少 100 次提交，显示高强度变化而非稳定交付。[74][75][76][77] 本地服务默认仅绑定 127.0.0.1:4173，并限制 Host/Origin，但允许改绑 0.0.0.0 或 ::，部分 Bearer/授权 webhook 路由豁免；供应商密钥以明文 0600 文件存放于 0700 目录，不用系统 keychain。[78][79][51][80] 可读取的 26/27 个本地入口均含 canvas/script，3 个本地资源引用未发现缺失或外链，但最大入口未解析，不能证明 27 款全部可玩。[18] 自动 QA 覆盖外链与模块图、logic.js 六导出和 50-tick smoke、1–4 人最多 10,000 tick 仿真，以及 1–4 个无头 Chrome 的 390×844 窄屏检查；但 logic.js 禁 import/require、Math.random、Date.now，VM 超时 50ms，无头测试不覆盖后台悬挂、真机性能、音质或人工玩法验收。[81][7] | **强：仓库体积、指定 CI 成败、安全配置与 QA 范围；中：整体成熟度判断。** 默认本地限制不是不可突破的隔离；自动门禁通过不等于发布物、GPU 性能或抖音真机稳定。 |
| **社区维护与发布结构** | 贡献者 **190 人**，自 2026-10-30 以来提交 **242 次**；开放/关闭 issue 为 **4/317**，开放/关闭 PR 为 **5/1,294**；Releases 返回 **89 个版本**。[82][83][84][85][86][87][88] | 贡献者 **3 人**，同期提交 **0 次**；开放/关闭 issue 为 **10/3**，开放/关闭 PR 为 **3/13**；最后推送 2026-09-03，最近四次提交主要维护 README 或 demo 链接，Releases 为空。[89][90][91][92][93][94][29][95][96] | 贡献者 **15 人**，同期提交 **144 次**；开放/关闭 issue 为 **0/0**，开放/关闭 PR 为 **79/77**；Releases 为空。[97][98][99][100][101][102][103] | **强：同一抓取日的维护与发布计数；中：社区健康度解释。** 数据统一取自 2026-11-29 的 REST/Search API，issue 与 PR 分开计数。高 PR 量不必然等于已合并或已采用；0 issue 也可能反映历史短或反馈入口使用不足，不能据此认定更可靠。 |

表注：last30days 的测试数量来自静态树，覆盖率是配置门槛而非本轮实测值；两个 OpenGame 的 CI 结论仅覆盖指定提交。本轮未安装依赖、未执行模型生成、未下载 LFS 大文件，工程与效果判断均保持源码级、静态审计级或 CI 元数据级，不升级为真机实测。

## 4. 效果宣称、基准与独立证据强度

三者都缺少抖音小游戏端的独立成功证据；效果证据分别停留在离线夹具与 issue 修复、论文有效运行均值、模板静态审计与自动 QA 三个不同层级。

| 证据层 | last30days-skill | leigest519/OpenGame | nexu-io/opengame | 可支持的结论 |
|---|---|---|---|---|
| last30days 效果与失效历史 | 离线固定夹具基线为引用 grounding、时间窗遵守、覆盖率、确定性均 1.0，簇一致性 0.8；但评估不调用 LLM 或网络，Jaccard/retention 不是真值指标，不能证明真实检索准确性、中文平台效果或抖音调研质量。[104][105][106] 真实事故另行记录：v3.18.0 一次检索的 8 个簇中 3 个为纯噪音、8 条热评仅 3 条可用；v4.7.0 收集 37 条证据却渲染“Nothing solid this window”，对应修复 PR 已合并。[107][108][109][110][58] Serper 短窗曾出现 15 条返回中 8 条有日期但 0 条过日期门，Reddit 429/403 曾被报为成功空结果，TikTok 超时后丢弃已获得的 19 个话题与 11 个视频；相关 PR 均已合并。[111][112][113][114][115][116] 另有 compact 保存收集 139 条却仅落盘 top-8、131 条不可读，以及阿拉伯语主题触发 UnicodeEncodeError；两者均有合并修复，但引用追溯缺修复后的独立复测，阿拉伯语案例也不能外推为当前中文效果。[117][118][119][120] | — | — | 可确认存在可重复的离线回归门禁和可追踪的失效—修复记录；不能据此确认真实检索质量、中文平台表现或抖音调研效果。修复合并不等于所有相关失效已被独立验证消除。 |
| leigest519 论文基准 | — | 论文协议为 150 个自然语言提示、五类游戏、每任务 3 个随机种子取均值，BH/VU/IA 均为 0–100 分，主表只统计有效运行，流水线失败单列。[11] OpenGame + Claude Sonnet 4.6 的 BH/VU/IA 为 72.4/67.2/65.1，较同后端 Cursor 高 5.6/5.8/6.2 分；GameCoder-27B 配置为 63.9/57.0/54.1，高于 OpenGame + Qwen-3.5-27B 的 62.8/53.8/49.8，但最好成绩来自 Claude 配置。[11] 完整系统仍有约 34.9% 加权机制要求部分或完全未满足；题材也不均衡，平台跳跃、俯视射击 IA 为 76.8、71.4，策略与 Puzzle/UI 降至 58.2、52.6，后两者失败更常静默发生。[11] | — | 可支持“在论文协议下，完整系统相对同后端基线有提升且自研模型配置有效”的有限结论；不能把有效运行均值写成稳定产品效果，也不能忽略约三分之一的机制缺口和题材差异。 |
| leigest519 可复现性与 demo | — | 截至 2026-11-29，所查仓库树、Releases、README 与 issue #5 未找到公开 GameCoder-27B 权重或 OpenGame-Bench 基准脚本；README 仍写评测流水线“will be released soon”，Releases 返回空数组，发布请求仍 open，故独立复现缺关键材料。[22][5][64][121] README 展示 6 个精选 Web demo，但源码包在仓库中为 Git LFS 指针；抽查 Marvel 指针声明 489,809,575 字节，本轮未下载，不能确认全部 demo 的可玩性或完整性。[22][70][5] | — | 论文数值与精选 demo 只能保留为项目方证据；在权重、基准脚本和可审计源码可得前，不能声称独立复现了论文结果，也不能把 demo 画廊当作完整可玩性验收。 |
| nexu-io 自动 QA 与营销宣称 | — | — | 自动质检包含外部主机白名单与本地模块依赖检查、logic.js 六个命名导出与 50-tick smoke、1–4 玩家且最多 10,000 tick 的 idle/reference 仿真，以及 1–4 个无头 Chrome 客户端和 390×844 窄屏布局检查。[81] 边界同样明确：logic.js 禁止 import/require、Math.random、Date.now，VM 单次超时 50ms；无头测试静音、阻断外网并强制页面可见，不测后台悬挂，FPS 仅是 requestAnimationFrame 节奏而非 GPU 性能验收。[81][7] README 的“AAA-grade 3D worlds”“monetization-ready viral mini-games”和仓库描述的“100+ viral games”均为项目方自述，未找到可复现质量基准、真实玩家数据或独立上手复现；项目未提供真实收入数据，所检查的标签匹配代码不计算收入，239 个含“TOP赚钱”标签的 game.json 也只是 UI 徽章匹配。[6][30][122][123][124][7] | 可确认其浏览器模板具备较具体的自动化检查设计；不能把自动截图、smoke、仿真或营销标签升级为音质、真机性能、人类可玩性、病毒传播或商业化效果证明。 |
| 第三方证据与采用信号 | 第三方评价不一致：掘金测评称中文支持较弱，社交样例混合 mock 结构或作者案例；博客园主要作架构与热度拆解，均不足以证明整体研究准确性。[125][126] DEV 作者在 Raspberry Pi 4 上记录 Hermes 识别、安装并启用 1 个 skill，但未展示完整研究输出，安装器同时出现 Gen/Snyk 高风险提示。[127] 76,940 Star、190 个贡献者属于热度信号，不是抖音采用或收益证明。[128][82] | 搜狐文章记录复仇者联盟与双人问答格斗 Web 游戏演示并称已试玩、功能较健全，但没有可复现版本、完整 prompt 日志或独立基准脚本，其“150 个测试”也未给可核验数据表，只能视为单一弱可信试玩证言。[129][130] 3,267 Star 与近 30 天零提交、入门 issue 仍开放并存，说明热度不能替代维护与上手验证。[29][90][131] | AlphaSignal 将 nexu-io/opengame 描述为本地 MCP 服务器加 React Studio，列出 25 个可编辑模板、12 个 MCP 工具和设计/验证记录，但属于项目介绍而非独立试玩复现，未提供抖音 AppID、审核通过或收益证据。[132] 3,043 Star、两日约 286.7% 的跨来源 Star 增长、0 用户 issue 与 79 个开放 PR 更符合发布冲刺特征，不能等同于真实采用。[30][133][134][101][132] | 三项目的独立证据最多分别达到“安装/使用记录”“单一试玩证言”“第三方技术描述”层级。本轮未找到同时具备第三方主体、可复现材料、抖音 AppID 与审核通过记录的成功案例，也未找到可审计的抖音收入、投放 ROI 或上架转化数据；这是公开检索缺口，不等于相关数据不存在。 |

## 5. 抖音小游戏适配的技术差距

没有项目提供即插即用的抖音包；leigest519 的 Phaser/DOM 模板需要实质移植，nexu-io 当前只提供人工包装路径，last30days 不进入游戏生产链。

| 适配层 | 抖音要求 | last30days-skill | leigest519/OpenGame | nexu-io/opengame | 缺口强度 |
|---|---|---|---|---|---|
| 平台运行时与稳定性基线 | 必须有 `game.js`、`game.json`、`project.config.json`；运行于无 BOM/DOM 的 JavaScript VM，仅提供 `tt` API 与 `GameGlobal`。未分包总代码包不超过 20MB；分包后整体不超过 20MB、主包不超过 4MB、单分包不超过 20MB，开通虚拟支付后整体与单分包上限为 30MB。自审要求持续运行 10 分钟以上无问题，前后台切换不得黑屏、白屏或闪退，并需适配刘海屏、挖孔屏。[135][136][137] | 不进入游戏运行时层。 | 需按三文件结构、包体和 10 分钟稳定性逐项实测；本层证据只给出平台门槛，不构成项目兼容性结论。 | 需按三文件结构、包体和 10 分钟稳定性逐项实测；本层证据只给出平台门槛，不构成项目兼容性结论。 | 高：属于平台硬门槛，项目符合性不能由静态模板推定。 |
| 三项目默认产物匹配 | 抖音工程需要平台启动配置、入口与运行时桥接；模板元数据或视频发布指引不能替代小游戏包。 | 文件树包含技能、脚本、测试和文档，未见 `game.js`、`game.json`、`project.config.json` 或抖音小游戏导出；不能作为游戏工程模板。[1][138] | core 模板是 Vite + TypeScript + Phaser 3.90.0 浏览器工程，入口为 `index.html` 引用 `/src/main.ts`；HEAD 全树未见 `game.json`、`project.config.json` 或抖音平台导出，默认产物不能直接作为抖音小游戏包。[17][139][140] | `queen-run-3d` 的 `game.json` 是含 `entry=index.html`、genre、style、plays、likes 等字段的模板元数据，不是抖音启动配置；Platform export 只交接视频编辑指令、由用户自行上传，文档明确不增加账号连接或直接发布，也未实现小游戏移植与上传。[23][27][28][141] | 高：三者均不提供可直接提审的抖音小游戏成品；last30days 无游戏产物，leigest519 是 Web 工程，nexu-io 仍缺移植与上传实现。[1][139][141] |
| leigest519 的 Phaser 移植断点 | 抖音运行时要求处理 DOM/tt 差异、触摸事件、安全区、资源与包体、前后台生命周期、音频及按需平台服务；发布前还需抖音 IDE 与真机验证。 | 不进入移植链；本行只评估 leigest519 的静态工程断点。 | **首要断点**：`index.html`、Phaser `parent`/`dom.createContainer`、`document` 键盘与点击事件、DOMElement 和 Tailwind UI 均依赖 DOM，需要引擎小游戏 adapter 或运行时/UI 层重写；Enter/Space/ESC 与 DOM click 不能替代 `tt.onTouchStart/Move/End/Cancel` 的触摸输入层。[135][142][143][144][145][146] **第二批断点**：1152×768 固定逻辑分辨率与 FIT/CENTER_BOTH 只解决画布缩放，不解决安全区、横竖屏及右上角退出/胶囊按钮遮挡；`asset-pack.json` 与 `/assets/...` 绝对路径需重写，并补充包体预算、分包与真机加载验证。[147][143][148][149][150][136] **按需追加**：入口直接创建 Phaser 游戏且只有场景内暂停，需要补 `tt.onShow`/`tt.onHide` 对状态、音频和计时器的处理；音频需验证格式、自动播放限制与 Android 并发限制；登录、分享、广告、支付及网络请求需按产品需求接入 `tt` 能力，并使用 HTTPS 合法域名白名单。[143][151][152][144][153][135][154] Debug Skill 仅运行 build/test/dev 探针，不包含抖音 IDE 或真机验证，必须另加导入编译、真机前后台、触摸、音频、包体与性能门禁。[69][155] 以上为静态风险排序，未实际构建或真机验证，不是工时估算或兼容性保证。 | 待验证：本单元证据只覆盖 leigest519 的源码级断点，不能推定 nexu-io 的移植成本。 | 高→中：入口/配置与 DOM/tt 运行时、触摸输入为首要；资源路径、包体与分包为第二批；生命周期、音频按玩法依赖追加，登录/广告/支付/网络按产品需求追加；抖音 IDE 与真机验证是独立发布前门禁。[135][144][136][152][155] |
| 引擎、性能与验证门禁 | 官方当前列出的已适配引擎为 Cocos、Laya、Egret，可由引擎直接导出抖音小游戏产物。2026-06-01 版性能标准按系统、机型档位和品类给出参考；平台不再提供网络性能参考，开发者需自行监控延迟与失败率。离线运行由厂商按需求决定，并非强制。iOS 高性能模式需在 `game.json` 配置 `enableIOSHighPerformanceMode`，门槛为抖音客户端≥31.6.0、基础库≥3.43.0、iOS≥14.5；不满足时回退普通模式，两种模式均须正常运行。平台建议平均内存不超过 800MB、峰值不超过 1.1GB，且真机调试暂不支持高性能模式。[156][157][158][159] | 不适用：不参与引擎、性能或真机验证实现。 | Phaser 3.90.0/Vite 模板不在官方 Cocos/Laya/Egret 直接导出路径内；需更换为已适配引擎，或自行补齐相当于引擎 Adapter 的 BOM/DOM、触摸、音频、缓存和网络兼容层，不能把 Vite 构建结果直接视为小游戏包。[17][156][135] | 待验证：本单元没有 nexu-io 的引擎适配、包体或真机性能数据，不能据文档指引认定其已具备抖音工程能力。 | 高：引擎路径与真机门禁均需补齐。未安装抖音 DevTools、未生成或上传项目、未提审；实际包体、真机帧率、10 分钟稳定性、安全区、广告/支付/实名接口联调及审核结果均未验证。性能参考不能替代项目实测，网络指标也无平台统一阈值。[137][157] |

## 6. 发布自动化、资质与商业化门槛

nexu-io 的抖音路径仍是三步人工 SOP；微信后端更完整，但上传门禁并不等于移植质量保证。平台资质、审核与商业化规则也不由任一生成工具自动满足。

| 门槛 | last30days-skill | leigest519/OpenGame | nexu-io/opengame | 平台约束/结论 |
|---|---|---|---|---|
| 主体资质与 ICP 核准 | 不参与主体入驻、备案或上架；本单元证据未显示其提供相关自动化。 | 定位为 agentic coding 框架；本单元证据未显示其提供主体资质或备案能力。 | 发布工作流不能替代主体审核；即使完成本地状态，仍需开发者自行满足平台准入。 | 个人可创建小游戏，但需清晰可见的身份证正反面，主体类型审核后不支持变更[160]；上架前须完成核准并取得 ICP 核准号，无版号小游戏需先完成备案[161]。 |
| nexu-io 抖音发布路径 | 无直接作用。 | 无直接作用；可先做 Web 原型，但不能据此视为小游戏工程。 | 仅三步人工 SOP：获取 AppID→在抖音 DevTools 移植并上传测试版→扫码试玩后在后台提审，明确标注“not automated yet”[141]。当前状态靠 stepIndex、WAITING 和按钮确认，无真实上传回执[162]；OpenDesign 尚不能把游戏转为小游戏项目或上传，抖音会话不调用工具、不改文件、不声称未验证的平台结果[141][162]。DevTools 检测仍为 TODO，CLI 上传只是待核对建议[163]。 | 官方 CLI 支持登录、预览和上传，npm 最新版为 2.1.2[164][165]；但 tmg upload 的输入已是小游戏项目，上传后仍需在开发者后台选择测试版本提审、发布[164][158]。本次未安装、登录或上传实测，账号权限、会话有效期、真实回执和失败恢复仍未知。 |
| 微信发布路径作为对照 | 无直接作用。 | 无直接作用。 | 微信后端状态机包含 account、appid、key、ip、port、preview、upload 及 testers/category/review/filing/release，可区分 done、todo、blocked、unknown，并处理上传结果不确定的情况[166]。但 portReady 只在 status() 中检查 game.js、game.json、4 MiB 包体和 smokeTest[166]；upload 实际强制检查 AppID、版本、描述、私钥、项目目录及 game.js/game.json，不检查 portReady、totalBytes、smokeTest 或 project.config.json[166]。测试 fixture 也显示未写 port-report.json 仍可 upload[167][168][169]。 | 微信发布流程自动化比抖音完整，但不能等同移植质量保证；包体与 smokeTest 仍是 Agent 流程和人工检查层门禁，而非上传接口的强制前置条件[141][163][166]。 |
| 内容、广告、隐私、AI 标识与支付 | 可辅助英文社区与规则调研，但不生成合规证明。 | 可生成内容，但工具输出不自动满足平台审核。 | 可生成并包装 HTML5/JS，但不能自动保证内容、广告、隐私、AI 标识和支付合规。 | 侵权、违法内容列为 P0，开始画面需标明批准文号、网络游戏出版号和著作权登记号，并全文登载健康游戏忠告[137]；禁止未经用户允许触发广告、诱导误触及把激励视频作为关卡解锁前置条件[137]。隐私遵循最小必要、敏感信息单独同意、不满十四周岁需监护人同意[137][170]；小程序公告要求对其提供的人工智能生成内容显著标识，下载、复制、导出文件也须保留标识；小游戏内的具体适用与展示方式需复核[171]；安卓虚拟支付限制未成年人付费，禁止账号租售、游戏币及虚拟道具交易和代玩服务[172]。具体侵权与合同问题需专业法律复核；本次未安装 DevTools、未上传提审，真机帧率、稳定性、安全区及广告/支付/实名接口联调均未验证。 |
| 抖音变现规则与成本 | 不提供变现能力。 | 不提供平台结算或买量能力。 | 本地栈免费，但不保证广告/内购接入、审核通过或收入。 | 广告投广场景开发者获得 90% 现金收益，非投广场景为 60%[173]；一般内购为 60%，满足上个半月复访 DAU 渗透率≥15%、8 个审核通过搜索词、开通钻石能力并签约等条件后，下个半月投广场景为 90%、非投广为 80%[174]。分成不是净收益，还受税费、发票与结算条件影响[173][174]。买量任务须以已上线小游戏为前提，存在 CPA、CPM、一口价等模式并按月结算；2020 年官方介绍不能作为 2026 年当前单价或预算门槛[175]。侵权、涉赌、色情、欺诈、虚假交易或引导绕过平台收银台，可导致取消减免、分成降至 60%、追回收益[174][176]。本轮未找到可审计的抖音收入、投放 ROI 或第三方上架转化数据，不推断盈利。 |
| 三项目商业路径 | 免费来源为主；X、YouTube、TikTok 等需要用户凭据、浏览器会话、CLI 或第三方付费服务，README 未显示项目方软件订阅价[8]。 | 运行时需要 OpenAI-compatible API key，图片、视频、音频和推理 provider 分别配置；README 称评估管线后续发布，未显示商业定价[22]。 | 本地开源栈不收软件订阅费，可连接 OpenDesign Go[6]。Go 月付首月 8 美元、年付 84 美元；每月 220 美元是 DeepSeek V4.1 Flash Eco 最高等值额度，不是现金或通用额度，Go 不含旗舰模型及图像、音视频模型额度[177]。推荐奖励入口 PR 未验证实际到账[178]。 | README 中“AAA-grade 3D worlds”和“monetization-ready viral mini-games”属于项目定位；当前能力仍是 HTML5/JS 导出和人工平台包装，微信、抖音等引导发布列为 Roadmap（In Progress）[6]。价格按 2026-11-29 官方页面快照引用，首月优惠、价格与额度可能调整。 |

## 7. 新手借鉴必要性与替代路径

三个项目都不是必要条件：官方 JavaScript/Canvas 与 Cocos Creator 已覆盖入门到发布主流程；三者的价值应定位为可选、条件性的加速器或方法库。

| 新手任务 | last30days-skill | leigest519/OpenGame | nexu-io/opengame | 建议与停止条件 |
|---|---|---|---|---|
| 官方与 Cocos 替代路径 | **不应作为开发基线**。零基础可先用抖音官方 JavaScript/Canvas 教程完成首个可玩游戏、模拟器测试和真机预览，无需引入 last30days。[179] | **不应作为开发基线**。需要组件化、编辑器化开发时，Cocos Creator 官方教程已从零覆盖 TypeScript 组件、输入、动画、预制体和 GameManager。[180][181] | **不应作为开发基线**。需要直接构建抖音包时，Cocos Creator 官方抖音发布流程可生成包含 game.json 和 project.config.json 的 bytedance-mini-game 目录并预览调试。[182] | **建议**：零基础以官方 JavaScript/Canvas 为第一路径；需要可视化、组件化开发时采用 Cocos Creator。发布前另行完成 ICP 核准、三张游戏内截图、QA 回归及网络功能安全域名配置，不能把“做出可玩原型”等同于“具备上线条件”。[161][183] |
| last30days：条件性调研价值 | **仅条件性适用**。核心来源可零配置使用，但运行需要 Python 3.12+、Node.js、yt-dlp 等；TikTok、Instagram 等高级来源可能按供应商计费，默认 auto 重排还可能把研究主题与候选片段发送给远程供应商。[8][12][184] 它更适合近 30 天、重复性的英文社区选题或竞品追踪，不替代固定事实查询；公开交付物是研究简报、JSON 与本地研究库，不是游戏工程，来源表也未列出抖音，中文与长期历史覆盖有限。[8][125][185] | 不纳入本项判断；本行证据仅覆盖 last30days 的调研价值。 | 不纳入本项判断；本行证据仅覆盖 last30days 的调研价值。 | **先做一次小样本验证**：核对当前文档、目标 Windows/Agent 组合的来源可用性、实际账单与降级情况。若只为一次性中文题材、查事实或定义，或安装/安全扫描失败，应停止并回到手动搜索、官方文档和平台榜单。2026 年 3 月旧测评把 Python 写成 3.10+、把 ScrapeCreators 写成必需，与当前官方文档冲突，不能据此估算成本；真实抓取也出现过 Reddit 403 后核心来源缺失的降级。[186][8][12][187][188][125] |
| leigest519：Web 原型加速器 | 不纳入本项判断；本行证据仅覆盖 leigest519/OpenGame。 | **可借鉴，但仅作 Web 原型加速器**。它要求 Node.js 20+、源码构建、OpenAI 兼容 API 密钥及独立的媒体供应商密钥；默认产物是浏览器 index.html 或本地 dev server，模板涉及 Canvas、Phaser 和 three.js，并非抖音小游戏包。[22] 公开 issue 显示快速开始可能无文件无日志、OpenAI 配置仍被路由到 Qwen 并返回 401、不同供应商流式响应以空文本中断；GameCoder-27B 的位置、设备需求和权重公开也仍缺可确认信息。[131][189][190][191][192] | 不纳入本项判断；本行证据仅覆盖 leigest519/OpenGame。 | **仅在愿意管理 Node、模型 API 与多供应商排错，并接受 Web→抖音移植时使用**；零基础、无 API 预算或期望直接获得抖音包者不应将其作为基线。先用一个最小玩法验证生成成功率与单局成本，再核对 AppID、包体限制、DOM/window 兼容、tt API、真机预览、ICP 核准和版本提审；若迁移断点或排错成本不可接受，立即停止。[22][135][182][161][183] |
| nexu-io：模板与 QA 方法库 | 不纳入本项判断；本行证据仅覆盖 nexu-io/opengame。 | 不纳入本项判断；本行证据仅覆盖 nexu-io/opengame。 | **可借鉴，但仅作模板与 QA 方法库**。浏览和试玩内置游戏不需要 Agent；AI 创建需要本地 stdio MCP Agent、Node.js 22.18+（CI 固定 26.11.1）、Git/LFS 和 Chrome，视频预告片另需 FFmpeg/ffprobe；模板资产在首次试玩或 Remix 时按需下载。[7] 本地开源栈不收软件订阅费，但付费生成使用用户自有供应商余额。[6][193] 可借鉴静态与 50-tick 校验、三档确定性平衡模拟、无头 Chromium 试玩、封面捕获和预告片录制；这些是项目方文档中的自检设计，缺独立复现。当前只证明可导出供人工包装的 HTML5/JS，抖音等平台引导发布仍在 Roadmap。[6] | **仅适合已有本地 Agent、Node/LFS、Chrome，并接受按需下载与人工平台包装者**；无本地 Agent、资源受限或要求当前自动发布抖音者不适用。先选一个模板试玩或 Remix，记录实际下载体积、MCP 配置成功率与移植工作量，再复用其 QA 方法；不要把 GitHub API 的 1,045,080 KB 仓库级 size 当成浅克隆实际下载量。若抖音路径仍需人工包装且成本不可接受，停止。[7][6][30][183] |
| 证据边界与结论强度 | 未安装、未运行。目标 Windows/Agent 组合上的来源可用性、实际账单，以及同一新手任务下手动搜索与工具运行的成本对照仍未知，不能断言其配置成本必然更高或偶尔使用必然不值得。[187][125][185] | 未安装、未生成、未移植。具体模型供应商下的生成成功率、单局成本与抖音移植工作量未知，不能把文档演示或项目方描述当成实测上架成功率。[190][191][22] | 未安装、未试玩、未移植、未提审。模板资产实际下载体积、MCP 配置成功率、Web→抖音移植成本与真实审核结果仍未知。[7][6] | **结论强度**：本轮只能判定三者均非必要条件，定位为可选加速器或方法库；任何“直接使用产物上架”的成功率、成本与审核表现，必须经小规模实测后才能升级。保留待验证项：last30days 的来源/账单/同口径成本，leigest519 的生成成功率/单局成本/移植量，nexu-io 的下载体积/MCP 成功率/移植与审核结果。[179][22][6] |

## 8. 关键冲突、缺口与结论强度

以下冲突和缺口必须与主矩阵一起阅读；它们决定哪些判断只能停留在文档级或源码级。

> | 冲突/缺口 | 并列证据 | 对结论的影响 |
> |---|---|---|
> | **同名 OpenGame 身份** | leigest519/OpenGame 创建于 2026-04-20、包名为 `@opengame/opengame`；nexu-io/opengame 创建于 2026-11-25、根包名为 `openmotion`，公开元数据未显示 fork 关系，其 README 致谢表也未列出前者。[29][30][4][31][6] | 两个仓库应作为独立项目分别评估，不能把一方的许可、模型、模板数量或发布能力转嫁给另一方。 |
> | **模板数量与可玩性口径** | README 宣称有 25 款现成可玩游戏；仓库树却有 277 个 `game.json`、277 个封面，仅 27 个保留本地 `index.html`，屏蔽 3 个 withdrawn 模板后目录可显示 274 张卡片。250 个无本地入口的模板依赖按需下载的托管 bundle；26 个可读取本地入口的静态扫描均含 canvas 与 script，但未运行浏览器，且最大的 harbor-skirmish 页面未解析。[6][18][32][19][20] | “25 款”“277 个目录”“27 个本地入口”和“全部可玩”不是同一指标；只能确认目录与静态结构，不能确认实际可玩率，更不能据此推算移植成功率。 |
> | **营销效果与可验证证据** | 项目方以“AAA-grade 3D worlds”“monetization-ready viral mini-games”及“100+ viral games”宣传；同一 README 的发布表却将当前产物限定为可人工包装的 HTML5/JS 导出，并把微信、抖音等引导发布列为 Roadmap (In Progress)。项目文档还明确自动截图不能证明音质、真机性能或人类游玩接受度；本轮未找到独立复现、玩家留存或收入数据。[6][30][6][7] | AAA、爆款和可变现属于项目定位，不是已验证效果；当前可支持的判断是“具备 Web 原型与发布指引”，而非“能稳定做出抖音爆款”。 |
> | **独立复现与抖音成功案例缺失** | 学术版 README 称评测流水线“will be released soon”，但已查递归树、Releases 与 issue #5 未找到 GameCoder-27B 权重或 OpenGame-Bench 脚本，Releases 为空、相关 issue 仍开放。热度不等于采用：last30days 有 Star、贡献者和第三方安装记录，却无抖音收益证据；学术版有 3,267 Star 但近 30 天零提交；产品版 Star 快速增长、0 用户 issue 与 79 个开放 PR 并存。本轮亦未找到同时具备第三方主体、游戏链接、抖音 AppID 和审核通过记录的成功案例。[22][5][64][121][128][82][127][29][90][30][134][101] | 论文式描述、安装记录、Star 和 Web demo 均不能替代独立复现或抖音上架结果；“未找到”不等于“不存在”，但足以阻止把采用必要性或成功概率评为高强度结论。 |
> | **许可根文本与权利链缺口** | 产品版根许可证为 Apache-2.0，却仍保留版权占位符；学术版根许可证也是 Apache-2.0，但直接依赖的 `@imgly/background-removal-node` 1.4.5 上游采用 AGPL v3。产品版“全栈开源”不能覆盖所有资产：外部模型资产各随其许可，素材还涉及 MIT、Apache-2.0、CC0、CC BY 4.0 和供应商条款。学术版没有提供可核验的 GameCoder-27B 权重下载与独立模型许可证，三个仓库也未给出统一、明确的生成物所有权条款。[35][38][39][6][50][22][34][8][52][51] | 根许可证不能证明代码、资产、权重和生成物均可自由商用；采用前须核查依赖、素材、供应商与生成物条款，法律结论仍需专业复核。 |
> | **发布自动化边界** | 产品版源码明确 OpenDesign 尚不能把游戏转成小游戏项目或上传，抖音会话只讨论当前步骤，不调用工具、不改文件、不上传；源码同时显示抖音是“指引 + 用户确认”的本地状态机，微信才有真实后端状态、CI 上传及错误恢复。官方 `tt-minigame-ide-cli` 虽已存在，但本轮未安装、登录或上传实测，产品版源码也未接入它；微信的包体与 smokeTest 仅在状态报告中出现，并非上传强制门槛。[141][162][166][163][164][165] | “平台有 CLI”“仓库有指引”“微信上传自动化”都不能写成“抖音已自动发布”；现阶段只能确认流程参考价值，真实账号权限、上传回执、失败恢复与审核结果仍待实测。 |

## 9. 新手采用前的最小验证清单

先做小规模、可审计的验证，再决定是否扩大使用；任何一步失败都应回到官方/Cocos 主路径。

- [ ] **验证对象：last30days**
  - **最小验证动作：** 在目标 Windows 与实际 Agent 宿主上安装，用一个不含敏感信息的真实调研问题分别测试核心来源和高级来源；检查 Python 3.12+、Node.js、yt-dlp 及相关 CLI 是否可用，记录来源命中、失败原因、实际供应商和账单，并确认是否发生远程重排及数据外发。[8][12][184]
  - **通过标准：** 核心来源可返回带出处的结果；高级来源的密钥、额度或浏览器会话按预期工作；能解释每一次外部调用及其费用；Windows 安装与修复命令可复现。公开材料尚未提供同一新手任务、同一环境和时间口径的手动搜索成本对照，因此通过后也只能说明“该组合可用”，不能推出普适成本优势。[125][185]
  - **停止条件：** 出现 CLI 不在 PATH、Go 等前置依赖缺失、修复提示不适用于 Windows、宿主安全扫描拒绝安装，或无法确认远程重排的数据流与账单边界；此时停止扩大使用，改用手动检索或官方文档流程。[187][188]

- [ ] **验证对象：leigest519/OpenGame**
  - **最小验证动作：** 使用 Node.js 20+，按 README 从源码完成 clone、安装、构建和链接；只配置一个明确供应商，用一个无敏感信息的小游戏任务跑完整流程，保存终端日志、实际请求地址、生成文件、浏览器预览和单局成本；随后估算迁移到抖音所需的 AppID、tt API、window 兼容、包体与真机适配工作量。[22][135][182]
  - **通过标准：** 请求确实进入所选供应商，流程产生可定位的日志和文件，最终得到可在浏览器运行的 index.html 或 dev-server 项目；同时形成一份可执行的 Web→抖音移植清单。公开材料仍不足以确认具体供应商下的稳定成功率、单局成本和移植工时，通过标准只覆盖一次可复现样本。[131][189][190]
  - **停止条件：** 按快速开始执行后无文件且无日志、配置被意外路由到其他供应商并返回 401、流式响应以空文本结束，或在未找到公开模型位置与设备要求的情况下试图依赖本地 GameCoder-27B；停止把该项目作为新手主路径。[131][189][190][191][192]

- [ ] **验证对象：nexu-io/opengame**
  - **最小验证动作：** 按官方 setup 使用禁用 LFS 抓取的 main 分支浅克隆，再以 --skip-smudge 初始化 Git LFS；确认本地 Agent 能通过 stdio MCP 连接，选择一个模板完成首次试玩或 Remix，记录按需下载体积、缓存位置和 SHA-256 固定包的校验结果；最后导出一份自包含 HTML5/JS 项目，并人工完成一次抖音包装试验。[7][6]
  - **通过标准：** 浏览内置游戏不依赖 Agent，AI 创建时本地 MCP 可连接；只有被选中的模板资产按需下载，导出物可在浏览器独立运行，且人工包装过程已被记录为可重复步骤。README 仍将抖音 L1–L4 引导式发布列为 Roadmap，因此不能把“HTML5 导出成功”记为“抖音自动发布通过”。[7][6]
  - **停止条件：** 只有云客户端、无法连接本地 stdio、缺少 Node/LFS/npm 或 Chrome/Chromium，或模板资产在未选择前被批量下载；若验收目标要求当前即可自动发布抖音，也应停止，因为公开能力仍是人工平台包装。[7][6]

- [ ] **验证对象：抖音平台门禁**
  - **最小验证动作：** 核对 ICP 核准状态与入口配置，检查 game.js、game.json、project.config.json 及 tt API 的工程结构，识别仍依赖 DOM/window/BOM 的位置并记录 adapter 或兼容改造方案，测量普通包或分包后的实际体积；准备三张游戏内截图，并按是否使用网络功能核对 request、socket、uploadFile、downloadFile 等安全域名白名单。[135][161][183]
  - **通过标准：** 普通非分包代码包总大小不超过 20MB；若分包，则整体包不超过 20MB、主包不超过 4MB、单个分包不超过 20MB、开放数据域不超过 4MB；工程入口与 tt API 配置齐全，DOM/window/BOM 依赖已有明确兼容方案；ICP 核准、三张游戏内截图和安全域名（使用网络功能时）材料齐备。上述检查目前均为待执行项，不能据此声称任何项目已可上架。[135][161][183]
  - **停止条件：** 无 ICP 核准、缺少必需工程入口或 tt API 配置、仍依赖真机不存在的 window/BOM API 且无兼容方案、包体超限，或截图与安全域名等提审材料不全；先回到官方/Cocos 主路径修复平台门禁。[135][161][183]

- [ ] **验证对象：权利与合规**
  - **最小验证动作：** 为游戏代码、图片、音乐、字体、模板、模型和生成物建立来源清单，逐项保存许可证、供应商条款和授权证明；检查知名动漫或游戏形象、名称、简介、头像、游戏内素材和分享素材，核查真人肖像与个人信息处理依据，并按适用规则配置 AI 生成内容标识。[56][53][54]
  - **通过标准：** 每项素材均有可追溯来源和可用授权，第三方 IP 已移除或取得授权并在提审前上传证明，模型供应商条款已归档，肖像、隐私和 AI 标识要求已落实。三个仓库均未给出统一、明确的生成物所有权条款，根许可证不能替代供应商协议或素材授权。[34][50]
  - **停止条件：** 出现来源不明的素材、未授权的知名 IP、未经同意的真人肖像或语音克隆、无法解释的生成物权利链，或应标识却未标识的生成合成内容；涉及商用发行时，先由专业法律人员复核并保留授权链。本清单只提示风险，不构成法律意见。[56][53][54]

## 参考文献

1. [last30days v4.8.1 SKILL.md runtime specification](https://github.com/mvanhorn/last30days-skill/blob/main/skills/last30days/SKILL.md)
2. [last30days v4.8.1 release](https://github.com/mvanhorn/last30days-skill/releases/tag/v4.8.1)
3. [last30days Validate GitHub Actions workflow](https://github.com/mvanhorn/last30days-skill/blob/main/.github/workflows/validate.yml)
4. [OpenGame root package.json](https://github.com/leigest519/OpenGame/blob/main/package.json)
5. [OpenGame main branch recursive tree snapshot](https://api.github.com/repos/leigest519/OpenGame/git/trees/main?recursive=1)
6. [nexu-io/opengame README and acknowledgements](https://github.com/nexu-io/opengame/blob/main/README.md)
7. [Run OpenGame from source](https://github.com/nexu-io/opengame/blob/main/docs/opengame-setup.md)
8. [mvanhorn/last30days-skill README](https://github.com/mvanhorn/last30days-skill/blob/main/README.md)
9. [last30days Agent JSON export contract v1.4](https://github.com/mvanhorn/last30days-skill/blob/main/docs/reference/json-export.md)
10. [OpenGame 2D Game Development code-first prompt](https://github.com/leigest519/OpenGame/blob/main/agent-test/prompts/custom.md)
11. [OpenGame: Open Agentic Coding for Games](https://arxiv.org/html/2604.18394)
12. [last30days CONFIGURATION.md](https://github.com/mvanhorn/last30days-skill/blob/main/CONFIGURATION.md)
13. [Authenticated GitHub Code Search: douyin in last30days-skill](https://api.github.com/search/code?q=douyin+repo%3Amvanhorn%2Flast30days-skill&per_page=100)
14. [Authenticated GitHub Code Search: Douyin and game artifact terms](https://api.github.com/search/code?q=douyin+OR+game.json+OR+minigame+OR+cocos+OR+godot+repo%3Amvanhorn%2Flast30days-skill&per_page=100)
15. [Authenticated GitHub Code Search: game engine and minigame APIs](https://api.github.com/search/code?q=UnityEngine+OR+LayaAir+OR+egret.DisplayObject+OR+tt.createCanvas+OR+wx.createCanvas+repo%3Amvanhorn%2Flast30days-skill&per_page=100)
16. [Agent Test — Quick Start Guide](https://github.com/leigest519/OpenGame/blob/main/agent-test/QUICKSTART.md)
17. [OpenGame Phaser game starter template package.json](https://github.com/leigest519/OpenGame/blob/main/agent-test/templates/core/package.json)
18. [GitHub API — recursive main tree at 1e7508f5cab56c7b770ad554edd1d5eb909bb023](https://api.github.com/repos/nexu-io/opengame/git/trees/main?recursive=1)
19. [scripts/game-template-publication.ts](https://github.com/nexu-io/opengame/blob/main/scripts/game-template-publication.ts)
20. [shared/hosted-game-templates.ts](https://github.com/nexu-io/opengame/blob/main/shared/hosted-game-templates.ts)
21. [GitHub API: last30days-skill complete recursive tree at fixed tree SHA 1178b7b5](https://api.github.com/repos/mvanhorn/last30days-skill/git/trees/1178b7b522b343d83de1ebf5b18754ca22d6bda5?recursive=1)
22. [leigest519/OpenGame README](https://github.com/leigest519/OpenGame/blob/main/README.md)
23. [nexu-io/opengame 游戏模板元数据](https://github.com/nexu-io/opengame/blob/main/templates/games/queen-run-3d/game.json)
24. [Game publishing platform definitions](https://github.com/nexu-io/opengame/blob/main/studio/src/super-agent/gamePublish/platforms.ts)
25. [gamePackage.ts](https://github.com/nexu-io/opengame/blob/main/studio/src/super-agent/gamePublish/gamePackage.ts)
26. [gamePublishStore.test.ts](https://github.com/nexu-io/opengame/blob/main/studio/src/super-agent/gamePublish/gamePublishStore.test.ts)
27. [Platform export through an Agent](https://github.com/nexu-io/opengame/blob/1e7508f5cab56c7b770ad554edd1d5eb909bb023/docs/product/platform-export.md)
28. [nexu-io/opengame 平台视频导出指令构造器](https://github.com/nexu-io/opengame/blob/1e7508f5cab56c7b770ad554edd1d5eb909bb023/shared/platform-export.ts)
29. [leigest519/OpenGame repository metadata](https://api.github.com/repos/leigest519/OpenGame)
30. [nexu-io/opengame repository metadata](https://api.github.com/repos/nexu-io/opengame)
31. [nexu-io/opengame root package.json](https://github.com/nexu-io/opengame/blob/main/package.json)
32. [shared/game-contract.ts](https://github.com/nexu-io/opengame/blob/main/shared/game-contract.ts)
33. [mvanhorn/last30days-skill LICENSE](https://github.com/mvanhorn/last30days-skill/blob/main/LICENSE)
34. [leigest519/OpenGame LICENSE](https://github.com/leigest519/OpenGame/blob/main/LICENSE)
35. [nexu-io/opengame LICENSE](https://github.com/nexu-io/opengame/blob/main/LICENSE)
36. [last30days pyproject.toml](https://github.com/mvanhorn/last30days-skill/blob/main/pyproject.toml)
37. [last30days vendored bird-search LICENSE](https://github.com/mvanhorn/last30days-skill/blob/main/skills/last30days/scripts/lib/vendor/bird-search/LICENSE)
38. [leigest519/OpenGame package-lock.json](https://github.com/leigest519/OpenGame/blob/main/package-lock.json)
39. [IMG.LY background-removal-js LICENSE.md](https://github.com/imgly/background-removal-js/blob/main/LICENSE.md)
40. [nexu-io/opengame package-lock.json](https://github.com/nexu-io/opengame/blob/main/package-lock.json)
41. [GSAP Standard No Charge License（现行正文）](https://gsap.com/community/standard-license/)
42. [OpenGame vendored ripgrep COPYING](https://github.com/leigest519/OpenGame/blob/main/packages/core/vendor/ripgrep/COPYING)
43. [OpenGame Higgsfield MIT License](https://github.com/nexu-io/opengame/blob/main/skills/openmotion-game/LICENSE-HIGGSFIELD)
44. [OpenGame Studio Apache License](https://github.com/nexu-io/opengame/blob/main/studio/LICENSE)
45. [OpenGame vendored Three.js MIT License](https://github.com/nexu-io/opengame/blob/main/templates/game-kits/vendor/LICENSE-three.txt)
46. [OpenGame KayKit CC0 License](https://github.com/nexu-io/opengame/blob/main/templates/game-kits/characters/LICENSE-KayKit.txt)
47. [OpenGame Skill cover attribution](https://github.com/nexu-io/opengame/blob/main/studio/skill-cover-attribution.md)
48. [OpenGame template-library NOTICE](https://github.com/nexu-io/opengame/blob/main/template-library/NOTICE.md)
49. [OpenGame inherited handbook provenance](https://github.com/nexu-io/opengame/blob/main/skills/openmotion-game/PROVENANCE.md)
50. [nexu-io/opengame Workspace assets](https://github.com/nexu-io/opengame/blob/main/docs/assets.md)
51. [Model Gateway documentation](https://github.com/nexu-io/opengame/blob/main/docs/model-gateway.md)
52. [OpenGame Terms of Service and Privacy Notice](https://github.com/leigest519/OpenGame/blob/main/docs/users/support/tos-privacy.md)
53. [福州市人民检察院：《中华人民共和国民法典》全文](http://www.fuzhou.jcy.gov.cn/fzxc/202006/P020200608623894623644.pdf)
54. [人工智能生成合成内容标识办法](https://www.cac.gov.cn/2025-03/14/c_1743654684782215.htm)
55. [中华人民共和国著作权法](https://www.gov.cn/guoqing/2021-10/29/content_5647633.htm)
56. [抖音开放平台：小游戏高频审核拒绝场景第三期—侵权小知识](https://developer.open-douyin.com/forum/synthesize/post/64450bddd9d5f41ae2ef96de)
57. [GitHub API: Validate run 46176109300 jobs](https://api.github.com/repos/mvanhorn/last30days-skill/actions/runs/46176109300/jobs)
58. [GitHub API: last30days-skill commits at fixed SHA 2107c767](https://api.github.com/repos/mvanhorn/last30days-skill/commits?sha=2107c767942af0e3b15c387f6ef3509179c5e91d&per_page=15)
59. [last30days Security GitHub Actions workflow](https://github.com/mvanhorn/last30days-skill/blob/main/.github/workflows/security.yml)
60. [GitHub API: Security workflow run 46176109298 metadata](https://api.github.com/repos/mvanhorn/last30days-skill/actions/runs/46176109298)
61. [OpenGame Qwen Code CI workflow](https://github.com/leigest519/OpenGame/blob/main/.github/workflows/ci.yml)
62. [OpenGame Qwen Code CI run 33783054933 job matrix](https://api.github.com/repos/leigest519/OpenGame/actions/runs/33783054933/jobs?per_page=100)
63. [OpenGame GitHub Actions run history](https://api.github.com/repos/leigest519/OpenGame/actions/runs)
64. [OpenGame GitHub Releases API snapshot](https://api.github.com/repos/leigest519/OpenGame/releases)
65. [OpenGame Release workflow](https://github.com/leigest519/OpenGame/blob/main/.github/workflows/release.yml)
66. [OpenGame .nvmrc](https://raw.githubusercontent.com/leigest519/OpenGame/main/.nvmrc)
67. [Issue #41: nothing happened when following the getting start guide](https://api.github.com/repos/leigest519/OpenGame/issues/41)
68. [Issue #19: GameCoder-27B model location and hardware requirements](https://api.github.com/repos/leigest519/OpenGame/issues/19)
69. [OpenGame Debug Skill runner](https://github.com/leigest519/OpenGame/blob/main/agent-test/debug-skill/src/runner.ts)
70. [OpenGame Marvel demo archive Git LFS pointer](https://github.com/leigest519/OpenGame/blob/main/assets/downloads/demo_platformer_marvel.zip)
71. [Repository size and optional media](https://github.com/nexu-io/opengame/blob/main/docs/repository-storage.md)
72. [Sample Git LFS pointer — interceptor.webp](https://github.com/nexu-io/opengame/blob/main/templates/games/comet-guard/assets/interceptor.webp)
73. [GitHub API — OpenGame releases](https://api.github.com/repos/nexu-io/opengame/releases?per_page=10)
74. [GitHub API — commits since 2026-11-22](https://api.github.com/repos/nexu-io/opengame/commits?since=2026-11-22T00:00:00Z&per_page=100)
75. [GitHub API — OpenGame checks run 46159450252](https://api.github.com/repos/nexu-io/opengame/actions/runs/46159450252)
76. [GitHub API — OpenGame checks run jobs](https://api.github.com/repos/nexu-io/opengame/actions/runs/46159450252/jobs)
77. [OpenGame repository AGENTS.md](https://github.com/nexu-io/opengame/blob/main/AGENTS.md)
78. [server.ts](https://github.com/nexu-io/opengame/blob/main/server.ts)
79. [gateway/agent-runtimes.ts at snapshot 1e7508f5cab56c7b770ad554edd1d5eb909bb023](https://raw.githubusercontent.com/nexu-io/opengame/1e7508f5cab56c7b770ad554edd1d5eb909bb023/gateway/agent-runtimes.ts)
80. [gateway/wechat-minigame.ts](https://github.com/nexu-io/opengame/blob/main/gateway/wechat-minigame.ts)
81. [game-projects.ts](https://github.com/nexu-io/opengame/blob/main/game-projects.ts)
82. [last30days-skill contributors pagination](https://api.github.com/repos/mvanhorn/last30days-skill/contributors?per_page=1)
83. [last30days-skill commits since 2026-10-30](https://api.github.com/repos/mvanhorn/last30days-skill/commits?since=2026-10-30T00:00:00Z&per_page=1)
84. [mvanhorn/last30days-skill issue open count](https://api.github.com/search/issues?q=repo%3Amvanhorn%2Flast30days-skill%20is%3Aissue%20state%3Aopen&per_page=1)
85. [mvanhorn/last30days-skill issue closed count](https://api.github.com/search/issues?q=repo%3Amvanhorn%2Flast30days-skill%20is%3Aissue%20state%3Aclosed&per_page=1)
86. [mvanhorn/last30days-skill pr open count](https://api.github.com/search/issues?q=repo%3Amvanhorn%2Flast30days-skill%20is%3Apr%20state%3Aopen&per_page=1)
87. [mvanhorn/last30days-skill pr closed count](https://api.github.com/search/issues?q=repo%3Amvanhorn%2Flast30days-skill%20is%3Apr%20state%3Aclosed&per_page=1)
88. [mvanhorn/last30days-skill releases](https://api.github.com/repos/mvanhorn/last30days-skill/releases?per_page=100)
89. [OpenGame contributors pagination](https://api.github.com/repos/leigest519/OpenGame/contributors?per_page=1)
90. [leigest519/OpenGame commits since 2026-10-30](https://api.github.com/repos/leigest519/OpenGame/commits?since=2026-10-30T00:00:00Z&per_page=100)
91. [leigest519/OpenGame issue open count](https://api.github.com/search/issues?q=repo%3Aleigest519%2FOpenGame%20is%3Aissue%20state%3Aopen&per_page=1)
92. [leigest519/OpenGame issue closed count](https://api.github.com/search/issues?q=repo%3Aleigest519%2FOpenGame%20is%3Aissue%20state%3Aclosed&per_page=1)
93. [leigest519/OpenGame pr open count](https://api.github.com/search/issues?q=repo%3Aleigest519%2FOpenGame%20is%3Apr%20state%3Aopen&per_page=1)
94. [leigest519/OpenGame pr closed count](https://api.github.com/search/issues?q=repo%3Aleigest519%2FOpenGame%20is%3Apr%20state%3Aclosed&per_page=1)
95. [leigest519/OpenGame recent commits and releases](https://api.github.com/repos/leigest519/OpenGame/commits?per_page=5)
96. [leigest519/OpenGame releases](https://api.github.com/repos/leigest519/OpenGame/releases?per_page=100)
97. [nexu-io/opengame contributors pagination](https://api.github.com/repos/nexu-io/opengame/contributors?per_page=1)
98. [nexu-io/opengame commits since 2026-10-30](https://api.github.com/repos/nexu-io/opengame/commits?since=2026-10-30T00:00:00Z&per_page=1)
99. [nexu-io/opengame issue open count](https://api.github.com/search/issues?q=repo%3Anexu-io%2Fopengame%20is%3Aissue%20state%3Aopen&per_page=1)
100. [nexu-io/opengame issue closed count](https://api.github.com/search/issues?q=repo%3Anexu-io%2Fopengame%20is%3Aissue%20state%3Aclosed&per_page=1)
101. [nexu-io/opengame pr open count](https://api.github.com/search/issues?q=repo%3Anexu-io%2Fopengame%20is%3Apr%20state%3Aopen&per_page=1)
102. [nexu-io/opengame pr closed count](https://api.github.com/search/issues?q=repo%3Anexu-io%2Fopengame%20is%3Apr%20state%3Aclosed&per_page=1)
103. [nexu-io/opengame releases](https://api.github.com/repos/nexu-io/opengame/releases?per_page=100)
104. [last30days offline eval baseline](https://github.com/mvanhorn/last30days-skill/blob/main/tests/eval/baseline.json)
105. [last30days research-quality eval harness reference](https://github.com/mvanhorn/last30days-skill/blob/main/docs/reference/eval.md)
106. [last30days Search Quality Eval documentation](https://github.com/mvanhorn/last30days-skill/blob/main/docs/search-quality-eval.md)
107. [Issue #887: entity-miss demotion inert on generic topics](https://github.com/mvanhorn/last30days-skill/issues/887)
108. [Issue #1645: modifier-headed topics render empty brief](https://github.com/mvanhorn/last30days-skill/issues/1645)
109. [PR #888: fix entity-miss demotion on generic topics](https://github.com/mvanhorn/last30days-skill/pull/888)
110. [PR #1647: ignore leading trend modifiers in entity grounding](https://github.com/mvanhorn/last30days-skill/pull/1647)
111. [Issue #1155: Serper relative dates drop fresh results](https://github.com/mvanhorn/last30days-skill/issues/1155)
112. [Issue #899: Reddit 429/403 reported as no-results/success](https://github.com/mvanhorn/last30days-skill/issues/899)
113. [Issue #1311: TikTok timeout discards collected results](https://github.com/mvanhorn/last30days-skill/issues/1311)
114. [PR #1156: parse Serper relative dates](https://github.com/mvanhorn/last30days-skill/pull/1156)
115. [PR #900: report Reddit transport failures correctly](https://github.com/mvanhorn/last30days-skill/pull/900)
116. [PR #1318: preserve TikTok videos at stream deadline](https://github.com/mvanhorn/last30days-skill/pull/1318)
117. [Issue #923: compact save drops collected item dump](https://github.com/mvanhorn/last30days-skill/issues/923)
118. [PR #924: save full artifact on compact save runs](https://github.com/mvanhorn/last30days-skill/pull/924)
119. [Issue #817: UnicodeEncodeError on Arabic-script topics](https://github.com/mvanhorn/last30days-skill/issues/817)
120. [PR #822: request-layer encoding and None safeguards](https://github.com/mvanhorn/last30days-skill/pull/822)
121. [Issue #5: Release GameCoder-27B and OpenGame-Bench on Hugging Face](https://api.github.com/repos/leigest519/OpenGame/issues/5)
122. [GitHub code search — TOP赚钱 template tags](https://api.github.com/search/code?q=%22TOP%E8%B5%9A%E9%92%B1%22+repo%3Anexu-io%2Fopengame+path%3Atemplates%2Fgames&per_page=100)
123. [gameCatalog.ts](https://github.com/nexu-io/opengame/blob/main/studio/src/motion/game/gameCatalog.ts)
124. [3D Physics Mahjong game.json](https://github.com/nexu-io/opengame/blob/main/templates/games/3d-mahjong/game.json)
125. [同一个问题，Claude 直接答 vs 使用 last30days skill](https://juejin.cn/post/7650664564502167578)
126. [last30days-skill 拆解：69k stars 的 agent 搜索引擎](https://www.cnblogs.com/itech/p/23739610)
127. [Install last30days on Hermes Agent](https://dev.to/0xkoji/install-last30days-skill-research-the-last-30-days-of-the-internet-installing-last30days-on-hermes-51j6)
128. [GitHub API: mvanhorn/last30days-skill repository metadata](https://api.github.com/repos/mvanhorn/last30days-skill)
129. [仅用文本提示AI就能开发网页游戏，这个开源有点厉害](https://m.sohu.com/a/1015344343_121123923/)
130. [OpenGame: Open Agentic Coding for Games](https://arxiv.org/abs/2604.18394)
131. [nothing happened when following the getting start guide](https://github.com/leigest519/OpenGame/issues/41)
132. [OpenGame Lets Coding Agents Build and Test Browser Games Locally](https://alphasignal.ai/repo/opengame-lets-coding-agents-build-and-test-browser-games-locally)
133. [GitHub 日榜趋势速报 | 2026-11-27](https://www.cnblogs.com/wflynn/p/23798091)
134. [nexu-io/opengame issue and PR counts](https://api.github.com/search/issues?q=repo%3Anexu-io%2Fopengame+is%3Aissue+state%3Aopen&per_page=1)
135. [开发指南_小游戏_抖音开放平台](https://developer.open-douyin.com/docs/resource/zh-CN/mini-game/develop/guide/dev-guide/bytedance-mini-game)
136. [抖音小游戏代码包与分包限制](https://developer.open-douyin.com/docs/resource/zh-CN/mini-game/develop/guide/basic-function/subpackages/introduction)
137. [小游戏自审标准_抖音开放平台](https://developer.open-douyin.com/docs/resource/zh-CN/mini-game/operation1/norms/standards)
138. [mvanhorn/last30days-skill 递归文件树 API](https://api.github.com/repos/mvanhorn/last30days-skill/git/trees/HEAD?recursive=1)
139. [leigest519/OpenGame core 模板 HTML 入口](https://github.com/leigest519/OpenGame/blob/main/agent-test/templates/core/index.html)
140. [leigest519/OpenGame 递归文件树 API](https://api.github.com/repos/leigest519/OpenGame/git/trees/HEAD?recursive=1)
141. [nexu-io/opengame 发布平台定义](https://github.com/nexu-io/opengame/blob/1e7508f5cab56c7b770ad554edd1d5eb909bb023/studio/src/super-agent/gamePublish/platforms.ts)
142. [OpenGame core template index.html](https://github.com/leigest519/OpenGame/blob/c9bea37786af524bf3bbe802f2b67d23816fa5c0/agent-test/templates/core/index.html)
143. [OpenGame core template Phaser entry](https://github.com/leigest519/OpenGame/blob/c9bea37786af524bf3bbe802f2b67d23816fa5c0/agent-test/templates/core/src/main.ts)
144. [OpenGame core template TitleScreen](https://github.com/leigest519/OpenGame/blob/c9bea37786af524bf3bbe802f2b67d23816fa5c0/agent-test/templates/core/src/scenes/TitleScreen.ts)
145. [OpenGame core template UIScene](https://github.com/leigest519/OpenGame/blob/c9bea37786af524bf3bbe802f2b67d23816fa5c0/agent-test/templates/core/src/scenes/UIScene.ts)
146. [抖音小游戏 tt.onTouchStart](https://developer.open-douyin.com/docs/resource/zh-CN/mini-game/develop/api/javascript-api/foundation/system/click-event/tt-on-touch-start)
147. [OpenGame core template game configuration](https://github.com/leigest519/OpenGame/blob/c9bea37786af524bf3bbe802f2b67d23816fa5c0/agent-test/templates/core/src/gameConfig.json)
148. [抖音小游戏屏幕适配](https://developer.open-douyin.com/m/docs/resource/zh-CN/mini-game/develop/guide/game-engine/rd-to-SCgame/open-capacity/capability-adaptation/sc_webgl_screen)
149. [OpenGame core template asset preloader](https://github.com/leigest519/OpenGame/blob/c9bea37786af524bf3bbe802f2b67d23816fa5c0/agent-test/templates/core/src/scenes/Preloader.ts)
150. [OpenGame core template stylesheet and asset URLs](https://github.com/leigest519/OpenGame/blob/c9bea37786af524bf3bbe802f2b67d23816fa5c0/agent-test/templates/core/src/styles/tailwind.css)
151. [抖音小游戏 tt.onShow](https://developer.open-douyin.com/m/docs/resource/zh-CN/mini-game/develop/api/system/lifecycle/tt-on-show)
152. [抖音小游戏 tt.onHide](https://developer.open-douyin.com/m/docs/resource/zh-CN/mini-game/develop/api/system/lifecycle/tt-on-hide)
153. [抖音小游戏音频](https://developer.open-douyin.com/docs/resource/zh-CN/mini-game/develop/guide/basic-function/audio)
154. [抖音小游戏网络请求](https://developer.open-douyin.com/docs/resource/zh-CN/mini-game/develop/guide/basic-function/network)
155. [抖音小游戏开发者工具概览](https://developer.open-douyin.com/docs/resource/zh-CN/mini-game/develop/dev-tools/mini-app-developer-instrument)
156. [Cocos/Laya/Egret引擎适配_小游戏_抖音开放平台](https://developer.open-douyin.com/docs/resource/zh-CN/mini-game/develop/guide/game-engine/cocos-laya-egret)
157. [小游戏性能评测标准_抖音开放平台](https://developer.open-douyin.com/docs/resource/zh-CN/mini-game/develop/guide/performance-optimization-both/performance-optimization/game-performance-standard)
158. [开发小游戏_抖音开放平台](https://developer.open-douyin.com/docs/resource/zh-CN/mini-game/guide/minigame/develop/)
159. [高性能模式_小游戏_抖音开放平台](https://developer.open-douyin.com/docs/resource/zh-CN/mini-game/develop/guide/performance-optimization-both/performance-optimization/high-performance-mode)
160. [入驻开发者平台_抖音开放平台](https://developer.open-douyin.com/docs/resource/zh-CN/developer/join/join-into-developer-platform)
161. [ICP核准指引_抖音开放平台](https://developer.open-douyin.com/docs/resource/zh-CN/mini-game/guide/minigame/icp/icp-filings)
162. [nexu-io/opengame 发布状态机](https://github.com/nexu-io/opengame/blob/1e7508f5cab56c7b770ad554edd1d5eb909bb023/studio/src/super-agent/gamePublish/gamePublishStore.ts)
163. [nexu-io/opengame 发布开发工具配置](https://github.com/nexu-io/opengame/blob/1e7508f5cab56c7b770ad554edd1d5eb909bb023/studio/src/super-agent/gamePublish/devTools.ts)
164. [IDE 命令行工具_小游戏_抖音开放平台](https://developer.open-douyin.com/docs/resource/zh-CN/mini-game/develop/developer-instrument/development-assistance/ide-order-instrument)
165. [npm registry: tt-minigame-ide-cli](https://registry.npmjs.org/tt-minigame-ide-cli)
166. [nexu-io/opengame 微信小游戏发布后端](https://github.com/nexu-io/opengame/blob/1e7508f5cab56c7b770ad554edd1d5eb909bb023/gateway/wechat-minigame.ts)
167. [nexu-io/opengame MCP 游戏工具分发](https://github.com/nexu-io/opengame/blob/1e7508f5cab56c7b770ad554edd1d5eb909bb023/game-projects.ts)
168. [nexu-io/opengame 微信小游戏发布测试](https://github.com/nexu-io/opengame/blob/1e7508f5cab56c7b770ad554edd1d5eb909bb023/tests/wechat-minigame.test.ts)
169. [nexu-io/opengame 微信小游戏移植与发布指引](https://github.com/nexu-io/opengame/blob/1e7508f5cab56c7b770ad554edd1d5eb909bb023/skills/openmotion-game/references/wechat-minigame-port.md)
170. [中华人民共和国个人信息保护法_中央网络安全和信息化委员会办公室](https://www.cac.gov.cn/2021-08/20/c_1631050028355286.htm)
171. [小程序人工智能生成内容提供内容标识要求_抖音开放平台](https://developer.open-douyin.com/forum/bulletin/post/68707f46fcd7910fb215137c)
172. [小游戏安卓端合作协议_抖音开放平台](https://developer.open-douyin.com/docs/resource/zh-CN/mini-game/operation1/agreement-and-norms/virtual-payment/protocol-2/android-agreement)
173. [小游戏广告收入结算规则](https://developer.open-douyin.com/m/docs/resource/zh-CN/mini-game/guide/business-guide/revenue/)
174. [小游戏内购收入结算规则](https://developer.open-douyin.com/docs/resource/zh-CN/mini-game/operation1/revenue/sharingclause/pay)
175. [【运营】游戏发行人计划-买量介绍&下单流程](https://developer.open-douyin.com/forum/synthesize/post/5fae59b17081a5023df1eb4c)
176. [小游戏道具售卖行为管理规范](https://developer.open-douyin.com/docs/resource/zh-CN/mini-game/operation1/norms/game-item-sale-policy)
177. [OpenDesign Go 官方中文定价与权益说明](https://go.open-design.ai/zh/)
178. [feat(studio): add OpenDesign referral rewards entry](https://github.com/nexu-io/opengame/pull/131)
179. [新手教程_小游戏_抖音开放平台](https://developer.open-douyin.com/docs/resource/zh-CN/mini-game/develop/guide/dev-guide/newbie-tutorial)
180. [快速上手：制作第一个 2D 游戏（Cocos 官方文档源文件）](https://raw.githubusercontent.com/cocos/cocos-docs/master/versions/3.8/zh/getting-started/first-game-2d/index.md)
181. [快速上手：制作第一个 2D 游戏 | Cocos Creator](https://docs.cocos.com/creator/3.8/manual/zh/getting-started/first-game-2d/index.html)
182. [发布到抖音小游戏 | Cocos Creator](https://docs.cocos.com/creator/3.8/manual/zh/editor/publish/publish-bytedance-mini-game.html)
183. [版本提审指引_抖音开放平台](https://developer.open-douyin.com/docs/resource/zh-CN/mini-game/guide/minigame/examineguide/)
184. [Auto reasoning provider is triggered by generic API key names](https://github.com/mvanhorn/last30days-skill/issues/1566)
185. [拆解 last30days：Agent 社区信号调研](https://hifox.com/blog/last30days-skill-agent-research-workflow/)
186. [last30days-skill测评：一个专治“信息焦虑”的开源研究神器](https://www.woshipm.com/ai/6364203.html)
187. [Windows: Printing Press CLIs install off PATH](https://github.com/mvanhorn/last30days-skill/issues/1434)
188. [Issue #1351: ChatGPT Work installation blocked by safety scan](https://github.com/mvanhorn/last30days-skill/issues/1351)
189. [OpenAI authentication doesn't work](https://github.com/leigest519/OpenGame/issues/29)
190. [Stream error while using different providers](https://github.com/leigest519/OpenGame/issues/20)
191. [GameCoder-27B model location and device requirements](https://github.com/leigest519/OpenGame/issues/19)
192. [Release GameCoder-27B and OpenGame-Bench on Hugging Face](https://github.com/leigest519/OpenGame/issues/5)
193. [价格方案 — OpenDesign Go](https://open-design.ai/zh/pricing/)
