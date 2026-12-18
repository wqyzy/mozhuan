---
title: 《炉火不熄》视觉系统重构启动计划
status: active
owner: AI
created: 2026-12-09
updated: 2026-12-09
source: 用户批准启动视觉系统重构；当前 rc.10 代码、截图与视觉系统专项计划审计
tags: [plan, furnace-fire, visual-system, ui, activation]
---

# 《炉火不熄》视觉系统重构启动计划

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** 在保留 rc.10 功能基线的前提下，先通过真实尺寸样张收敛视觉方向，再统一设计 token、组件与页面模板，修复战斗比例与关键页面审美问题。

**Architecture:** 本轮只修改设计预览、验证证据与计划文档，不修改 Cocos 场景、Prefab、动画或 `.meta`。样张使用现有正式素材重排，战斗样张包含修正后的球、砖块、核心比例。方向经用户确认后，才进入 Presentation 层组件化改造。

**Tech Stack:** HTML/CSS 真实尺寸样张、Chrome headless/CDP 截图、Python/Pillow 接触表、Cocos Creator 3.8.8、TypeScript strict、Node 测试。

---

## 1. 当前基线

- 功能基线：`v0.1.0-rc.10-scene-orders-final`。
- 工作树：`D:/ccproject/douyin-minigame-competition-mvp`，分支 `feature/mvp-framework`。
- 当前自动回归：121/121 通过；架构、Cocos 兼容与 MVP 工作区 validator 通过。
- 当前问题：主页、订单与图鉴页面缺乏统一布局语言；文字框与按钮随意堆叠；战斗球视觉直径 36、砖块 30×19、核心 96×72，比例与轮廓需要重新设计。
- 既有专项方案：[视觉系统与组件实施计划](2026-12-05-furnace-fire-visual-system.md)。

## 2. 本轮边界

### 必做

1. 保存当前视觉基线与问题清单。
2. 制作 A/B/E 三套方向，每套覆盖首屏、订单选择、战斗峰值、结算交付四页。
3. 输出 720×1280 设计稿与 1440×2560 导出图。
4. 按信息层级、布局、色彩、字体、素材一致性、可读性与完成度进行 QA。
5. 战斗样张必须体现更小的球、更清楚的砖块与有识别度的核心，不接受大方块核心。
6. 样张阶段不批量生成新美术，不修改游戏运行时代码。

### 不做

- 不自动提交或推送 Git。
- 不删除、迁移或覆盖现有素材。
- 不把 HTML 样张当作 Cocos 实际运行证据。
- 不在方向未确认前规模化改页面。

## 3. Task 1：建立视觉基线与问题清单

**Files:**

- Create: `docs/validation/evidence/2026-12-09-visual-system-baseline/README.md`
- Create: `docs/validation/evidence/2026-12-09-visual-system-baseline/issues.json`

**Steps:**

1. 引用 rc.10 的 26 张 Web 截图与抖音 IDE 截图作为升级前基线。
2. 记录主页、订单、图鉴、战斗、结算的布局、颜色、文字与比例问题。
3. 标注问题来源：用户反馈、代码常量、实际运行截图。
4. 保存当前功能基线版本号与复验结果。

**Expected:** 每个问题都有证据位置、影响与修复阶段，后续视觉回归可回溯。

## 4. Task 2：制作 A/B/E 真实尺寸样张

**Files:**

- Create: `docs/design/previews/2026-12-09-visual-direction/index.html`
- Create: `scripts/render-visual-direction.mjs`
- Create: `docs/design/previews/2026-12-09-visual-direction/A-*.png`
- Create: `docs/design/previews/2026-12-09-visual-direction/B-*.png`
- Create: `docs/design/previews/2026-12-09-visual-direction/E-*.png`

**Steps:**

1. 使用同一套真实文案、真实素材与安全区制作三套方向：
   - A：精致像素，强调资产复用与统一像素 UI。
   - B：故事书插画 + 像素 UI，强调情绪与交付感。
   - E：现代扁平 + 东方纹样，强调 UI 可读性与信息层级。
2. 每套制作首屏、订单选择、战斗峰值、结算交付四页。
3. 主页采用单一主 CTA、固定底部模块坞与明确的信息分区。
4. 订单页采用统一卡片槽位：器物、顾客、打法标签、状态、收益与主 CTA。
5. 图鉴问题纳入组件约束：25 件器物使用可读网格与详情面板，不再把长文案塞进小按钮。
6. 战斗样张采用球直径约 24、砖块约 36×24、圆形/炉心核心的统一比例研究。
7. 使用本地字体与现有素材，不访问外部网络。
8. 通过 Chrome CDP 以 720×1280、DPR 2 导出 1440×2560 PNG。

**Expected:** 12 张样张可真实比较布局、色彩、字体、素材与战斗比例。

## 5. Task 3：视觉 QA 与方向收敛

**Files:**

- Create: `docs/validation/2026-12-09-visual-direction-review.md`
- Create: `docs/design/previews/2026-12-09-visual-direction/contact-sheet-*.png`

**Steps:**

1. 生成每套方向的两页接触表与总对比表。
2. 检查文字截断、主 CTA 混淆、按钮重叠、安全区、核心可追踪性与素材一致性。
3. 按 10 分制记录信息层级、布局、色彩、字体、素材一致性、战斗可读性与完成度。
4. 输出推荐主方向与备选，但不代替用户最终选择。
5. 用户确认后，更新视觉系统专项计划为 active，并进入 token/组件任务。

**Expected:** 用户能基于真实样张选择主方向，而不是基于口头描述。

## 6. Task 4：方向确认后的实施顺序

1. 建立 primitive → semantic → component 三层 token。
2. 建立 Screen、Panel、Button、Label、Card、ProgressBar、Dialog 组件。
3. 先迁移首屏、订单、战斗、结算，再迁移图鉴、设置、过场与错误页。
4. 修复战斗视觉比例与核心轮廓；碰撞半径变更必须单独跑可解性测试。
5. 每页迁移后运行文本布局检查、截图 diff、121+ 测试、架构、Cocos 兼容、TypeScript 与构建。
6. 真机与 5 人盲测在视觉改造后执行，不用模拟器截图替代。

## 7. 验证命令

```bash
node --import ./tests/register-ts-loader.mjs --test tests/*.test.mjs
node scripts/check-architecture.mjs
node scripts/check-cocos-compat.mjs
node scripts/render-visual-direction.mjs
python scripts/build-visual-contact-sheets.py
powershell.exe -NoProfile -File scripts/validate-workspace.ps1
```

## 8. 回滚与提交纪律

- 当前分支保持 `feature/mvp-framework`，不创建或切换分支。
- 样张与证据文件独立保存，不覆盖 rc.10 归档。
- Git 提交需用户单独授权，本轮不自动提交。
- 方向未确认前，不修改运行时代码或 Cocos 资产。
