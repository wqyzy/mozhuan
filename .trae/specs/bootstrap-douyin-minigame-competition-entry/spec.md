---
title: 抖音小游戏比赛参赛作品从零交付规范
status: draft
owner: AI
created: 2026-11-29
updated: 2026-11-29
source: 项目现有规则、路线图、调研与用户目标
tags: [spec, douyin, minigame, competition, delivery]
---

# 抖音小游戏比赛参赛作品从零交付 Spec

> **2026-12-01 基线说明**：当前执行以 furnace-fire v0.1 + game-design v0.4 draft 为准；本 Spec 的旧单集/30–60 秒/标志性反转描述作为历史目标保留，具体范围、核心契约和验收以 v0.4 版本包为准。

## Why

当前工作区已建立项目规则、文档体系、官方比赛简报和来源治理规则；官方 9 个创作方向已提取。游戏设计文档仍为空模板，引擎版本未锁定，游戏工程未初始化。需要一份可执行规范，指导零基础用户在 AI 协作下按期完成一款“可运行、可验证、可提交”的抖音小游戏参赛作品。

## What Changes

- 维护已核验的“TRAE 社区创作小赛 + vibecoding 小游戏大赏”双轨官方基线、9 个参考方向和比赛简报。
- 形成 3 个候选玩法，选择 1 个核心概念，完成 GDD、范围裁剪和验收标准。
- 锁定 Cocos Creator 3.8.x 确切版本、TypeScript、抖音开发者工具和抖音小游戏运行环境。
- 先完成玩法选择与 GDD，再锁定环境、完成官方 JavaScript/Canvas 最小基线，最后初始化 Cocos Creator 工程。
- 实现一个单局目标 30—60 秒、验收上限 90 秒、单一核心动作、即时重开、具备标志性反转的最小可玩版本。
- 完成抖音构建、真机预览、触摸/生命周期/安全区/音频/包体验证。
- 完成新玩家盲玩、录屏测试、平衡调整和两轮外部试玩。
- 建立素材授权、隐私、未成年人保护和 AI 生成内容声明档案。
- 锁定提交版本，生成截图、视频、文案、开发记录和构建校验和，并通过提交清单。
- 使用已安装的“抖音开发者工具”和“抖音小游戏经营分析”能力；是否已连接或授权需在具体任务执行时验证，不把“已安装”视为“已授权”。
- 本规范不包含正式上架、广告变现、内购、后端服务或复杂账号系统；除非官方参赛规则明确要求。

**BREAKING**：无。

## Impact

- 受影响能力：比赛调研、游戏设计、工程初始化、玩法实现、平台适配、测试验收、素材合规、提交运营。
- 受影响文件与系统：
  - `docs/project/competition-brief.md`、`tech-stack.md`、`roadmap.md`、`decision-log.md`、`risk-register.md`
  - `docs/design/game-design-document.md` 与新增设计文档
  - `docs/engineering/`、`docs/validation/`、`docs/operations/`
  - `game/`、`assets-source/`、`builds/`、`scripts/`、`tests/`
- 用户需参与的关键决策：确认参赛方向、批准核心玩法与范围、提供或授权抖音账号/AppID、完成真机试玩、最终提交确认。
- 当前工作树已有未提交文档改动；实施时只新增或修改本任务相关内容，不回滚用户已有改动。

## ADDED Requirements

### Requirement: 官方比赛基线

The system SHALL 在进入大规模开发前，从官方来源核验比赛名称、主题、赛道、资格、截止时间、提交物、评分标准和合规要求，并将结果写入 `docs/project/competition-brief.md`。

#### Scenario: 官方信息可访问

- **WHEN** 官方页面或官方公告可访问
- **THEN** 记录 URL、抓取时间、关键原文或截图路径，并更新比赛简报、决策记录和风险状态

#### Scenario: 官方信息无法确认

- **WHEN** 官方页面不可访问或不同来源冲突
- **THEN** 保持对应字段为 TBD，不自行假定评分权重或提交要求，并暂停会受影响的范围锁定

### Requirement: 资料作者归属与证据等级

The system SHALL 区分官方来源、外部报告、项目内部 AI 综合和未核验推断，并将重要资料登记到 `docs/research/source-manifest.md`。同源 AI 衍生文档不得互相背书为独立证据。

#### Scenario: 新增或修订调研文档

- **WHEN** 新增或修订调研、设计或比赛资料
- **THEN** frontmatter 的 `source` 写明真实来源类型，文首说明作者归属，重要结论标注证据等级
- **AND** 外部原始归档保持字节一致，元数据登记到 source-manifest

### Requirement: 单一核心玩法与范围控制

The system SHALL 基于官方主题提出 3 个候选玩法，并按学习成本、开发量、节目效果、分享动机、平台风险和比赛契合度选择 1 个进入原型。

#### Scenario: 玩法筛选

- **WHEN** 候选玩法完成初步评估
- **THEN** 每个候选包含一句话概念、核心动作、60 秒体验脚本、主要风险和工作量判断
- **AND** 用户确认最终方向后才进入 GDD 定稿和大规模开发

#### Scenario: 范围蔓延

- **WHEN** 最小可玩版本尚未通过验收就提出新系统、新剧情或新变现功能
- **THEN** 将需求放入“可以有/明确不做”清单，除非它直接修复核心循环或合规阻断

### Requirement: 版本锁定与环境复现

The system SHALL 在安装引擎前记录确切版本、下载来源、操作系统和选择理由，并验证 Cocos Creator、TypeScript、抖音开发者工具和 Git 工作树可复现。

#### Scenario: 安装引擎

