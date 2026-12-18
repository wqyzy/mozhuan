---
title: 挡板重做、战斗碰撞修复与界面排版修复验证
status: active
owner: AI
created: 2026-12-16
updated: 2026-12-16
source: 用户 6 张截图反馈 + 代码与测试 + Web 调试构建实跑 + 抖音小游戏 Release 本地构建
tags: [validation, combat, paddle, layout, evidence]
---

# 挡板重做、战斗碰撞修复与界面排版修复验证

## 一、结论

用户截图指出的四类问题已全部处理并验证：

1. **挡板素材与显示错位**：旧皮肤挡板是紧贴内容裁剪后再拉伸的 128px 图，可见杆体比碰撞盒宽一圈、且烘死了椭圆阴影；新版重做了 A02 默认 8 帧与 A03 三套皮肤，可见杆体宽度严格等于碰撞盒宽度（实测 `barVisibleWidth = paddleWidth`），杆高对齐模拟层 24 世界像素；不再烘入任何椭圆阴影。
2. **挡板动态与白热火焰**：默认挡板保留待机/左右移/命中/护盾/白热/回稳动画帧；皮肤挡板新增待机火星、拖动倾斜与速度线、命中提亮。白热超载时在挡板后方绘制与首页标题火焰同一套公式/配色/12 帧节奏的四层火舌与火星，不再出现椭圆色块；方形护盾图标不再被拉伸盖在挡板上。
3. **战斗物理问题**：
   - “球从铁块之间穿过”：回弹砖（铁块）的 0.06 秒冷却只抑制重复碰撞事件，碰撞本身始终生效，球不会再在连续回弹砖之间被漏判穿透。
   - “球打中砖但砖不消失”：白热穿透时沿途可破坏砖块（含 2 血夹灰砖）一次穿过即彻底击碎；夹灰砖受击后裂纹与缺角更明显，避免“打中了像没反应”的观感。
4. **界面排版**：
   - 结算页改为整块大框垂直分层，分享/继续/返回按钮全部移到框下，文字与按钮不再压住边框。
   - 铺子 8 件炉具行高、间距与内边距加大，末行不再贴住/压住底框。
   - 选炉具页改为 3×3 格子（不带炉具 + 8 件炉具全部直接可见），下方固定得失说明区，移除“翻页”按钮遮挡文字的问题。
   - 图鉴套装奖励三行加大并与外观框分离，返回圆钮不再压住标题牌匾；外观预览改用与战斗同源的挡板帧，按 2:1 原比例显示。

自动测试 319 项中 307 项通过、12 项失败与改动前基线完全一致；TypeScript、架构、UI 规格、Cocos 兼容门禁通过；Web 调试包与抖音小游戏 Release 均重建成功，实跑 14 张截图、控制台 0 错误 0 异常。

## 二、改动清单

- 规则/物理：`game/assets/scripts/core/simulation.ts`
- 界面/表现：`game/assets/scripts/presentation/GrayboxView.ts`、`game/assets/scripts/data/text.ts`
- 编译门禁顺手修复：`game/assets/scripts/runtime/GrayboxGame.ts`（pending settlement 补齐 QualityResult 必需字段）
- 素材生成：`scripts/generate-paddle-frames.py`（新增，可复现）
  - 覆盖 `game/assets/v05/core/A02/` 8 帧与 `sprite-sheet.png`、`game/assets/v05/core/A03/` 3 帧与 `sprite-sheet.png`
  - 同步 `game/assets/v05/asset-manifest.json` 中这 13 个文件的 `bytes` / `sha256` / `sourceSha256` 与 `totalBytes`
- 测试：`tests/simulation.test.mjs`、`tests/ab-ui-rework.test.mjs`、`tests/p08-tool-select-layout.test.mjs`、`tests/p17-codex-layout.test.mjs`、`tests/shop-guide-temple-layout.test.mjs`、`tests/ui-issue-pages.test.mjs`
- 取证脚本：`scripts/capture-paddle-layout-rework.mjs`（新增）

## 三、自动与门禁实测

| 检查 | 结果 | 说明 |
|---|---|---|
| TypeScript 严格检查 | 通过（0 错误） | `tsc -p game/tsconfig.json --noEmit` |
| 全量自动测试 | 319 项：307 通过 / 12 失败 | 12 项均为既有 B01–B06、B11–B16、B17–B18 素材报告与 palette-freeze 失败，与改动前基线相同 |
| 新增物理回归测试 | 通过 | 回弹砖冷却内连续碰撞不再穿透；白热一次穿过击碎 2 血夹灰砖 |
| 架构检查 | 通过 | core 9 / services 3 / data 14 |
| UI 规格检查 | 通过 | 23 个必需 v3 色，0 处表外颜色 |
| Cocos 兼容检查 | 通过 | 迭代语法兼容 |
| 5 订单 × 9 工具可通性 | 45/45 过关 | 白热改为一次穿过即碎后重新标定确定性种子，最大用时 100.8 秒 |

## 四、构建与实跑

