# 2026-12-19 测试通道重新上传证据

用户反馈旧小游戏链接在抖音开发者工具提示“不存在”，核实后选择“重新上传测试通道”。本目录保存本次 Release 构建、门禁校验与上传回执。

## 文件

| 文件 | 内容 |
|---|---|
| `build-release.log` | Cocos Creator 3.8.8 `platform=bytedance-mini-game;debug=false` 构建日志，`build Task (bytedance-mini-game) Finished in (17 s)`，退出码 36 为已知默认参数警告 |
| `prepare-build.log` | `scripts/prepare-bytedance-build.ps1`：写入正式 AppID `tt92ade4100cde33e202` |
| `configure-subpackages.log` | `scripts/configure-v05-subpackages.mjs`：`assets/v05/`、`assets/p0/` 两个分包 |
| `strip-automation.log` | `scripts/strip-release-automation.mjs`：主 JS 裁掉 `__furnaceFireAutomation__` |
| `validate-release.log` | `scripts/validate-release-build.ps1`：528 文件、总 11,716,654 B、主 JS 语法通过、AppID 一致、无自动化标记 |
| `package-size.log` | `scripts/check-package-size.mjs`：主包 2,245,656 B / 限 4,194,304 B；总包 11,716,654 B / 限 20,971,520 B |
| `upload-attempt1.log` | 官方 CLI 本地 600 秒超时副本的原始上传输出：4 条警告（内购、添加到桌面、订阅消息、插屏/激励广告），`ok: true`，链接 `https://t.zijieimg.com/i42wFKtK/` |
| `upload-receipt.json` | 上传回执：版本 0.1.1、默认测试通道、耗时 25.5 秒、构建/归档哈希、链接跳转核查与边界 |

## 结果

- 构建归档：`builds/v0.1.0-rc.37-cleanup-skin-preview/`（528 个产物文件 + `manifest.json` + `SHA256SUMS.json`）。
- 压缩包：`builds/v0.1.0-rc.37-cleanup-skin-preview.zip`，9,081,823 B，SHA-256 `C51C93A5E96874D3AF2E11E176194A5745FA05BED08A9282052FB2FD657F7D1E`，zip 完整性通过，根目录直接含 `game.js`。
- 新测试通道链接：`https://t.zijieimg.com/i42wFKtK/`；2026-12-19 11:52:49 实测 302 跳转 `developer.toutiao.com/redirect`，参数 `app_id=tt92ade4100cde33e202`、`name=魔砖`、`version=0.1.1`、`version_type=latest`。
- 边界：测试通道上传，未正式提审、未审核、未公开上线；本轮未做新的真机扫码复验。
