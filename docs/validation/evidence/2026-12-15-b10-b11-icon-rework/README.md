# B10/B11 角色与卡牌/落物/道具图标重处理 · 证据目录（2026-12-15）

对应验证文档：[B10/B11 角色与卡牌/落物/道具图标重处理验证](../../2026-12-15-b10-b11-icon-reprocess-validation.md)。

## 图片

- `before-after-b10.png`：B10 十个角色四行对照——旧 128px（棋盘格）、新 128px（棋盘格）、旧 48px 图标位、新 48px 图标位。旧版裁掉了崔掌柜炉灶、织坊师傅织机等道具且高度 116px；新版完整、等大居中。
- `before-after-b11.png`：B11 十四个素材四行对照。旧版卡牌为 128×227~241 非方形画布（48px 图标位被拉伸压扁）、落物/道具带白边与边框碎片；新版统一 96px 居中、方形 128 画布。
- `b10-contact-sheet.png`、`b11-contact-sheet.png`：新素材总览（128px 预览 + 32px 实尺寸）。
- `b10-button-preview-48.png`、`b11-button-preview-48.png`：新素材在 48px 方形图标位中的模拟预览。
- `p07-order-intro-b10.png`：灯市街订单说明页实跑（崔掌柜 112×112 节点）。
- `p08-tool-select-b10.png`：选炉具页实跑（崔掌柜 96×96 节点）。
- `p06-inventory-b11.png`：宝箱装备页实跑（余火球道具组 / 老火钳道具组 40×40 节点）。
- `p08-card-choice-b11.png`：战斗改炉卡三选一实跑（添炭卡/换水卡/封炉卡 48×48 节点）。

## 数据与日志

- `runtime-evidence.json`：上述页面中 `asset:v05.customer.*`、`asset:v05.item.*`、`asset:v05.card.*` 节点的尺寸、相对父节点偏移、缩放，以及运行时贴图 alpha 边界、可见尺寸与中心偏移；console error 0、exception 0。
- `logs/web-build.stdout.log`：Cocos Creator 3.8.8 重建 `web-mobile` 调试包日志（1 分 6 秒）。
- `logs/bytedance-build.stdout.log`：抖音 Release 构建日志（46 秒）。
- `logs/release-prepare.log`、`logs/release-configure.log`、`logs/release-strip.log`、`logs/release-validate.log`、`logs/package-size.log`：Release 打包的 AppID、分包、自动化裁剪、校验与包体门禁输出。
- `logs/targeted-tests.log`、`logs/full-tests.log`：专项与全量测试（全量 285/301，16 项既有失败）。
- `logs/check-architecture.log`、`logs/check-cocos-compat.log`、`logs/check-ui-spec.log`、`logs/validate-v05-assets.log`：门禁与资源校验。
- `logs/mvp-workspace.log`、`logs/main-workspace.log`：工作区 validator（MVP 通过；主仓库仅 4 条既有未跟踪魔砖原生文件提示）。
- `logs/capture.log`：实跑取证脚本输出。

## 发布归档

- 归档目录：`builds/v0.1.0-rc.32-b10-b11-icons/`（2,244 个游戏文件 + `manifest.json` + `SHA256SUMS.json`）。
- 压缩包：`builds/v0.1.0-rc.32-b10-b11-icons.zip`，17,031,577 B，SHA-256 `394CEE53107BCA9A4994CFBC77932D475BAB199C54C0117D07D7614B291BA02E`；根目录直接含 `game.js`，zip 完整性测试通过。

## 复现

1. 在 `douyin-minigame-competition-mvp` 下运行 `py -3 scripts/process-b10-characters.py`、`py -3 scripts/process-b11-assets.py`（先 `--out-dir` 预览确认，再正式写出）；
2. Cocos Creator 3.8.8 重建 `web-mobile`（debug=true）与 `bytedance-mini-game`（debug=false），先移除环境变量 `ELECTRON_RUN_AS_NODE`；
3. `http.server` 指向 `game/build/web-mobile`（端口 8781），启动无头 Chrome（CDP 9333，独立 user-data-dir）；
4. 运行 `_temp/b07-rework/capture-b10-b11-icons.mjs` 输出本目录的 `runtime-evidence.json` 与整页截图。
