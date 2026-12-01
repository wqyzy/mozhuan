/** Canonical v0.4 flow plus the legacy Settlement alias for WIP callers. */
export type GameState =
  | "Shop"
  | "OrderSelect"
  | "ToolSelect"
  | "LayoutSelect"
  | "RoundStart"
  | "Playing"
  | "Choice"
  | "BossIntro"
  | "Boss"
  | "RoundEnd"
  | "GradeSettlement"
  | "Settlement"
  | "Failed"
  | "FailSettlement";

export interface StateTransition {
  from: GameState;
  to: GameState;
}

export const LEGAL_TRANSITIONS: readonly StateTransition[] = Object.freeze(([
  { from: "Shop", to: "OrderSelect" },
  { from: "OrderSelect", to: "ToolSelect" },
  { from: "ToolSelect", to: "LayoutSelect" },
  { from: "ToolSelect", to: "RoundStart" },
  { from: "LayoutSelect", to: "RoundStart" },
  { from: "RoundStart", to: "Playing" },
  { from: "Playing", to: "Choice" },
  { from: "Choice", to: "Playing" },
  { from: "Playing", to: "BossIntro" },
  { from: "BossIntro", to: "Boss" },
  { from: "Playing", to: "RoundEnd" },
  { from: "Boss", to: "RoundEnd" },
  { from: "Playing", to: "Failed" },
  { from: "Boss", to: "Failed" },
  { from: "RoundEnd", to: "GradeSettlement" },
  { from: "RoundEnd", to: "Settlement" },
  { from: "GradeSettlement", to: "Shop" },
  { from: "Settlement", to: "Shop" },
  { from: "Failed", to: "FailSettlement" },
  { from: "FailSettlement", to: "Shop" },
] as StateTransition[]).map((transition) => Object.freeze(transition))
);

export function canTransition(from: GameState, to: GameState): boolean {
  return LEGAL_TRANSITIONS.some((transition) => transition.from === from && transition.to === to);
}

export function transitionState(from: GameState, to: GameState): GameState {
  if (!canTransition(from, to)) throw new Error(`Illegal game-state transition: ${from} -> ${to}`);
  return to;
}

export const assertTransition = transitionState;

export class GameStateMachine {
  private current: GameState;

  constructor(initial: GameState = "Shop") {
    this.current = initial;
  }

  get state(): GameState {
    return this.current;
  }

  transition(to: GameState): GameState {
    this.current = transitionState(this.current, to);
    return this.current;
  }
}
