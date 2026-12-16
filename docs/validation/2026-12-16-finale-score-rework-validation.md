---
title: 出炉卡片常驻、结算删两行与品质分二次平衡验证
status: active
owner: AI
created: 2026-12-16
updated: 2026-12-16
source: 用户截图与三项反馈 + 源码/测试 + Web 实跑截图 + 抖音小游戏 Release 本地构建
tags: [validation, settlement, finale, scoring, evidence]
---

# 出炉卡片常驻、结算删两行与品质分二次平衡验证

## 一、结论

用户本轮提出的三项修改均已落地并验证：

1. **删除红框两行**：场景结算页不再显示“器物已交付到场景 / 场景委托全部完成 / 场景进度未推进”这一状态行，也不再显示“纪录装备：……效果开启”这一行；顾客评价条整体下移居中，失败页与成功页都不再出现这两行。
2. **“器物出炉”卡片常驻且重做外观**：卡片不再 2.6 秒自动消失，入场后持续悬浮（上下轻浮动、背后光芒慢转、提示文字呼吸闪烁），只有玩家点击任意处才收起；卡片重做为金木多层边框喜报卡，含红金牌匾“神品/精品/良品/粗品出炉”、旋转暖光、星级、器物名、品质分与炉钱、顾客头像与评语。
3. **品质分不再容易满分**：
   - 新权重：完成度 20 + 余火 25 + 连击 25（封顶 400）+ 火眼砖 5 + 用时 25。
   - 用时满分只给软时限 40% 以内的“神速线”，之后线性递减到硬时限归零。
   - 五项整数分用最大余数法分配，**五行相加严格等于总分**。
   - 满分 100 必须同时满足：过关、一条余火不丢、400 连击、软时限 40% 内通关；此前截图同款（329 连击、90 秒通关、满余火）现在是 **92 分**，不再是 100 分。

自动测试 323 项中 311 项通过、12 项失败与基线完全一致；TypeScript、架构、UI 规格、Cocos 兼容门禁通过；Web 调试包与抖音小游戏 Release 本地包均已重建，实跑 6 张截图、控制台 0 错误 0 异常。

## 二、评分规则对照

| 维度 | 旧权重/条件 | 新权重/条件 |
|---|---:|---:|
| 完成度 | 35 | 20 |
| 余火 | 20 | 25（按本局余火上限比例） |
| 连击 | 25，封顶 60 | 25，封顶 400 |
| 火眼砖 | 10 | 5 |
| 用时 | 10，软时限内即满 | 25，软时限 40% 内满分；之后线性递减，硬时限为 0 |

品级阈值未变（粗品 <55、良品 55–74、精品 75–89、神品 ≥90），套装解锁条件（场景单 ≥55 / ≥90）继续成立。

实测分数：

- 第 1 单（软时限 160 秒、硬时限 245 秒）满余火 + 329 连击 + 90 秒通关：完成度 20 + 余火 25 + 连击 21 + 火眼 5 + 用时 21 = **92 分（神品）**。
- 掉 1 条余火 + 90 连击 + 130 秒通关：20 + 17 + 5 + 5 + 16 = **63 分（良品）**。
- 满分 100：需 20 + 25 + 25 + 5 + 25，即满余火、400 连击、64 秒内通关（第 1 单神速线）。

## 三、改动清单

- 评分模型：`game/assets/scripts/core/model.ts`（`QUALITY_WEIGHTS`、`COMBO_SCORE_CAP=400`、`TIME_FULL_RATIO=0.4`、用时曲线、整数分项最大余数分配、说明文案）
- 结算与卡片：`game/assets/scripts/presentation/GrayboxView.ts`
  - `P16_SETTLEMENT_LAYOUT` 删除 `statusY/equipmentY`，顾客条改为 `y=-242 / height=140`
  - `showSettlement` 场景分支删除两行文字；连击封顶说明改用 `COMBO_SCORE_CAP`
  - `finaleOverlay` 字段改为 `{ elapsed, node, card, aura, hint, restY }`；`tick` 不再按时间关闭、改为常驻浮动/光环旋转/提示呼吸；`onTouchStart` 在 0.28 秒出场保护后点击才收起
