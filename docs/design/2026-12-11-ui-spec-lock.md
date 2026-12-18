---
title: UI 规格锁定表（AI 唯一合法值域）
status: active
owner: AI
created: 2026-12-11
updated: 2026-12-13
source: game/assets/scripts/presentation/theme/tokens.ts + A 方向样张实测色板 + 用户确认的 v3 终版方案 E03/E04
tags: [ui, spec-lock, token, ai-constraint]
---

# UI 规格锁定表

## 0. 这份文件是干什么的

**它是 AI 在 UI 任务中唯一允许取值的仓库。** AI 不得发明本表之外的新颜色、新字号、新间距、新圆角。若确有需要，必须先在本表登记、说明理由、经用户确认后，才能使用。

代码事实源：`game/assets/scripts/presentation/theme/tokens.ts` 与 `semantic.ts`。本表是它们的镜像与扩展；若两者冲突，以代码为准并立即修正本表。

## 1. 色板（唯一合法色值）

### 1.1 v3 炉城界面色板（20 个唯一界面色 + 3 个新增场景色 = 23 色）

2026-12-12 用户已确认 E04：追加 v3 色板，旧 PIXEL_PALETTE 与旧语义键暂留，待旧界面迁移完成后再评审移除。

**计数缺口（事实）**：终版方案称“24 色 + 3 场景色”，但主库 5.3 的界面表只有 20 个唯一色值，加 3 个新增场景色共 23 个；其余 3 个场景色复用 ember/cinnabar。不得发明缺失的 4 色，校验与测试按真实 23 色执行。新建/改造界面必须使用 FURNACE_CITY_PALETTE 与 v3.* 语义键。场景标识色只用于场景名和场景进度点；灯市街与绣坊分别复用 ember、cinnabar，不新增重复色。

| token | 色值 | 用途 |
|---|---|---|
| paper | #F3E6C8 | 面板主底 |
| paperShade | #E2D2AE | 面板次级区、条纹 |
| paperDeep | #C9B48A | 分隔线、底槽 |
| wood | #8A6244 | 木框、柜台 |
| woodDark | #5C3F2A | 木框暗边 |
| woodDeepest | #3A281C | 最外描边 |
| ink | #383846 | 正文、图标描边 |
| inkSoft | #5E5A58 | 次要文字 |
| inkOnDark | #FFF7E8 | 深底上的反白字 |
| ember | #D97836 | 主按钮填充、灯市街标识 |
| emberLight | #F2A33A | 顶部高光 |
| emberGlow | #FFE2A3 | 选中描边、强调数值 |
| emberDark | #A8522A | 底部暗边、主按钮文字暗影 |
| cinnabar | #C46B4E | 红点、危险、失败、绣坊标识 |
| jade | #4E8E8D | 成功、已完成 |
| jadeLight | #5AB6B3 | 成功态高光 |
| moss | #76B46D | 进度达成 |
| locked | #9A9488 | 未解锁文字 |
| lockedBg | #C4BFAE | 禁用底 |
| shadow | #2A2018 | 投影 |
| sceneTemple | #4D6D8A | 古寺标识 |
| sceneFarm | #60AB63 | 农庄标识 |
| sceneDock | #47ABA9 | 渡口标识 |

### 1.2 旧版色板（迁移期保留，不用于新界面）

以下 token 继续映射旧 PIXEL_PALETTE 与无前缀语义键，仅为未迁移代码保留。

| token | 色值 | 用途 | 来源 |
|---|---|---|---|
| canvas | `#0E2226` | 画布底色 | tokens.ts |
| panel | `#102428` | 面板底 | tokens.ts（A 样张主色实测一致） |
| raised | `#213A3E` | 抬升面 | tokens.ts |
| raisedStrong | `#2C4A4E` | 强抬升面 | tokens.ts |
| copper | `#B9532B` | 主行动色（熔炉橙） | tokens.ts（A-home 实测 `#C85F32` 同族） |
| copperDark | `#6F351D` | 主行动暗色 | tokens.ts |
| gold | `#F0C568` | 金边/选中/强调 | tokens.ts（A-battle 实测 `#D99C4A` 同族） |
| teal | `#58B7AA` | 成功态 | tokens.ts |
| ink | `#F8ECD2` | 正文主色 | tokens.ts |
| muted | `#B9C6BD` | 正文次色 | tokens.ts |
| danger | `#E06A5A` | 危险态 | tokens.ts |
| disabled | `#334B4D` | 禁用态 | tokens.ts |
| shadow | `#07181B` | 像素阴影 | tokens.ts |
| white | `#FFF7E8` | 反白文字 | tokens.ts |
| black | `#0B1A22` | 深色 | tokens.ts |

**禁止**：任何未在上表的 hex 值；渐变色；系统默认蓝/红色；"看起来差不多"的近似色。v3 主按钮的 inkOnDark/ember 对比度约 3.0，仅限大按钮并必须叠加 1 逻辑像素 emberDark 文字暗影；正文仍使用 ink/paper。

## 2. 字号（唯一合法字号）

单位均为**屏幕像素**；逻辑像素 = 屏幕像素 ÷ 2。效果图已确认统一使用基准页像素字体，真机继续使用 Noto；字体差异已知并接受，但必须逐页检查真机溢出。

| 档位 | 屏幕像素 | 逻辑像素 | 用途 |
|---|---|---|
| display | 52 | 26 | 结算结果标题 |
| title | 40 | 20 | 页面标题 |
| section | 32 | 16 | 分区标题、场景名 |
| body | 24 | 12 | 正文 |
| button | 24 | 12 | 大、中按钮及底部导航文字 |
| caption | 18 | 9 | 注释、小按钮文字 |
| minimum | 16 | 8 | **绝对下限，不得更小** |

