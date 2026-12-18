---
title: 剩余11组素材运行时逐组审计
status: active
owner: AI
created: 2026-12-11
updated: 2026-12-11
source: 用户要求恢复主背景并逐组核对实际素材接入；rc.27 路径审计、运行时截图与 Release 构建
tags: [validation, assets, runtime-audit, b01, b11, b14, b15, rc-27]
---

# 剩余11组素材运行时逐组审计

## 结论

主背景已恢复为旧版场景图，B01 只保留场景卡专用新图。逐组审计发现并修复了 B01、B11、B13、B14、B15 的旧路径覆盖问题；B15 皮肤预览与 B16 设置资源补入实际页面。rc.27 通过 162/162 测试、35 张运行截图、Web/Release 构建、包体与工作区校验。

## 逐组结果

| 组 | 实际接入位置 | 审计结果 |
|---|---|---|
| B01 | 五张场景卡使用 880×280 专用横向图；主页、铺内、图鉴主背景恢复旧版 | PASS |
| B02 | 主面板、订单票券、对话框、战斗 HUD | PASS |
| B03 | 主/次按钮默认、按下、禁用、选中与箭头 | PASS |
| B06 | 炉热条、核心 HP 条、新手提示框 | PASS |
| B11 | 四张改炉卡、四类落物、余火球/火钳道具组 | PASS；移除旧卡牌路径覆盖 |
| B13 | 白热边缘、落物光环、命中星芒、超载光环 | PASS；移除旧白热路径覆盖 |
| B14 | 成功/失败结算、三引导、三布局、章节/灯市横幅 | PASS；移除旧结算/引导/布局/横幅覆盖 |
| B15 | 五器物图鉴、火纹标记、三皮肤预览 | PASS；移除 B07 图鉴与旧火纹/皮肤覆盖 |
| B16 | 场景/炉具页头、设置标题印章、声音/震动/反馈设置行、提示框 | PASS |
| B17 | 六球种与球种拖尾光环 | PASS；分裂/回响/首次护盾特效已登记，时序触发待补 |
| B18 | 六挡板、护盾与完美命中特效 | PASS；宽板/受击回稳特效已登记，时序触发待补 |

## 修复的覆盖问题

- B01 场景卡：删除后续旧 `v05.scene.*` 循环，改用 B01 横向专用图。
- B11 卡牌：删除后续旧 `v05.card.*` 循环。
- B13 白热：删除后续旧 `v05.fx.whitehot` 赋值。
- B14：删除后续旧结算、引导、布局、横幅赋值。
- B15：删除 B07 图鉴覆盖与旧火纹、皮肤赋值。
- 新增 `remaining-assets-integration.test.mjs`，逐 ID 比对最终路径，防止旧代码再次覆盖。

## 验证

| 检查 | 结果 |
|---|---|
| 自动测试 | PASS，162/162 |
| TypeScript、架构、Cocos 兼容 | PASS |
| Web 构建 | PASS |
| 运行截图 | PASS，35 张，console error 0，异常 0 |
| 主背景恢复 | PASS，首屏、场景大厅、炉具铺、图鉴均恢复旧背景 |
| 古寺场景卡 | PASS，显示 B01 横向像素古寺 |
| B11 改炉卡/落物 | PASS，专项截图确认 |
| B15 皮肤预览 | PASS，余火纹皮肤实际显示 |
| B16 设置页 | PASS，三行设置资源实际显示 |
| B17/B18 专项战斗 | PASS，星火余火与听火火钳实际显示 |
| Release 构建与语法/AppID/自动化裁剪 | PASS |
| Release 主包 | 2,074,473 字节 |
| Release 总包 | 14,263,596 字节 |
| 工作区 validator | PASS |
| 真机预览 | <https://t.zijieimg.com/i4NTuewH/> |

候选版本：`v0.1.0-rc.27-asset-runtime-audit`。

## 证据入口

- [主背景与场景卡](<../validation/evidence/2026-12-11-remaining-assets-audit/web/02-scene-hub.png>)
- [B11 改炉卡](<../validation/evidence/2026-12-11-remaining-assets-audit/web/audit-card-choice.png>)
- [B11 落物](<../validation/evidence/2026-12-11-remaining-assets-audit/web/audit-drops.png>)
- [B15 皮肤预览](<../validation/evidence/2026-12-11-remaining-assets-audit/web/audit-codex-skin.png>)
- [B16 设置页](<../validation/evidence/2026-12-11-remaining-assets-audit/web/audit-settings.png>)
- [B17/B18 专项战斗](<../validation/evidence/2026-12-11-remaining-assets-audit/web/audit-combat-special.png>)
- [路径防覆盖测试](<../../tests/remaining-assets-integration.test.mjs>)
- [rc.27 构建清单](<../../builds/v0.1.0-rc.27-asset-runtime-audit/manifest.json>)

## 2026-12-11 第二轮 UI 精细化与 rc.28

针对首轮真机审计发现的界面问题，本轮完成三项根因修复：

1. **面板白块**：B02 面板切片保留的浅色页面底色已按边缘主色重新去背景，正式素材与引擎副本同步更新。
2. **九宫格拉丝**：运行时按资源类型写入 SpriteFrame 四边 inset，小尺寸面板改用 compact 变体，票券、名牌、页头与订单卡统一使用 Sliced。
3. **文字可读性**：长文本与按钮文字改为 Shrink，修正场景订单、炉具铺、结算、图鉴和战斗 HUD 的局部位置与层级，并统一名牌文字颜色。

### 验收结果

| 检查 | 结果 |
|---|---|
| 自动测试 | PASS，163/163 |
| TypeScript、架构、Cocos 兼容、UI 规格 | PASS |
| Web 构建与 18 张关键页面截图 | PASS，覆盖首屏、场景大厅、炉具铺、订单、订单说明、选炉具、战斗、暂停/继续、结算、图鉴、设置与 Boss |
| 人工视觉复核 | PASS，白块、阶梯撕裂和已登记文字遮挡问题在第二轮截图中消除 |
| Release 构建 | PASS，Cocos 3.8.8 / bytedance-mini-game / Release |
| Release 语法、AppID、自动化 API 裁剪 | PASS |
| Release 主包 / 总包 | 2,075,890 / 14,192,515 字节，均低于门禁 |
| 完整构建归档 | PASS，rc.28 含 1,921 个文件与 SHA256SUMS |
| 工作区 validator | PASS |
| 真机预览 | <https://t.zijieimg.com/i4FrN2f4/> |

候选版本：`v0.1.0-rc.28-ui-polish`。

### 证据入口

- [第二轮 18 张运行截图](<../validation/evidence/2026-12-11-ui-polish/round2/web/evidence.json>)
- [真机预览二维码](<../validation/evidence/2026-12-11-ui-polish/round2/preview-qrcode.png>)
- [Release 构建日志](<../validation/evidence/2026-12-11-ui-polish/round2/build-release.stdout.log>)
- [Release 构建校验](<../validation/evidence/2026-12-11-ui-polish/round2/release-build-validation.json>)
- [包体报告](<../validation/evidence/2026-12-11-ui-polish/round2/package-size.json>)
- [rc.28 构建清单](<../../builds/v0.1.0-rc.28-ui-polish/manifest.json>)

## 剩余限制

部分已登记特效尚无独立运行时触发页面，已在构建清单 knownIssues 中如实记录；真机小尺寸清晰度、触摸热区、30 分钟稳定性、20 次前后台切换与 5 人盲测仍待完成。
