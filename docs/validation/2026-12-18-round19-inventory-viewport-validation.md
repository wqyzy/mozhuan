---
title: 2026-12-18 宝箱装备页可显示范围下延验证记录（第十九轮）
status: active
owner: AI
created: 2026-12-18
updated: 2026-12-18
source: 用户截图反馈「下方红框可显示范围再往下加大，否则以为只有 5 个」；本地测试、Web 实跑与抖音 Release 本地构建
tags: [validation, inventory, scroll, layout]
---

# 2026-12-18 第十九轮验证记录

## 结论

按用户截图反馈，把宝箱装备页的卡片可显示区域（视口）向下延伸，用掉原先底部那块空白：高屏初始就能看到第 6 行完整内容，并露出第 7 行顶部一截；普通 9:16 屏也会露出第 6 行一截，明显提示还能继续往下拖。列表、行距、按钮与滚动逻辑本身未改。

TypeScript、架构、UI 规格、Cocos 兼容、工作区门禁通过；全量 372 项测试 360 通过（12 项既有基线失败与改前一致）；Web 调试包实跑 3 张截图 0 报错；抖音 Release 本地重建通过发布包与包体门禁。**未上传测试通道、未生成新预览二维码、未提审、未上线、未提交 Git。**

## 改动

- `game/assets/scripts/presentation/GrayboxView.ts` `showSceneInventory`：
  - 原固定视口高度 `viewportHeight = 680`（顶部对齐第一张卡上沿，底部正好停在 5 行处，第 6 行及以后完全被遮住）。
  - 现按实际可见屏幕高度动态计算：读取 `ccView.getVisibleSize()`（因方法参数 `view: SceneInventoryView` 重名，引入 `view as ccView` 别名）、结合 `worldScale` 与 `safeArea.bottom` 求安全底边 `safeBottomY`，取 `availableViewportHeight = firstCardTop - (safeBottomY + 24)`，并 `clamp(680, 900)` 得到视口高度。
  - 顶部仍对齐第一张卡上沿；底部保留 24 设计像素安全间距；上限 900 保证最后一行始终留一截在视口外，保留“还能下滑”的提示。
- `tests/p06-scene-inventory-layout.test.mjs`：新增用例断言不再写死 680、动态高度公式存在，并按 390×844 @2x 与 720×1280 两组尺寸核算：高屏视口高度 859、第 6 行完整可见、第 7 行顶部露出；9:16 屏视口 720、第 6 行露出一截。

## 验证

| 检查 | 结果 |
| --- | --- |
| TypeScript `tsc --noEmit -p game/tsconfig.json` | 通过 |
| 架构 / UI 规格 / Cocos 兼容 | ok / PASS / ok |
| 全量自动测试 | **372 项 360 通过**；12 项既有失败（B01–B06、B11–B16、B17–B18、palette-freeze）与基线一致 |
| Web 调试构建 + 实跑 | `scripts/capture-round19-inventory-viewport.mjs` 3 张截图，console error 0、exception 0 |
| 抖音 Release 本地重建 | AppID `tt92ade4100cde33e202` → 分包 → 自动化接口裁剪 → 发布校验 **2310 文件、总包 18,308,725 B、主包 2,194,372 B、主 JS SHA-256 `3D5D73E1F2C00C8FD885FF78CC0C0C77905CB31B9D36429B551F3950113F0316`** → 包体门禁通过 |

### 实跑探针（`docs/validation/evidence/2026-12-18-round19-inventory-viewport/probe.json`）

- 390×844 @2x 高屏：`viewportHeight = 859`、`contentHeight = 940`、`maxOffset = 81`；向上拖后 `offset` 0 → **81**，第 7 行（不熄余火球 / 炉心挡板）完整可见。
- 360×640 @2x（9:16）：`viewportHeight = 720`、`maxOffset = 220`。
- 截图人工检查：
  - `01-inventory-tall-initial.png`：初始即显示 6 行完整卡片，并露出第 7 行卡片顶部与名称；
  - `02-inventory-tall-scrolled.png`：下滑后第 7 行完整显示，图标、名称、兑换价正常；
  - `03-inventory-9x16-initial.png`：9:16 屏显示 5 行完整卡片 + 第 6 行顶部一截，能看出还有更多内容。

## 边界

- 仅调整卡片视口高度，未改卡片尺寸、排序、滚动灵敏度与指示条逻辑；页面其余布局保持不变。
- 未上传测试通道、未生成新预览二维码、未提审、未上线、未提交 Git；抖音开发者工具需重新导入本地 `game/build/bytedance-mini-game`。
