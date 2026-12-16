---
title: 2026-12-17 第五轮体验修改验证记录（订单难度分档/挡板宽容区/拖动灵敏度/订单品级刷新/图鉴稀有光效）
status: active
owner: AI
created: 2026-12-17
updated: 2026-12-17
source: 用户 5 项体验反馈；本地 Web 实跑与抖音 Release 本地构建
tags: [validation, scene-orders, rarity, codex, paddle]
---

# 2026-12-17 第五轮体验修改验证记录

## 结论

5 项体验修改已全部实现并验证：类型检查通过；全量测试 337 项中 325 项通过、12 项为改前既有基线失败（B01–B06、B11–B16、B17–B18、palette-freeze）；架构、UI 规格、Cocos 兼容门禁通过；Web 调试包实跑 9 张截图，console error 0、exception 0；抖音 Release 本地重建并通过 AppID/分包/裁剪自动化/发布包/包体门禁。**未上传测试通道、未生成新预览码、未提审、未上线、未提交 Git。**

## 逐项对照

| 用户反馈 | 实现 | 验证证据 |
| --- | --- | --- |
| 1. 订单球速与加速按等级区分；低等级更慢、加速更低、砖更少；当前 500/0.025 属于最高等级 | `RARITY_CONFIG` 新增 `ballSpeed / speedAccelStep / maxBallSpeed / sceneBrickRatio / sceneCoreRatio / scenePriceRatio`；普通 350/0.012/500/0.75，精良 390/0.015/545/0.82，稀有 430/0.019/590/0.89，史诗 465/0.022/635/0.95，神话 500/0.025/680/1.0（现行值=神话）；`simulation.currentBaseSpeed / capBallSpeed / collidePaddle` 改按订单品级读取；`buildSceneOrderVariant` 按品级缩放砖块/回击砖/核心/炉钱 | 实跑：同订单普通球速 350、砖 195、核心 11；神话球速 500、砖 260、核心 15；`rarityBattleProbe`；测试 `round5-experience` |
| 2. 挡板可见宽度外扩一点默认可接球 | 新增 `PADDLE_CATCH_MARGIN = 10`，仅碰撞 `paddleRect()` 左右各外扩 10，可见杆宽保持 140/168 不变；偏移角仍按可见半宽计算 | 实跑：可见宽 140，球心在可见右缘外 16px 能接（`catchAtPlus16=true`），外 30px 接不到；测试 `paddle collision catches balls...`；常数可在 `simulation.ts` 直接调大/调小 |
| 3. 挡板滑动灵敏度改为手指 1 格→挡板 1.2 格 | 新增 `PADDLE_TOUCH_SENSITIVITY = 1.2`，拖动增量改为 `deltaX * PADDLE_TOUCH_SENSITIVITY`（原 1.15） | 测试 `paddle touch drag uses 1.2x sensitivity...` 并验证挡板到边界后夹紧 |
| 4. 每张场景订单各种稀有度都能刷新出来 | 新增设计 [订单品级刷新方案](../design/2026-12-17-订单品级刷新方案.md)：存档记录 `sceneProgress.orderRarities`；订单说明页新增免费“刷新品级”按钮；换品必换不同品级；未收集品级权重 ×2.2、已收集 ×0.7（基础权重 30/26/22/14/8）；结算按当前品级写入图鉴对应品级；订单列表/基价随当前品级变化 | 实跑：初始普通，连续 8 次刷新依次出现普通→神话→稀有→史诗→精良（五种齐全、每次必变）；砖 195/213/231/247/260，基价 5/5/6/7/8；`orderRerollSequence`；测试 `scene order rarity can be rerolled...` |
| 5. 图鉴普通/精良无特效；稀有/史诗/神话显示蓝/紫/金光晕流光 | 新增 `codexGlowEffects` + `addCodexRarityGlow / drawCodexRarityGlow`，普通/精良直接返回不建节点；稀有/史诗/神话用 `RARITY_STYLE` 的蓝/紫/金：图鉴格子（柔光+呼吸描边+绕行星屑）、详情大图（多层光环+八道旋转流光+菱形星屑）、品级徽章行（同色呼吸光环+流光点）；tick 每帧重绘旋转/呼吸 | 实跑 `codexGridGlows` 与 `codexDetailGlows`：稀有/史诗/神话各生成对应 `cell/detail/slot` 节点，普通+精良选中时无任何光效；9 张截图中 05–09 为图鉴；测试 `codex rare/epic/mythic entries draw tiered glow effects...` |

## 工程验证

- TypeScript：`node .../tsc -p game/tsconfig.json --noEmit` → `TSC_OK`
- 测试：新增 `tests/round5-experience.test.mjs`（5 项）；更新 `scene-orders`（初始存档新增 `orderRarities: {}`）、`p07-order-intro-layout` 与 `ui-issue-pages`（订单说明页按钮数 1→2：确认按钮 + 刷新品级按钮）。全量 337 项、325 通过、12 项既有失败与基线一致。
- 门禁：`check-architecture` ok（core 9 / services 3 / data 14）、`check-ui-spec` PASS（23 个必需 v3 色）、`check-cocos-compat` ok
- Web 构建：`Finished in (13 s)`；`scripts/capture-round5-experience.mjs` 9 张截图，console error 0、exception 0
- 抖音 Release 本地重建：`Finished in (15 s)` → 补 AppID `tt92ade4100cde33e202` → v05/p0 分包 → 自动化接口已裁剪 → 发布校验 2276 文件、总包 16,634,231 B、主包 2,163,134 B、主 JS SHA-256 `1DE6D4EAF5EC60F1D840295EFABC1464291B5D312F2ADBB4FBD306ADEF353A11` → 包体门禁通过（总包限 20,971,520 B，v05 11,176,840 B，p0 3,289,761 B）
- 进包确认：主包含 `REROLL_SCENE_ORDER_RARITY`、`刷新品级`、`CodexRarityGlow`、`PADDLE_CATCH_MARGIN`、`ballSpeed`、`sceneBrickRatio`、`drawCodexRarityGlow`

## 边界与待办

- **未上传测试通道、未生成新预览二维码、未提审、未上线、未提交 Git**；抖音开发者工具需重新打开/导入 `game/build/bytedance-mini-game`。
- 挡板宽容区当前 10 像素为初版设计，等真机测试后可直接调整 `PADDLE_CATCH_MARGIN`（建议范围 6–14）。
- 拖动灵敏度当前 1.2 倍，可调整 `PADDLE_TOUCH_SENSITIVITY`（建议范围 1.1–1.35）。
- 订单刷新目前免费且不限次数；如后续需要炉钱回收或每日次数限制，可在 `rerollSceneOrderRarity` 外层增加成本校验。
- 图鉴光效为逐帧重绘的 Graphics 流光，真机低端机若有性能压力可将 `reducedEffects` 降低旋转/星屑密度。
- 规则图鉴 Rev.3 尚未补入本轮品级缩放、订单换品与图鉴稀有光效说明。
