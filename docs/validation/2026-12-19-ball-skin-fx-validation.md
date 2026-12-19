---
title: 2026-12-19 球皮肤光效品质统一规则验证与 0.1.5 上传
status: active
owner: AI
created: 2026-12-19
updated: 2026-12-19
source: 用户 2026-12-19 统一规定：普通、精良的球无光晕无拖尾；稀有的球有光晕无拖尾；史诗及以上有光晕有拖尾；Web 实跑 17 款球皮截图、Release 重建与测试通道上传回执
tags: [validation, combat, ball, skin, aura, trail, rarity, upload]
---

# 2026-12-19 球皮肤光效品质统一规则验证与测试通道 0.1.5 上传

## 1. 结论

- 已按用户统一规定落实球皮肤三层品质分档：
  1. **普通 normal、精良 fine：无光晕、无拖尾**（仅球体本身，不再绘制柔光圆、环绕星屑/粒子、火屑等；白热超载的白热提示环属于战斗状态反馈，仍保留）。
  2. **稀有 rare：有光晕、无拖尾**（保留三层/圆形柔光与环绕粒子，拖尾不生成也不绘制）。
  3. **史诗 epic、神话 mythic：有光晕、有拖尾**（原有光晕、环绕粒子与拖尾全部保持）。
- 全部 17 款球皮肤逐一实跑验证 **17/17 pass、0 报错**；人工复核两张裁剪拼图确认分档效果。
- 全量测试 **404/404**、tsc、架构、UI 规格、Cocos 兼容通过；重新构建 Release `v0.1.0-rc.42-ball-skin-fx`（15 秒，528 文件、主包 2,249,078 B、总包 11,720,076 B、主 JS SHA-256 `A0CE8270A42C155E67022CEB9B7B48E8ABD1378CE1606F6F7D830067F7D0C80B`）并上传测试通道 **版本 0.1.5**，新链接 **<https://t.zijieimg.com/i42oXW1P/>**，实测跳转 `version=0.1.5`。**仅测试通道上传，未提审、未上线、未做真机复验。**

## 2. 改动明细

| 层 | 改动 |
|---|---|
| 品质等级 helper | `GrayboxView.ts` 新增 `ballSkinQualityRank(itemId)`（`getChestItem` + `chestQualityRank`）；`ballSkinHasAura` 为 `>= chestQualityRank("rare")`；`ballSkinHasTrail` 改为 `>= chestQualityRank("epic")`（原史诗以上拖尾门槛不变） |
| 光晕门槛 | `drawBallSkinAura` 开头在 `if (!effect) return;` 之后增加 `if (!this.ballSkinHasAura(this.currentBallItemId))` 拦截：普通/精良直接返回（白热时只画白热提示环），不进入旧皮肤通用光晕/环绕星屑分支或新皮肤 `drawNewBallAura` 分支；稀有及以上保持原逻辑 |
| 拖尾 | 保持 `updateTrails`/`drawTrails` 的 `ballSkinHasTrail` 拦截（仅史诗及以上生成与绘制） |
| 不改 | 球皮贴图、尺寸、碰撞与技能；初始无皮肤球；挡板/砖块/UI；`BALL_SKIN_EFFECTS` 既有配色配置（普通/精良配置保留但运行时不绘制） |
| 回归测试 | `tests/ball-trail-rarity.test.mjs` 更新：断言品质 helper、光晕与拖尾双门槛、`drawBallSkinAura` 拦截、17 款球皮三组清单（6 款无光晕无拖尾 / 3 款有光晕无拖尾 / 8 款有光晕有拖尾）与光晕配置完整性 |

## 3. 实跑验证（17/17 款球皮肤）

脚本 `scripts/capture-round33-ball-skin-fx.mjs`：每款球皮肤单独装备、进入 `scene-lantern-street-1-light-hook`、模拟 2.4 秒后截整屏并读取 `trails` 轨迹探针；Python 裁剪球所在区域拼成两张对比图逐格人工复核。

