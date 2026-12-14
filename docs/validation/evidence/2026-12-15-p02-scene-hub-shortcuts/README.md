# P02 首页恢复三个入口 · 证据目录（2026-12-15）

对应验证文档：[P02 首页恢复三个入口验证](../../2026-12-15-p02-scene-hub-shortcuts-validation.md)。

## 截图

- `before-p02-scene-hub.png`：用户最初反馈时的修改前首页（六入口 / 小箭头）。
- `p02-home-5-scenes.png`：最终版首页（五场景全解锁）：2×2 四入口「炉具铺 / 场景宝箱 / 图鉴 / 设置」+ 纸点底纹 + 新箭头。
- `p02-shortcuts-detail.png`：底部四入口放大裁切。
- `p02-before-after.png`：修改前 / 最终版并排对照。
- `p02-after-right-tap.png`、`p02-after-left-tap.png`：真实点击箭头翻页（灯市街 → 古寺 → 第三张 → 古寺）。
- `p05-remaining-entries.png`：点卡片进入的场景订单页。
- `p03-shop-from-shortcut.png`、`p06-chest-from-shortcut.png`、`p17-codex-from-shortcut.png`、`p04-settings-from-shortcut.png`：从首页四个快捷按钮分别打开的目标页。

## 运行与构建证据

- `runtime-evidence.json`：真实触摸的 16 项断言、按钮集合、箭头状态、四个快捷入口打开的目标页；console error 0、exception 0。
- `logs/p02-tests.log`、`logs/full-tests.log`、`logs/baseline-full-tests.log`、`logs/typecheck.log`、`logs/ui-spec.log`、`logs/architecture.log`、`logs/cocos-compat.log`、`logs/workspace.log`。
- `logs/web-build.stdout.log`、`logs/bytedance-build.stdout.log`、`logs/release-prepare.log`、`logs/release-configure.log`、`logs/release-strip.log`、`logs/release-validate.log`、`logs/package-size.log`。
- `logs/runtime-capture.log`：取证脚本输出（16 / 16 通过）。

复现：先重建 `web-mobile`（debug），以 `http.server 8765` 指向 `game/build/web-mobile`、Chrome 9222 可调试，再运行 `node scripts/capture-p02-homepage-polish.mjs`。运行 CocosCreator.exe 前需移除环境变量 `ELECTRON_RUN_AS_NODE`。
