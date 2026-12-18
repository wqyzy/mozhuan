---
title: 精品出炉卡、铺子炉具下拉滚动、图鉴页签保持与皮肤匹配验证
status: active
owner: AI
created: 2026-12-17
updated: 2026-12-17
source: 用户 4 张截图与文字反馈 + 源码/测试 + Web 实跑截图 + 抖音小游戏 Release 本地构建
tags: [validation, finale, shop, scroll, codex, skin, paddle, evidence]
---

# 精品出炉卡、铺子炉具下拉滚动、图鉴页签保持与皮肤匹配验证

## 一、结论

用户本轮提出的四张截图问题与两条战斗调整均已落地并验证：

1. **图 1 出炉卡片重做为精品证书卡**：换成游戏首页同源的羊皮卷九宫格外框（`v05.ui.user.homepage-v3.panel.dialog`，带四角回纹金饰）+ 胡桃木三层展示台 + 三重金/暗边框与四角回纹钉；器物背后改为三圈暖光 + 24 格刻度金环 + 16 道柔光 + 四颗菱形星屑的流光环（随 tick 慢转呼吸）；名称用墨色压羊皮纸 + 菱形分隔线；品质分与炉钱改为两块独立成绩牌（交付炉钱带金币图标）；顾客评价条为深胡桃木底双金线；顶部仍为红金牌匾“神品/精品/良品/粗品出炉”。卡片仍为常驻悬浮、点击收起。
2. **图 2 铺子炉具列表加高并支持下拉滚动**：每件炉具行高由 68 加高到 94（标题 22 号、说明 18 号，图标 52），8 行总内容高 836 放进 596 高的遮罩视口；视口右侧带轨道与滑块滚动条，上下拖动即可查看全部 8 件炉具，带惯性；拖动超过阈值立即取消行按钮按下态，松手不会误触购买。
3. **图 3 点击套装奖励不再跳回器物页**：根因是“套装奖励”页点击已解锁套装卡会触发 `SELECT_SKIN` → 重新进入图鉴并默认把页签重置为 `wares`。现在图鉴刷新时保留当前页签（`showCodexV05(..., keepTab)`），实跑点击已解锁套装后仍停留在“套装奖励”页，外观文字变为“当前外观：余火纹”。
4. **图 4 与战斗皮肤匹配**：
   - 宝箱与装备页 11 件球/挡板皮肤全部换成各自独立图标（青石/暖铜/鎏金/星火/回响/不熄余火球、旧木/余火纹/听火/玄铁/炉心挡板），不再共用同一张“余火球/火钳”占位图。
   - 战斗中有皮肤的余火球直接绘制 B17 专属球皮像素图（按每张素材核心球体逐张换算尺寸，核心约 20 世界像素，碰撞半径始终 9 不变），鎏金、回响、不熄等颜色各不相同；所有皮肤球都有拖尾，稀有度越高尾迹越长（档位 1~5 对应 4/7/10/13/16 段），双层“柔光带 + 亮芯”，史诗及以上尾迹撒像素星屑；白热超载仍切回发亮火焰球。
   - 挡板按已装备道具切换战斗外观：余火纹挡板 → A03 余火纹帧、炉心挡板 → A03 不熄炉心帧、玄铁/听火/旧木挡板在 A02 帧上按道具色着色；未装备挡板道具时回退到图鉴套装皮肤。用户确认“挡板效果做得不错”，动画帧、命中提亮、白热火焰与护盾弧线全部保留。
5. **两条战斗调整**：
   - 挡板加宽道具不再加高：之前 `displayHeight` 随 `displayWidth` 等比缩放导致加宽同时变高；现在素材杆体高度固定换算为 `PADDLE_HEIGHT`，加宽只横向拉长杆体。实测宽板生效前后：碰撞宽度 140→168、可见杆宽 140→168、可见杆高保持 21、素材框高保持 89.6（世界像素）。
   - 挡板整体比例收小：基准碰撞/可见杆体由 160×24 调整为 **140×21**（碰撞盒与素材杆体严格同宽同高），分光锤 70、风箱 126、铜镜 189、宽板 168，与球（直径 18）和砖（33×22）比例更协调。

自动测试 326 项中 314 项通过、12 项失败与基线完全一致；TypeScript、架构、UI 规格、Cocos 兼容门禁通过；Web 调试包与抖音小游戏 Release 本地包均已重建，实跑 11 张截图、控制台 0 错误 0 异常。

## 二、改动清单

- 物理/挡板尺寸：`game/assets/scripts/core/simulation.ts`
  - 新增导出 `BASE_PADDLE_WIDTH = 140`、`PADDLE_HEIGHT = 21`，工具/卡牌倍率改为基于基准宽度。
