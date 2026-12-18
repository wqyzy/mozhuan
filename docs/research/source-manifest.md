---
title: 项目资料与来源清单
status: active
owner: AI
created: 2026-11-29
updated: 2026-12-19
source: 项目前期资料盘点与官方来源核验
tags: [research, source, manifest, provenance]
---

# 项目资料与来源清单

> 本清单区分“原始外部来源”“外部归档副本”“项目内部 AI 衍生文档”。QD、WB、Trae 等标签表示素材或工具来源，不自动等于文档作者。
> 项目前期大量文档由跨会话 AI 助手综合、归纳、成文，属于项目内部知识，不构成独立第三方证据。

## 1. 证据等级

| 等级 | 含义 | 本项目示例 |
|---|---|---|
| A | 官方一手来源或可复现产物 | 官方活动页、官方配图、官方文档、构建/测试日志 |
| B | 外部报告、源码级审计、作者日志 | 前序深度研究报告、GitHub 源码审计 |
| C | 项目内部 AI 综合与经验归纳 | 设计基线、路线图、流量公式、候选玩法框架 |
| D | 媒体转述、项目方宣称、未核验推断 | 行业数据转述、软著新政解读、个人主体权限 |

## 2. 官方一手来源

| ID | 来源 | URL/原始路径 | 核验日期 | 归档/引用位置 | 证据等级 | 说明 |
|---|---|---|---|---|---|---|
| O001 | TRAE 官方活动页 | https://forum.trae.cn/t/topic/605402 | 2026-11-29 | docs/research/competition/2026-11-29-official-rules-verification.md | A | 页面 version 11；发布 2026-11-24，更新 2026-11-26 |
| O002 | 官方 9 方向配图 | https://trae-forum-cdn.trae.com.cn/prod/original/4X/8/0/c/80cc50a66c3c80d2726cb6efebefdc6c720335aa.jpeg | 2026-11-29 | docs/research/competition/2026-11-29-trae-official-9-directions.jpeg | A | SHA-256 5408edbeb218a1140a005e061c57ec87e1dddf228f3ea0f47da5808273b46c35 |
| O003 | 抖音小游戏开发文档 | https://developer.open-douyin.com/docs/resource/zh-CN/mini-game/develop/guide/bytedance-minigame | 2026-11-29 | docs/research/sources.md | A | 平台工程基线，具体版本需在开发时锁定 |
| O004 | Cocos Creator 3.8 抖音发布文档 | https://docs.cocos.com/creator/3.8/manual/zh/editor/publish/publish-bytedance-mini-game.html | 2026-11-29 | docs/research/sources.md | A | 主栈发布路径 |
| O005 | TRAE 官方回复：特别优质游戏陪跑上架 | https://forum.trae.cn/t/topic/605402/148 | 2026-11-29 | docs/research/competition/2026-11-29-official-rules-verification.md | A | 2026-11-27 官方运营回复；激励不要求必须上架 |
| O006 | 抖音小游戏行为规范 | https://developer.open-douyin.com/docs/resource/zh-CN/mini-game/operation1/norms/game-rule | 2026-11-30 | deep-research-reports/2026-11-30-addictive-minigame-design-7f3a/sub_reports/d6.evidence.json | A | 付费随机抽取禁令、抽奖概率/奖品金额公示、广告与分享边界 |
| O007 | 微信小程序平台运营规范（含小游戏特别规范） | https://developers.weixin.qq.com/minigame/product/ | 2026-11-30 | deep-research-reports/2026-11-30-addictive-minigame-design-7f3a/sub_reports/d6.evidence.json | A | 跨平台佐证；不替代抖音规则 |

## 3. 外部研究报告与归档副本

| ID | 原始路径 | 归档路径 | 归档日期 | SHA-256 | 证据等级 | 说明 |
|---|---|---|---|---|---|---|
| R001 | D:/egg04/deep-research-reports/2026-11-29-three-opensource-douyin-965c/report.md | docs/research/competitor/2026-11-29-three-opensource-projects-full-report.md | 2026-11-29 | b07d653289b18c4a2b185e7da3984e2f06a15590df0bf25e9bd345933f47e6a2 | B | 完整审计报告；归档副本已恢复为字节一致 |
| R002 | D:/egg04/deep-research-reports/2026-11-29-three-opensource-douyin-965c/citations.json | docs/research/competitor/2026-11-29-three-opensource-projects-citations.json | 2026-11-29 | aa6354026b96d74900c5ed064f7ec813f1f3906ab310f3732660151386353bee | B | 引用清单；字节一致 |
| R003 | D:/egg04/deep-research-reports/2026-11-29-three-opensource-douyin-965c/final_review.md | docs/research/competitor/2026-11-29-three-opensource-projects-review.md | 2026-11-29 | 41f3a2e8c165308c499917e6e205db957d6b8987cc9f92e2d43844b21b38545c | B | 终稿审查记录；归档副本已恢复为字节一致 |
| R004 | D:/cctest/Qoder_test/deep-research-reports/2026-11-28-trae-ai-minigame-259d/report.md | 未复制完整报告；衍生总结见 D002 | 2026-11-29 | 40e5b9a2c349356b1776476d7ea24745dc8eeba3d86c96b136519d7900f4170f | B | QD hungerG 素材来源；原始文件仍可访问 |

