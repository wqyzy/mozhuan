# 2026-12-19 抖音小游戏 0.1.7 打包上传（含启动加载优化）

把 Web 同源优化（`AssetCatalog` 直接加载 `/texture`，消除 174 条 `asset unavailable` 警告）同步到抖音小游戏正式内容包并上传测试通道 0.1.7。

## 文件

| 文件 | 内容 |
|---|---|
| `build-release.log` / `build-release.err.log` | Cocos Creator 3.8.8 `platform=bytedance-mini-game;debug=false`：`build Task (bytedance-mini-game) Finished in (18 s)` |
| `prepare-build.log` | 正式 AppID `tt92ade4100cde33e202` |
| `subpackages.log` | v05、p0 分包入口 |
| `strip-automation.log` | 自动化接口裁剪完成 |
| `validate-release.log` | 528 文件、11,717,235 B、主包 2,246,237 B、主 JS SHA-256 `0778016D…3D1BB51A`、语法/AppID/无自动化标记通过 |
| `package-size.log` | 主包 2,246,237 B / 限 4,194,304；总包 11,717,235 B / 限 20,971,520；v05 7,257,819 B、p0 2,213,179 B |
| `bundle-markers.log` | 包内：测试解锁文案/命令/函数全 false、`敬请期待` 在、新球皮描述在、自动化标记 false |
| `ide-windows.json` / `ide-compile.json` / `ide-refresh.json` | 抖音开发者工具窗口（`windowId=3`，项目 `game/build/bytedance-mini-game`）重编译与刷新 |
| `ide-after-5s.png` / `ide-shot5.json`、`ide-after-9s.png`、`ide-after-13s.png` / `ide-shot13.json` | 模拟器刷新后 5 秒（Webview 重建中）、9 秒（启动页）、13 秒（完整首页：标题/剧情框/开始营业/玩法说明，素材齐全） |
| `ide-console-5s.json`（Webview 未就绪）、`ide-console-9s.json`（空）、`ide-console-13s.json` | 13 秒 console：info 4、verbose 2、warning 1（唯一警告为编译器“es6 转 es5 忽略大于 500kb 文件 cocos-js\\cc.js”，**资源类 warning 0 条**，优化前为 174 条）；日志含 `[FurnaceFire] P0 assets ready; failures=0`、`LoadScene db://assets/main.scene` |
| `precheck.log` | 上传后复跑全量测试 406/406、tsc exit 0 |
| `upload-attempt1.log` | 官方 CLI 本地 600 秒超时副本原始输出：4 条非阻断警告、`ok: true`、链接 `https://t.zijieimg.com/i4jJQk4r/` |
| `upload-receipt.json` | 回执：版本 0.1.7、耗时 25.9 秒、包体与哈希、链接跳转核查 |
| `link-check.log` | 短链 302 解析（已脱敏）：`app_id=tt92ade4100cde33e202`、`name=魔砖`、`version=0.1.7`、`version_type=latest`、最终 200 |
| `archive-check.log` | `builds/v0.1.1.zip`：9,082,049 B、SHA-256 `61f12bf4625317a0e3ecd153bdab8981bb5fce430f92fdb207951b38176f8341`、540 条目、根含 game.js/game.json、testzip=null |

## 结果

- 新测试通道链接：`https://t.zijieimg.com/i4jJQk4r/`，版本 **0.1.7**；302 解析 `version=0.1.7`、`version_type=latest`、200。
- 归档：`builds/v0.1.1/`（528 产物 + manifest + SHA256SUMS，共 530 文件）与 `builds/v0.1.1.zip`。
- 优化验证：抖音开发者工具模拟器中 174 条资源警告清零（仅剩 1 条引擎编译器警告），`P0 assets ready; failures=0`，完整首页正常显示；模拟器编译+刷新整体耗时约 13 秒（IDE Webview 重建，真机未测）。
- 边界：仅上传测试通道；未提审、未上线、未做真机复验；测试入口与自动化接口已移除。
