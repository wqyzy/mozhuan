# 2026-12-17 第七轮体验修改实跑证据

- 取证脚本：`scripts/capture-round7-experience.mjs`
- 原始记录：`probe.json`（console error 0、exception 0）
- 环境：Web 调试包 `game/build/web-mobile`，390×844 @2x，无头 Chrome CDP

## 截图

| 文件 | 内容 |
| --- | --- |
| `01-guide-tabs-moved-down.png` | 玩法说明页：两行页签 72 高，与标题牌、内容框三处间距 26/25/26，无重叠 |
| `02-guide-tools-tab.png` | 点「炉具与改炉卡」后的内容页，页签仍可正常切换 |
| `03-codex-sets-only-set-skins.png` | 套装奖励页：外观区只列默认/余火纹/流金/不熄炉心，旧木/听火/玄铁不出现 |
| `04-codex-sets-preview-ember.png` | 点「余火纹」：下方预览余火纹挡板、显示「预览：余火纹」，按钮变「装备」 |
| `05-codex-sets-equipped-ember.png` | 点「装备」后：当前外观与预览都是余火纹，按钮变「卸下」，与皮肤行留 16px 间距 |
| `06-codex-sets-unequipped.png` | 点「卸下」后：回到默认外观，按钮变「已卸下」并禁用 |
| `07-codex-sets-locked-skin-blocked.png` | 套装没集齐 + 已拥有炉心挡板：流金/不熄炉心灰显禁用、点击无反应，按钮只保留「卸下」 |
| `08-chest-equipment-look-line.png` | 宝箱装备页：挡板栏下新增「外观 · 余火纹」，与套装页共用同一份外观 |
| `09-battle-buff-arcs-full.png` | 同时吃下缓时/宽板/护盾：挡板下方三条半圆弧（蓝/绿/紫）都是满格 |
| `10-battle-buff-arcs-shortening.png` | 4 秒后：蓝弧 4883/8000、绿弧 6883/10000 对称缩短，护盾耗尽后紫弧消失 |
| `11-battle-speed-check.png` | 清 100 砖后的对战画面（球速封顶 470，不再冲到 500） |
| `12-chest-after-set-skin.png` | 套装页把外观换成余火纹后：宝箱页「挡板 · 未装备 / 外观 · 余火纹」，听火挡板行回到「装备」 |
| `13-chest-after-equip-hear-fire.png` | 在宝箱页点听火的「装备」：两页同步为「挡板 · 听火挡板 / 外观 · 听火」，该行变「卸下」 |

## 关键记录

- 玩法说明页：标题牌 `380×70 @ y=586`（下沿 551），内容框 `660×540 @ y=60`（上沿 330）；页签 `300×72`，第一行 453–525、第二行 356–428，三处间距 26 / 25 / 26。改前页签被 `MIN_BUTTON_HEIGHT=96` 抬高，第一行顶到 568 压住标题牌，两行之间重叠 32px。
- 套装奖励页（场景：上元灯器 3/3、流金器坯 4/4 但灯市街未全达成、不熄炉心 0/5）：外观区只列 4 个套装皮肤；`流金` 与 `不熄炉心` 灰显禁用（套装未解锁），只有 `默认 / 余火纹` 可点。
- 装备流程：`default → 点余火纹（仅预览，存档仍 default，按钮「装备」）→ 点装备（存档 paddleLook=ember-pattern，按钮「卸下」）→ 点卸下（回 default，按钮「已卸下」禁用）`。
- 未集齐套装：`不熄炉心 0/5` + 已拥有炉心挡板 + `paddleLook=undying-heart` 时，套装页不熄炉心按钮灰显禁用，点击后 `selectedLook` 仍为 `undying-heart`、按钮保持「卸下」；说明宝箱挡板不再能借套装页提前放行套装皮肤。
- 宝箱装备页：`paddleLook=ember-pattern` 时显示「挡板 · 未装备 / 外观 · 余火纹」。
- 限时道具：吃下三种道具后快照 `slow 8000/8000、wide 10000/10000、shield 12000/12000、charges 1`；4 秒后 `slow 4883/8000、wide 6883/10000、shield 0（基准也归零）`。
- 球速（普通品级）：基础 350、封顶 470；清 10 砖 352（+0.6%）、清 100 砖 371（+6.0%）。改前同条件为 354 / 392、封顶 500。
- 两页皮肤共通：套装页外观为 `ember-pattern` 时，宝箱页 `paddleItemId=null`、表头「挡板 · 未装备 / 外观 · 余火纹」、听火行「装备」；点听火「装备」后 `paddleLook=paddle-hear-fire`、`paddleItemId=paddle-hear-fire`、表头「挡板 · 听火挡板 / 外观 · 听火」、听火行「卸下」。

## 过期截图（待用户确认后删除）

本轮返工时截图编号重排，以下 6 张旧编号文件已过期，正文表格不再引用：

`04-codex-sets-preview-gold.png`、`05-codex-sets-equipped-gold.png`、`07-chest-equipment-look-line.png`、`08-battle-buff-arcs-full.png`、`09-battle-buff-arcs-shortening.png`、`10-battle-speed-check.png`。