## 4. 项目内部 AI 衍生文档

> 以下文档由 AI 助手基于外部资料、官方来源和用户讨论综合整理。它们可以用于项目决策，但不能被当作独立第三方研究。

| ID | 文档 | 主要来源 | 证据等级 | 当前用途 |
|---|---|---|---|---|
| D001 | docs/research/2026-11-29-research-and-design-synthesis-by-trae.md | 项目内前期资料 | C | 前期决策汇总；需以官方核验和原始报告为准 |
| D002 | docs/research/2026-11-29-trae-ai-game-development-research-summary-QD-hungerG.md | R004、官方文档、社区案例 | B/C | AI 全流程方法与案例总结 |
| D003 | docs/research/2026-11-29-ai-game-dev-ecosystem-research-by-wb-hy4-flash.md | 官方活动页、GitHub、媒体报道 | B/C/D | 工具生态与合规线索；合规结论需复核 |
| D004 | docs/design/2026-11-29-traffic-and-virality-design-by-trae.md | 用户讨论、公开案例经验 | C | 项目传播设计基线 |
| D005 | docs/design/2026-11-29-traffic-and-human-motivation-analysis-QD-hungerG.md | 用户讨论、项目设计基线 | C | 人性动机与候选方向分析 |
| D006 | docs/design/2026-11-29-traffic-psychology-leverage-analysis-by-wb-hy4-flash.md | 公开心理学理论、媒体案例 | C/D | 心理杠杆参考；不得越红线 |
| D007 | docs/research/tech-stack/2026-11-29-ai-learning-stack-by-trae.md | 项目技术路线讨论 | C | AI 学习与工程方法 |
| D008 | docs/project/competition-brief.md | O001、O002 | A | 比赛事实基线 |
| D009 | docs/research/competition/2026-11-29-official-rules-verification.md | O001、O002、O005 | A | 官方规则核验记录 |
| D010 | docs/research/competitor/2026-11-29-three-opensource-projects-summary.md | R001–R003 | C | 三项目审计的决策用衍生总结 |
| D011 | docs/research/platform/2026-11-29-douyin-minigame-technical-gaps.md | R001–R003、O003 | C | 平台门槛与开源项目适配差距综合 |
| D012 | docs/research/competitor/2026-11-30-block-breaker-deluxe-reference-plan.md | 公开资料初步检索 | C | 原型参考游戏拆解计划与资料清单 |
| D013 | docs/research/competitor/2026-11-30-l6-block-breaker-deluxe-research.md | 后台子 Agent 公开资料调研 | C | Motorola L6 原型版本、机制、场景与版权边界 |
| D014 | docs/research/2026-11-30-cross-session-governance-research.md | 后台子 Agent 官方文档与 GitHub 实践调研 | C | 跨会话 AI 开发治理、备份、回滚与协作规则 |
| D015 | docs/research/2026-11-30-addictive-minigame-design-summary.md | 深度调研报告与证据包综合 | C | 抖音类小游戏留存机制与《魔砖》MVP 修订建议 |
| D016 | docs/research/2026-11-30-community-ideas-and-addiction-research.md | 三路调研子报告（A 海外、B 国内、C 机制）与项目既有调研 | C | 剧情玩法社区调研与上瘾机制综合；剧情决策的证据基线 |
| D017 | docs/design/stories/shadow-puppet-apprentice/versions/v0.2/ | D016、D015、v0.1 故事 | C | 《第 99 次开演》故事版本包（superseded） |
| D018 | docs/design/game-design/versions/v0.2/ | D016、D015、v0.1 设计 | C | 改戏三选一、影子观众、图鉴与 60–90 秒单局的游戏设计包（superseded） |
| D019 | docs/design/analysis/2026-11-30-story-gameplay-deep-design.md | D016、D015、v0.1 设计 | C | 五个候选剧情比较、决策、20 天范围与验证计划 |
| D020 | docs/research/2026-11-30-overseas-breakout-research.md | 公开商店页、开发者材料、App Store/Reddit 原声 | B/C | 海外子报告归档：54 条去重 URL、50 条证据、19 条社区来源 |
| D021 | docs/research/2026-11-30-china-douyin-research.md | 抖音官方文档/镜像、DataEye 转述、行业媒体、B站公开页 | B/C | 国内子报告归档：30 条证据、10 条用户原声 |
| D022 | docs/research/2026-11-30-mechanics-research.md | 学术论文、WHO/国务院/文化部、开发者一手页 | A/B/C | 机制子报告归档：34 条来源，22 条学术/一手 |
| D023 | docs/design/analysis/2026-11-30-furnace-fire-direction.md | 用户讨论与项目调研 | C | 《炉火不熄》方向定稿 |
| D024 | docs/design/2026-11-30-furnace-fire-worldbuilding.md | 用户讨论与项目创作 | C | 炉城世界观、人物、器物、订单与经济设定 |
| D025 | docs/design/2026-11-30-furnace-fire-text-assets-spec.md | D024 与方向定稿 | C | 文本资产 schema 与验收规格 |
| D026 | docs/design/2026-11-30-furnace-fire-text-assets-vol1.md | D024、D025 | C | 首批文本资产实物 |
| D027 | docs/design/stories/furnace-fire/versions/v0.1/ | D023、D024 | C | 当前故事版本包（draft） |
| D028 | docs/design/game-design/versions/v0.4/ | D023、D024、用户讨论 | C | 当前可执行设计基线（draft） |
| D029 | docs/design/mvp-hypotheses.md | D028 | C | 当前 MVP 假设清单 |
| D030 | docs/project/reviews/20261201-overall-project-review/final-report.md | 项目文档、Git、validator、官方页面 | C | 2026-12-01 整体审查 |
| D031 | docs/project/reviews/20261201-overall-project-review/implementation-plan.md | D030 与四问题对账 | C | 基线落地实施计划 |
| D032 | docs/validation/2026-12-01-furnace-fire-baseline-validation.md | Git、validator、Cocos 与构建实测 | A/C | 基线与环境验收记录 |
| D033 | docs/validation/2026-12-01-douyin-preview-validation.md | douyinide、IDE Console、截图与预览二维码 | A | 抖音编译与预览验收 |

