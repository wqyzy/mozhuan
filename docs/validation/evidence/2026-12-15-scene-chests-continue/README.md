---
title: 三档宝箱素材与订单结算“继续 / 返回首页”验证证据
status: active
owner: AI
created: 2026-12-15
updated: 2026-12-15
source: 用户 2026-12-15 要求生成六张宝箱素材并接入订单页，同时改造订单结算按钮；Cocos Creator 3.8.8 Web 调试构建与 Chrome 158 真实触摸实跑
tags: [validation, evidence, chest, settlement, screenshots, release]
---

# 三档宝箱素材与订单结算“继续 / 返回首页”验证证据

> 本目录的截图与 JSON 为本轮实际运行产生；`logs/` 中为构建、测试和实跑日志。

## 关键产物

- 六张宝箱母版与总览：`assets-source/furnace-fire/ui/scene-chests-20261215/`（本目录 [contact-sheet.png](contact-sheet.png) 为同哈希副本）。
- 游戏内资源：`game/assets/v05/formal/chests-b19/`，6 PNG + 6 `.meta`；资源注册 `v05.ui.chest.{bronze|silver|gold}.{closed|open}`。
- 生成脚本：`scripts/generate-scene-chest-assets.py`；真实页面验收脚本：`scripts/capture-scene-chests-continue.mjs`。
- Release 归档：`builds/v0.1.0-rc.30-scene-chests/` 与 `builds/v0.1.0-rc.30-scene-chests.zip`。
- 主验证记录：[三档宝箱素材接入与订单结算“继续 / 返回首页”验证](../../2026-12-15-scene-chests-continue-validation.md)。

## 实跑截图（Chrome 158，390×844 CSS，DPR 2，真实触摸）

| 截图 | 验证内容 |
|---|---|
| [01-orders-all-locked.png](pages/01-orders-all-locked.png) | 场景总分 0；三档均为关闭态并压暗，状态牌分别为 375 / 450 / 500 分解锁，右上“已打开 0/3” |
| [02-orders-bronze-ready.png](pages/02-orders-bronze-ready.png) | 场景总分 400；青铜箱恢复原色，状态牌“点击打开”，白银/黄金仍压暗；状态牌与宝箱本体均可点击 |
| [03-orders-bronze-open.png](pages/03-orders-bronze-open.png) | 真实触摸青铜状态牌“点击打开”后切为打开图，进度“已打开 1/3”，奖励提示在底部按钮下方，不遮宝箱 |
| [04-orders-all-unlocked-closed.png](pages/04-orders-all-unlocked-closed.png) | 场景总分 500；三档都是原色关闭态，状态牌均为“点击打开” |
| [05-orders-all-open.png](pages/05-orders-all-open.png) | 依次点开三档宝箱后全部为打开态，进度“已打开 3/3”，三个 `chestClaims` 已写入 |
| [06-settlement-success.png](pages/06-settlement-success.png) | 第一单成功结算：主按钮“继续”、次按钮“返回首页”，并保留“分享成绩” |
| [07-orders-after-continue.png](pages/07-orders-after-continue.png) | 成功结算点“继续”回到灯市街订单页；第 1 单已交货，第 2 单当前可接 |
| [08-order-intro-other.png](pages/08-order-intro-other.png) | 在订单页真实点第 2 张票券，进入“接单 · 第 2 单”，器物为灯架 |
| [09-order-intro-replay.png](pages/09-order-intro-replay.png) | 回到订单页真实点已交货的第 1 单，进入灯钩说明页，并显示“已完成订单可重玩刷新纪录” |
| [10-home-after-return.png](pages/10-home-after-return.png) | 成功结算点“返回首页”，回到原有“开始营业”首页 |
| [11-settlement-fail.png](pages/11-settlement-fail.png) | 失败结算同样为“继续 / 返回首页”，说明改为“场景进度未推进，可继续选择订单。” |
| [12-orders-after-fail-continue.png](pages/12-orders-after-fail-continue.png) | 失败结算点“继续”回到灯市街订单页，第 1 单仍“当前可接” |

## 运行与构建结果

- 真实页面验收：**12 / 12 通过**；`consoleErrors=[]`、`exceptions=0`；完整状态、按钮、宝箱节点与存档探针写入 [runtime-evidence.json](runtime-evidence.json)，脚本标准输出见 [logs/runtime-capture.log](logs/runtime-capture.log)。
- 自动测试：宝箱/结算/资源专项 **45 / 45**；全量 **287 / 300**，13 项为改前已有的素材 fixture、`palette-freeze` 旧快照或旧 P16 断言，详见 [logs/full-tests.log](logs/full-tests.log)。
- 静态门禁：TypeScript、架构、Cocos 兼容、UI 规格通过，日志在 `logs/typecheck.log`、`logs/architecture.log`、`logs/cocos-compat.log`、`logs/ui-spec.log`。
- Web 调试构建：[logs/web-build.stdout.log](logs/web-build.stdout.log)，最终产物 `index.html` 修改于 2026-12-15 13:05（本机）。
- 抖音 Release 构建：[logs/bytedance-build.stdout.log](logs/bytedance-build.stdout.log)，`Finished in (24 s)`；AppID `tt92ade4100cde33e202`；自动化接口已裁剪；`validate-release-build.ps1` 与 `check-package-size.mjs` 通过。
- 文件数 **2,244**，总字节 **20,631,943**；主包 **2,118,042 B**（限 4,194,304），总包限 20,971,520，余量 **339,577 B**；`assets/v05` 13,277,490 B，`assets/p0` 5,236,411 B；主 JS SHA-256 `3D9A3E52841A9556112FD6051757E5ECD1DB6337E6630F6155853CBBC45CAEBD`。
- 压缩包 `builds/v0.1.0-rc.30-scene-chests.zip` **17,201,145 字节**，SHA-256 `9B149B3A003587911F9767468DFE7DAA28C0B955D920CEF2639C9987EC1F24B0`，zip 完整性测试通过；归档 checksum 2,245 条。

## 边界

- 本轮为 Web 无头浏览器真实触摸与抖音 Release 静态/包体校验，并未生成新的抖音原生预览二维码，也未做真机矩阵、30 分钟稳定性或盲测。
- 13 项全量测试失败为既有问题，未计为通过，也未在本轮修改。
- 宝箱阈值、奖励概率、保底、装备与碎片规则未改；抖音包体余量约 340 KB。
