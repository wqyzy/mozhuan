---
title: 固定“炉火不熄”标题页为首页验证记录
status: active
owner: AI
created: 2026-12-14
updated: 2026-12-14
source: 当前源码 Web/Release 构建、首页路由测试、Chrome 实跑截图与 P01 基准量化比较
tags: [ui, homepage, p01, routing, validation]
---

# 固定“炉火不熄”标题页为首页

- 状态：**代码与 Web/Release 验证通过；首页灯钩已按用户要求移除；抖音 IDE 编译与真机复验待办**。
- 任务卡：[固定“炉火不熄”标题页为游戏首页](../../../design/2026-12-14-homepage-title-task-card.md)。
- 用户确认：采用“固定标题页，一键进大厅”；启动和游戏内返回首页均显示 P01 第一幕，主按钮“开始营业”直接进入 P02 场景大厅。

## 逐项验收

| 验收项 | 结果 | 证据 |
|---|---|---|
| 新存档启动进入标题首页 | 通过 | [新存档首页](pages/01-new-save-home.png)；运行状态 `Home`，仅一个“开始营业”按钮 |
| 老存档启动进入标题首页 | 通过 | [老存档首页](pages/03-old-save-home.png)；通过自动化存档加载入口注入 `introSeen=true` 后仍进入 `Home` |
| 首页一键进入大厅 | 通过 | [场景大厅](pages/02-scene-hub.png)；真实坐标点击“开始营业”后状态由 `Home` 变为 `SceneHub` |
| 成功结算返回首页 | 通过 | [成功结算](pages/04-settlement.png) → [返回首页](pages/05-return-home.png)；真实坐标点击“返回首页”后状态为 `Home` |
| 失败结算返回首页 | 通过 | [失败结算](pages/06-failed-settlement.png) → [返回首页](pages/07-failed-return-home.png)；保留“立即重打”，次按钮为“返回首页” |
| 首页无灯钩素材 | 通过 | [当前首页](pages/01-new-save-home.png)与[基准对照](homepage-baseline-compare.png)；P01 第一幕中的 `v05.ware.denggou` 已删除，截图确认无器物精灵 |
| 首页视觉与已验收 P01 一致 | 通过 | 标题、背景、说明面板与按钮位置不变；排除标题动效、面板、粒子和按钮区后，背景平均像素差 0.1279，差异大于 10 的像素比例 0.0024，视觉对照确认仅灯钩消失 |
| 自动测试与静态检查 | 通过 | 聚焦测试 54/54；类型检查、UI 规格、架构、Cocos 兼容、工作区校验通过 |
| Web 与 Release 构建 | 通过 | 两次构建均出现 `Finished`；Cocos 退出码 36 为项目已知默认参数/worker 收尾现象，以产物和运行结果共同判定 |
| Release 语法、AppID、自动化裁剪、包体 | 通过 | Release 主包 2,095,555 字节，总包 16,066,020 字节；主包 ≤4MB、总包 ≤20MB；自动化接口已裁剪 |
| 抖音 IDE 编译与新预览 | 待复验 | 本机 `douyinide` 命令不存在，官方协议唤起后仍未注册；未执行 IDE 编译，未生成新真机二维码 |

## 运行证据

- 浏览器：Chrome 158 headless，390×844 CSS 像素，2 倍像素密度。
- Web 构建：`game/build/web-mobile/index.html`。
- 实跑脚本：[capture-homepage-title-flow.mjs](../../../../scripts/capture-homepage-title-flow.mjs)。
- 原始状态、按钮、截图路径与控制台记录：[runtime-evidence.json](runtime-evidence.json)。
- 7 个动作全部通过；console error 0，exception 0。
- 基准量化：[homepage-baseline-metrics.json](homepage-baseline-metrics.json)。

## 自动检查

- 聚焦回归：54/54，通过。
- 全量回归：243/255，通过 243、失败 12；12 项均为已清理的旧素材目录或 `_temp` 历史清单缺失，与本次首页改动无关。
- TypeScript：通过。
- UI 规格：通过，未引入表外颜色。
- 架构与 Cocos 兼容：通过。
- 工作区 validator：通过（42 目录 / 116 必需文件 / 14 个允许根目录）。

## 构建证据

- [Web 构建日志](logs/web-build.log)
- [Release 构建日志](logs/release-build.log)
- [Release 校验](logs/release-validation.log)
- [包体检查](logs/package-size.log)
- [自动化接口裁剪](logs/strip-automation.log)
- [聚焦测试](logs/focused-tests.log)
- [全量测试](logs/full-tests.log)
- [类型检查](logs/typecheck.log)
- [UI 规格](logs/ui-spec.log)
- [架构](logs/architecture.log)
- [Cocos 兼容](logs/cocos-compat.log)
- [工作区校验](logs/workspace-validation.log)
- [IDE CLI 检查](logs/ide-cli-check.log)

## 已知限制

1. 抖音 IDE CLI 当前不可用，因此平台模拟器编译、平台截图和新真机二维码尚未完成。
2. Web 平台默认使用内存存档；老存档启动路径通过项目自动化存档加载接口验证，真机持久化启动仍需用户复验。
3. 原三幕过场代码保留，但正常首页流程不再触发；未来如需“重温剧情”入口，应另行确认。
4. 未提交或推送 Git。

## 追加修复：移除首页灯钩（2026-12-14）

- 用户追问首页为什么出现灯钩。追溯结果：该素材来自 2026-12-02 20:04 的提交 `6b55521`（`feat: integrate v0.5 assets and gameplay into Cocos graybox`），原本就存在于 P01 开场第一幕，并非本次固定首页时新增。
- 处理：删除 P01 第一幕中的 `v05.ware.denggou` 精灵一行；标题、背景、说明面板和“开始营业”按钮不动。
- 回归：聚焦测试 54/54、类型检查、UI 规格、架构、Cocos 兼容、Web/Release 构建与 7 个实跑动作再次通过；当前截图确认首页无灯钩。

## 后续修正：首次三幕恢复（2026-12-14）

用户随后明确：新玩家首次进入必须完整过完三幕，之后启动才直接进入主页；首次三幕去掉“跳过过场”按钮。当前已新增按 `introSeen` 分流的启动路由；游戏内返回首页仍直接回主页。详见 [新手首次三幕验证](<../2026-12-14-first-run-intro/README.md>)。
