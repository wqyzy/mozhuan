# P02 场景大厅三项优化 · 证据目录

对应验证文档：[P02 场景大厅三项优化验证](../../2026-12-14-p02-scene-hub-polish-validation.md)。

> **2026-12-15 更正**：本目录是 2026-12-14 的中间结果，底部只留一个图鉴的版本已被用户更正；最终版与四入口证据见 [P02 首页恢复三个入口证据目录](../2026-12-15-p02-scene-hub-shortcuts/README.md)。

## 截图

- `before-p02-scene-hub.png`：修改前的 780×1688 实跑截图（用户红框反馈时的同一页面状态）。
- `p02-home-5-scenes.png`：修改后首页（五场景全解锁，初始焦点灯市街）。
- `p02-after-right-tap.png`：点右箭头后翻到古寺。
- `p02-after-left-tap.png`：点左箭头回到古寺。
- `p02-card-detail.png`：修改后的卡片与两枚箭头裁切。
- `p02-bottom-detail.png`：底部唯一「图鉴」入口裁切。
- `p02-before-after.png`：修改前后并排对照板。
- `p05-remaining-entries.png`、`p03-settings-entry-kept.png`、`p17-codex-from-single-entry.png`：移除首页快捷入口后，场景订单页、铺子设置与图鉴仍可达的实跑截图。

## 运行证据

- `runtime-evidence.json`：真实触摸事件的 14 项断言、关键页面状态、按钮集合、箭头启用态与素材名。
- `logs/runtime-capture.log`：取证脚本输出。
- `logs/full-tests.log` / `logs/baseline-full-tests.log`：本轮与改前全量测试日志（失败项逐项一致）。
- `logs/p02-tests.log`、`typecheck.log`、`ui-spec.log`、`architecture.log`、`cocos-compat.log`、`workspace.log`。
- `logs/web-build.stdout.log`、`logs/bytedance-build.stdout.log`、`logs/release-*.log`、`logs/package-size.log`：构建、发布处理与包体证据。

## 复现

1. 用 Cocos Creator 3.8.8 构建设 `web-mobile`（debug）。
2. 以 `http.server 8765` 指向 `game/build/web-mobile`，Chrome 9222 可调试。
3. 运行 `node scripts/capture-p02-homepage-polish.mjs`。

注意：运行 CocosCreator.exe 前需移除环境变量 `ELECTRON_RUN_AS_NODE`，否则 Electron 会按 Node 解释参数并报 `bad option: --project`。
