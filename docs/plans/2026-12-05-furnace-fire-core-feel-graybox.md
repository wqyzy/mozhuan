---
title: 《炉火不熄》核心爽感灰盒实施计划
status: draft
owner: AI
created: 2026-12-05
updated: 2026-12-06
source: 系统升级决策包与核心循环模拟审计
tags: [plan, furnace-fire, gameplay, graybox, core-feel]
---

# 《炉火不熄》核心爽感灰盒实施计划

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.
> **执行前置：** 用户已确认保留订单+打砖块+击核骨架、采用推荐混合版、保留260–420块砖并只降低超载频率、全订单失败练习重打，以及多球覆盖/连锁反弹/精准击核三种打法命题。本计划当前为 `draft`，不是已批准实施需求。

**Goal:** 在不改引擎、不批量生产美术的前提下，用可复现灰盒验证“首胜—变数—高潮—收束”的单局节奏，解决超载过密、品质饱和、难度不稳定和失败出口弱的问题。

**Architecture:** 保留纯 TypeScript 模拟内核、Cocos 表现层、平台服务、配置与存档分层。新增核心feel配置与回合指标，v0.5订单使用实验性节奏/品质函数，旧v0.4契约保持兼容；Runtime只负责把指标与按钮意图接到View。

**Tech Stack:** Cocos Creator 3.8.8、TypeScript strict、Node `node:test`、抖音 bytedance-minigame。

---

## 0. 执行边界

### 必做

- 先记录旧版机器人基线，再改数值；
- 每个实验保留配置快照与可复现命令；
- 旧版 `calculateQuality` 与旧订单测试不回归；
- 新逻辑必须确定性、可测试、无 Cocos/tt 依赖；
- 改动后运行完整测试、架构门禁、Cocos兼容门禁；
- 真人与真机验证未完成前，不宣称“留存提升”。

### 不做

- 不批量生成或替换美术；
- 不重写状态机主流程；
- 不引入后端、广告、支付或运行时LLM；
- 不在本计划中自动提交Git；提交需用户单独授权；
- 不把机器人结果当真人通关率。

## 1. 基线指标与实验假设

### 1.1 当前基线

来自25个v0.5订单的完美追踪机器人：

- 22单通关、3单失败；
- 所有通关单均为神品；
- 每局3–11次超载，部分高阶局近88秒处于超载；
- 最大连击普遍240–466，连击项长期饱和；
- 通关用时51–193秒，难度与稀有度不完全单调。

### 1.2 灰盒目标（待真人验证）

| 指标 | 旧版问题 | 实验通过线 |
|---|---|---|
| 首次有效反馈 | 砖块密集但首胜不清晰 | 机器人首次碎砖≤10秒；真人≥4/5有明确正向反应 |
| 超载次数 | 3–11次，峰值常态 | 普通单1次，高阶单≤2次；不连续触发 |
| 神品率 | 完美机器人100% | 完美机器人不再100%神品；良/精/神均有可解释样本 |
| 单局时长 | 51–193秒 | 中位数60–90秒，P90≤120秒 |
| 失败重开 | 失败后直接跳日 | 所有订单失败后10秒内可发起练习重打，不推进游戏日、不发奖励、不写图鉴 |
| 打法可读性 | 三单主要是数值差异 | 每日三单覆盖多球/连锁/精准三种命题；订单卡推荐打法，炉具高亮对应流派但允许自由组合 |

> 这些通过线是内部实验门槛，不是比赛官方评分，也不是最终留存结论。

## 2. Task 0：建立可复现机器人基线

**Files:**
- Create: `scripts/simulate-v05-orders.mjs`
- Create: `docs/validation/evidence/2026-12-05-core-feel-baseline/README.md`
- Create: `docs/validation/evidence/2026-12-05-core-feel-baseline/baseline.json`

