---
title: 纯色背景回退与抖音 Release 打包证据
status: active
owner: AI
created: 2026-12-15
updated: 2026-12-15
source: 用户要求回退纯色战斗背景并完成本次打包；Cocos Creator 3.8.8 Web/抖音 Release 构建和实跑
tags: [validation, evidence, release, package, background, combat]
---

# 纯色背景回退与抖音 Release 打包证据

## 最终包

- 归档目录：`builds/v0.1.0-rc.29-combat-rework/`（2232 个游戏文件，20,612,047 字节）。
- 压缩包：`builds/v0.1.0-rc.29-combat-rework.zip`，17,182,129 字节，SHA-256 `FA8EE3367EAC0D2174C10B5ED518B718EEDAB91875D2494774083CFBC5682332`。
- 主 JS 脚本 SHA-256：`40769ADBEABEFC4319A80916534DBFABA655E26269FB4E5E40BF1177C9AA0FAE`。
- AppID：`tt92ade4100cde33e202`；自动化接口已裁剪，主包 2,116,779 字节，分包 v05 13,258,857 字节、p0 5,236,411 字节。
- 归档内 `manifest.json`、`SHA256SUMS.json` 已生成；压缩包内同样包含这两份文件。

## 背景回退证据

- 代码：`GrayboxView.ts` 战斗背景重新指向 `v05.bg.battle`，走原深墨青纯色 + 细网格代码绘制；`v05.bg.battle.forgeNight` 已从资源表移除。
- 背景回归测试：[combat-background.test.mjs](../../../../tests/combat-background.test.mjs) 现锁定“纯色背景 / 无 forgeNight 注册 / 代码网格分支”状态，2/2 通过。
- Release 包内容检查：[logs/release-content-check.log](logs/release-content-check.log)：`mainHasForgeNight=false`、`mainHasOldBattleId=true`、`automationMarker=false`、`forgeAssetFilesInRelease=0`、分包为 `assets/v05/` 与 `assets/p0/`。
- 新背景图仍保留在 `assets-source`（来源留档）和 `game/assets/v05/backgrounds/`，但未注册、未被运行时引用，且未进入 Release 包；属于清理候选，未删除。

## 实跑截图（回退后 9 张，console error 0、exception 0）

- [第 1 关纯色背景](pages/p10-level01-double-lantern.png)
- [第 6 关纯色背景](pages/p10-level06-hourglass.png)
- [第 10 关 Boss 纯色背景](pages/p10-level10-boss-twin-towers.png)
- [第 17 关纯色背景](pages/p10-level17-gatehouse.png)
- [第 25 关纯色背景](pages/p10-level25-final-furnace.png)
- [危急时间与最后一条命](pages/p10-urgent-low-lives.png)
- [普通订单规则](pages/p07-order-rules.png)、[Boss 订单规则](pages/p07-boss-rules.png)、[击核获胜结算](pages/p16-win-by-core.png)

探针确认：HUD 状态条与砖阵间距仍为 71 逻辑像素；危急状态 00:23 和最后一条命仍为朱砂红；自动对局以 10/10 击核、剩 20 块砖获胜结算。详见 [evidence.json](evidence.json)。

## 构建与校验日志

- [web-build.stdout.log](logs/web-build.stdout.log)：Web 调试构建，`Finished in (21 s)`，退出码 36（既有提示）。
- [bytedance-build.stdout.log](logs/bytedance-build.stdout.log)：抖音 Release 构建，`Finished in (38 s)`，退出码 36（既有提示）。
- [release-prepare.log](logs/release-prepare.log)：写入正式 AppID。
- [release-configure.log](logs/release-configure.log)：写入 v05/p0 分包配置与分包入口。
- [release-strip.log](logs/release-strip.log)：自动化接口裁剪成功。
- [release-validate.log](logs/release-validate.log)：通过，2232 文件、20,612,047 字节，AppID 正确、主 JS 语法通过、无自动化 API 标记。
- [package-size.log](logs/package-size.log)：通过，主包 2,116,779 / 限 4,194,304；总包 20,612,047 / 限 20,971,520，余量 359,473 字节。
- [release-content-check.log](logs/release-content-check.log)：确认包内使用旧纯色背景 ID、无 forgeNight、无新背景图。
- [all-tests.log](logs/all-tests.log)：全量 282/295，13 项既有失败；[typecheck.log](logs/typecheck.log) 为空（通过）、架构/兼容/UI 规格/工作区日志在 `logs/`。
- [archive-checksums.log](logs/archive-checksums.log)：归档生成 2233 条校验和（2232 个包文件 + manifest.json）。

## 复现命令摘要

```powershell
# Web 视觉回归
CocosCreator.exe --project D:/ccproject/douyin-minigame-competition-mvp/game --build "platform=web-mobile;debug=true"
# 抖音 Release
CocosCreator.exe --project D:/ccproject/douyin-minigame-competition-mvp/game --build "platform=bytedance-mini-game;debug=false"
./scripts/prepare-bytedance-build.ps1
node scripts/configure-v05-subpackages.mjs
node scripts/strip-release-automation.mjs
./scripts/validate-release-build.ps1
node scripts/check-package-size.mjs
```

## 边界

- 抖音 IDE 编译、原生预览二维码与真机矩阵未在本轮生成；验证的是 Release 产物结构、语法、AppID、自动化裁剪、分包和包体。
- `douyinide` 命令在本机不可用，因此没有新的预览链接可填。
- 全量测试 13 项失败是此前已有的素材 fixture 或旧断言问题；本轮聚焦 25/25 通过。
