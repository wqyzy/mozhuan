# 2026-12-19 全挡板复核后重新打包并上传测试通道（版本 0.1.3）

背景：用户反馈“太极挡板还是有小三角，整体检查一遍各个挡板皮肤。确认无误后修改再重新打包上传”。全量 20 种挡板外观实跑与源码/素材复核确认最新代码已无小三角形（见 [全挡板检查证据](../2026-12-19-paddle-skin-audit/README.md)）；根因是抖音测试通道仍停留在 0.1.2 旧包（早于挡板三角火舌删除修改）。本次未再改代码，重新构建抖音 Release、归档 rc.40 并上传测试通道 0.1.3。

## 文件

| 文件 | 内容 |
|---|---|
| `build-release.log` / `build-release.err.log` | Cocos Creator 3.8.8 `platform=bytedance-mini-game;debug=false`：`build Task (bytedance-mini-game) Finished in (16 s)` |
| `prepare-build.log` | 正式 AppID `tt92ade4100cde33e202` |
| `subpackages.log` | v05、p0 分包入口 |
| `strip-automation.log` | 自动化接口裁剪完成 |
| `validate-release.log` | 528 文件、11,718,921 B、主 JS SHA-256 `1C44CBB12AE949BDF6957B466B249600A75DA27DEBBC0A21827C820BCB432218`、语法/AppID/无自动化标记通过 |
| `package-size.log` | 主包 2,247,923 B / 限 4,194,304；总包 11,718,921 B / 限 20,971,520；v05 7,257,819 B、p0 2,213,179 B |
| `bundle-markers.log` | 包内：测试解锁文案在、敬请期待在、带句号不在、新球皮描述在、旧“短拖尾”描述不在、无自动化标记 |
| `precheck.log` | 上传后复跑全量测试 404/404、tsc exit 0 |
| `upload-attempt1.log` | 官方 CLI 本地 600 秒超时副本原始输出：4 条非阻断警告、`ok: true`、链接 `https://t.zijieimg.com/i42EtVuQ/` |
| `upload-receipt.json` | 上传回执：版本 0.1.3、默认测试通道、耗时 25.3 秒、包体与哈希、链接跳转核查与边界 |
| `link-check.log` | 短链 302 跳转与版本解析（已脱敏，未保留含 dev_token 的原始 Location 与页面）：`app_id=tt92ade4100cde33e202`、`name=魔砖`、`version=0.1.3`、`version_type=latest`，最终 200 OK |
| `archive-check.log` | rc.40 zip：9,082,688 B、SHA-256 `53c7f933432fbf21ee093b40d7dbed863bee97653b75743dd759ff1d595f946c`、540 条目、根目录含 game.js/game.json、testzip=null |

## 结果

- 构建与 rc.39 主 JS SHA-256 完全一致（`1C44CBB1…432218`），证明最新代码里没有挡板三角形；此前用户看到的旧效果来自测试通道 0.1.2（12:45 构建）。
- 新测试通道链接：`https://t.zijieimg.com/i42EtVuQ/`，版本 **0.1.3**；实测 302 跳转解析 `version=0.1.3`、`version_type=latest`，最终 200。
- 归档：`builds/v0.1.0-rc.40-paddle-audit-upload/`（528 产物 + manifest + SHA256SUMS，共 530 文件）与 `builds/v0.1.0-rc.40-paddle-audit-upload.zip`（9,082,688 B，SHA-256 `53c7f933…f946c`，完整性通过）。
- 边界：仅测试通道上传；未提审、未上线、未做真机扫码复验；设置页测试解锁按钮仍随包保留（R74），正式提审/上线前须移除。
