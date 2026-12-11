---
title: B01/B02/B03/B06 场景、面板、按钮与 HUD 素材验证
status: active
owner: AI
created: 2026-12-10
updated: 2026-12-10
source: B01/B02/B03/B06 批量样张、Pillow 处理脚本、Node 自动测试与人工接触表检查
tags: [validation, assets, ui, background, b01, b02, b03, b06, cocos]
---

# B01/B02/B03/B06 场景、面板、按钮与 HUD 素材验证

## 主agent整合结果

B01/B02/B03/B06 已由主agent接入总资源清单、场景背景、主面板、票券、对话框、按钮状态与战斗 HUD；rc.25 构建、159 项测试与 30 张运行截图通过。样张缺少的独立战斗背景、9-patch JSON、底部坞/小动作按钮保留现有回退并进入最终补材账本。

## 结论

本任务已完成 B01 场景与背景、B02 面板与边框、B03 按钮与交互组件、B06 进度/计时/提示条四组素材的切片、透明背景处理、色板收敛、最近邻缩放、Cocos `.meta` 配对与稳定资源 ID 登记。

- 逻辑素材：**40/40**。
- 源目录 PNG 副本：**120/120**。
- Cocos 引擎 PNG：**120/120**。
- PNG 纹理 `.meta`：**120/120**。
- 目录 `.meta`：**4/4**。
- TypeScript 映射模块及 `.meta`：**1/1**。
- Node 自动检查：**22/22 通过**，Node 测试文件 **5/5 通过**。
- 人工检查：四组接触表与逐格审视图已查看；未发现相邻格子混入、对象缺失或明显透明底残留。
- 判定：**PASS（带已知缺口）**。本判定只覆盖素材与映射模块，不代表 Cocos 运行页面、真机清晰度、触摸热区或提交门禁已通过。

## 验收范围

1. 每个资源 ID 保持稳定语义，导出路径不含扩展名，便于 Cocos 资源加载。
2. B01 背景输出 720×1280 与 360×640；B02 面板输出 32/64/128px 高版本及 720px 宽运行时版本；B03/B06 输出 32/64/128px 高版本。
3. 透明精灵使用 RGBA，四边保留 1px 透明边界；背景使用不透明 RGB。
4. 所有 PNG 收敛至不超过 96 个可见颜色，单文件小于 512KiB。
5. 所有 PNG 使用 Cocos nearest 过滤，源目录副本与引擎目录字节一致。
6. 资源映射模块导出 `B01_B06_RESOURCE_PATHS` 与 `B01_B06_FALLBACKS`。

## 各组实际对象与接入建议

### B01 场景与背景

| 源格 | 实际对象 | 资源 ID | 主尺寸 | 建议接入位置 |
|---:|---|---|---|---|
| 1 | 店铺外立面 | `v05.bg.storefront` | 720×1280 | 主页、店铺门面 |
| 2 | 铺内背景 | `v05.bg.shop.interior` | 720×1280 | 铁匠铺、炉具铺 |
| 3 | 城镇图鉴背景 | `v05.bg.town.atlas` | 720×1280 | 城镇图鉴、场景选择 |
| 4 | 灯市街日景 | `v05.bg.scene.lantern-street.day` | 720×1280 | 灯市街场景 |
| 5 | 古寺 | `v05.bg.scene.ancient-temple` | 720×1280 | 古寺场景 |
| 6 | 田园 | `v05.bg.scene.farmstead` | 720×1280 | 农庄场景 |
| 7 | 灯市街夜景 | `v05.bg.scene.lantern-street.night` | 720×1280 | 灯市街夜景、章节氛围 |
| 8 | 绣坊 | `v05.bg.scene.embroidery-workshop` | 720×1280 | 绣坊场景 |
| 9 | 渡口 | `v05.bg.scene.ferry-crossing` | 720×1280 | 渡口场景 |
| 10 | 章节过渡背景 | `v05.bg.chapter.transition` | 720×1280 | 章节过场、短引导 |