- **WHEN** 准备安装 Cocos Creator
- **THEN** `docs/project/tech-stack.md` 已记录确切版本和官方下载 URL
- **AND** 安装后完成新建 2D 项目、编辑器启动和空构建冒烟测试

#### Scenario: 版本冲突

- **WHEN** 现有环境版本与项目锁定版本不一致
- **THEN** 先记录差异和影响，不静默升级，也不混用不同版本 API

### Requirement: 官方 Canvas 平台基线

The system SHALL 完成一个最小官方 JavaScript/Canvas 原型，用于验证无 DOM 运行时、`game.js`、`game.json`、`project.config.json`、触摸输入、计时、计分和重开。

#### Scenario: Canvas 基线验收

- **WHEN** Canvas 原型在抖音开发者工具或真机运行
- **THEN** 可以完成开始、操作、计分、结束、重开的完整循环
- **AND** 保存运行截图或录屏以及关键日志

### Requirement: Cocos 最小可玩版本

The system SHALL 使用 Cocos Creator 3.8.x + TypeScript 实现一个最小可玩版本，至少包含开始、教学、核心操作、计分、失败/成功、结果展示和即时重开。

#### Scenario: 单局闭环

- **WHEN** 玩家开始一局
- **THEN** 目标在 30—60 秒内完成体验，且不超过 90 秒
- **AND** 首次操作在 10 秒内产生明确视觉或声音反馈
- **AND** 失败后无需长加载即可重开

#### Scenario: 核心动作约束

- **WHEN** 设计输入和界面
- **THEN** 首版只保留一个核心动作，不引入复杂背包、长剧情、账号或社交系统

### Requirement: 抖音垂直切片

The system SHALL 生成 bytedance-minigame 构建，并验证 AppID、方向、启动配置、触摸、安全区、前后台生命周期、音频、包体和真机运行。

#### Scenario: 构建检查

- **WHEN** Cocos 构建完成
- **THEN** 检查 `game.js`、`game.json`、`project.config.json`、AppID、资源路径和包体
- **AND** 每次修改后生成新的预览二维码，不复用旧码

#### Scenario: 真机验证

- **WHEN** 在真实设备运行
- **THEN** 记录设备、系统、抖音版本、基础库、首屏、帧率、内存和异常
- **AND** 连续运行至少 10 分钟无黑屏、白屏或闪退
- **AND** 前后台切换不丢状态、不重复计时

### Requirement: 体验验证与迭代

The system SHALL 在美术精修前完成约 60 秒的内部录屏测试，并通过至少两轮外部试玩验证可理解性、趣味性、失败归因、重开意愿和分享动机；正式投稿视频按官方建议 60 秒以上单独制作。

#### Scenario: 新玩家盲玩

- **WHEN** 新玩家不看说明试玩
- **THEN** 能在 3 秒内说出游戏目标，并完成第一次有效操作
- **AND** 能指出至少一次成功、翻车或反转

#### Scenario: 录屏独立性

- **WHEN** 观众只看约 60 秒的内部录屏
- **THEN** 能理解发生了什么，并产生尝试或讨论兴趣

#### Scenario: 验证失败

- **WHEN** 玩家普遍不理解规则、失败后不愿重开或录屏无看点
- **THEN** 优先修改核心玩法、反馈或节奏，不优先增加美术内容

### Requirement: 素材与合规门禁

The system SHALL 为所有外部或 AI 生成素材建立来源、许可、用途、署名、修改记录和凭证档案；许可不明的素材不得进入正式提交包。

#### Scenario: 素材入库

- **WHEN** 新增图片、音频、字体或模板
- **THEN** 先登记到资产台账和 `assets-source/`
- **AND** 确认参赛演示、公开视频和后续上架的许可范围

#### Scenario: 合规审查

- **WHEN** 进入提交冻结
- **THEN** 核对第三方 IP、隐私、未成年人保护、广告/支付限制和 AI 生成内容声明
- **AND** 未通过项保持阻断状态，不得标记为可提交

### Requirement: 提交版本与证据归档

The system SHALL 锁定唯一提交版本，使构建包、源码、素材、截图、视频、文案、开发记录和测试证据指向同一版本，并保存构建校验和与提交回执。

#### Scenario: 冻结候选版本

- **WHEN** 功能、真机和合规检查通过
- **THEN** 生成版本号、构建时间和 SHA-256 校验和
- **AND** 将提交材料归档到 `builds/` 对应版本目录

#### Scenario: 最终提交

- **WHEN** 用户确认提交
- **THEN** 通过 `docs/operations/submission-checklist.md`
- **AND** 保存可见链接、提报截图、回执和最终材料清单

### Requirement: AI 协作与证据纪律

The system SHALL 在每个阶段保留可追溯证据，明确区分事实、假设、推断和待验证项，不以代码存在或文档宣称替代运行验证。

#### Scenario: 任务完成

- **WHEN** 一个任务被标记完成
- **THEN** 对应构建、测试、静态检查或人工验证已执行
- **AND** 证据路径、已知限制和下一步已记录

#### Scenario: 使用插件能力

- **WHEN** 使用抖音开发者工具或经营分析插件
- **THEN** 先验证连接和授权状态
- **AND** 不将插件输出视为官方审核通过或真实经营结果

## MODIFIED Requirements

### Requirement: 项目工作流增加 Spec 门禁

The system SHALL 在涉及多阶段、多文件或完整功能交付时，先建立或更新 `spec.md`、`tasks.md`、`checklist.md`，再进入实施。

#### Scenario: 新功能启动

- **WHEN** 用户提出新的完整功能或阶段目标
- **THEN** AI 先读取对应 spec 和任务状态
- **AND** 实施后同步勾选任务与验收项

## REMOVED Requirements

无。
