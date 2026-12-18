---
title: B09 场景器物 B 正式适配验证
status: active
owner: AI
created: 2026-12-10
updated: 2026-12-10
source: B09 批量样张、逐页素材审计、B08 适配流程与当前 Cocos 界面
tags: [validation, assets, scene-wares, b09, cocos]
---

# B09 场景器物 B 正式适配验证

## 验收标准

1. 从 B09 批量样张准确切出 10 个对象，不混入相邻格子背景。
2. 输出透明 PNG，统一像素硬边、色板与 Cocos nearest 过滤；每个对象提供 32/64/128px 版本。
3. 线剪、花剪、手镜、发簪环、双喜镜、茶壶钩、钢索环、锚链、锚钩、器物通用器坯保持正确资源映射。
4. 绣坊、渡口订单与订单说明中的器物显示正确，小尺寸轮廓可读。
5. 器物通用器坯接入未知器物回退，不再直接落到代码绘制。
6. 资源与 .meta 配对；旧资源 ID 保持稳定，保留 P0 回退。
7. 通过自动回归、TypeScript、架构、Cocos 兼容、Web/Release 构建、关键页面截图、包体与工作区检查。
8. 生成新的真机体验二维码，不使用旧二维码代替。

## 适配范围

- 绣坊：线剪、花剪、手镜、发簪环、双喜镜。
- 渡口：茶壶钩、钢索环、锚链、锚钩。
- 通用：器物器坯回退。

## 已完成验证

| 检查 | 结果 |
|---|---|
| B09 对象切片 | PASS，10/10 |
| 透明 PNG 与 Cocos .meta 配对 | PASS，30/30 |
| 色板与过滤 | PASS，RGBA、≤96 色、nearest |
| Node 自动回归 | PASS，135/135 |
| TypeScript strict | PASS |
| 架构与 Cocos 兼容 | PASS |
| Web 构建 | PASS |
| Web 关键页面截图 | PASS，34 张，console error 0，异常 0 |
| 绣坊器物 | PASS，线剪、花剪、手镜、簪环、合欢镜正确显示 |
| 渡口器物 | PASS，壶钩、缆环、锚链、锚钩正确显示 |
| 订单说明大图 | PASS，线剪、壶钩显示正确 |
| 通用器坯回退 | PASS，已接入未知器物回退链 |
| Release 构建 | PASS |
| Release 语法、AppID、自动化裁剪 | PASS |
| Release 主包 | 2,053,717 字节，低于 4 MiB |
| Release 总包 | 7,816,706 字节，低于 20 MiB |
| 工作区 validator | PASS |
| 真机预览 | <https://t.zijieimg.com/i4Nqp5Qq/> |

候选版本：`v0.1.0-rc.22-b09-scene-wares`。

## 证据入口

- [B09 处理清单](<../../assets-source/furnace-fire/assets/asset-batch-20261209/processed/b09/manifest.json>)
- [B09 处理总览与 32px 实尺寸](<../../assets-source/furnace-fire/assets/asset-batch-20261209/processed/b09/contact-sheet.png>)
- [Cocos B09 资源目录](<../../game/assets/v05/formal/b09-scene-wares/>)
- [B09 自动测试](<../../tests/b09-scene-wares.test.mjs>)
- [Web 运行证据](<../validation/evidence/2026-12-10-b09-scene-wares/web/evidence.json>)
- [B09 绣坊/渡口补拍证据](<../validation/evidence/2026-12-10-b09-scene-wares/web/b09-scene-wares-evidence.json>)
- [Web 截图接触表](<../validation/evidence/2026-12-10-b09-scene-wares/web/contact-sheet.png>)
- [rc.22 构建清单](<../../builds/v0.1.0-rc.22-b09-scene-wares/manifest.json>)

## 已知限制

1. 真机小尺寸清晰度、触摸热区与安全区仍需复测，Web 截图不能替代。
2. 茶吊仍使用原场景器物资源，B09 的钩形素材映射到壶钩，未误替换茶吊。
3. B09 目录中 3 个映射修正前生成、未被清单引用的 `tea-lift` 文件及对应 `.meta` 已于 2026-12-11 按用户确认删除；当前茶吊仍使用原场景器物资源。
4. 其余素材组仍需逐组适配。
5. 候选尚未提交或推送 Git，也未合并 main。