## 5. 研究状态与冷存登记

| ID | current_path | status | storage_tier | freshness | citable | byte_exact | last_verified_at |
|---|---|---|---|---|---|---|---|
| D015 | docs/research/2026-11-30-addictive-minigame-design-summary.md | accepted | warm | volatile | true | false | 2026-11-30 |
| D016 | docs/research/2026-11-30-community-ideas-and-addiction-research.md | draft | warm | volatile | true | false | 2026-11-30 |
| R015 | deep-research-reports/2026-11-30-addictive-minigame-design-7f3a/report.html | accepted | warm | volatile | true | false | 2026-11-30 |
| R016 | deep-research-reports/2026-11-30-addictive-minigame-design-7f3a/stitched.md | accepted | warm | volatile | true | false | 2026-11-30 |

## 6. 作者归属修正

- 用户确认：除少量外部 Agent 工作外，项目大量内容由此前会话中的 AI 助手主写。
- 会话 `session-3dd7c382-555c-4ba5-ba45-3ed41bc79e5f` 记录了项目工作区初始化、调研资料汇总归档、规则补充和文档体系扩展。
- 历史文件名和 frontmatter 中的 QD/WB/Trae 标签保留用于追溯，不作为独立作者声明。
- 后续新增文档统一在 frontmatter 的 `source` 中写明真实来源类型，并在文首说明是否为 AI 综合、外部报告或官方事实整理。

## 7. 归档原则

- 只复制，不移动，不删除原始文件。
- 外部原始报告、引用和审查记录的归档副本保持字节一致；元数据只写在本清单。
- 项目内部衍生文档不强行保持字节一致，但必须保留来源、证据等级和修改日期。
- 总结不得强于完整报告；gap、partial 和待验证项必须保留。
- 多份同源 AI 衍生文档不能互相背书为“多方一致”。

## 8. 2026-11-30 剧情玩法调研新增外部来源

> 本节只登记本轮实际引用、可复核的关键来源；完整来源清单见三份子报告。社区原声为自选择样本，不作为整体玩家比例。

