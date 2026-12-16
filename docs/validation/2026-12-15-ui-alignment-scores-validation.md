---
title: 三处界面排版与订单得分显示验证
status: active
owner: AI
created: 2026-12-15
updated: 2026-12-15
source: 用户 2026-12-15 三张截图反馈；Cocos Creator 3.8.8 Web 调试包真实运行取证与项目自动测试
tags: [ui, alignment, p02, p05, choice, order-score, validation]
---

# 三处界面排版与订单得分显示验证

- **状态**：2026-12-16 已获用户确认；三处修复随 rc.35 重建并上传至抖音测试通道（版本 0.1.0），详见 [发布与侧边栏验证](2026-12-16-publish-sidebar-validation.md)。上传不等于正式提审或公开上线；未提交 Git。
- **范围**：按用户三张截图，只修首页四个快捷入口的图文列、改炉三/四选一的图文列、订单票券的逐单得分显示；不改素材、玩法、订单数据、路由和其他页面布局。

## 1. 改动结果

### 1.1 图 3：首页四个快捷入口分别对齐图标与文字

- 位置仍是 2×2 四个等宽按钮，顺序为炉具铺 / 场景宝箱，图鉴 / 设置，按钮尺寸与点击区域未改。
- 新增固定列参数 `SHORTCUT_COLUMNS`（`iconX: -54`、`labelLeftX: -30`，按钮本地坐标）：四个图标的中心都固定在 -54，四段文字的左边界都固定在 -30；不再因“炉具铺”“场景宝箱”“图鉴”“设置”字数不同而整组左右漂移。
- 实跑读取：4 个图标节点都是 48×48、`y=0`、素材已加载；4 段文字全部左对齐、字号 24、`y=0`。

### 1.2 图 1：改炉三选一的图标列与文字列固定

- 新增固定列参数 `CHOICE_CARD_COLUMNS`（`iconX: -222`、`labelLeftX: -176`，按钮本地坐标）：三张卡的图标中心都在 -222，文字列左边界都在 -176，文字框宽 466。
- 卡片仍是原来的两行文案（名称换行 + “收益｜代价”），两行共用一个左对齐文字框；图标 48×48，三张卡的字号均为 24。
- 同时检查了四选一：前三张字号 24，第四张“请帮手”的长文案只把自身字号缩到 19，四张卡的图标列与文字列位置不变，不裁切、不压边。
- `resolveButtonLayout` 只在显式传入 `iconX` 与 `labelLeftX` 时启用固定列；未传参数的其他按钮继续沿用原来的整组居中逻辑。多行文字宽度测量改为取最宽一行，不再把换行符当字宽累加。

### 1.3 图 2：每张古寺订单票券显示实得分、满分和差值

- 每张票券左侧三行使用同一条左边界 -170：标题 `y=32`、玩法/品级 `y=0`、得分 `y=-33`；右侧的原状态、炉钱、最佳时间三行保持不变。
- 满分 100 分与场景总分上限 500 = 5 × 100 的产品规则一致；只读取既有 `bestScore`，不改存档或计分。
- 四种显示状态：

| 状态 | 票券上的文字 | 颜色 |
|---|---|---|
| 已交货且 100 分 | `100/100 分 · 满分` | 绿色强调 |
| 已交货但未满分 | `96/100 分 · 还差 4 分` | 橙色提醒 |
| 当前可接、尚未得分 | `尚未得分 · 满分 100 分` | 次要灰色 |
| 未解锁 | `满分 100 分 · 未解锁` | 次要灰色 |

- 复现用户截图状态：古寺五单已交货，得分 100 / 96 / 100 / 96 / 100，场景总分 492/500；三张满分卡是三单 100 分，两张未满卡明确写“还差 4 分”。另截混合进度态验证“还差 8 分 / 尚未得分 / 未解锁”文案。

## 2. 验证结果

