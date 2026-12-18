---
title: UI 问题卡第 4 轮阶段总结
status: active
owner: AI
created: 2026-12-13
updated: 2026-12-14
source: 用户逐页确认；问题卡第 2 轮；第 4 轮截图与测试证据
tags: [ui, validation, stage-summary, furnace-fire]
---

# UI 问题卡第 4 轮阶段总结

## 本轮完成

| 页面 | 状态 | 主要修复 | 证据 |
|---|---|---|---|
| P01 开场剧情 | 用户已确认 | 三幕文字可读、第三幕背景与唯一按钮、第一幕灰化、按钮同规格、文字框同宽；第 34 条遮挡与金色火焰标题已收口 | [P01 对照](../validation/evidence/2026-12-13-ui-page-round-04/pages/p01-compare-1.png) · [第 34 条当前复核](../validation/evidence/2026-12-14-ui-page-p01-recheck/README.md) |
| P02 场景大厅 | 用户已确认 | 场景图铺满红框、夜景素材、图标原色、文字压缩、箭头方向、底部四格 32 号字与统一间距 | [P02 底部按钮对照](../validation/evidence/2026-12-14-ui-page-p02-dock-buttons/pages/p02-dock-compare.png) |
| P03 铺子 | 用户已确认 | 木匾标题、资源字、炉具排序与效果、设置单行、图标原色对齐、移除座右铭 | [P03 对照](../validation/evidence/2026-12-13-ui-page-round-04/pages/p03-compare.png) |
| P05 场景订单 | 用户已确认 | 进度行、价格避让票面缺口、宝箱挂牌、图标去底重裁、字号与白话打法、当前票描边、三入口居中 | [P05 对照](../validation/evidence/2026-12-13-ui-page-round-04/pages/p05-compare.png) |
| P06 宝箱与装备 | 用户已确认 | 碎片可读、概率两行完整、开关降级小开关、按槽位分列加标题牌、品级名说明、左上圆返回钮、按钮去投影收进内框线 | [P06 对照](../validation/evidence/2026-12-13-ui-page-round-04/pages/p06-compare.png) |
| P07 订单说明 | 用户已确认 | 正文统一 24 号、返回钮 48×48、推荐打法白话、Boss 先破护盾规则 | [P07 对照](../validation/evidence/2026-12-13-ui-page-round-04/pages/p07-compare.png) |
| P08 选炉具 | 用户已确认 | 正文统一 24 号、头像栏加高、返回钮 48×48、不带炉具降为次按钮、分光锤说明精简 | [P08 对照](../validation/evidence/2026-12-13-ui-page-round-04/pages/p08-compare-full.png) |
| P17 器物图鉴 | 用户已确认 | 正文统一 24 号、统计与页签分开、未发现状态一致、套装票右移加留白、图鉴格内容避开边框 | [P17 对照](../validation/evidence/2026-12-13-ui-page-round-04/pages/p17-compare-seen.png) |

## 问题卡勾选

- 已完整解决：第 4、6、8、14、15②④、20、21、22、23、24、25、26、27、28、29、32、33、34 条。
- 第 14 条已于 2026-12-14 全部解决（P02 底部四格按钮经用户确认）。
- 已决定不改：第 30 条（2026-12-13 用户确认暂不换背景图，底部深色带属背景石砌柜台）。
- 待用户决定：第 10、18、31 条。
- 第 34 条已于 2026-12-14 经用户确认收口，详见下方 P01 进展。

## 验证

- 自动测试：阶段收尾时 222/222；P05 修完后 224/224；P06 修完后 233/233；P07 修完后 239/239；P08 修完后 246/246；P17 修完后 252/252；P02 修完后 253/253 通过。
- UI 规格检查：通过，未发现表外颜色。
- Web 构建：成功。
- P01/P02/P03/P05/P06/P07/P08/P17 最终截图运行：console error 0，exception 0。
- 战斗界面：按用户要求未修改。
- P01 第 34 条当前复核：图像量化三项通过；P01 相关测试 29/29，UI 规格、架构、Cocos 兼容、类型检查与最终工作区校验通过。全量测试 241/244（3 个旧素材测试缺 `_temp` 历史清单），与 P01 无关。

