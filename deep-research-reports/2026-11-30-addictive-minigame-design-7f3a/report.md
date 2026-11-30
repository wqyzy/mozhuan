# 抖音类小游戏的持续投入设计思路：国内外产品与开源项目调研及《魔砖》MVP 留存修正建议

**《魔砖》应把留存重心从单集剧情扩展到“短局挑战＋固定关卡池＋本地纪录＋轻量每日层”：优先采用短局与难度匹配，将无尽模式和纪录层作为待验证假设，条件采用每日挑战与可选激励视频广告复活；局内老虎机须按平台红线改造或移除，实名与未成年人模式责任边界须先获平台确认。**

1. 复玩主干可拆为「固定关卡池＋难度曲线＋无尽模式＋每日层」，但国内外没有单一案例被证明同时具备全部手法，头部在榜与机制组合只是共现关系[1][2][3][4][5]。
2. 单局内的继续冲动有分钟级实证支持，但本轮所检公开证据中未找到以次日留存或七日留存复访为结局的目标品类机制研究，随机奖励的长期留存因果仍缺失[6][7][8]。
3. 平台红线禁止把激励视频广告作为关卡解锁前置、禁止强制或诱导分享、禁止以随机抽取诱导投入货币；免费局内随机玩法未获逐项豁免，需平台预审[9][10]。
4. 打砖块近亲与开源实现提供了本地最高分、日期种子每日挑战和无尽生成的工程样本，但登录与云同步不是纯本地存储功能，长时间性能证明仍薄弱，MVP 应在平台责任边界确认后优先采用本地实现[11][12][13][14]。
5. 健康留存的实证方向是支持自主与能力需求而非最大化时长；连续签到、排行榜与开箱均存在双面或零结果证据[15][16][17][18]。

> **证据覆盖与限制**：本轮实际使用了 GitHub 仓库与固定提交、X 公开/登录帖、Reddit 公开页与档案、B站检索元数据、官方文档、App Store/TapTap 商店页与玩家评价、媒体和学术论文。小红书未取得可读笔记正文，B站视频正文多不可抓取，Reddit 部分线程 403 或只能读取档案；因此社交平台结论主要用于发现机制与反例，不用于推断整体玩家偏好、留存概率或平台处罚概率。所有平台访问限制均保留在 evidence 的 writing_context 中。

## 重复可玩性机制全景：产品案例、打砖块近亲与开源实现

四层证据显示复玩主干是「固定关卡池＋难度曲线＋无尽模式＋每日层」，但没有任何单一案例被证明同时具备全部手法，共现不等于因果。

| 机制簇 | 国内产品形态 | 海外产品形态 | 打砖块近亲形态 | 开源工程实现 |
|---|---|---|---|---|
| 单局时长与节奏 | 时长口径为人均与单局自述混合、不可比：抓大鹅玩家自述「一玩能玩两三个小时」[19]，向僵尸开炮第三方说明称「两三分钟完成一轮小关卡」[20]；大盘口径（DataEye 约一小时、虎嗅 60min）不可比，均未见单局时长分布（d1.w3、d2.w6） | Foxora 官方商店页（2025）：单局约一分钟、竖屏单手、下一局一键开始，完全离线、无账号[21] | 《极限打撤》TapTap 玩家长评（2026-04）：单手、随时可停、通勤午休可玩，广告很少且仅可选福利广告，「单手或双手」本身即策略层[22] | Daily Games 仓库（2026）：5 个每日谜题典型时长 1—7 分钟，练习模式不限次数且不写统计[23][23] |
| 难度曲线与关卡池 | 《疯狂玩螺丝》（Tech星球 2025-04 拆解）：第一关轻松上手，第二关难度陡增（类比《羊了个羊》），并以朋友圈广告评论区控评制造群体性挑战氛围[2] | Tap Tower Game 商店页（2025）：100 个固定关卡分 10 世界逐关解锁，后续提速、缩窄基底；三档难度各有独立进度与个人最佳，按剩余宽度评星，可重玩刷成绩[24] | Block Breaker Deluxe（2004，Gameloft Romania）：7 地点各 10 关、关底 Boss、顺序解锁，每关 gift 积累地点声望，另有可购买解锁的随机生成无尽地点[4]；Pocket Gamer 2006／2008 评测与 Wikipedia／MobyGames 交叉复核该结构[25][26]；每关时限与完整道具清单仍主要依赖 MobyGames 单一历史描述（d3.w10） | Arkanoid 仓库（2025）：固定 10 关，球速系数随关卡由 1.0 增至 1.5，提供标准与经典模式[27] |
| 失败重试与激励视频复活 | 《疯狂玩螺丝》（Tech星球 2025-04）：第二关后大量玩家失败后观看 30-60 秒激励视频广告获取「解锁盒子」，单用户单日可能 5-10 次广告点击；插屏在关卡切换与暂停弹出，每局可能 3-5 次[2] | Tap Tower Game 商店页（2025）：失误后每局一次看激励视频广告获额外机会并保留当前塔；重新开始始终免费，广告非继续必要条件[24] | TapTap《物理弹球》评价（2025-12 至 2026-10 逐条可核）：复活广告常达 40 余秒，弹窗引导跳转其他应用后返回需重新登录并丢失复活机会（2026-10-21）；暂停广告两种说法并存（2026-10-21 称「暂停后也有广告」，2025-12-27 称可跳过）；另有黑屏、卡球与断网报告[28]（自选择样本，d3.w2） | 未见可核证据 |
| 无尽模式 | 向僵尸开炮：百度百科确认无尽模式「挑战波次递增的僵尸潮，测试武器搭配与技能组合的上限」，另有春节红包副本、端午龙舟 Boss 等赛季限时玩法[29]。无关卡上限、个人最高纪录与限定称号说法仅见下载站营销文案，未作为可核机制形态 | Tap Tower Game 商店页（2025）：无尽模式与战役目标分离，难度随攀爬提升，各难度保存独立个人最高分；进度与纪录存本机、无需账号[24] | PinOut（Mediocre AB，iOS 2016-10-25 首发，v1.1.1 于 2024-04-22 更新）：计时下行旅程，免费无广告、一次性内购解锁检查点继续；2017 年 r/iosgaming 评测记录拾珠延时、球落底退回上一屏而非失败、时间耗尽才结束[30][31]；2016-12 与 2022-07 评价指出关卡实为静态而非随机生成，「无尽」更接近「渐进」[30] | Hextris 仓库 wavegen.js（2022）：随机生成器组合单块、圆形、半圆、交叉、螺旋与双块图案，生成间隔随难度下降，难度上限 35、最小间隔 600 个内部时间单位[13]；未见长时间性能基准（d4.w10） |
| 每日挑战、任务与签到 | 抓大鹅（新周刊 2024-05 报道）：打通第二关送限定鹅但当日再无游戏机会，玩家「总会惦记着第二天再来」；每日限定鹅不同，有玩家称被限定鹅「骗回来」；App Store 玩家自述每天挑战 3 次[5][1] | Foxora 商店页（2025）：每天生成一座对所有玩家一致的塔，平台、弹簧与陷阱相同，各有纪录幽灵与最佳可比[21]；可核材料只覆盖全球同种子每日题（d2.w9） | Williams Pinball（ZEN Studios）商店页：官方功能含「Daily challenges and competitions」、全球排行榜与频繁新桌；2021 年玩家长评描述每日挑战赚奖励、XP 升级解锁桌台、5 分钟挑战与无限命[32] | Daily Games 仓库（2026）：每日键以本地 08:00 换日，08:00 前返回前一日；每日关卡经 gameSeed 与 Mulberry32 生成，README 要求每日内容不得调用 Math.random[12][33][23]；未找到含服务端时间、签名成绩与跨设备同步的完整实现（d4.w4） |
| 随机奖励、流派与局内随机 | 向僵尸开炮：百科确认局内技能完全随机获取、可自由组合成枪械流、冰控流等流派[29]。升级三选一与每局组合不重复仅见下载站营销文案，未作为可核机制形态；随机性主要落在局内与奖励层（抓大鹅盲盒玩偶随机抽取[1]），关卡结构均为固定推进，未披露局间随机化频率（d1.w3） | FablessBridge Deckbuilder 产品介绍帖（2026，开发者宣传口径、非独立实测）：每局种子可分享重玩，每日挑战同图同修饰符，战后选牌、通关解锁永久收藏，无体力或生命限制[34]；未公开随机奖励期望值（d2.w10） | 《极限打撤》官方描述：每日转盘抽奖、局内三选一增益随机搭配、几十种弹珠与多角色流派、角色和弹珠长线养成[35]；玩家长评归纳为「打砖块+搜打撤+肉鸽+养成+转盘」「9 职业+13 弹珠+20 关卡增益+无体力」[22] | 未见可核证据；免费局内随机玩法未获平台逐项合规豁免（d6.w2） |
| 成就、本地纪录、分享与排行榜 | 微信小游戏官方能力文档：经 wx.setUserCloudStorage() 上传分数，开放数据域用 wx.getFriendCloudStorage 获取同玩好友分数自绘排行榜；订阅「排行互动提醒」后被超越可经服务通知提醒[36]（平台能力文档，非产品采用证据，d1.w10） | Foxora 商店页（2025）：纪录层记录高度、分数、金币、水果、踩踏、弹簧与结束原因，提供最近十局趋势线、坚持度热力图与 46 项分级成就[21] | TapTap《物理弹球》玩家长评：本地最高分 44 万分，看广告解锁球皮肤，「一天打一把」的轻节奏[28] | 2048 仓库（2024）：最高分与当前局存档分键存储，仅新分数高于旧纪录才写 bestScore，结束删除 gameState，重开先清空当前局，胜利后可继续玩[11][37]；开源项目无公开留存数据（d4.w3），本地纪录无专门实证（d5.w4） |
| 内容更新与长线运营 | 抓大鹅：月度限时主题推出多只限定鹅（新年聚宝盆、缤纷水果节、三缺一、抓娃娃机等），配套品牌限定、公益、联名与盲盒返场[1]；向僵尸开炮月度级大版本，2026 年 3—6 月至少四次重要更新（主线关卡、赛季技能、属性词条等）[29]；榜单显示畅玩榜 TOP30 新游密集涌入、超休闲赛道高速换血[38][39]（无单个产品衰亡可核时间线，d1.w11；更新节奏的留存因果无实证，d5.w4） | NYT Games 商店页（2025）：每天提供新谜题，Connections 订阅者可访问超过 10,000 道过去谜题，每日更新与历史内容库并行[40]（未取得把流失归因于这些机制的材料，d2.w11） | 未见可核证据 | 未见可核证据 |

