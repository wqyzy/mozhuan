# 2026-12-19 测试全解锁版本（0.1.2）测试通道上传证据

用户要求在测试通道体验全皮肤、全订单，并连带交付加强砖首击裂纹修复。

## 文件

| 文件 | 内容 |
|---|---|
| `upload-attempt1.log` | 官方 CLI 本地 600 秒超时副本原始输出：4 条非阻断警告（内购、添加到桌面、订阅消息、插屏/激励广告），`ok: true`，链接 `https://t.zijieimg.com/i42KXM6U/` |
| `upload-receipt.json` | 回执：版本 0.1.2、默认测试通道、耗时 27.7 秒、包体与主 JS 哈希、链接跳转核查与边界 |

## 结果

- Release：528 文件，主包 2,248,546 B / 限 4,194,304 B，总包 11,719,544 B / 限 20,971,520 B；主 JS SHA-256 `ce844d9ba8d3d0d8aba8a0cf47bf9d8c59eecb3f0dcfd2a55f3d79d55514999b`；AppID `tt92ade4100cde33e202`；自动化接口已裁剪。
- 归档：`builds/v0.1.0-rc.38-crack-test-unlock/` 与 `builds/v0.1.0-rc.38-crack-test-unlock.zip`（9,082,737 B，SHA-256 `F42F72055032790633C83657AF011767AB1F834149621DCB6EE6AADC6A93C8D6`，完整性通过，根目录含 `game.js`）。
- 新测试通道链接：`https://t.zijieimg.com/i42KXM6U/`；实测短链 302 跳转，解析 `app_id=tt92ade4100cde33e202`、`version=0.1.2`、`version_type=latest`。
- 边界：测试通道上传，未提审、未上线、未做新的真机扫码复验。
