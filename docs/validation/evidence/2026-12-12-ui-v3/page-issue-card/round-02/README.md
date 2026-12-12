---
title: 页面问题卡证据 · 第 2 批
status: active
owner: AI
created: 2026-12-12
updated: 2026-12-12
source: 用户提供截图 + AI 裁切放大与素材核对
tags: [ui, issues, evidence, real-device, furnace-fire]
---

# 第 2 批：round-02（2026-12-12 23:00）

对应的问题卡：[页面问题卡（真机截图核对）](<../../../../../design/2026-12-12-ui-page-issue-card.md>)。

## 这一批和第 1 批的关系

用户 2026-12-12 23:00 发的 5 张截图里，**前 4 张与 round-01 的 01–04 逐像素完全相同**（用 Pillow 逐像素比对，差异像素 0），所以不重复存。只有第 5 张是新的，存进这一批。

| 文件 | 内容 | 对应问题卡 |
|---|---|---|
| [01-p10-battle-alt.png](<01-p10-battle-alt.png>) | 图6，战斗页原图，790×1452，按用户原图逐字节保存 | 第 3、4、7、9、12、13、14、17、18 条 |
| [zoom-battle-alt-bricks.png](<zoom-battle-alt-bricks.png>) | 图6 左上砖块区放大 3 倍 | 第 13 条①、第 17 条 |
| [zoom-battle-alt-hud.png](<zoom-battle-alt-hud.png>) | 图6 顶部信息条放大 3 倍 | 第 3、7、14 条 |
| [zoom-battle-alt-paddle.png](<zoom-battle-alt-paddle.png>) | 图6 底部挡板放大 3 倍 | 第 13 条② |
| [zoom-battle-alt-left.png](<zoom-battle-alt-left.png>) | 图6 左边缘被切掉的掉落物放大 4 倍 | 第 13 条③ |
| [check-ui-assets.png](<check-ui-assets.png>) | 四张游戏素材文件放在深青底上（#0d1f24）看真实形状：`panel-main-720w.png`（720×1095，四角斜向阶梯）、`ticket-tall-720w.png`（720×1085，右侧带隔壁面板碎片）、`c03.png`（720×180，四格背包卡，每格一个袋子）、`brick-heavy-128.png`（128×128，空心轮廓） | 第 2、4、13 条、第 16 条 |

机器可读记录：[validation.json](<validation.json>)。

## 这一批的边界

- **round-01 的证据与「原样保存」不符。** 逐像素相同，但 sha256 对不上：round-01 的 02、03、04 三张是从 JPEG 转存成 PNG 的，01 是重新编码过的 PNG。这一批的 `01-p10-battle-alt.png` 是按用户原图逐字节复制的，sha256 前 16 位 `31d2e2b1ae44c6e0`。
- 图6 的构建版本、手机型号和系统版本没有记录。
- 只看了画面和素材文件。触摸热区、帧率、音效没有验证，也没有录屏。