**Steps:**
1. 脚本读取 `V05_ORDERS`、`TOOLS`、`RoundSimulation`，对25单分别运行“追踪最低球 + 改炉选第一张 + 跑到硬超时”的确定性策略。
2. 每单记录：结果、用时、余火、最大连击、超载开始/结束时间、首次碎砖时间、首次超载时间、品质、失败原因。
3. 输出JSON与一张汇总表，不写入游戏存档。
4. 使用固定seed `core-feel-baseline-v1`，重复运行两次并比较JSON完全一致。
5. 在证据目录写入命令、环境、日期与已知限制。

**验证命令：**
```bash
node --import ./tests/register-ts-loader.mjs scripts/simulate-v05-orders.mjs --seed core-feel-baseline-v1 --out docs/validation/evidence/2026-12-05-core-feel-baseline/baseline.json
```

**Expected:** 脚本退出码0；两次输出哈希一致；25单均有记录。

## 3. Task 1：新增回合feel指标

**Files:**
- Modify: `game/assets/scripts/core/simulation.ts`
- Modify: `tests/simulation.test.mjs`
- Create: `tests/core-feel-metrics.test.mjs`

**Steps:**
1. 在 `SimulationSnapshot` 增加只读指标：`firstBreakMs`、`firstOverdriveMs`、`overdriveStartCount`、`overdriveTotalMs`、`peakComboMs`、`failureReason`。
2. 在 `GameEvent` 增加 `FEEL_MILESTONE`，milestone限定为 `first-break`、`first-overdrive`、`core-phase`、`round-end`。
3. 所有计时器使用模拟内 `elapsedMs`，禁止 `Date.now()`，保证确定性。
4. `startRound()` 重置指标；`RETURN_TO_SHOP` 不泄漏上一局数据。
5. 编写测试：固定seed下指标稳定；Choice/BossIntro暂停时计时不前进；失败原因可区分“余火归零/硬超时”。

**验证：**
```bash
node --import ./tests/register-ts-loader.mjs --test tests/core-feel-metrics.test.mjs tests/simulation.test.mjs
```

**Expected:** 新测试通过；现有104项测试不回归。

## 4. Task 2：保留砖块规模，建立节奏与入口验收

> 用户已于 2026-12-06 确认：保留 260–420 块砖，只降低超载频率。本 Task 不减少砖块总数；任何砖数削减需重新征得用户同意。

**Files:**
- Modify: `game/assets/scripts/core/content.ts`
- Modify: `game/assets/scripts/core/simulation.ts`
- Modify: `tests/simulation.test.mjs`
- Create: `tests/core-feel-rhythm.test.mjs`

**Steps:**
1. 新增 `V05_FEEL_CONFIG`，只配置 `overdriveBudget`、`overdriveCooldownMs`、`softLimit`、`hardLimit` 与节奏指标；`brickCount` 继续读取现有 `RARITY_CONFIG` 的 260–420。
2. 不改变砖阵生成数量；先记录首次碎砖、首次超载、核心入口、超载时机与击核收束等指标。
3. 保留回弹砖、火眼、夹灰与Boss护盾的语义，不改变碰撞规则。
4. 测试：各稀有度砖数与现行配置一致；核心至少4个入口；普通单首次碎砖≤10秒；所有订单仍可在硬超时内完成。
5. 若真人反馈仍因砖块过多影响可读性，只输出“砖数削减候选”，不直接实施。

**Expected:** 砖块规模不回归；节奏指标可量化；旧版非v05订单完全不变。

## 5. Task 3：白热超载改为稀缺峰值

**Files:**
- Modify: `game/assets/scripts/core/simulation.ts`
- Modify: `tests/simulation.test.mjs`
- Create: `tests/core-feel-overdrive.test.mjs`

