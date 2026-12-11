---
title: UI 规格锁定表（AI 唯一合法值域）
status: draft
owner: AI
created: 2026-12-11
updated: 2026-12-11
source: game/assets/scripts/presentation/theme/tokens.ts + A 方向样张实测色板
tags: [ui, spec-lock, token, ai-constraint]
---

# UI 规格锁定表

## 0. 这份文件是干什么的

**它是 AI 在 UI 任务中唯一允许取值的仓库。** AI 不得发明本表之外的新颜色、新字号、新间距、新圆角。若确有需要，必须先在本表登记、说明理由、经用户确认后，才能使用。

代码事实源：`game/assets/scripts/presentation/theme/tokens.ts` 与 `semantic.ts`。本表是它们的镜像与扩展；若两者冲突，以代码为准并立即修正本表。

## 1. 色板（唯一合法色值）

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

**禁止**：任何未在上表的 hex 值；渐变色；系统默认蓝/红色；"看起来差不多"的近似色。

## 2. 字号（唯一合法字号）

| 档位 | 数值 | 用途 |
|---|---|---|
| display | 52 | 大标题 |
| title | 40 | 页面标题 |
| section | 32 | 分区标题 |
| body | 24 | 正文 |
| button | 24 | 按钮文字 |
| caption | 18 | 注释 |
| minimum | 16 | **绝对下限，不得更小** |

**禁止**：17、20、22、28 等表外字号；低于 16px 的文字。

## 3. 间距（唯一合法间距）

xs=4 / sm=8 / md=12 / lg=16 / xl=24 / xxl=32 / xxxl=48

**禁止**：表外间距数值。

## 4. 圆角与描边

- 圆角：pixel=0 / panel=8 / chip=4
- 描边：thin=1 / medium=2 / thick=3 / frame=4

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
