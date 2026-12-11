---
title: 场景订单制改版验证
status: active
owner: AI
created: 2026-12-08
updated: 2026-12-08
source: Node 回归、Cocos Creator 3.8.8 构建、Chrome CDP 截图与状态探针、包体门禁
tags: [validation, scene-orders, furnace-fire, cocos, web]
---

# 场景订单制改版验证

## 1. 验证范围

本轮覆盖已批准的场景订单制改版：

- 5 场景 × 5 单，共 25 个固定种子订单；顺序解锁、失败不推进、成功交付、完成重玩。
- 场景大厅横向轮播、未解锁占位、场景订单页、炉具/开战、场景结算与下一场景解锁。
- 375/450/500 场景宝箱、概率与 5/15 保底、重复碎片、兑换、双装备槽与练习模式。
- 低噪声战斗区、静态三色砖块、余火球白核/深描边/青色外环、3 节点拖尾、80 粒子上限。
- 3 张短引导、首单 7 类交互提示、25 件器物图鉴、场景横幅与图标兜底。

## 2. 自动回归

| 检查 | 结果 |
|---|---|
| `node --import ./tests/register-ts-loader.mjs --test tests/*.test.mjs` | PASS，121/121 |
| TypeScript strict noEmit | PASS |
| `node scripts/check-architecture.mjs` | PASS，core 8 / services 3 / data 7 |
| `node scripts/check-cocos-compat.mjs` | PASS |
| `python -m py_compile scripts/generate-scene-order-assets.py` | PASS |
| 场景 PNG 与 `.meta` 配对 | PASS，20 件器物 + 5 张场景横幅 |
| 对比度与反馈预算测试 | PASS，球/背景 ≥7:1，砖/背景 ≥3:1，核心 ≥4.5:1；粒子上限 80，拖尾 3 节点 |

测试覆盖场景内容、v6 存档、迁移、顺序解锁、最佳分数/用时、宝箱阈值与保底、重复转化、装备、练习模式、四种道具效果、战斗反馈预算与资产映射。

## 3. 构建与包体

- Cocos Creator 3.8.8，`bytedance-mini-game` Debug 与 Release 均出现 `build Task (bytedance-mini-game) Finished`。
- Cocos 进程退出码为 36，与项目既有默认参数警告一致；以构建日志、产物和静态检查共同判定。
- Release 已执行自动化 API 裁剪、v05/p0 分包配置与真实 AppID 写入。
- Release 主包：**2,038,208 字节**，低于 4 MiB。
- Release 总包：**7,332,368 字节**，低于 20 MiB。
- Release 静态确认：`__furnaceFireAutomation__` 缺席，`game.js/game.json/project.config.json` 齐全。
- 归档：`builds/v0.1.0-rc.10-scene-orders-final/`，含 `manifest.json` 与 `SHA256SUMS.json`。

## 4. Web 视觉与状态探针

Web 使用 Cocos `web-mobile` Debug 构建与本机 Chrome CDP 做全页面视觉/状态验证，视口为 390×844、DPR 2，共导出 **26 张关键页面截图**。抖音 IDE 核心链路随后单独完成，证据见第 5 节。

- [证据目录](evidence/2026-12-08-scene-orders/web/)
- [汇总接触表](evidence/2026-12-08-scene-orders/web/contact-sheet.png)
- [状态与动作记录](evidence/2026-12-08-scene-orders/web/evidence.json)
- [Debug 构建日志](evidence/2026-12-08-scene-orders/build-debug.log)
- [Release 构建日志](evidence/2026-12-08-scene-orders/build-release-final.log)

覆盖页面：短引导、场景大厅、未解锁占位、场景订单、订单说明、炉具、战斗首屏、战斗峰值、改炉卡、成功结算、失败结算、下一场景解锁、场景完成、宝箱、装备、25 件图鉴、古寺订单、小铜钟 Boss 与 BossIntro。

Chrome 运行结果：**console error 0，未捕获异常 0**。状态探针确认：

- 首单成功写入炉钱、图鉴与场景进度；失败时炉钱、图鉴、场景进度均不变化。
- 灯市街五单完成后解锁古寺，场景总分达到 500。
- 宝箱领取只生效一次，碎片增加，装备槽可写入。
- 小铜钟订单可进入 BossIntro，核心 HP 与护盾阶段可读。

## 5. 未完成门禁与限制

1. **抖音 IDE 模拟器核心链路已通过**：Release/Debug 窗口编译完成，真实坐标点击走通 SceneHub → SceneOrders → OrderIntro → ToolSelect → Round → FailSettlement；截图、console 与 `tt.getStorageSync` 状态探针确认失败不写炉钱、图鉴、账本或场景进度。Debug 自动化 API 在 IDE QA 执行上下文不可见，本轮以存储探针替代。详见 [IDE 证据](evidence/2026-12-08-scene-orders/douyin-ide/evidence.json)。
2. **真机矩阵未完成**：iOS/Android 触摸、安全区、音频中断、20 次前后台切换、30 分钟稳定性、帧率与内存尚未实测。
3. **5 人盲测未完成**：尚未验证 ≥4/5 能追踪余火球且不眼晕。
4. **工作区 validator 已通过**：经用户确认后删除根目录 `NUL` 与错误路径重复测试文件；`.stepcode/` 已加入忽略名单；Unicode 原生项目路径核对已修复。复核结果为 42 目录 / 116 必需文件 / 14 允许根目录。
5. **错误路径重复测试文件已清理**：`D:/ccproject/douyin-minigame-contest-mvp/tests/scene-orders.test.mjs` 已按用户确认删除。
6. **碰撞半径偏差**：计划曾写“碰撞半径暂保持 14px”，当前紧凑网格基线为 9px。为不破坏既有 30px 网格与可解性，本轮保留 9px 碰撞半径，仅将视觉半径提升到 18px；该偏差已记录，待首轮真机感知复测决定是否同步调整。

## 6. 结论

场景订单制的代码、自动回归、Debug/Release 构建、包体、Web 逐页视觉/状态验证、抖音 IDE 核心链路与工作区门禁已完成。当前版本可作为真机预览候选，但**不能宣称已具备上线或提交条件**；真机、稳定性、盲测、合规与 TRAE 证据链仍是独立门禁。
