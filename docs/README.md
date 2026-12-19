# 文档索引

> 2026-11-29：完成作者归属、证据等级和官方规则治理；历史文件名保留，执行以 frontmatter 与 source-manifest 为准。

所有正式文档遵循 docs/project/document-management.md。

> 启动讨论先读：docs/research/2026-11-29-research-and-design-synthesis-by-trae.md（前期调研与设计汇总）；事实与来源以 docs/research/source-manifest.md 为准。

## project

- competition-brief.md：比赛官方信息与待核实项（官方链接已核验）
- directory-standard.md：目录与文件归属规范
- document-management.md：文档分类、命名、状态、作者归属与证据等级
- workflow.md：AI 默认工作循环
- tech-stack.md：技术栈与版本锁定
- roadmap.md：阶段路线与退出条件
- decision-log.md：关键决策记录
- 2026-11-30-pre-development-discussion-minutes.md：开发前综合讨论纪要（完整演变）
- 2026-11-30-q1-technical-framework-minutes.md：问题 1，技术框架与并行协作
- 2026-11-30-q2-development-readiness-minutes.md：问题 2，整体开发构成准备度
- 2026-11-30-q3-mvp-definition-minutes.md：问题 3，最小 MVP 定义
- 2026-11-30-q4-cross-session-governance-minutes.md：问题 4，成功项目调研与跨会话治理
- risk-register.md：风险与应对
- STATUS.md：项目唯一现在时与会话交接
- reviews/：项目级评审计划、独立审查与裁决
- [2026-12-01 整体审查报告](<project/reviews/20261201-overall-project-review/final-report.md>)：正式开发前基线、治理、环境与范围审查

## design

- [2026-12-15 炉城夜巷战斗背景生图与接入（已回退，仅留档）](<design/2026-12-15-forge-night-battle-background.md>)：商汤生图与压暗处理记录；用户随后要求换回纯色背景，现不参与运行
- [2026-12-15 战斗关卡、胜利规则与 HUD 重塑](<design/2026-12-15-combat-layout-victory-hud.md>)：25 关独立砖阵与渐进难度、双路线胜利与核心目标减半、紧凑战斗状态条
- game-design-document.md：游戏设计稳定主入口
- INDEX.md：游戏设计与剧情总索引
- game-design/versions/v0.4/meta.md：当前《炉火不熄》可执行设计基线（draft）
- stories/furnace-fire/versions/v0.1/meta.md：当前故事版本包（draft）
- version-management.md：游戏设计与剧情版本管理规范
- game-design/：核心玩法与体验版本线
- stories/：独立故事版本线
- analysis/：版本审查、试玩与比较
- templates/：版本、Episode、审查和变更模板
- 2026-11-29-traffic-and-virality-design-by-trae.md：高流量小游戏设计策略与传播基线（项目内部 AI 综合，证据等级 C）
- 2026-11-29-traffic-and-human-motivation-analysis-QD-hungerG.md：小游戏流量与人性动机分析（QD 素材标签；项目内部 AI 综合，证据等级 C）
- 2026-11-29-traffic-psychology-leverage-analysis-by-wb-hy4-flash.md：功利视角流量心理杠杆分析（WB 素材标签；项目内部 AI 综合，证据等级 C/D）
- 2026-12-14-原图像素复刻标准.md：后续“复刻像素出图”的唯一来源、保真、透明底与游戏派生规则
- 2026-12-14-user-ui-two-page-pilot-task-card.md：用户提供 UI 素材的 P01/P07 两页试接入范围与验收标准
- 2026-12-14-user-ui-full-rollout-task-card.md：用户 UI 素材全页面分工、改动范围与验收标准

## engineering

- architecture.md：工程架构
- coding-standards.md：代码规范
- build-release.md：构建与发布
- performance-budget.md：性能预算

## validation

- [2026-12-15 P08 空态返回按钮改造验证](<validation/2026-12-15-p08-return-button-validation.md>)：空态“开炉 / 返回”同尺寸、去图标、返回接单页与开炉进战斗的专项、全量、Web 构建和真实触摸证据
- [2026-12-15 炉城夜巷战斗背景验证（已回退，仅留档）](<validation/2026-12-15-combat-background-validation.md>)：商汤生图方案的亮度/对比度与实跑留档，当前运行时不使用
- [2026-12-15 纯色战斗背景回退与抖音 Release 打包验证](<validation/2026-12-15-revert-background-release-validation.md>)：背景换回深墨青纯色网格，抖音 Release 构建、正式 AppID、分包、自动化裁剪、包体与校验和通过；成品归档 `v0.1.0-rc.29-combat-rework`
- [2026-12-15 战斗关卡、胜利规则与 HUD 重做验证](<validation/2026-12-15-combat-rework-validation.md>)：聚焦 87/87、25 关自动策略 25/25、Web 构建、9 张实跑截图与逐项验收
- test-plan.md：测试计划
- acceptance-checklist.md：验收清单
- playtest-report.md：试玩报告模板
- 2026-11-29-documentation-governance-validation.md：前期资料治理验收记录
- 2026-11-30-workspace-baseline-validation.md：干净基线与回滚演练验收
- 2026-12-01-furnace-fire-baseline-validation.md：furnace-fire 基线、文档门禁与 Cocos 环境验收
- 2026-12-01-douyin-preview-validation.md：抖音 CLI、模拟器编译与预览二维码验收
- 2026-12-14-b05-source-badge-integration-validation.md：B05 原图勋章复刻、游戏接入与素材清理验证
- 2026-12-14-user-ui-two-page-pilot-validation.md：P01/P07 两页 UI 素材接入、构建、实跑截图与限制
- 2026-12-14-user-ui-full-rollout-validation.md：P01–P17 全页面素材接入、构建、截图与包体验收

## research

- README.md：调研分类与索引
- 2026-11-29-research-and-design-synthesis-by-trae.md：前期调研与设计汇总（项目内部 AI 综合；启动讨论稿）
- 2026-11-29-ai-game-dev-ecosystem-research-by-wb-hy4-flash.md：AI 游戏开发生态综合调研（WB 素材标签；项目内部 AI 综合，证据等级 B/C/D）
- 2026-11-29-trae-ai-game-development-research-summary-QD-hungerG.md：TRAE 抖音小游戏 AI 全流程开发调研总结（QD 素材标签；项目内部 AI 综合，证据等级 B/C）
- source-manifest.md：项目资料与来源清单（官方来源、外部归档、AI 衍生文档与证据等级）
- competitor/：开源项目与竞品评估
- tech-stack/：引擎、技术路线与 AI 学习方法
- platform/：抖音平台能力与合规
- market/：用户、市场与趋势
- competition/2026-11-29-official-rules-verification.md：官方规则核验与 9 方向提取
- competition/2026-11-29-trae-official-9-directions.jpeg：官方 9 方向原图
- 2026-11-30-cross-session-governance-research.md：跨会话 AI 开发治理调研结果
- 2026-11-30-addictive-minigame-design-summary.md：抖音类小游戏留存与重复可玩性调研摘要
- sources.md：来源层级与初始官方入口

## operations

- submission-checklist.md：比赛提交清单
- douyin-preview-upload-sop.md：MVP 预览与测试通道上传的选用标准、预检、超时处理和回执门禁
- [创作小赛投稿材料](operations/创作小赛投稿材料/README.md)：活动一「TRAE × 抖音小游戏创作小赛」投稿素材文件夹（TRAE 实践过程说明、官方插件使用记录证明、插件证据副本；玩法截图与录屏待用户放入）

## templates

- feature-spec.md
- research-note.md
- decision-record.md
- playtest-report.md
- release-checklist.md