- **Web 调试构建**：Cocos Creator 3.8.8，`platform=web-mobile;debug=true`，`build Task (web-mobile) Finished in (22 s)`；日志见 [logs/web-build.log](evidence/2026-12-16-paddle-layout-rework/logs/web-build.log)。
- **实跑**：无头 Chrome 390×844@2x，14 张截图，`consoleErrors = 0`、`exceptions = 0`；证据见 [实跑记录](evidence/2026-12-16-paddle-layout-rework/runtime-evidence.json) 与 [截图目录](evidence/2026-12-16-paddle-layout-rework/README.md)。
- **关键探针**：
  - 默认挡板（风箱，宽 144）：`barVisibleWidth = 144`、`barVisibleHeight = 21.6`（杆体与碰撞宽度一致）；
  - 不熄炉心皮肤（宽 160）：`barVisibleWidth = 160`、`barVisibleHeight = 24`；
  - 选炉具页可见文字同时包含 8 件炉具名称与“不带炉具”，无翻页按钮；
  - 失败结算页文本全部在框内输出，无遮挡；
  - 新 A02 白热帧 SHA-256 `92B34F1F…40EAEC` 已确认进入 Web 与抖音两个构建产物。
- **抖音小游戏 Release 本地构建**：`build Task (bytedance-mini-game) Finished in (1 min 14 s)`；补 AppID `tt92ade4100cde33e202`、补 v05/p0 分包、裁剪自动化接口、发布包与包体门禁均通过：2272 文件、总包 16,650,950 B（限 20,971,520）、主包 2,142,705 B（限 4,194,304）、v05 分包 11,218,484 B、p0 分包 3,289,761 B；主 JS SHA-256 `2ACC708D…B8EE4`。日志见 [logs/bytedance-build.log](evidence/2026-12-16-paddle-layout-rework/logs/bytedance-build.log)。

## 五、逐项对照（用户反馈 → 验证截图）

| 用户反馈 | 处理 | 截图/证据 |
|---|---|---|
| 图 2/图 4 挡板粗糙、太宽太厚、漏接 | 新 A02/A03 素材；杆体=碰撞盒；皮肤不再拉伸压扁 | [挡板帧预览](evidence/2026-12-16-paddle-layout-rework/paddle-frames-preview.png)、[默认挡板](evidence/2026-12-16-paddle-layout-rework/07-battle-default-paddle.png)、[不熄炉心](evidence/2026-12-16-paddle-layout-rework/10-battle-skin-heart.png) |
| 白热下方椭圆很丑，要首页跳动火焰 | 四层火舌 + 火星，复用首页标题火焰公式与配色，12 帧一拍 | [默认白热](evidence/2026-12-16-paddle-layout-rework/09-battle-default-overdrive.png)、[皮肤白热](evidence/2026-12-16-paddle-layout-rework/13-battle-skin-heart-overdrive.png) |
| 挡板游戏过程中要有动态变化 | 待机双帧、左右移帧、命中帧、护盾帧、白热帧、回稳帧；皮肤待机火星/拖动倾斜/速度线/命中提亮 | 同上及 [护盾状态](evidence/2026-12-16-paddle-layout-rework/08-battle-shield-status.png) |
| 球打中砖但砖不消失 | 白热一次穿过即碎（含夹灰砖）；夹灰砖裂纹与缺角增强 | `tests/simulation.test.mjs` 新增/更新用例 |
| 球从铁块之间穿过 | 回弹砖冷却只抑制事件、不再跳过碰撞 | `tests/simulation.test.mjs` 新增用例 |
| 图 1 结算文字/按钮压边框 | 结算整块大框垂直分层、按钮全部置于框下 | [失败结算](evidence/2026-12-16-paddle-layout-rework/14-settlement-fail.png) |
| 图 3 元素多挤压文字、压边框，想一次性适配所有道具 | 铺子行高/间距加大；选炉具改为 3×3 全部可见 + 下方得失说明，无翻页遮挡 | [铺子 8 件](evidence/2026-12-16-paddle-layout-rework/01-shop-8-tools.png)、[选炉具](evidence/2026-12-16-paddle-layout-rework/02-tool-select-default.png)、[选中分光锤](evidence/2026-12-16-paddle-layout-rework/03-tool-select-split-hammer.png) |
| 图 4 图鉴排版与挡板预览 | 套装奖励行高加大并与外观框分开；返回钮不压牌匾；外观预览换新挡板帧、原比例 | [图鉴套装奖励](evidence/2026-12-16-paddle-layout-rework/06-codex-sets.png) |

## 六、边界与待办

- **未上传抖音测试通道、未生成新预览二维码、未提审、未上线、未提交 Git。**
- 抖音开发者工具需要重新打开/导入 `game/build/bytedance-mini-game` 才会加载新包（IDE 会缓存旧目录）。
- 本轮实跑为无头 Chrome Web 构建；真机触摸、性能与抖音 IDE 实机预览仍需用户复验。
- `scripts/validate-v05-assets.mjs` 仍报既有缺文件（字体与部分旧用户 UI 文件已在前面轮次归档/清理），非本轮引入；本轮改动的 13 个 A02/A03 文件哈希已与新清单一致。
- 规则图鉴 Rev.3 中白热描述仍为“每块 0.35 秒结算一次”，与本轮“一次穿过即碎”的新行为有轻微出入，后续重生成图鉴时同步。
