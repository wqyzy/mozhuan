---
title: 游戏设计 v0.4 数据与接口契约
status: active
owner: AI
created: 2026-12-01
updated: 2026-12-01
source: 核心契约与工程架构
tags: [game-design, v0.4, data-contract, typescript, architecture]
---

# game-design v0.4 数据与接口契约

## TypeScript 核心类型

```ts
export type Grade = "coarse" | "good" | "fine" | "divine";
export type RoundResult = "clear" | "fail";

export interface OrderDefinition {
  id: string;
  name: string;
  customerId: string;
  basePrice: number;
  patternId: string;
  modifiers: string[];
  goal: { type: "clear" | "boss"; timeLimitSoft: number; timeLimitHard: number };
  rewards: { codexId: string; bondId?: string };
}

export interface FurnaceToolDefinition {
  id: string;
  name: string;
  price: number;
  ruleId: string;
  tradeoffId: string;
}

export interface ModifierCardDefinition {
  id: string;
  name: string;
  benefit: string;
  cost: string;
}

export interface BondDefinition {
  id: string;
  name: string;
  requiredCodexIds: string[];
  effectId: string;
}

export interface ActiveBuffs {
  slowRemainingMs: number;
  wideRemainingMs: number;
  shieldRemainingMs: number;
  shieldCharges: number;
}

export interface SimulationSnapshot {
  activeBuffs: ActiveBuffs;
  heat: number;
  overdriveRemainingMs: number;
  overdriveActive: boolean;
  revealDelayMs: number;
  // 其余既有字段保持不变
}

export interface QualityResult {
  score: number;
  grade: Grade;
  completion: number;
  fireLeftRatio: number;
  maxCombo: number;
  eyeClearRatio: number;
  result: RoundResult;
  price: number;
  reasons: string[];
}

export interface SaveData {
  schemaVersion: number;
  contentVersion: string;
  coins: number;
  unlockedToolIds: string[];
  codex: Record<string, { clears: number; fails: number; firstClearAt?: string }>;
  bonds: string[];
  records: { bestScore: number; bestTimeMs: number; highestEndless: number };
  settings: { sound: boolean; haptics: boolean };
}
```

## 状态与事件

```ts
export type GameState =
  | "Shop" | "OrderSelect" | "ToolSelect" | "RoundStart" | "Playing"
  | "Choice" | "BossIntro" | "Boss" | "RoundEnd" | "Settlement" | "Failed";

export type GameCommand =
  | { type: "START_ROUND"; orderId: string; toolId?: string }
  | { type: "PADDLE_MOVE"; normalizedX: number }
  | { type: "LAUNCH_BALL" }
  | { type: "CHOOSE_CARD"; cardId: string }
  | { type: "RETURN_TO_SHOP" };

export type GameEvent =
  | { type: "BRICK_DESTROYED"; brickId: string; combo: number }
  | { type: "BALL_LOST"; fireLeft: number } // 仅最后一颗球丢失、真正消耗余火时触发
  | { type: "OVERDRIVE_START" }
  | { type: "OVERDRIVE_END" }
  | { type: "PADDLE_HIT"; x: number; y: number; perfect: boolean }
  | { type: "DROP_PICKED_UP"; x: number; y: number; dropType: string }
  | { type: "CHOICE_OPEN"; cardIds: string[] }
  | { type: "ROUND_ENDED"; result: QualityResult }
  | { type: "SAVE_FAILED"; error: string };
```

## 平台端口

```ts
export interface PlatformPort {
  storage: {
    load(): Promise<SaveData | null>;
    save(data: SaveData): Promise<void>;
  };
  audio: {
    playSfx(id: string): void;
    setBgmEnabled(enabled: boolean): void;
  };
  haptics: { tap(pattern: "light" | "medium"): void };
  lifecycle: {
    onShow(cb: () => void): () => void;
    onHide(cb: () => void): () => void;
  };
}
```

## 约束

- gameplay、UI、场景脚本不得直接调用 tt API。
- 所有配置表带 `id` 与 `version`。
- 存档迁移只增加新版本，不覆盖旧 schema。
- roundLedger 最多保留最近 200 条，超出按插入顺序淘汰最旧记录。
- 文本只引用 id，不在玩法代码中拼字符串。
