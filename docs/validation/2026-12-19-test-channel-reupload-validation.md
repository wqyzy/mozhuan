---
title: 2026-12-19 旧链接失效核实与测试通道重新上传验证
status: active
owner: AI
created: 2026-12-19
updated: 2026-12-19
source: 用户 2026-12-19 反馈旧小游戏链接在抖音开发者工具提示不存在；官方 CLI 上传回执与短链跳转实测
tags: [validation, publish, upload, douyin, release, cleanup, skin-preview]
---

# 2026-12-19 旧链接失效核实与测试通道重新上传验证

## 1. 结论

- 旧链接“不存在”有两个已核实的原因：① 2026-12-16 的真机预览链接（rc.36）自带约 24 小时有效期，已在 **2026-12-17 12:52:33** 过期；② 抖音开发者工具里此前导入的项目路径是旧 MVP 工作树 `D:/ccproject/douyin-minigame-competition-mvp/game/build/bytedance-mini-game`，该目录已在 12-19 收口时合并并移除，且主项目当时只有 `web-mobile` 调试包、没有新的抖音包。
- 2026-12-16 上传的测试通道链接 <https://t.zijieimg.com/i4Y7ePaf/> 本身仍可跳转（AppID `tt92ade4100cde33e202`，版本 `0.1.0`，`version_type=latest`），但内容是 12-16 旧版，不含 12-17 至 12-19 的全部改动。
- 已按用户选择重建当前最新 Release（含素材清理与皮肤大图预览卡）并重新上传测试通道：**版本 `0.1.1`，返回 `ok: true`，新链接 <https://t.zijieimg.com/i42wFKtK/>**。实测短链 302 跳转 `developer.toutiao.com/redirect`，解析出 `app_id=tt92ade4100cde33e202`、`name=魔砖`、`version=0.1.1`、`version_type=latest`。
- **边界：测试通道上传，不等于正式提交审核、审核通过或公开上线；本轮未做新的真机扫码复验。**

## 2. 原因核实（事实）

| 对象 | 核实方式 | 结果 |
|---|---|---|
| rc.36 真机预览链接 `i4YcB1YS` | `curl -I` 查看 302 跳转参数 | token 中 `package_ctime=1797396752`（2026-12-16 12:52:32）、`expire_time=1797483153`（**2026-12-17 12:52:33**），已过期 |
| rc.35 测试通道链接 `i4Y7ePaf` | `curl -I` 查看 302 跳转参数 | 仍 302 跳转，`version=0.1.0`、`version_type=latest`；内容停在 12-16 |
| 旧 MVP 工作树 | `Test-Path` 与 `D:/ccproject` 目录列表 | `D:/ccproject/douyin-minigame-competition-mvp` 不存在（已合并进 main 并移除） |
| 主项目构建目录 | `Get-ChildItem game/build` | 只有 `web-mobile`，无 `bytedance-mini-game` |
| 抖音开发者工具 | `douyinide project-list -c Trae` | 已导入列表中没有魔砖项目，仅另一个项目 |

结论：预览链接按设计会过期，不能当长期链接；开发者工具里保存的旧项目路径已随 MVP 工作树移除而失效，需要以主项目重新构建的抖音包为准。

## 3. Release 构建与门禁

| 步骤 | 结果 | 证据 |
|---|---|---|
| Cocos 抖音平台 Release 构建 | PASS：`build Task (bytedance-mini-game) Finished in (17 s)`；退出码 36 为已知默认参数警告 | [build-release.log](evidence/2026-12-19-test-channel-reupload/build-release.log) |
| 补正式 AppID | PASS：`tt92ade4100cde33e202` | [prepare-build.log](evidence/2026-12-19-test-channel-reupload/prepare-build.log) |
| 配置分包 | PASS：`assets/v05/`、`assets/p0/` | [configure-subpackages.log](evidence/2026-12-19-test-channel-reupload/configure-subpackages.log) |
| 裁剪自动化接口 | PASS：`automation: stripped` | [strip-automation.log](evidence/2026-12-19-test-channel-reupload/strip-automation.log) |
| 发布包校验 | PASS：528 文件、11,716,654 B、主 JS 语法通过、AppID 一致、无自动化标记；主 JS SHA-256 `7CE327692E0E3C5A2DD2615EE1FFF826A9C8D437DA7117A9CB3B641F32DB4925` | [validate-release.log](evidence/2026-12-19-test-channel-reupload/validate-release.log) |
| 包体门禁 | PASS：主包 2,245,656 B / 限 4,194,304 B；总包 11,716,654 B / 限 20,971,520 B；v05 7,257,819 B、p0 2,213,179 B | [package-size.log](evidence/2026-12-19-test-channel-reupload/package-size.log) |
| 新代码进包确认 | 主 JS 含 `SkinPreviewCard`、`SkinPreviewOverlay`、`InventoryPreviewHit`、`checkScene`（6）、`navigateToScene`（5）；`__furnaceFireAutomation__` 为 0 | 构建后检索 |

总包由 rc.35 的 20,500,245 B 降到 11,716,654 B，与 12-19 清理 878 张素材及动画单帧一致。

## 4. 上传执行

| 项目 | 结果 |
|---|---|
| 命令 | `upload -c Trae --path game/build/bytedance-mini-game --app-version 0.1.1 --app-changelog '清理冗余素材；新增皮肤大图预览卡；同步近期界面与体验优化'`（未传 `--channel`，即默认测试通道） |
| 客户端 | 官方 CLI 本地副本 `_temp/publish/douyinide-upload-600s.js`：仅把上传请求客户端超时 `S?6e5:3e4` 改为 `6e5`（30 秒→600 秒），安装目录原文件未改；原文件 SHA-256 `149e890a…6af20e`，副本 `21672f6f…3d7af3c` |
| 上传耗时 | 25.5 秒（11:52:19 开始，约 11:52:45 返回），本次未触发短超时 |
| 预检 | 通过，仅 4 条警告：未接入内购、未接入添加到桌面、未接入订阅消息、未接入插屏/激励广告；**无阻断项**（侧边栏复访能力仍保留并通过） |
| 返回 | `{"ok": true, "link": "https://t.zijieimg.com/i42wFKtK/"}` |
| 链接可访问性 | 2026-12-19 11:52:49 实测 302，目标参数 `app_id=tt92ade4100cde33e202`、`name=魔砖`、`version=0.1.1`、`version_type=latest` |

## 5. 归档

- 目录：`builds/v0.1.0-rc.37-cleanup-skin-preview/`（528 个产物文件 + `manifest.json` + `SHA256SUMS.json`，共 530 文件）。
- 压缩包：`builds/v0.1.0-rc.37-cleanup-skin-preview.zip`，9,081,823 B，SHA-256 `C51C93A5E96874D3AF2E11E176194A5745FA05BED08A9282052FB2FD657F7D1E`；zip 完整性通过，根目录直接含 `game.js`。
- 回执与日志：`docs/validation/evidence/2026-12-19-test-channel-reupload/`（含 `upload-receipt.json` 与 `upload-attempt1.log`）。

## 6. 未做与后续

- 未在开放平台提交正式审核、未上架、未公开上线。
- 未做新的真机扫码复验；用户可用新链接在抖音扫码体验，或在开发者工具打开主项目构建目录 `D:/ccproject/douyin-minigame-competition/game/build/bytedance-mini-game`（含 `project.config.json`）重新导入。
- 之前登记的 `fx-paddle-perfect` 节点未激活缺陷仍开放，本轮未改。
- 旧预览链接已过期不可复用；后续对外体验以最新上传回执中的测试通道链接为准。