> 表注：各格标注来源性质（官方商店页／百科词条／玩家长评／开发者介绍帖／开源仓库）与时间；「未见可核证据」指该层在本轮证据范围内没有可核机制形态。括号内 d*.w* 为本轮证据集中的口径／缺口编号，非引用键。大盘人均口径、下载站营销文案与开发者宣传口径只作口径说明，不作为机制形态采信（d1.w3、d2.w6、d3.w2）。

## 《魔砖》适配判断：机制依据、红线与修订动作

适配判断只分三档：直接采用、条件采用、暂不采用；每一档都同时受实证证据强度与平台红线约束，不把产品共现当作留存保证。

| 机制簇 | 适配判断 | 关键依据 | 红线与前提 | MVP 修订动作 |
|---|---|---|---|---|
| 单局时长与节奏 | **直接采用**：短局与难度匹配优先。 | 60 名玩家的单局实验中，与自身水平匹配的关卡产生最高技能-挑战平衡与心流，常规和困难局后的继续意愿高于过易局[6]。TapTap 长评肯定单手、可随时停、广告少且可选，但仅为单条评价[22]。 | 实验窗口为单次数分钟至 30 分钟，结局是继续冲动而非次日留存，不能外推为跨日留存提升。 | 在 Cocos 3.8 中把常规局拆成可暂停的短回合；按最近胜率、剩余砖块与失败位置调整球速、砖块耐久和道具频率。最近局数、校准周期与幅度均先设为待试玩默认值，并记录单局时长、主动退出点和继续率。 |
| 难度曲线与关卡池 | **条件采用**：保留固定关卡池，尾关先做可读性与难度试玩。 | 42 名玩家在 Halo 3 中完成 4 个递增难度回合，76% 的无聊/放松集中在两个最易回合，近 80% 的焦虑/心流集中在两个最难回合[41]。手游解谜模型显示个性化难度提升参与，但不能直接换算为《魔砖》留存[42]。Many Bricks Breaker 尾关被指出有闪烁错觉[43]。 | DDA 证据来自 FPS 和手游解谜，未覆盖超休闲小游戏，享受感、心流与复访效果仍不足；关卡越多不代表越好。 | 首版固定池以 12 关为待试玩默认值；每关配置砖块图、目标、球速区间、道具白名单与失败条件。尾关单独做颜色对比度、移动速度与闪烁测试；难度走配置表，试玩样本量与通关率门槛均设为待试玩默认值。 |
| 失败重试与激励视频复活 | **条件采用**：只在自然失败点提供可选复活，不作为推进条件。 | 60 名 Candy Crush 玩家的 30 分钟实测显示，近失误比普通失败更唤醒、更挫败，并触发最强继续冲动[7]；仅支持再试意愿，不证明长期留存。 | 抖音禁止把激励视频广告作为关卡解锁前置、不看广告无法正常体验、累计看多个广告才获一次奖励；启动后前 30 秒不得展示插屏广告，插屏之间及插屏与激励视频广告之间须间隔 60 秒[9]。 | 失败面板并列“免费重试”和“看广告复活”；复活仅恢复本局，不解锁下一关。广告入口由平台模块控制资格与冷却；复活次数、道具保留和结算归属设为待试玩默认值，并监控广告后退出率。 |
| 无尽模式与本地最高分 | **条件采用**：先做固定关卡池与本地纪录，程序化无尽作为待验证扩展。 | PCG 分析认为“近乎无限的内容”作为可重玩性动机过于宽泛，程序化内容本身不保证重复游戏[44]。Neko Atsume 调查（N=1972）显示闲置游戏投入偏访问频率与纵向时长[45]。2048 把最高分与当前局存档分开，仅在新分数更高时写 bestScore，结束或重开时清理当前局[11][37]。 | 不关联身份的本地最高分与读取昵称头像、好友关系或上传战绩属于不同数据处理范围；后者涉及隐私披露、授权与上报义务，未成年人非必要信息处理也受限制[46][47]。开源仓库没有真实留存数据。 | 先完成固定关卡池、章节进度和本地最高分；程序化无尽模式后置为 P1 实验，只有在固定池验证玩家愿意重复挑战后再启用。最高分与当前局存档分键保存，存储失败时回退内存纪录。MVP 不读头像好友、不做云排行。 |
| 每日挑战与签到 | **条件采用**：先做本地每日挑战与轻签到，不承诺全球同题或防刷榜。 | 七项研究表明，完整连续签到被日志凸显时提升后续参与，但效应受归因方式影响，是双刃剑[48]。游戏化 App 日度数据（18,952 用户）显示游戏奖励提升参与，但进入心流后效应减弱，且样本不是小游戏[49]。GravitySwitch 实际用设备本地日期，跨时区可能不同题；次数、连续天数和成就也只存本地，未见服务端校验或防篡改[50][51][52]。 | 抖音禁止以奖励或其他方式强制或诱导分享[9]。全球同题或可信排行需要服务端时间、固定时区、种子发布与成绩校验；现有开源证据没有完整实现。 | 用本地日期键生成每日种子，界面明示“本地每日挑战”；签到完成即得奖励，不设断签惩罚或分享补偿。日期工具统一处理跨零点刷新，存档记录日期键、完成与领取状态；全球同题、服务端校验和跨设备同步后置，重置时刻设为待试玩默认值。 |
| 随机奖励与局内老虎机 | **暂不采用**：移除随机抽取，保留确定性掉落。 | 210 人在线记忆严肃游戏实验中，玩家中心式可变比率安排在享受感、表现、时长与再玩意愿上优于预设比率及固定比率[8]。但社区叙事与稀有开箱实验主要支持短时唤醒和继续冲动，没有证据把可变比率与次日留存或七日留存直接连因[53][54]。BB3 商店正文未包含每日老虎机，不能用作该机制证据[55]。 | 抖音禁止赌博功能及以随机抽取诱导投入法定货币或虚拟货币；如保留抽奖，须公示概率、奖品具体金额且不得引导至线下[9]。公开规范未对免费局内老虎机给出逐项豁免或安全阈值。 | 移除局内老虎机、随机翻倍与随机抽奖；道具改为清砖里程碑或关卡目标的确定性奖励。若恢复随机奖励，先提交平台预审，补齐概率、次数上限、退出机制与多日实验；期望值、每日次数和奖励幅度均标为待验证。 |
| 成就、分享与排行榜 | **条件采用**：先做本机成就统计，分享与排行榜不进主链路。 | 两门在线物理课随机实验（N=102、N=88）中，徽章、排行榜及组合对成绩与动机均无显著影响[16]。Quantum Moves 自然实验中，三种排行榜实现的留存与表现也无显著差异[17]。在线社交游戏真实数据发现上行认同与下行对比对继续意愿影响最强，但只是关联证据[56]。 | 微信规范禁止强制、暗示、利益诱导分享，也禁止无深度互动或概率性获利诱导分享[10]。MVP 不得以分享、拉新或随机分享收益作为奖励条件。 | 本地成就页展示累计清砖、最高连击、无尽最高分和已通关卡，不依赖社交接口；分享只提供主动截图或成绩文案，不与奖励挂钩。排行榜与邀请奖励待隐私评估和实验设计后；成就数量和阈值设为待试玩默认值。 |
| 内容更新与长期目标 | **条件采用**：先建立跨关卡长期目标，不把高频更新当留存保证。 | 低基本需求满足与强迫型游戏热情、更高时长、玩后更高张力及更低享受感相关，高需求满足不预测时长[15]。行为遥测和问卷显示，游戏时长与情感幸福仅弱正相关，需求满足和动机独立于时长与幸福相关[57]。国内榜单显示超休闲解压赛道高速换血，但不能证明更新频率有效[38]。 | 更新频率、关卡池深度、道具多样性与回归意愿之间缺少可复现的公开因果数据；时长本身不是健康或留存目标，长期目标不得演变为不回归即惩罚。 | 建立“章节通关—无尽纪录—成就收集”长期目标，先复用固定关卡池，不依赖每周新内容。每章配置目标与完成反馈，允许随时退出；目标数量、章节长度和更新节奏设为待试玩默认值。验收同时看参与、主动退出、负反馈与复访。 |

