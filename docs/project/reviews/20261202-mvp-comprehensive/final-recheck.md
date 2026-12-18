---
title: v0.1.0-rc.3 最终复核
status: accepted
owner: mvp-final-review
created: 2026-12-02
updated: 2026-12-02
source: rc.3 隔离导出、82项测试、JS语法、静态标记、ZIP哈希与QuickStart截图
tags: [review, final, recheck, rc.3]
---

# v0.1.0-rc.3 最终复核

## 复核结果

- 主包 node --check：通过。
- vm.Script 解析：通过。
- 11/11 JavaScript 文件语法：通过。
- 静态自动化标记：__furnaceFireAutomation__、__FURNACE_FIRE_AUTOMATION__、exposeAutomation、removeAutomation 均为 0。
- Node 测试：82/82 通过。
- ZIP：22 条目与构建目录逐文件 SHA-256 一致。
- Release QuickStart：真实显示“炉火不熄·开张 / 今日打：灯钩 / 接下这单”，不再是启动 Logo。
- R06 文案：已同步分光锤 -50%/-50%、错金錾普通砖 1 击不掉落。
- R08 文案：Choice 与 codex description 均已同步。
- R14：按钮最小高度 96 设计单位。

## 剩余项

- R03/P0：真机、30 分钟稳定性、20 次前后台切换、离线、音频中断、触控、安全区、性能与崩溃记录仍未完成。
- R11/P1：正式美术、音频、字体仍为 placeholder；若坚持成熟外部测试口径必须处理，否则只能定位为灰盒内测。

## 总判断

修改后可发布。当前不可直接对外发布测试；完成 R03 并处理 R11 口径后放行。
