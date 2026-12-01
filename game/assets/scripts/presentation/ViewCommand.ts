/** Presentation intents. Runtime owns navigation and validation. */
export type ViewCommand =
  | { type: "OPEN_ORDERS" }
  | { type: "SELECT_ORDER"; orderId: string }
  | { type: "CONFIRM_ORDER" }
  | { type: "SELECT_TOOL"; toolId?: string }
  | { type: "SELECT_LAYOUT"; layoutId: string }
  | { type: "UNLOCK_TOOL"; toolId: string }
  | { type: "SHOW_CODEX" }
  | { type: "BACK_TO_SHOP" }
  | { type: "MOVE_PADDLE_BY"; deltaX: number }
  | { type: "LAUNCH_BALL" }
  | { type: "CHOOSE_CARD"; cardId: string }
  | { type: "RETURN_TO_SHOP" };