**Steps:**
1. 新增每局 `overdriveBudget` 与 `overdriveCooldownMs`；普通单预算1，高阶单预算2，具体值由实验配置决定。
2. 只有满足“已发生首次有效碎砖 + 当前波次进入高潮 + 预算未用尽”时才允许启动超载。
3. 超载期间禁止再次蓄热；结束后进入至少12秒冷却，避免连续触发。
4. 超载开始/结束必须对应明确的画面与音效事件，Runtime不得自行创造额外触发。
5. 测试：普通单完美机器人超载次数≤1；高阶单≤2；冷却期热量满也不触发；Choice/BossIntro暂停超载剩余时间。

**Expected:** 超载从常驻状态变为可记忆峰值；旧版独立超载单元测试通过或迁移到新配置。

## 6. Task 4：重做v0.5品质归因

**Files:**
- Modify: `game/assets/scripts/core/model.ts`
- Modify: `game/assets/scripts/core/simulation.ts`
- Modify: `game/assets/scripts/data/text.ts`
- Modify: `tests/simulation.test.mjs`
- Create: `tests/core-feel-quality.test.mjs`

**Steps:**
1. 保留旧 `calculateQuality` 作为v0.4兼容入口；新增 `calculateV05Quality`，只在 `isV05Order(order)` 时调用。
2. 新函数输入限定为玩家可理解的3项：`coreDefeated`、`fireLeftRatio`、`rhythmScore`；不再把无限增长的 `maxCombo` 直接换算成20分。
3. `rhythmScore` 由“超载利用率 + 击核收束”组成：超载是否打出有效砖/核心伤害，以及是否把超载、关键卡与最后一波留给核心/收束阶段。
4. 品质结果必须返回2–3条可读归因，例如“核心击破”“余火充足”“超载利用率高”“击核收束完整”，禁止只显示分数。
5. 失败仍锁定粗品与半价，保持经济安全；速度不直接计入品质，只在同品质内比较。
6. 测试：完美机器人不再100%神品；不同超载时机产生不同归因；旧v0.4质量公式与阈值测试不变；无效数值仍安全降级。

**Expected:** 良/精/神有稳定空间，玩家能说出“为什么是这个品质”。

## 7. Task 5：失败后练习重打

> 用户已于 2026-12-06 确认：所有订单失败后均可练习重打；练习局不推进游戏日、不发奖励、不写图鉴。

**Files:**
- Modify: `game/assets/scripts/core/state-machine.ts`
- Modify: `game/assets/scripts/core/simulation.ts`
- Modify: `game/assets/scripts/runtime/GrayboxGame.ts`
- Modify: `game/assets/scripts/presentation/ViewCommand.ts`
- Modify: `game/assets/scripts/presentation/GrayboxView.ts`
- Modify: `tests/simulation.test.mjs`
- Create: `tests/core-feel-replay.test.mjs`

**Steps:**
1. 新增 `REPLAY_PRACTICE` 命令，仅允许从 `FailSettlement` 发起；重新创建同一订单、同一seed、同一炉具的练习局。
2. 练习局使用新的运行时 `roundId`，但 `isPractice=true`，不调用 `queueSettlement`、不推进 `dayNumber`、不发奖励、不写图鉴。
3. 练习局结算显示“练习完成/练习失败”，主按钮为“返回今日订单”或“再次练习”，不出现“结账并前往第二日”。
4. 正常结算仍走 `queueSettlement → checkout`，经济与幂等规则不变。
5. 测试：练习重打不改变金币、日数、图鉴、订单锁定；重复点击不会创建多个pending；正常失败结算仍可 checkout。

**Expected:** 玩家失败后1–2秒内可重开，同时不存在刷奖励漏洞。

## 8. Task 6：每日三单升级为三种打法命题

> 用户已于 2026-12-06 确认：每日三单改为多球覆盖/连锁反弹/精准击核三种打法命题；订单卡推荐打法，炉具高亮对应流派，但允许自由组合。

**Files:**
- Modify: `game/assets/scripts/core/content.ts`
- Modify: `game/assets/scripts/runtime/GrayboxGame.ts`
- Modify: `game/assets/scripts/presentation/GrayboxView.ts`
- Modify: `game/assets/scripts/data/text.ts`
- Modify: `tests/content-save.test.mjs`
- Create: `tests/core-feel-build-tags.test.mjs`