### 剧情与 Episode 驱动的留存路径

剧情可以提供章节完成、角色认同、结局收集和“再看一集”的理由，但本轮公开证据未找到剧情或多 Episode 结构对次日/七日留存的独立因果研究。对《魔砖》而言，剧情应作为固定关卡池的内容外壳：每集有明确目标、25% 转折、Boss 与双结局，完成后解锁下一集并在本地保留 Episode 完成图鉴；失败结局也要有可重开的故事钩子。这样既能复用现有版本化剧情架构，又不会把留存压力全押在文本长度上。剧情效果应通过“集完成率、失败后重开率、次日主动进入下一集率”验证，而不是用观看时长代替。

以下单元补充前述判断的证据基础：先诊断现有单集 MVP 的缺位与口径警示，再厘清健康留存的实证方向与证据冲突，最后逐项核对平台红线。

## 当前单集 MVP 为什么不够留存

短板不在单局手感，而在缺少把玩家带回次日的钩子与长期目标层；局内老虎机还停留在合规灰区。

### 缺位一：没有跨日回访理由

抖音官方把首页侧边栏复访设计为平台级回访入口，称该能力平均提升次日留存率 12%+、七日留存率 8%+，并建议把复访奖励设置成「每日任务」[3]；平台还观察到好友互动可带来次日留存提升 20%[58]。产品侧的对应手法是「每日限定＋次数限制」：抓大鹅打通第二关后系统送限定鹅但显示「当日再无游戏机会」，玩家「总会惦记着第二天再来」，有玩家称被限定鹅「骗回来」[5][1]。单集结构只有局内内容，玩完即走，缺少把玩家带回次日的结构性理由。

### 缺位二：失败节点只有重开

抓大鹅的「再试一局」节点带有强烈情绪驱动：玩家自述「抓不到大鹅的话就会一直想玩」，失败后需要看广告才能重启[19]。实验证据指向两个未被使用的杠杆：60 名 Candy Crush 玩家的被试内实验显示，与自身水平匹配的关卡产生最高的技能-挑战平衡与心流，过易局心流最低，常规与困难局后的继续意愿更高[6]；另一项 60 人 30 分钟实测显示，近失误比普通失败更唤醒、被主观评为最挫败，并触发最强的继续游戏冲动[7]。失败后只有「重开」一个出口，等于放弃这两个有实证支持的继续冲动来源。

### 缺位三：没有长期目标层

打砖块近亲展示了长期目标层的可核形态：Bricks Ball Crusher 官方描述宣称 "tens of thousands of well-designed levels"、200+ 技能砖块与技能球，并支持玩家设计自己的关卡参与全球共创，是近亲中关卡池深度与 UGC 的极端样本[59]；Block Breaker Deluxe（2004）为 7 个地点×10 关加关底 Boss 的地图式推进，另有可购买解锁的随机生成无尽地点[4]；向僵尸开炮以无尽模式承担该层，百科确认「挑战波次递增的僵尸潮」与赛季限时玩法，「无关卡上限、个人最高纪录」仅见下载站弱来源[29][20]。反证同样明确：PCG 设计分析指出，把「近乎无限的内容自动生成」当作可重玩性动机既过于宽泛也不完整，无尽内容本身不保证重复游戏行为[44][45]。另需注意，成就系统、进度解锁与本地最高分至今未取得 2023—2026 国内可核产品案例，只能作为设计候选，不能写成行业惯例。

### 缺位四：局内老虎机处于合规灰区

抖音小游戏行为规范禁止提供或宣扬赌博功能，并禁止以随机抽取等偶然方式诱导用户投入法定货币或网络游戏虚拟货币获取产品和服务[9]；游戏中出现抽奖环节时，需在抽奖界面对奖品抽取概率进行公示、明确奖品具体金额，且奖励环节不可引导至线下[9]。留存侧同样没有支撑：可变比率奖励的所检实证只覆盖分钟级单局内的唤醒与冲动提升，本轮所检公开证据未找到把可变比率安排与长期留存直接连因的证据[53][54]；153 人实验显示开箱暴露对后续风险行为无显著效应，贝叶斯检验提供中等到强证据支持零效应（BF=4.05–10.64）[18]。公开平台规范并未对免费获得、不可充值、不可提现的局内老虎机给出逐项合规豁免清单，因此只能列为待平台预审事项，不作合法或违法的二值结论。

### 口径与品类警示

公开数据不能直接用作《魔砖》的预期值。国内可核留存均为平台大盘或平台观察值口径：DataEye 称微信小游戏用户在线时长约一小时、14 日留存超 50%[60]，虎嗅称 IAA 与混变大盘人均时长 60min、活跃七日留存 60%[61]，均未见按休闲/消除/打砖块品类拆分、且同时给出样本量、指标定义与测算方法的基准，跨产品直接比较会失真[60][61][3]；时长口径同样混合不可比，大盘人均与「两三分钟」「两三个小时」的单局自述并存[20][19]。海外基准同此：AppsFlyer 2026Q3 基于全球 100,000+ 应用给出美国付费媒体超休闲 cohort 次日留存 iOS 28.22%/Android 22.67%、七日留存 6.51%/5.02%，是付费媒体 cohort 口径而非自然量预期[62]。榜单共现也不构成因果：2023—2026 年国内反复出现的五项手法逐项有产品采用或平台建议，但没有任何单一案例被证明同时具备全部各项，也不构成《魔砖》应整套移植的依据[1][2][3][63][20][5]；在榜记录来自游戏客栈月度榜单，曝光为预估值[39][38]；微信官方畅玩榜前 100 位由消除、益智、棋牌与塔防占据，未见纯打砖块或弹球玩法[64]。《魔砖》设定留存目标需在自有埋点下建立口径，并标注与大盘的不可比性。

### 反证：广告密度与分享裂变的疲劳边界

广告复活与分享裂变在获客侧有真实收益：国内产品用平台「社交分享奖励」接口把分享接进核心循环，形成「分享→拉新→再分享」循环，Tech星球报道某烧脑小游戏 62% 新用户来自社交分享，获客成本约为传统买量游戏的八分之一[2]。疲劳侧的一手反馈同样明确：抓大鹅复活从分享改为看广告后，玩家自述「玩一关就得看七八次广告」、「都很久没打开过这个游戏了」「都不怎么玩了，因为广告太多」[1]；另一位玩家列出广告反复跳转、30 秒播不完、加载失败后「前面白玩」的流失链，「好几次下来真的没有动力再打开玩了」[1]；分享还造成误发工作群、被要求「拜托分享给更多群」才发放道具等社交事故[5]；法治日报调查记录「一分钟弹出了3个广告」的密度抱怨，并指出无版号小游戏不能道具收费、广告是唯一或主要盈利模式所以广告更多[65]。25,200 条手机游戏评论的内容分析显示，玩家自评「上瘾」的游戏中关联最强的关键词是「challenging」（n=5636），「free from advertisement」也在九个强关联关键词之内[66]。以广告密度与分享压力堆出的继续冲动有可观察的流失反证，不宜作为《魔砖》留存策略的主干。

## 健康留存的实证方向与证据冲突

分钟级实验稳定提升继续冲动，但本轮所检公开证据中未找到以次日留存或七日留存复访为结局的目标品类机制研究；健康留存的实证方向是支持自主与能力需求，而非最大化时长。

### 分钟级窗口有实证支持

单局内的继续冲动有可复现的短时证据，但这些结果不能直接等同于次日留存或七日留存。60 名《Candy Crush Saga》玩家的被试内实验发现，与自身水平匹配的关卡产生最高的技能—挑战平衡与心流，过易关卡心流最低；同一实验中，唤醒单独解释常规局和困难局继续游戏冲动的方差分别为 44.2% 和 46.5%，心流在其上再解释 21.8% 和 20.2%，常规局与困难局后的继续意愿高于过易局[6]。另一项 60 名玩家、30 分钟实测显示，近失误比普通失败更唤醒、更挫败，并触发最强的继续冲动[7]。210 人在线记忆严肃游戏实验则发现，玩家中心式可变比率奖励在享受感、表现、游戏时长和再玩意愿上优于预设比率及反向偏好比率[8]。《Overwatch》开箱实验（实验一 57 人、实验二 46 人）同样显示，更稀有奖励被评为更有价值、更唤醒、更有奖赏感，且更激发再开箱欲望；但这些结局仍是单次实验中的奖赏反应与欲望，不是跨日复访行为[54]。

### 长期留存因果缺失

