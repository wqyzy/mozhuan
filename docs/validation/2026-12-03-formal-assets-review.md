---
title: MVP 正式素材人工查验与返工结论
status: active
owner: AI
created: 2026-12-03
updated: 2026-12-03
source: 正式素材批次接触表、原图、manifest 与机器审计结果
tags: [validation, assets, visual-review, furnace-fire]
---

# MVP 正式素材人工查验与返工结论

## 结论

**通过，无阻断性返工项，可以接入 Cocos。**

- 主项目源目录与 MVP 同哈希副本均为 127 个文件，缺失、额外、哈希不一致均为 0。
- 引擎候选 94 个文件、1,046,201 字节，尺寸/模式/哈希全部匹配。
- 6 组订单票券 PNG 与 9-patch JSON 全部成对且边界一致。
- 90 张 RGBA 精灵与 2 张 RGB 全屏背景符合用途；精灵透明通道正常。
- `generate-mvp-formal-assets.py --verify-only` 返回 pass，0 错误、0 警告。

## 分类查验

| 类别 | 结论 | 说明 |
|---|---|---|
| ART-001 票券 | 通过 | 三状态靠描边、印章、对勾、锁形区分；宽/高尺寸与当前页面匹配 |
| ART-002 品级纹章 | 通过但暂不替换星级 | 纹章本身完整；当前需求已明确用星星数量表达稀有度与品质 |
| ART-003 器物 | 通过 | 五件器物轮廓稳定，96px 以上语义清楚 |
| ART-004/017 顾客 | 通过 | P0 六人与扩展角色比例、描边、表情体系统一 |
| ART-005/006 场景 | 通过 | 作为全屏背景使用，RGB 不透明是设计用途；中心留白适合 UI 与砖阵 |
| ART-007 Boss | 通过 | 钟体、钟心、护盾分层完整，阶段 2 裂纹与火花差异明确 |
| ART-008/009 炉具与卡牌 | 通过 | 工具与卡牌语义明确，小尺寸轮廓可辨 |
| ART-010/011 结算插画 | 通过 | 成功与失败情绪明确，无文字、无水印 |
| ART-012/013 说明与砖阵 | 通过 | 操作、核心、选卡与三种布局缩略图可直接用于说明页 |
| ART-014 图鉴 | 通过 | 器物与火纹/浅纹图层完整；通用纹章层复用符合设计 |
| ART-015 分享模板 | 通过 | 无字模板，文字与二维码区域由运行时填充 |
| ART-016 白热边缘 | 通过 | 中心透明、边缘光效完整；四角非透明符合边缘光设计 |
| ART-018/019 皮肤与横幅 | 通过 | 三套挡板皮肤差异明确，横幅不遮挡结算按钮 |

## 非阻断注意事项

1. 32px 下个别复杂纹章细节会缩小，但游戏实际使用尺寸更大，不影响接入。
2. 分享模板是母版，不是最终分享图；运行时必须继续填充文字与二维码。
3. 正式背景替换后需重新检查 HUD、砖阵、Boss 与结算页的对比度和遮挡。
4. 新增文案后仍需重新子集化字体并做真机音频中断恢复测试。

## 证据

- [机器审计](<evidence/2026-12-03-formal-assets/formal-assets-audit.json>)
- [UI 接触表](<../../assets-source/furnace-fire/assets/mvp-formal-20261203/previews/contact-sheet-ui.png>)
- [内容接触表](<../../assets-source/furnace-fire/assets/mvp-formal-20261203/previews/contact-sheet-content.png>)
- [人物接触表](<../../assets-source/furnace-fire/assets/mvp-formal-20261203/previews/contact-sheet-customers.png>)
- [结算与特效接触表](<../../assets-source/furnace-fire/assets/mvp-formal-20261203/previews/contact-sheet-results.png>)
- [场景接触表](<../../assets-source/furnace-fire/assets/mvp-formal-20261203/previews/contact-sheet-scenes.png>)
- [多尺寸接触表](<../../assets-source/furnace-fire/assets/mvp-formal-20261203/previews/contact-sheet-sizes.png>)
