# B07/B08/B09 器物与炉具图标重处理 · 证据目录（2026-12-15）

对应验证文档：[B07/B08/B09 器物与炉具图标重处理验证](../../2026-12-15-b07-b09-icon-reprocess-validation.md)。

## 图片

- `before-after-b07.png`、`before-after-b08.png`、`before-after-b09.png`：每批 10 个素材四行对照——第 1 行旧 128px（棋盘格）、第 2 行新 128px（棋盘格）、第 3 行旧 48px（按钮模拟）、第 4 行新 48px（按钮模拟）。可见旧图残留白边/边框线、大小不一、B08/B09 明显被裁，新图完整、干净、等大居中。
- `b07-contact-sheet.png`、`b08-contact-sheet.png`、`b09-contact-sheet.png`：新素材总览（128px 预览 + 32px 实尺寸）。
- `b07-button-preview-48.png`、`b08-button-preview-48.png`、`b09-button-preview-48.png`：新素材在 48px 按钮/列表槽位中的模拟预览（十字准星便于核对等大居中）。
- `p03-shop-b07.png`、`p03-shop-tools-closeup.png`：炉具铺实跑整页与 4 个炉具图标（48×48 节点）特写。
- `p08-tool-select-b07.png`：选炉具页实跑整页（顶部灯钩 128 贴图大图 + 4 个炉具图标）。
- `p07-order-intro-b07.png`：订单说明页实跑整页（灯钩 192×192 节点大图）。
- `p05-lantern-street-b0809.png`、`p05-ancient-temple-b0809.png`、`p05-farmstead-b0809.png`、`p05-embroidery-workshop-b0809.png`、`p05-ferry-crossing-b0809.png`：五个场景订单页实跑整页，覆盖 B08（提灯环/走马灯架/钟舌/磬槌/香炉/佛前灯台/锄头/镰刀/耙子/水闸钩）与 B09（线剪/花剪/手镜/簪环/合欢镜/壶钩/缆环/锚链/锚钩）全部场景器物 `.medium` 图标，以及 B07 的灯钩/灯架/灯罩托/小铜钟/犁铧。
- `p05-*-wares-closeup.png`：上述场景订单页的图标列裁切特写（由整页截图裁切）。

## 数据与日志

- `runtime-evidence.json`：炉具铺、选炉具页、五个场景订单页与订单说明页中所有 `asset:v05.tool.*`、`asset:v05.core.*`、`asset:v05.ware.*` 节点的尺寸、相对父节点偏移、缩放，以及从运行时贴图读取的 alpha 边界、可见尺寸与中心偏移；console error 0、exception 0。
- `logs/web-build.stdout.log`：Cocos Creator 3.8.8 重建 `web-mobile` 调试包日志（`build Task (web-mobile) Finished in (46 s)`）。
- `logs/targeted-tests.log`：B07/B08/B09 专项测试 6/6。
- `logs/full-tests.log`：全量测试 284/300（16 项既有失败，与本次无关）。
- `logs/architecture.log`、`logs/cocos-compat.log`、`logs/ui-spec.log`：架构、Cocos 兼容、UI 规格门禁通过。
- `logs/validate-v05-assets.log`：v05 资源校验（无 SHA-256 失配；仅剩既有 96 条 UI 缺文件与总字节差异）。
- `logs/capture.log`：实跑取证脚本输出。
- `logs/bytedance-build.stdout.log`：Cocos Creator 3.8.8 抖音 Release 构建日志（`build Task (bytedance-mini-game) Finished in (1 min 39 s)`）。
- `logs/release-prepare.log`、`logs/release-configure.log`、`logs/release-strip.log`、`logs/release-validate.log`、`logs/package-size.log`：Release 打包的 AppID 写入、分包配置、自动化接口裁剪、Release 校验与包体门禁输出。
- `logs/mvp-workspace.log`、`logs/main-workspace.log`：工作区 validator（MVP 通过；主仓库仅 4 条既有未跟踪魔砖原生文件提示）。

## 发布归档

- 归档目录：`builds/v0.1.0-rc.31-b07-b09-icons/`（2,244 个游戏文件 + `manifest.json` + `SHA256SUMS.json`）。
- 压缩包：`builds/v0.1.0-rc.31-b07-b09-icons.zip`，17,155,955 B，SHA-256 `F81C1412DE3E6F1D01DD7B1392FCEEF0003B6D900FE4ACC96F0647D69A6E62B9`；根目录直接含 `game.js`，zip 完整性测试通过。
- 主仓库展示包已同步：`assets-source/furnace-fire/assets/current-20261213/focus/batches/B07|B08|B09/processed/`（各 40 个 PNG，含新增 48px；B09 旧 `tea-lift-32/64/128` 已移除）、`focus/source/processed-manifest.json`、`focus/source/scripts/process-b0x-*.py`、`focus/focus-assets.json` 与 `docs/design/2026-12-13-三类重点素材生成说明.html`。

## 复现

1. 在 `douyin-minigame-competition-mvp` 下运行 `py -3 scripts/process-b07-wares-tools.py`、`process-b08-scene-wares.py`、`process-b09-scene-wares.py`（先 `--out-dir` 预览确认，再正式写出）；
2. 按 `scripts/generate-ware-medium-assets.py` 规则重出 48px 并同步 `game/assets/v05/asset-manifest.json`（本次已并入各批脚本的 48px 输出并更新清单）；
3. Cocos Creator 3.8.8 重建 `web-mobile`（debug=true），先移除环境变量 `ELECTRON_RUN_AS_NODE`；
4. `http.server` 指向 `game/build/web-mobile`（端口 8781），启动无头 Chrome（CDP 9333，独立 user-data-dir）；
5. 运行 `_temp/b07-rework/capture-b07-b09-icons.mjs` 输出本目录的 `runtime-evidence.json` 与整页截图；`*closeup.png` 由整页截图裁切。
