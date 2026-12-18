# P08 空态返回按钮证据

- 验证记录：`../../2026-12-15-p08-return-button-validation.md`
- 运行探针：`p08-return-button-evidence.json`
- 静态检查汇总：`static-checks.json`
- 空态整页：`p08-return-empty-full.png`
- 按钮特写：`p08-return-empty-buttons.png`
- 返回后接单页：`p08-return-after-tap.png`
- 有炉具回归：`p08-tools-full.png`
- 构建与测试日志：`logs/`

## 结论

- 空态“开炉”和“返回”均为 540×96 屏幕像素，图标节点数均为 0。
- 点击“返回”进入接单页；点击“开炉”进入战斗。
- 有炉具状态不出现额外返回按钮。
- console error 0、exception 0；P08 专项 8/8；全量 287/300（13 项既有失败）。
