---
title: P01 开场二三幕标题自身上浮缺陷修复验证
status: active
owner: AI
created: 2026-12-15
updated: 2026-12-15
source: 用户实机反馈（开场第二、三幕标题文字会自己上浮变化）
tags: [validation, intro, p01, bugfix, ui]
---

# P01 开场二三幕标题自身上浮缺陷修复验证

## 1. 问题与现象

- 用户反馈：P01 开场第二、三幕的标题文字（“天生奇宝 · 余火球”“第一处委托 · 灯市街”）会自己持续上浮，飘出标题面板。
- 现象特征：仅第二、三幕出现，第一幕“炉火不熄”不受影响。

## 2. 根因

- 位置：`game/assets/scripts/presentation/GrayboxView.ts` 的 `updateIntro`。
- 原始代码：`if (this.introTitle) this.introTitle.node.setPosition(0, this.introTitle.node.position.y + dt * 2, 0);`
- 机制：每一帧把标题节点的 y 累加 `dt * 2`（`dt` 为 `tick` 传入的 `step`，上限 0.05 秒，约 6 像素/秒），且运行期间从不复位。
- 命中范围：`introTitle` 只在第二幕（scene 1）与第三幕（scene 2）赋值；第一幕（scene 0）标题由独立模块 `FlameTitle` 绘制，故只有二三幕会持续上浮。
- 该逻辑自 `ca2141b`（2026-12-11 提交）起存在，属于长期潜伏缺陷。

## 3. 修复

- 删除 `updateIntro` 中的逐帧位移；第二、三幕标题改为固定在设计位置（第二幕 y=390、第三幕 y=235）。
- 移除随该逻辑失效的私有字段 `introTitle` 及两处赋值、`finishIntro` 中的置空。
- 共 5 处改动：删字段、删位移、scene1/scene2 两处 `makeLabel` 去掉赋值、`finishIntro` 去置空。
- 未新增色值、未改动布局、字号、文案或第一幕动效。

## 4. 验证

### 4.1 修复前（缺陷复现）

| 幕 | 标题 | 起始 y | 3 秒后 y | 位移 |
|---|---|---:|---:|---:|
| 第二幕 | 天生奇宝 · 余火球 | 392.40 | 398.93 | **+6.53 px** |
| 第三幕 | 第一处委托 · 灯市街 | 237.36 | 243.93 | **+6.56 px** |

### 4.2 修复后

| 幕 | 标题 | 起始 y | 3 秒后 y | 位移 |
|---|---|---:|---:|---:|
| 第二幕 | 天生奇宝 · 余火球 | 390 | 390 | **0 px** |
| 第三幕 | 第一处委托 · 灯市街 | 235 | 235 | **0 px** |

### 4.3 方式与工具

- Cocos Creator 3.8.8 重新构建 `web-mobile`（debug），`build Task (web-mobile) Finished in (1 min 14 s)`，退出码 36（项目既有提示）。
- 本机无头 Chrome，视口 390×844、DPR 2，驱动真实三幕流程，逐帧读取标题 Label 节点的世界 y；两种构建对比。
- console error 0、exception 0。

### 4.4 静态门禁

| 检查 | 结果 |
|---|---|
| 全量测试 | 287/300（13 项为既有素材/旧断言失败，与本次无关） |
| 架构检查 | 通过 |
| Cocos 兼容检查 | 通过 |
| UI 规格检查 | 通过 |

## 5. 证据

- 对照数据：`evidence/2026-12-15-intro-title-drift/before/verify.json`（修复前）、`evidence/2026-12-15-intro-title-drift/after/verify.json`（修复后）。
- 修复前截图：`evidence/2026-12-15-intro-title-drift/before/act2-t0.png`、`act2-t3.png`、`act3-t0.png`、`act3-t3.png`。
- 修复后截图：`evidence/2026-12-15-intro-title-drift/after/act2-t0.png`、`act2-t3.png`、`act3-t0.png`、`act3-t3.png`。
- 构建日志：`evidence/2026-12-15-intro-title-drift/after/web-build.log`。

## 6. 边界与未决项

- 仅以 Web 调试构建实跑验证，抖音 IDE 编译与真机冒烟仍待复验。
- 13 项既有测试失败属于旧素材/临时清单缺失或旧断言，非本次改动引入，未在本次修复范围。