## 下一步

- 第 14 条已全部解决；剩余第 10、18、31 条待用户决定，战斗页待补截图。
- 每页仍按“修复 → 截图对照 → 用户确认 → 下一页”执行。

## P01 第 34 条进展（2026-12-14 用户已确认）

- 第一幕遮挡层已消失；标题为金色、带深色描边与四层火焰，在深色屋顶和白烟上均可读。
- 第二、三幕过渡层盖满可见画面，顶部/中部/底部对比度差分别为 0.0009、0.0005，无横向分界。
- P02 首页、P03 铺子回归正常；截图运行 console error 0、exception 0。
- 对照图：[整页](../validation/evidence/2026-12-14-ui-page-p01-recheck/p01-current-compare.png)、[标题放大](../validation/evidence/2026-12-14-ui-page-p01-recheck/p01-current-title-compare.png)、[三幕接触表](../validation/evidence/2026-12-14-ui-page-p01-recheck/p01-current-three-slides.png)；逐条结论见 [P01 当前版本复核](../validation/evidence/2026-12-14-ui-page-p01-recheck/README.md)。
- 状态：**用户已确认**（2026-12-14「确认无误」）。问题卡第 34 条已勾选。

## P02 进展（2026-12-14 用户已确认）

- 第 14 条（仅 P02）已改并确认：底部四格导航文字由 24 号提升到 32 号；图标与文字间距 4、左右内边距 8；按钮保持 150×104 设计像素，即可点高度 52dp。
- 对照图：[修复前 / 修复后局部对照](../validation/evidence/2026-12-14-ui-page-p02-dock-buttons/pages/p02-dock-compare.png)；逐条结论见 [P02 复核](../validation/evidence/2026-12-14-ui-page-p02-dock-buttons/p02-review.md)。
- 验证：253/253 测试、UI 规格、架构、Cocos 兼容、Web 构建与工作区校验通过；截图 console error 0、exception 0；炉具铺、图鉴、纪录、设置四项点击冒烟通过。
- 状态：**用户已确认**（2026-12-14「确认通过」）。第 14 条至此全部解决。

## P08 进展（2026-12-14 用户已确认）

- 第 14（仅 P08）、15④（仅 P08）、32 条已改并确认：推荐打法、炉具得/失与空状态说明统一 24 号；头像栏加高到 56 逻辑像素；返回钮 48×48；不带炉具降为次按钮；分光锤说明精简。
- 对照图：[0 件炉具](../validation/evidence/2026-12-13-ui-page-round-04/pages/p08-compare-empty.png)、[1 件炉具](../validation/evidence/2026-12-13-ui-page-round-04/pages/p08-compare-one.png)、[4 件炉具](../validation/evidence/2026-12-13-ui-page-round-04/pages/p08-compare-full.png)；逐条结论见 [P08 复核](../validation/evidence/2026-12-13-ui-page-round-04/p08-review.md)。
- 验证：246/246 测试、UI 规格、架构、Cocos 兼容、Web 构建与工作区校验通过；三状态截图 console error 0、exception 0；交互冒烟（选炉具→不带炉具→返回→重新进单→开炉）通过。
- 状态：**用户已确认**（2026-12-14「确认无误，更新问题卡」）。下一步 P17 图鉴。

## P17 进展（2026-12-14 用户已确认）

