---
title: 2026-12-19 挡板三角火舌与预告卡清理验证
status: active
owner: AI
created: 2026-12-19
updated: 2026-12-19
source: 用户 2026-12-19 反馈（3 张截图）：挡板皮肤小三角形效果不要；敬请期待页右上角太阳、句号、右下角炉字印章不要
tags: [validation, paddle, skin, scene-hub, visual, furnace-fire]
---

# 2026-12-19 挡板三角火舌与预告卡清理验证

## 1. 结论

- 已删除神话挡板（`tier >= 5`：太极乾坤、苍龙乾坤等）在杆体上沿绘制的 5 个三角形火舌（`drawPaddleEmbers` 的 `if (tier >= 5)` 三角形绘制段）；原有小方块火星、两端上浮星屑与其他挡板专属特效全部保留。
- 已删除「敬请期待」预告卡右上角太阳（两次 `pixelDisc` 与辅助函数）、右下角朱砂印章方块/内框与「炉」字标签，并把主文案 `sys.scene.comingSoonMain` 的句号去掉（「敬请期待。」→「敬请期待」）。
- 预告卡其余底纹（双线内框、四角回纹、祥云、飞鸟、分隔纹、远山云雾、纸面尘点、书法题字）与所有位置保持不变；逐像素对照确认只有太阳、主文案行、朱砂印三处变化。
- 全量测试 **402/402** 通过，TypeScript/架构/UI 规格/Cocos 兼容通过；Web 调试包重建后实跑 5 张截图 + 探针 0 报错。**本轮只重建 Web 调试包，未重建抖音 Release、未重新上传测试通道、未做真机复验。**

## 2. 改动明细

| 层 | 改动 |
|---|---|
| 挡板特效 | `GrayboxView.ts` `drawPaddleEmbers`：删除 `if (tier >= 5)` 的三角形火舌（`g.moveTo(nx - 3, topY + 2)` 一组）与不再使用的 `topY`；保留 `[0, 0, 2, 3, 4, 6][tier]` 方块火星、史诗及以上两端上浮星火、移动时拖尾 |
| 预告卡节点 | `GrayboxView.ts` `makeSceneComingSoonCard`：删除右下角「炉」字标签（`seal` 及其 `font.title` 设置） |
| 预告卡底纹 | `GrayboxView.ts` `drawP02ComingSoonCardTexture`：删除 `pixelDisc` 函数与两次太阳绘制（含 `emberLight`）、删除朱砂印方块/内框线（含 `cinnabar`）；其余绘制顺序与坐标不变 |
| 文案 | `text.ts`：`"sys.scene.comingSoonMain": "敬请期待"`（去句号） |
| 回归测试 | `tests/round4-fixes.test.mjs`：改为断言 `drawPaddleEmbers` 不含 `if (tier >= 5) {` 与 `g.moveTo(`，保留方块星屑断言；`tests/p02-homepage-layout.test.mjs`：主文案无句号、无 `seal.font`、无 `pixelDisc(`、无朱砂印矩形、色键去掉 `v3.state.danger` |

## 3. 验证结果

| 检查 | 结果 | 证据 |
|---|---|---|
| 受影响专项（p02/round4/round26/round18/ui-issue） | 45/45 通过 | 本轮终端输出 |
| 全量自动测试（带 `tests/register-ts-loader.mjs`） | **402/402 通过** | 本轮终端输出 |
| TypeScript `--noEmit`（Cocos 内置 tsc） | 通过（exit 0） | 本轮终端输出 |
| 架构 / UI 规格 / Cocos 兼容 | 通过（23 个必需 v3 色无表外颜色） | 本轮终端输出 |
| 工作区校验 `validate-workspace.ps1` | 唯一报错为根目录下既有未授权目录 `.screenshots`（12:47:38 创建、早于本次任务，内含空 `.tmp`，非本次构建/截图产生）；未自动删除，已列清理候选待用户确认 | 本轮终端输出 |
| Web 调试构建 | `build Task (web-mobile) Finished in (14 s)` | `docs/validation/evidence/2026-12-19-paddle-teaser-cleanup/build-web.log` |
| 预告卡实跑 | 5 次右箭头翻到 `focus=5`（第 6 页）；文案「更多场景和玩法，」32 文楷 +「敬请期待」64 宋体；`sealTexts=[]`；子节点仅书法字 + 2 个文本 | `docs/validation/evidence/2026-12-19-paddle-teaser-cleanup/probe.json` |
| 预告卡像素对照 | 全图仅 3 处差异：太阳（橙像素 3343→0）、主文案行（去句号重新居中）、朱砂印（红像素 2308→4）；其余像素一致 | `docs/validation/evidence/2026-12-19-paddle-teaser-cleanup/README.md` |
| 战斗实跑（太极乾坤 / 苍龙乾坤） | `paddleLook` 生效、局面与 260 砖正常；两帧 3 倍放大图确认上沿与周围无三角形，方块星屑保留 | `docs/validation/evidence/2026-12-19-paddle-teaser-cleanup/zoom-*.png` |
| 运行时报错 | console error 0、exception 0 | `probe.json` |

实跑环境：本地静态服务 `127.0.0.1:8788` + 无头 Chrome CDP `9334`，390×844@2x，Web 调试包，关卡 `scene-lantern-street-1-light-hook`；脚本 `scripts/capture-round29-paddle-teaser-cleanup.mjs`。

## 4. 边界与后续

- 本轮只更新 Web 调试包与本地产物；**未重建抖音 Release、未上传测试通道**（当前测试通道 0.1.2 尚未包含本次清理），需要的话按 SOP 重建并重新上传。
- 未做真机扫码复验。
- `fx-paddle-perfect` 未激活缺陷（R71）仍开放，本次未改。
- 工作区校验唯一阻断项是根目录既有未授权目录 `.screenshots`（12:47:38 创建，早于本次任务，内含空 `.tmp`）；按规则未自动删除，清理候选：删除 `.screenshots`（含 `.tmp`）后可复跑通过。
- 本次新增/修改尚未提交 Git；工作区还保留上一轮（测试全解锁、加强砖裂纹）未提交改动，是否合并提交待用户确认。
