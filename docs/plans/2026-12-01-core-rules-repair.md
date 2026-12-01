---
title: 核心规则修复实施计划
status: active
owner: AI
created: 2026-12-01
updated: 2026-12-01
source: 核心规则修复设计与用户确认
tags: [plan, gameplay, rules, mvp]
---

# Core Rules Repair Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** 修复 MVP 多球扣血、掉落与增益规则，并保持既有 5 订单 + Boss 可玩。

**Architecture:** 只扩展纯 TS 模拟内核与快照数据；Cocos 表现层暂不改。所有规则先用 Node 回归测试锁定，再实现最小修复。

**Tech Stack:** TypeScript、Node test runner、Cocos Creator 3.8.8、抖音开发者工具。

---

### Task 1: 多球、余火、重生与连击测试

**Files:**
- Modify: `tests/simulation.test.mjs`
- Test: `tests/simulation.test.mjs`

**Step 1:** 新增测试：2 球时销毁 1 球，余火/连击不变且无 BALL_LOST；最后 1 球销毁才扣 1 余火、连击降 1、产生 1 次 BALL_LOST；0.8 秒后重生 1 球；炭屏只在最后球丢失时消耗。

**Step 2:** 运行 `node --import ./tests/register-ts-loader.mjs --test tests/simulation.test.mjs`，确认新测试失败。

**Step 3:** 在 `simulation.ts` 增加 respawnTimer，修改 loseBall：单球只销毁；最后球才扣余火/护盾/连击/事件；updateActiveTick 处理重生倒计时。

**Step 4:** 重跑测试，确认通过。

### Task 2: 掉落保底、容量与寿命测试

**Files:**
- Modify: `tests/simulation.test.mjs`
- Modify: `game/assets/scripts/core/simulation.ts`

**Step 1:** 新增测试：连续 6 块必掉；场上 2 个时第 3 个不覆盖；落物 10 秒过期；火眼必掉；官模无掉落。

**Step 2:** 运行测试，确认失败。

**Step 3:** 增加 dropPity、DROP_TTL_SECONDS；spawnDrop 满额直接返回；updateDrops 处理 TTL。

**Step 4:** 重跑测试，确认通过。

### Task 3: 增益持续时间、暂停与快照测试

**Files:**
- Modify: `tests/simulation.test.mjs`
- Modify: `game/assets/scripts/core/simulation.ts`

**Step 1:** 新增测试：淬水 8 秒、长钳 10 秒、炭屏 12 秒；重复拾取刷新；Choice/BossIntro 暂停；snapshot.activeBuffs 数值正确。

**Step 2:** 运行测试，确认失败。

**Step 3:** 增加 shieldTimer，统一限时增益字段；snapshot 输出 activeBuffs；确保只在 Playing/Boss 推进计时。

**Step 4:** 重跑测试，确认通过。

### Task 4: 全量回归与模拟器验证

**Files:**
- Modify: `docs/design/game-design/versions/v0.4/mechanics.md`
- Modify: `docs/design/game-design/versions/v0.4/data-contracts.md`
- Create: `docs/validation/2026-12-01-core-rules-repair-validation.md`

**Step 1:** 运行 55+ 全量测试、架构、Cocos 兼容、TypeScript、Release 构建、抖音编译。

**Step 2:** 用自动化探针回归 5 订单 + Boss，确认章节可完成。

**Step 3:** 更新机制契约、验证记录、STATUS 与任务板。

**Step 4:** 提交并推送。
