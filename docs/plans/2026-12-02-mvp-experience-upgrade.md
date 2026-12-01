---
title: MVP 体验升级实施计划
status: active
owner: AI
created: 2026-12-02
updated: 2026-12-02
source: 白热超载体验升级设计
tags: [plan, implementation, mvp, game-feel]
---

# MVP Experience Upgrade Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** 实现白热超载签名机制、扩容砖阵、强化打击感与 HUD，并保持全章节可通关。

**Architecture:** 纯 TS 内核负责超载状态、穿透、计分与事件；Cocos View 负责粒子、拖尾、震屏、HUD 与音效触发；运行时只做编排。

**Tech Stack:** TypeScript、Cocos Creator 3.8.8、Node test runner、抖音开发者工具。

---

### Task 1: 白热超载核心与测试

**Files:**
- Modify: `game/assets/scripts/core/simulation.ts`
- Modify: `tests/simulation.test.mjs`

**Step 1:** 新增测试：炉火积攒、满值触发 8 秒超载、穿透不反弹、得分 ×2、掉落率翻倍、结束清零、可再次触发、挡板中心命中加炉火。

**Step 2:** 运行测试确认失败。

**Step 3:** 实现 heat、overdriveTimer、OVEDRIVE_DURATION_SECONDS、穿透碰撞分支与事件 OVERDRIVE_START/END。

**Step 4:** 重跑测试。

### Task 2: 砖阵扩容与平衡

**Files:**
- Modify: `game/assets/scripts/core/simulation.ts`
- Modify: `tests/simulation.test.mjs`

**Step 1:** 普通订单调整为约 40–50 块，保留订单差异。

**Step 2:** 运行全订单通关测试，按结果调整砖量、超载收益与掉落。

**Step 3:** 保持 90/120 秒与全订单断言不降低。

### Task 3: Cocos 打击感与 HUD

**Files:**
- Modify: `game/assets/scripts/presentation/GrayboxView.ts`
- Modify: `game/assets/scripts/runtime/GrayboxGame.ts`
- Modify: `game/assets/scripts/services/douyin-platform.ts`
- Modify: `game/assets/scripts/data/text.ts`

**Step 1:** 实现砖块分层/裂纹、球拖尾、挡板金属层、粒子、震屏、连击弹字、拾取提示。

**Step 2:** HUD 增加炉火条、超载倒计时、主动增益时间、Boss HP 条。

**Step 3:** 增加挡板/拾取/超载/连击音效。

**Step 4:** Cocos 构建、TypeScript、抖音编译与模拟器截图验证。

### Task 4: 隔离综合评审

**Files:**
- Create: `reviews/20261202-mvp-comprehensive/plan.md`
- Create: `reviews/20261202-mvp-comprehensive/review.md`

**Step 1:** 汇总当前版本、玩法、界面、道具、剧情、目标与证据。

**Step 2:** 派隔离评审子 Agent，只读评审并附文件:行号与实测证据。

**Step 3:** 派复评子 Agent 复核定级与结论。

### Task 5: 修改、终评与归档

**Files:**
- Modify: 按评审意见确定
- Create: `docs/validation/2026-12-02-mvp-release-candidate-validation.md`

**Step 1:** 按复评通过的 P0/P1 修改并回归。

**Step 2:** 独立终评，必要时迭代。

**Step 3:** 更新 STATUS、INDEX、任务板、决策、风险、验证与归档清单。
