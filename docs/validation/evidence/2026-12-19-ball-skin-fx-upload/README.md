# 2026-12-19 球皮肤光效品质统一后重新打包并上传测试通道（版本 0.1.5）

按用户统一规定修改球皮肤光效（普通/精良无光晕无拖尾；稀有有光晕无拖尾；史诗及以上有光晕有拖尾），通过门禁后重新构建抖音 Release、归档 rc.42 并上传测试通道 0.1.5。

## 文件

| 文件 | 内容 |
|---|---|
| `build-release.log` / `build-release.err.log` | Cocos Creator 3.8.8 `platform=bytedance-mini-game;debug=false`：`build Task (bytedance-mini-game) Finished in (15 s)` |
| `prepare-build.log` | 正式 AppID `tt92ade4100cde33e202` |
| `subpackages.log` | v05、p0 分包入口 |
| `strip-automation.log` | 自动化接口裁剪完成 |
| `validate-release.log` | 528 文件、11,720,076 B、主 JS SHA-256 `A0CE8270A42C155E67022CEB9B7B48E8ABD1378CE1606F6F7D830067F7D0C80B`、语法/AppID/无自动化标记通过 |
| `package-size.log` | 主包 2,249,078 B / 限 4,194,304；总包 11,720,076 B / 限 20,971,520；v05 7,257,819 B、p0 2,213,179 B |
| `bundle-markers.log` | 包内：测试解锁文案在、敬请期待在、无自动化标记 |
| `precheck.log` | 上传后复跑全量测试 404/404、tsc exit 0 |
| `upload-attempt1.log` | 官方 CLI 本地 600 秒超时副本原始输出：4 条非阻断警告、`ok: true`、链接 `https://t.zijieimg.com/i42oXW1P/` |
| `upload-receipt.json` | 上传回执：版本 0.1.5、默认测试通道、耗时 24.4 秒、包体与哈希、链接跳转核查与边界 |
| `link-check.log` | 短链 302 解析（已脱敏）：`app_id=tt92ade4100cde33e202`、`name=魔砖`、`version=0.1.5`、`version_type=latest`，最终 200 |
| `archive-check.log` | rc.42 zip：9,083,048 B、SHA-256 `36e91b3ae5d1051886d9dd5dfc41a2fbc8df4e2f26571aee7f74dd39ec6bab30`、540 条目、根目录含 game.js/game.json、testzip=null |

## 结果

- 新测试通道链接：`https://t.zijieimg.com/i42oXW1P/`，版本 **0.1.5**；实测 302 跳转解析 `version=0.1.5`、`version_type=latest`，最终 200。
- 归档：`builds/v0.1.0-rc.42-ball-skin-fx/`（528 产物 + manifest + SHA256SUMS，共 530 文件）与 `builds/v0.1.0-rc.42-ball-skin-fx.zip`（9,083,048 B，SHA-256 `36e91b3a…6bab30`，完整性通过）。
- 边界：仅测试通道上传；未提审、未上线、未做真机扫码复验；设置页测试解锁按钮仍随包保留（R74），正式提审/上线前须移除。