| ID | 来源 | URL | 类型 | 证据等级 | 用于 |
|---|---|---|---|---|---|
| S001 | 抖音开放平台·侧边栏复访能力技术指南 | https://developer.open-douyin.com/docs/resource/zh-CN/mini-game/develop/open-capacity/sidebar-capacity/Introduction-for-tech | 官方文档（正文 SPA 未获取，用公开镜像补充） | A/B | 侧边栏必接、次留/7 留定位 |
| S002 | 抖音开放平台·推荐流复访版 | https://developer.open-douyin.com/docs/resource/zh-CN/mini-game/develop/guide/open-ability/feed/minigame-feedpush-setting-guide | 官方文档（SPA 未获取，检索条文） | A/B | "以游戏内高价值信息召回" |
| S003 | 抖音开放平台·订阅消息 | https://developer.open-douyin.com/docs/resource/zh-CN/mini-game/develop/guide/open-ability/introduce | 官方文档 | A | 订阅能力与禁止诱导 |
| S004 | 抖音开放平台·分享能力 | https://developer.open-douyin.com/docs/resource/zh-CN/mini-game/operation1/ability/gain-user/retweet | 官方文档（SPA 未获取，检索条文） | A/B | 分享类型与素材审核 |
| S005 | 抖音开放平台·激励视频 | https://developer.open-douyin.com/docs/resource/zh-CN/mini-game/develop/guide/open-ability/ad/incentive-ads | 官方文档（SPA 未获取，检索条文） | A/B | 视频广告暂停 JS、误触红线 |
| S006 | 抖音未成年人游戏时段公告 | https://developer.open-douyin.com/forum/bulletin/post/612ef9e02ec6ae11f4a3e47d | 官方公告（2021） | A | 未成年人时段与实名 |
| S007 | 国务院《未成年人网络保护条例》 | https://www.gov.cn/zhengce/zhengceku/202310/content_6911289.htm | 法规 | A | 防沉迷与诱导沉迷红线 |
| S008 | 罗斯基《超能下蛋鸭》分析 | https://news.qq.com/rain/a/20250825A096EH00 | 行业媒体 | B | 弹球+RPG 的榜位与机制 |
| S009 | 36氪《羊了个羊》制作人采访 | https://www.36kr.com/p/1917270720389124 | 行业媒体（单方口径） | B | 0.1% 通关、7 格、地区榜、复活广告 |
| S010 | 第一财经《羊了个羊》制作人采访 | https://m.yicai.com/news/101677008.html | 行业媒体（单方口径） | B | 早期正常关卡留存约 20%、抖音个位数 |
| S011 | 游侠《抓大鹅》攻略 | https://m.ali213.net/news/gl2403/1342445.html | 攻略站 | C | 7 格暂存、颠锅、村子排名 |
| S012 | LIGHT GAME《砖块破坏王者》拆解 | https://www.lightgame.cc/game/douyin-df49f578c5.html | 第三方 AI 拆解站 | C | 抖音畅销榜尾部、长线常驻 |
| S013 | Apple App Store《Bricks Ball Crusher》 | https://apps.apple.com/us/app/bricks-ball-crusher/id1473232934 | 商店页 | A | 10000+ 关卡、200+ 技能球、rescue 主题 |
| S014 | Apple Ads《Bricks Breaker Quest》案例 | https://ads.apple.com/app-store/success-stories/bricks-breaker-quest | 平台案例（自述） | A | 2017 上架、18 个月下载增长超 10 倍 |
| S015 | Meta 视频广告最佳实践 | https://www.facebook.com/business/news/video-ad-best-practices | 平台官方 | A | 前几秒讲故事 |
| S016 | TikTok 创意最佳实践 | https://ads.tiktok.com/resources/help/article/creative-best-practices | 平台官方 | A | 3 秒命题、6 秒钩子 |
| S017 | Unity 可玩广告最佳实践 | https://docs.unity.com/en-us/user-acquisition/creatives/best-practices/playable | 平台官方 | A | 首帧可操作、无 Logo、3–5 秒懂 |
| S018 | Reddit r/BallzTheGame 玩家帖 | https://www.reddit.com/r/BallzTheGame/comments/gskpep/im_completely_obsessed_with_this_game/ | 社区（public-web 摘录） | C | "放松、不用全神贯注、看数字下降" |
| S019 | Reddit r/MobileGaming 玩家帖 | https://www.reddit.com/r/MobileGaming/comments/1ocf6os/been_casually_playing_bricks_n_balls_for_about_12/ | 社区（public-web 摘录） | C | 卡关数周、排行榜 36 年、删除 |
| S020 | B站打砖块相关视频（多条） | https://www.bilibili.com/video/BV1hB4y1M7va/ 等 | 社区（标题/简介） | C | 压力、Boss、11 分钟通关、解压、反怀旧 |

## 9. 2026-12-05 《炉火不熄》系统升级研究

> 本轮为 heavy 完整审计，时间窗 2025-12 至 2026-12，重点 X、GitHub，补充 Product Hunt、Hacker News、YouTube、B站。研究阶段未生成图片，未修改游戏代码、正式设计或素材。完整来源记录见 `source-register-draft.md`，结构化证据见五份 `dN.evidence.json`。

### 9.1 研究产物登记