近失误与可变比率奖励的证据主要止于单局内。对 1991—2015 年 51 项实验的系统综述确认，近失误驱动继续游戏，但对情绪状态和投注行为的影响并不一致；效应来自近失误现象本身，而非机器视听反馈，伪装成胜利的损失则会高估实际获胜[67]。简化老虎机任务实验也发现，近失误提升继续游戏欲望的效应仅出现在玩家自主安排赌注的试次中[68]。社区叙事把可变比率奖励解释为“通过多巴胺预期实现的操控”，但所检实证覆盖的是分钟级唤醒、奖赏反应与继续冲动，没有把该安排与次日留存或七日留存直接连因[53][54]。153 人、20 分钟开箱暴露实验未发现三种奖励条件对后续风险任务行为的显著效应，贝叶斯检验支持零效应；这一实验也不是长期留存测试[18]。公开证据中未找到以休闲、超休闲或小游戏次日/七日返回行为为结局的机制研究，也未找到随机奖励在重复会话、多日窗口下的习惯化、饱和、疲劳与停止意愿实验，因此跨日效果仍属待验证。

### 零结果、有限结果与普遍增益假设受挑战的设计

若干常被视为“留存万能药”的设计，在现有对照研究中只得到零结果或有限结果。2023 年 5 月在线发表、2024 年正式刊发的系统综述与元分析显示，仅“游戏含音乐”对享受感有显著效应，游戏难度、控制模式等研究更充分的要素均未显示显著效应[69]。两门在线本科物理课的随机实验（N=102；N=88）发现，徽章、排行榜及其组合对测验成绩与动机均无显著影响；徽章页面被查看均值超过 40 次，却未改变成绩，说明注意力被抓取不等于行为改变[16]。《Quantum Moves》自然实验顺序比较无排行榜、全时 Top 5 和个性化相对位置三种实现，约 4,500 名新玩家的留存与表现均无显著差异，Top 5 数值较高也不显著，因而不足以支持排行榜作为通用表现增强器[17]。动态难度方面，221 人对照实验中 DDA 组表现更好，但享受感与心流无显著差异；该预印本已于 2021 年 10 月被作者撤回，目前仅摘要可核，证据强度有限[70]。50 人体感游戏实验比较五种 DDA 方法，全数据方法的难度调整与玩家偏好匹配度最高，但五种方法在内在动机与心流量表上均无显著差异[71]。这些零结果削弱的是普遍增益假设，并不证明相关设计在所有场景永远无效。

### 健康留存的实证方向

更有解释力的方向是满足胜任、自主与关系需求，而不是把投入时长当作目标。自我决定理论动机模型提出，电子游戏的吸引力与幸福效应基于满足这三种基本心理需求；这是整合性理论模型，不是单一留存实验[72]。2×2 体感游戏实验操纵自主支持与能力支持功能，发现被操纵的功能产生对应需求满足，并对享受感、未来游戏动机、游戏投入、自我效能、推荐意愿与评分等多数结局有主效应，需求满足起中介作用[73]。热情类型研究进一步区分“想做”与“不得不做”：高基本需求满足与和谐型热情相关，低需求满足与强迫型热情相关；低需求满足还关联更高游戏时长、玩后更高张力与更低享受感，而高需求满足不预测游戏时长[15]。需求挫败也不是需求满足的简单反面，而是对问题游戏、逃避动机、现实生活压力和退出意图等负面结果具有独特且更强预测力的独立构念[74]。与 EA 和任天堂合作的行为遥测加问卷研究发现，游戏时长与情感幸福仅弱正相关，玩中的需求满足与动机独立于游戏时长与幸福相关[57]。三年游戏心态研究则显示，玩家体验横跨“休闲放松”到“投入性娱乐”，不能用单一强迫叙事概括所有动机[75]。

### 随机奖励的风险面

随机奖励的短时奖赏效应必须与风险关联并读。1,155 名 16—18 岁青少年调查发现，开箱支出与问题赌博显著相关（Spearman ρ=0.347，η²=0.120），且效应量大于此前成人样本；这是调查关联，不是因果证明[76]。预注册调查比较 1,495 名开箱购买者与 1,223 名非随机内容购买者，在 23 个假设中确认 15 个，风险性开箱参与与问题赌博、问题游戏、冲动性、赌博认知、心流体验及“分心与强迫”型购买动机相关[77]。对《Empires and Puzzles》社区的两年参与式观察（10,927 帖）加 7 场开发者访谈显示，farming、loot boxing 与 raiding 可经“先占”路径推动和谐型热情向强迫型热情转化，而“缓解”类恢复机制可促成回退；该结论来自特定手游社区的定性民族志[78]。奖励并非简单的好坏二分：过度且随意使用外在奖励可能因过度理由效应损害内在动机，但外在奖励也可能作为入口启动内在奖赏；BJET 2023 随机对照实验（有形奖励组 28 人、无形奖励组 29 人）中，经积分解锁的有形奖励在内在动机、参与和学习表现上更优，说明奖励形式与情境必须分开判断[79][80][81]。海外开发者评价同样冲突：Deckbuilder 产品帖把可分享种子、每日同图和通关解锁收藏视为重玩资产，Vjeux 则批评赌场化表现、每日任务和货币损害发现感；两者都未提供留存因果实验[34][82]。

### 社交比较的双面与排斥

社交比较的效果取决于方向、玩家特质与社交环境，不能默认排行榜对所有人都有益。随机分组实验显示，下四分位排行榜带来的下行社会比较通过提升能力感与关联感增加享受感，上四分位比较未产生相反效应，两类比较也都不影响自主感[83]。1,389 名爱尔兰小学生的 6 周数学游戏干预则发现，排行榜享受感受排名位置与数学焦虑共同影响，数学焦虑玩家即使控制排名位置后仍更不喜欢排行榜，喜欢与他人对战的意愿也是显著预测因子；排行榜享受感与整体游戏享受感仅弱相关[84]。271 名女性玩家论坛帖子的主题分析显示，缺乏社会支持与骚扰频繁导致她们独自游戏、匿名游玩和频繁更换群体，并报告焦虑与孤独，常见应对是隐藏身份与回避语音交流[85]。这些证据表明，社交功能可能满足关联需求，也可能对特定群体构成排斥与压力；现有研究并不支持把社交比较直接表述为长期留存的稳定增益。

## 平台红线核对：激励视频、分享与随机奖励

红线集中在激励视频广告前置、分享诱导与随机抽取三类；免费局内随机玩法未获逐项豁免，需平台预审。

### 激励视频边界

- [需改造] **激励视频广告不作为解锁或继续的前置条件**｜规范要点：禁止把观看激励视频广告作为关卡解锁的前置条件、禁止不看广告无法正常体验、禁止同一奖励累计观看多个广告才能获取[9]｜对《魔砖》的影响：激励视频广告复活只能是失败后的可选项，重开路径始终可用，单次复活对应一次完整观看。玩家侧证据：打砖块近亲产品因"每日任务看满 3 个广告等于强制看广告"的一星评价，移除商店刷新广告并把刷新计时改为 4 小时[86]；2026-04 又有玩家反馈广告至少 60 秒、需多次跳过、不可静音[87]。
- [需改造] **广告触发与呈现方式**｜规范要点：触发广告的按钮须有明显视频广告标识，禁止未经用户允许直接触发、隐藏不看按钮、利用连续点击造成误触，关闭按钮不得延迟超 3 秒出现[9]｜对《魔砖》的影响：复活入口按钮须带广告标识并保留"不看"选项。玩家侧证据：黑猫投诉记录抖音小程序《织梦森林》因缺乏二次确认弹窗导致误兑换道具，投诉为用户自发提交、未经司法或监管裁定[88]。
- [合规] **广告频次与间隔**｜规范要点：小游戏启动后前 30 秒不能展示插屏广告，两次插屏之间、插屏与激励视频广告之间均需间隔 60 秒[9]｜对《魔砖》的影响：MVP 只保留激励视频广告复活、不投放插屏即满足；一旦加入插屏须实现启动 30 秒静默与 60 秒间隔。
- [需改造] **误导点击与广告遮挡**｜规范要点：禁止按钮移位、广告忽然遮挡，以及用户在点击过程中（砸金蛋／开宝箱／奖励翻倍）突然出现广告等误导点击行为[9]｜对《魔砖》的影响：局内任何"奖励翻倍"入口不得在玩家点击过程中插入广告。

核对口径：平台规范均为动态文档，本单元基于 2026-11-30 对抖音小游戏行为规范（页面标注 2025-10-23）与微信运营规范（页面标注 2026-11-03）的整页正文抓取与逐条核对；上线前须重新核对平台后台与最新版本。

### 分享诱导边界

- [不可用] **分享换取奖励（抖音）**｜规范要点：不得以奖励或其他方式强制或诱导用户将游戏分享至好友、群或其他渠道，违规将限制相关接口能力直至下架[9]｜对《魔砖》的影响：复活与任务奖励不得绑定分享，P2 好友排行榜与分享只能是无利益诱导的主动分享。
- [不可用] **分享换取奖励（微信）**｜规范要点：禁止强制分享、暗示分享、利益诱导分享至朋友圈，禁止无深度互动诱导分享和以概率事件或不确定获利结果诱导分享；"利益"含现金、实物与虚拟奖品，利诱分享次数过多将触发频率限制[10]｜对《魔砖》的影响：双端上架时分享活动须满足被分享者深度互动要求，概率性分享收益同样不被允许。
- [合规] **订阅消息使用边界**｜规范要点：不得滥用订阅消息骚扰用户或进行广告营销[9]｜对《魔砖》的影响：MVP 不接入订阅消息即满足；若用于每日挑战提醒，须用户主动订阅且不得营销骚扰。
- [不可用] **诱导关注领奖**｜规范要点：不得强制或诱导关注抖音账号，诱导关注后无需更多深度操作即可获得现金、实物或虚拟奖品（金币、优惠券、积分等）属违规[9]｜对《魔砖》的影响：关注账号领奖励的召回手法不可用。
- [需改造] **"触发即奖励"的工程反例**｜规范要点：开源 Cocos 球球排序失败页在调用分享接口后立即发放 5 倍金币、每日分享次数在点击时即扣减，属于"触发即奖励"而非"成功分享后奖励"[89]｜对《魔砖》的影响：如后续实现分享，奖励须以分享成功回调为准，不得在调用接口时即发放。

