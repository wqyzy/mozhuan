---
title: 2026-12-19 史诗以下球皮肤去拖尾验证
status: active
owner: AI
created: 2026-12-19
updated: 2026-12-19
source: 用户 2026-12-19 反馈“史诗以下品质的球的皮肤不要带拖尾了”；Web 调试包实跑轨迹探针与 8 款球皮截图
tags: [validation, combat, ball, skin, trail, visual, furnace-fire]
---

# 2026-12-19 史诗以下球皮肤去拖尾验证

## 1. 结论

- 已按球道具品质（`CHEST_ITEMS.rarity`，normal / fine / rare / epic / mythic）限制拖尾：只有史诗（`epic`）与神话（`mythic`）球皮肤生成与绘制拖尾；普通、精良、稀有球皮肤不再生成轨迹点、不再绘制拖尾。
- 史诗以下覆盖 9 款球皮（旧 3 款：青石余火球、暖铜余火球、鎏金余火球；新 6 款：粗朴青石球、铜鎏暖玉球、朱砂祥云球、竹韵凡尘球、红铜炉火球、沧海流云球），旧皮肤通用拖尾分支与新皮肤专属拖尾分支均被门槛拦截。
- 史诗与神话 8 款球皮拖尾保持不变（星火/回响/不熄/五彩流光/玄铁星火/混沌太极/麒麟瑞炎/苍龙乾坤）。
- 球体光晕、环绕粒子、球皮贴图、碰撞与技能逻辑均未改；两条装备描述同步去掉失真的“短拖尾 / 流光拖尾”字样。
- 全量测试 **404/404** 通过，TypeScript/架构/UI 规格/Cocos 兼容通过；Web 调试包重建后实跑 8 款球皮探针 8/8 通过、人工视觉复核通过、0 报错。**本轮只重建 Web 调试包，未重建抖音 Release、未重新上传测试通道、未做真机复验。**

## 2. 改动明细

| 层 | 改动 |
|---|---|
| 拖尾门槛 | `GrayboxView.ts` 新增 `ballSkinHasTrail(itemId)`：通过 `getChestItem(itemId)` 取品质，`chestQualityRank(item.rarity) >= chestQualityRank("epic")` 才返回 true（空 id 或未知 id 返回 false） |
| 轨迹生成 | `updateTrails`：`baseLength = effect && this.ballSkinHasTrail(this.currentBallItemId) ? effect.length : 0`；史诗以下 `maxSegments=0`，直接删除已有轨迹点，不累积 |
| 拖尾绘制 | `drawTrails`：开头 `if (!effect || !this.ballSkinHasTrail(this.currentBallItemId)) return;`，旧皮肤通用分支与新皮肤 `drawNewSkinTrails` 分支都在门槛之后 |
| 装备描述 | `chests.ts`：`ball-warm-copper` 由“铜色球体与短拖尾，不改变碰撞。”改为“铜色球体外观，不改变碰撞。”；`ball-liquid-gold` 由“鎏金球体、金色流光拖尾与命中金屑，不改变碰撞。”改为“鎏金球体与金色星屑，不改变碰撞。” |
| 回归测试 | `tests/round4-fixes.test.mjs` 同步新断言；新增 `tests/ball-trail-rarity.test.mjs` 2 项：门槛写法、轨迹生成与绘制拦截、描述去“拖尾”、9 款无拖尾 / 8 款保留拖尾清单与光晕配置完整性 |

## 3. 验证结果

| 检查 | 结果 | 证据 |
|---|---|---|
| 新增回归 `tests/ball-trail-rarity.test.mjs` | 2/2 通过 | 本轮终端输出 |
| 受影响专项（ball-trail/round4/round26/round27/p02） | 35/35 通过 | 本轮终端输出 |
| 全量自动测试（带 `tests/register-ts-loader.mjs`） | **404/404 通过**（原 402 + 新增 2） | 本轮终端输出 |
| TypeScript `--noEmit`（Cocos 内置 tsc） | 通过（exit 0） | 本轮终端输出 |
| 架构 / UI 规格 / Cocos 兼容 | 通过（23 个必需 v3 色无表外颜色） | 本轮终端输出 |
| Web 调试构建 | `build Task (web-mobile) Finished in (10 s)` | `docs/validation/evidence/2026-12-19-ball-trail-rarity/build-web.log` |
| 实跑轨迹探针 | 普通/精良/稀有 4 款采样（含新、旧分支）轨迹条数 0、点数 0；史诗/神话 4 款采样（含新、旧分支）轨迹条数 1、点数 16–20；8/8 pass；console error 0、exception 0 | `docs/validation/evidence/2026-12-19-ball-trail-rarity/probe.json` |
| 人工视觉复核 | 对比拼图上排 1–4 号球无任何拖尾线条/飘带/尾迹星屑、光晕仍在；下排 5–8 号球彩色/紫电/水墨/火焰拖尾保留 | `docs/validation/evidence/2026-12-19-ball-trail-rarity/contact-sheet-balls.png` |

实跑环境：本地静态服务 `127.0.0.1:8789` + 无头 Chrome CDP `9335`，390×844@2x，Web 调试包，关卡 `scene-lantern-street-1-light-hook`；脚本 `scripts/capture-round30-ball-trail-rarity.mjs`。

## 4. 边界与后续

- 本轮只更新 Web 调试包；**未重建抖音 Release、未上传测试通道**（当前测试通道 0.1.2 尚未包含本次去拖尾与上一轮预告卡清理/挡板三角形火舌清理），需要的话按 SOP 重建并上传。
- 未做真机扫码复验；`fx-paddle-perfect` 未激活缺陷（R71）仍开放。
- 规则速查表生成脚本 `scripts/build-rule-compendium.mjs` 内仍保留旧的“短拖尾 / 金色流光拖尾”描述文字，本次未重新生成图鉴文档，后续重生成时需同步。
- 工作区校验唯一阻断项仍是既有未授权根目录 `.screenshots`（12:47 创建，非本次产生，未自动删除）；本次新增/修改尚未提交 Git。
