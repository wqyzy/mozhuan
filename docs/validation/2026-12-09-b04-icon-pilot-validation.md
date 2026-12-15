---
title: B04 图标正式适配样例验证
status: active
owner: AI
created: 2026-12-09
updated: 2026-12-09
source: B04 批量样张、切片去背景脚本、Cocos 资源目录、Web/Release 构建与包体结果
tags: [validation, assets, icons, b04, cocos]
---

# B04 图标正式适配样例验证

> 2026-12-15 更新：用户反馈图鉴图标右侧带白边、快捷按钮上图标大小与位置不一致，已重写 `process-b04-icons.py` 并重处理 8 个图标（`coin`/`fire` 保持不动），详见 [B04 快捷按钮图标重处理验证](2026-12-15-b04-icon-reprocess-validation.md)。本文档记录的是 2026-12-09 首次适配的历史结论。

## 结论

B04 图标组已完成从批量样张到 Cocos 正式资源的完整适配：10 个批量图标加 1 个纪录图标，共 11 个图标均生成 32/64/128px 透明版本，去除批次图背景，统一 96 色像素风格，并生成 33 个 PNG 与 33 个配对 `.meta`。现有资源 ID 已切换到新图标，Web 实际运行截图确认显示正常。

候选版本：`v0.1.0-rc.18-button-system`。

## 适配流程

1. 从 B04 批次图切出 10 个图标。
2. 使用边缘 flood fill 去除暖纸背景，保留图标内部浅色细节。
3. 裁剪内容边界，统一居中到 128×128 透明画布。
4. 生成 32/64/128px 三档尺寸，使用最近邻缩放保持像素硬边。
5. 收敛到 96 色，生成 Cocos image/texture `.meta`，过滤方式设为 nearest。
6. 更新 `asset-manifest.ts` 的资源路径，保留原 P0 回退能力。
7. 运行 Web/Release 构建、截图、包体与自动回归。
8. 修正图标按钮自适应横向布局，避免窄按钮文字被挤压错位。
9. 重玩记录与底部纪录改用独立纪录图标，场景宝箱补上宝箱图标，图鉴仅使用图鉴图标。
10. Web 截图复核：重玩纪录、纪录、场景宝箱的图标与文字均在同一行，图标不再重复或缺失。
11. 建立 lg/md/sm/dock 四档按钮变体，统一图标尺寸、字号、间距与内边距；文字按实际宽度测量，图标与文字作为整体居中。

## 资源入口

- [B04 处理后的图标总览](<../../assets-source/furnace-fire/assets/asset-batch-20261209/processed/b04/contact-sheet.png>)
- [B04 处理清单](<../../assets-source/furnace-fire/assets/asset-batch-20261209/processed/b04/manifest.json>)
- [Cocos 图标目录](<../../game/assets/v05/formal/icons-b04/>)
- [处理脚本](<../../scripts/process-b04-icons.py>)

## 验证结果

| 检查 | 结果 |
|---|---|
| PNG 与 `.meta` 配对 | PASS，33/33 |
| Node 自动回归 | PASS，127/127 |
| TypeScript strict | PASS |
| 架构与 Cocos 兼容 | PASS |
| Web 构建 | PASS |
| Web 关键页面截图 | PASS，30 张，console error 0 |
| Release 构建 | PASS |
| Release 主包 | 2,050,229 字节，低于 4 MiB |
| Release 总包 | 7,424,795 字节，低于 20 MiB |
| 真机预览 | <https://t.zijieimg.com/i4NHBEnM/> |

## 已知限制

1. 当前只完成 B04 图标组，其他组仍是批量样张。
2. 真机小尺寸清晰度、触摸热区与安全区仍需复测。
3. 部分图标在实际页面中显示尺寸较小，后续可根据页面模板调整 32/64px 使用策略。
4. 候选尚未提交或推送 Git，也未合并 main。
