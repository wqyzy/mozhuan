---
title: P01 开场第一幕修复证据（去遮挡 + 金色火焰标题）
status: active
owner: AI
created: 2026-12-13
updated: 2026-12-13
source: 用户 2026-12-13 指令；docs/design/2026-12-13-p01-flame-title-task-card.md
tags: [evidence, p01, intro, title, flame]
---

# P01 开场第一幕修复证据

## 1. 结论

- 用户看到的第一幕“遮挡”**不是背景图，也不是面板或蒙版**，是开场每一幕开始时的渐亮过渡层（代码名 `IntroFade`）：一块 720×1280 的深色 (18,14,11) 矩形，0.45 秒内从全不透明退到透明。
- 在高屏（390×844）上可见画面比 720×1280 更高，这块矩形只盖住中间，顶部 0–148 像素与底部 1537–1688 像素盖不到，因此出现横向分界；慢速无头浏览器把 0.45 秒的过渡定格，截图里就成了“常驻的一条浅带 + 画面发灰”。
- 处理：**第一幕不再有任何过渡层**；第二、三幕的过渡层改为按可见区域盖满全屏（消除横向分界，过渡本身保留）。
- 标题“炉火不熄”改为**金色叠字 + 背后四层火舌 + 上升火星**，取值全部来自规格锁定表：金色用已登记的 `gold` #F0C568，亮边 `emberGlow`、下沿 `emberLight`、暗边 `emberDark`、外描边 `woodDeepest`；火焰四层 `emberDark → ember → emberLight → emberGlow`。

## 2. 复现与验证环境

- 用独立副本构建，不占用工人正在使用的构建目录、浏览器和端口：`_temp/zcode-p01-sandbox`（构建产物在该副本内）。
- Cocos Creator 3.8.8，`platform=web-mobile;debug=true`；Chrome 158 headless，CDP 端口 9333，静态服务端口 8766；390×844、2 倍像素密度。
- 采集脚本 `capture-p01.mjs`，验收计算 `acceptance.py`，都在本目录，可直接重跑。
- 构建日志 `build-final-01.log`，完整采集记录 `capture-evidence.json`，验收数值 `acceptance.json`，全部门禁 `checks.txt`。

## 3. 验收结果（逐项）

| 项 | 标准 | 结果 | 数值证据 |
|---|---|---|---|
| 1 第一幕无遮挡 | 截图与背景原图逐行比对，对比度 1.00 ± 0.02、无横向分界 | 通过 | 全屏每 24 像素一行共 66 行，对比度全部 1.00、加色 0（`acceptance.json` → `acceptance1_no_veil`，无超差行） |
| 2 标题金色可读 | 四个字在深色屋顶和白烟上都清晰 | 通过 | `comparison-title.png`（3 倍）、`after-slide-1-a.png` |
| 3 带火焰且在动 | 两帧标题区域不同 | 通过 | 0.6 秒两帧平均像素差 2.7（`acceptance3_animating`），`after-slide-1-a/b` |
| 4 无表外值 | 规格检查通过 | 通过 | `checks.txt`：ui-spec、design-tokens、display-sizes 全过；字号 52（display） |
| 5 第二、三幕无横向分界 | 过渡中画面各条带压暗比例一致 | 通过 | 顶部/中部/底部对比度 0.6664/0.6666/0.6669（第二幕）、0.6666/0.6664/0.6665（第三幕）；旧分界 y≈150 各行 0.6666–0.6672 无跳变 |
| 6 不影响其他页面 | 首页、铺子页正常 | 通过 | `regression-p02-home.png`、`regression-p03-shop.png`；改动只落在开场代码路径 |
| 7 构建与测试 | 构建成功、测试全过 | 通过 | 构建“Finished”，221/221 测试、类型检查、架构/Cocos 兼容检查全过（`checks.txt`） |

## 4. 文件清单（sha256 前 16 位）

- `before-worker-capture-1643.png` 4a10658e657cf678 —— 修复前（工人 16:43 的截图，用户投诉状态）
- `after-slide-1-a.png` 3e425512d03d70c4 —— 修复后第一幕
- `after-slide-1-b-0.6s-later.png` 3a0052d43ee6b9c7 —— 0.6 秒后同一幕（火焰在动）
- `after-slide-2.png` dbefc8d5787c7a98 / `after-slide-3.png` 9ddd41f44605e686 —— 第二、三幕常态
- `after-slide-2-midfade.png` 726d1257d0dd0cfa / `after-slide-3-midfade.png` 215058d93bbd2bea —— 过渡进行中（全屏均匀压暗）
- `regression-p02-home.png` 887e83dc6967f92a / `regression-p03-shop.png` 89a30cb9ef3dc088 —— 其他页面抽查
- `comparison-screen.png` 屏幕级前后对照；`comparison-title.png` 标题 3 倍前后对照（同一裁剪框）
- `capture-evidence.json`、`acceptance.json`、`capture-p01.mjs`、`acceptance.py`、`build-final-01.log`、`checks.txt`

## 5. 已知限制（待验证）

- 只在电脑浏览器的网页版构建验证，**未在抖音真机或开发者工具验证**，需标“待真机复验”。
- 标题描边用多层叠字实现，不依赖引擎描边功能（本项目此前没用过该功能）。
- 工作区校验当前 3 条报错均来自 `2026-12-13-ui-page-round-04/` 下工人自己的复核文件缺 frontmatter，与本目录无关；本目录文件均已带 frontmatter。
- 第一幕、第二幕是不同背景图；本次只改了开场代码与标题，未改任何素材文件。
