---
title: UI 问题卡第 1–19 项修复验证
status: active
owner: AI
created: 2026-12-13
updated: 2026-12-13
source: 页面问题卡、代码与素材核对、自动测试、Web/Release 构建、抖音 IDE 编译
tags: [ui, validation, ninepatch, furnace-fire]
---

# UI 问题卡第 1–19 项修复验证

## 结论

第 1–19 项已完成首轮代码与素材修复，全部标记为“待真机复验”。本轮不把“代码已改”或“模拟器通过”写成“真机已验收”。

## 九宫格系统

- 新增 22 套 v3 九宫格 PNG、sidecar JSON 与 Cocos meta。
- 运行时通过 JsonAsset 读取真实内缩值；非法或缺失元数据退回代码组件。
- 角区、钉帽、撕口、厚度和投影在三种目标尺寸下通过像素不变形检查。
- 目标页不再使用 B02 斜角面板或 C03 四格背包作为整页底板。

## 页面修复

- P02：资源条补名称、场景图完整适配、柜台底板覆盖背景人物、翻页热区扩大到 96×96 设计像素。
- P05：一屏五张委托票、三个宝箱挂牌、价格与状态可读、器物改 48 像素制作两倍显示。
- P07：委托、器物、交货规则分区；品级改纹章；唯一主按钮；崔婶头像重生成。
- P08：炉具得失说明、空状态、唯一“开炉”主按钮；移除“换张订单”。
- P10：核心血量完整、明亮战斗背景、16×11 新砖块、可识别挡板、掉落物边界、常驻操作提示。
- P17：25 格图文图鉴、详情面板、套装页签、返回路由与安全区修复。
- 结算：按钮文案改为“继续接单 / 返回场景订单”，与实际去向一致。

## 自动验证

- Node 测试：219/219 通过。
- TypeScript 严格检查：通过。
- UI 规格：通过。
- 架构与 Cocos 兼容：通过。
- 九宫格检查：22/22 通过。
- 字体覆盖：四份子集共 894 个源码字符，零缺字。
- 白板素材检查：11/11 通过。
- Web 实际运行截图：31 个动作，console error 0，exception 0。
- Release：主包 2,089,035 字节，总包 15,970,409 字节；AppID 正确；自动化 API 已裁剪。
- 抖音 IDE：编译触发成功，截图已保存；日志 320 条，error 0，最终 `P0 assets ready; failures=0`。

## 证据

- 基线：`docs/validation/evidence/2026-12-13-ui-issue-repair/baseline.md`
- 九宫格：`ninepatch-check.json`
- 字体：`font-coverage.json`
- 白板：`whiteboard-before.png`、`whiteboard-after.png`、`whiteboard-check.json`
- 页面：`pages-web-final/`
- IDE：`ide/compiled.png`、`ide/console.json`
- 新真机二维码：`ide/preview-qrcode.png`
- 预览链接：<https://t.zijieimg.com/i4Fp7LLm/>

## 未完成项

- 新二维码的真机视觉、触摸热区、安全区、帧率与音效仍需用户确认。
- 工作区 validator 仍被根目录空文件 `({w` 阻塞；未擅自删除。（2026-12-13 更新：用户确认后已删除该文件，工作区校验复跑通过，见 [项目当前状态](../project/STATUS.md)。）
- 第 18 条的全体素材像素网格尚未逐张测量，本轮只完成目标页与战斗砖块的整数尺寸治理。