| 档位 | 球皮肤 | 光晕（人工复核） | 拖尾探针（条/点） | 判定 |
|---|---|---|---|---|
| 普通 | 青石余火球 ball-clean-stone | 无 | 0 / 0 | pass |
| 精良 | 暖铜余火球 ball-warm-copper | 无 | 0 / 0 | pass |
| 稀有 | 鎏金余火球 ball-liquid-gold | 有（金色光晕） | 0 / 0 | pass |
| 史诗 | 星火余火球 ball-starfire | 有 | 1 / 14 | pass |
| 史诗 | 回响余火球 ball-echo | 有 | 1 / 11 | pass |
| 神话 | 不熄余火球 ball-undying | 有 | 1 / 16 | pass |
| 史诗 | 五彩流光球 ball-prism | 有 | 1 / 16 | pass |
| 普通 | 粗朴青石球 ball-rough-stone | 无 | 0 / 0 | pass |
| 精良 | 铜鎏暖玉球 ball-bronze-jade | 无 | 0 / 0 | pass |
| 稀有 | 朱砂祥云球 ball-cinnabar-cloud | 有（橙红光晕） | 0 / 0 | pass |
| 史诗 | 玄铁星火球 ball-iron-starfire | 有 | 1 / 18 | pass |
| 神话 | 混沌太极球 ball-chaos-taiji | 有 | 1 / 17 | pass |
| 普通 | 竹韵凡尘球 ball-bamboo-dust | 无 | 0 / 0 | pass |
| 精良 | 红铜炉火球 ball-copper-furnace | 无 | 0 / 0 | pass |
| 稀有 | 沧海流云球 ball-sea-cloud | 有（蓝色光晕+环绕粒子） | 0 / 0 | pass |
| 史诗 | 麒麟瑞炎球 ball-qilin-flame | 有 | 1 / 16 | pass |
| 神话 | 苍龙乾坤球 ball-azure-dragon | 有 | 1 / 18 | pass |

- 17/17 局面 `Playing`、清砖 260/260 正常、球皮 id 生效；console error 0、exception 0。
- 证据：[实跑 README](evidence/2026-12-19-ball-skin-fx/README.md)、[拼图 1](evidence/2026-12-19-ball-skin-fx/contact-sheet-1.png)、[拼图 2](evidence/2026-12-19-ball-skin-fx/contact-sheet-2.png)、[probe.json](evidence/2026-12-19-ball-skin-fx/probe.json)。

## 4. 门禁与上传

| 检查 | 结果 | 证据 |
|---|---|---|
| 专项 `tests/ball-trail-rarity.test.mjs` + round4 + round26 | 12/12 通过 | 本轮终端输出 |
| 全量自动测试 / tsc | **404/404**、tsc exit 0 | `docs/validation/evidence/2026-12-19-ball-skin-fx-upload/precheck.log` |
| 架构 / UI 规格 / Cocos 兼容 | 通过（23 色无表外） | 本轮终端输出 |
| Release 构建与校验 | Cocos 3.8.8 `bytedance-mini-game;debug=false` 15 秒；528 文件、11,720,076 B、主包 2,249,078 B、主 JS SHA-256 `A0CE8270…D7D0C80B`、AppID/分包/裁自动化/语法通过 | `build-release.log`、`validate-release.log`、`package-size.log`、`bundle-markers.log` |
| 测试通道上传 | 版本 **0.1.5**，耗时 24.4 秒，预检 4 条非阻断警告；链接 <https://t.zijieimg.com/i42oXW1P/>，实测 302 解析 `version=0.1.5`、`version_type=latest`、最终 200 | `upload-attempt1.log`、`upload-receipt.json`、`link-check.log` |
| 归档 | `builds/v0.1.0-rc.42-ball-skin-fx/`（530 文件）与 zip 9,083,048 B（SHA-256 `36e91b3ae5d1051886d9dd5dfc41a2fbc8df4e2f26571aee7f74dd39ec6bab30`，完整性通过） | `archive-check.log`、`manifest.json` |

实跑环境：本地静态服务 `127.0.0.1:8792` + 无头 Chrome CDP `9338`，390×844×2，Web 调试包（2026-12-19 14:17 构建，11 秒）。

## 5. 边界与后续

- **仅上传抖音测试通道，版本 0.1.5**；不等于正式提交审核、审核通过或公开上线。
- 未提审、未上线、未做真机扫码复验；`fx-paddle-perfect` 未激活缺陷（R71）仍开放。
- 设置页“测试：解锁全部内容”按钮仍随包保留，正式提审/上线前必须移除并重新打包（R74）。
- 之前 0.1.4 链接不包含本次球皮肤光效统一，后续测试以 0.1.5 链接 <https://t.zijieimg.com/i42oXW1P/> 为准。
- Git：本轮提交 `c5577ba5f3e007b33dcfd8c70993ae42c3e321e8`（`feat: 球皮肤光效按品质统一并上传测试通道 0.1.5`，577 文件，0 临时/敏感文件），经 GitHub SSH 443 推送成功（`d9e8326..c5577ba main -> main`），远端 `refs/heads/main` 已核实为 `c5577ba5…`；`builds/*.zip` 按 `.gitignore` 仅留本地。
