---
title: 2026-12-19 正式版移除测试入口、同步全部修复与上传验证
status: active
owner: AI
created: 2026-12-19
updated: 2026-12-19
source: 用户 2026-12-19 要求“现在测试不需要开了，把测试包过程当中这些 bug 修改全部同步到正式版当中，然后正式上传正式版”；Web 实跑、Release 校验与上传回执
tags: [validation, release, official, test-unlock, upload, douyin]
---

# 2026-12-19 正式版移除测试入口、同步全部修复与上传验证

## 1. 结论

- 设置页“测试：解锁全部内容”及全部测试代码已彻底移除（按钮、文案 `sys.settings.testUnlock`、命令 `TEST_UNLOCK_ALL`、运行时 `unlockAllForTesting`、纯函数 `applyTestFullUnlock`（`save.ts` 恢复到加入测试入口前的版本））；设置页恢复“声音 / 震动 / 反馈 / 返回”四项原布局，R74 关闭。
- 测试期间的所有修复已全部保留并通过正式版 Release 包内检索与测试验证：加强砖首击裂纹、神话挡板三角形火舌去除、预告卡去太阳/句号/炉字印章、史诗以下球皮去拖尾、球皮光效品质统一（普通/精良无光晕无拖尾；稀有有光晕无拖尾；史诗及以上有光晕有拖尾）、皮肤大图预览与素材清理等。
- 全量测试 **404/404**（`test-full-unlock` 替换为正式版门禁 `release-no-test-unlock` 2 项）、tsc、架构、UI 规格、Cocos 兼容通过；Web 实跑设置页仅 4 个按钮、无测试入口、返回场景大厅正常、0 报错；正式 Release 528 文件、主包 2,246,237 B、总包 11,717,235 B、主 JS SHA-256 `3C47C3F8ED4AC4837D9FC823A32621D5333DC2FE2B65E3123D91ACFC3B3B1981`，包内检索测试入口四类字符串全为 false。
- 正式版已上传并核实链接 **<https://t.zijieimg.com/i4j11Nt9/>**（平台测试通道版本号 **0.1.6**）。**边界：官方 CLI 的 `upload` 仅支持测试通道上传；正式提审/公开上线需要你在抖音开放平台后台提交审核（且需满足资质、隐私、真机复验等平台门禁）。本次未提审、未上线、未做真机扫码复验。**

## 2. 移除明细

| 文件 | 改动 |
|---|---|
| `game/assets/scripts/presentation/GrayboxView.ts` | 删除 `showSettings` 中测试按钮注释与 `makeButton(..., 0, -300, 540, 72, TEST_UNLOCK_ALL)` 行；设置页恢复为 声音 y=100 / 震动 y=-50 / 反馈 y=-200 / 返回 y=-400 |
| `game/assets/scripts/runtime/GrayboxGame.ts` | 删除 `applyTestFullUnlock` 导入、`unlockAllForTesting()` 方法与 `case "TEST_UNLOCK_ALL"` 分支 |
| `game/assets/scripts/presentation/ViewCommand.ts` | 删除 `{ type: "TEST_UNLOCK_ALL" }` 联合类型 |
| `game/assets/scripts/data/text.ts` | 删除 `sys.settings.testUnlock: "测试：解锁全部内容"` |
| `game/assets/scripts/core/save.ts` | 删除 `applyTestFullUnlock` 及测试样本（文件恢复至 `2d9cb79` 版本；`git diff` 确认该区间仅新增 75 行测试代码） |
| `tests/test-full-unlock.test.mjs` → `tests/release-no-test-unlock.test.mjs` | 删除测试入口测试；新增 2 项门禁：正式代码无任何测试入口（含设置页按钮位置校验）、测试期间修复仍保留 |

## 3. 验证结果

