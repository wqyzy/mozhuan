---
title: 2026-12-18 暂停页新增退出游戏按钮验证记录
status: active
owner: AI
created: 2026-12-18
updated: 2026-12-18
source: 用户 2026-12-18 需求；本地 Web 实跑与抖音 Release 本地构建
tags: [validation, pause, exit, ui]
---

# 2026-12-18 暂停页新增退出游戏按钮验证记录

## 结论

暂停页原有「继续游戏」按钮下方新增「退出游戏」按钮（2026-12-18）。点击「退出游戏」放弃当前对局、返回标题主页，本局不结算（不计分、不扣炉钱、不产生待结算），之后可重新开炉。类型检查、架构、UI 规格、Cocos 兼容、新增测试与 Web 实跑均通过；Web 调试包与抖音 Release 本地包已重建并通过分包/裁剪/发布校验/包体门禁；**未上传测试通道、未生成新预览二维码、未提审、未上线、未提交 Git。**

## 改动

- `game/assets/scripts/data/text.ts`：新增文案 `sys.pause.exit = 退出游戏`。
- `game/assets/scripts/presentation/GrayboxView.ts` `setPaused`：暂停面板由 560×360 调至 560×500，标题/说明上移，`继续游戏` 位于 y=-14，新增 `退出游戏` 位于 y=-134（420×96，次级按钮样式），点击发送 `BACK_TO_HOME`。
- `tests/pause-exit.test.mjs`（新增，3 项）：退出文案与 `BACK_TO_HOME` 路由、两按钮不重叠且留在面板内、两按钮挂在暂停浮层上且取消暂停时浮层被移除。
- `scripts/capture-pause-exit.mjs`（新增）：实跑取证脚本。
- 证据目录：`docs/validation/evidence/2026-12-18-pause-exit/`。

## 验证

| 检查 | 结果 |
| --- | --- |
| TypeScript 严格检查 `tsc -p game/tsconfig.json --noEmit` | `TSC_OK` |
| 架构 / UI 规格 / Cocos 兼容 | ok / PASS（23 色）/ ok |
| 全量自动测试 | 353 项 341 通过，12 项为改前既有基线失败（B01–B06、B11–B16、B17–B18、palette-freeze），新增 `pause-exit` 3/3 通过 |
| Web 调试构建 | `build Task (web-mobile) Finished in (15 s)` |
| Web 实跑（390×844 @2x，无头 Chrome CDP） | 5 张截图，console error 0、exception 0 |
| 抖音 Release 本地重建 | `Finished in (17 s)` → AppID `tt92ade4100cde33e202` → v05/p0 分包 → 自动化接口已裁剪 → 发布校验 2306 文件、总包 16,656,870 B、主包 2,187,762 B、主 JS SHA-256 `D3851DF417A39D6FBBF6E05CCEB12447F5859378A5E29E75564F6A431AF30FB0` → 包体门禁通过；主包含「退出游戏」、不含 `__furnaceFireAutomation__` |

### 实跑探针摘要（`docs/validation/evidence/2026-12-18-pause-exit/probe.json`）

- 暂停浮层：`active=true`，面板 560×500，按钮 `继续游戏`（y=-14，420×96）与 `退出游戏`（y=-134，420×96），屏幕仍为 `Round`、状态 `RoundStart`。
- 点「继续游戏」：浮层消失，屏幕 `Round`，状态恢复 `Playing`。
- 点「退出游戏」：屏幕变为 `Home`，浮层消失，`state=null`，`pendingSettlement=null`，`coins=500` 未变，`completedOrders=[]`，主页面按钮为「开始营业」「玩法说明」。
- 退出后再开炉：回到场景大厅并重新开始同单，屏幕 `Round`、状态 `RoundStart`。
- 截图：`01-pause-overlay-with-exit.png`（暂停浮层两按钮）、`02-resumed-after-continue.png`、`03-pause-before-exit.png`、`04-home-after-exit.png`（返回标题主页）、`05-restart-round-after-exit.png`（可重新开炉）。

## 边界与待办

- 退出动作的语义是「放弃本局回首页」（不结算）；若以后希望改为直接关闭小游戏或回到场景订单页，仅需调整 `setPaused` 中退出按钮的命令。
- 未上传抖音测试通道、未生成新预览二维码、未提审、未上线、未提交 Git；抖音开发者工具需重新导入 `game/build/bytedance-mini-game` 查看新包，真机触摸仍待用户复验。
