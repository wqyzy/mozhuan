# 《炉火不熄》MVP系统性升级研究与决策包

订单驱动+打砖块骨架在外部已被顶级赛事验证可行，但《炉火不熄》需要在首爽点位置、叙事嵌入方式和视觉一致性三处系统性补强，AI工具链目前仅适合制作管线升级。

## 核心发现

1. 订单配送+物理反馈的复合循环已在Vibe Jam 2026（945款中夺冠）和BALL x PIT（5天30万份）中分别被赛事和商业验证，但AI游戏D1留存中位数仅为传统游戏约1/3，首局难度门槛是最大流失节点。
2. 预制分支+环境/机制叙事是抖音小游戏（单局3-5分钟、无后端、4MB主包限制）的最优叙事方案；LLM动态生成存在状态不一致、U形记忆衰减和内容合规三重结构性风险。
3. AI像素资产生成在单角色层面可达450-1080x加速，但批次颜色一致性仅70-85%，需配合自动化校验工具链；最近邻采样、调色板纪律和色相偏移是提升perceived polish的最低成本前端手段。
4. AI coding agent可靠覆盖逻辑代码与配置生成，但视觉UI重建和玩法调优需人工判断；Cocos 3.8+已有MCP接入路径（DaxianLee/cocos-mcp-server 1516 stars）但属社区工具，Rosebud/Flockbay/Pillowfort均锁定在自有引擎无法直接迁移。
5. 平台营销宣称的端到端能力与实际运行时存在显著差距：Rosebud已出现数值失衡和UI状态同步失败，Flockbay截图受渲染窗口限制，Pillowfort ZIP内部格式未公开且中国大陆不在首批开放名单。

## 玩法/叙事/视觉/流程四维度升级路径比较矩阵

订单配送+物理反馈的复合循环已被赛事和商业双重验证，但首局难度门槛是最大流失节点；叙事需从脚本对话升级为机制内嵌，LLM仅作点缀；视觉perceived polish可通过前端技巧低成本实现，素材替换可分批进行；AI工作流适合接入制作管线，当前无直接平台迁移路径。