| 检查 | 结果 | 证据 |
|---|---|---|
| 新增固定列与得分显示回归测试 | **6 / 6 通过** | `evidence/2026-12-15-ui-alignment-scores/logs/alignment-tests.log` |
| 相关测试合计（新增 + P02 + P05 + A/B 界面返工） | **46 / 46 通过** | 同上 |
| 全量测试（项目 TypeScript 加载器，补入侧边栏能力后） | **299 / 312 通过；13 项为既有素材清单/旧断言失败**，与上轮记录的既有失败一致，非本轮引入 | `evidence/2026-12-16-publish-alignment-fixes/logs/full-tests.log` |
| TypeScript（Cocos 同版本，`--noEmit`） | 通过（无输出） | `evidence/2026-12-15-ui-alignment-scores/logs/typecheck.log` |
| UI 规格扫描 | 通过：23 个必需 v3 色、扫描 6 个文件、无表外颜色 | `evidence/2026-12-15-ui-alignment-scores/logs/ui-spec.log` |
| 架构检查 | 通过 | `evidence/2026-12-15-ui-alignment-scores/logs/architecture.log` |
| Cocos 兼容检查 | 通过 | `evidence/2026-12-15-ui-alignment-scores/logs/cocos-compat.log` |
| MVP 工作区校验 | 通过（42 目录 / 116 文件 / 14 根目录） | `evidence/2026-12-15-ui-alignment-scores/logs/workspace.log` |
| Cocos Creator 3.8.8 Web 调试构建 | 通过；本轮重建日志含 `build Task (web-mobile) Finished in (15 s)`；并行 P08 任务在 22:37 生成更新共享 Web 包后，本轮 22:52 对该最新构建重跑全部运行时断言与截图，仍 **35/35 通过** | `evidence/2026-12-15-ui-alignment-scores/logs/web-build.stdout.log`、`evidence/2026-12-15-ui-alignment-scores/logs/runtime-capture.log` |
| 真实运行断言 | **35 / 35 通过**；390×844、DPR 2；console error 0、exception 0 | `evidence/2026-12-15-ui-alignment-scores/runtime-evidence.json`、`evidence/2026-12-15-ui-alignment-scores/logs/runtime-capture.log` |

既有 13 项失败属于 B01/B02/B03/B06/B17/B18 素材清单/旧快照、P16 旧结算断言和 palette-freeze 快照，均未触及本轮三个界面改动；本轮新增的 6 项测试全部通过。

真实运行关键坐标（720×1280 设计坐标，读取自运行时节点）：

- 首页四个快捷图标中心 `x = -54, y = 0`，图标 48×48；文字左边界 `x = -30, y = 0`，字号 24。
- 改炉三选一图标中心 `x = -222, y = 0`，图标 48×48；文字左边界 `x = -176`，文字框宽 466，字号 24。
- 古寺五张订单的标题/玩法/得分三行全部左边界 -170，纵向位置分别 32 / 0 / -33；得分文字从 20 号字读取，满分 `[78,142,141]` 与未满分 `[168,82,42]` 两类颜色可区分。

## 3. 截图证据（均为本轮 Web 调试包真实运行截图）

- 首页： [整页](evidence/2026-12-15-ui-alignment-scores/pages/01-home-shortcuts.png) · [四入口特写](evidence/2026-12-15-ui-alignment-scores/home-shortcuts-detail.png)
- 古寺订单： [492/500 已交货态整页](evidence/2026-12-15-ui-alignment-scores/pages/02-ancient-temple-orders-492.png) · [得分特写](evidence/2026-12-15-ui-alignment-scores/orders-scores-detail.png) · [混合进度整页](evidence/2026-12-15-ui-alignment-scores/pages/03-ancient-temple-orders-mixed.png)
- 改炉： [三选一整页](evidence/2026-12-15-ui-alignment-scores/pages/04-choice-three-cards.png) · [三选一特写](evidence/2026-12-15-ui-alignment-scores/choice-three-cards-detail.png) · [四选一整页](evidence/2026-12-15-ui-alignment-scores/pages/05-choice-four-cards.png)

## 4. 复现与边界

- 复现脚本：`scripts/capture-ui-alignment-scores.mjs`（先启动指向 `game/build/web-mobile` 的本地 8765 服务与 Chrome 9222，再运行）；运行时快照与逐项断言在 `docs/validation/evidence/2026-12-15-ui-alignment-scores/runtime-evidence.json`。
- 本记录对应的三处修复已由用户在 2026-12-16 确认；随后为满足抖音必接侧边栏要求补充了设置页入口并重建 rc.35，最终在测试通道上传成功，详见 [发布与侧边栏验证](2026-12-16-publish-sidebar-validation.md)。并行 P08 布局任务在 21:57 后更新了共享工作树与 Web 包，三处修复已在最终 Web 构建与 rc.35 中重跑 35 项运行时断言并刷新截图。
- 改炉三/四选一用项目既有截图方式在运行时展示指定卡片以核对排版，未重新打一轮完整战斗流程；按钮位置、尺寸、命令和点击热区未改。
- 未提交 Git，未清理或迁移任何既有文件。
