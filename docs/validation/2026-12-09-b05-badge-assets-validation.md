---
title: B05 标签、纹章与状态正式适配验证
status: active
owner: AI
created: 2026-12-09
updated: 2026-12-09
source: B05 批量样张、逐页素材审计、B04 适配流程与当前 Cocos 界面
tags: [validation, assets, badges, b05, cocos]
---

# B05 标签、纹章与状态正式适配验证

## 验收标准

1. 从 B05 批量样张准确切出 10 个对象，不混入相邻格子背景。
2. 输出透明 PNG，统一像素硬边、色板与 Cocos nearest 过滤；每个对象提供 32/64/128px 版本。
3. 五档品级同时用形状和颜色区分，32px 下仍能分辨；神话纹章不用高亮遮挡文字。
4. 星级区分粗品/良品与精品/神品两套样式，并保留未点亮星的可读性。
5. 未解锁、当前/已完成、打法/顾客名牌在真实页面中保持文字单行、不溢出、不遮挡按钮热区。
6. 资源与 .meta 配对；缺失资源时回退到现有代码绘制，不出现空精灵。
7. 通过自动回归、TypeScript、架构、Cocos 兼容、Web/Release 构建、关键页面截图与包体检查。
8. 真机小尺寸清晰度与触摸热区仍作为独立待复测项，不以 Web 截图替代。

## 适配范围

- 订单票券品级纹章。
- 订单说明与结算星级。
- 场景订单当前、已完成、未解锁状态。
- 图鉴品级槽位与状态。
- 炉具/订单页打法与顾客名牌。

## 已完成验证

| 检查 | 结果 |
|---|---|
| B05 单元格切片 | PASS，10/10 |
| 透明 PNG 与 Cocos .meta 配对 | PASS，42/42 |
| 色板与过滤 | PASS，RGBA、≤96 色、nearest |
| Node 自动回归 | PASS，129/129 |
| TypeScript strict | PASS |
| 架构与 Cocos 兼容 | PASS |
| Web 构建 | PASS |
| Web 关键页面截图 | PASS，30 张，console error 0，异常 0 |
| 首屏/大厅/铺子 | PASS，首屏黑帧已通过延长渲染等待修复 |
| 场景订单状态签 | PASS，锁定/当前/完成均有图标与文字 |
| 订单说明星级 | PASS，普通星 1/5 显示清楚 |
| 结算星级 | PASS，精品星 3/4 显示清楚 |
| 宝箱装备品级纹章 | PASS，五档形状与颜色可区分 |
| 图鉴品级槽 | PASS，五档纹章与未收集淡化状态可区分 |
| Release 构建 | PASS，Cocos 3.8.8 / bytedance-mini-game / Release |
| Release 语法、AppID、自动化裁剪 | PASS |
| Release 主包 | 2,052,802 字节，低于 4 MiB |
| Release 总包 | 7,531,124 字节，低于 20 MiB |
| 工作区 validator | PASS |
| 真机预览 | <https://t.zijieimg.com/i4NxLu4w/> |

## 证据入口

- [B05 处理清单](<../../assets-source/furnace-fire/assets/asset-batch-20261209/processed/b05/manifest.json>)
- [B05 处理总览与 32px 实尺寸](<../../assets-source/furnace-fire/assets/asset-batch-20261209/processed/b05/contact-sheet.png>)
- [Cocos B05 资源目录](<../../game/assets/v05/formal/badges-b05/>)
- [B05 自动测试](<../../tests/b05-badges.test.mjs>)
- [Web 运行证据](<../validation/evidence/2026-12-09-b05-badges/web/evidence.json>)
- [Web 截图接触表](<../validation/evidence/2026-12-09-b05-badges/web/contact-sheet.png>)

候选版本：`v0.1.0-rc.19-b05-badges`。构建日志见 [Release stdout](<../validation/evidence/2026-12-09-b05-badges/build-release.stdout.log>)，归档清单见 [manifest](<../../builds/v0.1.0-rc.19-b05-badges/manifest.json>)。

## 已知限制

1. 真机小尺寸清晰度、触摸热区与安全区仍需复测，Web 截图不能替代。
2. 当前只完成 B05，其余素材组仍需按同一流程适配。
3. 候选尚未提交或推送 Git，也未合并 main。
