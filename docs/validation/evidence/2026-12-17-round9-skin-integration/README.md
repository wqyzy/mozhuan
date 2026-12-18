# 2026-12-17 新皮肤素材接入取证

- `01-inventory-new-skin-icons.png`：宝箱装备页 6 个新圆球图标与独立挡板图标。
- `02-codex-set-ember-preview.png`：套装奖励页余火纹新套装款预览。
- `03-battle-set-ember-echo.png`：套装余火纹挡板 + 回响圆球/拖尾。
- `04-battle-chest-ember-undying.png`：宝箱余火纹挡板 + 不熄圆球/拖尾。
- `05-battle-ball-starfire.png`、`06-battle-ball-liquid-gold.png`、`07-battle-ball-warm-copper.png`、`08-battle-ball-clean-stone.png`：其余圆球皮肤实跑。
- `probe.json`：资源加载（A03 6 帧、6 个球皮、独立宝箱余火纹图标）与战斗状态/报错探针。

复现：重建 `web-mobile` 后启动 8799 静态服务与 9254 CDP 无头 Chrome，运行 `node scripts/capture-round9-skin-integration.mjs`。
