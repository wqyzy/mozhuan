---
title: MVP 垂直切片验证记录
status: accepted
owner: AI
created: 2026-12-01
updated: 2026-12-01
source: feature/mvp-framework 自动测试、Cocos 构建、抖音开发者工具与状态探针
tags: [validation, mvp, vertical-slice, cocos, douyin]
---

# MVP 垂直切片验证记录

## 1. 验证范围

- 工作树：`D:/ccproject/douyin-minigame-competition-mvp`
- 分支：`feature/mvp-framework`
- 内容：灯钩订单、4 炉具、3 改炉卡、4 落物、失败结算、90/120 秒计时、存档与平台适配。
- 引擎：Cocos Creator 3.8.8。
- 平台：bytedance-mini-game，抖音开发者工具窗口 `3`。

## 2. 自动测试

命令：

```powershell
node --import ./tests/register-ts-loader.mjs --test tests/*.test.mjs
node scripts/check-architecture.mjs
node scripts/check-package-size.mjs
```

结果：

- 单元与契约测试：**39/39 通过**。
- 架构门禁：**通过**，core 无 Cocos/tt 依赖，services 无 presentation/runtime 反向依赖。
- 包体门禁：**通过**。

证据：

- [单元测试输出](<evidence/2026-12-01-mvp-vertical-slice/unit-tests.out.log>)
- [单元测试错误输出](<evidence/2026-12-01-mvp-vertical-slice/unit-tests.err.log>)
- [架构门禁输出](<evidence/2026-12-01-mvp-vertical-slice/architecture.out.log>)
- [包体门禁输出](<evidence/2026-12-01-mvp-vertical-slice/package-size.out.log>)

## 3. Cocos 构建

- Debug 与 Release 均完成构建。
- CLI 退出码为 36，但构建日志明确显示 `build Task (bytedance-mini-game) Finished`，产物完整；该退出码同时伴随默认参数提示，不单独作为失败依据。
- Release 主包：**1,827,419 字节**，约 **1.74MiB**，低于 4MiB 门禁。
- 总包：**1,827,419 字节**，低于 20MiB 门禁。
- 通过引擎模块裁剪移除 3D、物理、Spine、音频文件、视频等未使用模块。

证据：

- [Release 构建输出](<evidence/2026-12-01-mvp-vertical-slice/cocos-build-release.out.log>)
- [Release 构建错误输出](<evidence/2026-12-01-mvp-vertical-slice/cocos-build-release.err.log>)

## 4. 抖音模拟器验证

### 4.1 真实坐标点击

- 铺子 → 点击“继续接单”(196,328) → 订单选择页。
- 订单选择页 → 点击“灯钩”(196,251) → 战斗页。
- 操作前后均保存截图，并用 `tt.__furnaceFireAutomation__.getState()` 读取状态。
- 订单列表 6 项完整显示，目标文案不重叠。

证据：

- [铺子](<evidence/2026-12-01-mvp-vertical-slice/shop.png>)
- [订单选择](<evidence/2026-12-01-mvp-vertical-slice/order-select.png>)
- [战斗画面](<evidence/2026-12-01-mvp-vertical-slice/gameplay.png>)

### 4.2 完整订单探针

固定种子 `2026-12-01`，自动挡板策略完成灯钩订单：

| 指标 | 结果 |
|---|---|
| 状态 | GradeSettlement |
| 结果 | clear |
| 进度 | 100% |
| 用时 | 83,617ms |
| 品级 | divine |
| 价格 | 18 |
| 最大连击 | 13 |
| 余火 | 2/3 |

证据：[结算画面](<evidence/2026-12-01-mvp-vertical-slice/settlement.png>)。

### 4.3 失败路径

无操作探针在 6.4 秒内失去 3 颗火珠，进入 FailSettlement；失败锁定粗品，价格为 3，符合“失败仍交粗品、价格 ×0.5”。

证据：[失败结算画面](<evidence/2026-12-01-mvp-vertical-slice/failure-settlement.png>)。

### 4.4 Console

最终 Release 运行无 error；仅有引擎 info、verbose 与大于 500KB 文件的 es6 转换警告。音频已改为 Web Audio 合成短音，不再请求缺失的 mp3 文件。

### 4.5 挡板触摸修复

- 初始节点级监听没有收到拖动；静态 `Input.on` 在该版本不存在；`UITransform.convertToNodeSpaceAR` 在抖音运行时返回 NaN。
- 修复为 Cocos `input` 单例监听，并按可视区域手动换算屏幕坐标到 720×1280 世界坐标。
- Release 真实滑动 `(196,700) → (300,700)` 后，挡板 X 从 **0** 变为 **280**。
- 编译后需执行一次 `simulator-refresh`，确保模拟器加载最新 Release 包。

证据：[挡板拖动截图](<evidence/2026-12-01-mvp-vertical-slice/paddle-drag.png>)、[挡板输入数值记录](<evidence/2026-12-01-mvp-vertical-slice/paddle-input.json>)、[最终 Console](<evidence/2026-12-01-mvp-vertical-slice/simulator-console.json>)。

## 5. 已知限制

- 本轮未连接 iOS/Android 真机，未完成 30 分钟稳定性、20 次前后台切换和完整设备矩阵。
- 自动探针验证逻辑与 Canvas 流程，不替代真人盲测和触摸手感评估。
- 当前订单选择页展示全部 6 个 P0 订单，但本轮只完整验证灯钩订单；其余订单需逐条做可玩性与平衡回归。
- 剧情文本仍为占位/首批文本，后续替换 `data/text.ts` 后需回归首屏、HUD 与结算。
- 构建产物保留在 `game/build/bytedance-mini-game`，提交前需按发布清单归档到 `builds`。