### 随机抽取与涉赌边界

- [不可用] **以随机抽取诱导投入货币**｜规范要点：不得以随机抽取等偶然方式诱导用户投入法定货币或网络游戏虚拟货币获取产品和服务，抖音行为规范与微信小游戏特别规范均有此禁止[9][10]｜对《魔砖》的影响：局内随机玩法不得与任何充值或虚拟货币投入绑定。
- [需预审] **局内老虎机形态与免费随机道具**｜规范要点：微信小游戏特别规范明确列举老虎机等涉赌玩法或素材[10]，抖音禁止提供或宣扬赌博功能[9]｜对《魔砖》的影响：公开规范未对"免费获得、不可充值、不可提现的局内老虎机或随机道具"给出逐项合规豁免清单，也未说明随机期望值、每日次数与"有得有失"判定的安全阈值；本次亦未取得可核的因局内随机玩法被处罚、驳回或下架的官方案例全文。局内老虎机列为待平台预审事项，以平台书面答复为准决定改造或移除，不得表述为已获许可。
- [合规] **佣金、道具转移与币商信息**｜规范要点：不得收取或以虚拟货币等方式变相收取与游戏输赢相关的佣金；微信另禁止用户间可直接或间接定向转移道具、禁止出现币商信息[9][10]｜对《魔砖》的影响：MVP 不含交易与提现即满足，不得加入道具转移或抽头设计。
- [需改造] **抽奖概率与奖品金额公示**｜规范要点：出现抽奖环节时须在抽奖界面公示奖品抽取概率、明确奖品具体金额，奖励环节不可引导至线下[9]｜对《魔砖》的影响：若保留任何随机奖励，须在对应界面公示概率与奖品价值。
- [合规] **现金与实物奖励运营**｜规范要点：请勿设计现金奖励相关运营活动；实物奖品建议控制在 200 元以内、话费等奖励建议 50 元以内，违规将下架乃至永久封禁[9]｜对《魔砖》的影响：MVP 不设现金与实物奖励即满足；一旦加入运营活动须遵守金额上限。

### 广告呈现与健康忠告

- [需改造] **健康游戏忠告登载与广告呈现**｜规范要点：游戏开始前必须在画面显著位置全文登载《健康游戏忠告》；广告不可遮挡"开始／继续游戏"等功能按钮，不得以用户点击"开始／继续游戏"或"狂点宝箱"时却打开广告等方式欺骗、误导点击，按钮或广告位置漂移导致误点同属违规[10]｜对《魔砖》的影响：微信端启动界面须预留忠告全文位置，广告出现时机与位置不得覆盖主操作按钮。
- [需改造] **激励视频广告官方接入前提**｜规范要点：tt.createRewardedVideoAd 返回全局单例，广告覆盖 Canvas 且观看时暂停 JS，onClose 的 res.isEnded 用于判断是否完整观看，广告存在拉取失败情形，展示按钮前应判断拉取状态[90]｜对《魔砖》的影响：复活奖励须以 isEnded 判定发放，拉取失败时隐藏广告入口。

## 平台红线核对：未成年人保护、隐私与内容安全

| 义务项 | 规范要求 | 对《魔砖》的影响 | 状态 |
|---|---|---|---|
| 防沉迷与实名验证 | 现行国家新闻出版署通知要求网络游戏仅在周五、周六、周日和法定节假日20—21时向未成年人提供服务，并接入防沉迷实名验证、禁止游客模式[91]；《未成年人网络保护条例》要求验证未成年人真实身份并禁止账号租售[47]。2026年征求意见稿的未成年人模式、算法与备案条款截至取证日未见施行，不作为现行义务[92]。 | 需按现行要求接入实名与时段限制；抖音、微信侧实名责任分配及接口实现仍待平台确认，不能假定由平台SDK全权承担。 | 需配置 |
| 未成年人模式与适龄提示 | 《未成年人网络保护条例》要求设置未成年人模式并提供监护人时间、权限、消费管理，游戏须在下载、注册、登录界面显著提示适龄分段[47]。《移动互联网未成年人模式建设指南》是指导性文件，要求终端、应用、分发平台联动；1小时/2小时、30分钟提醒、22时至次日6时限制由终端侧执行，不是小游戏自身统一法定数值[93]。抖音要求开发者在后台提交适龄分段与说明，休闲游戏满足6项条件才优先参考8+[94]。 | 申报适龄分段，并使功能、内容随未成年人模式切换受限；不得把指南中的终端时长直接写成《魔砖》的法定单局上限。 | 需配置 |
| 隐私与数据最小化 | 微信将昵称、头像、手机号、朋友关系列为个人信息；处理前须展示隐私政策并完成授权交互与结果上报，拒绝时建议避免阻断游戏[46]。抖音要求明确授权后合理处理个人数据，禁止未授权获取昵称、头像或设备权限[9]。《未成年人网络保护条例》禁止强制同意非必要个人信息处理[47]。接入广告或统计 SDK 后，还需核对设备标识、行为事件、第三方共享与 SDK 清单，不能因“不登录”就视为未处理个人信息。 | 仅保存不关联身份的本地最高分，可能落在微信“未处理任何用户个人信息”承诺路径，但仍须完成自查申报；一旦增加登录、云同步、好友、分享战绩或广告/统计 SDK，就须配置隐私政策、授权与披露，完成数据流和第三方共享核对，且保留基本功能可用。 | 需配置 |
| 内容安全与其他义务 | 微信小游戏特别规范要求游戏开始前展示著作权人、出版服务单位、批准文号、出版物号信息，并要求适龄提示和防沉迷[10]；内容安全规则要求管控游戏内容与UGC，调用检测接口校验文本/图片，UGC平台不得缺少违法信息过滤机制[10]。现金红包提现不得附加分享、看广告、限额或限期等条件[10]。2010年意见明确建赌场、代理、利润分成及资金兑换虚拟物品投注等情形[95]；2005年解释本次仅取得非官方转载，免费局内随机玩法是否不构成赌博仍待官方文本复核[96]。 | 若上微信，需补版权信息页与内容安全机制；现金红包玩法不应设置附加条件。局内随机不能以“免费”推定合规，涉赌边界和平台适用范围须复核后再定。 | 待确认 |

## 《魔砖》MVP 修订清单与验收

修订按 P0/P1/P2 排序。P0 的玩法与存档可在本地实现，但实名、防沉迷、未成年人模式与适龄提示属于平台责任边界，须在架构冻结前获得平台书面确认；未确认前不得按“纯本地、无登录即可上线”承诺。