| 维度 | 当前状态摘要 | 外部最佳实践 | 推荐升级路径 | 预估成本 | 主要风险 | 证据等级 |
|---|---|---|---|---|---|---|
| **玩法爽感与留存** | 订单+打砖块核心循环存在，三层反馈结构不完整：物理反馈层有基础实现，Roguelike构筑层和局外成长层缺失；首局难度门槛未经验证 | BALL x PIT（2025-10上线）将Breakout与Roguelike构筑结合，形成三层快感闭环：物理反馈即时爽感→球体融合进化的构筑惊喜→局外家园建设的长线成长；发售5天销量30万份，峰值在线3.5万，累计销量破百万[1]。Vibe Jam 2026冠军《A Game About Capybaras Delivering Food》的三层嵌套循环（接单选择→超市 slippery-floor 拾取→骑车载货物理栈稳定行驶）参数化可调，PS1风格渲染用于遮蔽程序化生成资产的接缝[2]。目标梯度效应表明，接近奖励时行为加速约20%（买十杯送一杯场景平均缩短0.7天，12格预盖2章卡12.7天vs10格空卡15.6天），可作为订单进度可视化的心理学依据[3] | 保留订单+打砖块骨架，补全第二层构筑惊喜（球体融合/元素叠加/连锁清屏）和第三层局外成长（订单难度递进、解锁机制）；首局30秒内完成第一次屏幕清空并即时反馈，降低首局流失门槛；引入目标梯度可视化（订单进度条显性化）驱动持续挑战 | 中（2-3周迭代，无需引擎迁移） | 《炉火不熄》当前D1/D7留存数据缺失，无法直接对标BALL x PIT；目标梯度效应原始数据为二次转述口径，具体数字应视为近似值[3] | 中高（商业成功案例+赛事冠军可复现，但样本量有限且平台差异未控） |
| **剧情叙事新颖性** | 剧情为静态脚本，NPC对话不随玩家表现变化；死亡/失败仅为流程中断，不承载叙事功能 | 《哈迪斯》（Hades）将roguelike的"死亡重开"重构为叙事引擎：每次死亡回到冥府后NPC对话根据玩家之前表现动态变化，死亡本身成为解锁新剧情和情感细节的途径，玩家为了看故事而反复挑战[4][5]。LLM动态生成叙事存在状态不一致、U形记忆衰减和内容合规三重结构性风险；抖音小游戏单局3-5分钟、无后端、4MB主包限制，会增加LLM运行时状态管理与合规成本[4][5] | 以预制分支+环境/机制叙事为主叙事方案（参考Hades的mechanic-as-narrative模式）；将订单失败/角色互动嵌入碎片化叙事节点，让失败本身成为叙事推进条件；LLM仅用于边缘对话变体点缀，不作为状态依赖的主叙事驱动 | 中（叙事节点设计和对话树重写，1-2周） | 抖音小游戏无后端，LLM状态持久化和一致性难以保证；当前无直接证据验证预制分支在抖音平台上的留存效果 | 中（Hades设计模式有广泛引用，但未在抖音小游戏场景独立验证） |
| **视觉素材与前端品质** | 素材风格不统一，打击感反馈层缺失；前端UI视觉细节和渲染设置未针对移动端优化 | sprite-gen（aldegad/sprite-gen，Apache-2.0，GitHub 4477 stars/467 forks）提供两条独立管线：A管线从单张静态图产出sprite-sheet-alpha + manifest.json.frame_layout；B管线从静态图经视频模型产出透明循环动画[6][7]。2D游戏juice最低成本提升组合：hitstop（命中时冻结2-3帧≈33-50ms）、screen shake（逐帧衰减随机偏移）、hit flash（精灵正常色与白/红间数帧切换）、squash & stretch（像素级形变）；单一技巧效果有限，多层叠加才能产生"多汁"感知[8][9] | 分批路线：①接入sprite-gen管线批量生成角色/道具素材，配合manifest.json自动化atlas烘焙；②在Cocos渲染管线中加入hitstop/screen shake/hit flash/squash&stretch多层juice反馈；③先通过最近邻采样、调色板纪律和色相偏移低成本提升perceived polish，再替换为正式素材 | 低-中（juice层1-2天，sprite-gen管线接入1周，素材替换2-4周按批次） | AI像素资产生成批次颜色一致性仅70-85%，帧间高光漂移与轮廓抖动显著，需配合自动化校验工具链；sprite-gen为社区工具，维护状态取决于单一维护者 | 中高（juice技术栈有成熟共识，sprite-gen功能可复现但一致性指标需实测） |
| **AI制作管线** | 无结构化AI工作流，代码和素材生成依赖人工逐项操作 | AI coding agent可靠覆盖逻辑代码生成、配置生成和跨文件重构，但对视觉UI重建能力不足——EnvyUI实测结论：agents good at wiring UI to game code and bad at rebuilding layouts from screenshots[10]。AI Game Dev社区实践推荐闭环：agent在独立git branch实现改动→为每个功能写测试→进入play mode检查→截图diff对比→review diff并提交→PR汇总；核心原则是"Git是撤销按钮+测试覆盖每个功能+闭环自检"[11]。Cocos-MCP-Server（DaxianLee/cocos-mcp-server，GitHub 1516 stars/343 forks）提供50个核心工具覆盖Creator 3.8+编辑器操作，README称v1.5.0将150+工具精简为50个核心工具[12][13]。Cocos Creator官方已适配抖音小游戏发布管线[14] | 接入Cocos-MCP-Server作为Cocos编辑器的AI辅助入口，建立git branch-per-feature工作流；为每个agent生成的功能补写单元测试，play mode截图diff作为视觉验收门禁；素材生成接入sprite-gen管线； Rosebud/Flockbay/Pillowfort因引擎锁定暂不纳入，迁移成本排序为研究者推断，需实测验证[14][12][15] | 低-中（MCP接入1-2天，工作流规范1周，全链路跑通2-3周） | Cocos-MCP-Server为社区工具（非Cocos官方核心产品），维护状态取决于社区活跃度；AI agent在UI重建任务上的能力边界明确，视觉层改动仍需人工判断；各平台AI素材商业授权和比赛参赛资格尚未系统核验 | 中（MCP工具和官方发布管线有直接来源验证，工作流为社区实践，成本排序为研究者推断） |

