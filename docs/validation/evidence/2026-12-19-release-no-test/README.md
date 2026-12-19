# 2026-12-19 正式版设置页实跑证据（无测试解锁入口）

用户确认测试结束，要求移除测试入口并把测试期间的修复全部同步到正式版。本目录保存移除测试解锁入口后的 Web 调试包实跑设置页截图与探针。

## 文件

| 文件 | 内容 |
|---|---|
| `01-settings-release.png` | 正式版设置页：只有“声音：开 / 震动：开 / 反馈：强烈 / 返回”四个按钮，无“测试：解锁全部内容”按钮，纵向间距与原版一致 |
| `02-scenehub-after-back.png` | 点击“返回”后回到场景大厅（后续流程正常） |
| `probe.json` | 探针：设置页活跃按钮与文案清单、是否含测试按钮、返回后画面、报错统计 |
| `capture.log` | `scripts/capture-round34-release-no-test.mjs` 实跑标准输出 |

## 探针结果

- 设置页按钮：`声音：开@100`、`震动：开@-50`、`反馈：强烈@-200`、`返回@-400`（4 个；无 -300 空档按钮）。
- `hasTestButton=false`；返回后 `screen=SceneHub`；console error 0、exception 0；`pass=true`。
- 源码与本目录 Web 包已无 `测试：解锁全部内容`、`sys.settings.testUnlock`、`TEST_UNLOCK_ALL`、`applyTestFullUnlock`、`unlockAllForTesting`。

实跑环境：本地静态服务 `127.0.0.1:8793` + 无头 Chrome CDP `9339`，390×844@2x，Web 调试包（2026-12-19 14:38 构建，9 秒）。
