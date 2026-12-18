---
title: A 方向像素视觉系统实施验证
status: active
owner: AI
created: 2026-12-09
updated: 2026-12-09
source: 设计 token、像素 UI 组件、Cocos 构建、Chrome CDP 截图与项目门禁
tags: [validation, visual-system, pixel-ui, furnace-fire, a-direction]
---

# A 方向像素视觉系统实施验证

## 1. 结论

用户已选择 **A·精致像素** 作为视觉主方向。第一轮代码迁移已完成：统一设计 token、像素 UI 组件、主页、场景订单、图鉴、战斗 HUD、余火球、砖阵、圆形核心与场景结算页均已落地。

当前结果：**126/126 自动测试、TypeScript strict、架构、Cocos 兼容、Debug/Release 构建、包体、26 张 Web 运行截图与工作区 validator 均通过。** 本版本可作为真机复测候选，但真机复测、稳定性、5 人盲测、合规与 TRAE 证据链仍未完成。

最新候选：`v0.1.0-rc.15-pause-scene-orders`；真机复测预览：<https://t.zijieimg.com/i4NPrx9w/>。旧每日订单入口已切断，战斗暂停/继续已实现，等待用户复测。

## 2. 设计与组件

- [原始 token](<../../game/assets/scripts/presentation/theme/tokens.ts>)
- [语义色](<../../game/assets/scripts/presentation/theme/semantic.ts>)
- [组件规格](<../../game/assets/scripts/presentation/theme/components.ts>)
- [像素 UI 组件](<../../game/assets/scripts/presentation/components/PixelUI.ts>)
- [token 契约测试](<../../tests/design-tokens.test.mjs>)

统一内容：

- 深青画布、黄铜边框、暖铜主按钮、金色选中态、危险红与成功青。
- 方块面板、像素描边、偏移阴影、统一字号阶梯与最小 16px 文字。
- 主页单一主 CTA、固定底部模块坞与统一场景卡。
- 订单卡固定器物、打法、状态、收益槽位。
- 图鉴 5×5 可读网格、详情面板与三张套装奖励卡。
- 结算页结果插画、星级、分数卡、交付文案与明确操作区。
- 宝箱与装备页改为两列道具卡、稀有度色块、持有数量、装备/兑换按钮与独立状态区，消除旧版文字重叠。

## 3. 战斗比例修复

| 项目 | rc.10 基线 | A 方向候选 |
|---|---:|---:|
| 余火球碰撞直径 | 18 | 18（保持不变） |
| 余火球视觉直径 | 36 | 24 |
| 砖块 | 30×19 | 33×22 |
| 砖阵 | 22×23 | 20×23 |
| 核心 | 96×72 方块 | 圆形炉心 + 同心环 |
| 砖阵下沿屏高比 | 56.72% | 59.30% |

说明：碰撞半径仍为 9px，避免在视觉改造中混入未验证的物理缩放；砖块数量上限与 60% 屏高硬上限保持。所有订单、炉具矩阵与 Boss 可解性测试通过。

## 4. 自动与构建门禁

| 检查 | 结果 |
|---|---|
| `node --import ./tests/register-ts-loader.mjs --test tests/*.test.mjs` | PASS，126/126 |
| TypeScript strict noEmit | PASS |
| `node scripts/check-architecture.mjs` | PASS，core 8 / services 3 / data 7 |
| `node scripts/check-cocos-compat.mjs` | PASS |
| `python -m py_compile scripts/build-runtime-contact-sheet.py` | PASS |
| `validate-workspace.ps1` | PASS，42 目录 / 116 必需文件 / 14 允许根目录 |
| `git diff --check` | PASS，仅 Windows 换行符转换警告 |

## 5. 构建与包体

- Cocos Creator 3.8.8，`bytedance-mini-game` Release 构建出现 `build Task (bytedance-mini-game) Finished`。
- Release 主包：**2,048,641 字节**，低于 4 MiB。
- Release 总包：**7,342,801 字节**，低于 20 MiB。
- 真实 AppID：`tt92ade4100cde33e202`。
- 自动化 API 已裁剪，v05/p0 分包已恢复。
- [Release 构建日志](evidence/2026-12-09-a-direction/build-release-rc15.stdout.log)
- [Release 构建警告](evidence/2026-12-09-a-direction/build-release-rc15.stderr.log)