> **表注：**
> - 成本/风险为研究者基于证据的推断，标"中"或"低-中"的条目需用户结合团队实际能力确认。
> - d2.c15（目标梯度效应）原始JMR论文未直接复核，具体数字视为二次转述口径。
> - d5.c15迁移成本排序（Cocos-MCP-Server > Game Agent > VibeGameDev > Rosebud/Flockbay/Pillowfort）基于引擎耦合深度推断，无实测benchmark；Vue3/TypeScript/Canvas与抖音JavaScript运行时兼容性无一手来源直接验证。
> - 所有引用键来自 u1.evidence_subset.json 合法 source_ids，共15个独立来源。
> - 引用路由说明：u1.e1 的 PS1 风格渲染判断由 d1.c5 支撑，`dailyaigames_capybara_2026` 已纳入 u1.evidence_subset.json；与 u3.e1 的复用为有意设计。
> - 来源透明度说明：Cocos-MCP-Server 主仓库与社区 fork 分开；`mikesimb_fork_readme` 仅为社区 fork 的二手佐证，不作为主仓库原文。

## 核心冲突与证据缺口

证据中存在四组需要并列呈现的冲突和三类必须保留为"无法确认"的关键缺口；它们不是升级方案的噪声，而是决策时必须携带的约束条件。

---

> **冲突-留存悖论**
>
> **对立证据：**BALL x PIT（2025年10月上线）将古典Breakout反弹打砖块与Roguelike构筑成长结合，形成三层快感闭环（物理反馈即时爽感→球体融合进化的构筑惊喜→局外家园建设的长线成长），发售5天销量30万份，峰值在线3.5万[1]；同期Vibe Coding工具制作的移动游戏，用户次日留存率中位数仅为传统手工制作游戏的约三分之一，指向「可玩性不等于留存性」的核心工程挑战[16]；另有一例单人+AI开发的Roguelike游戏首周获258名玩家，其中86%在第一赛季未达段位门槛，核心失效原因是「新玩家打不过第一只怪」——开发者验收时仅测试了毕业号而非最弱玩家[17]；Steam平台2026年数据显示90.2%的AI披露游戏评论数不超过100条，市场自然出清机制已使绝大多数AI速成游戏「上架即长尾」[18]。
>
> **对升级决策的约束：**订单+打砖块骨架的三层反馈结构已有商业验证，但新玩家首局难度门槛是最大流失节点；抖音小游戏单局3-5分钟，若《炉火不熄》首爽点位置不当，留存困境与AI游戏行业数据高度吻合，不能因骨架验证而放松新手体验设计。

---

> **冲突-LLM叙事风险**
>
> **对立证据：**LLM动态生成叙事在短局体验中可提供个性化内容，但存在三大已知结构性风险：(1)状态不可信——LLM概率输出可能导致游戏状态与叙事描述不一致，NPC未移动、任务未更新、金币未扣除[19]；(2)长程一致性差——多轮对话后角色设定、世界观规则可能被遗忘或偏离，玩家输入可让故事脱离编剧预设主线[20]；生成式AI披露游戏的Steam推荐率（68.4%）比程序化生成内容（86.3%）低17.9个百分点，玩家感知为「低开发者投入」[21][22]；抖音平台对开放生成内容审核风险更高，预审难度显著上升。
>
> **对升级决策的约束：**LLM在抖音小游戏（无后端、内容需预审）中作为运行时叙事核心，三重结构性风险（状态不一致、记忆衰减、合规）难以同时规避；若保留动态叙事，需将LLM限定为点缀（如支线文本），并将核心状态严格托管于确定性代码。

---

