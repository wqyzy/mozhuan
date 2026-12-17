# 2026-12-17 第八轮反馈取证

- `01-codex-sets-condition-complete.png`：已达标套装行显示「条件：<要求>（已完成）」。
- `02-codex-sets-condition-locked.png`：未达标套装行显示未解锁、还差与灰显皮肤按钮。
- `03-order-intro-reroll-cost-2.png`：灯市街订单说明页刷新按钮「刷新 · 2 炉钱」。
- `04-order-intro-after-two-rerolls.png`：连续两次刷新后的订单说明页（5→1 炉钱）。
- `05-order-intro-not-enough-coins.png`：铜钱不足提示「炉钱不足 · 刷新需 2 炉钱」，炉钱保持 1。
- `06-ferry-orders-initial-rarities.png`：渡口订单列表初始品级（稀有/史诗/史诗/普通/精良，无神话）。
- `07-order-intro-reroll-cost-10.png`：渡口订单说明页刷新按钮「刷新 · 10 炉钱」。
- `probe.json`：文字、按钮状态、存档铜钱/品级与 console/exception 探针（0/0）。
- `logs-byteDance-build.log`：抖音 Release 本地构建日志。

复现：重建 `web-mobile` 后启动 8799 静态服务与 9254 CDP 无头 Chrome，运行 `node scripts/capture-round8-feedback.mjs`。
