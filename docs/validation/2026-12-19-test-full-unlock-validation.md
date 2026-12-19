---
title: 2026-12-19 测试全解锁入口验证与 0.1.2 测试通道上传
status: active
owner: AI
created: 2026-12-19
updated: 2026-12-19
source: 用户 2026-12-19 要求为测试账号开放全皮肤、全订单权限；Web 实跑、全量测试与测试通道上传回执
tags: [validation, test, unlock, upload, douyin, release]
---

# 2026-12-19 测试全解锁入口验证与 0.1.2 测试通道上传

## 1. 结论

- 游戏没有账号服务器，无法按账号在后台开权限；改为在设置页新增“测试：解锁全部内容”按钮，点击后把全部场景、25 张订单、34 件宝箱皮肤、3 套套装外观、8 件炉具、25 件图鉴、999999 炉钱与 99999 碎片并入当前设备存档，随后回到场景大厅。
- Web 实跑（从全新存档开始、点击真实按钮）：设置页按钮 540×72、与上下按钮各留 16px、无重叠；点击后 5 场景 / 25 订单 / 34 皮肤全部解锁，最后一个场景渡口的 5 张订单与全部皮肤可正常打开；console/exception 0。
- 全量测试 **402/402** 通过（新增 2 项）、TypeScript、架构、UI 规格、Cocos 兼容通过。
- 已随本次一并交付加强砖首击裂纹修复并重新上传测试通道：**版本 0.1.2，新链接 <https://t.zijieimg.com/i42KXM6U/>**（实测跳转 `version=0.1.2`）。**仅测试通道上传，未提审、未上线、未做真机扫码复验。**

## 2. 使用方式（给用户）

1. 用抖音扫新链接或打开 <https://t.zijieimg.com/i42KXM6U/> 进入最新测试版（0.1.2；旧链接 0.1.1 已落后）。
2. 进入游戏后打开底部「设置」，点「测试：解锁全部内容」（在「反馈：舒适」和「返回」之间）。
3. 点完自动回到场景大厅：5 个场景都可进入，每个场景 5 张订单全部解锁并记 100 分、已交货；宝箱装备页拥有全部 34 件球/挡板皮肤，套装外观 3 套全开，炉具 8 件全开，图鉴 25 件全收集，炉钱 999999、碎片 99999。
4. 该按钮只对当前设备存档生效；如果之前已有进度，会在原进度上并入全部内容，原有物品数量保留。

## 3. 实现与验证

| 项目 | 结果 | 证据 |
|---|---|---|
| 全解锁纯函数 | `applyTestFullUnlock(save)`：场景 5、订单 25（bestScore 100）、皮肤 34、套装 3、炉具 8、图鉴 25、资源 999999/99999、旧 5 单完成、跳过引导/教学、保留原数量，经 sanitize 无诊断 | `tests/test-full-unlock.test.mjs` |
| 设置页按钮 | 540×72 标准像素边框次按钮，位于 y=-300；上间距 16px、下间距 16px，`overlaps=[]` | [设置页截图](evidence/2026-12-19-test-full-unlock/01-settings-with-test-button.jpg)、`capture.json` |
| 实际点击解锁 | 真实触摸事件触发；`screen=SceneHub`，5 场景、25 订单、34 皮肤、3 套装、8 炉具、25 图鉴、资源到位 | [场景大厅](evidence/2026-12-19-test-full-unlock/02-scenehub-all-unlocked.jpg)、[末场景订单](evidence/2026-12-19-test-full-unlock/03-last-scene-orders-unlocked.jpg)、[全皮肤背包](evidence/2026-12-19-test-full-unlock/04-inventory-all-skins.jpg) |
| 全量测试 / 类型 / 门禁 | 402/402、tsc exit 0、架构/UI 规格（23 色）/Cocos 兼容通过 | 本轮终端输出 |
| 抖音 Release | 528 文件、主包 2,248,546 B / 限 4,194,304、总包 11,719,544 B / 限 20,971,520、主 JS SHA-256 `ce844d9b…14999b`、包内含 `TEST_UNLOCK_ALL` 与“测试：解锁全部内容”，自动化接口已裁剪 | 构建与发布校验输出 |
| 测试通道上传 | `ok: true`，版本 0.1.2，27.7 秒，预检 4 条非阻断警告；链接 <https://t.zijieimg.com/i42KXM6U/> 跳转确认 `version=0.1.2` | [回执](evidence/2026-12-19-test-unlock-upload/upload-receipt.json)、[原始日志](evidence/2026-12-19-test-unlock-upload/upload-attempt1.log) |
| 归档 | `builds/v0.1.0-rc.38-crack-test-unlock/`（528 产物 + manifest + SHA256SUMS）；zip 9,082,737 B，SHA-256 `F42F72055032790633C83657AF011767AB1F834149621DCB6EE6AADC6A93C8D6` | `upload-receipt.json` |
| 开发者工具 | 最新构建项目窗口已打开，编译运行 0 error，`P0 assets ready; failures=0`，首页正常 | 本轮 IDE 截图与 console 摘要 |

## 4. 风险与后续

- **设置页的“测试：解锁全部内容”按钮当前会随包存在**；正式提审/上线前必须移除该按钮、命令与文案（已登记风险 R74），普通正常解锁流程不受影响。
- 测试通道 0.1.2 已包含加强砖首击裂纹修复与皮肤大图预览卡；此前 0.1.1 链接不再对应最新内容。
- 未提审、未上线、未做真机扫码复验；`fx-paddle-perfect` 未激活缺陷仍开放。