> **冲突-AI素材一致性**
>
> **对立证据：**Sprixen（2026）实测标准AI生成器批次内颜色一致性仅70-85%，15-30%色彩漂移在游戏中会立即被玩家感知，且不同生成的头身比可能从1:2变化到1:4[23]；Summer Engine（2026）指出AI在单张精灵表现强，但在运行/跳跃/攻击序列中细节漂移（扣环移动、色相偏移、轮廓抖动）显著[24]；FreeGameSprites（2026）将高光漂移和噪声插值列为像素AI动画的两种具体失败模式[25]。
>
> **对升级决策的约束：**批次一致性70-85%意味着《炉火不熄》若直接批量生成全部精灵，玩家可能立即感知视觉不连贯，抵消玩法升级收益；建议先通过最近邻采样、调色板纪律和色相偏移校验实现perceived polish，再分批替换正式素材，而非一步到位。

---

> **冲突-平台管线能力差距**
>
> **对立证据：**Rosebud平台营销宣称一键生成完整游戏，但CSDN实测Roguelike卡牌游戏生成后出现手牌用完不会自动洗牌导致卡死、敌人攻击力数值失衡、三选一奖励界面经常不出现等多系统状态同步问题，当游戏逻辑从单线程变为多系统联动时生成模型力不从心；另有用户反馈「改个精灵动画尺寸花了几个小时」[26][27]；Flockbay的viewport截图能力在渲染窗口未正确配置时返回黑屏，Godot MCP Server文档明确指出viewport截图需要real renderer，无法在headless模式下运行[28][29]。
>
> **对升级决策的约束：**Rosebud和Flockbay的端到端生成能力存在显著的运行时行为落差，平台能力需要逐项实测，不能把营销宣称当作稳定生产管线；《炉火不熄》的升级不宜把单一AI平台作为主要依赖路径。

---

> **缺口-关键数据缺失**
>
> **缺口描述：**当前研究范围内，以下关键数据无法确认，不得借无关claim填空。①缺少近期AI生成/辅助游戏在抖音小游戏平台上的可比D1/D7留存、会话时长、失败率和付费数据；公开项目很少披露可比留存指标，Lee et al.（2025）提及的韩国头部手游每日登录留存策略覆盖率数字未被公开摘要核验[30]；②缺少《炉火不熄》当前剧情、循环和UI是否满足目标玩家的5人盲测或真机玩家访谈数据；③正式像素素材在iOS/Android真机上的帧率、内存、解码性能和主观质感表现未知；④各AI素材平台生成内容的商业授权、训练来源和比赛参赛资格尚未系统核验；⑤网易游戏学堂（2013年Q2）历史数据显示62%的玩家初次登录时长为0-30分钟，但该数据已过时，不能直接指导2026年抖音用户行为[31][32]。
>
> **对升级决策的约束：**上述缺口意味着升级方案的留存预期、真机表现和参赛资格三方面均存在证据真空；建议将5人盲测、真机帧率测试和AI素材版权核查列入升级前必做清单，不能用行业经验替代本项目的实测数据。

## 三个高价值决策问答

三个决策问题（核心骨架、决策优先级、AI能力边界）的默认选项在briefing中已给出，以下用外部证据重新框定各选项的适用条件和证据边界。

### 是否保留订单+打砖块核心骨架？

**证据支撑的选项分析**

保留骨架的直接证据来自 Cursor Vibe Jam 2026：赛事接收 945 款游戏参赛，冠军作品《A Game About Capybaras Delivering Food》即为食物配送主题，获 $25,000 奖金[33][2]。该案例支撑"订单配送主题"在 AI 游戏赛事中的吸引力，但不能单独证明"订单+打砖块"在抖音小游戏上的留存效果。

但证据存在方向性缺口：现有来源验证的是"食物配送主题+打砖块"在 AI 游戏比赛和商业独立游戏中的吸引力，未提供《炉火不熄》目标用户（抖音小游戏玩家）的同类留存或付费数据；来源也未能直接比较"订单叙事+打砖块"与"其他主题+打砖块"在抖音小游戏语境下的 D1 留存差异。

