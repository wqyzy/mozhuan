# 2026-12-19 测试样本改造重新打包并上传测试通道（版本 0.1.4）

按用户要求修改“测试：解锁全部内容”生成的测试样本（图鉴覆盖五档并保留未发现空格、宝箱保留已打开/未打开混合状态），通过门禁后重新构建抖音 Release、归档 rc.41 并上传测试通道 0.1.4。

## 文件

| 文件 | 内容 |
|---|---|
| `build-release.log` / `build-release.err.log` | Cocos Creator 3.8.8 `platform=bytedance-mini-game;debug=false`：`build Task (bytedance-mini-game) Finished in (18 s)` |
| `prepare-build.log` | 正式 AppID `tt92ade4100cde33e202` |
| `subpackages.log` | v05、p0 分包入口 |
| `strip-automation.log` | 自动化接口裁剪完成 |
| `validate-release.log` | 528 文件、11,719,713 B、主 JS SHA-256 `EB6210191DED015DE85DF8245DF1086406D41668CFF3F15B29BD43ABE991CDCC`、语法/AppID/无自动化标记通过 |
| `package-size.log` | 主包 2,248,715 B / 限 4,194,304；总包 11,719,713 B / 限 20,971,520；v05 7,257,819 B、p0 2,213,179 B |
| `bundle-markers.log` | 包内：测试解锁文案在、敬请期待在、样本器物 id 在、无自动化标记 |
| `precheck.log` | 上传后复跑全量测试 404/404、tsc exit 0 |
| `upload-attempt1.log` | 官方 CLI 本地 600 秒超时副本原始输出：4 条非阻断警告、`ok: true`、链接 `https://t.zijieimg.com/i42oS9pV/` |
| `upload-receipt.json` | 上传回执：版本 0.1.4、默认测试通道、耗时 28.6 秒、包体与哈希、链接跳转核查与边界 |
| `link-check.log` | 短链 302 解析（已脱敏）：`app_id=tt92ade4100cde33e202`、`name=魔砖`、`version=0.1.4`、`version_type=latest`，最终 200 |
| `archive-check.log` | rc.41 zip：9,083,038 B、SHA-256 `aff4785375d6ddc57ae251a9e6789c54293af495ad1178e188bab61d0f782ea8`、540 条目、根目录含 game.js/game.json、testzip=null |

## 结果

- 新测试通道链接：`https://t.zijieimg.com/i42oS9pV/`，版本 **0.1.4**；实测 302 跳转解析 `version=0.1.4`、`version_type=latest`，最终 200。
- 归档：`builds/v0.1.0-rc.41-test-samples/`（528 产物 + manifest + SHA256SUMS，共 530 文件）与 `builds/v0.1.0-rc.41-test-samples.zip`（9,083,038 B，SHA-256 `aff47853…782ea8`，完整性通过）。
- 边界：仅测试通道上传；未提审、未上线、未做真机扫码复验；设置页测试解锁按钮仍随包保留（R74），正式提审/上线前须移除。
