/**
 * B17/B18 engine-ready combat asset bundle.
 * Paths are extensionless Cocos resources. The renderer owns collision and timing.
 */
export const B17_B18_RESOURCE_PATHS = {
  "v05.ball.ember": "v0.5/formal/b17/ball-ember-128",
  "v05.ball.bluestone": "v0.5/formal/b17/ball-bluestone-128",
  "v05.ball.gold": "v0.5/formal/b17/ball-gold-128",
  "v05.ball.starfire": "v0.5/formal/b17/ball-starfire-128",
  "v05.ball.echo": "v0.5/formal/b17/ball-echo-128",
  "v05.ball.undying": "v0.5/formal/b17/ball-undying-128",
  "v05.fx.split": "v0.5/formal/b17/fx-split-128",
  "v05.fx.echo-combo": "v0.5/formal/b17/fx-echo-combo-128",
  "v05.fx.first-shield": "v0.5/formal/b17/fx-first-shield-128",
  "v05.fx.ball-trail-aura": "v0.5/formal/b17/fx-ball-trail-aura-128",
  "v05.paddle.wooden-tongs": "v0.5/formal/b18/paddle-wooden-tongs-128",
  "v05.paddle.ember-rune": "v0.5/formal/b18/paddle-ember-rune-128",
  "v05.paddle.fire-listener": "v0.5/formal/b18/paddle-fire-listener-128",
  "v05.paddle.skin.ember-rune": "v0.5/formal/b18/paddle-skin-ember-rune-128",
  "v05.paddle.skin.gold": "v0.5/formal/b18/paddle-skin-gold-128",
  "v05.paddle.skin.undying-heart": "v0.5/formal/b18/paddle-skin-undying-heart-128",
  "v05.fx.paddle-perfect": "v0.5/formal/b18/fx-paddle-perfect-128",
  "v05.fx.paddle-shield": "v0.5/formal/b18/fx-paddle-shield-128",
  "v05.fx.paddle-wide": "v0.5/formal/b18/fx-paddle-wide-128",
  "v05.fx.paddle-hit-recover": "v0.5/formal/b18/fx-paddle-hit-recover-128",
} as const;

export type B17B18ResourceId = keyof typeof B17_B18_RESOURCE_PATHS;

/** Existing stable ids used when a B17/B18 sprite cannot be loaded. */
export const B17_B18_FALLBACKS: Readonly<Record<B17B18ResourceId, string>> = {
  "v05.ball.ember": "v05.combat.ball.ember",
  "v05.ball.bluestone": "v05.combat.ball.ember",
  "v05.ball.gold": "v05.combat.ball.ember",
  "v05.ball.starfire": "v05.combat.ball.ember",
  "v05.ball.echo": "v05.combat.ball.ember",
  "v05.ball.undying": "v05.combat.ball.ember",
  "v05.fx.split": "v05.sheet.B01",
  "v05.fx.echo-combo": "v05.sheet.B05",
  "v05.fx.first-shield": "v05.combat.brick.shield",
  "v05.fx.ball-trail-aura": "v05.sheet.B04",
  "v05.paddle.wooden-tongs": "v05.combat.paddle.tongs",
  "v05.paddle.ember-rune": "v05.combat.paddle.tongs",
  "v05.paddle.fire-listener": "v05.combat.paddle.tongs",
  "v05.paddle.skin.ember-rune": "v05.skin.ember",
  "v05.paddle.skin.gold": "v05.skin.gold",
  "v05.paddle.skin.undying-heart": "v05.skin.heart",
  "v05.fx.paddle-perfect": "v05.sheet.B05",
  "v05.fx.paddle-shield": "v05.combat.brick.shield",
  "v05.fx.paddle-wide": "v05.combat.paddle.tongs",
  "v05.fx.paddle-hit-recover": "v05.sheet.A02",
};

export const B17_B18_BALL_IDS = [
  "v05.ball.ember",
  "v05.ball.bluestone",
  "v05.ball.gold",
  "v05.ball.starfire",
  "v05.ball.echo",
  "v05.ball.undying",
] as const satisfies readonly B17B18ResourceId[];

export const B17_B18_PADDLE_IDS = [
  "v05.paddle.wooden-tongs",
  "v05.paddle.ember-rune",
  "v05.paddle.fire-listener",
  "v05.paddle.skin.ember-rune",
  "v05.paddle.skin.gold",
  "v05.paddle.skin.undying-heart",
] as const satisfies readonly B17B18ResourceId[];

export const B17_B18_FX_IDS = [
  "v05.fx.split",
  "v05.fx.echo-combo",
  "v05.fx.first-shield",
  "v05.fx.ball-trail-aura",
  "v05.fx.paddle-perfect",
  "v05.fx.paddle-shield",
  "v05.fx.paddle-wide",
  "v05.fx.paddle-hit-recover",
] as const satisfies readonly B17B18ResourceId[];