- 第 14（仅 P17）、20④（仅 P17）、25 条已改并确认：正文统一 24 号；统计与页签分开；未发现格去问号；未发现详情不再显示灯钩名；已发现灯钩名称、图片和状态一致；详情面板完整容纳内容。
- 用户间距返工：套装票文字右移并增加上下留白；图鉴格器物图缩至 40×40、名称上移。经验已写入 `AGENTS.md` 12.1。
- 对照图：[器物页](../validation/evidence/2026-12-13-ui-page-round-04/pages/p17-compare-wares.png)、[套装页](../validation/evidence/2026-12-13-ui-page-round-04/pages/p17-compare-sets.png)、[已发现灯钩](../validation/evidence/2026-12-13-ui-page-round-04/pages/p17-compare-seen.png)；逐条结论见 [P17 复核](../validation/evidence/2026-12-13-ui-page-round-04/p17-review.md)。
- 验证：252/252 测试、UI 规格、架构、Cocos 兼容、P17 字体覆盖、Web 构建与工作区校验通过；截图 console error 0、exception 0；页签、选格与返回交互冒烟通过。
- 状态：**用户已确认**（2026-12-14「确认无误」）。P02 随后已确认，见上方。

## P07 进展（2026-12-14 用户已确认）

- 第 14（仅 P07）、15④（仅 P07）已改并确认：委托语、基价、目标、打法、交货规则统一 24 号；返回钮 48×48；打法增加「推荐打法：」白话前缀；Boss 单规则改为先破 12 块护盾再击破核心。
- 对照图：[普通单](../validation/evidence/2026-12-13-ui-page-round-04/pages/p07-compare.png)、[Boss 单](../validation/evidence/2026-12-13-ui-page-round-04/pages/p07-compare-boss.png)；逐条结论见 [P07 复核](../validation/evidence/2026-12-13-ui-page-round-04/p07-review.md)。
- 验证：239/239 测试、UI 规格、架构、Cocos 兼容、Web 构建与工作区校验通过；截图 console error 0、exception 0；交互冒烟（返回→重新进单→应下这单）通过。
- 状态：**用户已确认**（2026-12-14「确认无误，更新问题卡」）。下一步 P08 选炉具。

## P06 进展（2026-12-13 23:54 用户已确认）

- 第 14（仅 P06）、20③（仅 P06）、22、26 条已改并确认；两轮返工：按钮框去投影摆正、卡内元素收进细内框线。
- 对照图：[新档](../validation/evidence/2026-12-13-ui-page-round-04/pages/p06-compare.png)、[已装备+碎片不足态](../validation/evidence/2026-12-13-ui-page-round-04/pages/p06-compare-equipped.png)；逐条结论见 [P06 复核](../validation/evidence/2026-12-13-ui-page-round-04/p06-review.md)。
- 验证：233/233 测试、UI 规格、架构、Cocos 兼容、Web 构建通过；截图 console error 0、exception 0；交互冒烟（兑换→装备→开关→返回）通过。
- 状态：**用户已确认**（2026-12-13 23:54「这版可以」）。

## P05 进展（2026-12-13 22:39 用户已确认）

- 第 6①②、8①、14（仅 P05）、15②④、20⑤（仅 P05）、24、33 条已改并确认；三个宝箱入口按用户要求整体居中；第 30 条核对为背景图里的石砌柜台，用户确认暂不换背景图。
- 对照图：[修复前 / 修复后 / 混合票态](../validation/evidence/2026-12-13-ui-page-round-04/pages/p05-compare.png)；逐条结论见 [P05 复核](../validation/evidence/2026-12-13-ui-page-round-04/p05-review.md)。
- 验证：224/224 测试、UI 规格、Web 构建通过；截图运行 console error 0、exception 0；点击首张委托票可进入「订单说明」。
- 状态：**用户已确认**（2026-12-13 22:39）。当前票描边、「已交货」+绿勾+最佳秒数的写法均获认可。

## 证据目录

- [第 4 轮证据目录](../validation/evidence/2026-12-13-ui-page-round-04/page-review.md)
- [P02 底部按钮证据目录](../validation/evidence/2026-12-14-ui-page-p02-dock-buttons/p02-review.md)
- [阶段测试日志](../validation/evidence/2026-12-13-ui-page-round-04/logs/stage-summary-test.log)
- [阶段 UI 规格日志](../validation/evidence/2026-12-13-ui-page-round-04/logs/stage-summary-ui-spec.log)
