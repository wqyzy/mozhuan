---
title: v0.1.0-rc.4 P0 素材接入独立复核
status: accepted
owner: mvp-final-review
created: 2026-12-02
updated: 2026-12-02
source: rc.4 隔离导出、82项测试、资产哈希、JS语法、Release/ZIP对账与截图
tags: [review, final, rc.4, assets]
---

# v0.1.0-rc.4 P0 素材接入独立复核

## 复核结果

- Node 测试：82/82 通过。
- P0 源清单：81/81 SHA-256 通过。
- 实际引擎文件：85 个 = 清单 81 + 明亮背景 2 + TTF 副本 2。
- 运行时资源路径：61 项；Console 报告 failures=0。
- Release：3,864,326 字节，低于 4MiB。
- JavaScript：12/12 语法通过。
- 静态自动化标记：全部为 0。
- AppID：tt92ade4100cde33e202。
- ZIP：198 个条目与构建目录逐文件 SHA-256 一致。
- QuickStart、战斗、结算截图均为真实素材画面。
- 全章节测试通过。

## 口径修正

- 清单 81 不包含 4 个派生引擎文件，实际引擎文件应写 85。
- Console 的 failures=0 不能替代逐资源成功记录；文档统一写“61 项资源路径，failures=0”。

## 剩余项

- R03/P0：真机、30 分钟稳定性、20 次前后台切换、离线、音频中断、触控、安全区、性能与崩溃记录。
- R11 可关闭为“素材已接入，真机表现待验”。
- 无剩余代码 P1。

## 总判断

修改后可发布。完成 R03 后放行外部测试。
