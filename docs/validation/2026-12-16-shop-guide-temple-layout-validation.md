---
title: 铺子重排、玩法说明入口与古寺取景修复验证
status: active
owner: AI
created: 2026-12-16
updated: 2026-12-16
source: 用户两张截图与文字反馈；Cocos Creator 3.8.8 Web/Release 构建；Chrome 真实触摸与运行探针；抖音预览 CLI 回执
tags: [validation, ui, shop, guide, scene-hub, preview, rc-36]
---

# 铺子重排、玩法说明入口与古寺取景修复验证

## 1. 结论

按用户反馈完成三项修改，并生成新的抖音真机预览：

1. **铺子页**：删除“声音与震动”；炉具置办框上移，四行炉具完整收在框内；“器物图鉴”和“继续接单”移到底部。
2. **玩法说明入口**：首页“查看场景订单”右侧新增同高“玩法说明”按钮，真实点击可进入原说明页，点击“知道了”返回大厅。
3. **古寺画面**：只调整古寺卡片取景，屋顶上移到用户标注位置；灯市街等其他场景取景保持不变。

预览链接：<https://t.zijieimg.com/i4YcB1YS/>。**这是真机预览，不是测试通道上传、正式提审或公开上线。**

## 2. 根因与改动

| 问题 | 根因 | 改动 |
|---|---|---|
| 铺子页声音按钮占底部，炉具框偏下 | 旧布局把图鉴/继续接单放在炉具框上方，设置按钮固定在底部 | 炉具框中心从 `y=-140` 移到 `y=20`；标题 `y=235`；四行 `y=150/50/-50/-150`；底部保留图鉴 `y=-350` 与继续接单 `y=-450`；删除设置按钮 |
| 找不到玩法说明 | 说明页与 `SHOW_GUIDE` 路由已存在，但当前主流程没有入口，旧入口只在已停用的每日订单页 | 首页主按钮从 280 调整为 184 屏幕像素宽，右侧新增 88×48 的“玩法说明”；复用现有页面和返回逻辑 |
| 古寺屋顶偏高 | 所有场景共用同一取景 `y=180` | 古寺单独使用 `y=152`，其他场景继续 `y=180`；经三种取景对照确认方向，画面内容实际向上移动 |

## 3. 自动与运行验证

| 检查 | 结果 | 证据 |
|---|---|---|
| 新增布局测试 | 4/4 通过 | [targeted-tests.log](evidence/2026-12-16-shop-guide-temple-layout/logs/targeted-tests.log) |
| 相关定向回归 | **64/64 通过** | 同上 |
| 全量测试 | **303/316 通过；13 项既有失败**，与改前基线一致 | [full-tests.log](evidence/2026-12-16-shop-guide-temple-layout/logs/full-tests.log) |
| TypeScript / 架构 / Cocos 兼容 / UI 规格 | 均通过 | `logs/typecheck.log`、`architecture.log`、`cocos-compat.log`、`ui-spec.log` |
| Web 调试构建 | `build Task (web-mobile) Finished in (15 s)` | [web-build.stdout.log](evidence/2026-12-16-shop-guide-temple-layout/logs/web-build.stdout.log) |
| Chrome 真实触摸与节点探针 | **17/17 通过，console error 0、exception 0** | [runtime-evidence.json](evidence/2026-12-16-shop-guide-temple-layout/runtime-evidence.json) |
| 抖音 Release 构建 | `build Task (bytedance-mini-game) Finished in (21 s)` | [bytedance-build.stdout.log](evidence/2026-12-16-shop-guide-temple-layout/logs/bytedance-build.stdout.log) |
| AppID / 分包 / 调试接口裁剪 | AppID `tt92ade4100cde33e202`；`assets/v05/`、`assets/p0/`；自动化接口已裁剪 | `logs/release-prepare.log`、`release-configure.log`、`release-strip.log` |
| Release 校验 | 2,252 文件、20,500,345 B；主 JS 语法通过 | [release-validate.log](evidence/2026-12-16-shop-guide-temple-layout/logs/release-validate.log) |
| 包体门禁 | 主包 2,122,396 B / 4,194,304；总包 20,500,345 B / 20,971,520（余量 471,175 B） | [package-size.log](evidence/2026-12-16-shop-guide-temple-layout/logs/package-size.log) |
| 真机预览 | CLI 返回 `ok: true`，链接 <https://t.zijieimg.com/i4YcB1YS/> | [preview-receipt.json](evidence/2026-12-16-shop-guide-temple-layout/preview-receipt.json) |

## 4. 构建归档

- 目录：`builds/v0.1.0-rc.36-shop-guide-temple/`。
- 压缩包：`builds/v0.1.0-rc.36-shop-guide-temple.zip`，17,065,252 B。
- SHA-256：`ae09f4b56b659f91335e7d7ff4f763b4798bed21ebdc7dc00a04bb4c451debd8`。
- 压缩包完整性通过，根目录直接包含 `game.js`、`game.json` 与 `manifest.json`。

## 5. 截图索引

- [首页玩法说明入口](evidence/2026-12-16-shop-guide-temple-layout/01-home-guide-entry.png)
- [玩法说明页](evidence/2026-12-16-shop-guide-temple-layout/02-gameplay-guide.png)
- [重排后的铺子页](evidence/2026-12-16-shop-guide-temple-layout/03-shop-reordered.png)
- [古寺卡片新取景](evidence/2026-12-16-shop-guide-temple-layout/04-ancient-temple-card.png)
- [灯市街取景回归](evidence/2026-12-16-shop-guide-temple-layout/05-lantern-street-unchanged.png)

## 6. 边界

- 本轮只生成真机预览，没有上传测试通道、提交审核或公开上线。
- 未进行新的真机扫码复验；Web 真实触摸与运行探针通过，手机端效果仍由用户预览确认。
- 全量测试的 13 项失败均为既有素材清单/fixture 或旧断言问题，本轮未新增失败。