**禁止**：17、20、22、28 等表外字号；低于 16px 的文字。

### 2.1 P02 底部导航页面级例外（2026-12-14）

- 仅用于 P02 场景大厅底部四格导航；其他页面与按钮默认值不变。
- 文字使用已登记的 `section` 档：32 屏幕像素 = 16 逻辑像素。
- 图标与文字间距使用 `xs`（4），左右内边距使用 `sm`（8）。
- 来源：页面问题卡第 14 条剩余项与用户继续修复指令；本次不新增字号或间距值。

## 3. 间距（唯一合法间距）

xs=4 / sm=8 / md=12 / lg=16 / xl=24 / xxl=32 / xxxl=48

**禁止**：表外间距数值。

## 4. 圆角与描边

- 圆角：pixel=0 / panel=8 / chip=4
- 描边：thin=1 / medium=2 / thick=3 / frame=4
- 选中描边：2 逻辑像素，颜色 emberGlow
- 阶梯切角：2×2 加 1×1
- 主按钮文字暗影：1 逻辑像素，颜色 emberDark

## 4.1 触控热区

- 普通可点击区域不小于 **40×40 逻辑像素 = 80×80 屏幕像素**。
- 图标按钮热区不小于 **48×48 逻辑像素 = 96×96 屏幕像素**，图标本身不放大。
- 对应代码：COMPONENT_SPEC.screen.minTouchTarget = 40、minTouchTargetScreen = 80、iconTouchTarget = 48、iconTouchTargetScreen = 96。

## 4.2 显示尺寸表（逻辑画布 360×640，成品 720×1280，整体 2 倍最近邻）

显示尺寸必须为偶数；制作尺寸 = 显示尺寸 ÷ 2。不得使用 1.333 等非整数缩放。

| 素材 | 制作（逻辑像素） | 显示（屏幕像素） | 备注 |
|---|---|---|---|
| 订单器物 25 件 | 32 / 48 / 64 / 96 | 64 / 96 / 128 / 192 | 按页面从四档取值 |
| 顾客 10 位 × 2 表情 | 48 / 56 | 96 / 112 | 头像 |
| 界面小图标 | 16 / 24 / 32 / 48 | 32 / 48 / 64 / 96 | 四档 |
| 战斗砖块 6 种 | 16×11 | 32×22 | 碰撞盒保持 33×22，视觉居中 |
| 余火球 2 态 | 17×17 | 34×34 | 碰撞半径 12，E02 已确认 |
| 背景 | 360×640 整页 | 720×1280 | 中心 1:1 裁切，不重采样 |
| UI 部件 | 直接画在 360×640 网格 | — | 面板/按钮/HUD/九宫格 |

## 5. 九宫格（本次修复重点）

九宫格 border 值**不写入本表硬编码**，但必须遵循以下规则：

1. 四角装饰区（金边、圆角）**不得被拉伸** —— border 必须覆盖完整装饰区。
2. 中间可拉伸区必须是纯色或简单纹理；**带文字/图标的图禁止设为 Sliced**。
3. Sprite 组件 Type 必须为 `Sliced`，不得用 `Simple` 硬拉。
4. 每个改成九宫格的素材，必须在验收记录里登记它的四个 border 值与对应截图。

## 6. 组件白名单

只允许使用已在 `components.ts` 中定义的组件形态。现有四档按钮变体（lg/md/sm/dock）是按钮的唯一形态。

**禁止**：新造按钮样式；深绿底白字这类表外变体；绕过组件直接手写 Sprite+Label 拼按钮。

## 7. 变更流程

任何对本表的修改必须：① 说明必要性；② 给出新值与来源；③ 更新 tokens.ts；④ 更新本表；⑤ 经用户确认。未经这五步，AI 不得使用新值。

## 8. 金色火焰标题（2026-12-13 用户指定）

用途：**只用于开场第一幕标题“炉火不熄”**。代码在 `game/assets/scripts/presentation/components/FlameTitle.ts`，取值常量 `TITLE_FLAME_RECIPE`（tokens.ts）。

| 部位 | 取值 | 来源 |
|---|---|---|
| 字身 | gold #F0C568 | §1.2 已登记 |
| 顶部亮边 | emberGlow #FFE2A3，描边档 medium（2） | §1.1、§4 |
| 下沿深金 | emberLight #F2A33A，描边档 thin（1） | §1.1、§4 |
| 底部暗边 | emberDark #A8522A，描边档 thick（3） | §1.1、§4 |
| 外描边 | woodDeepest #3A281C，描边档 frame（4），8 方向叠字 | §1.1、§4 |
| 火舌四层 | emberDark → ember → emberLight → emberGlow | §1.1 |
| 火星 | 4×4 方块（间距档 xs），emberGlow / emberLight | §1.1、§3 |

流程记录：① 必要性——用户点名要“金色带火焰效果的四个字”，v3 色板没有金色；② 取值与来源——金色取 §1.2 已登记的 gold，未新增任何 hex；③ tokens.ts 已加 `TITLE_FLAME_RECIPE`；④ 本节登记；⑤ 用户指令即确认，最终浓淡以用户看截图后的意见为准。

约束：

- 只允许出现在开场第一幕标题，不得改造成通用标题底板或挪到其他页面。
- 禁止加底板、蒙版、全屏叠加；火焰只画在文字背后与字间。
- 字号固定 display 52；放大需先批准新字号档。
- 描边用多层叠字实现，不依赖引擎描边/阴影功能。
- 标题节点中心即字的视觉中心；改动位置要重新实测截图，不能只改坐标。
