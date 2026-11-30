---
title: 项目资料与来源清单
status: active
owner: AI
created: 2026-11-29
updated: 2026-11-30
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

## 5. 研究状态与冷存登记

| ID | current_path | status | storage_tier | freshness | citable | byte_exact | last_verified_at |
|---|---|---|---|---|---|---|---|
| D015 | docs/research/2026-11-30-addictive-minigame-design-summary.md | accepted | warm | volatile | true | false | 2026-11-30 |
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
