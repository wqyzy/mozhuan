---
title: B05 原图勋章复刻接入与素材清理验证
status: active
owner: AI
created: 2026-12-14
updated: 2026-12-14
source: B05 原始批次图、MVP 游戏资源映射、自动测试、Web 构建与运行截图、用户确认的删除清单
tags: [validation, assets, b05, badges, cleanup, cocos]
---

# B05 原图勋章复刻接入与素材清理验证

## 验收标准

1. 五枚勋章必须从 `B05/source/batch-sheet.png` 直接复刻，不使用 `processed/` 切割成品作为母版。
2. 高清母版保留原图 RGB 像素、像素块、轮廓和内部细节，透明底无毛边。
3. 游戏 32/64/128 版本从高清母版派生，资源 ID、文件名和 `.meta` 保持不变。
4. 游戏实际页面显示新勋章，自动测试、构建和运行截图通过。
5. 淘汰素材与无用测试文件按用户确认清单永久删除，正式素材和验证证据保留。

## 复刻与接入

- 高清母版：`assets-source/furnace-fire/assets/current-20261213/focus/batches/B05/replicated/`
- 游戏资源：MVP 工作树 `game/assets/v05/formal/badges-b05/`
- 替换范围：普通、精良、稀有、史诗、神话五枚勋章的 32/64/128，共 15 个 PNG。
- 主项目与 MVP 的 B05 processed 旧切割版已原位替换，manifest 的字节数、SHA-256、母版路径和派生说明已更新。
- 15 个游戏 `.meta` 保持不变，仍为 nearest 过滤、Alpha 启用。

## 保真度

| 检查 | 结果 |
|---|---|
| 不透明区域 RGB 平均绝对误差 | 5 / 5 为 0 |
| Alpha 值 | 仅 0 / 255 |
| 勋章轮廓连通性 | 5 / 5 单一连通区域 |
| 2x 版本 | 5 / 5 与原生版最近邻放大结果一致 |
| 游戏尺寸 | 32 / 64 / 128 全部通过 B05 专项测试 |
| 工作区 validator | 主项目与 MVP 均通过 |

## 游戏验证

| 检查 | 结果 |
|---|---|
| B05 专项测试 | 2 / 2 通过 |
| MVP 全量自动测试 | 253 / 253 通过 |
| Web 构建 | 通过，`game/build/web-mobile/index.html` 生成 |
| 运行截图 | 31 张，console error 0，exception 0 |
| 订单、订单说明、宝箱装备、图鉴 | 五枚勋章实际显示正常 |
| 资源与 meta 配对 | 15 PNG + 15 meta 完整 |
| 高清母版保留 | 主项目与 MVP 各 16 个母版/证据文件 |

## 清理验证

- 用户确认“按清单全部删除”。
- 实际删除 34,540 个文件、1,970,474,598 字节。
- 主项目与 MVP 的 `_temp` 均已清空；旧图片归档、B10 旧版归档、空 `.screenshots` 和废弃 B05 试验计划已删除。
- 最终剩余错误 0。
- 精确路径与执行记录见 [删除清单](<2026-12-14-cleanup-delete-manifest.json>)。

## 证据入口

- [原图像素复刻标准](../design/2026-12-14-原图像素复刻标准.md)
- [高清母版说明](../../assets-source/furnace-fire/assets/current-20261213/focus/batches/B05/replicated/README.md)
- [游戏 128px 勋章预览](../../assets-source/furnace-fire/assets/current-20261213/focus/batches/B05/replicated/game-badge-preview.png)
- [Web 运行证据](<evidence/2026-12-14-b05-source-badges/web/evidence.json>)
- [Web 截图目录](<evidence/2026-12-14-b05-source-badges/web/>)

## 已知限制

- 本轮完成 Web 运行验证，真机小尺寸与触摸热区仍需按项目门禁复测。
- 未自动提交或推送 Git；保留用户已有工作树改动。