## 6. Web 实际运行验证

- 视口：390×844，DPR 2。
- 截图：30 张，覆盖引导、主页、炉具铺、当前场景订单、订单说明、炉具、战斗、暂停/继续、改炉、结算、失败重打、场景解锁、宝箱、装备、图鉴与 Boss。
- Chrome：console error 0，未捕获异常 0。
- 状态探针：失败不写炉钱、图鉴、账本与场景进度；场景解锁、宝箱领取与装备写入正常。
- [运行截图接触表](evidence/2026-12-09-a-direction/web/contact-sheet.png)
- [状态与动作记录](evidence/2026-12-09-a-direction/web/evidence.json)
- [Web 构建日志](evidence/2026-12-09-a-direction/build-web-rc15.stdout.log)

## 7. iQOO 12 真机反馈修复

设备：iQOO 12 / Android 16 / 抖音 40.5.0。

反馈与处理：

1. 场景左右切换按钮框生硬：按钮改为 8px 圆角与柔和内高光。
2. 图鉴和主要页面文字/图片重叠：修正订单卡、图鉴详情、套装奖励与库存卡左对齐文字坐标。
3. 部分文字过小：图鉴网格 16→18px，关键标签禁止无限缩字，库存卡移除拥挤长描述。
4. 铁块和挡板偶发穿透：余火球碰撞半径 9→12，与视觉直径 24 对齐；物理子步 2→3。
5. 最上面两层砖打不到：世界上边界 370→444，确保球心可接触顶部砖。

复测状态：预览入口已恢复，等待用户使用 iQOO 12 复测。

## 8. iQOO 12 第二轮反馈修复

反馈与处理：

1. 主页场景卡过偏、顶部空、底部拥挤：场景卡上移 150px，主按钮与二级按钮上移 130px，底部模块坞上移 75px。
2. 记录/设置等按钮图标与背景近似：按钮图标按默认、选中、禁用状态统一着高对比浅色。
3. 其他页面出现白底白字：过场标题增加深色底衬，店铺入口热区改为深色高对比面板。
4. 按钮框生硬：沿用 8px 圆角与柔和内高光。

复测状态：预览入口已恢复，等待用户使用 iQOO 12 第三轮复测。

## 9. 暂停、旧订单入口与素材清单

- 旧每日订单：`showDailyOrders` 统一重定向到场景大厅；炉具铺“继续接单”改为当前场景订单；旧快速开始、待结算回退、重玩回退、图鉴/指南/设置返回均不再进入每日订单。
- 暂停：战斗 HUD 新增“暂停”按钮，覆盖层显示“已暂停 / 继续游戏”；用户暂停时物理、计时、触摸与发球全部停止。
- 回归：126/126 测试、TypeScript、架构、Cocos 兼容、Release 构建、包体、30 张 Web 截图与工作区 validator 通过；console error 0。
- 素材清单：已建立 [整体素材优化清单](../design/2026-12-09-asset-optimization-checklist.md) 与 [CSV 跟踪表](../design/2026-12-09-asset-optimization-checklist.csv)，共 88 个逻辑优化项。

## 10. 已知限制

1. rc.15 已切断旧每日订单入口并加入暂停/继续，等待用户真机复测。
2. 5 人盲测尚未执行；当前只完成自动回归与 Web 视觉检查。
3. 素材优化清单已建立，88 个逻辑项尚未逐项重做。
4. 设置与过场页已完成语义色统一，但尚未全部按新页面模板重排。
5. 当前候选尚未提交或推送 Git，也未合并回主项目 `main`。

## 11. 下一步

1. 使用 rc.15 预览 <https://t.zijieimg.com/i4NPrx9w/> 复测暂停/继续与旧每日订单入口。
2. 按 [整体素材优化清单](../design/2026-12-09-asset-optimization-checklist.md) 从第一轮 P0 素材开始逐项优化。
3. 完成真机矩阵、稳定性与 5 人盲测。
4. 根据盲测结果只修阻断问题，不切换视觉方向。
5. 补齐授权、TRAE 证据链与提交材料后冻结 RC。