- 运行时：`game/assets/scripts/runtime/GrayboxGame.ts`
  - `showCodex(keepTab)` 透传保留页签；`chooseSkin` 在 Codex 页刷新时调用 `showCodex(true)`；无模拟兜底 `paddleWidth` 改 140。
- 表现：`game/assets/scripts/presentation/GrayboxView.ts`
  - 新增 `BALL_SKIN_DRAW_SIZE`、`INVENTORY_BALL_ICONS`、`INVENTORY_PADDLE_ICONS`、`PADDLE_ITEM_SKIN_FRAME`、`SHOP_TOOL_SCROLL`；
  - 重写 `startFinaleOverlay`（560×720 羊皮卷证书卡）；
  - 铺子 `showShop` 改为 `ShopToolViewport`（`MaskComponent.Type.GRAPHICS_RECT` 遮罩）+ `ShopToolContent` + 滚动条；新增 `onShopScrollStart/onShopScrollMove/onShopScrollEnd/applyToolScroll/drawToolScrollIndicator`，视口节点统一接触摸（行按钮事件冒泡），tick 处理惯性，`clearUI` 复位；
  - `showCodexV05` 增加 `keepTab`；`makeInventoryCard` 用独立皮肤图标；
  - `drawPaddle` 固定高度 + 装备皮肤帧映射；`drawBall` 使用 B17 球皮；`updateTrails`/`drawTrails` 重做拖尾。
- 测试：`tests/finale-overlay.test.mjs`、`tests/shop-guide-temple-layout.test.mjs`、`tests/ab-ui-rework.test.mjs`、`tests/ui-issue-pages.test.mjs`、`tests/display-sizes.test.mjs`、`tests/p06-scene-inventory-layout.test.mjs`、`tests/p17-codex-layout.test.mjs`、`tests/simulation.test.mjs`。
- 取证脚本：`scripts/capture-skin-scroll-card-rework.mjs`（新增）。

## 三、自动与门禁实测

| 检查 | 结果 | 说明 |
|---|---|---|
| TypeScript 严格检查 | 通过（0 错误） | `tsc -p game/tsconfig.json --noEmit` |
| 全量自动测试 | 326 项：314 通过 / 12 失败 | 12 项均为既有 B01–B06、B11–B16、B17–B18 与 palette-freeze 失败，与改动前基线一致 |
| 架构 / UI 规格 / Cocos 兼容 | 通过 | core 9 / services 3 / data 14；23 个必需 v3 色；迭代语法兼容 |

## 四、构建与实跑

- **Web 调试构建**：`platform=web-mobile;debug=true`，`build Task (web-mobile) Finished in (10 s)`；日志见 [logs/web-build.log](evidence/2026-12-17-skin-scroll-card-rework/logs/web-build.log)。首次在沙箱内出现进程派生失败/登录超时已终止并重跑，最终以 `Finished` 日志与产物时间戳为准。
- **实跑**：无头 Chrome 390×844@2x、11 张截图，`consoleErrors = 0`、`exceptions = 0`；证据见 [runtime-evidence.json](evidence/2026-12-17-skin-scroll-card-rework/runtime-evidence.json) 与 [截图目录](evidence/2026-12-17-skin-scroll-card-rework/README.md)。
  - 出炉卡：神品 92 分、良品 63 分；入场 1.07 秒与 4.63 秒后 `finaleOverlay.active=true`（常驻），点击后 `active=false`。
  - 铺子滚动：`offset 0 → 240`（`maxOffset=240`），拖到底后 `dragging=false`、惯性归零；拖动前后炉钱均为 1822（未误触购买）；截图对比“炉具置办”标题区与底部按钮区 0 像素变化、仅视口内容变化。
  - 图鉴：切到“套装奖励”后 `codexTab=sets`；点击已解锁套装卡后 `codexTab` 仍为 `sets`、`selectedSkin=ember-pattern`，可见文字为“当前外观：余火纹”。
  - 战斗皮肤：鎏金球加载 34×34 球皮精灵、回响球 38×38；拖尾段数 3→（随位移累积）；炉心挡板命中 A03 帧 2、玄铁挡板着色 `[120,132,142]` 并使用 A02 帧。
  - 宽板：`paddleWidth 140→168`、`spriteWidth 179.2→215.04`、`spriteHeight` 保持 `89.6`、`barVisibleHeight` 保持 `21`。
  - 运行时布局审计（[layout-audit.json](evidence/2026-12-17-skin-scroll-card-rework/layout-audit.json)）：卡片 560×720，子节点顺序为 羊皮卷→展示台→光环→器物→星级→分隔线→名称→两块成绩牌→评价条→牌匾；铺子 8 行均为 532×94；装备页 11 个皮肤图标 id 互不重复（6 球 + 5 挡板）。
  - 截图像素补充核对：神品卡提示文字区域 236 个亮像素、四星 876 个金色像素、名称 932 个墨色像素、光环中心行 107 个暖色像素、评价条 9225 个非底色像素、成绩牌数值 2329 个墨色像素，均确认实际渲染；铺子 03/04 截图中滚动条滑块由顶部（金色覆盖 y100~300）移到底部（金色覆盖 y-240~100），视口内横线有内容、视口外 y=-262 处为面板底边框且左右下角饰未被行卡片压住；战斗 09 截图下半场金色像素 1778（默认旧截图 386），确认鎏金球与拖尾实际出现在画面上。
