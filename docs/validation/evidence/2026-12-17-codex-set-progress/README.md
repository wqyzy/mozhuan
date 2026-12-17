# 2026-12-17 图鉴套装进度与解锁口径统一证据

- `01-sets-unlocked-progress.png`：按真实解锁条件已达标的存档（器物稀有度仍只到旧口径的 1/4、2/5），三行均显示 5/5 与「条件已完成」，四个皮肤按钮可用。
- `02-sets-locked-progress.png`：只完成灯市街前 2 单，流金器坯 2/5、不熄炉心 0/5 未解锁，差件为订单名/场景提示，对应皮肤按钮灰显禁用。
- `03-sets-liujin-only.png`：灯市街 5 单全达良品后流金器坯解锁可装备，不熄炉心仍 0/5 禁用。
- `probe.json`：三次场景的文字、按钮禁用状态与存档 `unlockedSetIds` 探针记录；console error 0、exception 0。
- `logs/bytedance-build.log`：抖音 Release 本地构建日志。

复现：重建 `web-mobile` 后启动 8799 静态服务与 9254 CDP 无头 Chrome，运行 `node scripts/capture-codex-set-progress.mjs`。