| ID | 产物 | 当前路径 | 日期 | SHA-256 | 证据等级 | 说明 |
|---|---|---|---|---|---|---|
| R005 | 完整研究报告 | deep-research-reports/2026-12-05-ai-game-upgrade-78b3/report.md | 2026-12-06 | b37561ae76cc278f9e4f5c947a0ba1a040bd3412ce79d46ffb9f73ab85b94698 | B/C | 外部证据综合；45 条编号引用；终稿审查 pass；两条非阻断建议已关闭并补充引用路由/来源透明度说明 |
| R006 | 升级决策包 | deep-research-reports/2026-12-05-ai-game-upgrade-78b3/decision-pack.md | 2026-12-06 | bffe43f8ac38af01aa0ea6d2753c5ef5cb780db3d4d2cb40d360dd1cbee0bb3e | C | 项目内部决策建议；已确认操作爽感优先、纪录挑战主轴、品质/速度复合目标、击核/余火/节奏归因、超载/击核峰值判定、保留核心骨架混合版、保留砖块仅稀疏超载、全订单练习重打、三种打法命题、保留炉城强化关系/城市变化、守寺人+小铜钟无暗线样本+结算优先+铜钟特写母题+写实寺院声场+寺院单点变化+轻量接单战斗、A/B/E真实尺寸样张组合+QA阈值+四页范围+现有素材/少量概念图+720×1280/2×导出+QA/5人盲测/用户拍板与完整推荐P0，等待授权实施；超载阶段门槛+热量蓄满+中段/击核阶段、品质50/25/25权重+50/70/85阈值+三条短归因+有效伤害/击核收束、纪录本地存储/榜单+品质优先速度次之+回放校验+固定规则挑战+纪录卡、主页面结构与宝箱P1P2规则为后续候选、12月7—20日每日排期/降级触发/12月12日样张快测/12月15—18日盲测窗口 |
| R007 | 引用元数据 | deep-research-reports/2026-12-05-ai-game-upgrade-78b3/citations.json | 2026-12-05 | 6244466d8c54ffb019df8f6b0e9007ab0e6cb1c16315dc57f70115963fee66ba | B | 45 条去重引用；按 URL 归一化 |
| R008 | 终稿审查 | deep-research-reports/2026-12-05-ai-game-upgrade-78b3/final-review.md | 2026-12-06 | cda5a67e68cc82c6163961d7c83a52693eda3b1c6fd8922cfe5f428016b2636a | C | VERDICT: pass；0 硬伤，2 项非阻断透明度建议已关闭 |
| R009 | 完整来源登记草案 | deep-research-reports/2026-12-05-ai-game-upgrade-78b3/source-register-draft.md | 2026-12-05 | bbc4b607bf9f2a24947c60404e37c990d0129432b1af1c40d5c8652f6523269a | B | 151 条 source 记录；跨维度重复 URL 允许保留，引用渲染按 URL 去重 |
| R010 | d1 证据包 | deep-research-reports/2026-12-05-ai-game-upgrade-78b3/sub_reports/d1.evidence.json | 2026-12-05 | 52d4069a2afa7c393efd7f9e20dd64870028183158d0ba5014cd3042817be768 | B | AI 游戏项目与平台 |
| R011 | d2 证据包 | deep-research-reports/2026-12-05-ai-game-upgrade-78b3/sub_reports/d2.evidence.json | 2026-12-05 | d16a00f3dafc8eac66113554eb714d3e8be60f558972d82894f4455d58b0bcb6 | B | 爽感、反馈循环与留存 |
| R012 | d3 证据包 | deep-research-reports/2026-12-05-ai-game-upgrade-78b3/sub_reports/d3.evidence.json | 2026-12-05 | ea11c2c33b7805efa0dff5b443f8871ece4fc76780c84426f4162bd0dc3eedf9 | B | 叙事设计与 AI 叙事实践 |
| R013 | d4 证据包 | deep-research-reports/2026-12-05-ai-game-upgrade-78b3/sub_reports/d4.evidence.json | 2026-12-05 | 9ad640bcb7a60b6510bc9efb4b19ffdd8ea87521c4edffd97eb77a21a2c8aea9 | B | UI、视觉系统与 AI 资产生成 |
| R014 | d5 证据包 | deep-research-reports/2026-12-05-ai-game-upgrade-78b3/sub_reports/d5.evidence.json | 2026-12-06 | db494b69654a4cf6c18d47064b69a56a5fba8e4bd847f97070b5797bbfbb12db | B | Agent 工具链、平台锁定与迁移成本；mikesimb fork README 已明确为二手佐证 |
| R015 | 系统性升级总实施计划 | docs/plans/2026-12-05-furnace-fire-system-upgrade.md | 2026-12-06 | 946f1f6259124c5b7c302f5473f9cce6cd93b5596773b63aee1ba77c6fe10aa9 | C | 阶段顺序、门禁、降级与回滚；完整P0已授权，12月7—20日每日排期/五条降级触发/12月12日样张快测/12月15—18日盲测窗口已记录；active但按用户要求暂停，恢复口令“继续执行炉火计划” |
| R016 | 核心爽感灰盒实施计划 | docs/plans/2026-12-05-furnace-fire-core-feel-graybox.md | 2026-12-06 | 453ec8a1b21bcedb19aa6061679b0b467011bd18e7ac884ee5f517095c026e83 | C | 机器人基线、保留砖块、稀缺超载、击核/余火/节奏品质、全订单练习重打与三种打法命题；draft |
| R017 | 视觉系统与组件实施计划 | docs/plans/2026-12-05-furnace-fire-visual-system.md | 2026-12-06 | 6cbb1df8c6fe3d630d5c73b3c83a39852b2c7dca8c43ce7e0583538f81dcce2f | C | token、组件、文本、模板、截图diff与A/B/E真实尺寸样张组合；draft |
| R018 | AI素材与提示词生产管线实施计划 | docs/plans/2026-12-05-furnace-fire-asset-pipeline.md | 2026-12-06 | 8b0d4e3af9e901caedc9cf187559f5a4cd5d688e2a5373783921cd7dc0255918 | C | 风格圣经、schema、模板、QA与授权；旧token路径已迁移并验证；draft |
| R019 | 素材风格圣经 | assets-source/furnace-fire/prompts/style-bible.json | 2026-12-05 | 2c16fc4c81d40022dfd378db4eb14ed871a3e0eb8f00a8ac24ed3bf940adc3d1 | C | 机器可读风格、色板、像素与UI规则；draft |
| R020 | 资产规格schema | assets-source/furnace-fire/prompts/asset-spec.schema.json | 2026-12-05 | b4291f838ca3444cc7237ccf249c903e18f3501ee16712fead71c2967ed5be10 | C | 单份AI素材资产契约 |
| R021 | P0/P1素材变体矩阵 | assets-source/furnace-fire/prompts/variant-matrix.json | 2026-12-05 | e260bc05e3162a28cc7b5b1c13e5d8a9fb8ea29e6457a2359600b83a0a5b5c26 | C | 当前P0与赛后P1边界；draft |
| R022 | 灯钩资产规格示例 | assets-source/furnace-fire/prompts/examples/light-hook.asset.json | 2026-12-05 | 0eb77635e256aa1228178dd080b13690b2fd9a011b24142ebd5ddd7660dc6cd5 | C | schema校验通过；授权pending，未生成图片 |
| R023 | 后续讨论清单 | deep-research-reports/2026-12-05-ai-game-upgrade-78b3/follow-up-discussion-backlog.md | 2026-12-06 | 086cd93dadcde0ac4306447c2ce4047a55608233f1bbc2e1a3206f7eb0a8f212 | C | 主页面结构、等级宝箱P1P2规则、超载阶段门槛+热量蓄满+中段/击核阶段+品质50/25/25权重+50/70/85阈值+三条短归因+有效伤害/击核收束、纪录本地存储/榜单+品质优先速度次之+回放校验+固定规则挑战+纪录卡、小铜钟结算优先+铜钟特写母题+写实寺院声场+寺院单点变化+轻量接单战斗、A/B/E QA阈值+四页范围+现有素材/少量概念图+720×1280/2×导出+QA/5人盲测/用户拍板、完整P0每日排期/降级触发/12月12日样张快测/12月15—18日盲测窗口、外显名暂缓至提交前与其它待讨论项；候选需求，未批准，不进入当前P0 |
| R024 | MVP正式素材生成脚本兼容修复 | scripts/generate-mvp-formal-assets.py | 2026-12-06 | b11b92578dcd8db21c32e3fd900dd40235cddfa8050206b8cb60ca16c9e9dece | C | 改为读取prompts/style-bible.json；保留旧批次字段/色板兼容映射；py_compile与--verify-only通过，未生成新素材 |
| R025 | 提示词管线审计复核 | deep-research-reports/2026-12-05-ai-game-upgrade-78b3/prompt-pipeline-audit.md | 2026-12-06 | e25edcc878fbb71404c3da4717882c800df996a0447fecb31026ddd9ea608628 | C | 追加2026-12-06复核更新；旧token路径缺口已关闭，保留历史描述 |
| R026 | 场景订单制器物与场景素材清单 | assets-source/furnace-fire/assets/scene-orders-20261208/manifest.json | 2026-12-08 | 1df68c1254af3c81197fbeda73ba1c93cfea842eb4500b82ff703a4a24b37dc7 | C | 项目原创确定性 Pillow 像素绘制；20 件器物图标 + 5 张场景横幅，25 文件 / 22,948 字节；已同步 Cocos 引擎目录 |

