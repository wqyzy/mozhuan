---
title: 《炉火不熄》AI素材与提示词生产管线实施计划
status: draft
owner: AI
created: 2026-12-05
updated: 2026-12-05
source: 系统升级决策包、现有素材管线审计与外部AI素材证据
tags: [plan, furnace-fire, assets, prompts, pipeline, qa, licensing]
---

# 《炉火不熄》AI素材与提示词生产管线实施计划

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.
> **执行前置：** 用户确认视觉主方向或批准先做关键页面样张。本计划当前为 `draft`，不授权批量生图或修改原始素材。

**Goal:** 把当前“能生成 PNG”的流程升级为“可复现、可检查、可授权追溯”的素材生产系统，解决场景与精灵品质断层、角色/器物一致性不足、提示词不可复用、自动QA缺失与授权边界不清的问题。

**Architecture:** 以风格圣经和资产 schema 为上游，提示词模板负责生成候选，确定性脚本负责尺寸/色板/透明度/切片规范化，自动QA负责技术与一致性门槛，人工评审负责艺术方向，Cocos接入与视觉回归负责最终体验。所有原始图、派生图、提示词、seed、模型、条款快照与哈希均保留。

**Tech Stack:** Python/Pillow、现有 `sn-image-base` runner、sprite-gen（评估后接入）、Cocos Creator 3.8.8、Node测试、抖音IDE截图。

---

## 0. 执行边界

### 必做

- 先锁风格与标准图，再批量派生；
- 每个资产有唯一 `asset_id`、用途、状态、尺寸、锚点、参考图与验收条件；
- 提示词、负面词、seed、模型、参数、源图与哈希全部留存；
- 自动QA与人工评审分工明确，agent自检不能替代人工审美；
- 授权与比赛资格逐平台核验，不把“可下载”当“可商用/可参赛”；
- 原始素材只读保存，不覆盖、不重命名、不删除；
- 研究/准备阶段不生成图片。

### 不做

- 不在视觉方向未确认前批量生产全部角色、场景与动画；
- 不使用来源不明参考图或第三方IP；
- 不把AI生成速度当作品质；
- 不在素材内烘焙文字、UI、水印或第三方品牌；
- 不自动安装新工具或修改代理/网络配置。

## 1. 当前管线与缺口

### 1.1 已有基础

- 场景脚本支持原始图、原生像素图、导出图、预览与SHA-256 manifest；
- 精灵/UI脚本使用确定性Pillow绘制，技术规格稳定；
- 正式素材已有92个逻辑单位、103个登记文件、94个引擎候选文件；
- 多尺寸接触表与人工验收流程已存在。

### 1.2 主要缺口

- `assets-source/furnace-fire/prompts/` 已建立；`generate-mvp-formal-assets.py` 已改为读取 `prompts/style-bible.json`，旧批次字段通过显式兼容映射保留，`--verify-only` 已通过 92 个资产 ID、103 个登记文件、0 错误、0 警告；
- 场景与精灵缺少统一概念图、标准图和派生规则；
- 提示词缺少资产ID、参考锚点、视角、状态、帧数、切片规格与变体矩阵；
- 自动QA主要检查尺寸/模式/透明度/哈希，缺少构图、色板、轮廓、比例与帧间一致性；
- 角色表情、器物磨损/火纹/使用状态没有进入生产 schema；
- 商业授权、训练来源与比赛参赛资格未系统核验。

## 2. 目标生产链

```text
需求 → 资产规格 → 风格圣经 → 参考锚点 → 提示词/变体矩阵 → 候选生成
→ 技术规范化 → 自动QA → 人工评审 → 返工或接受 → Cocos接入
→ 实际运行截图/视觉回归 → 授权与来源归档
```

### 2.1 四级资产

1. **场景级概念图**：决定构图、光源、色板与情绪；
2. **关键角色/器物标准图**：决定身份、比例、轮廓、材质与细节密度；
3. **组件与状态**：表情、磨损、火纹、选中、禁用、空态、错误态；
4. **动效与声音**：帧数、锚点、时长、触发条件与音频层级。

## 3. Task 0：建立风格圣经

**Files:**
- Create: `assets-source/furnace-fire/prompts/style-bible.json`
- Create: `assets-source/furnace-fire/prompts/README.md`
- Modify: `docs/design/2026-12-02-furnace-city-pixel-style-guide.md`