混合骨架（保留打砖块物理反馈、替换订单叙事）的适用条件可从休闲移动游戏失败处理机制推断：广告续命与命数/体力有来源支撑[34][35]；被卡关的玩家往往并未离开，而是隔天回来继续尝试[36]。这些证据支持在打砖块物理反馈层之上测试"跳过失败"变体，以缓解首局难度门槛导致的流失；断点续玩仍属待验证模式，具体采用广告续命、命数系统还是断点续玩，需对照《炉火不熄》的虚拟支付接入状态和平台广告政策确认。

替换骨架的证据在当前 subset 中不存在直接支撑，不构成有据选项。

**待确认项**

- 《炉火不熄》当前首局难度门槛与流失热点的实际数据（当前证据无法确认）
- 目标用户在抖音小游戏语境下的 D1 留存基准（当前证据无法确认）
- 虚拟支付接入状态是否已开通，决定命数/体力系统的可行性

---

### 升级方案的决策优先级是比赛提交还是长线产品？

**证据支撑的选项分析**

Supercell Global AI Game Hackathon（2026 年 2 月，54 小时，多城市同步）54 款可玩游戏原型于 54 小时内完成产出，另有 115 个项目以开源形式发布；54 款与 115 款口径不同，前者为现场产出，后者为全球开源投稿总数[37][38]。这组证据说明：比赛导向的 AI 游戏开发追求的是可玩原型速度而非完成度，原型在 54 小时内即可达到可演示状态，但可演示不等于可提交比赛。

AI 游戏平台的能力边界呈现两极分化，直接影响长线产品路径：浏览器原生平台（Rosebud、Pillowfort）适合快速原型验证，但 Rosebud 游戏运行于浏览器且无法导出至 Steam、桌面或原生移动应用[39]；引擎原生平台（Flockbay 输出 Godot 4 项目、Summer Engine 兼容 Godot 4）提供可拥有的项目文件与后续编辑能力[40][41]。若目标是长线产品，当前无直接证据支撑将任意 AI 游戏平台作品迁移至 Cocos 3.8 + 抖音小游戏的路径；迁移成本排序属于研究者推断（来源 d5.c15）。

比赛优先与长线优先在证据层面的根本差异在于可验证性：前者有明确的 54 小时原型产出基准，后者在当前证据中缺乏迁移成本和后续迭代成本的系统数据。

**待确认项**

- 比赛版 P0 范围与赛后长线版本边界（官方评分权重未公布，不能假设内部优先级等于官方权重）
- 赛后是否计划继续迭代：是则长线优先；否则比赛优先

---

### AI能力是否只用于制作管线还是允许进入运行时？

**证据支撑的选项分析**

若 AI 仅用于制作管线、不进入玩家运行时，则可避开本 subset 讨论的 LLM 状态一致性、内容安全与包体风险；这是范围上的推论，不是效果证据。现有平台案例也显示，AI 生成平台与可拥有的工程资产之间存在能力边界，不能把"生成过原型"直接等同于"可交付 Cocos+抖音项目"[40][41]。

运行时 LLM 场景存在两项结构性工程障碍。其一，LLM 驱动 NPC 的具体失败案例：玩家与 NPC 完成关键对话后，因 `history[-8:]` 按轮数截断，NPC 在后续场景中完全遗忘前述对话并反问"什么密信？"；同一案例中 NPC 纯编造不存在的地图名称"蛇鳞峡谷"，因无规则引擎兜底而进入玩家可见流程，导致任务链脱轨[19]。其二，抖音开放平台小游戏自审标准规定：含有用户可自定义输入文字板块的小游戏必须接入内容安全检测 JSAPI 接口（`microapp.bytedance.com/content-security-detect`），敏感词替换为"*"号，该要求列为 P0 优先级，是审核不通过的高频原因[42][43]；LLM 动态生成叙事的所有输出均需经过内容安全校验，增加响应延迟与工程复杂度。

其三，抖音开放平台小游戏包体积限制：单个主包不超过 4MB，单个分包不超过 20MB，小游戏整体包不超过 20MB（开通虚拟支付后不超过 30MB）[44][45]；在 4MB 主包内嵌入 LLM 运行时会构成实质性工程障碍。