### 9.2 研究状态与冷存登记

| ID | current_path | status | storage_tier | freshness | citable | byte_exact | last_verified_at |
|---|---|---|---|---|---|---|---|
| R005 | deep-research-reports/2026-12-05-ai-game-upgrade-78b3/report.md | accepted | warm | volatile | true | true | 2026-12-06 |
| R006 | deep-research-reports/2026-12-05-ai-game-upgrade-78b3/decision-pack.md | draft | warm | volatile | true | true | 2026-12-06 |
| R007 | deep-research-reports/2026-12-05-ai-game-upgrade-78b3/citations.json | accepted | warm | volatile | true | true | 2026-12-05 |
| R008 | deep-research-reports/2026-12-05-ai-game-upgrade-78b3/final-review.md | accepted | warm | volatile | true | true | 2026-12-06 |
| R009 | deep-research-reports/2026-12-05-ai-game-upgrade-78b3/source-register-draft.md | accepted | warm | volatile | true | true | 2026-12-05 |
| R015 | docs/plans/2026-12-05-furnace-fire-system-upgrade.md | active | warm | volatile | true | true | 2026-12-06 |
| R016 | docs/plans/2026-12-05-furnace-fire-core-feel-graybox.md | draft | warm | volatile | true | true | 2026-12-06 |
| R017 | docs/plans/2026-12-05-furnace-fire-visual-system.md | draft | warm | volatile | true | true | 2026-12-06 |
| R018 | docs/plans/2026-12-05-furnace-fire-asset-pipeline.md | draft | warm | volatile | true | true | 2026-12-06 |
| R019 | assets-source/furnace-fire/prompts/style-bible.json | draft | warm | volatile | true | true | 2026-12-05 |
| R020 | assets-source/furnace-fire/prompts/asset-spec.schema.json | draft | warm | volatile | true | true | 2026-12-05 |
| R021 | assets-source/furnace-fire/prompts/variant-matrix.json | draft | warm | volatile | true | true | 2026-12-05 |
| R022 | assets-source/furnace-fire/prompts/examples/light-hook.asset.json | draft | warm | volatile | true | true | 2026-12-05 |
| R023 | deep-research-reports/2026-12-05-ai-game-upgrade-78b3/follow-up-discussion-backlog.md | draft | warm | volatile | true | true | 2026-12-06 |
| R024 | scripts/generate-mvp-formal-assets.py | draft | warm | volatile | true | true | 2026-12-06 |
| R025 | deep-research-reports/2026-12-05-ai-game-upgrade-78b3/prompt-pipeline-audit.md | draft | warm | volatile | true | true | 2026-12-06 |