- 说明文档：`docs/design/game-guide-v0.6.md` 品质分表同步新公式与示例
- 测试：`tests/graybox-core.test.mjs`、`tests/settlement-contract.test.mjs`、`tests/display-sizes.test.mjs`、`tests/ab-ui-rework.test.mjs`、新增 `tests/finale-overlay.test.mjs`
- 取证脚本：`scripts/capture-finale-score-rework.mjs`（新增）

## 四、自动与门禁实测

| 检查 | 结果 | 说明 |
|---|---|---|
| TypeScript 严格检查 | 通过（0 错误） | `tsc -p game/tsconfig.json --noEmit` |
| 全量自动测试 | 323 项：311 通过 / 12 失败 | 12 项均为既有 B01–B06、B11–B16、B17–B18 与 palette-freeze 失败，与基线一致 |
| 新增评分回归 | 通过 | 100 需满余火/400 连击/神速线；329 连击+90 秒=92 分；五项整数相加=总分 |
| 新增卡片回归 | 通过 | `tick` 不再调用关闭；点击才收起；卡片包含光环/牌匾/星级/评分/顾客条 |
| 架构 / UI 规格 / Cocos 兼容 | 通过 | core 9 / services 3 / data 14；23 个必需色；迭代语法兼容 |

## 五、构建与实跑

- **Web 调试构建**：`platform=web-mobile;debug=true`，`build Task (web-mobile) Finished in (11 s)`；日志见 [logs/web-build.log](evidence/2026-12-16-finale-score-rework/logs/web-build.log)。
- **实跑**：无头 Chrome 390×844@2x、6 张截图；探针确认：
  - 神品卡入场后 `elapsed=1.08`、卡片 `cardY=14`；等待到 `elapsed=5.60` 时卡片仍 `active=true`（旧版 2.6 秒即自动关闭）；
  - 点击画面中心后 `finaleOverlay.active=false`；
  - 神品结算页文本：`器物出炉 / 本炉得分 92 / 交付炉钱 +18 / 完成度 20/20 / 余火 25/25 / 连击 21/25（最高 329 连击，封顶 400） / 火眼砖 5/5 / 用时 21/25`；不再出现“器物已交付到场景”“场景进度未推进”“纪录装备”；
  - 失败页同样不含上述两行，本炉得分 0。
  - 证据见 [实跑记录](evidence/2026-12-16-finale-score-rework/runtime-evidence.json) 与 [截图目录](evidence/2026-12-16-finale-score-rework/README.md)。
- **抖音小游戏 Release 本地构建**：`build Task (bytedance-mini-game) Finished in (22 s)`；补 AppID `tt92ade4100cde33e202`、补 v05/p0 分包、裁剪自动化接口、发布包与包体门禁均通过：2272 文件、总包 16,654,295 B（限 20,971,520）、主包 2,146,050 B（限 4,194,304）、v05 分包 11,218,484 B、p0 分包 3,289,761 B；主 JS SHA-256 `483B1802…777DA4`；新卡片标识已确认进入 Web 与抖音两包。日志见 [logs/bytedance-build.log](evidence/2026-12-16-finale-score-rework/logs/bytedance-build.log)。

## 六、边界与待办

- **未上传抖音测试通道、未生成新预览二维码、未提审、未上线、未提交 Git。**
- 抖音开发者工具需重新打开/导入 `game/build/bytedance-mini-game` 加载新包。
- 实跑为无头 Chrome Web 构建；真机触摸、动画流畅度与抖音 IDE 预览仍需用户复验。
- 规则图鉴 Rev.3 及 `scripts/build-rule-compendium.mjs` 中的旧权重/倍率示例文字尚未同步重生成，后续重跑图鉴时按新公式生成。
