---
title: 2026-12-17 第六轮体验修改验证记录（图鉴海浪流光/挡板外观自选/订单说明页重排/触控微倾斜）
status: active
owner: AI
created: 2026-12-17
updated: 2026-12-17
source: 用户 4 项反馈（2 张截图）；本地 Web 实跑与抖音 Release 本地构建
tags: [validation, codex, paddle, order-intro, tilt]
---

# 2026-12-17 第六轮体验修改验证记录

## 结论

4 项反馈已全部实现并验证：类型检查通过；全量测试 340 项中 328 项通过、12 项为改前既有基线失败（B01–B06、B11–B16、B17–B18、palette-freeze）；架构、UI 规格、Cocos 兼容门禁通过；Web 调试包实跑 11 张截图，console error 0、exception 0；抖音 Release 本地重建并通过 AppID/分包/裁剪自动化/发布包/包体门禁。**未上传测试通道、未生成新预览二维码、未提审、未上线、未提交 Git。**

## 逐项对照

| 用户反馈 | 实现 | 验证证据 |
| --- | --- | --- |
| 1. 图鉴流光不要圆圈加颜色，要像海浪一样的渐变颜色在卡片上缓缓流过、有呼吸感，取消固定圆圈 | 重写 `GrayboxView.drawCodexRarityGlow / drawFlowingWaveBand / drawFlowingWaves`：删除所有 `circle/stroke/roundRect`，改为 2–5 条两端收尖的渐变光带，沿正弦波横向流动；颜色在 `RARITY_STYLE` 深→主→亮之间混合，整层透明度带缓慢呼吸；格子、详情框、品级徽章三种位置统一，普通/精良仍不建光效节点 | 截图 02–06（蓝/紫/金海浪，无圆圈）；`codexGridGlows` 仅稀有/史诗/神话生成 `cell`，普通+精良无光效；测试 `round5-experience` 更新为断言海浪函数且禁止 `g.circle/g.stroke/roundRect` |
| 2. 套装奖励与宝箱装备的挡板皮肤到底用哪一个要让玩家选择 | 存档新增 `paddleLook`（`default / ember-pattern / liquid-gold / undying-heart / paddle-old-wood / paddle-hear-fire / paddle-iron`）；图鉴“套装奖励”页下方外观区列出 7 种外观，已解锁套装或已拥有宝箱挡板可选，未获得浅纸灰显；显示“当前挡板外观 + 来源 + 同源预览”；新增 `SELECT_PADDLE_LOOK` 与 `setPaddleLook / isPaddleLookUnlocked`；战斗绘制按 `snapshot.paddleLook` 解析，不再让宝箱装备覆盖套装外观，装备道具仍负责效果（如听火连击窗口） | 实跑：解锁上元灯器/流金并拥有听火/旧木时可选 5 种；点“听火”后存档与界面切到 `paddle-hear-fire`，点“余火纹”切到 `ember-pattern`，页签保持套装页；锁定外观“玄铁”点击被拒绝；战斗 `paddleLook=paddle-hear-fire` 解析正确；测试 `round6-experience` 3 项 |
| 3. 订单说明页整体排布不合理，删掉下方没用的交货规则文字并重排 | 删除 `P07_ORDER_INTRO_LAYOUT.rules`、`交货规则` 标题与三行规则文案（`makeTicketPanel` 不再渲染）；委托框加高到 248，顾客/委托语在上、器物大图居中偏左、品级徽章与刷新按钮竖列在右下并全部收进框内（刷新按钮右缘 278 < 面板右缘 318）；信息框加高到 136，四行信息上下留白均等；主按钮下移重排 | 实跑截图 01：文字无“交货规则”；`orderIntroTexts` 仅保留标题/委托/品级/刷新/器物/基价/目标/推荐打法/应下这单；刷新按钮 `left 142 / right 278` 位于 636 宽面板内；测试 `p07-order-intro-layout`、`ui-issue-pages`、`ab-ui-rework` 已同步 |
| 4. 手机游戏时挡板移动没有电脑上的微倾斜效果 | `drawPaddle` 不再只在特定皮肤时倾斜：按每帧横向位移算目标倾角（上限 5°，0.6°/px），以 0.32 平滑逼近，停手后自然回正；所有外观（默认、旧木、A03 各皮肤）统一生效；每局开局重置 `lastPaddleX / paddleTiltAngle`，避免进场瞬间跳到旧角度 | 实跑触控拖动（按下-拖动-松开）：挡板 X 0→26.6→…→157.3，倾角 1.09°→2.00°，松手 0.5 秒后回到 0°；截图 11 为默认挡板拖动中；测试 `round6-experience` 第 3 项 |