### 9.3 结论边界

- 114 条 claims、151 条 source 记录；所有 evidence 均为 `supplement` 模式，补研计划 pending 为 0。
- 五维补研后复审全部 `pass`；终稿 review `pass`。
- 45 条编号引用，无 orphan citation，无 claim-id 脚注泄漏。
- 仍缺少可比 D1/D7、Cocos+抖音迁移 benchmark、5 人盲测、真机视觉品质与 AI 素材授权核验。
- 推荐方案是条件性内部建议，不代表用户已批准，也不代表比赛官方评分。
- 实施准备阶段新增总计划、三份专项计划、风格圣经、资产schema、变体矩阵与灯钩示例；未生成图片、未修改游戏代码或原始素材。

## 10. 2026-12-13 UI 修复引用

| ID | 来源 | URL | 核验日期 | 证据等级 | 用途与边界 |
|---|---|---|---|---|---|
| S021 | SpriteCook: Generate game UI with AI, from concept to components | https://www.spritecook.ai/blog/generate-game-ui-with-ai | 2026-12-13 | D | 厂商博客经验；用于“整屏概念→透明组件→九宫格→交接实现”的方法参考，不作为独立效果证据 |

## 11. 2026-12-14 用户提供 UI 素材

| ID | 原始路径 | 归档路径 | 归档日期 | 证据等级 | 说明 |
|---|---|---|---|---|---|
| U001 | `C:/Users/yzywq/Downloads/首页大页/luhuo_pixel_ui_pack_v3` | `assets-source/furnace-fire/ui/user-provided-20261214/homepage-v3` | 2026-12-14 | A（用户一手素材） | 首页 v3 对话框与按钮；原始 PNG、README 与生成代码保留 |
| U002 | `C:/Users/yzywq/Downloads/订单小页/luhuo_pixel_ui_pack` | `assets-source/furnace-fire/ui/user-provided-20261214/order-original` | 2026-12-14 | A（用户一手素材） | 订单小页原版对话框与按钮；高清透明 PNG、README 与生成代码保留 |

- 原始文件、运行派生文件与 SHA-256 见 [素材 manifest](../../assets-source/furnace-fire/ui/user-provided-20261214/manifest.json)。
- 全页面推广后的 24 项正式运行资源与哈希见 [全页面素材 manifest](../../assets-source/furnace-fire/ui/user-provided-20261214/full-manifest.json)。
- 两页试接入后，用户已确认并批准推广到 P01–P17；素材权利与授权声明在正式提交前仍需确认。

## 9. 2026-12-01 纯代码游戏素材提示词调研新增来源

> 本节只登记本轮实际读取的仓库、文档和公开帖文。社交帖文效果与性能数字为作者自述，未在本项目复现。

