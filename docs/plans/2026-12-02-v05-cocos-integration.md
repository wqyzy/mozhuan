---
title: v0.5 素材接入 Cocos 灰盒实施计划
status: active
owner: AI
created: 2026-12-02
updated: 2026-12-02
source: 用户 v0.5 素材交付与 Cocos 灰盒接入任务
tags: [plan, v0.5, cocos, integration]
---

# v0.5 素材接入 Cocos 灰盒实施计划

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** 将 v0.5 全套素材与规则接入《炉火不熄》Cocos 灰盒，形成可验证的 v0.5 可玩版本，并编写玩家游戏说明。

**Architecture:** 保留纯 TS 模拟内核、Cocos 表现层、平台服务、配置与存档分层。v0.5 素材统一导入 resources/v0.5，AssetCatalog 负责加载；核心新增每日三选一、五级订单、炼器核心、回弹砖、手动改炉与图鉴奖励；View 使用新精灵/动画/UI/背景；音频适配器使用新 MP3。

**Tech Stack:** Cocos Creator 3.8.8、TypeScript strict、Node 测试、抖音 bytedance-mini-game。

---

## Task 1：导入 v0.5 素材与生成资源清单

**Files:**
- Create: scripts/import-v05-assets.mjs
- Create: scripts/validate-v05-assets.mjs
- Create: game/assets/resources/v0.5/asset-manifest.json
- Modify: game/assets/scripts/data/asset-manifest.ts

**Steps:**
1. 从主项目 v0.5 engine-ready-manifest 复制 PNG/JPG/MP3/OTF 到 game/assets/resources/v0.5，保持分类目录。
2. 排除 legacy-v1、source、previews、WAV 源文件与 deprecated 文件。
3. 生成 SHA-256 清单与 Cocos 资源路径映射。
4. Cocos 构建一次生成 .meta，提交资源与 .meta。
5. 运行 validate-v05-assets.mjs，确认文件数、哈希、尺寸与音频签名。

## Task 2：v0.5 核心模拟

**Files:**
- Modify: game/assets/scripts/core/model.ts
- Modify: game/assets/scripts/core/content.ts
- Modify: game/assets/scripts/core/simulation.ts
- Modify: tests/simulation.test.mjs

**Steps:**
1. 新增订单稀有度、每日三单生成、炼器核心、回弹砖、核心 HP、皮肤奖励状态。
2. 普通/精良/稀有/史诗/神话使用 260/300/340/380/420 可破砖，核心 20/25/30/36/42 HP。
3. 核心 HP 归零胜利；小铜钟保留 12 护盾 → BossIntro → 核心。
4. 回弹砖不可碎、不计分母、按法线反弹；核心至少 4 入口。
5. 改炉卡核心 ≤50% 触发，必须手动点击，无倒计时。
6. 保留 4 炉具、基础上元灯器第 4 卡、白热超载与多球规则。
7. 新增确定性每日订单、核心胜利、回弹砖、手动选择、五级数量测试。

## Task 3：v0.5 存档与经济

**Files:**
- Modify: game/assets/scripts/core/save.ts
- Modify: tests/content-save.test.mjs

**Steps:**
1. 存档 schema 升版本，新增 dayNumber、dailyOffers、selectedDailyOrder、pendingSettlement、codex 25 格、套装奖励、皮肤选择。
2. Checkout 幂等：重复点击不重复加钱、不重复跳日。
3. 失败半价、粗品、焦痕；成功核心击破才增加套装进度。
4. 重启恢复 pendingSettlement，不保存半局物理状态。
5. 新增跳日、幂等、图鉴套装与皮肤奖励测试。

## Task 4：v0.5 View/UI/动画

**Files:**
- Modify: game/assets/scripts/presentation/AssetCatalog.ts
- Modify: game/assets/scripts/presentation/GrayboxView.ts
- Modify: game/assets/scripts/data/text.ts

**Steps:**
1. AssetCatalog 加载 v0.5 精灵表、逐帧、UI、背景、字体；保留 P0 回退。
2. 新增每日三选一、置办炉具明亮面板、官模选阵、图鉴套装奖励、玩家说明页。
3. 战斗使用 v0.5 余火珠、老火钳、砖块、核心、回弹砖、护盾与器坯。
4. 老火钳按 collision.json 只让黄铜条参与碰撞；皮肤只换外观。
5. 实现 4 帧顿帧、震屏、闪白、碎片、球挤压、拖尾、400ms 终结慢镜；设置可减弱。
6. 260+ 砖块使用对象池与图集/纹理复用，HUD 显示核心 HP、料砖、炉热、余火。
7. 手动改炉页不显示倒计时，不自动选择。

## Task 5：v0.5 音频

**Files:**
- Modify: game/assets/scripts/services/douyin-platform.ts
- Modify: game/assets/scripts/data/audio-paths.ts

**Steps:**
1. 从 v0.5 .meta 生成 UUID 音频路径映射。
2. 映射碰撞、料砖、夹灰、火眼、回弹、核心受击/击破、白热、UI 与新 BGM。
3. 保留 Web Audio 回退、静音、后台停止/恢复与单实例 BGM。
4. 验证 10 个 MP3 非空、签名、时长与循环元数据。

## Task 6：运行时接入与玩家说明

**Files:**
- Modify: game/assets/scripts/runtime/GrayboxGame.ts
- Modify: game/assets/scripts/presentation/ViewCommand.ts
- Create: docs/design/game-guide-v0.5.md

**Steps:**
1. 初始化加载 v0.5 素材，首屏进入每日三选一。
2. 串联订单、炉具、布局、战斗、手动改炉、Boss、结算、Checkout、次日。
3. 新增“玩法说明”入口与页面，分三块：目标、操作、元素。
4. 玩家说明用一句话规则 + 图标示例，不堆术语。
5. Debug 自动化接口同步 v0.5；Release 构建期剔除。

## Task 7：分包整理（待用户批准目录调整）

**Files:**
- Create: scripts/migrate-v05-asset-bundles.mjs
- Create: scripts/configure-v05-subpackages.mjs
- Modify: scripts/check-package-size.mjs

**Steps:**
1. 用户批准后，将 game/assets/resources/v0.5 移到 game/assets/v05，将 p0 移到 game/assets/p0。
2. 两个目录 .meta 标记为 Asset Bundle，名称 v05 / p0。
3. AssetCatalog 优先加载 v05 bundle，失败回退 resources。
4. 构建后写入 game.json subpackages。
5. 复验主包 ≤4MB、总包 ≤20MB、运行时资源加载。

## Task 8：构建、截图与验收

**Steps:**
1. Node 全量测试、架构、Cocos 兼容、TypeScript、素材哈希门禁。
2. Cocos Debug/Release 构建，抖音编译。
3. 真实运行截图：每日三单、工具选择、260 砖战斗、手动改炉、Boss、核心终结、结算、图鉴、说明页。
4. 检查碰撞边、260+ 砖块可读性、三套皮肤、UI 对比、按钮热区、音频与包体。
5. 记录 Release 大小、SHA-256、AppID、自动化 API 缺席。
6. 更新 STATUS、decision-log、验证报告与任务板。

## 验收命令

- node --import ./tests/register-ts-loader.mjs --test tests/*.test.mjs
- node scripts/check-architecture.mjs
- node scripts/check-cocos-compat.mjs
- node scripts/validate-v05-assets.mjs
- Cocos TypeScript tsc -p game/tsconfig.json
- Cocos Debug/Release build + 抖音 simulator-compile