映射校准：第 3 格可见街市场景，按可见对象登记为城镇图鉴背景；第 4/7 格分别登记为灯市街日景/夜景。样张没有独立战斗背景，继续使用既有 `v05.bg.battle` 回退，待后续补材。

### B02 面板与边框

| 源格 | 实际对象 | 资源 ID | 运行时主尺寸 | 建议接入位置 |
|---:|---|---|---|---|
| 1 | 主页面板 | `v05.ui.panel.main` | 720×1095 | 主页中央面板 |
| 2 | 通用卡片框 | `v05.ui.panel.card` | 720×1015 | 订单、炉具、图鉴卡片 |
| 3 | 高订单票券 | `v05.ui.panel.order.tall` | 720×1088 | 竖向订单票券 |
| 4 | 宽订单票券 | `v05.ui.panel.order.wide` | 720×1085 | 较宽订单票券 |
| 5 | 战斗 HUD 框 | `v05.ui.panel.combat-hud` | 720×993 | 战斗顶部 HUD |
| 6 | 故事/对话框 | `v05.ui.panel.dialog` | 720×1132 | 剧情对话、过场说明 |
| 7 | 图鉴详情框 | `v05.ui.panel.codex` | 720×992 | 图鉴详情 |
| 8 | 套装奖励框 | `v05.ui.panel.reward` | 720×989 | 宝箱、套装奖励 |
| 9 | 库存道具卡 | `v05.ui.panel.inventory` | 720×981 | 库存、装备、道具卡 |
| 10 | 暂停覆盖面板 | `v05.ui.panel.pause` | 720×1037 | 战斗暂停覆盖层 |

映射校准：通用卡片实际为浅米色，不是提示词中的深青底；第 3/4 格均为竖向票券，按可见外形映射为高票券与较宽票券。面板尚未交付 9-patch JSON，接入时需补充 stretch/content/padding 参数并复核圆角与装饰是否被拉伸。

### B03 按钮与交互组件

| 源格 | 实际对象 | 资源 ID | 主尺寸 | 建议接入位置 |
|---:|---|---|---|---|
| 1 | 主按钮默认 | `v05.ui.button.primary.normal` | 149×128 | 主 CTA |
| 2 | 主按钮按下 | `v05.ui.button.primary.pressed` | 149×128 | 主 CTA 按下态 |
| 3 | 主按钮禁用 | `v05.ui.button.primary.disabled` | 150×128 | 主 CTA 禁用态 |
| 4 | 次按钮默认 | `v05.ui.button.secondary.normal` | 148×128 | 次按钮 |
| 5 | 次按钮按下 | `v05.ui.button.secondary.pressed` | 149×128 | 次按钮按下态 |
| 6 | 次按钮禁用 | `v05.ui.button.secondary.disabled` | 146×128 | 次按钮禁用态 |
| 7 | 返回/幽灵按钮 | `v05.ui.button.ghost` | 150×128 | 返回、取消 |
| 8 | 选中态按钮 | `v05.ui.button.selected` | 128×128 | 选中、确认、已完成 |
| 9 | 左切换箭头 | `v05.ui.button.arrow.left` | 147×128 | 场景/图鉴左切换 |
| 10 | 右切换箭头 | `v05.ui.button.arrow.right` | 147×128 | 场景/图鉴右切换 |

映射校准：第 8 格实际为对勾选中按钮，不是左箭头；左/右箭头顺延至第 9/10 格。样张没有底部模块坞按钮和小动作按钮，需后续补材或继续使用代码绘制回退。

### B06 进度、计时与提示条