**Steps:**
1. 将现有“炉城·明亮田园像素风”升级为机器可读 `style-bible.json`：风格名、适用/不适用、色板、光源、描边、像素尺度、材质、构图、禁用元素。
2. 增加UI语义色、字体、间距、圆角、图标尺寸与动效token，确保素材与前端共享同一风格源。
3. 明确场景、角色、器物、UI、动画五类素材的细节密度与比例规则。
4. 每次风格变更升版本，旧版保留，不覆盖。

**Expected:** 生成脚本、提示词模板与设计文档引用同一版本化风格圣经。

## 4. Task 1：定义资产 schema

**Files:**
- Create: `assets-source/furnace-fire/prompts/asset-spec.schema.json`
- Create: `assets-source/furnace-fire/prompts/examples/light-hook.asset.json`
- Create: `scripts/validate-asset-spec.mjs`

**Steps:**
1. schema字段包括：`asset_id`、类别、名称、用途、角色/器物ID、视角、状态、帧数、原生尺寸、导出尺寸、锚点、安全区、色板、参考图、提示词模板、负面词版本、seed策略、模型、参数、授权、QA阈值。
2. 资产ID稳定且唯一；状态与变体分开，禁止用文件名表达全部语义。
3. 角色资产必须包含身份锚点与表情状态；器物必须包含完整/磨损/火纹/使用状态；动画必须包含帧率、锚点与循环方式。
4. validator拒绝缺失字段、非法尺寸、重复ID、未知状态与无授权记录资产。
5. 现有五件器物先各写一份示例规格，不生成图片。

**Expected:** 任意生成任务都能由一份机器可读规格驱动。

## 5. Task 2：建立提示词模板库

**Files:**
- Create: `assets-source/furnace-fire/prompts/templates/scene.md`
- Create: `assets-source/furnace-fire/prompts/templates/character.md`
- Create: `assets-source/furnace-fire/prompts/templates/ware.md`
- Create: `assets-source/furnace-fire/prompts/templates/ui.md`
- Create: `assets-source/furnace-fire/prompts/templates/animation.md`
- Create: `assets-source/furnace-fire/prompts/templates/result-theatre.md`
- Create: `assets-source/furnace-fire/prompts/negative-prompts.md`

**Steps:**
1. 每个模板固定八段：任务/用途、风格、故事、构图、视觉语法、细节规则、技术输出、验收。
2. 增加参考图/身份锚点、精确色值、光源方向、UI留白区、资产ID、视角、状态、帧数与切片规格。
3. 正面提示词描述“要什么”，负面词描述“禁止什么”；两者版本化。
4. 模板变量与 `asset-spec.schema.json` 一一对应，禁止手写后丢失规格。
5. 先做静态评审，不调用生图工具。

**Expected:** 同一种资产可由模板稳定复现，换主题只改规格与少量故事字段。

## 6. Task 3：建立变体矩阵

**Files:**
- Create: `assets-source/furnace-fire/prompts/variant-matrix.json`
- Create: `scripts/generate-variant-matrix.mjs`

**Steps:**
1. 定义基础资产、状态变体、稀有度变体、表情变体、动画变体与用途变体。
2. 每件器物至少包含：基础、磨损、火纹、交付使用；顾客至少包含：期待、满意、失望、熟悉。
3. 变体矩阵输出资产ID、父资产、差异字段、参考图、提示词模板、验收重点与是否进入当前P0。
4. 当前P0只允许关键场景、五件器物、主要顾客、结果剧场与必要UI；扩展内容进入P1/P2。
5. 矩阵确定后估算文件数、包体与生成成本，超预算先降级。

**Expected:** 批量生成有明确边界，不会无限扩张。

## 7. Task 4：生成与确定性规范化

**Files:**
- Modify: `scripts/generate-pixel-scene.py`
- Modify: `scripts/generate-mvp-formal-assets.py`
- Create: `scripts/normalize-generated-assets.py`
- Create: `scripts/build-asset-manifest.mjs`

**Steps:**
1. 生成脚本只接收资产规格与模板变量，不直接读取散落提示词文件。
2. 原始图保存到 `raw/`，原生像素图保存到 `native/`，引擎导出保存到 `export/`，预览保存到 `previews/`；任何目录都不覆盖旧文件。
3. 统一执行：透明背景处理、色板收敛、最近邻缩放、锚点对齐、切片、atlas/manifest生成。
4. 动画资产校验帧数、帧序、尺寸一致、锚点一致与循环首尾。
5. 生成 manifest 记录模型、seed、参数、模板版本、风格版本、源图哈希、导出哈希与授权状态。
6. runner路径通过配置或环境变量解析，移除特定用户目录硬编码。

