---
title: P01 第一幕当前版本复核（用户已确认）
status: accepted
owner: AI
created: 2026-12-14
updated: 2026-12-14
source: 页面问题卡第 34 条；P01 既有任务卡；当前 Web 构建实跑截图与量化验收
tags: [ui, p01, validation, recheck, flame-title]
---

# P01 第一幕当前版本复核

- 状态：**用户已确认**（2026-12-14「确认无误」）。本轮只收口问题卡第 34 条，没有新增或修改游戏代码。
- 范围：P01 第一幕遮挡与金色火焰标题；回归检查第二、三幕以及 P02 首页、P03 铺子。
- 事实源：`docs/design/2026-12-11-ui-spec-lock.md` 与 `docs/design/2026-12-13-p01-flame-title-task-card.md`。

## 当前版本

- 使用现有 Web 调试构建：`game/build/web-mobile/index.html`，构建时间 2026-12-14 10:32:33。
- P01 相关源码最后修改时间早于该构建：`FlameTitle.ts` 与 `tokens.ts` 为 2026-12-13，`GrayboxView.ts` 为 2026-12-14 10:26:59。
- 运行环境：Chrome 158 headless，390×844 CSS 像素，2 倍像素密度；本地服务 `http://127.0.0.1:8765/index.html`。

## 逐项复核

| 验收项 | 结论 | 证据 |
|---|---|---|
| 第一幕无遮挡层 | 通过 | 排除标题、挂钩图、说明面板和按钮区域后，66 个采样行与背景原图的对比度全部为 1.00，未发现额外加色或横向分界 |
| 标题金色可读 | 通过 | 当前截图中“炉火不熄”四字为金色、带深色描边，在深色屋顶与白烟上均可读 |
| 火焰效果 | 通过 | 0.6 秒两帧标题区域平均像素差 2.71；运行时探针确认 `FlameTitle` 含 14 个子节点、12 个文字层 |
| 第二、三幕过渡层 | 通过 | 第二幕顶部/中部/底部对比度差 0.0009，第三幕 0.0005；旧分界附近无跳变 |
| 其他页面回归 | 通过 | P02 首页与 P03 铺子当前截图正常，未出现开场遮挡或标题样式外泄 |
| 运行稳定性 | 通过 | console error 0，exception 0 |

## 自动检查

- P01 相关测试：29/29 通过。
- UI 规格、架构、Cocos 兼容、TypeScript 类型检查：通过。
- 全量测试：241/244 通过；3 个旧素材测试因 `_temp` 中历史清单缺失无法启动，与 P01 无关。
- 工作区校验：最终通过（42 目录 / 116 必需文件 / 14 个允许根目录）。
- 本轮未重新构建，也未修改游戏源码；使用当前已存在且晚于 P01 源码的 Web 构建。

## 证据

- [修复前 / 当前版本整页对照](p01-current-compare.png)
- [修复前 / 当前版本标题放大对照](p01-current-title-compare.png)
- [当前版本三幕接触表](p01-current-three-slides.png)
- [当前版本第一幕](pages/p01-slide-1-a.png)
- [当前版本第二幕](pages/p01-slide-2.png)
- [当前版本第三幕](pages/p01-slide-3.png)
- [运行状态与截图哈希](pages/capture-evidence.json)
- [图像量化验收](acceptance.json)
- [P01 相关测试日志](logs/p01-tests.log)
- [UI 规格日志](logs/ui-spec.log)
- [架构日志](logs/architecture.log)
- [Cocos 兼容日志](logs/cocos-compat.log)
- 类型检查：通过（日志未保留）
- [全量测试日志](logs/test.log)
- [工作区校验日志](logs/workspace-validation.log)
- [工作区最终校验日志](logs/workspace-validation-final.log)

## 用户确认

1. 用户 2026-12-14 确认第一幕遮挡已消失、标题与火焰效果满意。
2. 页面问题卡第 34 条、P01 任务卡、阶段总结与项目状态已同步收口。
3. 对应长期经验已写入 `AGENTS.md` 12.1 第 8–10 条。
