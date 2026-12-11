# 《炉火不熄》文本资产

本目录放开发可直接读取的中文文本数据，不属于 Cocos 编辑器资产，因此不需要 `.meta` 文件。

- `text-assets.zh-CN.json`：台词、订单、顾客、器物、炉具、落物、改炉卡、羁绊、建筑与系统文案。
- `event-text-map.zh-CN.json`：游戏事件到文案编号的对应关系。
- 内容版本：`furnace-fire.text.2026-12-01.1`。
- 当前基线：`furnace-fire v0.1` + `game-design v0.4`。

## 使用原则

1. 代码只引用文案编号，不直接拼中文句子。
2. 改文案不改编号；删除只标记废弃，不复用旧编号。
3. P0 只使用 `tier: P0` 的条目；P1/P2 是后续扩展素材。
4. 文本里的 `{n}`、`{ware}`、`{grade}`、`{price}` 等是运行时占位符。
5. 本目录数据与 [文本资产卷二](../../docs/design/2026-12-01-furnace-fire-text-assets-vol2.md) 对应。

## 自动检查

在项目根目录运行：

```powershell
& 'scripts/validate-text-assets.ps1'
```

检查编号唯一、必填字段、P0 数量、价格、字数、占位符、禁用词与事件引用。
