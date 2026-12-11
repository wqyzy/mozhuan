---
title: 《炉火不熄》文本资产卷二验证记录
status: active
owner: AI
created: 2026-12-01
updated: 2026-12-01
source: scripts/validate-text-assets.ps1 实际运行结果与 Git 工作区检查
tags: [validation, text-assets, furnace-fire, json, content]
---

# 《炉火不熄》文本资产卷二验证记录

## 验证对象

- 内容包：`game/content/text-assets/text-assets.zh-CN.json`
- 事件映射：`game/content/text-assets/event-text-map.zh-CN.json`
- 校验脚本：`scripts/validate-text-assets.ps1`
- 内容版本：`furnace-fire.text.2026-12-01.1`
- 对应文档：[文本资产卷二](../design/2026-12-01-furnace-fire-text-assets-vol2.md)

## 执行命令

```powershell
& 'scripts/validate-text-assets.ps1'
```

## 结果

```json
{
  "ok": true,
  "contentVersion": "furnace-fire.text.2026-12-01.1",
  "totalEntries": 266,
  "p0": {
    "orders": 5,
    "wares": 5,
    "tools": 4,
    "drops": 4,
    "cards": 3,
    "bonds": 1,
    "insideLines": 12
  },
  "allOrders": 33,
  "allWares": 33,
  "errors": [],
  "warnings": []
}
```

## 检查项

- [x] 所有资产编号唯一。
- [x] 必填字段完整。
- [x] P0 数量与 v0.4 一致：5 订单、5 器物、4 炉具、4 落物、3 卡、1 羁绊。
- [x] P0 订单与炉具价格符合 v0.4。
- [x] 每张 P0 订单都有四档顾客评价。
- [x] 局内文案 12 条，且无说话人。
- [x] 文案长度、占位符、禁用词检查通过。
- [x] 订单、顾客、器物、图鉴、羁绊引用均可解析。
- [x] 事件映射引用的文案编号均存在。
- [x] JSON 可被 PowerShell 正常解析。

## 本轮修正的问题

1. 崔婶“灯罩托”的评价编号与“灯钩”重复，已拆成独立编号。
2. 两处结果提示写了阿拉伯数字，改为“火纹添一道 / 浅纹添一道”。
3. 六句 P1 接单台词超过 14 字，已压缩。
4. 风箱与淬水勺的描述超长，已压缩。
5. 事件映射的来源字段写法与校验器不一致，已统一。
6. 母珠座订单缺少祝婆婆的顾客档案，已补。
7. 校验脚本在 Windows PowerShell 5.1 下的中文编码与 JSON 参数兼容问题，已修正。

## 已知限制

- 本验证证明“文本数据自身一致”，不等于试玩证明玩家能理解。
- 第四张「请帮手」的具体效果仍待规则确认；文本已完成，JSON 标为候选。
- 自动检查目前只覆盖 `zh-CN`；多语言占位已预留，但未做翻译。
- 项目级 `validate-workspace.ps1` 仍报告一个非本任务目录：`.agents`（会话期间由工具环境创建，内含工作树副本）。按项目规则未擅自删除或迁移，留待用户确认；本轮新增的文档链接已全部通过。
