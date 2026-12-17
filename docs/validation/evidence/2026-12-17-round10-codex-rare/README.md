# 2026-12-17 图鉴稀有订单整块渐变与流光取证

- `01-codex-rare-grid.png`：混合品级图鉴页，稀有/史诗/神话小订单整块渐变背景 + 斜向流光 + 星屑。
- `02-codex-rare-grid-second-frame.png`：1.3 秒后流光位置变化，确认背景整体在流动。
- `03-codex-selected-normal-with-rare-grid.png`：选中普通卡片与稀有渐变卡片并存。
- `04-codex-selected-epic.png`：选中史诗卡片出现醒目的金框、金条与暖金亮面。
- `probe.json`：15 张卡片特效 + 详情 1 + 徽章 1 的 glow 计数与 console/exception 记录。

复现：重建 `web-mobile` 后启动 8799 静态服务与 9254 CDP 无头 Chrome，运行 `node scripts/capture-round10-codex-rare.mjs`。
