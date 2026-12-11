---
title: B08 场景器物 A 正式适配验证
status: active
owner: AI
created: 2026-12-10
updated: 2026-12-10
source: B08 批量样张、逐页素材审计、B07 适配流程与当前 Cocos 界面
tags: [validation, assets, scene-wares, b08, cocos]
---

# B08 场景器物 A 正式适配验证

## 验收标准

1. 从 B08 批量样张准确切出 10 个对象，不混入相邻格子背景。
2. 输出透明 PNG，统一像素硬边、色板与 Cocos nearest 过滤；每个对象提供 32/64/128px 版本。
3. 提灯环、走马灯架、钟舌、磬槌、香炉、佛前灯台、锄头、镰刀、耙子、水关钩保持正确资源映射。
4. 场景订单、订单说明与图鉴中的器物显示正确，小尺寸轮廓可读。
5. 资源与 .meta 配对；旧资源 ID 保持稳定，保留 P0 回退。
6. 通过自动回归、TypeScript、架构、Cocos 兼容、Web/Release 构建、关键页面截图、包体与工作区检查。
7. 生成新的真机体验二维码，不使用旧二维码代替。

## 适配范围

- 灯市街：提灯环、走马灯架。
- 古寺：钟舌、磬槌、香炉、佛前灯台。
- 田园：锄头、镰刀、耙子。
- 渡口：水关钩。

## 已完成验证

| 检查 | 结果 |
|---|---|
| B08 对象切片 | PASS，10/10 |
| 透明 PNG 与 Cocos .meta 配对 | PASS，30/30 |
| 色板与过滤 | PASS，RGBA、≤96 色、nearest |
| Node 自动回归 | PASS，133/133 |
| TypeScript strict | PASS |
| 架构与 Cocos 兼容 | PASS |
| Web 构建 | PASS |
| Web 关键页面截图 | PASS，32 张，console error 0，异常 0 |
| 灯市街器物 | PASS，提灯环、走马灯架正确显示 |
| 古寺器物 | PASS，钟舌、磬槌、香炉、佛前灯台正确显示 |
| 农庄器物 | PASS，锄头、镰刀、耙齿、水关钩正确显示 |
| 订单说明大图 | PASS，锄头等器物显示正确 |
| Release 构建 | PASS |
| Release 语法、AppID、自动化裁剪 | PASS |
| Release 主包 | 2,053,455 字节，低于 4 MiB |
| Release 总包 | 7,727,689 字节，低于 20 MiB |
| 工作区 validator | PASS |
| 真机预览 | <https://t.zijieimg.com/i4NCprQ6/> |

候选版本：`v0.1.0-rc.21-b08-scene-wares`。

## 证据入口

- [B08 处理清单](<../../assets-source/furnace-fire/assets/asset-batch-20261209/processed/b08/manifest.json>)
- [B08 处理总览与 32px 实尺寸](<../../assets-source/furnace-fire/assets/asset-batch-20261209/processed/b08/contact-sheet.png>)
- [Cocos B08 资源目录](<../../game/assets/v05/formal/b08-scene-wares/>)
- [B08 自动测试](<../../tests/b08-scene-wares.test.mjs>)
- [Web 运行证据](<../validation/evidence/2026-12-10-b08-scene-wares/web/evidence.json>)
- [B08 田园补拍证据](<../validation/evidence/2026-12-10-b08-scene-wares/web/b08-farmstead-evidence.json>)
- [Web 截图接触表](<../validation/evidence/2026-12-10-b08-scene-wares/web/contact-sheet.png>)
- [rc.21 构建清单](<../../builds/v0.1.0-rc.21-b08-scene-wares/manifest.json>)

## 已知限制

1. 真机小尺寸清晰度、触摸热区与安全区仍需复测，Web 截图不能替代。
2. 钟舌、走马灯架等用户指出的缺口已由 B08 正式覆盖，仍列入最终整体补材复核。
3. 其余素材组仍需逐组适配。
4. 候选尚未提交或推送 Git，也未合并 main。
