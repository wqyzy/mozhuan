/** Presentation intents. Runtime owns navigation and validation. */
export type ViewCommand =
  | { type: "OPEN_SCENE_HUB" }
  | { type: "BACK_TO_HOME" }
  | { type: "OPEN_SCENE_ORDERS"; sceneId: string }
  | { type: "OPEN_CURRENT_SCENE_ORDERS" }
  | { type: "SELECT_SCENE_ORDER"; orderId: string }
  | { type: "CLAIM_SCENE_CHEST"; sceneId: string; threshold: number }
  | { type: "REROLL_SCENE_ORDER_RARITY"; orderId: string }
  | { type: "EQUIP_CHEST_ITEM"; itemId: string }
  | { type: "UNEQUIP_CHEST_ITEM"; slot: "ball" | "paddle" }
  | { type: "EXCHANGE_CHEST_ITEM"; itemId: string }
  | { type: "OPEN_SCENE_INVENTORY"; sceneId: string }
  | { type: "SET_ITEM_EFFECTS_ENABLED"; enabled: boolean }
  | { type: "MARK_TUTORIAL_HINT"; hintId: "drag" | "core" | "card" | "heavy" | "eye" | "rebound" | "drop" }
  | { type: "RETRY_SCENE_ORDER" }
  | { type: "START_QUICK_ORDER" }
  | { type: "SELECT_DAILY_ORDER"; orderId: string; offerId: string }
  | { type: "CONFIRM_DAILY_ORDER"; orderId: string; offerId: string }
  | { type: "SHOW_GUIDE" }
  | { type: "OPEN_DAILY_ORDERS" }
  | { type: "OPEN_ORDERS" }
  | { type: "SELECT_ORDER"; orderId: string }
  | { type: "CONFIRM_ORDER" }
  | { type: "SELECT_TOOL"; toolId?: string }
  | { type: "CONFIRM_TOOL" }
  | { type: "SELECT_LAYOUT"; layoutId: string }
  | { type: "UNLOCK_TOOL"; toolId: string }
  | { type: "SHOW_CODEX" }
  | { type: "ENTER_SHOP" }
  | { type: "SELECT_SKIN"; skinId: string }
  | { type: "SELECT_PADDLE_LOOK"; lookId: string }
  | { type: "SHOW_SETTINGS" }
  | { type: "GO_SIDEBAR" }
  | { type: "SET_SOUND"; enabled: boolean }
  | { type: "SET_HAPTICS"; enabled: boolean }
  | { type: "SET_REDUCED_EFFECTS"; enabled: boolean }
  | { type: "TEST_UNLOCK_ALL" }
  | { type: "BACK_TO_SHOP" }
  | { type: "MOVE_PADDLE_BY"; deltaX: number }
  | { type: "LAUNCH_BALL" }
  | { type: "CHOOSE_CARD"; cardId: string }
  | { type: "TOGGLE_PAUSE" }
  | { type: "REPLAY_ORDER" }
  | { type: "CHECKOUT" }
  | { type: "SHARE_RESULT" }
  | { type: "RETURN_TO_SHOP" };