**Steps:**
1. 为v0.5订单增加 `buildTag: "multi-ball" | "chain" | "precision"`，先映射到现有五件器物与炉具能力，不新增战斗规则。
2. `generateDailyOffers` 在可能的情况下保证三单包含三种不同tag；若池不足则保持确定性降级，不破坏唯一性。
3. 订单卡显示“多球覆盖/连锁反弹/精准击核”之一，并用一句短文案说明推荐打法。
4. 炉具选择页高亮与订单tag匹配的炉具，但允许玩家自由选择。
5. 测试：三单tag覆盖；seed确定；旧存档缺少字段时按订单ID推导默认tag；不重复offer。

**Expected:** 玩家在接单前就能理解“今天这单要怎么打”，而不是只比较砖数与价格。

## 9. Task 7： Runtime 与 View 接入feel事件

**Files:**
- Modify: `game/assets/scripts/runtime/GrayboxGame.ts`
- Modify: `game/assets/scripts/presentation/GrayboxView.ts`
- Modify: `game/assets/scripts/data/text.ts`

**Steps:**
1. Runtime 仅消费模拟事件与 snapshot，不自行计算超载、品质或节奏门槛。
2. View 为 `first-break`、`first-overdrive`、`core-phase`、`round-end` 增加层级化反馈：短文案、粒子、震屏、闪白、慢镜最多叠加两层，避免特效噪声。
3. 结算页先显示“品质 + 2–3条归因 + 交付后果”，再显示价格与图鉴；练习重打按钮与正常结账按钮在颜色和形状上区分。
4. 所有新增文案进入 `MVP_TEXT`，禁止在 View 中硬编码长文本。
5. 若 `reducedEffects` 开启，关闭震屏与慢镜，保留文字和静态状态反馈。

**Expected:** 玩家能清晰感知首胜、稀缺高潮与收束；减少“一直在闪但不知道发生了什么”的反馈。

## 10. Task 8：机器人回归与真人灰盒验收

**Files:**
- Create: `docs/validation/2026-12-05-core-feel-graybox-validation.md`
- Create: `docs/validation/evidence/2026-12-05-core-feel-graybox/`
- Modify: `docs/design/mvp-hypotheses.md`

**Steps:**
1. 运行完整自动测试、架构门禁、Cocos兼容门禁。
2. 使用 Task 0 脚本对新版25单重新运行，输出 `after.json`，与 `baseline.json` 对比。
3. 逐单人工检查：首次碎砖、超载次数、品质归因、失败原因、练习重打入口。
4. 导出抖音 IDE 截图：每日订单、炉具选择、战斗首胜、超载峰值、成功结算、失败结算、练习重打。
5. 按 [5人盲测协议](../../deep-research-reports/2026-12-05-ai-game-upgrade-78b3/playtest-protocol.md) 记录首爽点、超载次数、神品率、失败重开与次日意愿。
6. 将结果回写 H01–H16 对应假设；未通过项进入修复清单，不直接扩内容。

**验证命令：**
```bash
node --import ./tests/register-ts-loader.mjs --test tests/*.test.mjs
node scripts/check-architecture.mjs
node scripts/check-cocos-compat.mjs
node --import ./tests/register-ts-loader.mjs scripts/simulate-v05-orders.mjs --seed core-feel-after-v1 --out docs/validation/evidence/2026-12-05-core-feel-graybox/after.json
```

**Expected:** 104项以上测试通过；门禁通过；25单指标可对比；截图与盲测证据齐全。

## 11. 回滚点

- 每个Task独立提交需用户授权；未授权时至少保留改动前文件副本与配置快照。
- 若新版机器人不可通关、品质仍饱和或真人首爽点下降，立即回退到 `core-feel-baseline-v1` 对应配置。
- 回滚后重新运行完整测试、构建与冒烟，不保留半套配置。
