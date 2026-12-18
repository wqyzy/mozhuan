# 2026-12-16 出炉卡片常驻、结算删两行与品质分新公式证据

- 生成方式：无头 Chrome 390×844@2x，静态服务指向 `game/build/web-mobile`，通过 `scripts/capture-finale-score-rework.mjs` 实跑；为快速覆盖指定分数，回合胜利/失败数据由脚本在真实结算入口注入。`consoleErrors = 0`、`exceptions = 0`，完整探针见 [runtime-evidence.json](runtime-evidence.json)。
- 验证记录：[2026-12-16-finale-score-rework-validation.md](../../2026-12-16-finale-score-rework-validation.md)。

| 文件 | 内容 |
|---|---|
| `01-finale-card-divine.png` | 神品喜报卡（92 分）入场后的悬浮状态 |
| `02-finale-card-still-floating.png` | 5.6 秒后卡片仍在悬浮（未被自动关闭） |
| `03-settlement-divine-92.png` | 点击收起卡片后的结算页（新五项 20/25/21/5/21 = 92，红框两行已删） |
| `04-finale-card-good.png` | 良品喜报卡（63 分） |
| `05-settlement-good-63.png` | 良品结算页（20/17/5/5/16 = 63） |
| `06-settlement-fail.png` | 失败结算页（两行已删，顾客条居中） |
| `logs/web-build.log` | Web 调试构建日志 |
| `logs/bytedance-build.log` | 抖音小游戏 Release 构建日志 |
