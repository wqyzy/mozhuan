---
title: 用户确认后的测试通道上传与抖音侧边栏复访接入验证
status: active
owner: AI
created: 2026-12-16
updated: 2026-12-16
source: 用户 2026-12-16 确认发布；抖音开发者工具 CLI 上传回执；Cocos Creator 3.8.8 Web/Release 构建与实跑
tags: [publish, upload, sidebar, validation, release]
---

# 用户确认后的测试通道上传与抖音侧边栏复访接入验证

## 1. 结论

- 用户已确认三处界面修改并要求发布。
- 已把包含三处修复的新 Release 上传到抖音开发者工具的**测试通道**，版本 `0.1.0`，上传返回 `ok: true`：<https://t.zijieimg.com/i4Y7ePaf/>。
- 首次上传被平台预检拦截：小游戏未接入侧边栏复访能力（要求使用 `tt.navigateToScene`）。本轮按[官方必接侧边栏复访技术指南](https://developer.open-douyin.com/docs/resource/zh-CN/mini-game/develop/guide/open-ability/sidebar/Introduction-for-tech)补齐了宿主支持检测、来源识别与设置页入口后重新上传成功。
- 后续两次官方 CLI 上传在预检通过后因客户端 30 秒请求超时失败；改用同一官方 CLI 的本地副本、仅把上传请求的客户端超时延长到 600 秒后，上传耗时 98.1 秒成功。安装目录下的官方文件没有修改。
- **边界：上传成功只是测试通道回执，不等于正式提交审核、审核通过或公开上线。本任务没有在开放平台提单提审或上架。**

## 2. 抖音侧边栏复访接入

官方指南要求在小游戏启动时监听 `tt.onShow` 判断启动来源、用 `tt.checkScene` 判断宿主是否支持，并在用户触发的按钮中调用 `tt.navigateToScene({ scene: "sidebar" })`。本轮实现如下：

| 层 | 改动 |
|---|---|
| `game/assets/scripts/services/platform-port.ts` | 新增可选 `SidebarPort`：可用性检查、最新启动来源、进入侧边栏；不支持的宿主不提供该能力。 |
| `game/assets/scripts/services/douyin-platform.ts` | 通过 `tt.checkScene({ scene: "sidebar" })` 异步返回 `isExist`；在 `lifecycle.onShow` 包装器中同步记录最新 `launch_from === "homepage" && location === "sidebar_card"`；`navigate()` 调用 `tt.navigateToScene({ scene: "sidebar" })`，失败安全记录诊断。 |
| `game/assets/scripts/runtime/GrayboxGame.ts` | 启动和回到前台时刷新侧边栏支持状态；设置页渲染时传入支持状态；处理 `GO_SIDEBAR` 命令调用平台侧边栏端口。 |
| `game/assets/scripts/presentation/ViewCommand.ts` | 新增 `{ type: "GO_SIDEBAR" }`。 |
| `game/assets/scripts/presentation/GrayboxView.ts` | `showSettings` 增加 `sidebarAvailable` 开关；当且仅当宿主支持时，在“反馈”按钮与“返回”之间显示 540×64 紧凑按钮“去抖音首页侧边栏”。未支持端画面完全不变。 |
| `game/assets/scripts/data/text.ts` | 新增 `sys.settings.sidebar` 文案。 |

- 实跑 Web 验证（注入支持侧边栏的平台端口，仅用于检查布局与命令接通）：设置页无此能力时入口数量为 0；有支持时为 540×64、位于 `y=-304`；与上方“反馈”按钮间距 24px，与下方“返回”按钮间距 16px；真实触摸一次后平台侧边栏端口被调用 1 次；console error 0、exception 0。
- 新增测试 `tests/sidebar-capability.test.mjs` 3/3：假的抖音宿主下检查 `checkScene`、`navigateToScene({scene:"sidebar"})`、最新 `onShow` 来源识别与失败安全降级；并检查按钮仅在支持时存在及源码接线。
- 当前是“入口 + 可用性判断 + 来源识别”的最小必接实现，**未实现每日侧边栏奖励发放**。官方指南建议配套奖励闭环；正式提交审核前如审核要求奖励，应继续补齐。

## 3. 三处已确认界面与回归验证

- 三处修改内容见 [三处界面排版与订单得分显示验证](2026-12-15-ui-alignment-scores-validation.md)。
- 在加入侧边栏能力后的最新 Web 调试构建上重跑对齐与得分取证：**35/35 断言通过**，console error 0、exception 0，截图已刷新为最新运行画面。
- 最终回归结果：

| 检查 | 结果 | 证据 |
|---|---|---|
| 侧边栏能力测试 | 3 / 3 通过 | `evidence/2026-12-16-publish-alignment-fixes/logs/selected-tests.log` |
| 相关定向回归（侧边栏、A/B 界面返工、UI 问题页、存档、P02、P05、对齐与得分、P08） | **104 / 104 通过** | `evidence/2026-12-16-publish-alignment-fixes/logs/selected-tests.log` |
| 全量测试 | **299 / 312 通过；13 项既有素材/旧断言失败**，与改前相同 | `evidence/2026-12-16-publish-alignment-fixes/logs/full-tests.log` |
| TypeScript（Cocos 同版本，`--noEmit`） | 通过（无输出） | `evidence/2026-12-16-publish-alignment-fixes/logs/typecheck.log` |
| UI 规格 | 通过：23 个必需 v3 色，扫描 6 个文件，无表外颜色 | `evidence/2026-12-16-publish-alignment-fixes/logs/ui-spec.log` |
| 架构 / Cocos 兼容 / 工作区校验 | 均通过（工作区 42 目录 / 116 文件 / 14 根目录） | `evidence/2026-12-16-publish-alignment-fixes/logs/architecture.log`、`evidence/2026-12-16-publish-alignment-fixes/logs/cocos-compat.log`、`evidence/2026-12-16-publish-alignment-fixes/logs/workspace.log` |
| 对齐与得分真实运行 | **35 / 35 通过**；0 报错 | `evidence/2026-12-15-ui-alignment-scores/runtime-evidence.json` |
| 侧边栏入口 Web 实跑 | **6 / 6 通过**；真实触摸调用平台侧边栏端口；0 报错 | `evidence/2026-12-16-publish-alignment-fixes/sidebar-entry-evidence.json` |

## 4. 构建、上传与归档

| 项目 | 结果 |
|---|---|
| Web 调试构建 | `build Task (web-mobile) Finished in (16 s)`，Cocos Creator 3.8.8 |
| 抖音 Release 构建 | `build Task (bytedance-mini-game) Finished in (29 s)`；Release 产物 2,252 文件、20,500,245 B |
| AppID / 分包 / 自动化裁剪 | AppID `tt92ade4100cde33e202`；分包 `assets/v05/`、`assets/p0/`；主包不含 `furnaceFireAutomation`；主 JS 语法通过 |
| 主包门禁 | 主包 2,122,296 B / 限 4,194,304；总包 20,500,245 B / 限 20,971,520（余量 471,275 B） |
| 主 JS SHA-256 | `d48b74f71e1233caa294926ff76f21632e3d23248b4b9f95db1c357498ee65b2` |
| 抖音测试通道上传 | `ok: true`，版本 `0.1.0`，链接 <https://t.zijieimg.com/i4Y7ePaf/>；短链实际访问返回 302 后 200，重定向版本信息为 `0.1.0` |
| 归档 | `builds/v0.1.0-rc.35-sidebar-publish/`（2,254 文件，含 manifest 与校验和）；`builds/v0.1.0-rc.35-sidebar-publish.zip` 17,054,065 B，SHA-256 `BEF5ED8FA8E68D927E1CB54ACDFD188D2EB76E6D6BF0892D4FCA16C7266E18A0`；zip 完整性通过，根目录直接含 `game.js` |

上传过程留痕：

1. `upload-attempt1.log`：预检失败，唯一阻断项为“必须接入侧边栏复访能力，要求使用 tt.navigateToScene”；其余内购/广告/订阅/添加到桌面均为警告。
2. 按第 2 节补齐能力并重建 Release。
3. `upload-attempt2.log`、`upload-attempt3.log`：预检已通过，但官方 CLI 在 30 秒客户端请求超时。两次均未返回成功链接，且 IDE 与本地上传缓存未见上传完成记录。
4. 复制官方 `douyinide.js` 到 `_temp/publish/douyinide-upload-600s.js`，只把上传 PUT 的客户端超时从 30 秒改为 600 秒；用同一已登录 IDE 环境上传，98.1 秒完成，`upload-attempt4.log` 返回 `ok: true` 与链接。

## 5. 证据与边界

- 上传回执：[upload-receipt.json](evidence/2026-12-16-publish-alignment-fixes/upload-receipt.json)；原始成功日志：[upload-attempt4.log](evidence/2026-12-16-publish-alignment-fixes/logs/upload-attempt4.log)。
- 侧边栏入口截图：[sidebar-entry.png](evidence/2026-12-16-publish-alignment-fixes/sidebar-entry.png)；三处确认图与整页图见前一轮验证记录，已在最终 Web 构建上重跑刷新。
- **未做**：未在开放平台提交正式审核或上架；未做新的真机扫码/真机复验；未提交 Git；未修改官方安装目录；未实现侧边栏每日奖励。
- 上传版本是包含本轮三处修复、侧边栏入口以及共享工作树中并行 P08 选炉具页/茶吊改动的 rc.35 全量候选。
