# 调研与来源

> 本目录保存有来源、有版本、有边界的调研资料。项目前期大量文档为跨会话 AI 助手综合产出，不构成独立第三方证据；作者归属与证据等级统一见 [资料与来源清单](<source-manifest.md>)。

## 分类

| 子目录 | 用途 | 当前内容 |
|---|---|---|
| competitor | 开源项目、竞品、工具链评估 | 三个开源项目评估与原始审计归档 |
| tech-stack | Cocos/Phaser/Godot/官方小游戏技术路线与 AI 学习方法 | AI 学习与执行路线 |
| platform | 抖音平台能力、运行时、审核与合规 | 抖音小游戏技术差距 |
| market | 用户、市场、趋势、选题调研 | 待开展 |
| competition | 比赛规则、评分、提交物研究 | 官方规则核验与 9 方向原图 |

## 当前主要资料

- [官方规则核验](<competition/2026-11-29-official-rules-verification.md>)：官网事实、9 方向、提交物和待核实项。
- [官方 9 方向原图](<competition/2026-11-29-trae-official-9-directions.jpeg>)：官方配图归档。
- [前期调研与设计汇总](<2026-11-29-research-and-design-synthesis-by-trae.md>)：项目内部决策视图。
- [项目资料与来源清单](<source-manifest.md>)：官方来源、外部归档、AI 衍生文档和证据等级。
- [三项目总结](<competitor/2026-11-29-three-opensource-projects-summary.md>)：前序深度研究的决策用总结。
- [三项目完整报告](<competitor/2026-11-29-three-opensource-projects-full-report.md>)：字节一致的外部审计归档。
- [AI 学习栈](<tech-stack/2026-11-29-ai-learning-stack-by-trae.md>)：项目内部技术学习方法。
- [纯代码游戏素材与场景提示词调研](<tech-stack/2026-12-01-code-generated-game-asset-prompts.md>)：GitHub/X 项目、提示词结构与大城镇背景改进路线。
- [雪景像素城镇素材制作方式分析](<tech-stack/2026-12-01-pixel-asset-production-analysis.md>)：判断参考图更像 AI 辅助/人工像素资产，还是纯代码生成。
- [SpriteCook 项目可用性分析](<tech-stack/2026-12-02-spritecook-review.md>)：像素角色/动画/Tileset 工具对《炉火不熄》的实际价值与接入建议。
- [平台技术差距](<platform/2026-11-29-douyin-minigame-technical-gaps.md>)：抖音平台门槛与开源项目适配差距。
- [AI 游戏开发生态调研](<2026-11-29-ai-game-dev-ecosystem-research-by-wb-hy4-flash.md>)：工具、社区和合规线索。
- [AI 全流程开发调研总结](<2026-11-29-trae-ai-game-development-research-summary-QD-hungerG.md>)：AI 工作方法与案例总结。
- [来源层级与初始官方入口](<sources.md>)：来源使用原则与官方入口。
- [L6 打砖块参考计划](<competitor/2026-11-30-block-breaker-deluxe-reference-plan.md>)：原型参考拆解计划。
- [L6 打砖块调研](<competitor/2026-11-30-l6-block-breaker-deluxe-research.md>)：版本、机制与版权边界。
- [跨会话治理调研](<2026-11-30-cross-session-governance-research.md>)：单写入者、备份、回滚与证据规则。
- [留存与重复可玩性调研摘要](<2026-11-30-addictive-minigame-design-summary.md>)：机制清单与 MVP 修订建议。
- [剧情玩法社区调研与上瘾机制综合](<2026-11-30-community-ideas-and-addiction-research.md>)：国内外社区点子、竞品证据、抖音平台含义与 28 条可落地点子。
- [海外打砖块子报告](<2026-11-30-overseas-breakout-research.md>)：现代变体生命周期、社区原声与短局叙事（A）。
- [国内抖音子报告](<2026-11-30-china-douyin-research.md>)：市场结构、平台机制、案例拆解与用户原声（B）。
- [机制与叙事子报告](<2026-11-30-mechanics-research.md>)：上瘾机制证据分级、60 秒节奏与 MVP 优先级（C）。

## 使用规则

1. 先读官方规则核验和 source-manifest，再读汇总和专题资料。
2. 官方事实、外部报告、项目内部推断、待验证项分开使用。
3. 多份同源 AI 衍生文档不能互相背书为“多方一致”。
4. 总结不得强于完整报告；gap、partial 和待验证项必须保留。
5. 外部原始报告只复制归档，不移动或删除原始文件。
6. 新调研先确定子目录，再按 document-management.md 创建文档。
7. 先查热层结论，再查 source-manifest 目录卡；章节级读取，不整篇通读。
8. 易变条目引用前复核官方现值；取用的结论以 1–3 行“事实 + 信源 ID + 日期”回写热层。
9. 回写结论与热层冲突时，先进入 decision-log，不覆盖新决策；running 子报告不得作为结论依据。
