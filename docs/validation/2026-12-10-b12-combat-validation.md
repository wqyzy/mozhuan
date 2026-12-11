---
title: B12 战斗核心元素正式适配验证
status: active
owner: AI
created: 2026-12-10
updated: 2026-12-10
source: B12 批量样张、逐页素材审计、B07/B10 适配流程与当前 Cocos 战斗渲染
tags: [validation, assets, combat, bricks, boss, b12, cocos]
---

# B12 战斗核心元素正式适配验证

## 验收标准

1. 从 B12 批量样张准确切出 10 个对象，不混入相邻格子背景。
2. 输出透明 PNG，统一像素硬边、色板与 Cocos nearest 过滤；每个对象提供 32/64/128px 版本。
3. 余火球、老火钳挡板、料砖、夹灰器坯、火眼器坯、回弹砖、护盾砖、炼器核心、小铜钟 Boss、Boss 护盾保持正确映射。
4. 战斗砖块使用 B12 素材，缺失时回退到现有代码绘制；规则砖使用火眼器坯映射。
5. 默认余火球与老火钳挡板接入战斗，特殊皮肤和装备着色保持可用。
6. 炼器核心优先使用 B12 素材，B07 核心作为回退。
7. Boss  Bell、Boss 核心与 Boss 护盾使用 B12 素材，阶段切换正常。
8. 通过自动回归、TypeScript、架构、Cocos 兼容、Web/Release 构建、战斗/Boss 截图、包体与工作区检查。
9. 生成新的真机体验二维码，不使用旧二维码代替。

## 适配范围

- 普通战斗：余火球、挡板、五类砖块、炼器核心。
- Boss 战：小铜钟 Boss、Boss 护盾、Boss 核心。

## 已完成验证

| 检查 | 结果 |
|---|---|
| B12 对象切片 | PASS，10/10 |
| 透明 PNG 与 Cocos .meta 配对 | PASS，30/30 |
| 色板与过滤 | PASS，RGBA、≤96 色、nearest |
| Node 自动回归 | PASS，139/139 |
| TypeScript strict | PASS |
| 架构与 Cocos 兼容 | PASS |
| Web 构建 | PASS |
| Web 战斗/Boss 截图 | PASS，30 张，console error 0，异常 0 |
| 砖块显示 | PASS，按碰撞格高度缩放，无跨格重叠 |
| 默认挡板 | PASS，B12 老火钳横向显示，状态环绕保留 |
| 余火球 | PASS，B12 火焰球显示，白热与装备着色保留 |
| 炼器核心 | PASS，B12 核心优先，B07 核心回退保留 |
| Boss 钟体 | PASS，B12 小铜钟 Boss 显示 |
| Boss 护盾 | PASS，阶段一护盾显示，阶段二核心显示 |
| Release 构建 | PASS |
| Release 语法、AppID、自动化裁剪 | PASS |
| Release 主包 | 2,056,711 字节，低于 4 MiB |
| Release 总包 | 8,069,467 字节，低于 20 MiB |
| 工作区 validator | PASS |
| 真机预览 | <https://t.zijieimg.com/i4NntPhc/> |

候选版本：`v0.1.0-rc.24-b12-combat`。

## 修复记录

- 首轮截图发现砖块精灵跨格重叠，已改为按碰撞格高度等比缩放。
- 首轮截图发现 Boss 精灵被战斗背景遮盖，已将 Boss 精灵移到战斗图形层并保持阶段切换。

## 证据入口

- [B12 处理清单](<../../assets-source/furnace-fire/assets/asset-batch-20261209/processed/b12/manifest.json>)
- [B12 处理总览与 32px 实尺寸](<../../assets-source/furnace-fire/assets/asset-batch-20261209/processed/b12/contact-sheet.png>)
- [Cocos B12 资源目录](<../../game/assets/v05/formal/b12-combat/>)
- [B12 自动测试](<../../tests/b12-combat.test.mjs>)
- [Web 运行证据](<../validation/evidence/2026-12-10-b12-combat/web/evidence.json>)
- [Web 截图接触表](<../validation/evidence/2026-12-10-b12-combat/web/contact-sheet.png>)
- [rc.24 构建清单](<../../builds/v0.1.0-rc.24-b12-combat/manifest.json>)

## 已知限制

1. 真机小尺寸清晰度、触摸热区与安全区仍需复测，Web 截图不能替代。
2. B12 使用单个通用余火球，球种与挡板细分仍由 B17/B18 专项处理。
3. 其余素材组仍需逐组适配。
4. 候选尚未提交或推送 Git，也未合并 main。