**Expected:** 同一规格可重复生成；原始图与派生图分离；跨机器可复现。

## 8. Task 5：自动视觉QA

**Files:**
- Create: `scripts/validate-generated-assets.py`
- Create: `scripts/check-sprite-consistency.py`
- Create: `docs/validation/evidence/<批次>/qa-report.json`

**Steps:**
1. 技术QA：尺寸、模式、透明度、色板数量、边界透明、文件哈希、帧数、切片矩形、锚点。
2. 一致性QA：批次色差、轮廓稳定性、头身比/器物比例、细节密度、帧间闪动、背景残留。
3. 语义QA：检测文字、水印、UI、边框、第三方品牌与明显肢体/结构错误；无法确认时转人工。
4. 输出机器可读报告：pass/warn/fail、问题类型、资产ID、指标与建议动作。
5. fail资产禁止进入Cocos；warn资产必须人工签字后使用。

**Expected:** 技术问题在入库前自动拦截；一致性问题有量化依据。

## 9. Task 6：人工评审与返工闭环

**Files:**
- Create: `docs/validation/<批次>-asset-review.md`
- Create: `docs/validation/evidence/<批次>/contact-sheet.png`
- Create: `docs/validation/evidence/<批次>/review-record.json`

**Steps:**
1. 每个批次生成总接触表、单资产放大图、动画预览与灰度/色盲模拟图。
2. 评审维度：艺术方向、构图、身份、材质、细节密度、情绪、UI兼容、叙事表达。
3. 问题标记为 accept/revise/reject；revise必须记录原因、修改字段与复测日期。
4. 返工优先改参考图、模板或规格，不反复随机抽卡。
5. 只有全部P0资产accept或warn签批后才进入Cocos接入。

**Expected:** 每次返工有明确原因与可复现修改点。

## 10. Task 7：授权与来源留存

**Files:**
- Create: `assets-source/furnace-fire/licenses/ai-asset-providers.md`
- Create: `assets-source/furnace-fire/licenses/<provider>-terms-snapshot.md`
- Modify: `assets-source/asset-register.md`
- Modify: `docs/research/source-manifest.md`

**Steps:**
1. 逐平台核验：商业使用、比赛参赛、生成内容权利、训练来源披露、署名要求、再分发限制。
2. 保存条款URL、抓取日期、版本/哈希与关键段落；条款变化时重新核验。
3. 每个资产记录生成平台、模型、账号主体、提示词、seed、源图、哈希与授权状态。
4. 未核验资产标 `license:pending`，不得进入提交包。
5. 不使用第三方IP、角色、品牌、水印或来源不明参考图。

**Expected:** 提交包内每份AI素材都可追溯、可解释、可授权核查。

## 11. Task 8：Cocos接入与视觉回归

**Files:**
- Modify: `scripts/import-mvp-formal-assets.mjs`
- Modify: `game/assets/scripts/data/asset-manifest.ts`
- Modify: `game/assets/scripts/presentation/GrayboxView.ts`
- Create: `docs/validation/<批次>-asset-integration-validation.md`

**Steps:**
1. 只导入P0且QA通过的资产，保持资源与 `.meta` 成对。
2. 更新单一素材映射表，名称、角色、状态与资产ID一致。
3. 实际运行截图覆盖首屏、订单、炉具、战斗、Boss、结算、设置、图鉴。
4. 检查包体、解码、帧率、内存、音频与真机表现。
5. 同版本归档源图、manifest、QA、授权、构建产物与截图。

**Expected:** 素材技术通过不等于体验通过；实际运行与真机门禁全部留证。

## 12. 验收与降级

### 12.1 批次验收

- schema校验通过；
- 技术QA无fail；
- 一致性warn已人工签批；
- P0资产全部accept；
- 授权状态非pending；
- Cocos资源与 `.meta` 成对；
- 实际运行截图与视觉回归通过；
- 包体、性能与真机门禁通过。

### 12.2 降级顺序

1. 先减少装饰性场景与扩展角色；
2. 再减少非核心动画帧与表情变体；
3. 保留五件器物、主要顾客、关键结果剧场与战斗反馈；
4. 仍不压缩授权、真机、盲测与提交门禁。