| 检查 | 结果 | 证据 |
|---|---|---|
| 正式版门禁测试 `tests/release-no-test-unlock.test.mjs` + 受影响专项 | 2/2 与专项 31/31 通过 | 本轮终端输出 |
| 全量自动测试 / tsc | **404/404**、tsc exit 0 | `docs/validation/evidence/2026-12-19-release-official-upload/precheck.log` |
| 架构 / UI 规格 / Cocos 兼容 | 通过（23 色无表外） | 本轮终端输出 |
| Web 实跑设置页 | 按钮仅 `声音：开@100`、`震动：开@-50`、`反馈：强烈@-200`、`返回@-400`；`hasTestButton=false`；返回后 `SceneHub`；0 报错、0 异常 | `docs/validation/evidence/2026-12-19-release-no-test/`（截图 + probe.json） |
| 设置页视觉复核 | 无测试按钮，四按钮纵向间距正常，无压线/重叠 | `01-settings-release.png` |
| Release 构建与校验 | Cocos 3.8.8 `bytedance-mini-game;debug=false` 11 秒；528 文件、11,717,235 B、主包 2,246,237 B、主 JS SHA-256 `3C47C3F8…3B1981`、AppID/分包/自动化裁剪/语法通过 | `build-release.log`、`validate-release.log`、`package-size.log` |
| 包内标记核查 | `测试：解锁全部内容`=false、`TEST_UNLOCK_ALL`=false、`unlockAllForTesting`=false、`applyTestFullUnlock`=false；`敬请期待`=true、带句号=false、新球皮描述=true、旧“短拖尾”描述=false；自动化=false | `bundle-markers.log` |
| 上传 | 平台测试通道版本 **0.1.6**，耗时 25.5 秒，预检 4 条非阻断警告；链接 <https://t.zijieimg.com/i4j11Nt9/>，实测 302 解析 `version=0.1.6`、`version_type=latest`、最终 200 | `upload-attempt1.log`、`upload-receipt.json`、`link-check.log` |
| 归档 | `builds/v0.1.0/`（530 文件）与 `builds/v0.1.0.zip`：9,082,249 B、SHA-256 `bddbae409e2bd137d11e5423e0f9044ea7430b854339f2fe9824fb831b4c692b`、540 条目、根含 game.js/game.json、testzip=null | `archive-check.log`、`builds/v0.1.0/manifest.json` |

实跑环境：本地静态服务 `127.0.0.1:8793` + 无头 Chrome CDP `9339`，390×844@2x，Web 调试包（2026-12-19 14:38 构建，9 秒）；脚本 `scripts/capture-round34-release-no-test.mjs`。

## 4. 同步到正式版的测试期修复清单

1. 加强砖首次受击裂纹加强（双层描边、贯穿裂缝、双分叉、双崩口）。
2. 神话挡板去除上沿三角形火舌（20 种挡板外观逐一复核无三角）。
3. 「敬请期待」预告卡去除右上角太阳、主文案句号、右下角朱砂印与「炉」字。
4. 史诗以下球皮肤去拖尾。
5. 球皮肤光效品质统一：普通/精良无光晕无拖尾；稀有有光晕无拖尾；史诗及以上有光晕有拖尾（白热提示环保留为战斗反馈）。
6. 皮肤大图预览卡、素材清理、挡板缩略图统一、加强砖裂纹等此前已进入 main 的修复全部在正式包内。
7. 测试专用的“解锁全部内容”入口与图鉴/宝箱测试样本一并移除；正式流程的图鉴、宝箱、解锁规则未改。

## 5. 上线前仍需完成（非本次自动完成）

- **正式提审与公开上线**：官方 CLI 只有测试通道上传（`--channel` 为测试通道），本次链接是测试通道体验链接；正式提审/上线需登录抖音开放平台后台创建正式版本并提交审核。
- 平台门禁：备案/资质、隐私政策与权限、素材授权/版权确认、AI 生成内容标识、真机扫码复验、连续运行/前后台切换等（见 `docs/operations/submission-checklist.md`）。
- `fx-paddle-perfect` 未激活缺陷（R71）仍开放，提审前建议确认是否修复；`.screenshots` 既有未授权根目录仍未清理（非本次产生）。

## 6. Git

- 本轮提交 `ba7036920cb2ffdfbbf55f028db1b276547437b9`（`release: 正式版 v0.1.0 移除测试解锁入口并同步全部修复，上传 0.1.6`，565 文件，0 临时/敏感文件），经 GitHub SSH 443 `ssh://git@ssh.github.com:443/wqyzy/mozhuan.git` 推送成功（`7d2e352..ba70369 main -> main`），远端 `refs/heads/main` 已核实为 `ba70369…`；`builds/*.zip` 按 `.gitignore` 仅留本地。
