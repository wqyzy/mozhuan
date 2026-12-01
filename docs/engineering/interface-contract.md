---
title: MVP 接口契约
status: active
owner: AI
created: 2026-12-01
updated: 2026-12-01
source: feature/mvp-framework 实际实现与 game-design v0.4
tags: [engineering, interface, typescript, platform-port]
---

# MVP 接口契约

## 1. 核心模拟

实现：`game/assets/scripts/core/simulation.ts`

### 输入命令

```ts
type GameCommand =
  | { type: "START_ROUND"; orderId: string; toolId?: string; layoutId?: string }
  | { type: "MOVE_PADDLE_BY"; deltaX: number }
  | { type: "SET_PADDLE_X"; x: number }
  | { type: "LAUNCH_BALL" }
  | { type: "CHOOSE_CARD"; cardId: string }
  | { type: "RETURN_TO_SHOP" };
```

### 输出事件

```ts
type GameEvent =
  | { type: "STATE_CHANGED"; state: GameState }
  | { type: "BRICK_DESTROYED"; brickId: string; combo: number }
  | { type: "BALL_LOST"; fireLeft: number }
  | { type: "CHOICE_OPEN"; cardIds: string[]; timeoutMs: number }
  | { type: "ROUND_ENDED"; result: QualityResult }
  | { type: "SAVE_FAILED"; error: string };
```

### RoundSimulation

- `constructor({ order, toolId?, layoutId?, seed? })`
- `handleCommand(command)`
- `advance(dtSeconds)`：固定 1/60 秒累加，单帧最多补 5 步。
- `stepFixed(dtSeconds?)`：测试用单步入口。
- `snapshot`：紧凑状态快照。
- `getRenderState()`：只读实体渲染数据。
- `drainEvents()`：取出本步事件。

### 自动化探针

运行时通过 `tt.__furnaceFireAutomation__` 暴露只读/测试用接口：

- `getState()`：紧凑状态快照。
- `getRenderState()`：挡板、球、砖块与落物的只读渲染数据。
- `startOrder()`、`chooseCard()`、`returnToShop()`：驱动流程。
- `simulate(seconds, autoPaddle?)`：固定步长跑完整订单。

## 2. 平台端口

实现：`game/assets/scripts/services/platform-port.ts`

- `StoragePort`：load/save/clear。
- `AudioPort`：playSfx/setBgmEnabled。
- `HapticsPort`：tap。
- `LifecyclePort`：onShow/onHide，返回解绑函数。
- `SafeAreaPort`：getInsets/getWindowInfo。
- `PlatformPort`：上述能力的组合。

本地实现：`services/local-platform.ts`；抖音实现：`services/douyin-platform.ts`。core 与 presentation 不得直接访问 tt/game。

## 3. 存档契约

实现：`game/assets/scripts/core/save.ts`

- `schemaVersion`：当前为 2。
- `contentVersion`：当前为 furnace-fire-v0.1。
- `roundLedger`：按 roundId 幂等。
- `applyRoundResult(save, { roundId, orderId, codexId?, elapsedMs?, result })`：纯函数，返回新对象。
- 读取后先 sanitize，再 migrate；损坏数据回退初始值并保留诊断。

## 4. 依赖方向

```text
data → core
services → core/ports
presentation → core + data
runtime → core + services + presentation
```

- core 不导入 cc/tt。
- services 不导入 presentation/runtime。
- data 不导入 cc。
- 架构门禁：`scripts/check-architecture.mjs`。

## 5. 验证

- 契约测试：`tests/simulation.test.mjs`、`tests/settlement-contract.test.mjs`、`tests/content-save.test.mjs`。
- 完整证据：[MVP 垂直切片验证记录](../validation/2026-12-01-mvp-vertical-slice-validation.md)。
