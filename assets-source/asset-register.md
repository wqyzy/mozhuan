---
title: 资产台账
status: active
owner: AI
created: 2026-11-29
updated: 2026-12-19
source: 项目内部
tags: [assets, register]
---

# 资产台账

| ID | 名称 | 类型 | 来源 | 作者/权利方 | 许可 | 授权证明 | 使用位置 | 状态 |
|---|---|---|---|---|---|---|---|---|
| A001 | TBD | TBD | TBD | TBD | TBD | TBD | TBD | 待登记 |
| A010 | 炉火不熄 P0 素材包 | 批量视觉/音频/字体 | 项目内部 AI + 程序化绘制/合成；Noto 字体 | AI / Noto Project | 项目原创 + SIL OFL 1.1 | `furnace-fire/assets/p0/manifest.json` | Cocos 灰盒与 P0 内容 | 已验收，待导入 |
| A016 | 雪地石路像素场景样张 | 栅格生图 + 像素后处理 | sensenova-u1.6-lite + Pillow | AI / SenseNova | 项目内部生成样张 | `furnace-fire/mockups/2026-12-02-pixel-snow-scene/manifest.json` | 像素风场景方法验证 | 样张，待用户确认 |
| A017 | 明亮繁华田园城镇素材 | 城镇主背景 + 模块素材表 | sensenova-u1.6-lite + Pillow | AI / SenseNova | 项目内部生成样张 | `furnace-fire/mockups/2026-12-02-prosperous-town/manifest.json` | 炉城城镇方向与模块扩展 | 已验收，待用户确认 |
| A018 | 半间炉店铺周边与门面 | 同风格店铺场景两张 | sensenova-u1.6-lite + Pillow | AI / SenseNova | 项目内部生成样张 | `furnace-fire/mockups/2026-12-02-ban-jian-lu-shop/manifest.json` | 半间炉场景与门面评审 | 已验收，待用户确认 |
| A019 | 炉火不熄 v0.5 像素素材包 | 45 项视觉/音频/字体 | 确定性 Pillow/程序化合成 + sensenova 背景 + Noto 子集 | AI / Noto Project | 项目原创 + SIL OFL 1.1 | `furnace-fire/assets/v0.5/manifest.json` | 最新 MVP v0.5 灰盒接入 | 已验收，待导入 Cocos |
| A020 | MVP 正式像素素材批次 | 图像 92 单位 / 103 文件 | 项目原创；场景 sensenova-u1.6-lite + Pillow | 项目 / SenseNova | LicenseRef-FurnaceFire-Original | `furnace-fire/assets/mvp-formal-20261203/manifest.json` | MVP 正式美术补齐 | 已验收，待导入 Cocos |
| A021 | 运行时素材使用清单（实跑确认版） | 运行包 1009 张图片逐张判定：实跑在用 116 / 实跑未见·已登记 297 / 实跑未见·仅打包 596 / 未进运行包 0 | 真实 Web 构建实跑取样 + 逐文件对账（61 检查点 / 29 场战斗 / 58 张截图） | 项目内部 AI 协作 | 项目内部资料 | `docs/design/2026-12-15-运行时素材使用清单.html` | 唯一现行素材统计；替代旧 12-13 图片资产清单与 12-14 按界面分类清单 | 已验收并完成浏览器实测 |
| A022 | 废旧图片素材删除 | 旧图片归档 419 文件 + B10 旧版归档 129 文件 | 用户于 2026-12-14 确认按清单全部删除 | 项目内部 | 项目原创 | `docs/validation/2026-12-14-cleanup-delete-manifest.json` | 清理淘汰素材与临时测试文件 | 已永久删除，最终错误 0 |
| A023 | B10 人物素材补齐 | 41 个图片文件 | MVP B10 批次样张、切片清单与崔掌柜表情记录 | 项目 / SenseNova | 项目原创 | `furnace-fire/assets/current-20261213/characters/b10-characters/character-assets-manifest.json` | 补齐主项目人物资产清单与提示词追溯 | 基础角色已升级 B10 v2；表情变体标记待接入 |
| A024 | 三类重点素材展示包 | 11 个批次 + v3 九宫格 + A01–B07 序列帧 | MVP 批次 manifest、提示词原文与处理脚本 | 项目 / SenseNova | 项目原创 | `furnace-fire/assets/current-20261213/focus/focus-assets.json` | 图鉴/徽章、订单、战斗元素的生成与切割追溯 | 已生成专题页并完成全量图片验收；B10 v2 已替换并接入游戏 |
| A025 | B05 原图勋章高清复刻 | 5 张原生透明 PNG + 5 张 2x 透明 PNG + 15 个游戏尺寸 PNG | 直接从 B05 原始 batch-sheet.png 提取，RGB 像素保真 | 项目 / SenseNova | 项目原创 | `furnace-fire/assets/current-20261213/focus/batches/B05/replicated/fidelity-report.json` | MVP 订单、装备与图鉴品级勋章 | 已替换旧切割版并接入游戏；253/253 测试通过 |
| A026 | 像素按钮边框六变体 | 6 张透明 PNG + 1 张总览 + manifest | 用户提供的像素边框参考；Pillow 确定性绘制 | 项目 / 用户参考 | 项目原创 | `furnace-fire/ui/button-frame-variants-20261214/manifest.json` | 后续游戏 UI 按钮的形状、颜色与内外边框变体 | 已生成，待用户确认 |
| A027 | B02/B15/B17/B12/B18 源素材清理 | 341 个文件 | 用户确认只删源素材与后处理，游戏运行副本保留 | 项目内部 | 项目原创 | `docs/validation/2026-12-14-b02-b15-b17-b12-b18-cleanup-manifest.json` | 清理淘汰源素材，保持当前游戏资源完整 | 已删除，validator 通过 |
| A028 | 按钮边框 1:1 透明母版 | 214×312 透明 PNG + 2x 棋盘格预览 | 用户参考图直接提取外框轮廓，RGB 像素保真 | 项目 / 用户参考 | 项目原创 | `furnace-fire/ui/button-frame-variants-20261214/frame-1to1-report.json` | 按钮边框变体的 1:1 复刻基准 | 已生成，不透明区域 RGB 误差 0 |
| A029 | 主页主按钮横向边框 | 280×48 与 560×96 透明 PNG | 1:1 母版配色与双框角钉语言，按 P02 主按钮尺寸派生 | 项目 / 用户参考 | 项目原创 | `furnace-fire/ui/button-frame-variants-20261214/homepage-button-report.json` | P02 主页主按钮 | 已生成，透明度与最近邻一致性通过 |
| A030 | 主页按钮六组配色变体 | 6 张 560×96 + 6 张 280×48 + 总览 + ZIP | 同一主页按钮形状，仅改变外框与内框配色 | 项目 / 用户参考 | 项目原创 | `furnace-fire/ui/button-frame-variants-20261214/homepage-color-variants/manifest.json` | P02 主页按钮状态与风格变体 | 已生成，6/6 形状、Alpha、中心色与最近邻一致性通过 |
| A031 | 主页按钮三状态光影 | 3 张 560×96 状态 PNG + 3 张 592×128 投影演示 + GIF | 在主页深蓝金按钮上增加淡高光、内阴影与外投影 | 项目 / 用户参考 | 项目原创 | `furnace-fire/ui/button-frame-variants-20261214/homepage-light-states/manifest.json` | P02 主页按钮正常、悬停、按下反馈 | 已生成，三状态形状一致、GIF 3 帧验证通过 |
| A032 | 标题界面框与按钮 · 代码复刻 | 8 张透明 PNG（1x–4x）+ 并排对照 4 张 + 自包含预览页 + manifest/report | 用户提供的 941×1672 标题界面原图；纯 JS 程序化绘制（矩形、线段、噪声、回纹），无贴图 | 项目 / 用户参考 | 项目原创 | `furnace-fire/ui/frame-button-replica-20261214/manifest.json` | 标题界面对话框与「开始营业」按钮 | 已生成，面板外框环误差 18.1（72% 像素 ≤24），待用户确认 |
| TITLE-REF2-20261218 | 「炉火不熄」火焰战徽标题（用户参考图 2） | 原始 1 + 游戏标题 1（1280×720 RGBA） | 用户提供参考图 + Pillow 去白底/柔化/烘焙副标题 | 用户 / 项目二次处理 | 用户提供；正式提交前确认素材授权与生成声明 | `assets-source/furnace-fire/assets/2026-12-18-title-ref2/炉火不熄-参考图2-原始.png`；生成脚本 `scripts/generate-fire-title-asset.py`；游戏文件 `game/assets/v05/formal/title/fire-emblem-title-1280x720.png` | 首页与首幕标题 | 已接入；右下角生成水印已裁除，正式提交前请确认无角标源文件 |
| CALLOGRAPHY-20261219 | 「炉火不熄」书法题字（场景预告卡落款） | 原始 1 + 游戏题字 1（592×260 RGBA） | 用户提供书法字图片 + 脚本去水印/裁切/预乘缩放/边缘淡出 | 用户 / 项目二次处理 | 用户提供；正式提交前确认素材授权与生成声明 | `assets-source/furnace-fire/assets/2026-12-19-scene-card-calligraphy/炉火不熄-书法字-用户原图.png`；生成脚本 `scripts/generate-scene-card-calligraphy-asset.py`；游戏文件 `game/assets/v05/formal/title/fire-calligraphy-ink-592x260.png` | 场景大厅最后一张「敬请期待」预告卡底部山水题字 | 已接入；原图右下角「豆包AI生成」水印已去除，正式提交前请确认无角标源文件 |