| ID | 来源 | URL | 类型 | 证据等级 | 用于 |
|---|---|---|---|---|---|
| S021 | xihoo/procedural-game-art | https://github.com/xihoo/procedural-game-art | GitHub Skill/文档（1624f696） | B | 纯代码美术工作流、2D 绘制、视觉诊断 |
| S022 | nitzangames/procedural-game-art | https://github.com/nitzangames/procedural-game-art | GitHub Skill/文档（20484e0） | B | art grammar、语义场景、确定性、conformance |
| S023 | iamnbutler/world-kit | https://github.com/iamnbutler/world-kit | GitHub 源码/文档（4c582885） | B | 模块化城镇、quiet budget、相机与可见性、单部件提示词 |
| S024 | hxtnv/citygen | https://github.com/hxtnv/citygen | GitHub 源码/文档（4a3391d） | B | 街道网络、街区、地块、建筑朝向、数据与渲染分离 |
| S025 | scenario-labs/skills | https://github.com/scenario-labs/skills | GitHub Skill/文档（0a105d2） | B | 游戏素材、横版场景、纹理、一致性、refine loop、quality gate |
| S026 | kbraiden/pixelmaker-godot-plugin | https://github.com/kbraiden/pixelmaker-godot-plugin | GitHub 源码/文档（453cfd9） | B | sprite/background/texture 最小提示词模板 |
| S027 | watabou/TownGeneratorOS | https://github.com/watabou/TownGeneratorOS | GitHub 源码/文档（7fbc87a） | B | 中世纪城镇布局参考；GPL 边界 |
| S028 | BigBlueCeiling/GameBackgroundGenerator | https://github.com/BigBlueCeiling/GameBackgroundGenerator | GitHub README（c88f673） | D | 仅确认项目方向，未发现可核对提示词 |
| S029 | X：零素材等距世界 | https://x.com/zer0point_eth/status/2118636210474119276 | X 公开帖文 | C/D | zero-engine/pure JS 场景提示词方向 |
| S030 | X：万圣节像素场景提示词 | https://x.com/zer0point_eth/status/2116832762912973220 | X 公开帖文 | C/D | 冷暖对比、天气、粒子、循环与画幅 |
| S031 | X：三层视差背景提示词 | https://x.com/majidmanzarpour/status/1906896281286422654 | X 公开帖文 | C | 前中后景分层、透明、同宽与接缝处理 |
| S032 | X：规则书 + 评审循环 | https://x.com/rewind02/status/2124835573646995461 | X 公开帖文 | C/D | 禁止外部资产、程序化材质、每轮一个具体修复 |
| S033 | X：有效提示词存 JSON | https://x.com/rewind02/status/2113934403478999211 | X 公开帖文 | C | 固定模板 + 单一变量，避免风格漂移 |
| S034 | X：程序化像素场景 | https://x.com/dedene/status/2127007847229583658 | X 公开帖文 | C/D | 算法树木、轨迹回填、合成音频 |
| S035 | X：citygen 城镇生成 | https://x.com/hxtnv44/status/2125687731535622460 | X 公开帖文 | B/C | 已核对仓库的程序化城镇方法 |
| S036 | X：3D 素材提示词示例 | https://x.com/TimJayas/status/2073250825858892241 | X 公开帖文 | C/D | primitive + SDF/shader + JSON 参数化 |

## 10. 2026-12-01 风格参考（只作参考，不作为素材）

> 用户提供的参考图与链接只用于提取抽象配色、轮廓和体块关系；项目未复制其房屋、角色、Logo、地形或任何素材，正式素材仍由项目内 SVG/代码原创生成。

| ID | 来源 | URL / 原始文件 | 类型 | 证据等级 | 用于 |
|---|---|---|---|---|---|
| S037 | 用户提供的 Tiny Swords 风格参考图 | 会话附件 `image.png`（用户上传，930×1298 PNG，SHA-256 `ba3a25dc079660cfc7b3f6f991b10c4606a9afa12f0eeb6608d74132241a3363`） | 用户提供图片 | D | 配色、轮廓、房屋体块与细节密度参考 |
| S038 | itch.io 合集队列链接 | https://itch.io/queue/c/7751693/jspn1102s-collection?position=26 | 第三方商店页 | D | 确认参考风格出处；不下载、不植入其素材 |
| S039 | gamedev-skills/awesome-gamedev-agent-skills | https://github.com/gamedev-skills/awesome-gamedev-agent-skills | GitHub 技能仓库/文档 | B | create-game-assets 工作流、manifest、栅格 QA、接触表与来源记录；不是纯代码素材生成器 |
| S040 | ZSeven-W/dsh-game-studio | https://github.com/ZSeven-W/dsh-game-studio | GitHub 项目/文档 | B | 代码绘制占位、AI 图像候选、资产槽、透明/取景检查、ASSETS.json、版本与自动试玩；不是纯代码素材生成器 |
| S041 | 用户提供的雪景像素素材三图 | 会话附件 `scaled_1000116396.jpg`、`scaled_1000116397.jpg`、`scaled_1000116398.jpg` | 用户提供图片 | D | 像素画、模块化精灵表与制作流程参考；带第三方水印，不复制、不商用 |
| S042 | SpriteCook 官网、文档与价格页 | https://www.spritecook.ai/agents 、https://www.spritecook.ai/pricing | 产品官网/文档 | B | 像素角色、动画、Tileset、UI kit、MCP/API、价格与商业使用条款 |

