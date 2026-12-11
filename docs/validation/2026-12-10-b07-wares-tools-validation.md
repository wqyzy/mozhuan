---
title: B07 核心器物与炉具正式适配验证
status: active
owner: AI
created: 2026-12-10
updated: 2026-12-10
source: B07 批量样张、逐页素材审计、B04/B05 适配流程与当前 Cocos 界面
tags: [validation, assets, wares, tools, b07, cocos]
---

# B07 核心器物与炉具正式适配验证

## 验收标准

1. 从 B07 批量样张准确切出 10 个对象，不混入相邻格子背景。
2. 输出透明 PNG，统一像素硬边、色板与 Cocos nearest 过滤；每个对象提供 32/64/128px 版本。
3. 五件核心器物在订单、炉具选择和图鉴中保持正确映射，轮廓与小尺寸可读性清楚。
4. 四件炉具在炉具铺中正确显示，材质和轮廓可区分。
5. 炼器核心使用圆形 B07 素材，缺失时回退到现有代码绘制。
6. 资源与 .meta 配对；旧资源 ID 保持稳定，保留 P0 回退。
7. 通过自动回归、TypeScript、架构、Cocos 兼容、Web/Release 构建、关键页面截图、包体与工作区检查。
8. 生成新的真机体验二维码，不使用旧二维码代替。

## 适配范围

- 灯钩、灯架、灯罩托、犁铧、小铜钟。
- 分光锤、错金錾、官模、风箱。
- 战斗炼器核心。

## 映射校准

B07 样张实际不是严格 5×2：右上格是额外香炉，第二行左侧是犁铧，小铜钟位于第二行第 2 格。正式切片按可见对象校准，未将额外香炉误作小铜钟，也未将灯罩误作犁铧。

## 已完成验证

| 检查 | 结果 |
|---|---|
| B07 对象切片 | PASS，10/10 |
| 透明 PNG 与 Cocos .meta 配对 | PASS，30/30 |
| 色板与过滤 | PASS，RGBA、≤96 色、nearest |
| Node 自动回归 | PASS，131/131 |
| TypeScript strict | PASS |
| 架构与 Cocos 兼容 | PASS |
| Web 构建 | PASS |
| Web 关键页面截图 | PASS，30 张，console error 0，异常 0 |
| 订单/图鉴器物 | PASS，灯钩等五件器物正确显示 |
| 炉具铺 | PASS，四件炉具正确显示且可区分 |
| 战斗炼器核心 | PASS，圆形 B07 核心正常显示 |
| Release 构建 | PASS |
| Release 语法、AppID、自动化裁剪 | PASS |
| Release 主包 | 2,053,334 字节，低于 4 MiB |
| Release 总包 | 7,654,826 字节，低于 20 MiB |
| 工作区 validator | PASS |
| 真机预览 | <https://t.zijieimg.com/i4NxPbBd/> |

候选版本：`v0.1.0-rc.20-b07-wares-tools`。

## 证据入口

- [B07 处理清单](<../../assets-source/furnace-fire/assets/asset-batch-20261209/processed/b07/manifest.json>)
- [B07 处理总览与 32px 实尺寸](<../../assets-source/furnace-fire/assets/asset-batch-20261209/processed/b07/contact-sheet.png>)
- [Cocos B07 资源目录](<../../game/assets/v05/formal/b07-wares-tools/>)
- [B07 自动测试](<../../tests/b07-wares-tools.test.mjs>)
- [Web 运行证据](<../validation/evidence/2026-12-10-b07-wares-tools/web/evidence.json>)
- [Web 截图接触表](<../validation/evidence/2026-12-10-b07-wares-tools/web/contact-sheet.png>)
- [rc.20 构建清单](<../../builds/v0.1.0-rc.20-b07-wares-tools/manifest.json>)

## 已知限制

1. 真机小尺寸清晰度、触摸热区与安全区仍需复测，Web 截图不能替代。
2. B07 样张存在额外对象，正式素材只使用审计清单要求的 10 项。
3. 其余素材组仍需逐组适配。
4. 候选尚未提交或推送 Git，也未合并 main。
