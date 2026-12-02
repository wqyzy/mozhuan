/** Presentation intents. Runtime owns navigation and validation. */
export type ViewCommand =
  | { type: "START_QUICK_ORDER" }
  | { type: "SELECT_DAILY_ORDER"; orderId: string; offerId: string }
  | { type: "CONFIRM_DAILY_ORDER"; orderId: string; offerId: string }
  | { type: "SHOW_GUIDE" }
  | { type: "OPEN_DAILY_ORDERS" }
  | { type: "OPEN_ORDERS" }
  | { type: "SELECT_ORDER"; orderId: string }
  | { type: "CONFIRM_ORDER" }
  | { type: "SELECT_TOOL"; toolId?: string }
  | { type: "SELECT_LAYOUT"; layoutId: string }
  | { type: "UNLOCK_TOOL"; toolId: string }
  | { type: "SHOW_CODEX" }
  | { type: "SELECT_SKIN"; skinId: string }
  | { type: "SHOW_SETTINGS" }
  | { type: "SET_SOUND"; enabled: boolean }
  | { type: "SET_HAPTICS"; enabled: boolean }
  | { type: "SET_REDUCED_EFFECTS"; enabled: boolean }
  | { type: "BACK_TO_SHOP" }
  | { type: "MOVE_PADDLE_BY"; deltaX: number }
  | { type: "LAUNCH_BALL" }
  | { type: "CHOOSE_CARD"; cardId: string }
  | { type: "REPLAY_ORDER" }
  | { type: "CHECKOUT" }
  | { type: "SHARE_RESULT" }
  | { type: "RETURN_TO_SHOP" };