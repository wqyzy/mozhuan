# B05 星星素材重处理与普通星统一 · 证据目录（2026-12-15）

对应验证文档：[B05 星星素材重处理与精品/神品统一改用普通星验证](../../2026-12-15-b05-stars-reprocess-validation.md)。

## 图片

- `before-after-stars.png`：6 个星星资源四行对照——旧 128px（深色底）、新 128px（深色底）、旧 128px（棋盘格）、新 128px（棋盘格）。旧版普通未点亮星只剩残缺描边与白边、点亮星带米白边；新版为完整的金色点亮星与白色填充 + 深色描边的未点亮星，精品/神品 ID 已替换为普通星别名。
- `b05-contact-sheet.png`：B05 全部 14 个素材的新总览。
- `p16-settlement-natural.png`：自然对局结算页实跑（4 颗普通点亮星）。
- `p16-settlement-divine.png`、`p16-settlement-fine.png`：神品/精品结算视图实跑，均使用普通点亮星/未点亮星（无爆闪星）。
- `p16-settlement-good.png`、`p16-settlement-coarse.png`：良品 2 亮 2 未亮、粗品失败 1 亮 3 未亮实跑。

## 数据与日志

- `runtime-evidence.json`：上述 P16 结算视图中 `asset:v05.ui.badge.star.*` 节点的名称、尺寸、相对父节点偏移、贴图 alpha 边界、可见尺寸与中心偏移；全部为 `star.standard.filled/empty`，无 `star.premium.*`；console error 0、exception 0。
- `logs/web-build.stdout.log`：Cocos Creator 3.8.8 重建 `web-mobile` 调试包日志（50 秒）。
- `logs/bytedance-build.stdout.log`：抖音 Release 构建日志（1 分 10 秒）。
- `logs/release-prepare.log`、`logs/release-configure.log`、`logs/release-strip.log`、`logs/release-validate.log`、`logs/package-size.log`：Release 打包的 AppID、分包、自动化裁剪、校验与包体门禁输出。
- `logs/targeted-tests.log`、`logs/full-tests.log`：专项与全量测试（全量 292/308，16 项既有失败）。
- `logs/check-architecture.log`、`logs/check-cocos-compat.log`、`logs/check-ui-spec.log`、`logs/validate-v05-assets.log`：门禁与资源校验。
- `logs/mvp-workspace.log`、`logs/main-workspace.log`：工作区 validator（MVP 通过；主仓库仅 4 条既有未跟踪魔砖原生文件提示）。
- `logs/capture.log`：实跑取证脚本输出。

## 发布归档

- 归档目录：`builds/v0.1.0-rc.33-stars/`（2,244 个游戏文件 + `manifest.json` + `SHA256SUMS.json`）。
- 压缩包：`builds/v0.1.0-rc.33-stars.zip`，17,037,928 B，SHA-256 `E5BDDE56432864D6F5F24A7D101BA214522B473C8EC764DFF78E249E95CE0B47`；根目录直接含 `game.js`，zip 完整性测试通过。

## 复现

1. 在 `douyin-minigame-competition-mvp` 下运行 `py -3 scripts/process-b05-stars.py`（先 `--out-dir` 预览确认，再正式写出）；
2. Cocos Creator 3.8.8 重建 `web-mobile`（debug=true）与 `bytedance-mini-game`（debug=false），先移除环境变量 `ELECTRON_RUN_AS_NODE`；
3. `http.server` 指向 `game/build/web-mobile`（端口 8781），启动无头 Chrome（CDP 9333，独立 user-data-dir）；
4. 运行 `_temp/b07-rework/capture-b05-stars.mjs` 输出本目录的 `runtime-evidence.json` 与整页截图。
