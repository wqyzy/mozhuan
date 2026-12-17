---
title: 2026-12-17 图鉴稀有订单整块渐变背景与流光改造验证记录
status: active
owner: AI
created: 2026-12-17
updated: 2026-12-17
source: 用户截图反馈 + Web 实跑截图 + 抖音 Release 本地重建
tags: [validation, codex, rarity, visual, effect]
---

# 2026-12-17 图鉴稀有订单整块渐变背景与流光改造验证记录

## 问题

用户反馈图鉴器物页里稀有（蓝）/史诗（紫）/神话（金）小订单卡片不够酷炫，原先只是几条淡淡的浅色海浪光带横过去，没有填满卡片背景，辨识度弱。

## 改动

- `game/assets/scripts/presentation/GrayboxView.ts`
  - 新增 `CODEX_RARITY_GRADIENT` 三套稀有度色板：蓝青（稀有）、紫粉（史诗）、金橙（神话），每套含深色 `deep` / 主色 `mid` / 亮色 `bright` / 流光 `sheen` / 星屑 `sparkle`。
  - 新增 `codexRowInset` 圆角内缩辅助与 `drawCodexRarityCellBackground`：把小订单内部约 104×104 的背景**整块铺满**深→主→亮动态渐变，叠加：
    1. 整块背景的颜色呼吸与上下流动亮带；
    2. 两道从卡片一侧扫到另一侧的斜向流光（宽光束 + 亮芯 + 反向副光束），横跨整张卡片；
    3. 5 颗闪烁的十字星屑与图标背后的柔光；
    4. 稀有度霓虹内框；选中时再叠暖金亮面 + 粗金框 + 左侧金条，确保花哨背景上选中态明显。
  - 稀有及以上已收集订单的器物名改为暖白字 + 深色描边（`enableOutline / outlineColor / outlineWidth`），保证在深色渐变上清晰可读；普通/精良保持原米色卡片与深色字不变。
  - 图鉴详情框与品级徽章背后的淡色海浪光效保留不变。
- 测试：`tests/round5-experience.test.mjs` 更新为断言整块渐变背景、双层流光、圆角内框、选中金条与文字描边，并禁止小订单再回到旧的浅色海浪调用。
- 取证脚本：`scripts/capture-round10-codex-rare.mjs`。

## 验证结果

| 检查 | 结果 |
| --- | --- |
| TypeScript 严格检查 | `TSC_OK` |
| 全量自动测试 | 343 项 331 通过，12 项既有失败与基线一致（B01–B06、B11–B16、B17–B18、palette-freeze） |
| 架构 / UI 规格 / Cocos 兼容 | 均通过（UI 规格 23 个必需 v3 色，无新增表外 hex 色） |
| Web 构建与实跑 | 构建 11 秒；无头 Chrome 实拍 4 张，console error 0、exception 0；探针确认 15 张稀有卡片特效 + 详情 1 + 徽章 1 共 17 个 glow 正常创建 |
| 抖音 Release 本地重建 | 2284 文件、总包 16,613,898 B、主包 2,178,839 B（v05 11,145,298 B、p0 3,289,761 B），主 JS SHA-256 `EE7C9B332B906DD1B5A2182F0FCE09D1C0B2BF6AACFC6164E22EDA9BCF79DAF0`；发布包与包体门禁通过，不含自动化接口 |

## 实跑对照（证据目录 `docs/validation/evidence/2026-12-17-round10-codex-rare/`）

- `01-codex-rare-grid.png`：25 件器物混合普通/精良/稀有/史诗/神话品级，蓝色、紫色、金色订单整块渐变铺满小卡片，斜向流光与星屑清晰可见，白色带描边名字可读。
- `02-codex-rare-grid-second-frame.png`：1.3 秒后再次截图，流光位置与亮度发生变化，确认整块背景持续流动。
- `03-codex-selected-normal-with-rare-grid.png`：选中普通卡片时与周围稀有渐变卡片并存不冲突。
- `04-codex-selected-epic.png`：选中史诗卡片时出现亮金框、左侧金条与暖金亮面，选中态明显。
- `probe.json`：特效数量、console/exception 记录（0/0）。

## 边界

- **未上传测试通道、未生成新预览二维码、未提审、未上线、未提交 Git**；抖音开发者工具需重新导入 `game/build/bytedance-mini-game`。
- 小订单背景用 Graphics 分 12 段绘制像素风渐变与流光，保留像素阶梯质感；若后续希望更细腻可提高分段数或改为预渲染渐变贴图。
- 证据：`docs/validation/evidence/2026-12-17-round10-codex-rare/README.md`。
