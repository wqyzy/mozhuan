---
title: 最新抖音构建与预览同步复核
status: accepted
owner: AI
created: 2026-12-14
updated: 2026-12-14
source: 当前 Cocos 源码重新构建、抖音 IDE 实跑截图与预览二维码
tags: [ui, build, bytedance, preview, validation]
---

# 最新抖音构建与预览同步复核

- 状态：**已完成**。旧预览包未包含 12 月 14 日界面修改；本轮已从当前源码重新构建并生成新预览。
- 新预览：<https://t.zijieimg.com/i4YjC6bV/>
- 二维码：[furnace-fire-latest-preview.png](furnace-fire-latest-preview.png)
- 项目：`D:/ccproject/douyin-minigame-competition-mvp/game/build/bytedance-mini-game`
- AppID：`tt92ade4100cde33e202`

## 版本核对

| 项目 | 时间 / 结果 |
|---|---|
| 最新 UI 源码 | 2026-12-14 11:38 |
| 旧抖音构建包 | 2026-12-13 10:40，未包含后续 P01/P02/P04/P10 等修改 |
| 新抖音构建包 | 2026-12-14 12:36，Cocos 3.8.8 Release |
| 构建日志 | `build Task (bytedance-mini-game) Finished`；Cocos 退出码 36 为既有默认参数警告 |
| Release 校验 | 真实 AppID、主包语法、自动化 API 裁剪、分包配置通过 |
| 主包 SHA-256 | `409AE4B7D388E646C3CF5914D4501B81716CF2460565C5528AE8D3A2359F2D23` |

## 自动检查

- 聚焦 UI 回归：64/64 通过。
- 架构、Cocos 兼容、UI 规格：通过。
- 全量测试：234/246 通过；12 个失败均为已清理 `_temp` 清单或已废弃源素材目录缺失，与本次构建无关。
- 抖音 IDE 编译：成功。
- 模拟器 console error：0；存在素材 bundle 名称的回退警告，但页面正常加载，日志明确 `P0 assets ready; failures=0`。

## 实际运行画面

- [P01 开场](pages/p01-intro.png)：金色火焰标题、米色剧情面板、完整背景。
- [P10 战斗](pages/p10-battle.png)：核心 20/20、操作提示、暂停按钮与战斗砖阵。
- 运行窗口：抖音 IDE `windowId=2`，393×852 CSS 像素，2 倍截图。

## 证据

- [构建日志](build.log)
- [运行时上下文](runtime-context.json)
- [新预览二维码](furnace-fire-latest-preview.png)

## 边界

- 新预览链接已返回 HTTP 200，并指向当前 AppID 的 preview 通道。
- 手机端最终显示仍以用户扫码后的真机画面为准；本轮未代替用户完成真机验收。