| 修订项 | 优先级 | 动作与验收标准 | 依据与边界 |
|---|---|---|---|
| - [ ] P0 平台责任边界确认 | P0 | 在架构冻结前取得抖音/微信关于实名、防沉迷、未成年人模式、适龄提示与本地存储的书面口径；未确认前不得按“纯本地无登录”承诺上线。验收：留存后台/工单回复与版本日期，明确平台 SDK、开发者和终端各自责任 | 现行防沉迷与实名要求、平台特别规范和未成年人模式指南均已确认存在，但抖音/微信侧实名接口与责任分配尚未完全取得[91][10][93] |
| - [ ] P0 短局化、难度匹配与挡板输入映射 | P0 | 单局压到分钟级并支持一键开始下一局；难度按玩家实际上手表现分档递进，避免持续过易或过难；挡板速度与触摸/摇杆位移成比例，抬手或松开才停止移动。验收：单局计时与一键重开的界面状态可观察；慢速推摇杆时挡板以低于最大速度移动 | 实证：60 名 Candy Crush Saga 玩家的被试内实验中，与自身水平匹配的关卡心流最高、过易关卡最无聊[6]；手游解谜玩家级数据加结构模型显示按可观察特征个性化难度可提升预期收入 71%，口径是收入而非留存，且其摩擦机制含耗尽体力须等待或付费恢复，MVP 不引入体力门[42]。工程：官方商店页把单局描述为约一分钟、下一局一次点击开始[21]；打砖块开源实现的挡板被指对触摸与摇杆位移不敏感、固定速度移动，贡献者加入低于最大速度的慢速移动后称「更容易且响应好得多」，死区则让输入「更不灵敏」[97] |
| - [ ] P0 固定关卡池与本地最高分 | P0 | 先完成固定关卡池、章节进度和本地最高分；最高分与当前局存档分成两个键，仅在新分数高于旧纪录时写最高分，当局结束删除当前局、重开先清档。验收：固定关卡池可顺序解锁；最高分与当前局两个存档键分离且可读；读写异常被捕获并降级；断网可连续游玩 | 工程：2048 开源实现把最高分与当前局存档分开，新分数高于旧纪录才写最高分、结束时删除当前局、重开先清空当前局[11][37]；Cocos 3.8 官方说明 sys.localStorage 按 Web Storage API 实现、复杂对象经 JSON 序列化，并明确本地加密只能延缓破解、确保存档不被破解需使用服务器存取[98]；同栈参考 cocos-ball-sort（Cocos 3.8.2 TypeScript）以 sys.localStorage 存 JSON 并捕获读写异常，从单一 user 键恢复等级、金币、皮肤与日常任务[99][100][101]。边界：开源审计中无尽模式有 README/注释与源码的静态对应，但同一审计发现 3 例宣称与实现不一致；所审计仓库均无公开可复现的真实留存数据，纪录层只获得工程可实现性证据，留存效果须由本项目埋点与 A/B 验证 |
| - [ ] P0 局内老虎机处置 | P0 | MVP 默认把局内随机抽取改为确定奖励或整体移除；若坚持保留任何抽奖环节，先取得平台预审通过，并在抽奖界面公示抽取概率与奖品金额、不引导至线下。验收：主玩法流程无随机抽取入口（或已留存平台预审记录）；不存在投入法定货币或虚拟货币换取随机奖励的路径 | 合规：抖音小游戏行为规范禁止提供或宣扬赌博功能，禁止以随机抽取等偶然方式诱导用户投入法定货币或网络游戏虚拟货币获取产品和服务；抽奖需在抽奖界面公示概率与奖品金额且奖励环节不可引导至线下[9]。实证：可变比率奖励的证据只覆盖单局内的唤醒与打开冲动，没有证据把随机安排与次日留存、七日留存直接连因[53][54]。参考：Metacritic 收录的 BB3 Unlimited 商店描述未包含每日老虎机，不能据此确认该打砖块近亲存在此机制，局内老虎机没有近亲先例可依[55]。边界：免费、不可充值、不可提现的局内随机玩法无逐项合规豁免清单，列为待平台预审事项，不作合法/违法二值结论 |
| - [ ] P1 程序化无尽模式 | P1 | 仅在固定关卡池验证重复挑战意愿后启用；无尽层使用本地生成关卡，难度按生存时间、连击和清砖效率分阶段提升。验收：生成器可复现；断网可玩；长时间运行无节点泄漏；最高分独立保存 | 工程样本显示无尽生成可实现，但开源仓库无真实留存数据，且程序化内容本身不保证重复游戏[13][44] |
| - [ ] P1 每日挑战与每日任务 | P1 | 每日挑战用日期种子本地生成同题，换日边界固定并在界面明示；连续签到若做，必须提供断签修复途径。验收：同一设备同一天多次进入拿到同一题；每日关卡生成不调用 Math.random；换日时刻（如本地 08:00）在界面可见；签到断裂后可修复 | 工程：开源每日游戏以本地 08:00 为换日边界、用日期哈希加 Mulberry32 生成每日关卡，并要求每日内容不得调用 Math.random[12][33][23]；另一仓库注释宣称「给定日期每位玩家得到同一题」，实际用设备本地日期、无固定时区或 UTC 换算，跨时区玩家在同一绝对时间可能拿到不同题目[50][51]。实证：七项研究表明被日志凸显的完整连续签到提升后续参与，且独立于实际历史行为；断签归因于自身时效应放大、可修复时削弱，连续签到是双刃剑[48]。产品：抓大鹅以每日挑战加次数限制与每日限定作回访钩子，有玩家称「总会惦记着第二天再来」[5][1]。边界：开源审计发现 3 例宣称/注释与实现不一致，每日实现须对照源码验收；未找到同时具备日期种子、固定时区、服务端时间与签名成绩的完整开源实现，全球同题与防刷榜须把服务端时间、时区、种子发布与成绩校验列为额外工程，MVP 不宣称全球同题 |
| - [ ] P1 激励视频复活 | P1 | 复活改为每局一次的可选激励视频广告，重开始终免费，不把广告接进关卡解锁。验收：不看广告可完整通关；激励按钮仅在广告拉取成功后可点；插屏广告与激励视频广告间隔不少于 60 秒、启动后 30 秒内无插屏 | 合规：抖音禁止把观看激励视频广告作为关卡解锁前置条件、禁止不看广告无法正常体验游戏、禁止同一奖励累计观看多个广告；启动后前 30 秒不能展示插屏，两次插屏之间及插屏与激励视频广告之间需间隔 60 秒[9]。产品：Tap Tower Game 在失误后提供每局一次、观看激励广告获得额外机会并保留当前塔的选择，重新开始始终免费[24]。工程：抖音激励视频广告为全局单例、覆盖 Canvas 并暂停 JS，onClose 的 res.isEnded 判断是否完整观看，存在拉取失败情形，展示按钮前应判断拉取状态[90] |
| - [ ] P2 成就、统计与纪录幽灵 | P2 | 以本地统计、分级成就与最近十局趋势线承接长期目标，不做跨设备同步。验收：每局记录高度、分数与结束原因等统计项并在本机可查；成就按本地条件分级解锁；趋势线在结算界面可见 | 产品：Foxora 记录每次攀登的高度、分数、金币、水果、踩踏、弹簧与结束原因，提供最近十局趋势、坚持度热力图与 46 项分级成就[21]。实证反证：两门在线本科物理课的随机实验（N=102、N=88）中，徽章、排行榜及其组合对测验成绩与动机均无显著影响，徽章页面被查看均值超过 40 次仍未改变成绩，注意力被抓取不等于行为改变[16]。边界：该实证来自课程场景而非游戏场景，成就层按低成本设计假设采纳，不作为留存手段的证据 |
| - [ ] P2 好友排行榜与分享 | P2 | MVP 不做好友排行榜与分享奖励，社交比较留到后端与隐私授权之后。验收：MVP 包内无排行榜界面、无分享得奖励入口；后续接入时成绩上传与登录凭证校验走服务端 | 工程：微信好友排行榜经 setUserCloudStorage 上传分数、在开放数据域获取同玩好友分数并自绘，订阅后被超越可经服务通知提醒[36]；抖音 tt.login 返回有效期 3 分钟的临时 code、openid/session_key 需服务端校验换取，微信 wx.login 的 code 须传开发者服务器调用 code2Session 且 appSecret 不能放在前端，账号登录与可信跨设备存档不是纯本地存储功能[102][14]。实证反证：Quantum Moves 自然实验中三种排行榜实现的留存与表现均无显著差异，作者据此质疑排行榜作为通用表现增强器[17]。合规：抖音禁止以奖励或其他方式强制或诱导用户分享，违规可限制接口能力至下架[9] |
| - [ ] P2 内容更新节奏 | P2 | 以月度限定主题或月度版本维持内容供给，排期落到日历。验收：有月度主题排期表与实际上线记录；更新效果以埋点数据复盘 | 产品：抓大鹅按月推出限定主题并配套品牌限定活动、公益项目与联名活动[1]；向僵尸开炮 2026 年 3—6 月至少四次重要版本更新（v1.64、v1.10、v1.56.1、1.0(10)）[29][103]。边界：内容更新节奏没有可复现的公开实证，更新频率与关卡池深度对时长、疲劳与回归意愿的因果关系均无数据，按设计假设与待验证项处理，验收不写留存类指标 |
| - [x] 明确不做与规避项（已确认） | — | 不做高密度广告复活，不做强制或诱导分享，不直接复用许可不明代码。验收：局内激励视频广告出现次数在配置中可设定上限；无分享换奖励入口；所有复用代码登记许可证，license 字段为 null 的仓库不纳入 | 反证：抓大鹅玩家一手反馈自述复活改看广告后「玩一关就得看七八次广告」、「都很久没打开过这个游戏了」、「因为广告太多」[1]；分享裂变造成可观察的社交负担与事故，有人误发工作群、有考研公众号回复「别玩了，赶紧学习」，重复分享同一人或分享时取消会被提示「拜托分享给更多群」而拒绝发放道具[5]。授权：候选仓库许可不一（2048 为 MIT、Hextris 为 GPLv3、dsh-minigames 为 BSD-3-Clause、Forge 为 MIT 等），Daily Games 与 cocos-ball-sort 的 GitHub license 字段为 null，不能按 GitHub 公开可见推定可自由复用[104][105][106][107][108][109][110] |

## 参考文献

