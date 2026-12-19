# 2026-12-19 正式版（v0.1.0，无测试入口）重新构建并上传

按用户要求移除设置页“测试：解锁全部内容”及全部测试代码，把测试期间的所有修复统一打入正式版并上传。

## 文件

| 文件 | 内容 |
|---|---|
| `build-release.log` / `build-release.err.log` | Cocos Creator 3.8.8 `platform=bytedance-mini-game;debug=false`：`build Task (bytedance-mini-game) Finished in (11 s)` |
| `prepare-build.log` | 正式 AppID `tt92ade4100cde33e202` |
| `subpackages.log` | v05、p0 分包入口 |
| `strip-automation.log` | 自动化接口裁剪完成 |
| `validate-release.log` | 528 文件、11,717,235 B、主 JS SHA-256 `3C47C3F8ED4AC4837D9FC823A32621D5333DC2FE2B65E3123D91ACFC3B3B1981`、语法/AppID/无自动化标记通过 |
| `package-size.log` | 主包 2,246,237 B / 限 4,194,304；总包 11,717,235 B / 限 20,971,520；v05 7,257,819 B、p0 2,213,179 B |
| `bundle-markers.log` | 包内检索：`测试：解锁全部内容`=false、`TEST_UNLOCK_ALL`=false、`unlockAllForTesting`=false、`applyTestFullUnlock`=false；`敬请期待`=true、带句号=false、新球皮描述=true、旧“短拖尾”描述=false、自动化标记=false |
| `precheck.log` | 上传后复跑全量测试 404/404、tsc exit 0 |
| `upload-attempt1.log` | 官方 CLI 本地 600 秒超时副本原始输出：4 条非阻断警告、`ok: true`、链接 `https://t.zijieimg.com/i4j11Nt9/` |
| `upload-receipt.json` | 上传回执：版本 0.1.6、默认测试通道、耗时 25.5 秒、包体与哈希、链接跳转核查与边界 |
| `link-check.log` | 短链 302 解析（已脱敏）：`app_id=tt92ade4100cde33e202`、`name=魔砖`、`version=0.1.6`、`version_type=latest`，最终 200 |
| `archive-check.log` | 正式版 zip：9,082,249 B、SHA-256 `bddbae409e2bd137d11e5423e0f9044ea7430b854339f2fe9824fb831b4c692b`、540 条目、根目录含 game.js/game.json、testzip=null |

## 结果

- 新链接：`https://t.zijieimg.com/i4j11Nt9/`，平台测试通道版本号 **0.1.6**（正式内容、无测试解锁入口）；实测 302 解析 `version=0.1.6`、`version_type=latest`，最终 200。
- 归档：`builds/v0.1.0/`（528 产物 + manifest + SHA256SUMS，共 530 文件）与 `builds/v0.1.0.zip`（9,082,249 B，SHA-256 `bddbae40…4c692b`，完整性通过）。
- 边界：官方 CLI 的 `upload` 仅支持上传到测试通道（`--channel` 为测试通道参数），**正式提审/公开上线需在抖音开放平台后台提交审核**；本次未提审、未上线、未做真机扫码复验。