- **抖音小游戏 Release 本地构建**：`build Task (bytedance-mini-game) Finished in (19 s)`；补 AppID `tt92ade4100cde33e202`、补 v05/p0 分包、裁剪自动化接口、发布包与包体门禁均通过：2272 文件、总包 16,661,073 B（限 20,971,520）、主包 2,152,828 B（限 4,194,304）、v05 分包 11,218,484 B、p0 分包 3,289,761 B；主 JS SHA-256 `1DECACABDD321AF6BCDA2D9FFC06528AF2BEA2B4A9A6E06F6E7CC23B4341C54B`；新标识 `FinaleStage`/`ShopToolViewport`/`onShopScrollStart` 与皮肤资源 id 已确认进入抖音包。日志见 [logs/bytedance-build.log](evidence/2026-12-17-skin-scroll-card-rework/logs/bytedance-build.log)。

## 五、逐项对照（用户反馈 → 处理 → 证据）

| 用户反馈 | 处理 | 证据 |
|---|---|---|
| 图 1 卡片太粗糙，要精品卡片 | 羊皮卷九宫格 + 胡桃木展示台 + 流光刻度光环 + 星级 + 双成绩牌 + 评价条 | [神品卡](evidence/2026-12-17-skin-scroll-card-rework/01-finale-card-divine.png)、[良品卡](evidence/2026-12-17-skin-scroll-card-rework/02-finale-card-good.png) |
| 图 2 太挤，行调高，放不下用下拉滚动 | 行高 68→94、遮罩视口 596 高、滚动条 + 惯性 + 拖动取消点击 | [铺子顶部](evidence/2026-12-17-skin-scroll-card-rework/03-shop-top.png)、[滚动到底](evidence/2026-12-17-skin-scroll-card-rework/04-shop-scrolled-bottom.png) |
| 图 3 点击按钮跳回图鉴页 | 刷新图鉴保留当前页签 | [套装奖励](evidence/2026-12-17-skin-scroll-card-rework/05-codex-sets.png)、[点击后仍在套装页](evidence/2026-12-17-skin-scroll-card-rework/06-codex-sets-after-select.png) |
| 图 4 球和挡板皮肤一样、没更新 | 宝箱/装备页独立皮肤图标；战斗球用专属球皮与分档拖尾；挡板按装备道具切换外观 | [装备列表](evidence/2026-12-17-skin-scroll-card-rework/07-inventory-all-skins.png)、[鎏金球+炉心挡板](evidence/2026-12-17-skin-scroll-card-rework/08-battle-gold-ball-heart-paddle.png)、[鎏金球拖尾](evidence/2026-12-17-skin-scroll-card-rework/09-battle-gold-ball-trail.png)、[回响球+玄铁挡板](evidence/2026-12-17-skin-scroll-card-rework/10-battle-echo-ball-iron-paddle.png) |
| 加宽道具还加高 | 杆体高度固定为 PADDLE_HEIGHT，只横向拉长 | [宽板生效](evidence/2026-12-17-skin-scroll-card-rework/11-battle-wide-only.png) 与 runtime-evidence |
| 挡板尺寸略大，与球/砖不协调 | 基准 160×24 → 140×21，碰撞与可见杆体同步收小 | runtime-evidence `paddleBeforeWide` |

## 六、边界与待办

- **未上传抖音测试通道、未生成新预览二维码、未提审、未上线、未提交 Git。**
- 抖音开发者工具需重新打开/导入 `game/build/bytedance-mini-game` 加载新包。
- 实跑为无头 Chrome Web 构建；真机触摸（尤其是列表拖动手感）、动画流畅度与抖音 IDE 预览仍需用户复验。
- 本轮截图取证期间图片预览工具后端报错，未能逐张人工目检；已通过像素采样确认卡片分区配色/羊皮纸/牌匾/展示台/评价条渲染，且模块测试 + 运行探针覆盖了全部坐标与状态；建议用户复验时重点看新出炉卡与铺子滚动。
- `scripts/build-rule-compendium.mjs` 生成的规则图鉴仍为上一版内容，尚未纳入本轮挡板尺寸与皮肤表现说明。