1. [抓大鹅 App - App Store（官方介绍与用户评价）](https://apps.apple.com/cn/app/id6475341440)
2. [疯狂的小游戏：2周开发，成本10万，月入4亿叫板《原神》（Tech星球）](https://k.sina.cn/article_2177386743_81c848f700101b6pe.html?from=news)
3. [「必接」侧边栏复访能力 - 抖音开放平台](https://developer.open-douyin.com/docs/resource/zh-CN/mini-game/operation1/-retention/sidebar)
4. [Block Breaker Deluxe — Wikipedia](https://en.wikipedia.org/wiki/Block_Breaker_Deluxe)
5. [前年拒绝《羊了个羊》的人，栽到这只鹅身上（新周刊，新浪财经科技频道转载）](https://finance.sina.cn/tech/2024-05-23/detail-inawemws8023253.d.html?vt=4)
6. [The relationship between the skill-challenge balance, game expertise, flow and the urge to keep playing complex mobile games (Journal of Behavioral Addictions)](https://doi.org/10.1556/2006.2020.00070)
7. [The Candy Crush Sweet Tooth: How “Near-misses” in Candy Crush Increase Frustration, and the Urge to Continue Gameplay (Journal of Gambling Studies)](https://doi.org/10.1007/s10899-016-9633-7)
8. [The Use of Player-centered Positive Reinforcement to Schedule In-game Rewards Increases Enjoyment and Performance in a Serious Game (International Journal of Serious Games)](https://doi.org/10.17083/ijsg.v1i4.47)
9. [小游戏行为规范_抖音开放平台](https://developer.open-douyin.com/docs/resource/zh-CN/mini-game/operation1/norms/game-rule)
10. [微信小程序平台运营规范（含小游戏特别规范）](https://developers.weixin.qq.com/minigame/product/)
11. [gabrielecirulli/2048 — game_manager.js @478b6ec](https://github.com/gabrielecirulli/2048/blob/478b6ec346e3787f589e4af751378d06ded4cbbc/js/game_manager.js#L17-L89)
12. [Daily Games — dailyKey.ts @40ce615](https://github.com/angelabenavente/daily-games/blob/40ce615b2884e130a90e8ebf78a4077c362ebd9e/src/core/lib/dailyKey.ts#L3-L29)
13. [Hextris — wavegen.js @3f4847d](https://github.com/Hextris/hextris/blob/3f4847dc8fd7dab3d1c87e6324b9159d92fbd396/js/wavegen.js#L1-L80)
14. [微信开放文档 — 小程序登录凭证校验](https://developers.weixin.qq.com/miniprogram/dev/server/API/user-login/api_code2session.html)
15. [Having to versus Wanting to Play: Background and Consequences of Harmonious versus Obsessive Engagement in Video Games (CyberPsychology & Behavior)](https://doi.org/10.1089/cpb.2009.0083)
16. [Comparing the effectiveness of badges and leaderboards on academic performance and motivation of students in fully versus partially gamified online physics classes (Education and Information Technologies)](https://doi.org/10.1007/s10639-022-10983-z)
17. [Leaderboard Effects on Player Performance in a Citizen Science Game (arXiv / Proceedings of ACSW 2017)](https://arxiv.org/abs/1707.03704)
18. [No effect of short term exposure to gambling like reward systems on post game risk taking (Scientific Reports)](https://doi.org/10.1038/s41598-022-21222-3)
19. [《羊了个羊》《砖了个砖》们，一年揽入200亿（中新经纬）](https://tojoyun.com/news/zixun/6743e33f0529be44f37dbc10)
20. [向僵尸开炮下载_向僵尸开炮安卓版下载 - 五祥安卓网](https://www.hnwuxiang.com/hnsy04/192340.html)
21. [Foxora: Endless Jump Climb — App Store](https://apps.apple.com/us/app/foxora-endless-jump-climb/id6794814509)
22. [极限打撤：弹珠打砖块 — TapTap 评价](https://www.taptap.cn/app/838251/review)
23. [Daily Games — README.md @40ce615](https://github.com/angelabenavente/daily-games/blob/40ce615b2884e130a90e8ebf78a4077c362ebd9e/README.md#L3-L31)
24. [Tap Tower Game — App Store](https://apps.apple.com/us/app/tap-tower-game/id6761689738)
25. [Block Breaker Deluxe Review (Java, by John Thomson) — Pocket Gamer](https://www.pocketgamer.com/block-breaker-deluxe/review/)
26. [Block Breaker Deluxe Review (N-Gage, by Stuart Dredge) — Pocket Gamer](https://www.pocketgamer.com/block-breaker-deluxe/review-3243/)
27. [Arkanoid — README.md @e9b1317](https://github.com/bocaletto-luca/Arkanoid/blob/e9b13178ad59cff7866fe4e6cd14f260af6d6310/README.md#L17-L22)
28. [物理弹球 — TapTap 评价](https://www.taptap.cn/app/73380/review)
29. [向僵尸开炮 - 百度百科（词条收录玩法、模式、版本更新与荣誉记录）](https://baike.baidu.com/item/%E5%90%91%E5%83%B5%E5%B0%B8%E5%BC%80%E7%82%AE/68240253)
30. [PinOut! — App Store（含版本历史与评价）](https://apps.apple.com/us/app/pinout/id1108417718)
31. [PinOut! review — r/iosgaming](https://www.reddit.com/r/iosgaming/comments/5zb7a2/pinout_review/)
32. [Williams™ Pinball — App Store（含评价）](https://apps.apple.com/us/app/williams-pinball/id1406370101)
33. [Daily Games — seededRandom.ts @40ce615](https://github.com/angelabenavente/daily-games/blob/40ce615b2884e130a90e8ebf78a4077c362ebd9e/src/core/lib/seededRandom.ts#L9-L55)
34. [Deckbuilder: Startup Roguelike introduction](https://x.com/FablessBridge/status/2127130689636303083)
35. [极限打撤：弹珠打砖块 — TapTap 官方页](https://www.taptap.cn/app/838251)
36. [排行榜 - 微信小游戏官方文档](https://developers.weixin.qq.com/minigame/dev/guide/open-ability/ranklist.html)
37. [gabrielecirulli/2048 — local_storage_manager.js @478b6ec](https://github.com/gabrielecirulli/2048/blob/478b6ec346e3787f589e4af751378d06ded4cbbc/js/local_storage_manager.js#L21-L63)
38. [9月小游戏百强榜：微信畅销榜零新游，抖音热玩榜10款新品（游戏客栈月度榜单，网易号「游娱fan」转载；数据来源：引力引擎/Insightrackr）](https://m.163.com/dy/article/L980NOS305466ZM9.html)
39. [2026年4月小游戏百强榜（游戏客栈月度榜单，经雪球用户转载；数据来源：引力引擎/Insightrackr）](https://xueqiu.com/8980528183/389273779)
40. [NYT Games: Wordle & Crossword — App Store](https://apps.apple.com/us/app/nyt-games-wordle-crossword/id307569751)
41. [Being enjoyably challenged is the key to an enjoyable gaming experience: an experimental approach in a first-person shooter game (Socioaffective Neuroscience & Psychology)](https://doi.org/10.1080/20009011.2018.1474668)
42. [Personalized content, engagement, and monetization in a mobile puzzle game (International Journal of Industrial Organization)](https://doi.org/10.1016/j.ijindorg.2024.103128)
43. [解压弹球打砖块小游戏 Many Bricks Breaker 108关通关实录 — B站](https://www.bilibili.com/video/BV1gL4y1H7cu)
44. [Understanding procedural content generation: a design-centric analysis of the role of PCG in games (CHI 2014)](https://doi.org/10.1145/2556288.2557341)
45. [Busy doing nothing? What do players do in idle games? (International Journal of Human-Computer Studies)](https://doi.org/10.1016/j.ijhcs.2018.09.006)
46. [小游戏隐私合规开发指南](https://developers.weixin.qq.com/minigame/introduction/guide/privacy.html)
47. [未成年人网络保护条例（国务院令第766号）_中国政府网](https://www.gov.cn/zhengce/content/202310/content_6911288.htm)
48. [On or Off Track: How (Broken) Streaks Affect Consumer Decisions (Journal of Consumer Research)](https://doi.org/10.1093/jcr/ucac029)
49. [Driving Mobile App User Engagement Through Gamification (Journal of Marketing Research)](https://doi.org/10.1177/00222437241275927)
50. [GravitySwitch — levelLoader.ts @c8f3915](https://github.com/ayushchauhan925/GravitySwitch/blob/c8f3915dac4bfad19889917d20dbb01ea2ec4670/src/game/levels/levelLoader.ts#L23-L54)
51. [GravitySwitch — random.ts @c8f3915](https://github.com/ayushchauhan925/GravitySwitch/blob/c8f3915dac4bfad19889917d20dbb01ea2ec4670/src/utils/random.ts#L23-L31)
52. [GravitySwitch — playerStore.ts @c8f3915](https://github.com/ayushchauhan925/GravitySwitch/blob/c8f3915dac4bfad19889917d20dbb01ea2ec4670/src/state/playerStore.ts#L105-L167)
53. [Ask HN: How are you using Intermittent Reward? (or why you ought to try it) — Hacker News 讨论](https://news.ycombinator.com/item?id=39771488)
54. [Rare Loot Box Rewards Trigger Larger Arousal and Reward Responses, and Greater Urge to Open More Loot Boxes (Journal of Gambling Studies)](https://doi.org/10.1007/s10899-019-09913-5)
55. [Block Breaker 3 Unlimited details — Metacritic](https://www.metacritic.com/game/block-breaker-3-unlimited/details/)
56. [Online social games: The effect of social comparison elements on continuance behaviour (Information & Management)](https://doi.org/10.1016/j.im.2021.103452)
57. [Video game play is positively correlated with well-being (Royal Society Open Science)](https://doi.org/10.1098/rsos.202049)
58. [流水、DAU、内容场景带流水和作者数增长！抖音小游戏最新数据藏着哪些机会？（DataEye）](https://new.qq.com/rain/a/20251222A06JBR00)
59. [Bricks Ball Crusher — App Store](https://apps.apple.com/us/app/bricks-ball-crusher/id1473232934)
60. [2024年小游戏数据观察报告-DataEye研究院](https://m.sohu.com/a/889425063_121838586/)
61. [微信算是碰上硬茬了（虎嗅商业消费组，2024-04-29）](https://m.163.com/dy/article/J0U2O33K051188EA.html?spss=dy_author)
62. [Gaming App Benchmarks Q3 2026: CPI, Retention & Spend](https://www.appsflyer.com/?p=549948)
63. [抓大鹅 · 热点追踪 · 游戏研究所pro（AI 聚合快照页，数值随时间漂移）](https://ai.xianjianwendao.com/kb/tracking/games/850ab329bf00a915)
64. [小游戏畅玩榜 — 微信小游戏官方榜单](https://xiaoyouxi.qq.com/rankdetail/4.html)
65. [小游戏里广告泛滥暗藏各种陷阱（法治日报）](https://china.zjol.com.cn/gnxw/202305/t20230519_25757010.shtml?mode=m2pc)
66. [Perceived Addictiveness of Smartphone Games: A Content Analysis of Game Reviews by Players (International Journal of Mental Health and Addiction)](https://doi.org/10.1007/s11469-018-9897-5)
67. [The Effect of Losses Disguised as Wins and Near Misses in Electronic Gaming Machines: A Systematic Review (Journal of Gambling Studies)](https://doi.org/10.1007/s10899-017-9688-0)
68. [Gambling Near-Misses Enhance Motivation to Gamble and Recruit Win-Related Brain Circuitry (Neuron)](https://doi.org/10.1016/j.neuron.2008.12.031)
69. [Player Enjoyment in Video Games: A Systematic Review and Meta-analysis of the Effects of Game Design Choices](https://hal.science/hal-04110722)
70. [Performance-based dynamic difficulty adjustment and player experience in a 2D video game: a controlled experiment (PsyArXiv 预印本，2021 年被作者撤回，仅摘要可核)](https://doi.org/10.31234/osf.io/x9cwt)
71. [User Experience With Dynamic Difficulty Adjustment Methods for an Affective Exergame: Comparative Laboratory-Based Study (JMIR Serious Games)](https://doi.org/10.2196/25771)
72. [A Motivational Model of Video Game Engagement (Review of General Psychology)](https://doi.org/10.1037/a0019440)
73. [Need Satisfaction Supportive Game Features as Motivational Determinants: An Experimental Study of a Self-Determination Theory Guided Exergame (Media Psychology)](https://doi.org/10.1080/15213269.2012.673850)
74. [Need frustration in online video games (Behaviour and Information Technology)](https://doi.org/10.1080/0144929X.2021.1928753)
75. [At Least Nine Ways to Play: Approaching Gamer Mentalities (Games and Culture)](https://doi.org/10.1177/1555412010391089)
76. [Adolescents and loot boxes: links with problem gambling and motivations for purchase (Royal Society Open Science)](https://doi.org/10.1098/rsos.190049)
77. [Exploring the relationships between psychological variables and loot box engagement, part 1: pre-registered hypotheses (Royal Society Open Science)](https://doi.org/10.1098/rsos.231045)
78. [A dualistic approach to harmonious and obsessive passion: The impact of game mechanics on mobile gaming engagement (Electronic Commerce Research)](https://doi.org/10.1007/s10660-024-09886-7)
79. [Gamification is not Working: Why? (Games and Culture)](https://doi.org/10.1177/15554120241228125)
80. [The role of rewards in motivation—Beyond dichotomies (Learning and Instruction)](https://doi.org/10.1016/j.learninstruc.2024.102056)
81. [Intangible rewards versus tangible rewards in gamified online learning (British Journal of Educational Technology)](https://doi.org/10.1111/bjet.13361)
82. [Vjeux on AI turning a pixel puzzle into a casino-like game](https://x.com/Vjeux/status/2126048346829959660)
83. [Social Comparisons and Need Fulfillment: Interpreting Video Game Enjoyment in the Context of Leaderboards (Communication Research Reports)](https://doi.org/10.1080/08824096.2018.1525352)
84. [Exploring the Impact of Player Traits on the Leaderboard Experience in a Digital Maths Game (International Journal of Serious Games)](https://doi.org/10.17083/ijsg.v11i4.794)
85. [Female Gamers' Experience of Online Harassment and Social Support in Online Gaming: A Qualitative Study (International Journal of Mental Health and Addiction)](https://doi.org/10.1007/s11469-018-9962-0)
86. [ANNOUNCEMENT: Changes to adverts — r/BricksBreakerRPG（开发者本人）](https://www.reddit.com/r/BricksBreakerRPG/comments/1mh840u/announcement_changes_to_adverts/)
87. [New Intrusive Ads? — r/BricksBreakerRPG](https://www.reddit.com/r/BricksBreakerRPG/comments/1srlmn6/new_intrusive_ads/)
88. [37手游 - 315黑猫投诉商家页（新浪旗下消费者服务平台，投诉为用户自发提交、未经司法或监管裁定）](http://hainan.tousu.sina.cn/company/view/?couid=5105260413)
89. [cocos-ball-sort — page-fail.ts @e912e2c](https://github.com/Local-Travel/cocos-ball-sort/blob/e912e2c252b4f8a6dea67085a0b6266c10958f05/assets/scripts/game/page/page-fail.ts#L58-L97)
90. [抖音小游戏开放平台 — 激励视频广告](https://developer.open-douyin.com/docs/resource/zh-CN/mini-game/develop/guide/open-ability/ad/incentive-ads)
91. [关于进一步严格管理 切实防止未成年人沉迷网络游戏的通知（国新出发〔2021〕14号）](https://www.nppa.gov.cn//xxfb/tzgs/202108/t20210830_666285.html)
92. [国家互联网信息办公室关于《国务院关于保障未成年人健康安全使用网络的规定（征求意见稿）》公开征求意见的通知](https://www.cac.gov.cn/2026-09/18/c_1791482017777471.htm)
93. [移动互联网未成年人模式建设指南（来源：国家网信办网站）_中国政府网](https://www.gov.cn/lianbo/bumen/202411/content_6987450.htm)
94. [小游戏适龄提示分段表_抖音开放平台](https://developer.open-douyin.com/docs/resource/zh-CN/mini-game/operation1/norms/right-age)
95. [最高人民法院、最高人民检察院、公安部关于办理网络赌博犯罪案件适用法律若干问题的意见（公通字〔2010〕40号）](https://gat.guizhou.gov.cn/zwgk/jcxxgk/lzyj/zcwj/hyzcfg/201711/t20171111_76607003.html)
96. [最高人民法院、最高人民检察院关于办理赌博刑事案件具体应用法律若干问题的解释（法释〔2005〕3号）](https://www.waizi.org.cn/doc/24480.html)
97. [Axis-sensitive/Touch-sensitive Input Support · Discussion #9 · taublast/DrawnUi.Breakout](https://github.com/taublast/DrawnUi.Breakout/discussions/9)
98. [Cocos Creator 3.8 — 存储和读取用户数据](https://docs.cocos.com/creator/3.8/manual/zh/advanced-topics/data-storage.html)
99. [cocos-ball-sort — package.json @e912e2c](https://github.com/Local-Travel/cocos-ball-sort/blob/e912e2c252b4f8a6dea67085a0b6266c10958f05/package.json#L1-L8)
100. [cocos-ball-sort — util.ts @e912e2c](https://github.com/Local-Travel/cocos-ball-sort/blob/e912e2c252b4f8a6dea67085a0b6266c10958f05/assets/scripts/utils/util.ts#L121-L260)
101. [cocos-ball-sort — user.ts @e912e2c](https://github.com/Local-Travel/cocos-ball-sort/blob/e912e2c252b4f8a6dea67085a0b6266c10958f05/assets/scripts/data/user.ts#L41-L238)
102. [抖音小游戏开放平台 — tt.login](https://developer.open-douyin.com/docs/resource/zh-CN/mini-game/develop/api/javascript-api/open-capacity/log-in/tt-login)
103. [向僵尸开炮手游下载最新版-向僵尸开炮官服安卓版v1.10 - 创速软件站](https://m.cbrcw.com/azgame/5112.html)
104. [Hextris — LICENSE.md @3f4847d](https://github.com/Hextris/hextris/blob/3f4847dc8fd7dab3d1c87e6324b9159d92fbd396/LICENSE.md#L1-L22)
105. [GravitySwitch — LICENSE @c8f3915](https://github.com/ayushchauhan925/GravitySwitch/blob/c8f3915dac4bfad19889917d20dbb01ea2ec4670/LICENSE#L1-L21)
106. [GitHub REST metadata — lhh010/dsh-minigames (retrieved 2026-11-30)](https://api.github.com/repos/lhh010/dsh-minigames)
107. [GitHub REST metadata — gabrielecirulli/2048](https://api.github.com/repos/gabrielecirulli/2048)
108. [GitHub REST metadata — Daily Games](https://api.github.com/repos/angelabenavente/daily-games)
109. [GitHub REST metadata — cocos-ball-sort](https://api.github.com/repos/Local-Travel/cocos-ball-sort)
110. [GitHub REST metadata — Cocos MiniGame Forge](https://api.github.com/repos/twodog-tt/cocos-minigame-forge)
