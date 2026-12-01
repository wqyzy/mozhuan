---
title: 《炉火不熄》首个灰盒实施设计
status: active
owner: AI
created: 2026-12-01
updated: 2026-12-01
source: game-design v0.4 active 与首次真机预览通过
tags: [graybox, implementation, furnace-fire, cocos, automation]
---

# 《炉火不熄》首个灰盒实施设计

## 目标

实现 1 个手工订单（灯钩）+ 1 个程序变体，验证：

- 60–90 秒单局节奏；
- 质量公式与确定性定价；
- 失败仍产出粗品；
- 4 件炉具改变解法且互斥；
- 改炉三选一不打断操作；
- 状态可被自动探针读取。

## 实现方式

采用 **纯 TypeScript 核心 + 单 Cocos 运行时组件 + Graphics/Label 动态绘制**。不为灰盒制作 Prefab、动画或外部素材，减少编辑器资产冲突。

## 模块

- `game/assets/scripts/core/model.ts`：订单、炉具、质量、定价、状态类型。
- `game/assets/scripts/core/geometry.ts`：圆与矩形碰撞。
- `game/assets/scripts/core/random.ts`：可复现种子随机。
- `game/assets/scripts/runtime/GrayboxGame.ts`：Cocos 组件、输入、更新、UI、状态探针。
- `tests/graybox-core.test.mjs`：Node 侧核心逻辑测试。

## 自动化探针

运行时暴露：

```ts
globalThis.__furnaceFireAutomation__ = {
  getState(): GrayboxSnapshot;
  startOrder(orderId: string, toolId?: string): void;
  selectTool(toolId: string): void;
  chooseCard(cardId: string): void;
  returnToShop(): void;
}
```

探针用于抖音模拟器验证，不替代真人试玩。

## 验收

1. Node 核心测试通过。
2. Cocos 构建通过。
3. 抖音模拟器编译通过，Console 无 error。
4. 自动探针能完成手工单与程序变体，状态推进到 Settlement。
5. 质量、价格、失败产出与炉具效果符合 v0.4。
6. 生成新预览二维码，用户真机确认可操作。