## 当前挡板外观机制说明（改后）

- 玩家入口只有一处主选择：图鉴 → 套装奖励 → 最下方“挡板外观”区，7 个按钮对应 7 种视觉；默认、余火纹、流金、不熄炉心、旧木、听火、玄铁。
- 可用条件：默认永远可用；余火纹=上元灯器套装解锁或拥有“余火纹挡板”；流金=流金器坯套装解锁；不熄炉心=不熄炉心套装解锁或拥有“炉心挡板”；旧木/听火/玄铁=拥有对应宝箱挡板。
- 兼容快捷操作：在图鉴套装行点击已解锁套装、或在宝箱装备页装备挡板道具，都会顺手把 `paddleLook` 切到对应外观；之后仍可在外观区改选，互不冲突。
- 战斗表现只看 `paddleLook`；宝箱挡板的效果（如听火挡板完美命中连击窗口 +0.5 秒）仍由装备栏决定，与外观解耦。
- 旧存档若没有 `paddleLook`：优先沿用已装备挡板道具对应外观，其次沿用 `selectedSkin`，否则默认；非法/未解锁值在读取时回退默认并记录诊断。

## 工程验证

- TypeScript：`node .../tsc -p game/tsconfig.json --noEmit` → `TSC_OK`
- 测试：新增 `tests/round6-experience.test.mjs`（3 项：挡板外观选择/锁定/旧存档迁移、触控微倾斜平滑）；同步 `p07-order-intro-layout`、`p17-codex-layout`、`ui-issue-pages`、`ab-ui-rework`、`round4-fixes`、`round5-experience`。全量 340 项、328 通过、12 项既有失败与基线一致。
- 门禁：`check-architecture` ok（core 9 / services 3 / data 14）、`check-ui-spec` PASS（23 个必需 v3 色）、`check-cocos-compat` ok
- Web 构建：`Finished in (14 s)`；`scripts/capture-round6-experience.mjs` 11 张截图，console error 0、exception 0
- 构建坑修复：`isPaddleLookUnlocked` 中 `[...unlocked]` 被旧构建链编译成 `[].concat(Set)` 导致浏览器里套装外观误判锁定；改为 `Array.from(unlocked)` 后 Web 实跑恢复正确。
- 抖音 Release 本地重建：`Finished in (30 s)` → 补 AppID `tt92ade4100cde33e202` → v05/p0 分包 → 自动化接口已裁剪 → 发布校验 2276 文件、总包 16,637,278 B、主包 2,170,677 B、主 JS SHA-256 `C2DE21D162AB108EAED1053C977350EF9DD7B1B010F59BF8096FFDED14C8DA1C` → 包体门禁通过（总包限 20,971,520 B，v05 11,176,840 B，p0 3,289,761 B）
- 进包确认：主包含 `当前挡板外观`、`SELECT_PADDLE_LOOK`、`paddleLook`、`来源：`、`余火纹挡板`、`paddleTiltAngle`、`drawFlowingWaves`、`drawFlowingWaveBand`、`resolvePaddleLook`、`codexPaddleLook`；不含 `交货规则` 与自动化接口。

## 边界与待办

- **未上传测试通道、未生成新预览二维码、未提审、未上线、未提交 Git**；抖音开发者工具需重新打开/导入 `game/build/bytedance-mini-game`。
- 海浪光效为逐帧 Graphics 重绘（格子 3 条、详情 5 条、徽章 2 条光带）；真机低端机若发现性能压力，可再降低光带数量或衰减帧率。
- 挡板微倾斜幅度/灵敏度可在 `GrayboxView.ts` 调 `PADDLE_TILT_MAX_DEGREES`（当前 5°）/ `PADDLE_TILT_PER_PIXEL`（0.6）/ `PADDLE_TILT_SMOOTHING`（0.32）。
- 规则图鉴 Rev.3 尚未补入本轮外观自选、海浪光效与订单说明页改版说明。