| 源格 | 实际对象 | 资源 ID | 主尺寸 | 建议接入位置 |
|---:|---|---|---|---|
| 1 | 炉热条 | `v05.ui.hud.heat` | 202×128 | 炉热、超载蓄热 |
| 2 | 核心 HP 条 | `v05.ui.hud.core-hp` | 177×128 | 核心/Boss HP |
| 3 | 场景进度点 | `v05.ui.hud.scene-progress` | 766×128 | 场景轮播、订单进度 |
| 4 | 宝箱阈值分段条 | `v05.ui.hud.chest-threshold` | 212×128 | 等级宝箱阈值 |
| 5 | 连击计数器框 | `v05.ui.hud.combo` | 138×128 | 连击数字 |
| 6 | 计时器框 | `v05.ui.hud.timer` | 134×128 | 计时数字 |
| 7 | 护盾层数框 | `v05.ui.hud.shield` | 83×128 | 护盾层数 |
| 8 | 超载倒计时环 | `v05.ui.hud.overdrive` | 109×128 | 超载倒计时 |
| 9 | 通知/飘字框 | `v05.ui.hud.notification` | 191×128 | 战斗通知、飘字 |
| 10 | 新手提示条 | `v05.ui.hud.tutorial` | 191×128 | 短引导提示 |

映射校准：护盾层数样张为 2×3 层格，运行时需要按实际层数裁剪、遮罩或复用；所有 HUD 数字与文字均未烘焙，由运行时填充。

## 自动验证

执行命令：

`node --test tests/b01-b06-assets.test.mjs`

结果：

- Node 测试文件：5/5 通过。
- 细粒度判定：22/22 通过。
- 校验内容：manifest 计数、资源路径与回退、PNG 签名/尺寸、源副本字节一致、SHA-256、单文件大小、可见色板、透明通道、nearest 过滤、尺寸矩阵、接触表、目录元数据与 TypeScript 元数据。
- JSON 报告：[_temp/b01-b06-report.json](../../_temp/b01-b06-report.json)。

## 证据入口

- [B01 接触表](../../assets-source/furnace-fire/assets/asset-batch-20261209/processed/b01/contact-sheet.png)
- [B02 接触表](../../assets-source/furnace-fire/assets/asset-batch-20261209/processed/b02/contact-sheet.png)
- [B03 接触表](../../assets-source/furnace-fire/assets/asset-batch-20261209/processed/b03/contact-sheet.png)
- [B06 接触表](../../assets-source/furnace-fire/assets/asset-batch-20261209/processed/b06/contact-sheet.png)
- [B01 处理清单](../../assets-source/furnace-fire/assets/asset-batch-20261209/processed/b01/manifest.json)
- [B02 处理清单](../../assets-source/furnace-fire/assets/asset-batch-20261209/processed/b02/manifest.json)
- [B03 处理清单](../../assets-source/furnace-fire/assets/asset-batch-20261209/processed/b03/manifest.json)
- [B06 处理清单](../../assets-source/furnace-fire/assets/asset-batch-20261209/processed/b06/manifest.json)
- [资源映射模块](../../game/assets/scripts/data/asset-bundles-b01-b06.ts)
- [Node 测试](../../tests/b01-b06-assets.test.mjs)
- [处理脚本](../../scripts/process-b01-b06-assets.py)

## 已知缺口与障碍

1. B01 缺少战斗背景；B03 缺少底部模块坞按钮与小动作按钮。
2. B02 尚未交付 9-patch JSON，面板拉伸参数需接入时补充。
3. B01 灯市街日/夜景为样张可见对象派生，后续需确认运行时是否同时使用。
4. B06 护盾层数需按运行时层数做裁剪或遮罩。
5. 按任务约束未修改 `asset-manifest.ts`、`GrayboxView.ts`、README、STATUS、决策日志、实现日志或构建说明；主 agent 需统一合并映射与运行时接入。
6. 按任务约束未运行 Cocos 构建、未生成运行截图、未上传二维码。真实页面视觉、安全区、触摸热区、包体与真机清晰度仍需集成后验证。
7. 图片理解技能脚本因本机缺少视觉 API 凭据无法调用；已改用 Pillow 边界分析、逐格审视图和人工视觉核对完成映射校准。
8. 调试阶段导入处理脚本生成了 `scripts/__pycache__/process-b01-b06-assets.cpython-312.pyc`，位于任务写入范围外；受禁止删除约束未清理，需主 agent 或用户确认后处理。
