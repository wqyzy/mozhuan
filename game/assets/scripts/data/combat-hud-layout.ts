/** Compact battle strip shared by runtime and layout tests. Logical Y is up from the 720x1280 canvas centre. */
export const BATTLE_HUD_LAYOUT = Object.freeze({
  centerY: 550,
  width: 712,
  height: 96,
  bottomY: 502,
  topY: 598,
  timeX: -252,
  timeCaptionY: 577,
  timeValueY: 541,
  timeValueFont: 40,
  livesX: -84,
  livesCaptionY: 577,
  livesValueY: 541,
  livesValueFont: 24,
  goalsX: 150,
  goalCaptionY: 579,
  brickGoalY: 557,
  coreGoalY: 531,
  goalFont: 24,
  captionFont: 16,
  pauseX: 311,
  pauseY: 550,
  pauseSize: 80,
  separatorXs: [-150, 22, 267],
  // 2026-12-17 用户要求：挡板与提示一起下移，增加与砖阵的间距。
  // 2026-12-18：砖阵、球与挡板整体再下移 30px，操作提示随挡板同步下移。
  hintY: -430,
  hintFont: 16,
  urgentSeconds: 30,
  hintWidth: 620,
});

/**
 * 2026-12-18 第二十轮：战斗 HUD 下方新增「炉热 + 连击」状态条。
 * 位于主 HUD（bottomY 502）与砖阵顶边（V05_GRID_LAYOUT.topY 431）之间的空隙，
 * 左半显示炉热进度与距白热还差多少分，右半显示连击数与倍率档位进度。
 */
export const BATTLE_STATUS_LAYOUT = Object.freeze({
  centerY: 467,
  width: 712,
  height: 52,
  bottomY: 441,
  topY: 493,
  splitX: 0,
  paddingX: 14,
  mainLabelWidth: 186,
  hintLabelWidth: 190,
  textY: 10,
  mainFont: 19,
  hintFont: 15,
  barY: -15,
  barHeight: 8,
});
