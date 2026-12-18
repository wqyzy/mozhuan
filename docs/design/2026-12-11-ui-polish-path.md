---
title: 界面精细化打磨路径（模板与素材决策）
status: active
owner: AI
created: 2026-12-11
updated: 2026-12-11
source: 2026-12-11 项目现场审计 + GitHub/Cocos 官方文档核验
tags: [ui, 9patch, asset-strategy, template]
---

# 界面精细化打磨路径

## 一、结论先行

1. **现成模板项目：基本没有能直接抄的**。GitHub 上 Cocos UI 模板生态极其薄弱（搜索 `cocos creator ui template` 只得到零星个人项目）；官方 `cocos/cocos-example-ui`（170 star）最后推送停在 2023-05，`cocos/example-projects`（1320 star）停在 2023-01，均已不跟随 3.8.x 维护。FairyGUI-cocoscreator（628 star）停在 2024-08。这些仓库可作为"组件用法参考"，但**不能当作可直接套用的精美 UI 模板**。
2. **不需要外部生图模型**。项目已有 A 方向精致像素视觉系统、18 组正式素材、四档按钮变体、五档纹章。当前"丑"的病灶在**引擎内的组件配置层**（九宫格 border、文字 z 序、按钮状态收敛），不在素材本身。
3. **唯一值得抄的作业是你自己的设计稿**：`docs/design/previews/2026-12-09-visual-direction/A-*.png`（4 张 1440×2560），它是已确认方向，且和游戏内容完全对齐。

## 二、三层诊断

| 层 | 状态 | 说明 |
|---|---|---|
| 素材层 | 已就绪 | 18 组正式像素素材 + 四档按钮变体 + 五档纹章，足够支撑精细化界面 |
| 组件配置层 | **病灶** | 九宫格边距错位、文字节点 z 序遮挡、按钮态未收敛到标准件 |
| 设计参考层 | 已就绪 | A 方向 4 张大尺寸样张，可直接作为视觉基准 |

证据（2026-12-11 真机审计截图 `docs/validation/evidence/2026-12-11-remaining-assets-audit/web/`）：
- `03-scene-orders.png`、`05-tool-select.png`：面板边缘出现金黄色阶梯状撕裂 → 九宫格 border 参数错误，边角区域被拉伸。
- `05-tool-select.png`："推荐打法"上有灰白方块盖住文字 → 节点 z 序或遮挡关系错误。
- `03-scene-orders.png`：标题重影、"收集总分 0/500"被边框压住 → 文字与面板的层级/溢出设置问题。
- 按钮本身有描边质感，但"换货订单"深绿底白字与橙色主按钮是两套语法 → 标准件未收敛。

## 三、参考资源清单（按可用度排序）

| 资源 | 位置 | 用途 | 注意 |
|---|---|---|---|
| A 方向样张 | `docs/design/previews/2026-12-09-visual-direction/A-{home,orders,battle,settlement}-1440x2560.png` | **首要视觉基准** | 自己项目已确认方向，最准 |
| Cocos 官方九宫格文档 | `https://docs.cocos.com/creator/2.0/manual/zh/ui/sliced-sprite.html` | Sliced 模式原理、九宫格切分步骤 | 原理通用，编辑器操作以 3.8 为准 |
| 一键九宫插件 | `https://store.cocos.com/app/detail/9951` | 批量把四边 border 设为中点，适用于 3.8.x | 只改 `.png.meta` 的 border 字段，可逆 |
| cocos-example-ui | `https://github.com/cocos/cocos-example-ui` | 首页/商店/背包等常见 UI 组合 | 停在 2023-05，仅作组件拼法参考 |
| FairyGUI-cocoscreator | `https://github.com/fairygui/FairyGUI-cocoscreator` | 灵活 UI 框架 | 停在 2024-08；引入成本大于收益，**不建议此刻接入** |

## 四、执行路径

### 第 1 步：修九宫格（最高优先级，见效最快）
1. 挑撕裂最明显的 2-3 个面板素材（scene-orders、tool-select 底框）。
2. 在 Cocos 资源管理器选中图片 → 属性检查器 Sprite Frame → 编辑 → 拖动四条绿色分割线，让**四角装饰区不被拉伸**。
3. 确认 Sprite 组件 Type = `Sliced`，不要 `Simple`（Simple 会整图缩放导致撕裂）。
4. 或用「一键九宫」插件批量设中点值作为起始基准，再对个别图微调。
5. 验证：面板拉到任意尺寸，四角圆角/金边保持原样、中间纯色区填充。

### 第 2 步：修文字层级与溢出
1. 找出盖住文字的灰白遮罩节点（`05-tool-select.png` 的"推荐打法"），调整 z 序或删除。
2. 所有 Text 组件统一设 Overflow = `Shrink`（或 `Clamp`），避免长文本溢出边框。
3. 标题与边框保持安全间距（建议在制作样张时的金边内侧至少留 8px）。

### 第 3 步：按钮态收敛
1. 以现有 lg/md/sm/dock 四档按钮变体为**唯一标准**。
2. 逐页排查，把"野生按钮"（如深绿底白字的"换货订单"）替换为标准件。
3. 一页一页过，每页改完重新截图对比 A 方向样张。

### 第 4 步（可选，最后做）
- 仅在补材账本明确列出缺口时，才针对性生图；**不要为了"变好看"批量重生成素材**。
- pixelfx 的特效可作为战斗打击感的增强项，但它不修按钮和布局。

## 五、什么情况下才需要生图模型

| 情况 | 是否生图 |
|---|---|
| 现有素材拉伸撕裂、遮挡、粗糙 | 否，改配置 |
| 按钮/面板样式不统一 | 否，收敛标准件 |
| 补材账本明确列出的缺失素材 | 是，针对性补少量 |
| 全新视觉方向（推翻 A 方向） | 是，但要先有充分理由 |

**当前项目属于第 1-2 类，不需要生图。**
