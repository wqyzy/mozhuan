---
title: MVP 正式像素素材专项验收
status: active
owner: AI
created: 2026-12-03
updated: 2026-12-03
source: 2026-12-03 MVP 正式素材生成脚本、manifest、接触表与人工视觉检查
tags: [validation, assets, pixel-art, mvp, furnace-fire]
---

# MVP 正式像素素材专项验收

## 结论

`ART-001～ART-019` 视觉素材已全部生成，`ART-020` 复用既有音频与字体并完成覆盖复核。专项验收结果：**通过，0 错误、0 警告**。

- 逻辑素材单位：92
- 登记文件：103
- 引擎候选文件：94（1,046,201 字节）
- 接触表：6 张
- 场景关键帧：铺子、战斗各 1 张，均为 720×1280

![UI 接触表](<../../assets-source/furnace-fire/assets/mvp-formal-20261203/previews/contact-sheet-ui.png>)

![内容接触表](<../../assets-source/furnace-fire/assets/mvp-formal-20261203/previews/contact-sheet-content.png>)

![人物接触表](<../../assets-source/furnace-fire/assets/mvp-formal-20261203/previews/contact-sheet-customers.png>)

![结算与特效接触表](<../../assets-source/furnace-fire/assets/mvp-formal-20261203/previews/contact-sheet-results.png>)

![场景接触表](<../../assets-source/furnace-fire/assets/mvp-formal-20261203/previews/contact-sheet-scenes.png>)

![多尺寸接触表](<../../assets-source/furnace-fire/assets/mvp-formal-20261203/previews/contact-sheet-sizes.png>)

## 自动检查

执行命令：

```bash
python scripts/generate-mvp-formal-assets.py --verify-only
```

检查结果：

- ID 集合完整覆盖 `ART-001～ART-019`；`ART-020` 单独登记复用状态。
- 103 个登记文件存在，字节数与 SHA-256 全部匹配。
- PNG 尺寸正确，单文件均不超过 512KB。
- 透明精灵四角透明、alpha 非空；背景不透明。
- 所有导出图通过最近邻像素块检查。
- 可见 RGB 色板均不超过 96 色。
- 订单票券 9-patch 的 stretch/content 边界有效。
- 白热边缘光效中心区域完全透明。
- 场景亮度与中心低噪声通过：
  - ART-005：亮度 152.94，中心标准差 0.85
  - ART-006：亮度 147.03，中心标准差 1.67

完整机器结果见 [validation.json](<../../assets-source/furnace-fire/assets/mvp-formal-20261203/validation.json>)。

## 人工视觉检查

已逐张查看 6 张接触表，检查结论：

1. 整体保持明亮、暖纸、铜色、中国古代田园与玩具感 2.5D；没有黑暗奇幻或写实 3D 混入。
2. 五档纹章在 32px 下仍能通过轮廓与内部纹样区分；灰度检查不依赖单一颜色。
3. 五件器物、四件炉具、四张改炉卡在 64px 下轮廓清楚，96px 细节可读。
4. 人物角色通过头饰、服装、道具和表情稳定区分；P0 六人与扩展八人映射清晰。
5. 订单票券三状态通过描边、印章、对勾与锁形标识区分；三单同屏版式预留安全边距。
6. 铺子与战斗场景中心留白充足；战斗图上部砖阵区低对比，下部炉心区高对比。
7. Boss 铜钟、钟心、护盾分层完整，阶段 2 通过裂纹与火花表达。
8. 成功/失败结算插画情绪明确，失败图仍保留余烬与希望感。
9. 分享卡为无字模板，文字与二维码区域由 layout JSON 指定。
10. 正式资产内未发现文字、水印、Logo 或边框；铺子原图中的两处伪文字已替换为无字炉纹，原始生图保留不覆盖。

## 来源与复现

- 生成脚本：[generate-mvp-formal-assets.py](<../../scripts/generate-mvp-formal-assets.py>)
- 场景流程：[generate-pixel-scene.py](<../../scripts/generate-pixel-scene.py>)
- 批次清单：[manifest.json](<../../assets-source/furnace-fire/assets/mvp-formal-20261203/manifest.json>)
- 引擎候选：[engine-ready-manifest.json](<../../assets-source/furnace-fire/assets/mvp-formal-20261203/engine-ready-manifest.json>)
- 素材说明：[README.md](<../../assets-source/furnace-fire/assets/mvp-formal-20261203/README.md>)

## 工作区校验

- 本批次新增 3 份正式文档的 frontmatter 与全部本地链接检查通过。
- `validate-workspace.ps1` 仍报告既有的 `.agents/`、`log/` 根目录提示，以及 `魔砖/` 四个必需文件的“未跟踪”误报；`git ls-files` 已确认这四个文件均被 Git 跟踪。上述问题不由本批次引入，未擅自删除或迁移。
- `git diff --check` 通过，仅提示 Windows 换行符转换警告。

## 限制与下一步

1. 本批次尚未导入 Cocos，未修改场景、Prefab、动画或 `.meta`。
2. 接入后仍需验证图集/9-patch、锚点、压缩、包体、真机帧率与触摸热区。
3. 战斗场景首次请求遇到 HTTP 429，稍后顺序重试成功；未重复保存失败结果。
4. `ART-020` 复用 10 个 WAV、10 个 MP3 与 2 个 Noto 字体源；新增文本后仍需重新子集化并做真机音频中断恢复测试。