综合以上，可选实验场景（非关键 NPC 有限使用 LLM，配合动态 token 窗口+关键剧情节点持久化记忆+规则引擎兜底）在工程上是可行的，但需承担内容安全检测延迟和规则引擎开发成本；运行时核心（LLM 作为主要叙事引擎）在当前抖音小游戏平台上尚无直接证据支撑其可行性。

**待确认项**

- 团队是否有能力实现动态 token 窗口+规则引擎兜底的双层 LLM 架构
- 内容安全 JSAPI 检测延迟对单局 3–5 分钟节奏的实际影响（来源未披露延迟数据）
- 是否考虑将 LLM 运行时部署至远程服务器并通过 API 调用绕过包体积限制（涉及后端成本与网络依赖，尚未在证据中评估）

## 参考文献

1. [下一个小游戏爆款玩法？两家实力发行商下场“Roguelike打砖块”！](http://www.gamelook.com.cn/2026/03/589340/)
2. [A Game About Capybaras Delivering Food: The Vibe Jam 2026 Winner - Daily AI Games](https://www.dailyaigames.com/blog/a-game-about-capybaras-delivering-food/)
3. [进度条快满时，你为什么更想点完？(2026) · Neodrop](https://neodrop.ai/post/G5ZBE8KNBsA)
4. [死亡并非惩罚，而是重生 ——《哈迪斯》死亡机制深度解析 | 机核网](https://www.gcores.com/articles/208922)
5. [Narrative-as-Mechanic, Hades's Death and Outer Wilds's Knowledge | Socratopia Library](https://www.socratopia.app/library/game-design-compelling-en/chapter-24)
6. [aldegad/sprite-gen: Codex/Claude skill and Python CLI for game-ready sprite atlases](https://github.com/aldegad/sprite-gen)
7. [GitHub API: aldegad/sprite-gen (live, queried 2026-12-05)](https://api.github.com/repos/aldegad/sprite-gen)
8. [Cheap Ways to Make Your Game Feel Better: Juice, Feedback and Sound](https://mojolabs.nz/cheap-ways-to-make-your-game-feel-better-juice-feedback-and-sound)
9. [Game feel and juice: a checklist with before and after numbers](https://mekaigames.com/devlog/game-feel-juice-checklist)
10. [Building game UI with AI coding agents and MCP (EnvyUI, 2026-11-02)](https://envyui.com/blog/ai-agents-game-ui)
11. [Vibe Coding Games Without the Chaos — Git, Tests and a Closed Loop (AI Game Dev, 2026-11-23)](https://ai-game.dev/blog/vibe-coding-games)
12. [DaxianLee/cocos-mcp-server README.EN.md](https://raw.githubusercontent.com/DaxianLee/cocos-mcp-server/main/README.EN.md)
13. [DaxianLee/cocos-mcp-server: 活跃主仓库（1516 stars，16 open issues，343 forks）](https://github.com/DaxianLee/cocos-mcp-server)
14. [发布到抖音小游戏 | Cocos Creator 3.8 官方文档](https://docs.cocos.com/creator/3.8/manual/zh/editor/publish/publish-bytedance-mini-game.html)
15. [vuquangdang2002/Cocos-MCP-Server: MCP server for Cocos Creator 3.8+](https://github.com/vuquangdang2002/Cocos-MCP-Server)
16. [银河it-Vibe Gaming：从'一句话生成游戏'到'可玩性验证闭环'的工程真相](https://cloud.tencent.com/developer/article/2752939)
17. [一个人+ AI，58 天：首周258 个玩家，本周10 个，收入0 元](https://juejin.cn/post/7695671592383971382)
18. [8200款Demo挤爆Steam新品节：玩家骂的不是AI游戏](https://zhuanlan.zhihu.com/p/2096277284869104793)
19. [LLM游戏架构实战：从收权到放权，让大模型可控地驱动游戏玩法 | CSDN](https://blog.csdn.net/weixin_42523543/article/details/166816373)
20. [AI漫剧卷不动后，行业正押注下一门生意 | 钛媒体](https://www.tmtpost.com/?p=8221981)
21. [Player Perceptions of Generative AI in Games: A Steam Review Analysis | Bazzaz & Cooper (arXiv)](https://arxiv.org/abs/2608.11539)
22. [让AI融入游戏剧情和玩法，怎样才能少走弯路？ | 触乐/虎嗅](https://www.huxiu.com/article/4826445.html)
23. [Why AI Sprites Look Inconsistent (And How Style Lock Fixes It) | Sprixen](https://sprixen.com/blog/why-ai-sprites-look-inconsistent)
24. [AI 2D Game Asset Generator: What Works in 2026 (Honest Guide) | Summer Engine](https://www.summerengine.com/blog/ai-2d-game-asset-generator)
25. [AI Pixel Art Generation in 2026: Tools, Workflows, and Why Hand-Crafted Still Wins | FreeGameSprites](https://freegamesprites.com/en/news/ai-pixel-art-generation-2026-tools-and-workflows)
26. [AI游戏开发平台Rosebud实测：复杂卡牌游戏多系统状态同步失败案例（CSDN，2025）](https://blog.csdn.net/weixin_29011993/article/details/164792799)
27. [Rosebud AI产品评测：用户反馈复杂bug需手动修复（tokenfly.club）](https://tokenfly.club/zh/products/rosebud-ai)
28. [Godot MCP实战：截图黑屏或画面不全问题分析与解决方案（CSDN，2026）](https://blog.csdn.net/weixin_29021195/article/details/165503900)
29. [Godot MCP Server (Awesome MCP Servers): viewport截图需要real renderer](https://mcpservers.org/servers/ivanmurzak/godot-mcp)
30. [Playing to Pay: Interplay of Monetization and Retention Strategies in Korean Mobile Gaming](https://arxiv.org/abs/2504.10714)
31. [如何做好游戏的前十五分钟？情境学习理论了解一下](https://game.academy.163.com/course/careerArticle?course=113)
32. [复刻Flappy Bird核心玩法:重力、碰撞与手感调优的2D游戏开发实践](https://blog.csdn.net/weixin_29001327/article/details/168832827)
33. [Vibe Jam 2026 winners - Vibe1Up](https://vibe1up.com/answers/vibe-jam-2026-winners/)
34. [How 2021's Biggest Mobile Game Trends Are Showing in Casual Games](https://www.gamerefinery.com/2021-casual-games-trends/)
35. [激励广告案例 - 4399开放平台](https://open.4399.cn/docs/#/h5mini/rewardad/case)
36. [全球下载超80亿，SayGames如何用关卡难度撬动混合休闲增长？](https://www.sjyx.com/lsj/detail/228.html)
37. [54 Games in 54 Hours: The Supercell Arcade Hackathon - Mark Ollila](https://markollila.com/54-games-in-54-hours-supercell-arcade-hackathon/)
38. [世界3拠点で54時間 SUPERCELLがGlobal AI Game Hackathonを開催！ - AICU](https://note.com/aicu/n/nd95a0c7ae6cc)
39. [Rosebud AI Review 2026: Strengths, Limits - Summer Engine](https://www.summerengine.com/blog/is-rosebud-ai-worth-it)
40. [Flockbay: Free AI game maker built on Godot](https://flockbay.com/)
41. [Vibe Jam 2026 | What an Entry Needs and Where Summer Fits - Summer Engine](https://www.summerengine.com/vibe-jam)
42. [小游戏自审标准 | 抖音开放平台](https://developer.open-douyin.com/docs/resource/zh-CN/mini-game/operation/operation-norms-for-mini-game/standards/)
43. [小游戏内容规范 | 抖音开放平台](https://developer.open-douyin.com/docs/resource/zh-CN/mini-game/operation1/norms/content-norms-for-mini-game)
44. [代码包·分包加载 | 抖音开放平台](https://partner.open-douyin.com/docs/resource/zh-CN/mini-game/develop/guide/basic-function/subpackages/introduction)
45. [发布到字节跳动小游戏 | Cocos Creator 3.8 官方文档](https://github.com/cocos/cocos-docs/blob/master/versions/3.8/zh/editor/publish/publish-bytedance-mini-game.md)
