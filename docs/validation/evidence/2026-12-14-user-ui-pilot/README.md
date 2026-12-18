---
title: 用户 UI 素材两页试接入证据
status: active
owner: AI
created: 2026-12-14
updated: 2026-12-14
source: P01/P07 Cocos Web 实跑、Chrome CDP 截图与专项测试
tags: [ui, evidence, pilot, p01, p07]
---

# 用户 UI 素材两页试接入证据

- P01：首页大页 v3 对话框与按钮。
- P07：订单小页原版对话框与按钮。
- 运行环境：Cocos Creator 3.8.8 Web Debug，Chrome 158，390×844，DPR 2。
- 运行结果：两页均正确加载页面级素材，点击进入下一正确页面，console error 0、exception 0。

## 主要证据

- [P01 前后对照](pages/p01-compare.png)
- [P07 前后对照](pages/p07-compare.png)
- [P01 按压态](pages/p01-after-pressed.png)
- [P07 按压态](pages/p07-after-pressed.png)
- [运行探针](pages/runtime-after-evidence.json)
- [图像指标](pages/image-metrics.json)
- [专项测试](logs/focused-tests.log)
- [全量测试](logs/full-tests.log)
- [Web 构建](logs/web-build.stdout.log)
- [类型检查](logs/typecheck.log)

完整结论见 [两页试接入验证记录](../../2026-12-14-user-ui-two-page-pilot-validation.md)。
