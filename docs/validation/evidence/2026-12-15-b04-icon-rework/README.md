# B04 快捷按钮图标重处理 · 证据目录（2026-12-15）

对应验证文档：[B04 快捷按钮图标重处理验证](../../2026-12-15-b04-icon-reprocess-validation.md)。

## 图片

- `before-after-48.png`：48px 按钮显示对照（上排处理前，下排处理后）。处理前炉具偏小偏下、宝箱偏大、图鉴小且右侧有白线、设置偏小；处理后四个图标等大、垂直居中。
- `codex-edge-compare.png`：图鉴图标 128px 放大 4 倍新旧对照（棋盘格为透明底），左侧旧图右侧可见白/米色竖线残留与顶部噪点，右侧新图干净。
- `p02-homepage-after.png`：重建后实跑的 P02 首页整页（390×844、DPR2）。
- `p02-shortcuts-closeup.png`：由整页截图裁切的底部四个快捷按钮特写。
- `p04-settings-after.png`、`p03-shop-after.png`、`p06-chest-after.png`、`p17-codex-after.png`：从首页快捷入口进入的目标页实跑截图。

## 数据与日志

- `runtime-evidence.json`：首页与目标页图标节点几何（名称、父节点、48×48 节点尺寸、相对父节点偏移、缩放）以及从运行时贴图读取的 alpha 边界与可见尺寸/中心偏移；console error 0、exception 0。
- `logs/web-build.stdout.log`：Cocos Creator 3.8.8 重建 `web-mobile` 调试包日志（`build Task (web-mobile) Finished in (46 s)`）。
- `logs/full-tests.log`、`logs/p02-tests.log`：全量测试 284/300（16 项既有失败，与 B04 无关）、P02 首页专项 20/20。
- `logs/architecture.log`、`logs/cocos-compat.log`、`logs/ui-spec.log`：架构、Cocos 兼容、UI 规格门禁通过。

## 复现

1. 在 `douyin-minigame-competition-mvp` 下运行 `py -3 scripts/process-b04-icons.py` 生成图标；
2. Cocos Creator 3.8.8 重建 `web-mobile`（debug=true），先移除环境变量 `ELECTRON_RUN_AS_NODE`；
3. `http.server` 指向 `game/build/web-mobile`（端口 8781），启动无头 Chrome（CDP 9333，独立 user-data-dir）；
4. 运行 `_temp/b04-icon-rework/capture-p02-icons.mjs`（主项目 `_temp` 下的临时取证脚本）输出本目录的 `runtime-evidence.json` 与整页截图；`p02-shortcuts-closeup.png` 由整页截图按 5%~95% 宽、72.5%~89.5% 高裁切。
