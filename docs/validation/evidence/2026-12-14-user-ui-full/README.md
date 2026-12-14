---
title: 全页面 UI 素材更换证据
status: active
owner: AI
created: 2026-12-14
updated: 2026-12-14
source: Cocos Web 实跑、Chrome CDP 截图、全量测试与抖音 Release 构建
tags: [ui, evidence, rollout, all-pages]
---

# 全页面 UI 素材更换证据

- 覆盖 P01–P17 全部玩家页面；P01 三幕、P10 战斗、P16 成功/失败按状态补图，共 21 张。
- 大页面使用首页大页 v3，订单小页与浮层使用订单小页原版。
- 运行结果：console error 0、exception 0；页面资源 ID 与分工一致。

## 主要证据

- [全页面接触表](pages/all-pages-contact-sheet.png)
- [运行时探针](pages/runtime-after-evidence.json)
- [全量测试](logs/full-tests.log)
- [Web 构建](logs/web-build.stdout.log)
- [抖音构建](logs/bytedance-build.stdout.log)
- [Release 校验](logs/release-validation.log)
- [包体检查](logs/package-size.log)

完整结论见 [全页面更换验证记录](../../2026-12-14-user-ui-full-rollout-validation.md)。
