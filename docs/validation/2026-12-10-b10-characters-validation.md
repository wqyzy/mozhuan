---
title: B10 角色与顾客正式适配验证
status: active
owner: AI
created: 2026-12-10
updated: 2026-12-10
source: B10 批量样张、逐页素材审计、B09 适配流程与当前 Cocos 界面
tags: [validation, assets, characters, customers, b10, cocos]
---

# B10 角色与顾客正式适配验证

## 验收标准

1. 从 B10 批量样张准确切出 10 个角色，不混入相邻格子背景。
2. 输出透明 PNG，统一像素硬边、色板与 Cocos nearest 过滤；每个角色提供 32/64/128px 版本。
3. 崔掌柜、铁匠学徒、守寺人、阿露、童伯、织坊师傅、老侃、丁九、苏儿、柳仙子保持正确资源映射。
4. 灯市街、古寺、农庄、绣坊、渡口的场景顾客显示正确，头身比与身份剪影一致。
5. 扩展顾客完成资源登记，保留旧顾客 ID 与 P0 回退。
6. 资源与 .meta 配对；缺失时回退到现有顾客素材，不出现空精灵。
7. 通过自动回归、TypeScript、架构、Cocos 兼容、Web/Release 构建、关键页面截图、包体与工作区检查。
8. 生成新的真机体验二维码，不使用旧二维码代替。

## 适配范围

- 崔掌柜、铁匠学徒、守寺人、阿露、童伯、织坊师傅。
- 扩展顾客：老侃、丁九、苏儿、柳仙子。

## 已完成验证

| 检查 | 结果 |
|---|---|
| B10 角色切片 | PASS，10/10 |
| 透明 PNG 与 Cocos .meta 配对 | PASS，30/30 |
| 色板与过滤 | PASS，RGBA、≤96 色、nearest |
| Node 自动回归 | PASS，137/137 |
| TypeScript strict | PASS |
| 架构与 Cocos 兼容 | PASS |
| Web 构建 | PASS |
| Web 关键页面截图 | PASS，36 张，console error 0，异常 0 |
| 灯市街崔掌柜 | PASS，角色身份与表情清楚 |
| 古寺守寺人 | PASS，角色身份清楚 |
| 农庄铁匠学徒 | PASS，角色身份清楚 |
| 绣坊阿露 | PASS，角色服饰与身份清楚 |
| 渡口童伯 | PASS，角色年龄感清楚 |
| 扩展顾客资源 | PASS，老侃、丁九、苏儿、柳仙子已登记 |
| Release 构建 | PASS |
| Release 语法、AppID、自动化裁剪 | PASS |
| Release 主包 | 2,054,196 字节，低于 4 MiB |
| Release 总包 | 7,959,982 字节，低于 20 MiB |
| 工作区 validator | PASS |
| 真机预览 | <https://t.zijieimg.com/i4NbdyK2/> |

候选版本：`v0.1.0-rc.23-b10-characters`。

## 证据入口

- [B10 处理清单](<../../assets-source/furnace-fire/assets/asset-batch-20261209/processed/b10/manifest.json>)
- [B10 处理总览与 32px 实尺寸](<../../assets-source/furnace-fire/assets/asset-batch-20261209/processed/b10/contact-sheet.png>)
- [Cocos B10 资源目录](<../../game/assets/v05/formal/b10-characters/>)
- [B10 自动测试](<../../tests/b10-characters.test.mjs>)
- [Web 运行证据](<../validation/evidence/2026-12-10-b10-characters/web/evidence.json>)
- [B10 角色补拍证据](<../validation/evidence/2026-12-10-b10-characters/web/b10-characters-evidence.json>)
- [Web 截图接触表](<../validation/evidence/2026-12-10-b10-characters/web/contact-sheet.png>)
- [rc.23 构建清单](<../../builds/v0.1.0-rc.23-b10-characters/manifest.json>)

## 已知限制

1. 真机小尺寸清晰度、触摸热区与安全区仍需复测，Web 截图不能替代。
2. 扩展顾客已完成资源登记，但尚未全部进入当前剧情页面。
3. 其余素材组仍需逐组适配。
4. 候选尚未提交或推送 Git，也未合并 main。
